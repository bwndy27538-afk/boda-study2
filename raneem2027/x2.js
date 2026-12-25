/* إضافات رنيم ٢٠٢٧ — كروت الوعود + الدفتر 3D */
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
      if (a < -25) a = -25;
      if (a > 205) a = 205;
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
    var bPrev = el('button', 'nbb', 'قبله');
    var num = el('span', 'nbnum', '');
    var bNext = el('button', 'nbb', 'بعده');
    bPrev.type = bNext.type = 'button';
    bPrev.disabled = bNext.disabled = true;
    ctl.append(bPrev, num, bNext);

    var hint = el('p', 'nbhint', 'دوسي على الصفحة أو اسحبيها بصباعك');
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

  /* ============ تشغيل ============ */
  function boot() {
    var v = D.getElementById('vows3d'), nb = D.getElementById('nb3d');
    if (v) {
      var vh = D.getElementById('vhost');
      when(v, function () { buildVows(vh); });
    }
    if (nb) {
      var nh = D.getElementById('nbhost');
      when(nb, function () { buildBook(nh); });
    }
  }
  if (D.readyState === 'loading') on(D, 'DOMContentLoaded', boot); else boot();
})();
