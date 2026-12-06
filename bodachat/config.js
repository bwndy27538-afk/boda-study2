/* ==========================================================
   Boda Chat — config + backend seam
   Shipping mode: free public MQTT broker (no account, no key)
   plus localStorage keyed by the device token.
   Every write goes through BD.* so a real backend can be
   dropped in later without touching the screens.
   ========================================================== */
(function () {
  'use strict';

  window.BD_CONFIG = {
    mode: 'demo',
    mqtt: { url: 'wss://broker.emqx.io:8084/mqtt', ns: 'bodachat/v1' },
    telegram: { api: 'https://api.telegram.org' }
  };

  var CFG = window.BD_CONFIG;
  var NS = CFG.mqtt.ns;

  function rand(n) {
    var s = '', c = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (var i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }

  /* ---------- device token: the account ---------- */
  function deviceToken() {
    var t = ls('bdc.token');
    if (!t) { t = 'BDC-' + rand(4).toUpperCase() + '-' + rand(4).toUpperCase() + '-' + rand(6).toUpperCase(); ls('bdc.token', t); }
    return t;
  }
  function useToken(t) {
    t = String(t || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(t)) return false;
    ls('bdc.token', t);
    return true;
  }

  /* ---------- profile / history tied to the token ---------- */
  function loadProfile() {
    try { return JSON.parse(ls('bdc.profile.' + deviceToken()) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProfile(p) {
    try { ls('bdc.profile.' + deviceToken(), JSON.stringify(p || {})); } catch (e) {}
  }
  function histKey(room) { return 'bdc.hist.' + deviceToken() + '.' + String(room || '').toUpperCase(); }
  function history(room) {
    try { return JSON.parse(ls(histKey(room)) || '[]') || []; } catch (e) { return []; }
  }
  function pushHistory(room, m) {
    try {
      var h = history(room);
      h.push(m);
      if (h.length > 120) h = h.slice(-120);
      ls(histKey(room), JSON.stringify(h));
    } catch (e) {}
  }

  /* ---------- mqtt transport (shared, lazy) ---------- */
  var cli = null, ready = false, queue = [], subs = {};
  function ensure(cb) {
    if (ready && cli) { cb(null, cli); return; }
    if (typeof mqtt === 'undefined') { cb(new Error('mqtt lib missing')); return; }
    if (!cli) {
      cli = mqtt.connect(CFG.mqtt.url, {
        clientId: 'bdc_' + rand(10), clean: true, connectTimeout: 9000,
        reconnectPeriod: 4000, keepalive: 30
      });
      cli.on('connect', function () {
        ready = true;
        Object.keys(subs).forEach(function (t) { cli.subscribe(t, { qos: 0 }); });
        queue.splice(0).forEach(function (m) { cli.publish(m.t, m.p, m.o || {}); });
      });
      cli.on('close', function () { ready = false; });
      cli.on('error', function () { ready = false; });
      cli.on('message', function (topic, payload) {
        var txt = payload ? payload.toString() : '';
        Object.keys(subs).forEach(function (t) {
          if (subs[t] && matchTopic(t, topic)) subs[t].forEach(function (fn) { try { fn(topic, txt); } catch (e) {} });
        });
      });
    }
    var n = 0;
    (function wait() {
      if (ready) return cb(null, cli);
      if (n++ > 45) return cb(new Error('timeout'));
      setTimeout(wait, 150);
    })();
  }
  function matchTopic(pattern, topic) {
    var p = pattern.split('/'), t = topic.split('/');
    for (var i = 0; i < p.length; i++) {
      if (p[i] === '#') return true;
      if (p[i] === '+') continue;
      if (p[i] !== t[i]) return false;
    }
    return p.length === t.length;
  }
  function subscribe(pattern, fn) {
    subs[pattern] = subs[pattern] || [];
    subs[pattern].push(fn);
    if (cli && ready) cli.subscribe(pattern, { qos: 0 });
    return function () {
      subs[pattern] = (subs[pattern] || []).filter(function (f) { return f !== fn; });
    };
  }
  function publish(topic, obj, opts) {
    var payload = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (ready && cli) { cli.publish(topic, payload, opts || {}); return true; }
    queue.push({ t: topic, p: payload, o: opts || {} });
    ensure(function () {});
    return true;
  }

  /* ---------- seam: messages ---------- */
  function sendMessage(room, msg) {
    room = String(room || '').toUpperCase();
    var body = { t: 'msg', name: msg.name || 'ضيف', av: msg.av || 0, text: String(msg.text || '').slice(0, 240), ts: Date.now(), id: msg.id || deviceToken() };
    pushHistory(room, { id: body.id, name: body.name, text: body.text, mine: !!msg.mine, ts: body.ts });
    return publish(NS + '/room/' + room, body);
  }
  function loadHistory(room) { return history(room); }

  /* ---------- seam: reports ---------- */
  function submitReport(r) {
    var body = {
      t: 'report',
      id: 'r' + rand(6),
      ts: Date.now(),
      reporter: { id: deviceToken(), name: (r.reporter && r.reporter.name) || 'ضيف' },
      reported: { id: (r.reported && r.reported.id) || '', name: (r.reported && r.reported.name) || '' },
      room: String(r.room || '').toUpperCase(),
      transcript: (r.transcript || []).slice(-40)
    };
    publish(NS + '/reports/' + deviceToken(), body);
    try {
      var mine = JSON.parse(ls('bdc.reports.' + deviceToken()) || '[]');
      mine.push({ id: body.id, ts: body.ts, reported: body.reported, room: body.room });
      ls('bdc.reports.' + deviceToken(), JSON.stringify(mine.slice(-30)));
    } catch (e) {}
    return body;
  }
  function onReports(fn) {
    return subscribe(NS + '/reports/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.t === 'report') fn(m, topic);
    });
  }

  /* ---------- seam: bans ---------- */
  function banDevice(deviceId, info) {
    if (!deviceId) return false;
    return publish(NS + '/bans/' + deviceId, { t: 'ban', deviceId: deviceId, reason: (info && info.reason) || '', by: (info && info.by) || 'admin', ts: Date.now() }, { retain: true });
  }
  function listBans(cb) {
    var found = {};
    var off = subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId) found[m.deviceId] = m;
    });
    setTimeout(function () { try { off(); } catch (e) {} cb(found); }, 1800);
  }
  function checkBan(cb) {
    var me = deviceToken(), fired = false;
    subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId === me) { fired = true; cb(m); }
    });
    setTimeout(function () { if (!fired) cb(null); }, 6000);
  }

  /* ---------- seam: room publishing (admin reply) ---------- */
  function publishRoom(room, msg) {
    return publish(NS + '/room/' + String(room || '').toUpperCase(), {
      t: 'msg', id: 'admin-' + rand(4), name: msg.name || 'الإدارة', av: 0,
      text: String(msg.text || '').slice(0, 240), admin: true, ts: Date.now()
    });
  }

  /* ---------- telegram token (browser only, never in the repo) ---------- */
  function tgToken() { return ls('bdc.tg') || ''; }
  function setTgToken(t) { ls('bdc.tg', String(t || '').trim() || null); }
  function tgChat() { return ls('bdc.tgchat') || ''; }
  function setTgChat(id) { ls('bdc.tgchat', String(id || '').trim() || null); }

  window.BD = {
    config: CFG,
    deviceToken: deviceToken, useToken: useToken,
    loadProfile: loadProfile, saveProfile: saveProfile,
    history: history, pushHistory: pushHistory, loadHistory: loadHistory,
    sendMessage: sendMessage, publishRoom: publishRoom,
    submitReport: submitReport, onReports: onReports,
    banDevice: banDevice, listBans: listBans, checkBan: checkBan,
    subscribe: subscribe, publish: publish,
    tgToken: tgToken, setTgToken: setTgToken, tgChat: tgChat, setTgChat: setTgChat
  };
})();
    return t;
  }
  function useToken(t) {
    t = String(t || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(t)) return false;
    ls('bdc.token', t);
    return true;
  }

  /* ---------- profile / history tied to the token ---------- */
  function loadProfile() {
    try { return JSON.parse(ls('bdc.profile.' + deviceToken()) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProfile(p) {
    try { ls('bdc.profile.' + deviceToken(), JSON.stringify(p || {})); } catch (e) {}
  }
  function histKey(room) { return 'bdc.hist.' + deviceToken() + '.' + String(room || '').toUpperCase(); }
  function history(room) {
    try { return JSON.parse(ls(histKey(room)) || '[]') || []; } catch (e) { return []; }
  }
  function pushHistory(room, m) {
    try {
      var h = history(room);
      h.push(m);
      if (h.length > 120) h = h.slice(-120);
      ls(histKey(room), JSON.stringify(h));
    } catch (e) {}
  }

  /* ---------- mqtt transport (shared, lazy) ---------- */
  var cli = null, ready = false, queue = [], subs = {};
  function ensure(cb) {
    if (ready && cli) { cb(null, cli); return; }
    if (typeof mqtt === 'undefined') { cb(new Error('mqtt lib missing')); return; }
    if (!cli) {
      cli = mqtt.connect(CFG.mqtt.url, {
        clientId: 'bdc_' + rand(10), clean: true, connectTimeout: 9000,
        reconnectPeriod: 4000, keepalive: 30
      });
      cli.on('connect', function () {
        ready = true;
        Object.keys(subs).forEach(function (t) { cli.subscribe(t, { qos: 0 }); });
        queue.splice(0).forEach(function (m) { cli.publish(m.t, m.p, m.o || {}); });
      });
      cli.on('close', function () { ready = false; });
      cli.on('error', function () { ready = false; });
      cli.on('message', function (topic, payload) {
        var txt = payload ? payload.toString() : '';
        Object.keys(subs).forEach(function (t) {
          if (subs[t] && matchTopic(t, topic)) subs[t].forEach(function (fn) { try { fn(topic, txt); } catch (e) {} });
        });
      });
    }
    var n = 0;
    (function wait() {
      if (ready) return cb(null, cli);
      if (n++ > 45) return cb(new Error('timeout'));
      setTimeout(wait, 150);
    })();
  }
  function matchTopic(pattern, topic) {
    var p = pattern.split('/'), t = topic.split('/');
    for (var i = 0; i < p.length; i++) {
      if (p[i] === '#') return true;
      if (p[i] === '+') continue;
      if (p[i] !== t[i]) return false;
    }
    return p.length === t.length;
  }
  function subscribe(pattern, fn) {
    subs[pattern] = subs[pattern] || [];
    subs[pattern].push(fn);
    if (cli && ready) cli.subscribe(pattern, { qos: 0 });
    return function () {
      subs[pattern] = (subs[pattern] || []).filter(function (f) { return f !== fn; });
    };
  }
  function publish(topic, obj, opts) {
    var payload = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (ready && cli) { cli.publish(topic, payload, opts || {}); return true; }
    queue.push({ t: topic, p: payload, o: opts || {} });
    ensure(function () {});
    return true;
  }

  /* ---------- seam: messages ---------- */
  function sendMessage(room, msg) {
    room = String(room || '').toUpperCase();
    var body = { t: 'msg', name: msg.name || 'ضيف', av: msg.av || 0, text: String(msg.text || '').slice(0, 240), ts: Date.now(), id: msg.id || deviceToken() };
    pushHistory(room, { id: body.id, name: body.name, text: body.text, mine: !!msg.mine, ts: body.ts });
    return publish(NS + '/room/' + room, body);
  }
  function loadHistory(room) { return history(room); }

  /* ---------- seam: reports ---------- */
  function submitReport(r) {
    var body = {
      t: 'report',
      id: 'r' + rand(6),
      ts: Date.now(),
      reporter: { id: deviceToken(), name: (r.reporter && r.reporter.name) || 'ضيف' },
      reported: { id: (r.reported && r.reported.id) || '', name: (r.reported && r.reported.name) || '' },
      room: String(r.room || '').toUpperCase(),
      transcript: (r.transcript || []).slice(-40)
    };
    publish(NS + '/reports/' + deviceToken(), body);
    try {
      var mine = JSON.parse(ls('bdc.reports.' + deviceToken()) || '[]');
      mine.push({ id: body.id, ts: body.ts, reported: body.reported, room: body.room });
      ls('bdc.reports.' + deviceToken(), JSON.stringify(mine.slice(-30)));
    } catch (e) {}
    return body;
  }
  function onReports(fn) {
    return subscribe(NS + '/reports/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.t === 'report') fn(m, topic);
    });
  }

  /* ---------- seam: bans ---------- */
  function banDevice(deviceId, info) {
    if (!deviceId) return false;
    return publish(NS + '/bans/' + deviceId, { t: 'ban', deviceId: deviceId, reason: (info && info.reason) || '', by: (info && info.by) || 'admin', ts: Date.now() }, { retain: true });
  }
  function listBans(cb) {
    var found = {};
    var off = subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId) found[m.deviceId] = m;
    });
    setTimeout(function () { try { off(); } catch (e) {} cb(found); }, 1800);
  }
  function checkBan(cb) {
    var me = deviceToken(), fired = false;
    subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId === me) { fired = true; cb(m); }
    });
    setTimeout(function () { if (!fired) cb(null); }, 6000);
  }

  /* ---------- seam: room publishing (admin reply) ---------- */
  function publishRoom(room, msg) {
    return publish(NS + '/room/' + String(room || '').toUpperCase(), {
      t: 'msg', id: 'admin-' + rand(4), name: msg.name || 'الإدارة', av: 0,
      text: String(msg.text || '').slice(0, 240), admin: true, ts: Date.now()
    });
  }

  /* ---------- telegram token (browser only, never in the repo) ---------- */
  function tgToken() { return ls('bdc.tg') || ''; }
  function setTgToken(t) { ls('bdc.tg', String(t || '').trim() || null); }
  function tgChat() { return ls('bdc.tgchat') || ''; }
  function setTgChat(id) { ls('bdc.tgchat', String(id || '').trim() || null); }

  window.BD = {
    config: CFG,
    deviceToken: deviceToken, useToken: useToken,
    loadProfile: loadProfile, saveProfile: saveProfile,
    history: history, pushHistory: pushHistory, loadHistory: loadHistory,
    sendMessage: sendMessage, publishRoom: publishRoom,
    submitReport: submitReport, onReports: onReports,
    banDevice: banDevice, listBans: listBans, checkBan: checkBan,
    subscribe: subscribe, publish: publish,
    tgToken: tgToken, setTgToken: setTgToken, tgChat: tgChat, setTgChat: setTgChat
  };
})();
    return t;
  }
  function useToken(t) {
    t = String(t || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(t)) return false;
    ls('bdc.token', t);
    return true;
  }

  /* ---------- profile / history tied to the token ---------- */
  function loadProfile() {
    try { return JSON.parse(ls('bdc.profile.' + deviceToken()) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProfile(p) {
    try { ls('bdc.profile.' + deviceToken(), JSON.stringify(p || {})); } catch (e) {}
  }
  function histKey(room) { return 'bdc.hist.' + deviceToken() + '.' + String(room || '').toUpperCase(); }
  function history(room) {
    try { return JSON.parse(ls(histKey(room)) || '[]') || []; } catch (e) { return []; }
  }
  function pushHistory(room, m) {
    try {
      var h = history(room);
      h.push(m);
      if (h.length > 120) h = h.slice(-120);
      ls(histKey(room), JSON.stringify(h));
    } catch (e) {}
  }

  /* ---------- mqtt transport (shared, lazy) ---------- */
  var cli = null, ready = false, queue = [], subs = {};
  function ensure(cb) {
    if (ready && cli) { cb(null, cli); return; }
    if (typeof mqtt === 'undefined') { cb(new Error('mqtt lib missing')); return; }
    if (!cli) {
      cli = mqtt.connect(CFG.mqtt.url, {
        clientId: 'bdc_' + rand(10), clean: true, connectTimeout: 9000,
        reconnectPeriod: 4000, keepalive: 30
      });
      cli.on('connect', function () {
        ready = true;
        Object.keys(subs).forEach(function (t) { cli.subscribe(t, { qos: 0 }); });
        queue.splice(0).forEach(function (m) { cli.publish(m.t, m.p, m.o || {}); });
      });
      cli.on('close', function () { ready = false; });
      cli.on('error', function () { ready = false; });
      cli.on('message', function (topic, payload) {
        var txt = payload ? payload.toString() : '';
        Object.keys(subs).forEach(function (t) {
          if (subs[t] && matchTopic(t, topic)) subs[t].forEach(function (fn) { try { fn(topic, txt); } catch (e) {} });
        });
      });
    }
    var n = 0;
    (function wait() {
      if (ready) return cb(null, cli);
      if (n++ > 45) return cb(new Error('timeout'));
      setTimeout(wait, 150);
    })();
  }
  function matchTopic(pattern, topic) {
    var p = pattern.split('/'), t = topic.split('/');
    for (var i = 0; i < p.length; i++) {
      if (p[i] === '#') return true;
      if (p[i] === '+') continue;
      if (p[i] !== t[i]) return false;
    }
    return p.length === t.length;
  }
  function subscribe(pattern, fn) {
    subs[pattern] = subs[pattern] || [];
    subs[pattern].push(fn);
    if (cli && ready) cli.subscribe(pattern, { qos: 0 });
    return function () {
      subs[pattern] = (subs[pattern] || []).filter(function (f) { return f !== fn; });
    };
  }
  function publish(topic, obj, opts) {
    var payload = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (ready && cli) { cli.publish(topic, payload, opts || {}); return true; }
    queue.push({ t: topic, p: payload, o: opts || {} });
    ensure(function () {});
    return true;
  }

  /* ---------- seam: messages ---------- */
  function sendMessage(room, msg) {
    room = String(room || '').toUpperCase();
    var body = { t: 'msg', name: msg.name || 'ضيف', av: msg.av || 0, text: String(msg.text || '').slice(0, 240), ts: Date.now(), id: msg.id || deviceToken() };
    pushHistory(room, { id: body.id, name: body.name, text: body.text, mine: !!msg.mine, ts: body.ts });
    return publish(NS + '/room/' + room, body);
  }
  function loadHistory(room) { return history(room); }

  /* ---------- seam: reports ---------- */
  function submitReport(r) {
    var body = {
      t: 'report',
      id: 'r' + rand(6),
      ts: Date.now(),
      reporter: { id: deviceToken(), name: (r.reporter && r.reporter.name) || 'ضيف' },
      reported: { id: (r.reported && r.reported.id) || '', name: (r.reported && r.reported.name) || '' },
      room: String(r.room || '').toUpperCase(),
      transcript: (r.transcript || []).slice(-40)
    };
    publish(NS + '/reports/' + deviceToken(), body);
    try {
      var mine = JSON.parse(ls('bdc.reports.' + deviceToken()) || '[]');
      mine.push({ id: body.id, ts: body.ts, reported: body.reported, room: body.room });
      ls('bdc.reports.' + deviceToken(), JSON.stringify(mine.slice(-30)));
    } catch (e) {}
    return body;
  }
  function onReports(fn) {
    return subscribe(NS + '/reports/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.t === 'report') fn(m, topic);
    });
  }

  /* ---------- seam: bans ---------- */
  function banDevice(deviceId, info) {
    if (!deviceId) return false;
    return publish(NS + '/bans/' + deviceId, { t: 'ban', deviceId: deviceId, reason: (info && info.reason) || '', by: (info && info.by) || 'admin', ts: Date.now() }, { retain: true });
  }
  function listBans(cb) {
    var found = {};
    var off = subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId) found[m.deviceId] = m;
    });
    setTimeout(function () { try { off(); } catch (e) {} cb(found); }, 1800);
  }
  function checkBan(cb) {
    var me = deviceToken(), fired = false;
    subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId === me) { fired = true; cb(m); }
    });
    setTimeout(function () { if (!fired) cb(null); }, 6000);
  }

  /* ---------- seam: room publishing (admin reply) ---------- */
  function publishRoom(room, msg) {
    return publish(NS + '/room/' + String(room || '').toUpperCase(), {
      t: 'msg', id: 'admin-' + rand(4), name: msg.name || 'الإدارة', av: 0,
      text: String(msg.text || '').slice(0, 240), admin: true, ts: Date.now()
    });
  }

  /* ---------- telegram token (browser only, never in the repo) ---------- */
  function tgToken() { return ls('bdc.tg') || ''; }
  function setTgToken(t) { ls('bdc.tg', String(t || '').trim() || null); }
  function tgChat() { return ls('bdc.tgchat') || ''; }
  function setTgChat(id) { ls('bdc.tgchat', String(id || '').trim() || null); }

  window.BD = {
    config: CFG,
    deviceToken: deviceToken, useToken: useToken,
    loadProfile: loadProfile, saveProfile: saveProfile,
    history: history, pushHistory: pushHistory, loadHistory: loadHistory,
    sendMessage: sendMessage, publishRoom: publishRoom,
    submitReport: submitReport, onReports: onReports,
    banDevice: banDevice, listBans: listBans, checkBan: checkBan,
    subscribe: subscribe, publish: publish,
    tgToken: tgToken, setTgToken: setTgToken, tgChat: tgChat, setTgChat: setTgChat
  };
})();
    return t;
  }
  function useToken(t) {
    t = String(t || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(t)) return false;
    ls('bdc.token', t);
    return true;
  }

  /* ---------- profile / history tied to the token ---------- */
  function loadProfile() {
    try { return JSON.parse(ls('bdc.profile.' + deviceToken()) || '{}') || {}; } catch (e) { return {}; }
  }
  function saveProfile(p) {
    try { ls('bdc.profile.' + deviceToken(), JSON.stringify(p || {})); } catch (e) {}
  }
  function histKey(room) { return 'bdc.hist.' + deviceToken() + '.' + String(room || '').toUpperCase(); }
  function history(room) {
    try { return JSON.parse(ls(histKey(room)) || '[]') || []; } catch (e) { return []; }
  }
  function pushHistory(room, m) {
    try {
      var h = history(room);
      h.push(m);
      if (h.length > 120) h = h.slice(-120);
      ls(histKey(room), JSON.stringify(h));
    } catch (e) {}
  }

  /* ---------- mqtt transport (shared, lazy) ---------- */
  var cli = null, ready = false, queue = [], subs = {};
  function ensure(cb) {
    if (ready && cli) { cb(null, cli); return; }
    if (typeof mqtt === 'undefined') { cb(new Error('mqtt lib missing')); return; }
    if (!cli) {
      cli = mqtt.connect(CFG.mqtt.url, {
        clientId: 'bdc_' + rand(10), clean: true, connectTimeout: 9000,
        reconnectPeriod: 4000, keepalive: 30
      });
      cli.on('connect', function () {
        ready = true;
        Object.keys(subs).forEach(function (t) { cli.subscribe(t, { qos: 0 }); });
        queue.splice(0).forEach(function (m) { cli.publish(m.t, m.p, m.o || {}); });
      });
      cli.on('close', function () { ready = false; });
      cli.on('error', function () { ready = false; });
      cli.on('message', function (topic, payload) {
        var txt = payload ? payload.toString() : '';
        Object.keys(subs).forEach(function (t) {
          if (subs[t] && matchTopic(t, topic)) subs[t].forEach(function (fn) { try { fn(topic, txt); } catch (e) {} });
        });
      });
    }
    var n = 0;
    (function wait() {
      if (ready) return cb(null, cli);
      if (n++ > 45) return cb(new Error('timeout'));
      setTimeout(wait, 150);
    })();
  }
  function matchTopic(pattern, topic) {
    var p = pattern.split('/'), t = topic.split('/');
    for (var i = 0; i < p.length; i++) {
      if (p[i] === '#') return true;
      if (p[i] === '+') continue;
      if (p[i] !== t[i]) return false;
    }
    return p.length === t.length;
  }
  function subscribe(pattern, fn) {
    subs[pattern] = subs[pattern] || [];
    subs[pattern].push(fn);
    if (cli && ready) cli.subscribe(pattern, { qos: 0 });
    return function () {
      subs[pattern] = (subs[pattern] || []).filter(function (f) { return f !== fn; });
    };
  }
  function publish(topic, obj, opts) {
    var payload = typeof obj === 'string' ? obj : JSON.stringify(obj);
    if (ready && cli) { cli.publish(topic, payload, opts || {}); return true; }
    queue.push({ t: topic, p: payload, o: opts || {} });
    ensure(function () {});
    return true;
  }

  /* ---------- seam: messages ---------- */
  function sendMessage(room, msg) {
    room = String(room || '').toUpperCase();
    var body = { t: 'msg', name: msg.name || 'ضيف', av: msg.av || 0, text: String(msg.text || '').slice(0, 240), ts: Date.now(), id: msg.id || deviceToken() };
    pushHistory(room, { id: body.id, name: body.name, text: body.text, mine: !!msg.mine, ts: body.ts });
    return publish(NS + '/room/' + room, body);
  }
  function loadHistory(room) { return history(room); }

  /* ---------- seam: reports ---------- */
  function submitReport(r) {
    var body = {
      t: 'report',
      id: 'r' + rand(6),
      ts: Date.now(),
      reporter: { id: deviceToken(), name: (r.reporter && r.reporter.name) || 'ضيف' },
      reported: { id: (r.reported && r.reported.id) || '', name: (r.reported && r.reported.name) || '' },
      room: String(r.room || '').toUpperCase(),
      transcript: (r.transcript || []).slice(-40)
    };
    publish(NS + '/reports/' + deviceToken(), body);
    try {
      var mine = JSON.parse(ls('bdc.reports.' + deviceToken()) || '[]');
      mine.push({ id: body.id, ts: body.ts, reported: body.reported, room: body.room });
      ls('bdc.reports.' + deviceToken(), JSON.stringify(mine.slice(-30)));
    } catch (e) {}
    return body;
  }
  function onReports(fn) {
    return subscribe(NS + '/reports/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.t === 'report') fn(m, topic);
    });
  }

  /* ---------- seam: bans ---------- */
  function banDevice(deviceId, info) {
    if (!deviceId) return false;
    return publish(NS + '/bans/' + deviceId, { t: 'ban', deviceId: deviceId, reason: (info && info.reason) || '', by: (info && info.by) || 'admin', ts: Date.now() }, { retain: true });
  }
  function listBans(cb) {
    var found = {};
    var off = subscribe(NS + '/bans/#', function (topic, txt) {
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      if (m && m.deviceId) found[m.deviceId] = m;
    });
    setTimeout(function () { try { off(); } catch (e) {} cb(found); }, 1800);
  }
  function checkBan(cb) {
    listBans(function (bans) { cb(bans[deviceToken()] || null); });
  }

  /* ---------- seam: room publishing (admin reply) ---------- */
  function publishRoom(room, msg) {
    return publish(NS + '/room/' + String(room || '').toUpperCase(), {
      t: 'msg', id: 'admin-' + rand(4), name: msg.name || 'الإدارة', av: 0,
      text: String(msg.text || '').slice(0, 240), admin: true, ts: Date.now()
    });
  }

  /* ---------- telegram token (browser only, never in the repo) ---------- */
  function tgToken() { return ls('bdc.tg') || ''; }
  function setTgToken(t) { ls('bdc.tg', String(t || '').trim() || null); }
  function tgChat() { return ls('bdc.tgchat') || ''; }
  function setTgChat(id) { ls('bdc.tgchat', String(id || '').trim() || null); }

  window.BD = {
    config: CFG,
    deviceToken: deviceToken, useToken: useToken,
    loadProfile: loadProfile, saveProfile: saveProfile,
    history: history, pushHistory: pushHistory, loadHistory: loadHistory,
    sendMessage: sendMessage, publishRoom: publishRoom,
    submitReport: submitReport, onReports: onReports,
    banDevice: banDevice, listBans: listBans, checkBan: checkBan,
    subscribe: subscribe, publish: publish,
    tgToken: tgToken, setTgToken: setTgToken, tgChat: tgChat, setTgChat: setTgChat
  };
})();
