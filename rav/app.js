/* ==========================================================
   rav deep design — site + demo experience
   ========================================================== */
(function () {
  'use strict';

  var START = new Date('2026-07-27T00:00:00+03:00'); // 27 / 7 / 2026 (توقيت مصر)
  var WA_NUM = '201147736503';
  var WA_TEXT = 'أهلاً rav deep design 👋\nعايز أعمل موقع حب.\nالمناسبة: \nالأسماء: \nوعايز أعرف السعر والميعاد.';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- whatsapp links ---------- */
  function waLink(msg) { return 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(msg); }
  $$('[data-wa]').forEach(function (a) { a.href = waLink(WA_TEXT); });
  var waMain = $('#waMain'); if (waMain) waMain.href = waLink(WA_TEXT);

  /* ---------- counter maths ---------- */
  function elapsed() {
    var d = Date.now() - START.getTime();
    if (d < 0) d = 0;
    var totalDays = Math.floor(d / 86400000);
    var years = Math.floor(totalDays / 365);
    var restDays = totalDays - years * 365;
    var hours = restDays * 24 + Math.floor((d % 86400000) / 3600000);
    var mins = Math.floor(d / 60000) % 60;
    var secs = Math.floor(d / 1000) % 60;
    return { years: years, hours: hours, mins: mins, secs: secs };
  }
  function pad(n, w) {
    var s = String(n);
    while (s.length < (w || 2)) s = '0' + s;
    return s;
  }

  /* ---------- brand-page mini counter ---------- */
  var mc = { y: $('#mc-y'), h: $('#mc-h'), m: $('#mc-m'), s: $('#mc-s') };
  function tickMini() {
    if (!mc.y) return;
    var e = elapsed();
    mc.y.textContent = pad(e.years);
    mc.h.textContent = pad(e.hours, 3);
    mc.m.textContent = pad(e.mins);
    mc.s.textContent = pad(e.secs);
  }
  tickMini(); setInterval(tickMini, 1000);

  /* ---------- nav ---------- */
  var nav = $('#nav');
  function onScroll() { nav.classList.toggle('is-stuck', window.scrollY > 40); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- reveal ---------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.reveal').forEach(function (el) { io ? io.observe(el) : el.classList.add('is-in'); });

  /* ---------- ambient music ---------- */
  var ambient = $('#ambient');
  var soundBtn = $('#soundToggle');
  var soundLabel = $('#soundLabel');
  ambient.volume = 0.32;
  var ambientOn = false;

  function setAmbient(on) {
    if (on) {
      ambient.play().then(function () {
        ambientOn = true;
        soundBtn.setAttribute('aria-pressed', 'true');
        soundLabel.textContent = 'الموسيقى شغالة';
      }).catch(function () {
        ambientOn = false;
        soundBtn.setAttribute('aria-pressed', 'false');
        soundLabel.textContent = 'موسيقى';
      });
    } else {
      ambient.pause(); ambientOn = false;
      soundBtn.setAttribute('aria-pressed', 'false');
      soundLabel.textContent = 'موسيقى';
    }
  }
  soundBtn.addEventListener('click', function () { setAmbient(!ambientOn); });

  // first gesture: try to start the quiet track on its own
  var gestured = false;
  function firstGesture() {
    if (gestured) return; gestured = true;
    if (!demoOpen) setAmbient(true);
  }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, firstGesture, { once: true, passive: true });
  });

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  /* ==========================================================
     DEMO
     ========================================================== */
  var root = $('#demoRoot'), stage = $('#demoStage'), dots = $('#demoDots');
  var tierLabel = $('#demoTierLabel'), exitBtn = $('#demoExit'), muteBtn = $('#demoMute');
  var song = $('#song');
  var demoOpen = false;

  var PACKS = {
    1: { name: 'همسة', price: '50' },
    2: { name: 'وعد', price: '100' },
    3: { name: 'حكاية', price: '150' },
    4: { name: 'سينما', price: '200' },
    5: { name: 'أسطورة', price: '250' }
  };

  var IMG = {
    hero: 'https://images.unsplash.com/photo-1542460533-50ac46fb13d7?w=1600&q=75&auto=format&fit=crop',
    beach: 'https://images.unsplash.com/photo-1615966650071-855b15f29ad1?w=1600&q=75&auto=format&fit=crop',
    sky: 'https://images.unsplash.com/photo-1494774157365-9e04c6720e47?w=1600&q=75&auto=format&fit=crop',
    rocks: 'https://images.unsplash.com/photo-1496433998859-da21e208bd42?w=1600&q=75&auto=format&fit=crop',
    sea: 'https://images.unsplash.com/photo-1516151322954-621642a2b64b?w=1600&q=75&auto=format&fit=crop',
    field: 'https://images.unsplash.com/photo-1611070674042-3957c8a7f700?w=1200&q=72&auto=format&fit=crop',
    kiss: 'https://images.unsplash.com/photo-1591969851586-adbbd4accf81?w=1200&q=72&auto=format&fit=crop',
    glow: 'https://images.unsplash.com/photo-1651005985573-cfbd0da9e01e?w=1200&q=72&auto=format&fit=crop',
    sunset: 'https://images.unsplash.com/photo-1496602910407-bacda74a0fe4?w=1200&q=72&auto=format&fit=crop',
    orange: 'https://images.unsplash.com/photo-1521033719794-41049d18b8d4?w=1200&q=72&auto=format&fit=crop'
  };

  var S = {
    tier: 0,
    idx: 0,
    list: [],
    names: { a: 'Boda', b: 'Raneem' },
    photos: [],
    muted: false,
    timers: [],
    raf: 0
  };

  function clearTimers() {
    S.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    S.timers = [];
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); S.timers.push(t); return t; }
  function every(fn, ms) { var t = setInterval(fn, ms); S.timers.push(t); return t; }

  function scenesFor(tier) {
    if (tier === 1) return ['names', 'letter', 'counter', 'finale'];
    if (tier === 2) return ['names', 'letter', 'gallery', 'counter', 'finale'];
    if (tier === 3) return ['names', 'letter', 'gallery', 'stars', 'game', 'counter', 'finale'];
    if (tier === 4) return ['loader', 'names', 'film', 'letter', 'gallery', 'stars', 'counter', 'finale'];
    return ['pers', 'loader', 'names', 'film', 'letter', 'gallery', 'stars', 'game', 'counter', 'finale'];
  }

  function openDemo(tier) {
    var t = tier || 5;
    S.tier = t; S.idx = 0; S.list = scenesFor(t); S.photos = S.photos || [];
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('is-locked');
    demoOpen = true;
    if (ambientOn) ambient.pause();
    tierLabel.textContent = PACKS[t].name + ' · ' + PACKS[t].price + ' جنيه';
    stage.innerHTML = '';
    buildDots();
    gateScene();
  }

  function closeDemo() {
    clearTimers();
    song.pause(); song.currentTime = 0;
    root.classList.remove('is-open');
    root.hidden = true;
    document.body.classList.remove('is-locked');
    demoOpen = false;
    stage.innerHTML = '';
    if (ambientOn) ambient.play().catch(function () {});
  }

  function buildDots() {
    dots.innerHTML = '';
    S.list.forEach(function () {
      var d = document.createElement('span');
      d.className = 'dot';
      dots.appendChild(d);
    });
    paintDots();
  }
  function paintDots() {
    $$('.dot', dots).forEach(function (d, i) { d.classList.toggle('is-on', i <= S.idx - 1); });
  }

  /* ---------- scene scaffolding ---------- */
  function mount(html, opts) {
    opts = opts || {};
    var el = document.createElement('div');
    el.className = 'scene ' + (opts.cls || '');
    el.innerHTML = html;
    stage.appendChild(el);
    // fade out the previous one
    var prev = $$('.scene', stage);
    prev.forEach(function (p) { if (p !== el) { p.classList.remove('is-live'); p.classList.add('is-out'); } });
    requestAnimationFrame(function () { el.classList.add('is-live'); });
    later(function () {
      $$('.scene', stage).forEach(function (p) { if (p !== el) p.remove(); });
    }, 1000);
    return el;
  }

  function nextBtn(label) {
    return '<button class="btn btn--gold scene__next" type="button" data-next>' + (label || 'كمّل') + '</button>';
  }

  function wireNext(el, fn) {
    var b = $('[data-next]', el);
    if (b) b.addEventListener('click', function () { fn ? fn() : next(); });
  }

  function next() {
    clearTimers();
    S.idx++;
    paintDots();
    if (S.idx >= S.list.length) { return; }
    play(S.list[S.idx]);
  }

  function play(name) {
    switch (name) {
      case 'loader': return sceneLoader();
      case 'names': return sceneNames();
      case 'letter': return sceneLetter();
      case 'gallery': return sceneGallery();
      case 'stars': return sceneStars();
      case 'game': return sceneGame();
      case 'counter': return sceneCounter();
      case 'film': return sceneFilm();
      case 'finale': return sceneFinale();
      case 'pers': return scenePersonalize();
      default: return next();
    }
  }

  /* ---------- gate ---------- */
  function gateScene() {
    var el = mount(
      '<div class="gate"><div class="gate__box">' +
        '<img class="gate__logo" src="logo-badge.webp" alt="">' +
        '<h3>الباسورد</h3>' +
        '<p>دي تجربة خاصة. اكتب الباسورد اللي اتبعتلك.</p>' +
        '<input class="gate__input" id="gateInput" type="password" inputmode="latin" autocomplete="off" placeholder="• • • •" aria-label="الباسورد">' +
        '<p class="gate__err" id="gateErr"></p>' +
        '<button class="btn btn--gold" id="gateGo" type="button" style="width:100%">افتح الحكاية</button>' +
        '<p class="gate__hint">باسورد التجربة: <b>love</b></p>' +
      '</div></div>', { cls: 'gate-scene' });

    var input = $('#gateInput', el), err = $('#gateErr', el);

    function attempt() {
      var v = (input.value || '').trim().toLowerCase();
      if (v === 'love') {
        song.currentTime = 0;
        song.volume = 0.62;
        song.play().catch(function () {});
        muteBtn.setAttribute('aria-pressed', 'true');
        muteBtn.textContent = '♪ الصوت شغال';
        S.idx = 0; paintDots();
        play(S.list[0]);
      } else {
        err.textContent = 'الباسورد مش صح. جرّب love';
        input.value = '';
        input.focus();
      }
    }
    $('#gateGo', el).addEventListener('click', attempt);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') attempt(); });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 320);
  }

  /* ---------- loader ---------- */
  function sceneLoader() {
    var el = mount(
      '<div class="loader">' +
        '<img class="loader__logo" src="logo-badge.webp" alt="">' +
        '<div class="loader__bar"><i id="ldBar"></i></div>' +
        '<div class="loader__pct" id="ldPct">0%</div>' +
        '<div class="loader__txt">بنجهّز الموسيقى والمشاهد…</div>' +
      '</div>');
    var bar = $('#ldBar', el), pct = $('#ldPct', el), p = 0;
    var t = every(function () {
      p += Math.random() * 11 + 5;
      if (p >= 100) { p = 100; clearTimers(); later(next, 520); }
      bar.style.width = p + '%';
      pct.textContent = Math.floor(p) + '%';
    }, 190);
    void t;
  }

  /* ---------- names ---------- */
  function sceneNames() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.hero + ')"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in">' +
        '<p class="names__kicker">A Love Story</p>' +
        '<h2 class="names__title">' + esc(S.names.a) + ' <i>❤</i> ' + esc(S.names.b) + '</h2>' +
        '<p class="names__date">27 · 07 · 2026</p>' +
        '<div style="margin-top:34px">' + nextBtn('افتح الرسالة') + '</div>' +
      '</div>');
    wireNext(el);
    later(next, 9000);
  }

  /* ---------- letter ---------- */
  function sceneLetter() {
    var long = S.tier >= 2;
    var txt = long
      ? 'كل حاجة حلوة في الدنيا بتبدأ من لحظة، وحكايتنا بدأت في يوم عادي جدًا، بس قلبي حس إن الدنيا اتغيّرت.\n\nمن يومها وأنا بعرف إن في حد مستنياني، وبتفاصيلك الصغيرة بقيت أحلى حاجة في يومي. ضحكتك، وطريقتك، وحتى سكوتك.\n\nعملتلك المكان ده عشان كل مرة تحس إنك لوحدك، تفتحه وتلاقي حد بيحبك أكتر من أي حاجة.'
      : 'في حد في الدنيا دي، كل ما أفكر فيه أرتح. عشان كده عملتلك المكان ده، وسبت جواه كلامي كله.\n\nبحبك، وبتمنى كل يوم يكون معاك.';
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.glow + ');filter:brightness(.22)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in letter"><div class="letter__paper">' +
        '<p class="letter__to">لـ ' + esc(S.names.b) + '…</p>' +
        '<p class="letter__body" id="letterBody"></p>' +
        '<p class="letter__from">من ' + esc(S.names.a) + ' ❤</p>' +
      '</div><div style="margin-top:22px;text-align:center">' + nextBtn('كمّل') + '</div></div>');
    wireNext(el);

    var body = $('#letterBody', el), i = 0;
    every(function () {
      i += 2;
      body.innerHTML = esc(txt.slice(0, i)) + (i < txt.length ? '<span class="caret"></span>' : '');
      if (i >= txt.length) clearTimers();
    }, 34);
  }

  /* ---------- gallery ---------- */
  function sceneGallery() {
    var placeholders = [IMG.field, IMG.kiss, IMG.beach, IMG.glow, IMG.sunset, IMG.orange];
    var cells = '';
    for (var k = 0; k < 6; k++) {
      var src = S.photos[k] || placeholders[k];
      cells += '<div class="gal__item' + (S.photos[k] ? '' : ' is-empty') + '">' +
        (S.photos[k] ? '<img src="' + S.photos[k] + '" alt="صورة من الحكاية">' : '<span>مكان صورك</span>') +
        '</div>';
    }
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sky + ');filter:brightness(.3)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in gal">' +
        '<p class="names__kicker">Our Moments</p>' +
        '<h2 class="names__title" style="font-size:clamp(22px,3.6vw,34px)">صورنا</h2>' +
        '<div class="gal__grid" id="galGrid">' + cells + '</div>' +
        '<input class="file-hide" id="galInput" type="file" accept="image/*" multiple>' +
        '<button class="btn btn--line gal__add" id="galAdd" type="button">＋ ضيف صورك انت</button>' +
        '<p class="gal__note">صورك بتفضل على جهازك ومش بتترفع على أي سيرفر.</p>' +
        '<div style="margin-top:18px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);

    var input = $('#galInput', el), grid = $('#galGrid', el);
    $('#galAdd', el).addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []).slice(0, 6);
      if (!files.length) return;
      files.forEach(function (f) {
        var r = new FileReader();
        r.onload = function () {
          S.photos.push(r.result);
          renderGrid(grid);
        };
        r.readAsDataURL(f);
      });
      toast('تمام، صورك بقت جوه الحكاية');
    });
    function renderGrid(g) {
      var last = S.photos.slice(-6);
      g.innerHTML = '';
      for (var k = 0; k < 6; k++) {
        var d = document.createElement('div');
        d.className = 'gal__item' + (last[k] ? '' : ' is-empty');
        d.innerHTML = last[k] ? '<img src="' + last[k] + '" alt="صورة من الحكاية">' : '<span>مكان صورك</span>';
        g.appendChild(d);
      }
    }
  }

  /* ---------- stars ---------- */
  function sceneStars() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sea + ');filter:brightness(.28)"></div>' +
      '<div class="scene__veil" style="background:linear-gradient(180deg,rgba(4,2,8,.92),rgba(4,2,8,.6) 40%,rgba(4,2,8,.95))"></div>' +
      '<div class="stars"><canvas id="starCv"></canvas>' +
        '<svg class="dove" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M60 12c-6 1-10 4-13 8-3-3-7-5-12-5-9 0-16 7-16 16 0 2 .3 4 1 6-6-1-11-4-15-9-1 3-2 6-2 9 0 8 5 15 12 18-2 .6-4 .9-6 .9-1.5 0-3-.2-4.4-.6C7 61 14 65 22 65c17 0 30-13 30-30v-1c4-2 7-5 9-9-3 1-6 1.6-9 1.7 3-2 5-5 6-8.7z"/></svg>' +
      '</div>' +
      '<div class="scene__in">' +
        '<p class="names__kicker">Under The Same Sky</p>' +
        '<h2 class="names__title" style="font-size:clamp(22px,4vw,40px)">كل نجمة في السما<br>شايفة حكايتنا</h2>' +
        '<div style="margin-top:30px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);

    var cv = $('#starCv', el), ctx = cv.getContext('2d'), stars = [], hearts = [];
    function size() { cv.width = el.clientWidth; cv.height = el.clientHeight; }
    size();
    var n = Math.min(160, Math.round(el.clientWidth / 7));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + .3, p: Math.random() * 6.28 });
    function frame(t) {
      if (!el.isConnected) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], a = .35 + .65 * Math.abs(Math.sin(t / 1400 + s.p));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283);
        ctx.fillStyle = 'rgba(255,240,210,' + a.toFixed(2) + ')'; ctx.fill();
      }
      if (Math.random() < .06 && hearts.length < 26) hearts.push({ x: Math.random() * cv.width, y: cv.height + 20, s: 8 + Math.random() * 10, v: .35 + Math.random() * .5, o: .5 + Math.random() * .4 });
      for (var j = hearts.length - 1; j >= 0; j--) {
        var h = hearts[j]; h.y -= h.v;
        ctx.font = h.s + 'px serif'; ctx.globalAlpha = h.o;
        ctx.fillStyle = '#e2658a'; ctx.textAlign = 'center';
        ctx.fillText('❤', h.x, h.y); ctx.globalAlpha = 1;
        if (h.y < -20) hearts.splice(j, 1);
      }
      S.raf = requestAnimationFrame(frame);
    }
    S.raf = requestAnimationFrame(frame);
    later(next, 11000);
  }

  /* ---------- game ---------- */
  function sceneGame() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.rocks + ');filter:brightness(.25)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in game">' +
        '<p class="names__kicker">A Little Game</p>' +
        '<h2 class="names__title" style="font-size:clamp(20px,3.4vw,30px)">المّ القلوب</h2>' +
        '<p class="game__score"><span id="gScore">0</span> قلب · باقي <span id="gTime">20</span> ثانية</p>' +
        '<div class="game__area" id="gArea"></div>' +
        '<p class="game__tip">دوس على القلوب اللي بتقع قبل ما تختفي.</p>' +
        '<div style="margin-top:14px">' + nextBtn('خلاص، كمّل') + '</div>' +
      '</div>');
    wireNext(el);

    var area = $('#gArea', el), sc = $('#gScore', el), tm = $('#gTime', el), score = 0, left = 20;
    every(function () {
      if (!el.isConnected) { clearTimers(); return; }
      var h = document.createElement('span');
      h.className = 'heart-fall';
      h.textContent = ['❤', '💛', '💗', '🤍'][Math.floor(Math.random() * 4)];
      h.style.left = (6 + Math.random() * 84) + '%';
      h.style.animationDuration = (2.6 + Math.random() * 2) + 's';
      h.addEventListener('pointerdown', function () {
        score++; sc.textContent = score;
        h.style.transform = 'scale(1.7)'; h.style.opacity = '0';
        setTimeout(function () { h.remove(); }, 180);
      });
      area.appendChild(h);
      setTimeout(function () { if (h.parentNode) h.remove(); }, 5200);
    }, 460);
    every(function () {
      left--; tm.textContent = left;
      if (left <= 0) { clearTimers(); toast('لعبت وحلو، جبت ' + score + ' قلب'); }
    }, 1000);
  }

  /* ---------- counter ---------- */
  function sceneCounter() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.hero + ');filter:brightness(.3)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in count">' +
        '<p class="count__label">Since 27 · 07 · 2026</p>' +
        '<h2 class="count__since">إحنا مع بعض من</h2>' +
        '<div class="count__grid">' +
          '<div class="count__cell"><b id="cY">0</b><span>سنين</span><i class="count__tick"></i></div>' +
          '<div class="count__cell"><b id="cH">0</b><span>ساعات</span><i class="count__tick"></i></div>' +
          '<div class="count__cell"><b id="cM">0</b><span>دقايق</span><i class="count__tick"></i></div>' +
          '<div class="count__cell"><b id="cS">0</b><span>ثواني</span><i class="count__tick"></i></div>' +
        '</div>' +
        '<p style="color:#cbb8ad;font-size:13.5px;margin:22px 0 0">وكل ثانية بتزيد.</p>' +
        '<div style="margin-top:26px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);
    var y = $('#cY', el), h = $('#cH', el), m = $('#cM', el), s = $('#cS', el);
    function draw() {
      var e = elapsed();
      y.textContent = pad(e.years);
      h.textContent = pad(e.hours, 3);
      m.textContent = pad(e.mins);
      s.textContent = pad(e.secs);
    }
    draw(); every(draw, 1000);
  }

  /* ---------- film ---------- */
  function sceneFilm() {
    var shots = [
      { img: IMG.orange, cap: 'في يوم عادي جدًا…' },
      { img: IMG.beach, cap: 'لقيت حد غيّر كل حاجة.' },
      { img: IMG.kiss, cap: 'وبقى كل تفصيلة صغيرة ليها معنى.' },
      { img: IMG.sunset, cap: 'والحكاية لسه في أولها.' }
    ];
    var inner = shots.map(function (s, i) {
      return '<div class="film__shot' + (i === 0 ? ' is-on' : '') + '">' +
        '<div class="ph" style="background-image:url(' + s.img + ')"></div><div class="sh"></div>' +
        '<div class="film__cap"><p>' + s.cap + '</p></div></div>';
    }).join('');
    var el = mount('<div class="film film__bars">' + inner + '<div class="film__grain"></div></div>', { cls: 'film-scene' });
    var btn = document.createElement('div');
    btn.style.cssText = 'position:absolute;bottom:calc(9vh + 26px);left:0;right:0;text-align:center;z-index:6';
    btn.innerHTML = nextBtn('كمّل');
    el.appendChild(btn);
    wireNext(el);

    var idx = 0, nodes = $$('.film__shot', el);
    every(function () {
      idx++;
      if (idx >= nodes.length) { clearTimers(); next(); return; }
      nodes.forEach(function (n, i) { n.classList.toggle('is-on', i === idx); });
    }, 3400);
  }

  /* ---------- finale ---------- */
  function sceneFinale() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.hero + ');filter:brightness(.26)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in finale">' +
        '<img class="finale__mark" src="logo-badge.webp" alt="rav deep design">' +
        '<h3>دي كانت تجربة ' + PACKS[S.tier].name + '</h3>' +
        '<p>في التجربة الحقيقية، الأسماء والصور والأغنية كلهم بتوعكم انتوا. إحنا بس بنجهّز الشكل ونركّبه.</p>' +
        '<div class="finale__cta">' +
          '<a class="btn btn--wa" href="' + waLink(WA_TEXT) + '" target="_blank" rel="noopener">اطلب الباقة على واتساب</a>' +
          '<button class="btn btn--line" type="button" id="finBack">جرّب باقة تانية</button>' +
        '</div>' +
        '<p class="finale__small">rav deep design · مواقع حب سينمائية</p>' +
      '</div>');
    $('#finBack', el).addEventListener('click', function () {
      closeDemo();
      var p = document.getElementById('packages');
      if (p) p.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- personalize (أسطورة) ---------- */
  function scenePersonalize() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sky + ');filter:brightness(.26)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in pers">' +
        '<p class="names__kicker">Make it yours</p>' +
        '<h3>اكتب أسمائكم</h3>' +
        '<p>دي باقة أسطورة، فالتجربة بتتحوّل ليكم انتوا. اكتب الاسمين وشوف.</p>' +
        '<div class="pers__row">' +
          '<input id="pA" maxlength="14" value="' + esc(S.names.a) + '" aria-label="الاسم الأول">' +
          '<span>❤</span>' +
          '<input id="pB" maxlength="14" value="' + esc(S.names.b) + '" aria-label="الاسم التاني">' +
        '</div>' +
        nextBtn('يلا نبدأ') +
      '</div>');
    wireNext(el, function () {
      var a = ($('#pA', el).value || '').trim();
      var b = ($('#pB', el).value || '').trim();
      if (a) S.names.a = a;
      if (b) S.names.b = b;
      next();
    });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- hud ---------- */
  exitBtn.addEventListener('click', closeDemo);
  muteBtn.addEventListener('click', function () {
    S.muted = !S.muted;
    song.muted = S.muted;
    muteBtn.setAttribute('aria-pressed', S.muted ? 'false' : 'true');
    muteBtn.textContent = S.muted ? '♪ الصوت مقفول' : '♪ الصوت شغال';
  });
  document.addEventListener('keydown', function (e) {
    if (!demoOpen) return;
    if (e.key === 'Escape') closeDemo();
  });

  /* ---------- open buttons ---------- */
  $$('[data-open-demo]').forEach(function (b) {
    b.addEventListener('click', function () { openDemo(parseInt(b.getAttribute('data-open-demo'), 10) || 5); });
  });

  // expose a tiny hook for verification
  window.__rav = { open: openDemo, close: closeDemo, state: S };
})();
