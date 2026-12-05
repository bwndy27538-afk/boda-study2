/* ==========================================================
   rav deep design — brand site + cinematic demo engine
   ========================================================== */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var START = new Date('2026-07-27T00:00:00+03:00');
  var WA_NUM = '201147736503';
  var WA_TEXT = 'أهلاً rav deep design 👋\nعايز أعمل موقع حب.\nالمناسبة: \nالأسماء: \nوعايز أعرف السعر والميعاد.';

  function waLink(m) { return 'https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(m); }
  $$('[data-wa]').forEach(function (a) { a.href = waLink(WA_TEXT); });
  var waMain = $('#waMain'); if (waMain) waMain.href = waLink(WA_TEXT);

  /* ---------- counter maths ---------- */
  function elapsed() {
    var d = Date.now() - START.getTime(); if (d < 0) d = 0;
    var days = Math.floor(d / 86400000);
    var years = Math.floor(days / 365), rest = days - years * 365;
    return {
      years: years,
      hours: rest * 24 + Math.floor((d % 86400000) / 3600000),
      mins: Math.floor(d / 60000) % 60,
      secs: Math.floor(d / 1000) % 60
    };
  }
  function pad(n, w) { var s = String(n); while (s.length < (w || 2)) s = '0' + s; return s; }

  var mc = { y: $('#mc-y'), h: $('#mc-h'), m: $('#mc-m'), s: $('#mc-s') };
  function tickMini() {
    if (!mc.y) return; var e = elapsed();
    mc.y.textContent = pad(e.years); mc.h.textContent = pad(e.hours, 3);
    mc.m.textContent = pad(e.mins); mc.s.textContent = pad(e.secs);
  }
  tickMini(); setInterval(tickMini, 1000);

  /* ==========================================================
     AUDIO — generated, no files except the two tracks
     ========================================================== */
  var AC = null, MASTER = null;
  function actx() {
    if (!AC) {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      AC = new C(); MASTER = AC.createGain(); MASTER.gain.value = .85; MASTER.connect(AC.destination);
    }
    if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
    return AC;
  }
  function tone(f, t, dur, type, vol) {
    if (!AC) return;
    var o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol == null ? .12 : vol, t + .015);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(MASTER); o.start(t); o.stop(t + dur + .05);
  }
  function sfx(kind) {
    if (!actx()) return;
    var t = AC.currentTime;
    if (kind === 'click') { tone(1180, t, .07, 'triangle', .05); tone(1760, t + .02, .05, 'sine', .025); }
    else if (kind === 'flip') { tone(720, t, .06, 'square', .022); tone(1080, t + .03, .05, 'sine', .018); }
    else if (kind === 'open') { tone(523, t, .18, 'sine', .07); tone(784, t + .09, .28, 'sine', .06); tone(1046, t + .18, .4, 'sine', .05); }
    else if (kind === 'good') { tone(880, t, .12, 'sine', .07); tone(1320, t + .1, .2, 'sine', .06); }
    else if (kind === 'tick') { tone(1500, t, .035, 'square', .015); }
  }
  // every press makes a sound (toasts stay silent)
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('button, a, summary, .mem-card, .dot') : null;
    if (el) sfx('click');
  }, true);

  /* ---------- ambient music ---------- */
  var ambient = $('#ambient'), soundBtn = $('#soundToggle'), soundLabel = $('#soundLabel');
  var ambientOn = false, ambientBlocked = false;
  ambient.volume = .34;
  function paintSound() {
    if (!soundBtn) return;
    soundBtn.setAttribute('aria-pressed', ambientOn ? 'true' : 'false');
    soundLabel.textContent = ambientOn ? 'الموسيقى شغالة' : 'شغّل الموسيقى';
    document.body.classList.toggle('music-off', !ambientOn);
    document.body.classList.toggle('music-blocked', ambientBlocked && !ambientOn);
  }
  function startAmbient() {
    if (ambientOn || demoOpen) return;
    actx();
    var p = ambient.play();
    if (p && p.then) {
      p.then(function () { ambientOn = true; ambientBlocked = false; paintSound(); })
        .catch(function () { ambientOn = false; ambientBlocked = true; paintSound(); });
    }
  }
  if (soundBtn) soundBtn.addEventListener('click', function () {
    actx();
    if (ambientOn) { ambient.pause(); ambientOn = false; paintSound(); }
    else startAmbient();
  });
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (demoOpen) return;
      if (e && e.target && e.target.closest && e.target.closest('#soundToggle')) return;
      startAmbient();
    }, { passive: true });
  });
  paintSound();

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 2600);
  }

  /* ==========================================================
     BRAND SITE — motion
     ========================================================== */
  var nav = $('#nav');
  var bar = $('#scrollBar');
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle('is-stuck', y > 40);
    if (bar) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    }
    $$('[data-parallax]').forEach(function (el) {
      var r = el.getBoundingClientRect();
      var mid = r.top + r.height / 2 - window.innerHeight / 2;
      var k = parseFloat(el.getAttribute('data-parallax')) || .12;
      el.style.transform = 'translate3d(0,' + (-mid * k).toFixed(2) + 'px,0)';
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: .12, rootMargin: '0px 0px -8% 0px' }) : null;
  $$('.reveal').forEach(function (el, i) {
    el.style.transitionDelay = ((i % 4) * 70) + 'ms';
    io ? io.observe(el) : el.classList.add('is-in');
  });

  /* sticky showcase: 4 beats driven by scroll */
  (function showcase() {
    var sec = $('#showcase'); if (!sec) return;
    var beats = $$('.beat', sec), imgs = $$('.show__img', sec), inner = $('.show__inner', sec);
    function upd() {
      var r = sec.getBoundingClientRect();
      var total = r.height - window.innerHeight;
      if (total <= 0) return;
      var p = Math.min(1, Math.max(0, -r.top / total));
      var idx = Math.min(beats.length - 1, Math.floor(p * beats.length));
      beats.forEach(function (b, i) { b.classList.toggle('is-on', i === idx); });
      imgs.forEach(function (im, i) { im.classList.toggle('is-on', i === idx); });
      if (inner) inner.style.setProperty('--p', p.toFixed(3));
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd); upd();
  })();

  /* ==========================================================
     DEMO
     ========================================================== */
  var root = $('#demoRoot'), stage = $('#demoStage'), dots = $('#demoDots');
  var tierLabel = $('#demoTierLabel'), exitBtn = $('#demoExit'), muteBtn = $('#demoMute');
  var song = $('#song');
  var demoOpen = false;

  var PACKS = {
    1: { name: 'همسة', price: '50', frame: 'hamsa.html' },
    2: { name: 'وعد', price: '100', frame: 'exp100.html' },
    3: { name: 'حكاية', price: '150', frame: 'exp150.html' },
    4: { name: 'سينما', price: '200', frame: 'exp200.html' },
    5: { name: 'أسطورة', price: '250', frame: 'exp250.html' }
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
    orange: 'https://images.unsplash.com/photo-1521033719794-41049d18b8d4?w=1200&q=72&auto=format&fit=crop',
    rose: 'https://images.unsplash.com/photo-1575543483595-568b7afb6b9e?w=1200&q=72&auto=format&fit=crop',
    petals: 'https://images.unsplash.com/photo-1541724673942-6b2993cf1c81?w=1200&q=72&auto=format&fit=crop',
    roses: 'https://images.unsplash.com/photo-1578439231583-9eca0a363860?w=1200&q=72&auto=format&fit=crop',
    silk: 'https://images.unsplash.com/photo-1615919737249-965d68c7e439?w=1200&q=72&auto=format&fit=crop',
    frame: 'https://images.unsplash.com/photo-1584481055897-01ab2669fb92?w=1200&q=72&auto=format&fit=crop'
  };

  var TIER_LOOK = {
    2: { a: '#f3d8b0', b: '#c98b8b', name: 'وعد' },
    3: { a: '#ffe6b0', b: '#e06b8b', name: 'حكاية' },
    4: { a: '#ffd9a8', b: '#b03a5b', name: 'سينما' },
    5: { a: '#ffe9b8', b: '#d9a441', name: 'أسطورة' }
  };

  var S = {
    tier: 2, idx: 0, list: [], names: { a: 'Boda', b: 'Raneem' },
    muted: false, timers: [], raf: 0
  };

  function clearTimers() {
    S.timers.forEach(function (t) { clearTimeout(t); clearInterval(t); });
    S.timers = [];
    if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  }
  function later(fn, ms) { var t = setTimeout(fn, ms); S.timers.push(t); return t; }
  function every(fn, ms) { var t = setInterval(fn, ms); S.timers.push(t); return t; }

  function scenesFor(t) {
    if (t === 1) return ['hamsa'];
    return ['intro', 'frame'];
  }

  function openDemo(tier) {
    var t = tier || 5;
    S.tier = t; S.idx = 0; S.list = scenesFor(t);
    root.hidden = false; root.classList.add('is-open');
    root.setAttribute('data-tier', t);
    document.body.classList.add('is-locked');
    demoOpen = true;
    if (ambientOn) ambient.pause();
    tierLabel.textContent = PACKS[t].name + ' · ' + PACKS[t].price + ' جنيه';
    stage.innerHTML = '';
    buildDots();
    if (t === 1) hamsaScene(); else gateScene();
  }

  function closeDemo() {
    clearTimers();
    song.pause(); song.currentTime = 0;
    root.classList.remove('is-open'); root.hidden = true;
    document.body.classList.remove('is-locked');
    demoOpen = false; stage.innerHTML = '';
    if (ambientOn) { ambient.play().catch(function () {}); }
  }

  function buildDots() {
    dots.innerHTML = '';
    S.list.forEach(function () { var d = document.createElement('span'); d.className = 'dot'; dots.appendChild(d); });
    paintDots();
  }
  function paintDots() {
    $$('.dot', dots).forEach(function (d, i) { d.classList.toggle('is-on', i <= S.idx - 1); });
  }

  function mount(html, opts) {
    opts = opts || {};
    var el = document.createElement('div');
    el.className = 'scene ' + (opts.cls || '');
    el.innerHTML = html;
    stage.appendChild(el);
    $$('.scene', stage).forEach(function (p) { if (p !== el) { p.classList.remove('is-live'); p.classList.add('is-out'); } });
    requestAnimationFrame(function () { el.classList.add('is-live'); });
    later(function () { $$('.scene', stage).forEach(function (p) { if (p !== el) p.remove(); }); }, 1100);
    return el;
  }
  function nextBtn(label) {
    return '<button class="btn btn--gold scene__next" type="button" data-next>' + (label || 'كمّل') + '</button>';
  }
  function wireNext(el, fn) {
    var b = $('[data-next]', el);
    if (b) b.addEventListener('click', function () { sfx('open'); fn ? fn() : next(); });
  }
  function next() {
    clearTimers(); S.idx++; paintDots();
    if (S.idx >= S.list.length) return;
    play(S.list[S.idx]);
  }
  function play(name) {
    switch (name) {
      case 'hamsa': return;
      case 'frame': return sceneFrame();
      case 'pers': return scenePersonalize();
      case 'intro': return sceneIntro();
      case 'figure': return sceneFigure();
      case 'letter': return sceneLetter();
      case 'gallery': return sceneGallery();
      case 'stars': return sceneStars();
      case 'memory': return sceneMemory();
      case 'film': return sceneFilm();
      case 'counter': return sceneCounter();
      case 'finale': return sceneFinale();
      default: return next();
    }
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- tier 1: the original page ---------- */
  function hamsaScene() {
    var el = mount('<iframe class="hamsa-frame" src="hamsa.html" title="تجربة همسة" allow="autoplay; fullscreen"></iframe>', { cls: 'hamsa-scene' });
    el.style.padding = '0';
    S.idx = S.list.length; paintDots();
    var back = document.createElement('button');
    back.className = 'hud-btn hamsa-back';
    back.textContent = '✕ رجوع للباقات';
    back.addEventListener('click', function () { closeDemo(); var p = document.getElementById('packages'); if (p) p.scrollIntoView({ behavior: 'smooth' }); });
    el.appendChild(back);
  }

  /* ---------- the package experience itself ---------- */
  function sceneFrame() {
    var t = S.tier, src = PACKS[t].frame;
    var el = mount('<iframe class="hamsa-frame" src="' + src + '" title="تجربة ' + PACKS[t].name + '" allow="autoplay; fullscreen"></iframe>', { cls: 'hamsa-scene' });
    el.style.padding = '0';
    S.idx = S.list.length; paintDots();
    var back = document.createElement('button');
    back.className = 'hud-btn hamsa-back';
    back.textContent = '✕ رجوع للباقات';
    back.addEventListener('click', function () {
      closeDemo();
      var p = document.getElementById('packages'); if (p) p.scrollIntoView({ behavior: 'smooth' });
    });
    el.appendChild(back);
  }

  /* ---------- gate ---------- */
  function gateScene() {
    var el = mount(
      '<div class="gate"><div class="gate__box">' +
        '<img class="gate__logo" src="logo-badge.webp" alt="">' +
        '<h3>الباسورد</h3>' +
        '<p>دي تجربة خاصة. اكتب الباسورد اللي اتبعتلك.</p>' +
        '<input class="gate__input" id="gateInput" type="password" autocomplete="off" placeholder="• • • •" aria-label="الباسورد">' +
        '<p class="gate__err" id="gateErr"></p>' +
        '<button class="btn btn--gold" id="gateGo" type="button" style="width:100%">افتح الحكاية</button>' +
        '<p class="gate__hint">باسورد التجربة: <b>love</b></p>' +
      '</div></div>', { cls: 'gate-scene' });

    var input = $('#gateInput', el), err = $('#gateErr', el);
    function attempt() {
      var v = (input.value || '').trim().toLowerCase();
      if (v === 'love') {
        actx();
        song.currentTime = 0; song.volume = .62; song.muted = S.muted;
        song.play().catch(function () {});
        muteBtn.setAttribute('aria-pressed', S.muted ? 'false' : 'true');
        muteBtn.textContent = S.muted ? '♪ الصوت مقفول' : '♪ الصوت شغال';
        sfx('open');
        S.idx = 0; paintDots();
        play(S.list[0]);
      } else {
        err.textContent = 'الباسورد مش صح. جرّب love';
        input.value = ''; input.focus();
      }
    }
    $('#gateGo', el).addEventListener('click', attempt);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') attempt(); });
    setTimeout(function () { try { input.focus(); } catch (e) {} }, 320);
  }

  /* ---------- cinematic intro: flipping images ---------- */
  function sceneIntro() {
    var t = S.tier, look = TIER_LOOK[t];
    var pool = [IMG.hero, IMG.beach, IMG.kiss, IMG.sunset, IMG.field, IMG.glow, IMG.orange, IMG.rose, IMG.petals, IMG.silk];
    var n = t === 2 ? 5 : t === 3 ? 6 : t === 4 ? 7 : 8;
    var pics = pool.slice(0, n);
    var cards = pics.map(function (src, i) {
      return '<div class="flip-card" data-i="' + i + '" style="background-image:url(' + src + ')"></div>';
    }).join('');

    var el = mount(
      '<div class="flip-stage">' + cards +
        '<div class="flip-grain"></div>' +
        '<div class="flip-bars"></div>' +
        '<div class="flip-title"><span class="flip-kicker">A ' + (t >= 4 ? 'CINEMATIC' : 'LOVE') + ' STORY</span>' +
        '<b>' + look.name + '</b></div>' +
      '</div>', { cls: 'intro-scene' });

    var nodes = $$('.flip-card', el), i = 0;
    function step() {
      if (i >= nodes.length) {
        el.classList.add('is-done');
        later(next, 900); return;
      }
      nodes.forEach(function (c, k) { c.classList.toggle('is-on', k === i); });
      sfx('flip');
      i++;
      later(step, t >= 4 ? 430 : 520);
    }
    later(step, 160);
  }

  function petalRing(R, n, off, fill, op) {
    var out = '<g fill="' + fill + '" opacity="' + op + '" stroke="rgba(255,255,255,.18)" stroke-width=".7">';
    for (var i = 0; i < n; i++) {
      var a = off + i * (360 / n);
      out += '<path transform="rotate(' + a + ' 100 100)" d="M100 100 Q ' +
        (100 - R * .56).toFixed(1) + ' ' + (100 - R * .48).toFixed(1) + ' 100 ' + (100 - R).toFixed(1) + ' Q ' +
        (100 + R * .56).toFixed(1) + ' ' + (100 - R * .48).toFixed(1) + ' 100 100 Z"/>';
    }
    return out + '</g>';
  }
  function reelHoles() {
    var out = '<g fill="#120409" opacity=".92">';
    for (var i = 0; i < 6; i++) {
      var a = (i * 60 - 90) * Math.PI / 180;
      out += '<circle cx="' + (100 + 46 * Math.cos(a)).toFixed(1) + '" cy="' + (100 + 46 * Math.sin(a)).toFixed(1) + '" r="16"/>';
    }
    return out + '</g>';
  }

  /* ---------- 3D figure ---------- */
  function sceneFigure() {
    var t = S.tier, look = TIER_LOOK[t];
    var art = {
      2: '<svg viewBox="0 0 200 200"><defs>' +
        '<radialGradient id="r2" cx="50%" cy="44%" r="64%"><stop offset="0" stop-color="#fff7f9"/><stop offset=".42" stop-color="#f3a9be"/><stop offset="1" stop-color="#8e2b48"/></radialGradient>' +
        '<linearGradient id="r2b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffdbe4"/><stop offset="1" stop-color="#a63a58"/></linearGradient>' +
        '</defs>' +
        petalRing(80, 6, 0, 'url(#r2b)', .92) +
        petalRing(63, 6, 30, 'url(#r2)', .96) +
        petalRing(46, 5, 12, 'url(#r2)', 1) +
        petalRing(30, 4, 45, '#fbe4eb', 1) +
        '<circle cx="100" cy="100" r="8.5" fill="#fff8fa"/><circle cx="100" cy="100" r="4" fill="#e79bb2"/>' +
        '</svg>',
      3: '<svg viewBox="0 0 200 200"><defs>' +
        '<linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd3df"/><stop offset=".55" stop-color="#e0557c"/><stop offset="1" stop-color="#8c1f3f"/></linearGradient>' +
        '</defs>' +
        '<path fill="url(#g3)" d="M100 172 C72 150 32 122 32 88 C32 63 50 47 70 47 C84 47 95 55 100 68 C105 55 116 47 130 47 C150 47 168 63 168 88 C168 122 128 150 100 172 Z"/>' +
        '<path fill="rgba(255,255,255,.26)" d="M60 62 C50 71 48 84 53 94 C44 83 47 66 60 62 Z"/>' +
        '<path fill="rgba(255,255,255,.14)" d="M74 54 C64 62 62 74 66 84 C58 74 61 57 74 54 Z"/>' +
        '</svg>',
      4: '<svg viewBox="0 0 200 200"><defs>' +
        '<linearGradient id="g4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9c4"/><stop offset=".6" stop-color="#d98b4a"/><stop offset="1" stop-color="#a02a4a"/></linearGradient>' +
        '</defs>' +
        '<circle cx="100" cy="100" r="80" fill="rgba(24,8,14,.42)" stroke="url(#g4)" stroke-width="9"/>' +
        '<circle cx="100" cy="100" r="62" fill="none" stroke="url(#g4)" stroke-width="2" opacity=".6"/>' +
        reelHoles() +
        '<circle cx="100" cy="100" r="14" fill="url(#g4)"/><circle cx="100" cy="100" r="5" fill="#2a0d18"/>' +
        '</svg>',
      5: '<svg viewBox="0 0 200 200"><defs>' +
        '<linearGradient id="g5" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8"/><stop offset=".5" stop-color="#e6b851"/><stop offset="1" stop-color="#8a6220"/></linearGradient>' +
        '</defs>' +
        '<path fill="url(#g5)" d="M32 142 L23 72 L66 104 L100 50 L134 104 L177 72 L168 142 Z"/>' +
        '<rect x="30" y="148" width="140" height="20" rx="8" fill="url(#g5)"/>' +
        '<circle cx="100" cy="86" r="7" fill="#fff8e2"/><circle cx="64" cy="112" r="5" fill="#fff8e2"/><circle cx="136" cy="112" r="5" fill="#fff8e2"/>' +
        '<circle cx="24" cy="68" r="6" fill="#fff8e2"/><circle cx="176" cy="68" r="6" fill="#fff8e2"/><circle cx="100" cy="46" r="6" fill="#fff8e2"/>' +
        '</svg>'
    }[t];
    var label = { 2: 'وردة من نور', 3: 'قلب بيضرب', 4: 'شريط سينما', 5: 'تاج الحكاية' }[t];

    var el = mount(
      '<div class="fig-wrap">' +
        '<div class="fig-glow"></div>' +
        '<div class="fig3d">' +
          '<div class="fig-layer l1">' + art + '</div>' +
          '<div class="fig-layer l2">' + art + '</div>' +
          '<div class="fig-layer l3">' + art + '</div>' +
          '<div class="fig-layer l4">' + art + '</div>' +
        '</div>' +
        '<div class="fig-floor"></div>' +
        '<p class="fig-label">' + label + '</p>' +
        '<div class="fig-cta">' + nextBtn('كمّل') + '</div>' +
      '</div>', { cls: 'figure-scene' });
    el.style.setProperty('--a', look.a); el.style.setProperty('--b', look.b);
    wireNext(el);
    later(next, 9000);
  }

  /* ---------- letter ---------- */
  function sceneLetter() {
    var long = S.tier >= 3;
    var txt = long
      ? 'كل حاجة حلوة في الدنيا بتبدأ من لحظة، وحكايتنا بدأت في يوم عادي جدًا، بس قلبي حس إن الدنيا اتغيّرت.\n\nمن يومها وأنا بعرف إن في حد مستنياني، وبتفاصيلك الصغيرة بقيت أحلى حاجة في يومي. ضحكتك، وطريقتك، وحتى سكوتك.\n\nعملتلك المكان ده عشان كل مرة تحس إنك لوحدك، تفتحه وتلاقي حد بيحبك أكتر من أي حاجة.'
      : 'في حد في الدنيا دي، كل ما أفكر فيه أرتح. عشان كده عملتلك المكان ده، وسبت جواه كلامي كله.\n\nبحبك، وبتمنى كل يوم يكون معاك.';
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.glow + ');filter:brightness(.2)"></div>' +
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
      if (i % 8 === 0) sfx('tick');
      if (i >= txt.length) clearTimers();
    }, 30);
  }

  /* ---------- gallery: stock photos in a 3D ring ---------- */
  function sceneGallery() {
    var pics = [IMG.field, IMG.kiss, IMG.beach, IMG.glow, IMG.sunset, IMG.orange];
    var items = pics.map(function (src, i) {
      return '<figure class="ring__item" style="--i:' + i + '"><img src="' + src + '" alt="لحظة رومانسية" loading="lazy"></figure>';
    }).join('');
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sky + ');filter:brightness(.26)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in gal">' +
        '<p class="names__kicker">Our Moments</p>' +
        '<h2 class="names__title" style="font-size:clamp(21px,3.4vw,32px)">صورنا</h2>' +
        '<div class="ring-wrap"><div class="ring">' + items + '</div></div>' +
        '<div style="margin-top:14px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);
    var ring = $('.ring', el), ang = 0;
    every(function () { ang += .28; ring.style.transform = 'rotateY(' + ang + 'deg)'; }, 40);
  }

  /* ---------- stars ---------- */
  function sceneStars() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sea + ');filter:brightness(.26)"></div>' +
      '<div class="scene__veil" style="background:linear-gradient(180deg,rgba(4,2,8,.9),rgba(4,2,8,.55) 40%,rgba(4,2,8,.95))"></div>' +
      '<div class="stars"><canvas id="starCv"></canvas>' +
        '<svg class="dove" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true"><path d="M60 12c-6 1-10 4-13 8-3-3-7-5-12-5-9 0-16 7-16 16 0 2 .3 4 1 6-6-1-11-4-15-9-1 3-2 6-2 9 0 8 5 15 12 18-2 .6-4 .9-6 .9-1.5 0-3-.2-4.4-.6C7 61 14 65 22 65c17 0 30-13 30-30v-1c4-2 7-5 9-9-3 1-6 1.6-9 1.7 3-2 5-5 6-8.7z"/></svg>' +
      '</div>' +
      '<div class="scene__in">' +
        '<p class="names__kicker">Under The Same Sky</p>' +
        '<h2 class="names__title" style="font-size:clamp(20px,3.6vw,36px)">كل نجمة في السما<br>شايفة حكايتنا</h2>' +
        '<div style="margin-top:26px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);
    var cv = $('#starCv', el), ctx = cv.getContext('2d'), stars = [], hearts = [];
    function size() { cv.width = el.clientWidth; cv.height = el.clientHeight; }
    size();
    var n = Math.min(150, Math.round(el.clientWidth / 8));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + .3, p: Math.random() * 6.28 });
    function frame(t) {
      if (!el.isConnected) return;
      ctx.clearRect(0, 0, cv.width, cv.height);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i], a = .35 + .65 * Math.abs(Math.sin(t / 1400 + s.p));
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283);
        ctx.fillStyle = 'rgba(255,240,210,' + a.toFixed(2) + ')'; ctx.fill();
      }
      if (Math.random() < .05 && hearts.length < 22) hearts.push({ x: Math.random() * cv.width, y: cv.height + 20, s: 8 + Math.random() * 10, v: .35 + Math.random() * .5, o: .5 + Math.random() * .4 });
      for (var j = hearts.length - 1; j >= 0; j--) {
        var h = hearts[j]; h.y -= h.v;
        ctx.font = h.s + 'px serif'; ctx.globalAlpha = h.o; ctx.fillStyle = '#e2658a';
        ctx.textAlign = 'center'; ctx.fillText('❤', h.x, h.y); ctx.globalAlpha = 1;
        if (h.y < -20) hearts.splice(j, 1);
      }
      S.raf = requestAnimationFrame(frame);
    }
    S.raf = requestAnimationFrame(frame);
    later(next, 10000);
  }

  /* ---------- memory game ---------- */
  function sceneMemory() {
    var pairs = ['❤', '🌹', '✨'];
    var deck = pairs.concat(pairs).map(function (v, i) { return { v: v, i: i }; });
    for (var i = deck.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp; }
    var cards = deck.map(function (c, i) {
      return '<button class="mem-card" type="button" data-v="' + c.v + '"><span>' + c.v + '</span></button>';
    }).join('');
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.rocks + ');filter:brightness(.24)"></div>' +
      '<div class="scene__veil"></div>' +
      '<div class="scene__in game">' +
        '<p class="names__kicker">A Little Game</p>' +
        '<h2 class="names__title" style="font-size:clamp(19px,3.2vw,28px)">وصل كل قلب لقلبه</h2>' +
        '<p class="game__score"><span id="mScore">0</span> / 3 أزواج</p>' +
        '<div class="mem-grid" id="memGrid">' + cards + '</div>' +
        '<p class="game__tip">دوس على كرتين متشابهين.</p>' +
        '<div style="margin-top:14px">' + nextBtn('خلاص، كمّل') + '</div>' +
      '</div>');
    wireNext(el);
    var grid = $('#memGrid', el), sc = $('#mScore', el), first = null, lock = false, found = 0;
    $$('.mem-card', grid).forEach(function (card) {
      card.addEventListener('click', function () {
        if (lock || card.classList.contains('is-up')) return;
        card.classList.add('is-up'); sfx('flip');
        if (!first) { first = card; return; }
        if (first.getAttribute('data-v') === card.getAttribute('data-v')) {
          found++; sc.textContent = found; sfx('good');
          first = null;
          if (found === 3) { toast('وصلت كل القلوب ❤'); }
          return;
        }
        lock = true;
        var a = first; first = null;
        later(function () { a.classList.remove('is-up'); card.classList.remove('is-up'); lock = false; }, 700);
      });
    });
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
    btn.style.cssText = 'position:absolute;bottom:calc(9vh + 24px);left:0;right:0;text-align:center;z-index:6';
    btn.innerHTML = nextBtn('كمّل');
    el.appendChild(btn);
    wireNext(el);
    var idx = 0, nodes = $$('.film__shot', el);
    every(function () {
      idx++;
      if (idx >= nodes.length) { clearTimers(); next(); return; }
      nodes.forEach(function (n, i) { n.classList.toggle('is-on', i === idx); });
      sfx('flip');
    }, 3300);
  }

  /* ---------- counter ---------- */
  function sceneCounter() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.hero + ');filter:brightness(.28)"></div>' +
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
        '<div style="margin-top:24px">' + nextBtn('كمّل') + '</div>' +
      '</div>');
    wireNext(el);
    var y = $('#cY', el), h = $('#cH', el), m = $('#cM', el), s = $('#cS', el);
    function draw() {
      var e = elapsed();
      y.textContent = pad(e.years); h.textContent = pad(e.hours, 3);
      m.textContent = pad(e.mins); s.textContent = pad(e.secs);
    }
    draw(); every(draw, 1000);
  }

  /* ---------- finale ---------- */
  function sceneFinale() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.hero + ');filter:brightness(.24)"></div>' +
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
      var p = document.getElementById('packages'); if (p) p.scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- personalize (أسطورة) ---------- */
  function scenePersonalize() {
    var el = mount(
      '<div class="scene__bg" style="background-image:url(' + IMG.sky + ');filter:brightness(.24)"></div>' +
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
      var a = ($('#pA', el).value || '').trim(), b = ($('#pB', el).value || '').trim();
      if (a) S.names.a = a; if (b) S.names.b = b;
      next();
    });
  }

  /* ---------- hud ---------- */
  if (exitBtn) exitBtn.addEventListener('click', closeDemo);
  if (muteBtn) muteBtn.addEventListener('click', function () {
    S.muted = !S.muted; song.muted = S.muted;
    muteBtn.setAttribute('aria-pressed', S.muted ? 'false' : 'true');
    muteBtn.textContent = S.muted ? '♪ الصوت مقفول' : '♪ الصوت شغال';
  });
  document.addEventListener('keydown', function (e) { if (demoOpen && e.key === 'Escape') closeDemo(); });

  $$('[data-open-demo]').forEach(function (b) {
    b.addEventListener('click', function () { openDemo(parseInt(b.getAttribute('data-open-demo'), 10) || 5); });
  });

  window.__rav = { open: openDemo, close: closeDemo, state: S };
})();
