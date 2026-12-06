/* Boda Chat — screens A: splash, setup, home, soul game */
(function () {
  'use strict';
  var B = window.BDC, S = B.S, t = B.t, ic = B.ic, esc = B.esc, go = B.go, SC = B.SCREENS;

  function tabbar(active) {
    var tabs = [
      { k: 'home', i: 'home' }, { k: 'rooms', i: 'mic' }, { k: 'soul', i: 'spark', mid: 1 },
      { k: 'moments', i: 'comment' }, { k: 'profile', i: 'user' }
    ];
    return '<div class="tabs">' + tabs.map(function (x) {
      return '<button class="tab' + (x.mid ? ' mid' : '') + (active === x.k ? ' on' : '') + '" data-tab="' + x.k + '">' +
        '<span class="ic">' + ic(x.i, 21) + '</span><span>' + esc(t(x.k)) + '</span></button>';
    }).join('') + '</div>';
  }
  function wireTabs(root) {
    root.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { B.tone(600, .06, 'sine', .035); go(b.getAttribute('data-tab')); });
    });
  }
  B.tabbar = tabbar; B.wireTabs = wireTabs;

  function topbar(o) {
    return '<div class="topbar">' + (o.left || '') +
      '<div class="who"><b>' + esc(o.title) + '</b><small>' + esc(o.sub || '') + '</small></div>' +
      (o.right || '') + '</div>';
  }

  /* ---------------- splash ---------------- */
  SC.splash = function () {
    var el = document.createElement('div');
    el.className = 'splash';
    el.innerHTML = '<div class="in">' + B.logo(104) + '<h1 class="gold">Boda Chat</h1>' +
      '<p>' + esc(t('tagline')) + '</p><div class="bar"><i></i></div></div>';
    return {
      el: el,
      mount: function () {
        var bar = el.querySelector('.bar i'), p = 0;
        var tm = setInterval(function () {
          p = Math.min(100, p + 14 + Math.random() * 16);
          bar.style.width = p + '%';
          if (p >= 100) {
            clearInterval(tm);
            setTimeout(function () { go(S.name ? 'home' : 'setup'); }, 260);
          }
        }, 65);
      }
    };
  };

  /* ---------------- setup ---------------- */
  SC.setup = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    var AR = ['موسيقى', 'سفر', 'أفلام', 'قهوة', 'قراءة', 'رياضة', 'تصوير', 'طبخ', 'ليل', 'بحر'];
    var EN = ['Music', 'Travel', 'Films', 'Coffee', 'Books', 'Sport', 'Photos', 'Cooking', 'Nights', 'Sea'];
    var tags = S.lang === 'en' ? EN : AR;
    el.innerHTML = '<div class="grain"></div><div class="scroll"><div class="pad" style="padding-top:calc(env(safe-area-inset-top) + 22px);text-align:center">' +
      B.logo(56) + '<h2 class="h1 ruqaa gold" style="margin-top:8px">' + esc(t('setupTitle')) + '</h2>' +
      '<p class="sub">' + esc(t('setupSub')) + '</p></div>' +
      '<div style="display:flex;justify-content:center;margin:16px 0 4px">' +
      '<div id="ph" style="width:112px;height:112px;border-radius:50%;display:grid;place-items:center;font-size:34px;font-weight:800;color:#2a1b05;background-size:cover;background-position:center;background-image:linear-gradient(135deg,#f6d79a,#d9a441);box-shadow:0 0 0 2px rgba(242,201,107,.7),0 0 0 9px rgba(242,201,107,.1),0 20px 44px -22px #000;position:relative">' +
      (S.photo ? '' : esc((S.name || 'ب').slice(0, 1))) +
      '<span style="position:absolute;bottom:-2px;inset-inline-start:-2px;width:34px;height:34px;border-radius:50%;background:#160f1e;border:1px solid rgba(242,201,107,.5);display:grid;place-items:center;color:var(--gold)">' + ic('camera', 16) + '</span></div></div>' +
      '<div class="pad">' +
      '<div class="field"><label>' + esc(t('name')) + '</label><input class="input" id="nm" maxlength="18" placeholder="' + esc(t('namePh')) + '" value="' + esc(S.name || '') + '"></div>' +
      '<div style="display:flex;gap:10px"><div class="field" style="flex:.7"><label>' + esc(t('age')) + '</label>' +
      '<input class="input" id="ag" type="number" inputmode="numeric" min="13" max="99" placeholder="18" value="' + (S.age || '') + '"></div>' +
      '<div class="field" style="flex:1.3"><label>' + esc(t('gender')) + '</label><div class="seg" id="gd">' +
      '<button data-g="m" class="' + (S.gender === 'm' ? 'on' : '') + '">' + esc(t('male')) + '</button>' +
      '<button data-g="f" class="' + (S.gender === 'f' ? 'on' : '') + '">' + esc(t('female')) + '</button></div></div></div>' +
      '<div class="field"><label>' + esc(t('bio')) + '</label><textarea class="input" id="bio" maxlength="120" placeholder="' + esc(t('bioPh')) + '">' + esc(S.bio || '') + '</textarea></div>' +
      '<div class="field"><label>' + esc(t('tags')) + '</label><div class="tags" id="tg">' + tags.map(function (x, i) {
        return '<button class="tag' + (S.tags.indexOf(x) >= 0 ? ' on' : '') + '" data-t="' + i + '">' + esc(x) + '</button>';
      }).join('') + '</div></div>' +
      '<button class="btn" id="done" style="margin-top:6px">' + esc(t('start')) + '</button>' +
      '<p class="note">' + esc(t('setupNote')) + '</p><div style="height:28px"></div></div></div>';

    var ph = el.querySelector('#ph');
    if (S.photo) ph.style.backgroundImage = 'url(' + S.photo + ')';
    ph.addEventListener('click', function () {
      B.pickImage(320, .72).then(function (d) {
        if (!d) return;
        S.photo = d; B.save();
        ph.style.backgroundImage = 'url(' + d + ')';
        ph.childNodes[0].nodeValue = '';
        B.toast(t('photoSaved')); B.tone(760, .12, 'sine', .05);
      });
    });
    el.querySelectorAll('[data-g]').forEach(function (b) {
      b.addEventListener('click', function () {
        el.querySelectorAll('[data-g]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); S.gender = b.getAttribute('data-g');
      });
    });
    el.querySelectorAll('[data-t]').forEach(function (b) {
      b.addEventListener('click', function () {
        var label = tags[parseInt(b.getAttribute('data-t'), 10)];
        b.classList.toggle('on');
        var at = S.tags.indexOf(label);
        if (b.classList.contains('on')) { if (at < 0) S.tags.push(label); }
        else if (at >= 0) S.tags.splice(at, 1);
      });
    });
    el.querySelector('#done').addEventListener('click', function () {
      var nm = (el.querySelector('#nm').value || '').trim();
      var ag = parseInt(el.querySelector('#ag').value, 10);
      if (nm.length < 2) { B.toast(t('needName')); return; }
      if (!ag || ag < 13) { B.toast(t('needAge')); return; }
      S.name = nm; S.age = ag; S.bio = (el.querySelector('#bio').value || '').trim().slice(0, 120);
      if (!S.gender) S.gender = 'm';
      S.joined = S.joined || Date.now();
      B.save(); B.beat(); B.tone(680, .16, 'sine', .06);
      go('home');
    });
    return { el: el };
  };

  /* ---------------- home ---------------- */
  var ROOMS = [
    { c: 'GOLD', n: ['غرفة الذهب', 'The gold room'], s: ['كلام هادي وموسيقى', 'Calm talk and music'] },
    { c: 'MOON', n: ['تحت القمر', 'Under the moon'], s: ['حكايات لآخر الليل', 'Late night stories'] },
    { c: 'LAUGH', n: ['ضحك وطاقة', 'Laughs'], s: ['نكت وطاقة حلوة', 'Jokes and good energy'] },
    { c: 'SOUL', n: ['لمة الروح', 'Soul lounge'], s: ['كلام من القلب', 'Straight from the heart'] }
  ];
  B.ROOMS = ROOMS;

  SC.home = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="me" style="padding:0;overflow:hidden">' + B.av(B.TOKEN, S.name, 42, S.photo) + '</button>' +
      '<div class="who"><b>' + esc(t('hello') + ' ' + (S.name || t('guest'))) + '</b>' +
      '<small>' + esc(S.lang === 'en' ? 'Level ' + B.level() : 'المستوى ' + B.level()) + ' · ' + esc(t('welcome')) + '</small></div>' +
      '<button class="ib" id="notif">' + ic('bell', 19) + '<span class="notifdot"></span></button></div>' +
      '<div class="scroll">' +
      '<div class="hero"><div class="orb">' + ic('spark', 42) + '</div>' +
      '<h3 class="gold">' + esc(t('matchTitle')) + '</h3><p>' + esc(t('matchSub')) + '</p>' +
      '<button class="btn" id="match">' + ic('bolt', 18) + esc(t('match')) + '</button>' +
      '<div class="alt"><button id="vmatch">' + ic('phone', 14) + esc(t('voiceMatch')) + '</button>' +
      '<button id="join">' + ic('door', 14) + esc(t('joinByCode')) + '</button></div></div>' +
      '<div class="sec" style="padding:0 18px"><h4>' + esc(t('onlineNow')) + '</h4><span class="pill gold" id="cnt">0</span></div>' +
      '<div class="hstrip" id="strip"></div>' +
      '<div class="sec" style="padding:0 18px"><h4>' + esc(t('rooms')) + '</h4><a href="#" id="allRooms">' + esc(t('all')) + '</a></div>' +
      '<div class="pad" id="rooms"></div>' +
      '<div class="sec" style="padding:0 18px"><h4>' + esc(t('moments')) + '</h4><a href="#" id="allMoments">' + esc(t('all')) + '</a></div>' +
      '<div class="pad" id="preview"></div><div style="height:18px"></div></div>' + tabbar('home');

    wireTabs(el);
    el.querySelector('#me').addEventListener('click', function () { go('profile'); });
    el.querySelector('#notif').addEventListener('click', function () { go('notif'); });
    el.querySelector('#match').addEventListener('click', function () { B.startMatch('text'); });
    el.querySelector('#vmatch').addEventListener('click', function () { B.startMatch('voice'); });
    el.querySelector('#join').addEventListener('click', function () { go('rooms', { prompt: true }); });
    el.querySelector('#allRooms').addEventListener('click', function (e) { e.preventDefault(); go('rooms'); });
    el.querySelector('#allMoments').addEventListener('click', function (e) { e.preventDefault(); go('moments'); });

    el.querySelector('#rooms').innerHTML = ROOMS.map(function (r) {
      return '<button class="row" data-room="' + r.c + '"><span class="ic">' + ic('mic', 19) + '</span>' +
        '<span class="tx"><b>' + esc(r.n[S.lang === 'en' ? 1 : 0]) + '</b><small>' + esc(r.s[S.lang === 'en' ? 1 : 0]) + ' · ' + r.c + '</small></span>' +
        '<span class="go">' + ic('ltr' in {} ? 'fwd' : 'fwd', 15) + '</span></button>';
    }).join('');
    el.querySelectorAll('[data-room]').forEach(function (b) {
      b.addEventListener('click', function () { go('room', { code: b.getAttribute('data-room') }); });
    });

    function paintStrip() {
      var strip = el.querySelector('#strip'), cnt = el.querySelector('#cnt');
      if (!strip) return;
      var ppl = B.livePeople();
      cnt.textContent = String(ppl.length);
      strip.innerHTML = ppl.length ? ppl.slice(0, 14).map(function (p) {
        return '<button class="person" data-peer="' + p.id + '">' + B.av(p.id, p.d.name, 52, p.d.photo ? null : null) +
          '<small>' + esc(p.d.name || t('guest')) + '</small><div class="dot"></div></button>';
      }).join('') : '<div class="person" style="width:auto;text-align:start"><small style="white-space:normal;font-size:12px;line-height:1.7;max-width:262px">' + esc(t('nobody')) + '</small></div>';
      strip.querySelectorAll('[data-peer]').forEach(function (b) {
        b.addEventListener('click', function () { go('user', { id: b.getAttribute('data-peer') }); });
      });
    }
    return {
      el: el,
      mount: function () {
        B.watchPresence(); B.beat(); paintStrip();
        B.onPresence(paintStrip);
        clearInterval(window.__hb);
        window.__hb = setInterval(function () { B.beat(); paintStrip(); }, 25000);
        B.previewMoments(function (html) {
          var p = el.querySelector('#preview');
          if (p) p.innerHTML = html;
        });
      }
    };
  };

  /* ---------------- soul game ---------------- */
  SC.soul = function (opts) {
    var code = opts.code || ('S' + Math.random().toString(36).slice(2, 7).toUpperCase());
    var el = document.createElement('div');
    el.className = 'screen';
    var left = 180, running = false, off = null;
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('soulTitle')) + '</b><small>' + esc(t('soulSub')) + '</small></div>' +
      '<span class="pill gold" id="tm">03:00</span></div>' +
      '<div class="pad" style="text-align:center;padding-top:6px">' +
      '<div id="wheel" style="height:118px;position:relative;overflow:hidden;margin-bottom:6px"></div>' +
      '<p class="sub" id="hint">' + esc(S.lang === 'en' ? 'Three minutes, no name and no photo. Just talk.' : 'تلات دقايق من غير اسم ولا صورة — الكلام بس.') + '</p>' +
      '<button class="btn" id="startBtn" style="max-width:260px;margin:12px auto 0">' + esc(t('soulStart')) + '</button></div>' +
      '<div class="chat" id="chat"></div>' +
      '<div class="composer" id="comp" style="display:none"><textarea id="txt" rows="1" placeholder="' + esc(t('sayHi')) + '"></textarea>' +
      '<button class="ib gold" id="send">' + ic('send', 19) + '</button></div>';

    var chat = el.querySelector('#chat'), tm = el.querySelector('#tm'), hint = el.querySelector('#hint');
    var comp = el.querySelector('#comp'), startBtn = el.querySelector('#startBtn'), wheel = el.querySelector('#wheel');

    function paintWheel() {
      var ppl = B.livePeople().slice(0, 8);
      var items = ppl.length ? ppl : [{ id: B.TOKEN, d: { name: S.name } }];
      wheel.innerHTML = '<div style="display:flex;gap:10px;justify-content:center;align-items:center;height:100%;animation:none">' +
        items.map(function (p, i) {
          var size = i === 0 ? 78 : 56;
          return '<div style="transform:translateY(' + (i % 2 ? 8 : -6) + 'px)">' + B.av(p.id, p.d.name, size) + '</div>';
        }).join('') + '</div>';
    }
    function addMsg(m) {
      var d = document.createElement('div');
      var mine = m.id === B.TOKEN;
      d.className = 'msg ' + (mine ? 'me' : 'them');
      d.innerHTML = (mine ? '' : '<span class="who">' + esc(m.name || t('guest')) + '</span>') + esc(m.text || '');
      chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
    }
    function addSys(x) {
      var d = document.createElement('div'); d.className = 'msg sys'; d.textContent = x;
      chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
    }
    function start() {
      if (running) return;
      running = true; left = 180;
      startBtn.style.display = 'none';
      comp.style.display = 'flex';
      hint.textContent = S.lang === 'en' ? 'Three minutes. Nothing is saved after this.' : 'تلات دقايق. مفيش حاجة بتتحفظ بعد كده.';
      off = BD.subscribe(B.NS + '/soul/' + code, function (topic, txt) {
        var m; try { m = JSON.parse(txt); } catch (e) { return; }
        if (!m || !m.text || m.id === B.TOKEN) return;
        addMsg(m); B.tone(520, .07, 'sine', .035);
      });
      BD.publish(B.NS + '/soul/' + code, { id: B.TOKEN, name: S.name || t('guest'), text: '', ts: Date.now() });
      addSys(S.lang === 'en' ? 'The three minutes started' : 'التلات دقايق بدأت');
      B.tone(760, .18, 'sine', .06);
      clearInterval(window.__soul);
      window.__soul = setInterval(function () {
        left--;
        var m = Math.floor(left / 60), s = left % 60;
        tm.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
        if (left <= 0) { clearInterval(window.__soul); finish(); }
      }, 1000);
    }
    function finish() {
      running = false;
      if (off) { try { off(); } catch (e) {} off = null; }
      comp.style.display = 'none';
      var box = document.createElement('div');
      box.className = 'sheet';
      box.innerHTML = '<div class="box"><h3>' + esc(t('timeUp')) + '</h3><p>' + esc(S.lang === 'en'
        ? 'Did it flow? Keep the person, or move to the next soul.' : 'الكلام مشي؟ كمّل معاه، ولا روح للي بعده.') + '</p>' +
        '<div class="actions"><button class="btn" id="keep">' + esc(t('keep')) + '</button>' +
        '<button class="btn ghost" id="next">' + esc(t('next')) + '</button></div></div>';
      document.body.appendChild(box);
      box.querySelector('#keep').addEventListener('click', function () {
        box.remove();
        S.friends = (S.friends || 0) + 1; B.save(); B.xp(30);
        B.toast(t('friendsDone'));
        go('dm');
      });
      box.querySelector('#next').addEventListener('click', function () { box.remove(); B.startMatch('soul'); });
    }
    el.querySelector('#startBtn').addEventListener('click', function () {
      if (!S.name) { go('setup'); return; }
      if (opts.matched) { start(); return; }
      B.startMatch('soul');
    });
    el.querySelector('#bk').addEventListener('click', function () {
      clearInterval(window.__soul);
      if (off) { try { off(); } catch (e) {} off = null; }
      B.endQueue(); go('home');
    });
    function send() {
      var ta = el.querySelector('#txt'), v = (ta.value || '').trim();
      if (!v) return;
      var m = { id: B.TOKEN, name: S.name || t('guest'), text: v.slice(0, 300), ts: Date.now() };
      BD.publish(B.NS + '/soul/' + code, m);
      addMsg(m); ta.value = ''; B.xp(1); B.tone(760, .07, 'sine', .04);
    }
    el.querySelector('#send').addEventListener('click', send);
    el.querySelector('#txt').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    return {
      el: el,
      mount: function () {
        paintWheel(); B.onPresence(paintWheel);
        if (opts.matched) start();
      }
    };
  };
})();
