/* ==========================================================
   Boda Chat — round 2 layer
   Drawn SVG artwork (no emoji), feed, 1:1 chat, settings,
   room settings, themes, sound + motion.
   Everything persists through BD (MQTT retained topics +
   the device profile).
   ========================================================== */
(function () {
  'use strict';
  if (!window.BD || !window.__bdc) return;

  var S = window.__bdc.state;
  var TOKEN = window.__bdc.token;
  var NS = BD.config.mqtt.ns;
  var app = document.getElementById('app');

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function save() { try { BD.saveProfile(S); } catch (e) {} }
  function tone(f, d, type, v) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!window.__ac) window.__ac = new AC();
      var ac = window.__ac; if (ac.state === 'suspended') ac.resume();
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'sine'; o.frequency.value = f || 660;
      g.gain.value = v || 0.06; o.connect(g); g.connect(ac.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + (d || 0.14));
      o.stop(ac.currentTime + (d || 0.14) + 0.02);
    } catch (e) {}
  }

  /* ---------------- drawn artwork ---------------- */
  var P = {
    home: '<path d="M4 11.2 12 4.5l8 6.7V20a1 1 0 0 1-1 1h-4.5v-5.2h-5V21H5a1 1 0 0 1-1-1z"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    spark: '<path d="M12 3l1.9 5.4L19.5 10l-5.6 1.6L12 17l-1.9-5.4L4.5 10l5.6-1.6z"/>',
    user: '<circle cx="12" cy="8.4" r="3.6"/><path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0"/>',
    heart: '<path d="M12 20s-7.2-4.6-7.2-9.3A4 4 0 0 1 12 8.1a4 4 0 0 1 7.2 2.6C19.2 15.4 12 20 12 20z"/>',
    comment: '<path d="M4 5.5h16v10H9.6L5.6 19v-3.5H4z"/>',
    share: '<path d="M14 4l6 6-6 6v-3.4c-4.2 0-6.6 1.2-8.4 3.9.4-5.4 3-8.7 8.4-9V4z"/>',
    gift: '<rect x="4" y="9.5" width="16" height="10.5" rx="1.6"/><path d="M4 13.5h16M12 9.5V20M12 9.5C10 9.5 7.6 8.8 7.6 6.6A2.1 2.1 0 0 1 12 6a2.1 2.1 0 0 1 4.4.6c0 2.2-2.4 2.9-4.4 2.9z"/>',
    crown: '<path d="M3.5 8.5 7 13l5-7 5 7 3.5-4.5V19h-17z"/>',
    rocket: '<path d="M12 3c3.4 1.6 5 4.6 5 8 0 2-.7 3.7-1.8 5H8.8C7.7 14.7 7 13 7 11c0-3.4 1.6-6.4 5-8z"/><circle cx="12" cy="10" r="1.7"/><path d="M9 16l-2 5 3.4-2M15 16l2 5-3.4-2"/>',
    gem: '<path d="M8 3h8l4 6-8 12L4 9z"/><path d="M4 9h16M12 3v18"/>',
    rose: '<path d="M12 4.2a3.1 3.1 0 0 1 3 3.1 3 3 0 0 1-1.4 2.5c1.6.4 2.6 1.6 2.6 3a3.3 3.3 0 0 1-6.6 0c0-1.4 1-2.6 2.6-3A3 3 0 0 1 9 7.3 3.1 3.1 0 0 1 12 4.2z"/><path d="M12 13v7M12 16.5c-2.2 0-3.4-1-4-2.2M12 18c1.9 0 3-.8 3.6-1.9"/>',
    phone: '<path d="M6.5 3.5h3l1.6 4-2 1.4a12 12 0 0 0 6 6l1.4-2 4 1.6v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z"/>',
    camera: '<rect x="3.5" y="7" width="17" height="12.5" rx="2.4"/><circle cx="12" cy="13.2" r="3.4"/><path d="M8.5 7l1.4-2.4h4.2L15.5 7"/>',
    flag: '<path d="M6 21V4h11l-2 4 2 4H6"/>',
    back: '<path d="M14.5 5 8 12l6.5 7"/>',
    gear: '<circle cx="12" cy="12" r="3.1"/><path d="M12 3.5v2.2M12 18.3v2.2M4.8 12H7M17 12h2.2M6.9 6.9 8.5 8.5M15.5 15.5l1.6 1.6M17.1 6.9 15.5 8.5M8.5 15.5 6.9 17.1"/>',
    send: '<path d="M4 11.8 20 4l-6.2 16-2.4-6.4z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chat: '<path d="M4 5.5h16v10H9.6L5.6 19v-3.5H4z"/>',
    bolt: '<path d="M13 3 6 13h4l-1 8 7-10h-4z"/>',
    check: '<path d="M5 12.5 10 17.5 19 7"/>',
    moon: '<path d="M15.5 3.5a8.5 8.5 0 1 0 5 13.4A9.5 9.5 0 0 1 15.5 3.5z"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    palette: '<circle cx="12" cy="12" r="8.2"/><circle cx="9" cy="10" r="1.2"/><circle cx="15" cy="10" r="1.2"/><circle cx="9.6" cy="15" r="1.2"/>',
    globe: '<circle cx="12" cy="12" r="8.2"/><path d="M4 12h16M12 4c2.4 2.4 2.4 13.6 0 16M12 4c-2.4 2.4-2.4 13.6 0 16"/>'
  };
  function svg(name, size, cls) {
    var d = P[name] || P.spark;
    return '<svg class="bi ' + (cls || '') + '" viewBox="0 0 24 24" width="' + (size || 22) + '" height="' + (size || 22) +
      '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }

  /* emoji -> drawn icon, everywhere */
  var EMO = [
    [/[\u{1F3E0}\u{1F3E1}]/u, 'home'], [/[\u{1F399}\u{FE0F}?]/u, 'mic'], [/[\u{2728}]/u, 'spark'],
    [/[\u{1F464}\u{1F465}]/u, 'user'], [/[\u{2764}\u{FE0F}?]/u, 'heart'], [/[\u{1F4AC}]/u, 'comment'],
    [/[\u{1F381}]/u, 'gift'], [/[\u{1F451}]/u, 'crown'], [/[\u{1F680}]/u, 'rocket'], [/[\u{1F48E}]/u, 'gem'],
    [/[\u{1F339}]/u, 'rose'], [/[\u{1F4DE}]/u, 'phone'], [/[\u{1F3A4}]/u, 'mic'], [/[\u{1F3A5}\u{1F4F7}]/u, 'camera'],
    [/[\u{2691}\u{1F6A9}]/u, 'flag'], [/[\u{2699}\u{FE0F}?]/u, 'gear'], [/[\u{1F510}\u{1F512}]/u, 'lock'],
    [/[\u{1F4CB}]/u, 'copy'], [/[\u{1F4A0}\u{1F4AB}]/u, 'spark'], [/[\u{1F4F7}]/u, 'camera'],
    [/[\u{1F6AB}]/u, 'close'], [/[\u{1F3A8}]/u, 'palette'], [/[\u{1F310}]/u, 'globe'], [/[\u{2B50}\u{1F31F}]/u, 'spark'],
    [/[\u{2709}\u{2197}\u{FE0F}?]/u, 'share'], [/[\u{1F4DD}\u{270F}\u{FE0F}?]/u, 'plus'], [/[\u{1F3B5}\u{1F3B6}]/u, 'bolt'],
    [/[\u{1F512}]/u, 'lock'], [/[\u{1F319}\u{1F31B}\u{1F31C}]/u, 'moon'], [/[\u26A1]/u, 'bolt'], [/[\u{2190}]/u, 'back'], [/[\u{2714}\u{FE0F}?]/u, 'check']
  ];
  var SKIP = { SCRIPT: 1, STYLE: 1, SVG: 1, PATH: 1, TEXTAREA: 1 };
  function iconize(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (!n.nodeValue || !/[\u2190-\u2BFF\u{1F000}-\u{1FAFF}\uFE0F]/u.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
        var p = n.parentNode; if (!p || SKIP[p.tagName]) return NodeFilter.FILTER_REJECT;
        if (p.classList && p.classList.contains('bi')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var hits = [];
    while (walker.nextNode()) hits.push(walker.currentNode);
    hits.forEach(function (n) {
      var txt = n.nodeValue, changed = false, out = document.createElement('span');
      EMO.forEach(function (pair) {
        if (pair[0].test(txt)) { txt = txt.replace(pair[0], '\u0000' + pair[1] + '\u0000'); changed = true; }
      });
      if (!changed) return;
      var parts = txt.split('\u0000');
      parts.forEach(function (part, i) {
        if (i % 2 === 0) { if (part) out.appendChild(document.createTextNode(part)); }
        else {
          var w = document.createElement('span');
          w.className = 'biw'; w.innerHTML = svg(part, 18);
          out.appendChild(w);
        }
      });
      if (n.parentNode) n.parentNode.replaceChild(out, n);
    });
  }

  /* ---------------- styles ---------------- */
  var css = document.createElement('style');
  css.textContent = [
    '.biw{display:inline-flex;align-items:center;justify-content:center;vertical-align:-3px;line-height:1}',
    '.bi{display:block}',
    '.tabs .tab .ic .biw,.tabs .tab .ic{color:inherit}',
    '.screen{animation:sIn .34s cubic-bezier(.2,.8,.2,1)}',
    '@keyframes sIn{from{opacity:0;transform:translateY(10px) scale(.995)}to{opacity:1;transform:none}}',
    '.btn,.qcard,.tab,.list button,.gift{transition:transform .12s ease,box-shadow .2s ease}',
    '.btn:active,.qcard:active,.tab:active,.list button:active{transform:scale(.97)}',
    '.burst{position:fixed;pointer-events:none;z-index:9998;width:2px;height:2px}',
    '.burst i{position:absolute;left:0;top:0;width:7px;height:7px;border-radius:50%;background:var(--gold);animation:fly .9s ease-out forwards}',
    '@keyframes fly{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}}',
    '.floatgift{position:fixed;pointer-events:none;z-index:9999;font-size:0;color:var(--gold);animation:fg 1.5s ease-out forwards}',
    '@keyframes fg{0%{transform:translateY(0) scale(.6);opacity:0}18%{transform:translateY(-10px) scale(1.15);opacity:1}100%{transform:translateY(-160px) scale(.9);opacity:0}}',
    '.empty{display:grid;place-items:center;gap:10px;padding:34px 18px;text-align:center;color:var(--mut)}',
    '.empty svg{opacity:.55}',
    '.empty b{color:#fff;font-size:15px}',
    '.empty small{font-size:12.5px;line-height:1.7;max-width:250px}',
    '.composer2{display:flex;gap:8px;align-items:flex-end;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:rgba(10,6,14,.72);backdrop-filter:blur(14px);border-top:1px solid rgba(255,255,255,.07)}',
    '.composer2 textarea{flex:1;min-height:42px;max-height:110px;resize:none;padding:11px 14px;border-radius:16px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#fff;font-family:inherit;font-size:13.5px}',
    '.icobtn{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);color:#fff;cursor:pointer;flex:0 0 auto}',
    '.icobtn.gold{background:linear-gradient(135deg,#f7d99a,#d9a441);color:#231803;border:0}',
    '.feedcard{margin:0 0 14px;border-radius:20px;overflow:hidden;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.08)}',
    '.feedcard .fh{display:flex;gap:10px;align-items:center;padding:12px 14px}',
    '.feedcard .av2{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:14px;background:linear-gradient(135deg,#f3c96b,#d9a441);color:#2a1b05;background-size:cover;background-position:center}',
    '.feedcard .who2{flex:1;min-width:0}.feedcard .who2 b{display:block;font-size:13.5px}.feedcard .who2 small{color:var(--mut);font-size:11px}',
    '.feedcard p.ptxt{padding:0 14px 12px;margin:0;font-size:14px;line-height:1.75;white-space:pre-wrap;word-break:break-word}',
    '.feedcard img.pimg{width:100%;display:block;max-height:420px;object-fit:cover}',
    '.feedcard .facts{display:flex;gap:14px;padding:10px 14px;border-top:1px solid rgba(255,255,255,.07);color:var(--mut);font-size:12.5px}',
    '.feedcard .facts button{display:flex;gap:6px;align-items:center;background:0;border:0;color:inherit;font:inherit;cursor:pointer;padding:0}',
    '.feedcard .facts button.on{color:#ff7aa2}',
    '.cmts{padding:0 14px 12px;display:grid;gap:8px}',
    '.cmt{font-size:12.8px;line-height:1.6;color:#dcd2e2}.cmt b{color:var(--gold);font-weight:700}',
    '.cmtrow{display:flex;gap:8px;padding:0 14px 14px}.cmtrow input{flex:1;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;font-family:inherit;font-size:12.8px}',
    '.dmrow{display:flex;gap:12px;align-items:center;width:100%;text-align:right;padding:13px 14px;border-radius:16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);color:#fff;margin-bottom:9px;cursor:pointer}',
    '.dmrow .av2{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:linear-gradient(135deg,#8a5cff,#4a2a9e);background-size:cover;background-position:center;flex:0 0 auto}',
    '.dmrow b{display:block;font-size:13.5px}.dmrow small{color:var(--mut);font-size:11.5px}',
    '.swatches{display:flex;gap:10px;flex-wrap:wrap}',
    '.sw{width:40px;height:40px;border-radius:14px;border:2px solid transparent;cursor:pointer}',
    '.sw.on{border-color:#fff}',
    '.seg{display:flex;gap:8px}.seg button{flex:1;padding:11px;border-radius:13px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px;cursor:pointer}',
    '.seg button.on{background:linear-gradient(135deg,#f7d99a,#d9a441);color:#231803;border:0;font-weight:800}',
    '.photoav{width:74px;height:74px;border-radius:50%;background-size:cover;background-position:center;display:grid;place-items:center;font-size:24px;font-weight:800;color:#2a1b05;background-image:linear-gradient(135deg,#f3c96b,#d9a441)}'
  ].join('\n');
  document.head.appendChild(css);

  /* themes */
  var THEMES = {
    gold: { '--gold': '#f3c96b', '--gold2': '#d9a441', '--pink': '#ff5c8a', '--teal': '#38d6c4' },
    rose: { '--gold': '#ff9ab8', '--gold2': '#e05b86', '--pink': '#ff5c8a', '--teal': '#8a5cff' },
    mint: { '--gold': '#8ff0d8', '--gold2': '#38d6c4', '--pink': '#f7d99a', '--teal': '#38d6c4' },
    ice:  { '--gold': '#bcd7ff', '--gold2': '#6b9cff', '--pink': '#c86bff', '--teal': '#6bd8ff' }
  };
  function applyTheme() {
    var t = THEMES[S.theme || 'gold'] || THEMES.gold;
    Object.keys(t).forEach(function (k) { document.documentElement.style.setProperty(k, t[k]); });
  }

  /* ---------------- peers we met in rooms ---------------- */
  var peers = {};
  try { peers = JSON.parse(localStorage.getItem('bdc.peers.' + TOKEN) || '{}') || {}; } catch (e) { peers = {}; }
  function savePeers() { try { localStorage.setItem('bdc.peers.' + TOKEN, JSON.stringify(peers)); } catch (e) {} }
  BD.subscribe(NS + '/room/#', function (topic, txt) {
    var m; try { m = JSON.parse(txt); } catch (e) { return; }
    if (!m || !m.id || m.id === TOKEN || !m.name) return;
    peers[m.id] = { name: m.name, av: m.av || 0, ts: Date.now(), room: String(topic).split('/').pop() };
    savePeers();
  });

  /* ---------------- avatar helper ---------------- */
  function avHTML(size, extra) {
    var st = 'width:' + size + 'px;height:' + size + 'px;border-radius:50%;background-size:cover;background-position:center;' + (extra || '');
    if (S.photo) return '<span class="av2" style="' + st + ';background-image:url(' + S.photo + ')"></span>';
    var g = ['linear-gradient(135deg,#f3c96b,#d9a441)', 'linear-gradient(135deg,#ff5c8a,#a92c62)', 'linear-gradient(135deg,#8a5cff,#4a2a9e)', 'linear-gradient(135deg,#38d6c4,#1a7d74)'][S.av % 4];
    return '<span class="av2" style="' + st + ';background:' + g + '">' + esc((S.name || 'ب').slice(0, 1)) + '</span>';
  }

  /* ---------------- feed ---------------- */
  var feedPosts = {};
  BD.subscribe(NS + '/feed/#', function (topic, txt) {
    var parts = String(topic).split('/');           // ns / feed / <id> / <kind> / <key>
    if (parts[2] !== 'feed') return;
    var id = parts[3]; if (!id) return;
    var m; try { m = JSON.parse(txt); } catch (e) { return; }
    var post = feedPosts[id] || (feedPosts[id] = { id: id, likes: {}, cmts: [] });
    if (parts.length === 4) { post.name = m.name; post.text = m.text; post.img = m.img; post.ts = m.ts; post.uid = m.uid; }
    else if (parts[4] === 'like') { post.likes[parts[5]] = m.on ? 1 : 0; }
    else if (parts[4] === 'cmt') { if (!post.cmts.some(function (c) { return c.k === parts[5]; })) post.cmts.push({ k: parts[5], name: m.name, text: m.text, ts: m.ts }); }
    if (document.querySelector('#feedWrap')) renderFeed();
  });

  function FeedV2() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="wordmark">Boda Chat</div>' +
      '<div class="top"><div class="who"><b>اللحظات</b><small>بوستات من الناس اللي معاك</small></div>' +
      '<button class="balance" id="dmBtn">' + svg('chat', 18) + '</button></div>' +
      '<div class="pad" id="feedWrap"></div></div>' +
      '<div class="composer2"><button class="icobtn" id="pickImg">' + svg('camera', 20) + '</button>' +
      '<textarea id="postTxt" rows="1" placeholder="اكتب حاجة للناس…"></textarea>' +
      '<button class="icobtn gold" id="postBtn">' + svg('send', 20) + '</button></div>' +
      tabbar2('feed');
    el.querySelector('#postBtn').addEventListener('click', publishPost);
    el.querySelector('#dmBtn').addEventListener('click', function () { go2('dm'); });
    var pick = el.querySelector('#pickImg');
    pick.addEventListener('click', function () {
      var inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'image/*';
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        shrink(f, 900, 0.72, function (data) {
          el._img = data;
          pick.innerHTML = svg('check', 20);
          pick.classList.add('gold');
          toast2('الصورة جاهزة');
        });
      });
      inp.click();
    });
    function publishPost() {
      var ta = el.querySelector('#postTxt');
      var text = (ta.value || '').trim();
      if (!text && !el._img) { toast2('اكتب حاجة أو اختار صورة'); return; }
      var id = 'p' + Date.now().toString(36);
      BD.publish(NS + '/feed/' + id, { uid: TOKEN, name: S.name || 'ضيف', text: text.slice(0, 600), img: el._img || null, ts: Date.now() }, { retain: true });
      ta.value = ''; el._img = null;
      el.querySelector('#pickImg').innerHTML = svg('camera', 20);
      el.querySelector('#pickImg').classList.remove('gold');
      tone(880, .12, 'sine', .06);
      setTimeout(renderFeed, 400);
    }
    return { el: el, mount: function () { renderFeed(); } };
  }

  function renderFeed() {
    var wrap = document.querySelector('#feedWrap');
    if (!wrap) return;
    var list = Object.keys(feedPosts).map(function (k) { return feedPosts[k]; })
      .filter(function (p) { return p.text || p.img; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">' + svg('spark', 40) + '<b>مفيش لحظات لسه</b>' +
        '<small>أول بوست هنا بيظهر لكل اللي فاتح التطبيق. اكتب حاجة فوق وابدأ.</small></div>';
      return;
    }
    wrap.innerHTML = list.map(function (p) {
      var liked = !!p.likes[TOKEN];
      var n = Object.keys(p.likes).filter(function (k) { return p.likes[k]; }).length;
      return '<div class="feedcard"><div class="fh">' + avHTML(38) +
        '<div class="who2"><b>' + esc(p.name || 'ضيف') + '</b><small>' + when(p.ts) + '</small></div></div>' +
        (p.text ? '<p class="ptxt">' + esc(p.text) + '</p>' : '') +
        (p.img ? '<img class="pimg" src="' + p.img + '" alt="">' : '') +
        '<div class="facts"><button data-like="' + p.id + '" class="' + (liked ? 'on' : '') + '">' + svg('heart', 17) + '<b>' + n + '</b></button>' +
        '<span>' + svg('comment', 17) + ' ' + p.cmts.length + '</span></div>' +
        (p.cmts.length ? '<div class="cmts">' + p.cmts.map(function (c) { return '<div class="cmt"><b>' + esc(c.name) + '</b> ' + esc(c.text) + '</div>'; }).join('') + '</div>' : '') +
        '<div class="cmtrow"><input placeholder="اكتب كومنت…" data-cmt="' + p.id + '"></div></div>';
    }).join('');
    wrap.querySelectorAll('[data-like]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-like');
        var on = !b.classList.contains('on');
        BD.publish(NS + '/feed/' + id + '/like/' + TOKEN, { on: on, ts: Date.now() }, { retain: true });
        tone(on ? 720 : 420, .12, 'sine', .06);
      });
    });
    wrap.querySelectorAll('[data-cmt]').forEach(function (i) {
      i.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var v = (i.value || '').trim(); if (!v) return;
        var id = i.getAttribute('data-cmt');
        BD.publish(NS + '/feed/' + id + '/cmt/' + TOKEN + Date.now().toString(36), { name: S.name || 'ضيف', text: v.slice(0, 200), ts: Date.now() }, { retain: true });
        i.value = ''; tone(640, .1, 'sine', .05);
      });
    });
  }
  function when(ts) {
    if (!ts) return 'دلوقتي';
    var d = Math.floor((Date.now() - ts) / 60000);
    if (d < 1) return 'دلوقتي';
    if (d < 60) return 'من ' + d + ' دقيقة';
    if (d < 1440) return 'من ' + Math.floor(d / 60) + ' ساعة';
    return 'من ' + Math.floor(d / 1440) + ' يوم';
  }

  /* ---------------- 1:1 chat ---------------- */
  function dmKey(a, b) { return [a, b].sort().join('__'); }
  var dmStore = {};
  try { dmStore = JSON.parse(localStorage.getItem('bdc.dm.' + TOKEN) || '{}') || {}; } catch (e) { dmStore = {}; }
  function dmSave() { try { localStorage.setItem('bdc.dm.' + TOKEN, JSON.stringify(dmStore)); } catch (e) {} }
  var openDm = null;
  BD.subscribe(NS + '/dm/#', function (topic, txt) {
    var parts = String(topic).split('/');        // ns / dm / <key> / <msgid>
    if (parts[2] !== 'dm') return;
    var key = parts[3]; if (!key) return;
    var m; try { m = JSON.parse(txt); } catch (e) { return; }
    var box = dmStore[key] || (dmStore[key] = { peer: m.peer || '', name: m.name || '', msgs: [] });
    if (!box.msgs.some(function (x) { return x.id === parts[4]; })) {
      box.msgs.push({ id: parts[4], from: m.from, name: m.name, text: m.text, ts: m.ts });
      box.msgs.sort(function (a, b) { return a.ts - b.ts });
      dmSave();
    }
    if (document.querySelector('#dchat')) renderThread();
    if (m.from !== TOKEN) tone(520, .1, 'sine', .05);
  });

  function DmList() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="wordmark">Boda Chat</div>' +
      '<div class="top"><button class="cbtn" id="bk" style="width:40px;height:40px">' + svg('back', 18) + '</button>' +
      '<div class="who"><b>الرسايل</b><small>كلام فردي بينك وبين حد</small></div><span style="width:40px"></span></div>' +
      '<div class="pad"><div class="field"><label>ابدأ كلام مع حد بمفتاحه</label>' +
      '<input id="peerKey" dir="ltr" placeholder="BDC-XXXX-XXXX-XXXXXX" style="text-align:left;font-family:ui-monospace,monospace"></div>' +
      '<button class="btn" id="startDm">افتح المحادثة</button>' +
      '<div class="sec-head" style="margin-top:20px"><h4>الناس اللي قابلتهم</h4></div><div id="peerList"></div></div></div>' +
      tabbar2('feed');
    el.querySelector('#bk').addEventListener('click', function () { go2('feed'); });
    el.querySelector('#startDm').addEventListener('click', function () {
      var k = (el.querySelector('#peerKey').value || '').trim().toUpperCase();
      if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(k)) { toast2('المفتاح مش صح'); return; }
      if (k === TOKEN) { toast2('ده مفتاحك إنت'); return; }
      openDmThread(k, (peers[k] && peers[k].name) || 'مستخدم');
    });
    var pl = el.querySelector('#peerList');
    var ids = Object.keys(peers).sort(function (a, b) { return peers[b].ts - peers[a].ts; }).slice(0, 12);
    pl.innerHTML = ids.length ? ids.map(function (id) {
      return '<button class="dmrow" data-peer="' + id + '"><span class="av2">' + esc((peers[id].name || 'م').slice(0, 1)) + '</span>' +
        '<span style="flex:1;min-width:0"><b>' + esc(peers[id].name) + '</b><small>غرفة ' + esc(peers[id].room || '') + '</small></span>' + svg('chat', 18) + '</button>';
    }).join('') : '<div class="empty">' + svg('user', 34) + '<b>لسه مفيش حد</b><small>ادخل غرفة صوتية، وأي حد يبعت رسالة هيتضاف هنا وتقدر تفتح معاه محادثة.</small></div>';
    pl.querySelectorAll('[data-peer]').forEach(function (b) {
      b.addEventListener('click', function () { openDmThread(b.getAttribute('data-peer'), peers[b.getAttribute('data-peer')].name); });
    });
    return { el: el };
  }

  function openDmThread(peerId, name) {
    var key = dmKey(TOKEN, peerId);
    var box = dmStore[key] || (dmStore[key] = { peer: peerId, name: name, msgs: [] });
    if (name) box.name = name;
    openDm = key; dmSave();
    go2('dmthread', { key: key });
  }

  function DmThread(opts) {
    var key = opts.key || openDm;
    var box = dmStore[key] || { peer: '', name: '', msgs: [] };
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="soul-top layer"><button class="cbtn" id="bk" style="width:40px;height:40px">' + svg('back', 18) + '</button>' +
      '<div style="text-align:center;flex:1"><b style="font-size:15px">' + esc(box.name || 'محادثة') + '</b>' +
      '<div style="color:var(--mut);font-size:11px" dir="ltr">' + esc(box.peer) + '</div></div><span style="width:40px"></span></div>' +
      '<div class="chat layer" id="dchat" style="max-height:none;flex:1"></div>' +
      '<div class="composer2"><textarea id="dtxt" rows="1" placeholder="اكتب رسالة…"></textarea>' +
      '<button class="icobtn gold" id="dsend">' + svg('send', 20) + '</button></div>';
    el.querySelector('#bk').addEventListener('click', function () { go2('dm'); });
    function send() {
      var ta = el.querySelector('#dtxt'), v = (ta.value || '').trim();
      if (!v) return;
      var mid = 'm' + Date.now().toString(36);
      BD.publish(NS + '/dm/' + key + '/' + mid, { from: TOKEN, peer: box.peer, name: S.name || 'ضيف', text: v.slice(0, 400), ts: Date.now() }, { retain: true });
      ta.value = ''; tone(760, .1, 'sine', .05);
      setTimeout(renderThread, 300);
    }
    el.querySelector('#dsend').addEventListener('click', send);
    el.querySelector('#dtxt').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    return { el: el, mount: renderThread };
  }
  function renderThread() {
    var box = dmStore[openDm]; var chat = document.querySelector('#dchat');
    if (!box || !chat) return;
    if (!box.msgs.length) {
      chat.innerHTML = '<div class="empty">' + svg('chat', 36) + '<b>ابدأ الكلام</b><small>أول رسالة بتوصل له على طول لو التطبيق فاتح عنده.</small></div>';
      return;
    }
    chat.innerHTML = box.msgs.map(function (m) {
      return '<div class="msg ' + (m.from === TOKEN ? 'me' : 'them') + '">' +
        (m.from === TOKEN ? '' : '<span class="who">' + esc(m.name || box.name) + '</span>') + esc(m.text) + '</div>';
    }).join('');
    chat.scrollTop = chat.scrollHeight;
  }

  /* ---------------- settings ---------------- */
  function SettingsV2() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="wordmark">Boda Chat</div>' +
      '<div class="top"><button class="cbtn" id="bk" style="width:40px;height:40px">' + svg('back', 18) + '</button>' +
      '<div class="who"><b>الإعدادات</b><small>اسمك، شكلك، ولون التطبيق</small></div><span style="width:40px"></span></div>' +
      '<div class="pad">' +
      '<div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">' +
      '<div class="photoav" id="avBox">' + (S.photo ? '' : esc((S.name || 'ب').slice(0, 1))) + '</div>' +
      '<div style="flex:1"><button class="btn" id="pickAv" style="width:100%">صورة من جهازك</button>' +
      '<button class="btn ghost" id="clrAv" style="width:100%;margin-top:8px;padding:9px">شيل الصورة</button></div></div>' +
      '<div class="field"><label>الاسم</label><input id="nm2" maxlength="16" value="' + esc(S.name || '') + '"></div>' +
      '<button class="btn ghost" id="saveNm">حفظ الاسم</button>' +
      '<div class="sec-head" style="margin-top:20px"><h4>لون التطبيق</h4></div>' +
      '<div class="swatches">' + Object.keys(THEMES).map(function (k) {
        return '<button class="sw ' + ((S.theme || 'gold') === k ? 'on' : '') + '" data-theme="' + k + '" style="background:' + THEMES[k]['--gold'] + '"></button>';
      }).join('') + '</div>' +
      '<div class="sec-head" style="margin-top:20px"><h4>اللغة</h4></div>' +
      '<div class="seg"><button data-lang="ar" class="' + ((S.lang || 'ar') === 'ar' ? 'on' : '') + '">عربي</button>' +
      '<button data-lang="en" class="' + ((S.lang || 'ar') === 'en' ? 'on' : '') + '">English</button></div>' +
      '<div class="sec-head" style="margin-top:20px"><h4>التطبيق على جهازك</h4></div>' +
      '<button class="btn" id="installBtn">ثبّت التطبيق</button>' +
      '<p class="demo-note">بيتثبت زي أي تطبيق من المتصفح، وبيشتغل بدون نت بعد أول فتحة.</p>' +
      '<div class="sec-head" style="margin-top:20px"><h4>مفتاح جهازك</h4></div>' +
      '<div class="tokbox"><code dir="ltr">' + esc(TOKEN) + '</code><button class="btn" id="cpTok" style="padding:10px 14px;font-size:13px">نسخ</button></div>' +
      '<p class="demo-note">المفتاح ده هو حسابك. على جهاز تاني الصقه في شاشة الإعدادات القديمة أو استخدم نفس المتصفح.</p>' +
      '</div></div>' + tabbar2('profile');
    var avBox = el.querySelector('#avBox');
    if (S.photo) avBox.style.backgroundImage = 'url(' + S.photo + ')';
    el.querySelector('#bk').addEventListener('click', function () { go2('profile'); });
    el.querySelector('#pickAv').addEventListener('click', function () {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.addEventListener('change', function () {
        var f = inp.files && inp.files[0]; if (!f) return;
        shrink(f, 220, 0.7, function (data) {
          S.photo = data; save();
          avBox.style.backgroundImage = 'url(' + data + ')'; avBox.textContent = '';
          toast2('اتحفظت صورتك');
        });
      });
      inp.click();
    });
    el.querySelector('#clrAv').addEventListener('click', function () {
      S.photo = null; save(); avBox.style.backgroundImage = ''; avBox.textContent = (S.name || 'ب').slice(0, 1); toast2('اتشالت');
    });
    el.querySelector('#saveNm').addEventListener('click', function () {
      var v = (el.querySelector('#nm2').value || '').trim();
      if (v.length < 2) { toast2('اكتب اسم من حرفين'); return; }
      S.name = v; save(); toast2('اتحفظ');
    });
    el.querySelectorAll('[data-theme]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.theme = b.getAttribute('data-theme'); save(); applyTheme();
        el.querySelectorAll('.sw').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); tone(700, .1, 'sine', .05);
      });
    });
    el.querySelectorAll('[data-lang]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.lang = b.getAttribute('data-lang'); save();
        el.querySelectorAll('[data-lang]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
        document.documentElement.lang = S.lang;
        toast2(S.lang === 'en' ? 'Saved' : 'اتحفظ');
      });
    });
    var ib = el.querySelector('#installBtn');
    if (ib) ib.addEventListener('click', function () {
      if (window.__bip) {
        window.__bip.prompt();
        if (window.__bip.userChoice) window.__bip.userChoice.then(function () { window.__bip = null; });
        toast2('اتفضل ثبّته من الرسالة');
      } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) {
        toast2('آيفون: زرار المشاركة ثم "إضافة إلى الشاشة الرئيسية"');
      } else {
        toast2('من قائمة المتصفح اختار "تثبيت التطبيق"');
      }
    });
    el.querySelector('#cpTok').addEventListener('click', function () {
      try { navigator.clipboard.writeText(TOKEN); toast2('اتنسخ'); } catch (e) { toast2('النسخ مش مسموح'); }
    });
    return { el: el };
  }

  /* ---------------- room settings ---------------- */
  function roomMetaKey(code) { return 'bdc.roommeta.' + code; }
  function RoomSettings(opts) {
    var code = (opts.code || 'GOLD').toUpperCase();
    var meta = {};
    try { meta = JSON.parse(localStorage.getItem(roomMetaKey(code)) || '{}') || {}; } catch (e) { meta = {}; }
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="wordmark">Boda Chat</div>' +
      '<div class="top"><button class="cbtn" id="bk" style="width:40px;height:40px">' + svg('back', 18) + '</button>' +
      '<div class="who"><b>إعدادات الغرفة</b><small>' + esc(code) + '</small></div><span style="width:40px"></span></div>' +
      '<div class="pad">' +
      '<div class="field"><label>اسم الغرفة</label><input id="rname" maxlength="24" value="' + esc(meta.name || '') + '" placeholder="مثلاً: لمة الليل"></div>' +
      '<div class="field"><label>الموضوع</label><input id="rtopic" maxlength="40" value="' + esc(meta.topic || '') + '" placeholder="بنهزر ونتكلم في كل حاجة"></div>' +
      '<div class="sec-head"><h4>خلفية الغرفة</h4></div>' +
      '<div class="swatches">' + ['#2a1030', '#0f2233', '#241033', '#123024', '#33220f'].map(function (c) {
        return '<button class="sw" data-bg="' + c + '" style="background:' + c + '"></button>';
      }).join('') + '</div>' +
      '<div class="sec-head" style="margin-top:18px"><h4>مين يقدر يبعت</h4></div>' +
      '<div class="seg"><button data-post="all" class="' + ((meta.post || 'all') === 'all' ? 'on' : '') + '">الكل</button>' +
      '<button data-post="host" class="' + ((meta.post || 'all') === 'host' ? 'on' : '') + '">المضيف بس</button></div>' +
      '<button class="btn" id="saveRoom" style="margin-top:18px">حفظ إعدادات الغرفة</button>' +
      '<p class="demo-note">الإعدادات دي بتتشارك مع اللي داخلين نفس الكود، وبتتخزن على الوسيط المجاني.</p>' +
      '</div></div>';
    var bg = meta.bg || '';
    el.querySelector('#bk').addEventListener('click', function () { go2('room', { code: code }); });
    el.querySelectorAll('[data-bg]').forEach(function (b) {
      b.addEventListener('click', function () {
        bg = b.getAttribute('data-bg');
        el.querySelectorAll('[data-bg]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on');
      });
    });
    el.querySelectorAll('[data-post]').forEach(function (b) {
      b.addEventListener('click', function () {
        el.querySelectorAll('[data-post]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); b.dataset.sel = '1';
      });
    });
    el.querySelector('#saveRoom').addEventListener('click', function () {
      var sel = el.querySelector('[data-post].on');
      var m = {
        name: (el.querySelector('#rname').value || '').trim().slice(0, 24),
        topic: (el.querySelector('#rtopic').value || '').trim().slice(0, 40),
        bg: bg, post: sel ? sel.getAttribute('data-post') : 'all', by: S.name || 'ضيف'
      };
      try { localStorage.setItem(roomMetaKey(code), JSON.stringify(m)); } catch (e) {}
      BD.publish(NS + '/roommeta/' + code, m, { retain: true });
      toast2('اتحفظت إعدادات الغرفة'); tone(720, .12, 'sine', .06);
      go2('room', { code: code });
    });
    return { el: el };
  }

  /* ---------------- helpers: image shrink, toast, tabs ---------------- */
  function shrink(file, max, q, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, max / Math.max(img.width, img.height));
        var w = Math.round(img.width * scale), h = Math.round(img.height * scale);
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(cv.toDataURL('image/jpeg', q));
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  }
  function toast2(t) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = t; el.classList.add('show');
    clearTimeout(window.__tt); window.__tt = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function tabbar2(active) {
    var tabs = [
      { k: 'home', i: 'home', t: 'الرئيسية' }, { k: 'rooms', i: 'mic', t: 'الغرف' },
      { k: 'soul', i: 'spark', t: 'لعبة الروح', mid: true }, { k: 'feed', i: 'chat', t: 'اللحظات' },
      { k: 'profile', i: 'user', t: 'حسابي' }
    ];
    return '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="tab' + (t.mid ? ' mid' : '') + (active === t.k ? ' on' : '') + '" data-go2="' + t.k + '">' +
        '<span class="ic">' + svg(t.i, 22) + '</span><span>' + t.t + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------------- navigation ---------------- */
  var MY = { feed: FeedV2, dm: DmList, dmthread: DmThread, settings: SettingsV2, roomsettings: RoomSettings };
  var origGo = window.__bdc.go;
  function go2(name, opts) {
    if (MY[name]) {
      var old = document.querySelector('#app > .screen:last-child');
      var api = MY[name](opts || {});
      app.appendChild(api.el);
      if (old) setTimeout(function () { if (old.parentNode) old.remove(); }, 320);
      if (api.mount) setTimeout(api.mount, 30);
      wireMy(api.el);
      return;
    }
    origGo(name, opts);
  }
  window.__bdc.go = function (name, opts) { return go2(name, opts); };

  function wireMy(root) {
    root.querySelectorAll('[data-go2]').forEach(function (b) {
      b.addEventListener('click', function () { tone(600, .07, 'sine', .04); go2(b.getAttribute('data-go2')); });
    });
  }

  /* route the app's own tabbar/nav through us */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = t && t.closest ? t.closest('[data-go],[data-nav]') : null;
    if (!b) return;
    var k = b.getAttribute('data-go') || b.getAttribute('data-nav');
    if (!k) return;
    if (!MY[k] && k !== 'room') return;
    e.preventDefault(); e.stopPropagation();
    tone(600, .07, 'sine', .04);
    go2(k);
  }, true);

  /* gift burst effect: wrap the room gift buttons after each mount */
  function decorate() {
    iconize(document.body);
    if (S.photo) {
      document.querySelectorAll('.top #meBtn,.prof-head > span,.av2').forEach(function (n) {
        if (n.querySelector('span')) return;
        n.style.backgroundImage = 'url(' + S.photo + ')';
        n.style.backgroundSize = 'cover';
        n.style.backgroundPosition = 'center';
        if (n.textContent.trim().length <= 2) n.textContent = '';
      });
    }
    document.querySelectorAll('.giftbar .gift').forEach(function (b) {
      if (b.__b) return; b.__b = 1;
      b.addEventListener('click', function (ev) {
        burst(ev.clientX || innerWidth / 2, ev.clientY || innerHeight - 120);
        floatGift(ev.clientX || innerWidth / 2, ev.clientY || innerHeight - 120);
      }, true);
    });
    document.querySelectorAll('.screen.room').forEach(function (r) {
      if (r.__gear) return; r.__gear = 1;
      var top = r.querySelector('.soul-top');
      if (!top) return;
      var g = document.createElement('button');
      g.className = 'cbtn'; g.style.cssText = 'width:40px;height:40px';
      g.innerHTML = svg('gear', 18);
      g.addEventListener('click', function () {
        var code = (r.querySelector('#st') && r.textContent.match(/غرفة\s+([A-Z0-9_-]{3,})/)) ? r.textContent.match(/غرفة\s+([A-Z0-9_-]{3,})/)[1] : 'GOLD';
        go2('roomsettings', { code: code });
      });
      top.appendChild(g);
    });
  }
  function burst(x, y) {
    var w = document.createElement('div');
    w.className = 'burst'; w.style.left = x + 'px'; w.style.top = y + 'px';
    for (var i = 0; i < 14; i++) {
      var s = document.createElement('i');
      var a = (Math.PI * 2 * i) / 14, r = 50 + Math.random() * 70;
      s.style.setProperty('--dx', Math.cos(a) * r + 'px');
      s.style.setProperty('--dy', Math.sin(a) * r + 'px');
      s.style.background = i % 3 === 0 ? '#ff5c8a' : (i % 3 === 1 ? '#f3c96b' : '#38d6c4');
      s.style.animationDelay = (i * 12) + 'ms';
      w.appendChild(s);
    }
    document.body.appendChild(w);
    setTimeout(function () { w.remove(); }, 1200);
    tone(920, .16, 'triangle', .05);
  }
  function floatGift(x, y) {
    var g = document.createElement('div');
    g.className = 'floatgift';
    g.style.left = (x - 20) + 'px'; g.style.top = (y - 40) + 'px';
    g.innerHTML = svg('gift', 44);
    document.body.appendChild(g);
    setTimeout(function () { g.remove(); }, 1600);
  }

  /* theme + observer */
  applyTheme();
  var mo = new MutationObserver(function () { clearTimeout(window.__mt); window.__mt = setTimeout(decorate, 90); });
  mo.observe(document.body, { childList: true, subtree: true });
  setTimeout(decorate, 400);

  /* first-run sound on any tap */
  document.addEventListener('pointerdown', function () { tone(520, .05, 'sine', .025); }, { passive: true });

  window.__bdc.go2 = go2;
  window.__bdc.themes = THEMES;
})();
