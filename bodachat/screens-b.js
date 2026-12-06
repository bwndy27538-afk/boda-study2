/* Boda Chat — screens B: rooms, room (seats/gifts/chat/settings), gift catalogue, VIP, leaderboard */
(function () {
  'use strict';
  var B = window.BDC, S = B.S, t = B.t, ic = B.ic, esc = B.esc, go = B.go, SC = B.SCREENS, NS = B.NS, TOKEN = B.TOKEN;

  function meta(code) {
    try { return JSON.parse(localStorage.getItem('bdc.meta.' + code) || '{}') || {}; } catch (e) { return {}; }
  }
  function setMeta(code, m) { try { localStorage.setItem('bdc.meta.' + code, JSON.stringify(m)); } catch (e) {} }

  /* ---------------- rooms list ---------------- */
  SC.rooms = function (opts) {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('rooms')) + '</b><small>' + esc(t('roomsSub')) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad">' +
      '<div class="card"><div class="kick">' + esc(t('joinByCode')) + '</div>' +
      '<div class="field" style="margin:8px 0 0"><input class="input" id="code" dir="ltr" placeholder="GOLD" style="text-align:left;font-family:ui-monospace,monospace;letter-spacing:.1em">' +
      '<button class="btn" id="join" style="margin-top:10px">' + esc(t('enter')) + '</button></div></div>' +
      '<div class="sec"><h4>' + esc(t('myRooms')) + '</h4></div><div id="mine"></div>' +
      '<div class="sec"><h4>' + esc(t('rooms')) + '</h4><a href="#" id="cat">' + esc(t('giftCatalog')) + '</a></div><div id="all"></div>' +
      '<div style="height:18px"></div></div></div>' + B.tabbar('rooms');
    B.wireTabs(el);
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelector('#cat').addEventListener('click', function (e) { e.preventDefault(); go('gifts'); });
    function join(c) {
      var v = String(c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '');
      if (v.length < 3) { B.toast(S.lang === 'en' ? 'Code needs 3+ characters' : 'الكود ٣ حروف على الأقل'); return; }
      go('room', { code: v });
    }
    el.querySelector('#join').addEventListener('click', function () { join(el.querySelector('#code').value); });
    el.querySelector('#code').addEventListener('keydown', function (e) { if (e.key === 'Enter') join(e.target.value); });
    var mine = (S.rooms || []).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 8);
    el.querySelector('#mine').innerHTML = mine.length ? mine.map(function (c) {
      return '<button class="row" data-c="' + esc(c) + '"><span class="ic">' + ic('mic', 19) + '</span>' +
        '<span class="tx"><b>' + esc(c) + '</b><small>' + esc(t('room')) + '</small></span><span class="go">' + ic('fwd', 15) + '</span></button>';
    }).join('') : '<div class="empty">' + ic('mic', 36) + '<b>' + esc(t('quiet')) + '</b><small>' + esc(t('quietSub')) + '</small></div>';
    el.querySelector('#all').innerHTML = B.ROOMS.map(function (r) {
      return '<button class="row" data-room="' + r.c + '"><span class="ic">' + ic('mic', 19) + '</span>' +
        '<span class="tx"><b>' + esc(r.n[S.lang === 'en' ? 1 : 0]) + '</b><small>' + esc(r.s[S.lang === 'en' ? 1 : 0]) + ' · ' + r.c + '</small></span>' +
        '<span class="go">' + ic('fwd', 15) + '</span></button>';
    }).join('');
    el.querySelectorAll('[data-c],[data-room]').forEach(function (b) {
      b.addEventListener('click', function () { go('room', { code: b.getAttribute('data-c') || b.getAttribute('data-room') }); });
    });
    return { el: el, mount: function () { if (opts && opts.prompt) el.querySelector('#code').focus(); } };
  };

  /* ---------------- room ---------------- */
  SC.room = function (opts) {
    var code = String(opts.code || 'GOLD').toUpperCase();
    var el = document.createElement('div');
    el.className = 'screen';
    var m = meta(code);
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b id="rn">' + esc(m.name || code) + '</b><small id="rs">' + esc(m.topic || (t('seats') + ' 8 · ' + code)) + '</small></div>' +
      '<button class="ib" id="share">' + ic('users', 18) + '</button>' +
      '<button class="ib" id="gear">' + ic('gear', 18) + '</button></div>' +
      (opts.matched ? '<div style="margin:0 18px 4px;padding:9px 13px;border-radius:14px;background:rgba(56,214,196,.12);border:1px solid rgba(56,214,196,.3);color:#bff6ee;font-size:12.5px">' +
        esc(t('match')) + (opts.peer && opts.peer.name ? ' — ' + esc(opts.peer.name) : '') + '</div>' : '') +
      '<div class="seats" id="seats"></div>' +
      '<div id="seatHint" style="font-size:11px;color:var(--mut);text-align:center;margin:0 14px 6px;line-height:1.5"></div>' +
      '<div class="chat" id="chat" style="flex:1"></div>' +
      '<div class="giftbar" id="gifts"></div>' +
      '<div class="composer"><textarea id="txt" rows="1" placeholder="' + esc(t('sayHi')) + '"></textarea>' +
      '<button class="ib" id="mic">' + ic('mic', 18) + '</button>' +
      '<button class="ib gold" id="send">' + ic('send', 19) + '</button></div>';

    var seatsEl = el.querySelector('#seats'), chat = el.querySelector('#chat'), offs = [];
    var seats = []; for (var i = 0; i < 8; i++) seats.push(null);
    var mySeat = -1, micOn = false;

    if (S.rooms.indexOf(code) < 0) { S.rooms = [code].concat(S.rooms || []).slice(0, 12); B.save(); }

    function paintSeats() {
      seatsEl.innerHTML = seats.map(function (s, i) {
        if (!s) return '<button class="seat empty" data-seat="' + i + '" aria-label="' + esc(t('tapSeat')) + '"><span class="slot">' + ic('plus', 18) + '</span></button>';
        var isHost = i === 0;
        return '<button class="seat' + (isHost ? ' host' : '') + '" data-seat="' + i + '">' +
          B.av(s.id, s.name, 52) + '<small>' + esc(s.name || t('guest')) + '</small>' +
          (s.mic ? '' : '<span class="mute">' + ic('micOff', 11) + '</span>') +
          (isHost ? '<span style="position:absolute;inset-inline-start:14%;top:4px;color:var(--gold)">' + ic('crown', 13) + '</span>' : '') + '</button>';
      }).join('');
      var hint = el.querySelector('#seatHint');
      if (hint) {
        var free = seats.filter(function (x) { return !x; }).length;
        hint.textContent = free ? t('tapSeat') : '';
        hint.hidden = !free;
      }
      seatsEl.querySelectorAll('[data-seat]').forEach(function (b) {
        b.addEventListener('click', function () {
          var idx = parseInt(b.getAttribute('data-seat'), 10);
          if (seats[idx] && seats[idx].id !== TOKEN) {
            if (seats[idx].id) go('user', { id: seats[idx].id, name: seats[idx].name });
            return;
          }
          takeSeat(idx);
        });
      });
    }
    function takeSeat(idx) {
      if (mySeat >= 0) BD.publish(NS + '/seats/' + code + '/' + mySeat, '', { retain: true });
      mySeat = idx;
      BD.publish(NS + '/seats/' + code + '/' + idx, { id: TOKEN, name: S.name || t('guest'), mic: micOn, ts: Date.now() }, { retain: true });
      B.tone(700, .1, 'sine', .05);
      addSys(t('holdSeat') + ' #' + (idx + 1));
    }
    function addMsg(m) {
      var mine = m.id === TOKEN;
      var d = document.createElement('div');
      if (m.t === 'sys' || m.t === 'gift') {
        d.className = 'msg sys';
        d.innerHTML = m.t === 'gift'
          ? esc((m.name || '') + ' ' + (S.lang === 'en' ? 'sent ' : 'بعت ') + m.gift + ' ' + ic('gift', 12))
          : esc(m.text);
      } else {
        d.className = 'msg ' + (mine ? 'me' : 'them');
        d.innerHTML = (mine ? '' : '<span class="who" data-uid="' + esc(m.id || '') + '" data-name="' + esc(m.name || '') + '" style="cursor:pointer">' + esc(m.name || t('guest')) + '</span>') + esc(m.text || '');
        if (!mine && m.id) {
          var f = document.createElement('button');
          f.style.cssText = 'float:inline-start;margin-inline-end:8px;color:var(--dim);padding:2px';
          f.innerHTML = ic('flag', 12);
          f.addEventListener('click', function () { report(m.id, m.name); });
          d.appendChild(f);
        }
      }
      chat.appendChild(d);
      chat.scrollTop = chat.scrollHeight;
      var emp = chat.querySelector('.empty');
      if (emp) emp.remove();
    }
    function addSys(x) { addMsg({ t: 'sys', text: x }); }
    function report(pid, pname) {
      var tr = (BD.history(code) || []).filter(function (h) { return h.mine || h.id === pid; })
        .map(function (h) { return { from: h.mine ? (S.name || 'me') : (h.name || '?'), text: h.text, ts: h.ts }; });
      var box = document.createElement('div');
      box.className = 'sheet';
      box.innerHTML = '<div class="box"><h3>' + esc(t('reportQ') + (pname || '')) + '</h3><p>' + esc(t('reportBody')) + '</p>' +
        '<div class="actions"><button class="btn danger" id="ry">' + esc(t('report')) + '</button>' +
        '<button class="btn ghost" id="rn">' + esc(t('cancel')) + '</button></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box) box.remove(); });
      box.querySelector('#rn').addEventListener('click', function () { box.remove(); });
      box.querySelector('#ry').addEventListener('click', function () {
        BD.submitReport({ reporter: { id: TOKEN, name: S.name || t('guest') }, reported: { id: pid, name: pname }, room: code, transcript: tr });
        box.remove(); B.toast(t('sentReview'));
      });
    }

    function send() {
      var ta = el.querySelector('#txt'), v = (ta.value || '').trim();
      if (!v) return;
      var m = { t: 'msg', id: TOKEN, name: S.name || t('guest'), text: v.slice(0, 300), ts: Date.now() };
      BD.publish(NS + '/room/' + code, m);
      BD.pushHistory(code, { id: TOKEN, name: S.name || t('guest'), text: m.text, mine: true, ts: m.ts });
      addMsg(m); ta.value = ''; B.xp(1); B.tone(760, .07, 'sine', .04);
    }

    /* gifts */
    el.querySelector('#gifts').innerHTML = B.GIFTS.map(function (g) {
      return '<button class="gift" data-gift="' + g.id + '">' + ic(g.ic, 26) + '<small>' + g.p + ' ' + esc(t('gems')) + '</small></button>';
    }).join('');
    el.querySelectorAll('[data-gift]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        var g = B.GIFTS.filter(function (x) { return x.id === b.getAttribute('data-gift'); })[0];
        if (!g) return;
        if (S.gems < g.p) { B.toast(t('notEnough')); return; }
        S.gems -= g.p; S.giftsSent++; B.save(); B.xp(4);
        BD.publish(NS + '/room/' + code, { t: 'gift', id: TOKEN, name: S.name || t('guest'), gift: g.n[S.lang === 'en' ? 1 : 0], ts: Date.now() });
        B.burst(ev.clientX || innerWidth / 2, ev.clientY || innerHeight - 150);
        B.flyGift(g.ic, ev.clientX || innerWidth / 2, ev.clientY || innerHeight - 150, 54);
        B.tone(900, .16, 'triangle', .06);
        addSys(t('sentGift') + ' ' + g.n[S.lang === 'en' ? 1 : 0]);
      });
    });

    el.querySelector('#send').addEventListener('click', send);
    el.querySelector('#txt').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    el.querySelector('#mic').addEventListener('click', function () {
      micOn = !micOn;
      el.querySelector('#mic').innerHTML = ic(micOn ? 'mic' : 'micOff', 18);
      el.querySelector('#mic').classList.toggle('gold', micOn);
      if (mySeat >= 0) BD.publish(NS + '/seats/' + code + '/' + mySeat, { id: TOKEN, name: S.name || t('guest'), mic: micOn, ts: Date.now() }, { retain: true });
      B.toast(micOn ? t('micOn') : t('micOff'));
      B.tone(micOn ? 720 : 420, .1, 'sine', .05);
    });
    el.querySelector('#gear').addEventListener('click', function () { go('roomsettings', { code: code }); });
    el.querySelector('#share').addEventListener('click', function () {
      B.copy(location.origin + location.pathname + '?room=' + code);
    });
    el.querySelector('#bk').addEventListener('click', function () {
      if (mySeat >= 0) BD.publish(NS + '/seats/' + code + '/' + mySeat, '', { retain: true });
      offs.forEach(function (f) { try { f(); } catch (e) {} });
      B.back();
    });

    return {
      el: el,
      mount: function () {
        paintSeats();
        (BD.history(code) || []).slice(-30).forEach(function (h) {
          addMsg({ id: h.mine ? TOKEN : (h.id || 'x'), name: h.name, text: h.text });
        });
        if (!chat.querySelector('.msg')) {
          var e = document.createElement('div');
          e.className = 'empty';
          e.innerHTML = ic('mic', 38) + '<b>' + esc(t('quiet')) + '</b><small>' + esc(t('quietSub')) + '</small>' +
            '<button class="btn ghost sm" id="cp" style="max-width:220px">' + esc(t('share')) + '</button>';
          chat.appendChild(e);
          e.querySelector('#cp').addEventListener('click', function () {
            B.copy(location.origin + location.pathname + '?room=' + code);
          });
        }
        offs.push(BD.subscribe(NS + '/room/' + code, function (topic, txt) {
          var x; try { x = JSON.parse(txt); } catch (err) { return; }
          if (!x || x.id === TOKEN) return;
          if (x.t === 'msg') { addMsg(x); BD.pushHistory(code, { id: x.id, name: x.name, text: x.text, mine: false, ts: x.ts }); B.tone(520, .07, 'sine', .035); }
          else if (x.t === 'gift') { addMsg(x); B.flyGift('gift', innerWidth / 2, innerHeight - 220, 40); }
          else if (x.t === 'sys') { addSys(x.text); }
        }));
        for (var i = 0; i < 8; i++) {
          (function (idx) {
            offs.push(BD.subscribe(NS + '/seats/' + code + '/' + idx, function (topic, txt) {
              if (!txt) { seats[idx] = null; paintSeats(); return; }
              var s; try { s = JSON.parse(txt); } catch (e) { return; }
              seats[idx] = s; paintSeats();
            }));
          })(i);
        }
        offs.push(BD.subscribe(NS + '/roommeta/' + code, function (topic, txt) {
          var mm; try { mm = JSON.parse(txt); } catch (e) { return; }
          if (!mm) return;
          setMeta(code, mm);
          var rn = el.querySelector('#rn'), rs = el.querySelector('#rs');
          if (rn && mm.name) rn.textContent = mm.name;
          if (rs && mm.topic) rs.textContent = mm.topic;
        }));
        if (seats[0] == null && !opts.matched) takeSeat(0);
        else if (seats.indexOf(null) >= 0 && opts.matched) takeSeat(seats.indexOf(null));
        BD.publish(NS + '/room/' + code, { t: 'sys', text: (S.name || t('guest')) + ' ' + t('joinedRoom'), ts: Date.now() });
      }
    };
  };

  /* ---------------- room settings ---------------- */
  SC.roomsettings = function (opts) {
    var code = String(opts.code || 'GOLD').toUpperCase();
    var m = meta(code), el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('roomSettings')) + '</b><small>' + esc(code) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad">' +
      '<div class="field"><label>' + esc(t('roomName')) + '</label><input class="input" id="rn" maxlength="24" value="' + esc(m.name || code) + '"></div>' +
      '<div class="field"><label>' + esc(t('topic')) + '</label><input class="input" id="rt" maxlength="40" value="' + esc(m.topic || '') + '"></div>' +
      '<div class="field"><label>' + esc(t('bg')) + '</label><div class="tags" id="bg">' +
      ['#2a1030', '#0f2233', '#241033', '#123024', '#33220f'].map(function (c) {
        return '<button class="sw ' + (m.bg === c ? 'on' : '') + '" data-bg="' + c + '" style="background:' + c + '"></button>';
      }).join('') + '</div></div>' +
      '<div class="field"><label>' + esc(t('whoPost')) + '</label><div class="seg" id="wp">' +
      '<button data-w="all" class="' + ((m.post || 'all') === 'all' ? 'on' : '') + '">' + esc(t('everyone')) + '</button>' +
      '<button data-w="host" class="' + (m.post === 'host' ? 'on' : '') + '">' + esc(t('hostOnly')) + '</button></div></div>' +
      '<button class="btn" id="save" style="margin-top:14px">' + esc(t('save')) + '</button>' +
      '<p class="note">' + esc(S.lang === 'en' ? 'These settings are shared with everyone who joins the same code.' : 'الإعدادات دي بتتشارك مع كل اللي داخلين نفس الكود.') + '</p>' +
      '<div style="height:24px"></div></div></div>';
    var bg = m.bg || '';
    el.querySelector('#bk').addEventListener('click', function () { go('room', { code: code }); });
    el.querySelectorAll('[data-bg]').forEach(function (b) {
      b.addEventListener('click', function () {
        bg = b.getAttribute('data-bg');
        el.querySelectorAll('[data-bg]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
    });
    el.querySelectorAll('[data-w]').forEach(function (b) {
      b.addEventListener('click', function () {
        el.querySelectorAll('[data-w]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
    });
    el.querySelector('#save').addEventListener('click', function () {
      var sel = el.querySelector('[data-w].on');
      var mm = {
        name: (el.querySelector('#rn').value || '').trim().slice(0, 24),
        topic: (el.querySelector('#rt').value || '').trim().slice(0, 40),
        bg: bg, post: sel ? sel.getAttribute('data-w') : 'all', by: S.name || ''
      };
      setMeta(code, mm);
      BD.publish(NS + '/roommeta/' + code, mm, { retain: true });
      B.toast(t('saved')); B.tone(720, .12, 'sine', .06);
      go('room', { code: code });
    });
    return { el: el };
  };

  /* ---------------- gift catalogue ---------------- */
  SC.gifts = function (opts) {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('giftCatalog')) + '</b><small>' + esc(t('balance') + ': ' + S.gems + ' ' + t('gems')) + '</small></div>' +
      '<button class="ib gold" id="vip">' + ic('gem', 18) + '</button></div>' +
      '<div class="scroll"><div class="pad"><div class="tags" style="gap:10px;justify-content:center">' +
      B.GIFTS.map(function (g) {
        return '<button class="card" data-g="' + g.id + '" style="width:calc(50% - 6px);display:grid;place-items:center;gap:6px;padding:18px 10px">' +
          '<span style="color:var(--gold)">' + ic(g.ic, 40) + '</span><b style="font-size:14px">' + esc(g.n[S.lang === 'en' ? 1 : 0]) + '</b>' +
          '<small class="pill gold">' + g.p + ' ' + esc(t('gems')) + '</small></button>';
      }).join('') + '</div>' +
      '<p class="note">' + esc(S.lang === 'en' ? 'Each gift has its own send effect. Pick one and send it to the room you are in.' : 'كل هدية ليها تأثير إرسال مختلف. اختار واحدة وابعتها للغرفة اللي انت فيها.') + '</p>' +
      '<div style="height:20px"></div></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelector('#vip').addEventListener('click', function () { go('vip'); });
    el.querySelectorAll('[data-g]').forEach(function (b) {
      b.addEventListener('click', function (ev) {
        var g = B.GIFTS.filter(function (x) { return x.id === b.getAttribute('data-g'); })[0];
        if (!g) return;
        if (S.gems < g.p) { B.toast(t('notEnough')); return; }
        S.gems -= g.p; S.giftsSent++; B.save(); B.xp(4);
        B.burst(ev.clientX || innerWidth / 2, ev.clientY || innerHeight / 2);
        B.flyGift(g.ic, ev.clientX || innerWidth / 2, ev.clientY || innerHeight / 2, 60);
        B.tone(900, .18, 'triangle', .06);
        var box = document.createElement('div');
        box.className = 'sheet';
        box.innerHTML = '<div class="box"><h3>' + esc(g.n[S.lang === 'en' ? 1 : 0]) + '</h3>' +
          '<p>' + esc(t('sendTo') + ' ' + t('rooms')) + '</p><div id="rl"></div></div>';
        document.body.appendChild(box);
        var rl = box.querySelector('#rl');
        rl.innerHTML = (S.rooms.length ? S.rooms : ['GOLD']).slice(0, 6).map(function (c) {
          return '<button class="row" data-r="' + esc(c) + '"><span class="ic">' + ic('mic', 18) + '</span>' +
            '<span class="tx"><b>' + esc(c) + '</b><small>' + esc(t('room')) + '</small></span></button>';
        }).join('');
        rl.querySelectorAll('[data-r]').forEach(function (r) {
          r.addEventListener('click', function () {
            var c = r.getAttribute('data-r');
            BD.publish(NS + '/room/' + c, { t: 'gift', id: TOKEN, name: S.name || t('guest'), gift: g.n[S.lang === 'en' ? 1 : 0], ts: Date.now() });
            box.remove(); B.toast(t('sentGift'));
            go('room', { code: c });
          });
        });
        box.addEventListener('click', function (e) { if (e.target === box) box.remove(); });
      });
    });
    return { el: el };
  };

  /* ---------------- VIP + diamonds ---------------- */
  SC.vip = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('vip')) + '</b><small>' + esc(t('vipSub')) + '</small></div>' +
      '<span class="pill gold">' + ic('gem', 13) + ' ' + S.gems + '</span></div>' +
      '<div class="scroll"><div class="pad">' +
      '<div class="vipcard"><div style="display:flex;align-items:center;gap:12px">' +
      '<span style="color:var(--gold)">' + ic('crown', 38) + '</span>' +
      '<div><b style="font-size:17px">' + esc(S.vip ? ('VIP ' + S.vip) : t('vip')) + '</b>' +
      '<div class="sub">' + esc(t('balance') + ': ' + S.gems + ' ' + t('gems')) + '</div></div></div></div>' +
      '<div class="sec"><h4>' + esc(t('vipTiers')) + '</h4></div>' +
      B.VIP.map(function (v) {
        var owned = S.vip >= v.t;
        return '<div class="card" style="margin-bottom:10px"><div style="display:flex;align-items:center;gap:10px">' +
          '<span style="color:var(--gold)">' + ic('crown', 24) + '</span>' +
          '<div style="flex:1"><b>' + esc(v.n[S.lang === 'en' ? 1 : 0]) + '</b>' +
          '<div class="sub" style="font-size:12px">' + v.perks.map(function (p) { return esc(p[S.lang === 'en' ? 2 : 1]); }).join(' · ') + '</div></div>' +
          (owned ? '<span class="pill teal">' + esc(t('yes')) + '</span>' :
            '<button class="btn sm" data-buy="' + v.t + '" style="width:auto">' + v.p + ' ' + esc(t('gems')) + '</button>') +
          '</div></div>';
      }).join('') +
      '<div class="sec"><h4>' + esc(t('gems')) + '</h4></div>' +
      '<div class="tags">' + [100, 500, 1500, 4000].map(function (n) {
        return '<button class="btn ghost sm" data-top="' + n + '" style="width:auto">+ ' + n + ' ' + esc(t('gems')) + '</button>';
      }).join('') + '</div>' +
      '<p class="note">' + esc(t('demoPay')) + '</p>' +
      '<div class="sec"><h4>' + esc(t('leaderboard')) + '</h4></div><div id="lb"></div>' +
      '<div style="height:20px"></div></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelectorAll('[data-buy]').forEach(function (b) {
      b.addEventListener('click', function () {
        var tier = parseInt(b.getAttribute('data-buy'), 10);
        var v = B.VIP.filter(function (x) { return x.t === tier; })[0];
        if (!v) return;
        if (S.gems < v.p) { B.toast(t('notEnough')); return; }
        S.gems -= v.p; S.vip = Math.max(S.vip, tier); B.save();
        B.tone(880, .2, 'triangle', .07); B.toast(t('saved')); go('vip');
      });
    });
    el.querySelectorAll('[data-top]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.gems += parseInt(b.getAttribute('data-top'), 10); B.save();
        B.tone(820, .14, 'sine', .06); B.toast(t('saved')); go('vip');
      });
    });
    function paintLb() {
      var wrap = el.querySelector('#lb');
      if (!wrap) return;
      var rows = B.livePeople().map(function (p) { return { id: p.id, name: p.d.name, lvl: p.d.lvl || 1, me: false }; });
      rows.push({ id: TOKEN, name: S.name || t('guest'), lvl: B.level(), me: true });
      rows.sort(function (a, b) { return b.lvl - a.lvl; });
      wrap.innerHTML = rows.slice(0, 10).map(function (r, i) {
        return '<div class="lb' + (r.me ? ' me' : '') + '"><span class="rank">' + (i + 1) + '</span>' +
          B.av(r.id, r.name, 34) + '<span style="flex:1;min-width:0"><b style="font-size:13.5px">' + esc(r.name) + (r.me ? ' (' + esc(t('you')) + ')' : '') + '</b>' +
          '<small style="display:block;color:var(--mut);font-size:11px">' + esc(t('level') + ' ' + r.lvl) + '</small></span>' +
          (i === 0 ? '<span style="color:var(--gold)">' + ic('trophy', 18) + '</span>' : '') + '</div>';
      }).join('');
    }
    return { el: el, mount: function () { paintLb(); B.onPresence(paintLb); } };
  };
})();
