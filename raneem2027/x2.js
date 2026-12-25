/* إضافات رنيم ٢٠٢٧ — كروت الوعود + الدفتر 3D + فويس + خزنة + حبة حب + مزاج */
(function () {
  'use strict';
  var W = window, D = document;
  var el = function (t, c, h) { var e = D.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  var on = function (o, t, f, p) { o.addEventListener(t, f, p || false); };
  var AR = '٠١٢٣٤٥٦٧٨٩';
  var ar = function (n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); };

  function when(sec, cb) {
    if (!('IntersectionObserver' in W)) { cb(); return; }
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) if (es[i].isIntersecting) { io.disconnect(); cb(); return; }
    }, { rootMargin: '500px 0px' });
    io.observe(sec);
  }

  /* ============ ١) كروت الوعود ============ */
  var VOWS = [
    'عمري مسيبها',
    'وبموت من بعدها',
    'وعمري مبص لغيرك',
    'مش هنام وإنتي زعلانة',
    'هفضل أقولك بحبك',
    'مكالمتك مش هتقطع',
    'لو تعبتي أنا هشيل',
    'مش هسيبك تحسي إنك لوحدك',
    'رأيك عندي مش أقل من رأيي',
    'وهفضل أختارك كل يوم'
  ];

  function buildVows(host) {
    var deck = el('div', 'vdeck');
    var all = [];
    VOWS.forEach(function (t, i) {
      var n = ar(i + 1);
      var c = el('button', 'vc');
      c.type = 'button';
      c.setAttribute('aria-label', 'وعد: ' + t);
      c.innerHTML =
        '<span class="vcin">' +
          '<span class="vf"><span class="vn">' + n + '</span><span class="vt">' + t + '</span><span class="vh">دوسي</span></span>' +
          '<span class="vb"><span class="vseal">❤</span><span class="vsig">عبد الرحمن</span><span class="vnum">وعد رقم ' + n + '</span></span>' +
        '</span>';
      bindCard(c);
      deck.append(c);
      all.push(c);
    });
    host.append(deck);
    var btn = el('button', 'btn vall', 'اقلبي كلهم');
    btn.type = 'button';
    host.append(btn);
    on(btn, 'click', function () {
      var k = 0;
      all.forEach(function (c) {
        if (!c.classList.contains('on')) {
          setTimeout(function () { c.classList.add('on'); }, 120 * k++);
        }
      });
    });
    setTimeout(function () { deck.classList.add('hint'); }, 1200);
  }

  function bindCard(c) {
    var fin = c.querySelector('.vcin');
    var down = false, sx = 0, dx = 0, moved = false, pid = null;

    on(c, 'pointerdown', function (e) {
      down = true; moved = false; sx = e.clientX; dx = 0; pid = e.pointerId;
      c.classList.add('drag');
      try { c.setPointerCapture(pid); } catch (_) {}
    });
    on(c, 'pointermove', function (e) {
      if (!down) return;
      dx = e.clientX - sx;
      if (Math.abs(dx) > 6) moved = true;
      var base = c.classList.contains('on') ? 180 : 0;
      var a = base + dx * 0.85;
      if (a < -20) a = -20;
      if (a > 200) a = 200;
      fin.style.transform = 'rotateY(' + a.toFixed(1) + 'deg)';
    });
    function end() {
      if (!down) return;
      down = false;
      c.classList.remove('drag');
      fin.style.transform = '';
      if (!moved || Math.abs(dx) > 55) c.classList.toggle('on');
      dx = 0;
    }
    on(c, 'pointerup', end);
    on(c, 'pointercancel', end);
    on(c, 'lostpointercapture', end);
    on(c, 'click', function (e) { if (e.detail === 0) c.classList.toggle('on'); });
  }

  /* ============ ٢) الدفتر ============ */
  var HEART = '<svg class="nheart" viewBox="0 0 34 30" aria-hidden="true"><path d="M17 27C6.5 19.5 3.5 12.5 8 8.5c4-3 7.6.6 9 3.4 1.4-2.8 5-6.4 9-3.4 4.5 4 1.5 11-9 18.5Z" fill="none" stroke="#9c3348" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  var LINE = '<svg class="nul" viewBox="0 0 64 8" aria-hidden="true"><path d="M2 5.2c13-3.1 28-3.7 60-2" fill="none" stroke="#1e2a4d" stroke-width="1.5" stroke-linecap="round"/></svg>';

  var PAGES = [
    '<p class="nd">الورقة الأولى</p>' +
    '<p>لو إنتي اللي فتحتي الدفتر ده،</p>' +
    '<p>يبقى إنتي وصلتي لآخر حاجة في الهدية.</p>' +
    '<p>الورق اللي جاي كله ليكي، وكل كلمة فيه كاتبها وأنا شايف وشك.</p>',

    '<p class="nd">٢٧ / ٧</p>' +
    '<p class="nbig">اليوم اللي عرفتك فيه</p>' +
    '<p>قعدت بعدها أفكر كتير، وضحكت لوحدي زي المجانين.</p>' +
    '<p>كنت فاكر اليوم ده هيعدي زي أي يوم، بس لأ.</p>' + HEART,

    '<p class="nd">١٠ / ٨</p>' +
    '<p>أول مرة سمعت صوتك قلت هتكلم شوية وأقفل.</p>' +
    '<p>وبعدها بقيت بعدّ اليوم على المكالمة الجاية.</p>',

    '<p class="nd">١٤ / ٩</p>' +
    '<p>النهارده زعلتك، وأنا كنت غلطان.</p>' +
    '<p>مكنتش عارف أقول إيه، فقعدت أكتب.</p>' +
    '<p>الاعتذار مش كلمة بقولها عشان أخلص، أنا بكتبه دلوقتي عشان أفتكره بعدين.</p>',

    '<p class="nd">٣ / ١٠</p>' +
    '<p>حاجات مبحبهاش في نفسي:</p>' +
    '<p>إني بسكت وأنا زعلان، وإني بحسبها كتير أوي.</p>' +
    '<p>بحاول أصلحهم، عشانك وعشاني.</p>',

    '<p class="nd">١٢ / ١٢</p>' +
    '<p>اليوم اللي عملتلك فيه الويب.</p>' +
    '<p>قعدت ساعات وأنا مبسوط، وكل ما أخلص حاجة أقول «دي هتعجبها».</p>' +
    '<p>لو ضحكتي وإنتي بتفتحيها، يبقى تعبي راح.</p>',

    '<p class="nd">٢٥ / ١٢</p>' +
    '<p>السنة بتخلص، وأنا مش عايز أقول كلام كبير.</p>' +
    '<p>عايزك بس تعرفي إنك بقيتي أول حاجة أفكر فيها لما أحتار.</p>',

    '<p class="nd">آخر ورقة</p>' +
    '<p class="nbig">لو وصلتي هنا، يبقى قريتي كل اللي جوايا.</p>' +
    '<p>الباقي هقولهولك بصوتي.</p>' +
    '<p class="nsig">عبد الرحمن</p>' + LINE
  ];

  function buildBook(host) {
    host.innerHTML = '';
    var st = el('div', 'nbstage');
    var book = el('div', 'nbbook');
    var stk = el('div', 'nbstk');
    var sheet = el('div', 'nbsheet');
    var cur = el('div', 'nbpg');
    sheet.append(cur);
    var turn = el('div', 'nbturn');
    var tf = el('div', 'nbpg nbf');
    var tb = el('div', 'nbpg nbb');
    turn.append(tf, tb);
    var spine = el('div', 'nbspine');
    var cover = el('div', 'nbcover',
      '<span class="nbrib"></span><span class="nbft">دفتر</span>' +
      '<span class="nbfs">عبد الرحمن</span><span class="nbfh">دوسي لتفتحيه</span>');
    book.append(stk, sheet, turn, spine, cover);
    st.append(book);

    var ctl = el('div', 'nbctl');
    var bPrev = el('button', 'nbtn', 'قبله');
    var num = el('span', 'nbnum', '');
    var bNext = el('button', 'nbtn', 'بعده');
    bPrev.type = bNext.type = 'button';
    bPrev.disabled = bNext.disabled = true;
    ctl.append(bPrev, num, bNext);

    var hint = el('p', 'nbhint', 'دوسي على الدفتر يفتح');
    host.append(st, ctl, hint);

    var i = 0, busy = false, opened = false;

    function paint() { cur.innerHTML = PAGES[i]; }
    function update() {
      num.innerHTML = ar(i + 1) + ' من ' + ar(PAGES.length);
      bPrev.disabled = !opened || i === 0;
      bNext.disabled = !opened || i === PAGES.length - 1;
    }
    paint(); update();

    function open() {
      if (opened) return;
      opened = true;
      cover.classList.add('open');
      setTimeout(function () { cover.style.visibility = 'hidden'; }, 1000);
      update();
      hint.textContent = 'دوسي على الصفحة أو اسحبيها بصباعك';
    }

    function next() {
      if (busy || !opened || i >= PAGES.length - 1) return;
      busy = true;
      tf.innerHTML = PAGES[i];
      tb.innerHTML = PAGES[i + 1];
      turn.classList.remove('go');
      turn.classList.add('show');
      turn.style.transform = 'translateZ(7px) rotateY(0deg)';
      void turn.offsetWidth;
      i++;
      paint(); update();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          turn.classList.add('go');
          turn.style.transform = 'translateZ(7px) rotateY(-180deg)';
        });
      });
      setTimeout(function () {
        turn.classList.remove('show', 'go');
        turn.style.transform = '';
        busy = false;
      }, 800);
    }

    function prev() {
      if (busy || !opened || i <= 0) return;
      busy = true;
      i--;
      paint(); update();
      tf.innerHTML = PAGES[i];
      tb.innerHTML = PAGES[i + 1] || PAGES[i];
      turn.classList.remove('go');
      turn.classList.add('show');
      turn.style.transform = 'translateZ(7px) rotateY(-180deg)';
      void turn.offsetWidth;
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          turn.classList.add('go');
          turn.style.transform = 'translateZ(7px) rotateY(0deg)';
        });
      });
      setTimeout(function () {
        turn.classList.remove('show', 'go');
        turn.style.transform = '';
        busy = false;
      }, 800);
    }

    on(bNext, 'click', next);
    on(bPrev, 'click', prev);

    var sx = 0, sy = 0, down = false;
    on(book, 'pointerdown', function (e) { down = true; sx = e.clientX; sy = e.clientY; });
    on(book, 'pointerup', function (e) {
      if (!down) return;
      down = false;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
        if (!opened) { open(); return; }
        if (dx > 0) next(); else prev();
      } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        if (!opened) open(); else next();
      }
    });
    on(book, 'pointercancel', function () { down = false; });
  }

  /* ============ ٣) كلمة بصوتي ============ */
  function songEl() { return D.getElementById('song'); }
  var wasOn = false, ducked = false;

  function duck() {
    if (ducked) return;
    var s = songEl();
    if (!s) return;
    wasOn = !s.paused && !s.ended;
    try { want = false; } catch (e) {}
    s.pause();
    ducked = true;
  }
  function unduck() {
    if (!ducked) return;
    ducked = false;
    try { want = true; } catch (e) {}
    var s = songEl();
    if (s && wasOn) { var p = s.play(); if (p && p.catch) p.catch(function () {}); }
  }

  function buildVox(host) {
    host.innerHTML = '';
    var box = el('div', 'vox');
    var btn = el('button', 'voxb', '<span class="voxp">▶</span>');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'شغّلي الرسالة الصوتية');
    var wave = el('div', 'voxw');
    for (var i = 0; i < 20; i++) {
      var b = el('i');
      b.style.setProperty('--h', (0.25 + Math.random() * 0.75).toFixed(2));
      b.style.setProperty('--i', i);
      wave.append(b);
    }
    var meta = el('div', 'voxm');
    var lab = el('b', '', 'رسالة صوتية مني ليكي');
    var tm = el('span', 'voxt', '٠:٠٠');
    meta.append(lab, tm);
    var note = el('p', 'voxn', 'دوسي على الزرار، والمزيكا هتستنى لما أخلص كلامي');
    box.append(btn, wave, meta, note);

    var a = el('audio');
    a.preload = 'none';
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    var s1 = el('source'); s1.src = 'voice.m4a'; s1.type = 'audio/mp4';
    var s2 = el('source'); s2.src = 'voice.mp3'; s2.type = 'audio/mpeg';
    a.append(s1, s2);
    box.append(a);
    host.append(box);

    var fmt = function (t) {
      if (!isFinite(t) || t < 0) t = 0;
      var m = Math.floor(t / 60), s = Math.floor(t % 60);
      return ar(m) + ':' + (s < 10 ? '٠' + ar(s) : ar(s));
    };

    function setState(playing) {
      box.classList.toggle('on', playing);
      btn.querySelector('.voxp').textContent = playing ? '❚❚' : '▶';
      btn.setAttribute('aria-label', playing ? 'وقّفي الرسالة' : 'شغّلي الرسالة الصوتية');
      note.textContent = playing
        ? 'المزيكا واقفة لحد ما الكلام يخلص'
        : 'دوسي على الزرار، والمزيكا هتستنى لما أخلص كلامي';
    }

    on(btn, 'click', function () {
      if (a.paused) {
        var p = a.play();
        if (p && p.then) p.then(function () { duck(); setState(true); }).catch(function () { setState(false); });
        else { duck(); setState(true); }
      } else {
        a.pause();
      }
    });
    on(a, 'play', function () { duck(); setState(true); });
    on(a, 'timeupdate', function () { tm.textContent = fmt(a.currentTime) + ' / ' + fmt(a.duration); });
    on(a, 'loadedmetadata', function () { tm.textContent = '٠:٠٠ / ' + fmt(a.duration); });
    on(a, 'ended', function () { setState(false); tm.textContent = '٠:٠٠ / ' + fmt(a.duration); unduck(); });
    on(a, 'pause', function () { setState(false); unduck(); });
    on(a, 'error', function () { note.textContent = 'الصوت مش راضي يشتغل هنا. جرّبي تفتحي الصفحة على السفاري تاني.'; });
  }

  /* ============ ٤) الخزنة ============ */
  function buildSafe(host) {
    host.innerHTML = '';
    var CODE = [2, 7, 7];
    var cur = [0, 0, 0], tries = 0;

    var wrap = el('div', 'sfwrap');
    var box = el('div', 'sf');
    var inside = el('div', 'sfin',
      '<span class="sfh">❤</span>' +
      '<p class="sfm">فتحتيها. مفيش جواها حاجة غالية، بس فيها حاجة أهم: أنا مش بحتفظ بحاجة عنك، بقولها على طول.</p>');
    var door = el('div', 'sfdoor');
    var dials = el('div', 'sfdials');
    var nums = [];

    for (var i = 0; i < 3; i++) {
      (function (k) {
        var d = el('div', 'sfd');
        var up = el('button', 'sfu', '▲');
        var nb = el('b', '', ar(0));
        var dn = el('button', 'sfd2', '▼');
        up.type = dn.type = 'button';
        up.setAttribute('aria-label', 'زوّدي الرقم');
        dn.setAttribute('aria-label', 'قلّلي الرقم');
        function bump(v) {
          cur[k] = (cur[k] + v + 10) % 10;
          nb.textContent = ar(cur[k]);
          check();
        }
        on(up, 'click', function () { bump(1); });
        on(dn, 'click', function () { bump(-1); });
        d.append(up, nb, dn);
        dials.append(d);
        nums.push(nb);
      })(i);
    }

    var hint = el('p', 'sfhint', 'الرمز تلات أرقام: يوم ٢٧ / ٧ من غير الشرطة');
    var msg = el('p', 'sfmsg', '');
    door.append(el('span', 'sfbolt'), dials, hint, msg);
    box.append(inside, door);
    wrap.append(box);
    host.append(wrap);

    function check() {
      var ok = cur[0] === CODE[0] && cur[1] === CODE[1] && cur[2] === CODE[2];
      if (ok) {
        box.classList.add('open');
        msg.textContent = '';
        hint.textContent = 'فتحتيها يا حبيبتي ❤';
        try { if (typeof burst === 'function') burst(26); } catch (e) {}
      } else {
        tries++;
        if (tries > 3 && !box.classList.contains('open')) {
          var right = 0;
          for (var i = 0; i < 3; i++) if (cur[i] === CODE[i]) right++;
          msg.textContent = right ? 'قربتي: ' + ar(right) + ' أرقام صح' : 'لأ مش دي… فاكرة أول يوم؟';
        }
      }
    }
  }

  /* ============ ٥) حبّة حبّ ============ */
  function buildPlant(host) {
    host.innerHTML = '';
    var wrap = el('div', 'pltw');
    var pl = el('div', 'plt');
    pl.innerHTML =
      '<div class="pltg"><div class="pltstem"><i class="pltlf a"></i><i class="pltlf b"></i>' +
      '<span class="pltbud"><i></i><i></i><i></i><i></i><b>❤</b></span></div></div>' +
      '<div class="pltsoil"></div><div class="pltpot"></div>';
    var bar = el('div', 'pltbar', '<i></i>');
    var btn = el('button', 'btn pltb', 'اسقيها 💧');
    var msg = el('p', 'pltm', 'حبّة صغيرة محتاجة ٥ مرات سقي، وبعدين هتشوفي هي بتحب مين');
    wrap.append(pl, bar, btn, msg);
    host.append(wrap);

    var n = 0;
    on(btn, 'click', function () {
      if (n >= 5) { msg.textContent = 'خلاص كبرت. خليها في نور وافتكريها كل يوم.'; return; }
      n++;
      pl.className = 'plt g' + n;
      bar.querySelector('i').style.width = (n * 20) + '%';
      if (n === 1) msg.textContent = 'أول شربة… لسه صغيرة.';
      else if (n === 2) msg.textContent = 'طلعت ورقة. شايفة؟';
      else if (n === 3) msg.textContent = 'بقت طويلة. كمان شربتين.';
      else if (n === 4) msg.textContent = 'في برعم ظهر… واحدة كمان.';
      else if (n === 5) {
        msg.textContent = 'طلعت وردة، وجواها اسمك. زي كل حاجة بزرعها في دماغي عنك.';
        try { if (typeof burst === 'function') burst(18); } catch (e) {}
      }
    });
  }

  /* ============ ٦) مزاجك ============ */
  var MOODS = [
    ['مبسوطة', 'فرحك بيفرق معايا أكتر مما إنتي متخيلة. خليكي كده، وأنا هحاول أبقى سبب فيه كل يوم.'],
    ['تعبانة', 'ارتاحي النهارده. مش مطلوب منك حاجة غير إنك تنامي بدري، وأنا هعمل الباقي.'],
    ['زعلانة', 'قوليلي مين زعّلك وأنا هظبطه. ولو أنا، يبقى أنا أول واحد يقعد جنبك لحد ما ترضي.'],
    ['مش عارفة', 'مش لازم تعرفي إنتي حاسة بإيه. اقعدي جنبي وخلاص، وأنا هعدّي اليوم معاكي.']
  ];

  function buildMood(host) {
    host.innerHTML = '';
    var wrap = el('div', 'mdw');
    var row = el('div', 'mdrow');
    var card = el('div', 'mdc');
    var tx = el('p', 'mdtx', 'اختاري إنتي حاسة بإيه، وأنا هقولك حاجة على مقاس اليوم.');
    card.append(tx);
    var btns = [];
    MOODS.forEach(function (m, i) {
      var b = el('button', 'mdb', m[0]);
      b.type = 'button';
      on(b, 'click', function () {
        btns.forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        tx.textContent = m[1];
        card.classList.remove('pop');
        void card.offsetWidth;
        card.classList.add('pop');
      });
      btns.push(b);
      row.append(b);
    });
    wrap.append(row, card);
    host.append(wrap);
  }

  /* ============ تشغيل ============ */
  function boot() {
    var v = D.getElementById('vows3d'), nb = D.getElementById('nb3d'),
        vx = D.getElementById('vox'), sf = D.getElementById('safe3d'),
        pl = D.getElementById('plant3d'), md = D.getElementById('mood3d');
    if (v) when(v, function () { buildVows(D.getElementById('vhost')); });
    if (nb) when(nb, function () { buildBook(D.getElementById('nbhost')); });
    if (vx) when(vx, function () { buildVox(D.getElementById('voxhost')); });
    if (sf) when(sf, function () { buildSafe(D.getElementById('sfhost')); });
    if (pl) when(pl, function () { buildPlant(D.getElementById('plthost')); });
    if (md) when(md, function () { buildMood(D.getElementById('mdhost')); });
  }
  if (D.readyState === 'loading') on(D, 'DOMContentLoaded', boot); else boot();
})();
