/* ==========================================================
   Boda Chat — moderation console
   Reports arrive live over the free public MQTT broker while
   this page is open. Actions publish back to the same broker:
   bans are retained messages, replies go into the room.
   ========================================================== */
(function () {
  'use strict';

  var CFG = window.BD_CONFIG || {};
  var NS = (CFG.mqtt && CFG.mqtt.ns) || 'bodachat/v1';
  var BROKER = (CFG.mqtt && CFG.mqtt.url) || '—';
  var API = (CFG.telegram && CFG.telegram.api) || 'https://api.telegram.org';
  var BD = window.BD;
  var RK = 'bdc.admin.reports.v1';

  var reports = [];      // newest first
  var bans = {};         // deviceId -> ban record
  var q = '', q2 = '';
  var lastEcho = 0, tgOk = false;

  var $ = function (id) { return document.getElementById(id); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(ts) {
    try { return new Date(ts || Date.now()).toLocaleString('ar-EG', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
  }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  var toastT;
  function toast(msg) {
    var el = $('toastTxt');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove('on'); }, 2100);
  }

  /* ---------- persistence ---------- */
  function load() { try { reports = JSON.parse(ls(RK) || '[]') || []; } catch (e) { reports = []; } }
  function save() { try { ls(RK, JSON.stringify(reports.slice(0, 200))); } catch (e) {} }

  /* ---------- modal ---------- */
  var mResolve = null;
  function ask(o) {
    return new Promise(function (res) {
      mResolve = res;
      $('mTitle').textContent = o.title || 'تأكيد';
      $('mBody').textContent = o.body || '';
      var inp = $('mInput');
      inp.value = o.value || '';
      inp.placeholder = o.ph || '';
      inp.hidden = !!o.noInput;
      $('mOk').textContent = o.ok || 'تنفيذ';
      $('mOk').className = o.danger ? 'danger' : '';
      $('modal').hidden = false;
      if (!o.noInput) setTimeout(function () { try { inp.focus(); } catch (e) {} }, 70);
    });
  }
  function closeAsk(v) { $('modal').hidden = true; if (mResolve) { var f = mResolve; mResolve = null; f(v); } }
  $('mOk').addEventListener('click', function () { var i = $('mInput'); closeAsk(i.hidden ? true : i.value); });
  $('mNo').addEventListener('click', function () { closeAsk(null); });

  /* ---------- telegram ---------- */
  function tgSend(text) {
    var t = BD ? BD.tgToken() : '', c = BD ? BD.tgChat() : '';
    if (!t || !c) return;
    fetch(API + '/bot' + t + '/sendMessage', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: c, text: text, disable_web_page_preview: true })
    }).then(function (r) { tgOk = r.ok; paintTg(); }).catch(function () { tgOk = false; paintTg(); });
  }
  function paintTg() {
    var el = $('cTg'), t = BD ? BD.tgToken() : '', c = BD ? BD.tgChat() : '';
    if (!t) { el.className = 'chip warn'; el.textContent = 'تليجرام: مش مظبوط'; }
    else if (!c) { el.className = 'chip warn'; el.textContent = 'تليجرام: محتاج شات'; }
    else { el.className = 'chip ok'; el.textContent = 'تليجرام: جاهز'; }
  }
  function tgReport(r) {
    var L = ['بلاغ جديد — Boda Chat'];
    L.push('المُبلَّغ عنه: ' + (r.reported.name || '—') + ' (' + (r.reported.id || '') + ')');
    L.push('اللي بلّغ: ' + (r.reporter.name || 'ضيف'));
    if (r.room) L.push('الغرفة: ' + r.room);
    L.push('');
    (r.transcript || []).slice(-8).forEach(function (t) {
      L.push((t.from || '?') + ': ' + String(t.text || '').slice(0, 140));
    });
    L.push('', 'الكونسول: ' + location.href.split('?')[0]);
    tgSend(L.join('\n'));
  }

  /* ---------- broker liveness ---------- */
  function setMq(ok) {
    var el = $('cMq');
    el.className = 'chip ' + (ok ? 'ok' : 'bad');
    el.innerHTML = '<i class="dot"></i>' + (ok ? 'الوسيط: متصل' : 'الوسيط: مقفول');
    var s = $('liveState'); if (s) { s.textContent = ok ? 'متصل بالوسيط' : 'مش متصل'; }
  }

  /* ---------- reports ---------- */
  function hay(r) {
    return [r.reported && r.reported.name, r.reported && r.reported.id,
      r.reporter && r.reporter.name, r.reporter && r.reporter.id, r.room,
      (r.transcript || []).map(function (t) { return t.text; }).join(' ')]
      .join(' ').toLowerCase();
  }
  function card(r) {
    var tr = (r.transcript || []);
    var lines = tr.map(function (t) {
      return '<li><b>' + esc(t.from || '?') + '</b><span>' + esc(fmt(t.ts)) + '</span><br>' + esc(t.text || '') + '</li>';
    }).join('');
    return '' +
      '<div class="card' + (r.d ? '' : ' hot') + '" data-id="' + esc(r.id) + '">' +
        '<div class="rhead">' +
          '<div><div class="who">' + esc(r.reported.name || 'بدون اسم') + '</div>' +
          '<div class="id">' + esc(r.reported.id || '') + '</div></div>' +
          '<div class="id">' + esc(fmt(r.ts)) + '</div>' +
        '</div>' +
        '<div class="meta">' +
          (r.room ? '<span class="tag room">غرفة ' + esc(r.room) + '</span>' : '<span class="tag">بلاغ من بروفايل</span>') +
          '<span class="tag">بلّغ: ' + esc((r.reporter && r.reporter.name) || 'ضيف') + '</span>' +
          '<span class="tag">' + (tr.length===0?'بدون محادثة':tr.length===1?'رسالة واحدة':tr.length+' رسائل') + '</span>' +
          (r.d ? '<span class="tag done">اتعالج</span>' : '') +
        '</div>' +
        '<div class="tr' + (r.o ? ' open' : '') + '">' +
          (lines ? '<ul>' + lines + '</ul>' : '<div class="sub">مفيش محادثة مرفقة بالبلاغ.</div>') +
        '</div>' +
        '<div class="acts">' +
          (tr.length ? '<button class="ghost" data-a="tr">' + (r.o ? 'قفل المحادثة' : 'المحادثة') + '</button>' : '') +
          '<button class="danger" data-a="ban">حظر</button>' +
          (r.room ? '<button class="ghost" data-a="reply">رد في الغرفة</button>' : '') +
          (r.d ? '<button class="teal" data-a="undo">رجّع للقايمة</button>'
               : '<button class="teal" data-a="done">تم</button>') +
        '</div>' +
      '</div>';
  }
  function emptyBox(txt) {
    return '<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">' +
      '<path d="M12 3l7 3v6c0 4.2-2.9 7.7-7 9-4.1-1.3-7-4.8-7-9V6l7-3z"/><path d="M9 12l2 2 4-4"/></svg>' +
      '<div>' + esc(txt) + '</div></div>';
  }
  function renderReports() {
    var list = $('listR');
    var s = q.toLowerCase();
    var rows = reports.filter(function (r) { return !s || hay(r).indexOf(s) >= 0; });
    list.innerHTML = rows.length ? rows.map(card).join('') : emptyBox(q ? 'مفيش نتايج للبحث ده' : 'مفيش بلاغات لسه');
  }
  function findR(id) { for (var i = 0; i < reports.length; i++) if (reports[i].id === id) return reports[i]; return null; }

  $('listR').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-a]') : null;
    if (!b) return;
    var host = b.closest('[data-id]');
    var r = host ? findR(host.getAttribute('data-id')) : null;
    if (!r) return;
    var a = b.getAttribute('data-a');

    if (a === 'tr') {
      var box = host.querySelector('.tr');
      box.classList.toggle('open');
      r.o = box.classList.contains('open') ? 1 : 0;
      b.textContent = r.o ? 'قفل المحادثة' : 'المحادثة';
      save();
      return;
    }
    if (a === 'done') { r.d = 1; save(); renderReports(); toast('اتشال من القايمة'); return; }
    if (a === 'undo') { r.d = 0; save(); renderReports(); toast('رجع للقايمة'); return; }

    if (a === 'ban') {
      if (!r.reported.id) { toast('مفيش كود للجهاز ده'); return; }
      ask({
        title: 'حظر ' + (r.reported.name || ''),
        body: 'الكود: ' + r.reported.id + ' — الحظر بيمنع الجهاز ده من فتح التطبيق.',
        ph: 'سبب الحظر (اختياري)',
        ok: 'حظر الجهاز', danger: true
      }).then(function (reason) {
        if (reason === null) return;
        BD.banDevice(r.reported.id, { reason: String(reason || ''), by: 'admin' });
        bans[r.reported.id] = { deviceId: r.reported.id, reason: String(reason || ''), ts: Date.now() };
        r.d = 1; save(); render(); toast('اتحظر — قايمة المحظورين اتحدثت');
      });
      return;
    }
    if (a === 'reply') {
      ask({
        title: 'رد في غرفة ' + r.room,
        body: 'الرسالة هتظهر في الشات باسم الإدارة.',
        ph: 'اكتب الرد', ok: 'إرسال'
      }).then(function (txt) {
        if (txt === null) return;
        var v = String(txt || '').trim();
        if (!v) { toast('مفيش نص'); return; }
        BD.publishRoom(r.room, { name: 'الإدارة', text: v });
        r.d = 1; save(); renderReports(); toast('الرد اتبعت للغرفة');
      });
      return;
    }
  });

  /* ---------- bans ---------- */
  function renderBans() {
    var ids = Object.keys(bans);
    var s = q2.toLowerCase();
    if (s) ids = ids.filter(function (id) {
      var b = bans[id];
      return (id + ' ' + (b.reason || '')).toLowerCase().indexOf(s) >= 0;
    });
    var list = $('listB');
    if (!ids.length) { list.innerHTML = emptyBox(q2 ? 'مفيش نتايج' : 'مفيش أجهزة محظورة'); return; }
    list.innerHTML = ids.sort(function (a, b) { return (bans[b].ts || 0) - (bans[a].ts || 0); }).map(function (id) {
      var b = bans[id];
      return '<div class="card" data-bid="' + esc(id) + '">' +
        '<div class="rhead"><div><div class="who" style="font-family:ui-monospace,monospace;font-size:13px;direction:ltr;text-align:right">' + esc(id) + '</div>' +
        '<div class="sub">' + (b.reason ? 'السبب: ' + esc(b.reason) : 'بدون سبب مسجّل') + '</div></div>' +
        '<div class="id">' + esc(fmt(b.ts)) + '</div></div>' +
        '<div class="acts"><button class="teal" data-a="unban">فك الحظر</button></div>' +
        '</div>';
    }).join('');
  }
  $('listB').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-a="unban"]') : null;
    if (!b) return;
    var host = b.closest('[data-bid]');
    var id = host ? host.getAttribute('data-bid') : '';
    if (!id) return;
    ask({ title: 'فك حظر ' + id, body: 'الجهاز هيرجع يقدر يفتح التطبيق على طول.', ok: 'فك الحظر', noInput: true })
      .then(function (ok) {
        if (ok === null) return;
        BD.publish(NS + '/bans/' + id, '', { retain: true });
        delete bans[id];
        reports.forEach(function (r) { if (r.reported && r.reported.id === id) r.d = 1; });
        save(); render(); toast('اتفك الحظر');
      });
  });
  function refreshBans() {
    if (!BD || !BD.listBans) return;
    toast('بيحدّث…');
    BD.listBans(function (found) {
      bans = found || {};
      renderBans(); renderCounts();
      toast('قايمة المحظورين اتحدثت');
    });
  }
  $('refreshBans').addEventListener('click', refreshBans);

  /* ---------- counters + paint ---------- */
  function renderCounts() {
    var pending = reports.filter(function (r) { return !r.d; }).length;
    $('cCnt').innerHTML = 'بلاغات: <b>' + pending + '</b>' + (reports.length > pending ? ' / ' + reports.length : '');
    $('cBan').innerHTML = 'محظورين: <b>' + Object.keys(bans).length + '</b>';
  }
  function render() { renderReports(); renderBans(); renderCounts(); }

  /* ---------- tabs ---------- */
  var panes = { reports: 'pane-reports', bans: 'pane-bans', set: 'pane-set' };
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () {
      var k = t.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (x) {
        x.setAttribute('aria-selected', x === t ? 'true' : 'false');
      });
      Object.keys(panes).forEach(function (p) { $(panes[p]).hidden = p !== k; });
      if (k === 'bans') refreshBans();
    });
  });

  /* ---------- search ---------- */
  $('q').addEventListener('input', function (e) { q = e.target.value || ''; renderReports(); });
  $('q2').addEventListener('input', function (e) { q2 = e.target.value || ''; renderBans(); });

  /* ---------- settings ---------- */
  function fillTg() {
    if (!BD) return;
    $('tg').value = BD.tgToken() || '';
    $('tc').value = BD.tgChat() || '';
  }
  $('saveTg').addEventListener('click', function () {
    if (!BD) return;
    BD.setTgToken($('tg').value.trim());
    BD.setTgChat($('tc').value.trim());
    paintTg(); toast('اتحفظ');
  });
  $('testTg').addEventListener('click', function () {
    if (!BD) return;
    if (!BD.tgToken() || !BD.tgChat()) { toast('حط التوكن والشات الأول'); return; }
    tgSend('اختبار من كونسول Boda Chat — الاتصال شغال.');
    toast('بعتناه — شوف تليجرام');
  });
  $('clearAll').addEventListener('click', function () {
    ask({ title: 'مسح السجل المحلي', body: 'كل البلاغات المتسجلة في المتصفح ده هتتشال.', ok: 'مسح', danger: true, noInput: true })
      .then(function (ok) {
        if (ok === null) return;
        reports = []; save(); render(); toast('اتمسح');
      });
  });

  /* ---------- boot ---------- */
  load();
  fillTg();
  paintTg();
  render();
  setMq(false);
  $('brokerName').textContent = BROKER;
  $('nsName').textContent = NS;

  if (!BD) {
    toast('config.js مش محمّل');
    return;
  }
  BD.subscribe(NS + '/admin/echo', function () { lastEcho = Date.now(); setMq(true); });
  function ping() { try { BD.publish(NS + '/admin/echo', { t: 'echo', ts: Date.now() }); } catch (e) {} }
  ping();
  setInterval(ping, 15000);
  setInterval(function () { if (Date.now() - lastEcho > 32000) setMq(false); }, 6000);

  BD.onReports(function (m) {
    if (!m || !m.id) return;
    for (var i = 0; i < reports.length; i++) if (reports[i].id === m.id) return;
    var rec = {
      id: m.id, ts: m.ts || Date.now(),
      reporter: m.reporter || {}, reported: m.reported || {},
      room: m.room || '', transcript: m.transcript || [], d: 0, o: 0
    };
    reports.unshift(rec);
    save(); render();
    tgReport(rec);
    toast('بلاغ جديد');
  });

  setTimeout(refreshBans, 2500);
})();
