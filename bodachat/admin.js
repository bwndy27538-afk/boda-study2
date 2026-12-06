/* ==========================================================
   Boda Chat — hidden moderation console
   Reports arrive over the free public MQTT broker.
   Actions come back as Telegram inline-button callbacks.
   The bot token lives in this browser's localStorage only.
   ========================================================== */
(function () {
  'use strict';

  var NS = (window.BD_CONFIG && BD_CONFIG.mqtt.ns) || 'bodachat/v1';
  var BROKER = (window.BD_CONFIG && BD_CONFIG.mqtt.url) || 'wss://broker.emqx.io:8084/mqtt';
  var API = (window.BD_CONFIG && BD_CONFIG.telegram.api) || 'https://api.telegram.org';
  var STORE = window.BD || {
    tgToken: function () { try { return localStorage.getItem('bdc.tg') || ''; } catch (e) { return ''; } },
    setTgToken: function (v) { try { v ? localStorage.setItem('bdc.tg', v) : localStorage.removeItem('bdc.tg'); } catch (e) {} },
    tgChat: function () { try { return localStorage.getItem('bdc.tgchat') || ''; } catch (e) { return ''; } },
    setTgChat: function (v) { try { v ? localStorage.setItem('bdc.tgchat', String(v)) : localStorage.removeItem('bdc.tgchat'); } catch (e) {} }
  };

  var token = STORE.tgToken();
  var chatId = STORE.tgChat();
  var offset = 0, cli = null, brokerOk = false, tgState = token ? 'connecting' : 'missing', tgErr = '';
  var pending = null, count = 0, reports = {};

  var $ = function (id) { return document.getElementById(id); };
  var logEl = $('log'), cTg = $('cTg'), cMq = $('cMq'), cChat = $('cChat'), cnt = $('cnt'), note = $('stNote');

  function paint() {
    if (!token) { cTg.textContent = 'تليجرام: التوكن مش موجود'; cTg.className = 'chip warn'; }
    else if (tgState === 'ok') { cTg.textContent = 'تليجرام: متصل'; cTg.className = 'chip ok'; }
    else if (tgState === 'connecting') { cTg.textContent = 'تليجرام: بيتوصل…'; cTg.className = 'chip'; }
    else { cTg.textContent = 'تليجرام: خطأ — ' + String(tgErr).slice(0, 46); cTg.className = 'chip bad'; }

    cMq.textContent = 'الوسيط: ' + (brokerOk ? 'متصل' : 'مقفول');
    cMq.className = 'chip ' + (brokerOk ? 'ok' : 'bad');

    cChat.textContent = chatId ? ('الشات: ' + chatId) : 'الشات: مش معروف — ابعت /start للبوت';
    cChat.className = 'chip ' + (chatId ? 'ok' : 'warn');

    cnt.textContent = 'بلاغات: ' + count;
    note.textContent = 'الكونسول ده بيشتغل بس وهو مفتوح في المتصفح. اقفل الصفحة = مفيش تحويل للبلاغات.';
  }

  function log(html) {
    var li = document.createElement('li');
    li.innerHTML = html + '<time>' + new Date().toLocaleTimeString('ar-EG') + '</time>';
    logEl.insertBefore(li, logEl.firstChild);
    while (logEl.children.length > 40) logEl.removeChild(logEl.lastChild);
  }

  function tg(method, body) {
    if (!token) return Promise.reject(new Error('التوكن مش موجود'));
    return fetch(API + '/bot' + token + '/' + method, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {})
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.description) || ('telegram ' + method));
      return j.result;
    });
  }

  /* ---------- broker ---------- */
  function broker() {
    if (typeof mqtt === 'undefined') { brokerOk = false; paint(); return; }
    cli = mqtt.connect(BROKER, {
      clientId: 'bdcadm_' + Math.random().toString(16).slice(2, 10),
      clean: true, connectTimeout: 9000, reconnectPeriod: 4000, keepalive: 30
    });
    cli.on('connect', function () { brokerOk = true; cli.subscribe(NS + '/reports/#', { qos: 0 }); paint(); });
    cli.on('close', function () { brokerOk = false; paint(); });
    cli.on('error', function () { brokerOk = false; paint(); });
    cli.on('message', function (topic, payload) {
      if (String(topic).indexOf(NS + '/reports/') !== 0) return;
      var m; try { m = JSON.parse(payload.toString()); } catch (e) { return; }
      if (m && m.t === 'report') forward(m);
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- report -> telegram ---------- */
  function forward(r) {
    count++; paint();
    reports[r.id] = r;
    var head = ['🚩 بلاغ جديد', '',
      'من: ' + (r.reporter.name || 'ضيف') + ' — ' + r.reporter.id,
      'عليه: ' + (r.reported.name || '؟') + ' — ' + r.reported.id,
      'الغرفة: ' + r.room,
      'الوقت: ' + new Date(r.ts || Date.now()).toLocaleString('ar-EG'),
      '', '— المحادثة —'];
    var body = (r.transcript || []).map(function (t) { return (t.from || '؟') + ': ' + (t.text || ''); }).join('\n');
    if (body.length > 2500) body = '…' + body.slice(-2500);
    var text = head.join('\n') + '\n' + body;

    log('<b>بلاغ</b> من ' + esc(r.reporter.name) + ' على ' + esc(r.reported.name) + ' — غرفة ' + esc(r.room) + ' (' + (r.transcript || []).length + ' رسالة)');

    if (!chatId) { log('محتاج تشات: افتح البوت في تليجرام وابعت /start مرة واحدة.'); return; }

    tg('sendMessage', {
      chat_id: chatId,
      text: text,
      disable_web_page_preview: true,
      reply_markup: {
        inline_keyboard: [
          [{ text: 'قفل الحساب', callback_data: 'ban|' + r.id + '|' + String(r.reported.id).slice(0, 26) },
           { text: 'تجاهل', callback_data: 'ign|' + r.id }],
          [{ text: 'رد على المبلغ', callback_data: 'rep|' + r.id + '|' + r.room }]
        ]
      }
    }).then(function () {
      tgState = 'ok'; tgErr = ''; paint();
      log('اتبعت لتليجرام مع أزرار.');
    }).catch(function (e) {
      tgState = 'err'; tgErr = e.message || String(e); paint();
      log('فشل الإرسال لتليجرام: ' + esc(tgErr));
    });
  }

  /* ---------- telegram updates ---------- */
  function noteOn(cq, extra) {
    var base = (cq.message && cq.message.text) || '';
    var text = base + '\n\n' + extra;
    tg('editMessageText', {
      chat_id: cq.message.chat.id, message_id: cq.message.message_id,
      text: text.slice(0, 4000), disable_web_page_preview: true
    }).catch(function () {});
  }

  function handle(u) {
    if (u.callback_query) {
      var cq = u.callback_query, p = String(cq.data || '').split('|');
      var kind = p[0], rid = p[1] || '', extra = p[2] || '';
      var toast = kind === 'ban' ? 'تم قفل الحساب' : kind === 'ign' ? 'تم التجاهل' : 'اكتب الرد في الشات';
      tg('answerCallbackQuery', { callback_query_id: cq.id, text: toast }).catch(function () {});

      if (kind === 'ban' && extra) {
        if (cli && cli.connected) {
          cli.publish(NS + '/bans/' + extra, JSON.stringify({
            t: 'ban', deviceId: extra, reason: 'بلاغ ' + rid, by: 'admin', ts: Date.now()
          }), { retain: true, qos: 0 });
        }
        noteOn(cq, '✅ اتقفل — ' + extra);
        log('<b>قفل</b> المفتاح <code>' + esc(extra) + '</code>');
      } else if (kind === 'ign') {
        noteOn(cq, 'تم التجاهل');
        log('تجاهل البلاغ ' + esc(rid));
      } else if (kind === 'rep') {
        pending = { chat: cq.message.chat.id, room: extra, rid: rid };
        tg('sendMessage', {
          chat_id: cq.message.chat.id,
          text: 'اكتب الرد على المبلغ دلوقتي في رسالة واحدة، وهيتبعت جوه غرفة ' + extra + '.'
        }).catch(function () {});
        log('رد على المبلغ — مستني النص (غرفة ' + esc(extra) + ')');
      }
      paint();
      return;
    }

    var m = u.message;
    if (!m) return;
    if (m.chat && m.chat.id && !chatId) {
      chatId = String(m.chat.id); STORE.setTgChat(chatId);
      tg('sendMessage', { chat_id: chatId, text: 'تمام — الكونسول مربوط بالشات ده. أي بلاغ هيوصلك هنا بأزرار.' }).catch(function () {});
      log('<b>اتربط شات تليجرام</b> ' + esc(chatId));
      paint();
    }
    var txt = (m.text || '').trim();
    if (!txt) return;
    if (txt === '/start') {
      tg('sendMessage', { chat_id: m.chat.id, text: 'الكونسول شغال. ابعت /start تاني لو احتجت، وأي بلاغ هيوصلك هنا.' }).catch(function () {});
      return;
    }
    if (pending && String(m.chat.id) === String(pending.chat)) {
      var room = pending.room;
      if (cli && cli.connected) {
        cli.publish(NS + '/room/' + room, JSON.stringify({
          t: 'msg', id: 'admin-' + Math.random().toString(36).slice(2, 6),
          name: 'الإدارة', av: 0, text: txt.slice(0, 240), admin: true, ts: Date.now()
        }));
        tg('sendMessage', { chat_id: m.chat.id, text: 'اتبعت جوه غرفة ' + room + '.' }).catch(function () {});
        log('<b>رد اتبعت</b> في غرفة ' + esc(room) + ': ' + esc(txt.slice(0, 60)));
      } else {
        tg('sendMessage', { chat_id: m.chat.id, text: 'الوسيط مش متصل — الرد ما اتبعتش. جرّب تاني بعد لحظة.' }).catch(function () {});
        log('الرد ما اتبعتش — الوسيط مقفول');
      }
      pending = null;
    }
  }

  function poll() {
    if (!token) { paint(); return; }
    tg('getUpdates', { offset: offset, timeout: 0, allowed_updates: ['message', 'callback_query'] })
      .then(function (res) {
        tgState = 'ok'; tgErr = ''; paint();
        (res || []).forEach(function (u) {
          if (u.update_id >= offset) offset = u.update_id + 1;
          try { handle(u); } catch (e) {}
        });
        setTimeout(poll, 2200);
      })
      .catch(function (e) {
        tgState = 'err'; tgErr = e.message || String(e); paint();
        setTimeout(poll, 7000);
      });
  }

  /* ---------- ui ---------- */
  function saveToken() {
    var v = ($('tg').value || '').trim();
    if (!/^[0-9]{6,}:[A-Za-z0-9_-]{20,}$/.test(v)) { log('شكل التوكن مش صح — المفروض يبقى زي 123456789:AA...'); return; }
    token = v; STORE.setTgToken(v);
    tgState = 'connecting'; tgErr = ''; offset = 0; paint();
    log('اتحفظ التوكن في المتصفح ده بس.');
    tg('getMe', {}).then(function (me) {
      tgState = 'ok'; paint();
      log('البوت: <b>' + esc(me.username || me.first_name || '') + '</b>');
      poll();
    }).catch(function (e) { tgState = 'err'; tgErr = e.message || String(e); paint(); log('التوكن مرفوض: ' + esc(tgErr)); });
  }

  $('save').addEventListener('click', saveToken);
  $('clr').addEventListener('click', function () {
    token = ''; STORE.setTgToken(''); chatId = ''; STORE.setTgChat(''); tgState = 'missing';
    $('tg').value = ''; paint(); log('اتمسح التوكن من المتصفح.');
  });
  $('test').addEventListener('click', function () {
    if (!chatId) { log('محتاج تبعت /start للبوت الأول عشان أعرف الشات.'); return; }
    tg('sendMessage', { chat_id: chatId, text: 'رسالة تجربة من كونسول Boda Chat ✅' })
      .then(function () { log('رسالة التجربة وصلت.'); })
      .catch(function (e) { log('فشلت رسالة التجربة: ' + esc(e.message || e)); });
  });

  if (token) { $('tg').value = token; }
  paint();
  broker();
  if (token) {
    tg('getMe', {}).then(function () { tgState = 'ok'; paint(); poll(); })
      .catch(function (e) { tgState = 'err'; tgErr = e.message || String(e); paint(); });
  }
})();
