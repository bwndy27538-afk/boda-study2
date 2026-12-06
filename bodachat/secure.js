/* ==========================================================
   Boda Chat — client-side encryption layer
   Every app payload is sealed with AES-GCM before it reaches
   the public MQTT broker. Keys are derived with PBKDF2 from
   the room code (rooms), the two device keys (DMs), or an
   app-wide secret (feed, presence, profiles, reports).
   Honest limit: the app-wide keys ship inside this build, so
   this hides content from the broker and from passers-by, not
   from someone who has the app code. Access control needs a
   real backend.
   ========================================================== */
(function () {
  'use strict';

  var CFG = window.BD_CONFIG || {};
  var NS = (CFG.mqtt && CFG.mqtt.ns) || 'bodachat/v1';
  var BD = window.BD;
  if (!BD || !window.crypto || !window.crypto.subtle || !window.TextEncoder) return;

  var SALT = 'bodachat/v1/pbkdf2-salt-2026';
  var ITER = 120000;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var keys = {};

  function b64(buf) { var b = new Uint8Array(buf), s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); }
  function ub64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }

  function key(pass) {
    if (keys[pass]) return keys[pass];
    keys[pass] = crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: enc.encode(SALT), iterations: ITER, hash: 'SHA-256' },
        base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
    return keys[pass];
  }
  function seal(pass, obj) {
    return key(pass).then(function (k) {
      var iv = crypto.getRandomValues(new Uint8Array(12));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(JSON.stringify(obj))).then(function (ct) {
        return JSON.stringify({ v: 1, iv: b64(iv), d: b64(ct) });
      });
    });
  }
  function unseal(pass, txt) {
    var env;
    try { env = JSON.parse(txt); } catch (e) { return Promise.reject(new Error('not-sealed')); }
    if (!env || env.v !== 1 || !env.iv || !env.d) return Promise.reject(new Error('not-sealed'));
    return key(pass).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(env.iv) }, k, ub64(env.d))
        .then(function (pt) { return JSON.parse(dec.decode(pt)); });
    });
  }

  function passFor(topic) {
    var t = String(topic || '');
    if (t.indexOf(NS + '/') !== 0) return null;
    var p = t.slice(NS.length + 1).split('/'), h = p[0];
    if (h === 'bans' || h === 'admin') return null;
    if (h === 'room' || h === 'roommeta' || h === 'seats' || h === 'soul') return 'room:' + String(p[1] || '').toUpperCase();
    if (h === 'dm') return 'dm:' + String(p[1] || '');
    if (h === 'feed') return 'app:feed';
    if (h === 'presence' || h === 'queue') return 'app:presence';
    if (h === 'profile') return 'app:profile';
    if (h === 'reports') return 'app:report';
    return null;
  }

  var rawPub = BD.publish.bind(BD);
  var rawSub = BD.subscribe.bind(BD);
  var outQ = Promise.resolve();

  BD.publish = function (topic, obj, opts) {
    if (obj === '' || obj === null || obj === undefined) return rawPub(topic, '', opts);
    var pass = passFor(topic);
    if (!pass) return rawPub(topic, typeof obj === 'string' ? obj : JSON.stringify(obj), opts);
    outQ = outQ.then(function () {
      return seal(pass, obj).then(function (p) { rawPub(topic, p, opts); }).catch(function () {});
    });
    return true;
  };

  BD.subscribe = function (pat, fn) {
    var chain = Promise.resolve();
    return rawSub(pat, function (topic, txt) {
      if (!txt) { try { fn(topic, txt); } catch (e) {} return; }
      var pass = passFor(topic);
      if (!pass) { try { fn(topic, txt); } catch (e) {} return; }
      chain = chain.then(function () {
        return unseal(pass, txt).then(function (o) {
          try { fn(topic, JSON.stringify(o)); } catch (e) {}
        }).catch(function () {
          var p = String(topic).slice(NS.length + 1).split('/');
          if (p[0] === 'room' && p[1]) {
            try {
              fn(topic, JSON.stringify({ t: 'sys', text: 'رسالة مشفرة مقدرناش نفكها — غالبًا من نسخة قديمة من التطبيق.', ts: Date.now() }));
            } catch (e) {}
          }
        });
      });
    });
  };

  /* ---------- reports: keys in the open, details sealed ---------- */
  BD.submitReport = function (r) {
    var tok = BD.deviceToken();
    var body = {
      t: 'report', id: 'r' + Math.random().toString(36).slice(2, 8), ts: Date.now(),
      reporterKey: (r.reporter && r.reporter.id) || tok,
      reportedKey: (r.reported && r.reported.id) || '',
      room: String(r.room || '').toUpperCase()
    };
    var secret = {
      reporterName: (r.reporter && r.reporter.name) || '',
      reportedName: (r.reported && r.reported.name) || '',
      transcript: (r.transcript || []).slice(-40)
    };
    seal('app:report', secret).then(function (e) {
      body.enc = e;
      rawPub(NS + '/reports/' + tok, JSON.stringify(body));
    }).catch(function () {});
    try {
      var k = 'bdc.reports.' + tok, mine = JSON.parse(localStorage.getItem(k) || '[]');
      mine.push({ id: body.id, ts: body.ts, reported: { id: body.reportedKey }, room: body.room });
      localStorage.setItem(k, JSON.stringify(mine.slice(-30)));
    } catch (e) {}
    return body;
  };

  BD.onReports = function (fn) {
    return rawSub(NS + '/reports/#', function (topic, txt) {
      var m;
      try { m = JSON.parse(txt); } catch (e) { return; }
      if (!m || m.t !== 'report') return;
      var out = function (s) {
        fn({
          t: 'report', id: m.id, ts: m.ts, room: m.room || '',
          reporter: { id: m.reporterKey || '', name: (s && s.reporterName) || '' },
          reported: { id: m.reportedKey || '', name: (s && s.reportedName) || '' },
          transcript: (s && s.transcript) || [], sealed: !!m.enc
        });
      };
      if (m.enc) unseal('app:report', m.enc).then(out).catch(function () { out(null); });
      else out({ reporterName: m.reporter && m.reporter.name, reportedName: m.reported && m.reported.name, transcript: m.transcript });
    });
  };

  /* ---------- admin replies go through the room key ---------- */
  BD.publishRoom = function (room, msg) {
    var code = String(room || '').toUpperCase();
    return BD.publish(NS + '/room/' + code, {
      t: 'msg', id: 'admin-' + Math.random().toString(36).slice(2, 6),
      name: (msg && msg.name) || 'الإدارة', av: 0,
      text: String((msg && msg.text) || '').slice(0, 240), admin: true, ts: Date.now()
    });
  };

  BD.crypto = { seal: seal, unseal: unseal, passFor: passFor, ready: true };
})();
