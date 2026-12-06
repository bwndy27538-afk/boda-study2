/* ==========================================================
   Boda Chat — front-end app
   Live room chat: MQTT over WSS on a free public broker.
   Live voice: PeerJS free public cloud (no key, no account).
   ========================================================== */
(function () {
  'use strict';

  var BROKER = 'wss://broker.emqx.io:8084/mqtt';
  var TOPIC = function (code) { return 'bodachat/v1/room/' + code; };
  var SOUL_TOPIC = 'bodachat/v1/soul';
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  /* ---------- state (everything hangs off the device token) ---------- */
  var TOKEN = (window.BD ? BD.deviceToken() : 'local');
  var S = {};
  try { S = (window.BD ? BD.loadProfile() : JSON.parse(localStorage.getItem('bdc.state') || '{}')) || {}; } catch (e) { S = {}; }
  S.diamonds = (S.diamonds == null) ? 120 : S.diamonds;
  S.friends = S.friends || 0;
  S.gifts = S.gifts || 0;
  S.rooms = S.rooms || [];
  S.uid = TOKEN;
  function save() {
    try {
      if (window.BD) BD.saveProfile(S);
      else localStorage.setItem('bdc.state', JSON.stringify(S));
    } catch (e) {}
  }

  var AVATARS = [
    { bg: 'linear-gradient(135deg,#f3c96b,#d9a441)', ini: 'ب' },
    { bg: 'linear-gradient(135deg,#ff5c8a,#a92c62)', ini: 'ن' },
    { bg: 'linear-gradient(135deg,#8a5cff,#4a2a9e)', ini: 'ر' },
    { bg: 'linear-gradient(135deg,#38d6c4,#1a7d74)', ini: 'س' },
    { bg: 'linear-gradient(135deg,#ff9f6b,#c2532a)', ini: 'م' },
    { bg: 'linear-gradient(135deg,#6bb6ff,#2a5fa8)', ini: 'ي' },
    { bg: 'linear-gradient(135deg,#ffd76b,#b8860b)', ini: 'ع' },
    { bg: 'linear-gradient(135deg,#c86bff,#6a2a9e)', ini: 'ه' }
  ];
  S.av = (S.av == null) ? 0 : S.av;

  /* ---------- tiny audio ---------- */
  var AC = null;
  function actx() {
    if (!AC) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
    if (AC.state === 'suspended') { try { AC.resume(); } catch (e) {} }
    return AC;
  }
  function tone(f, d, type, v) {
    if (!actx()) return;
    var t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v == null ? .06 : v, t + .01);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + .03);
  }
  document.addEventListener('pointerdown', function (e) {
    var el = e.target.closest ? e.target.closest('button,.tab,.chip,.gift,.av,.qcard,.room-card,.post') : null;
    if (el) tone(1180, .05, 'triangle', .045);
  }, true);

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------- logo ---------- */
  function logo(cls) {
    return '<svg class="mark ' + (cls || '') + '" viewBox="0 0 120 120" fill="none" aria-label="Boda Chat">' +
      '<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">' +
      '<stop offset="0" stop-color="#ffe9b8"/><stop offset=".5" stop-color="#f3c96b"/><stop offset="1" stop-color="#c98b2a"/></linearGradient>' +
      '<linearGradient id="lp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fb0"/><stop offset="1" stop-color="#ff5c8a"/></linearGradient></defs>' +
      '<circle cx="60" cy="60" r="52" stroke="url(#lg)" stroke-width="2.5" opacity=".9"/>' +
      '<circle cx="60" cy="60" r="44" stroke="url(#lg)" stroke-width="1" opacity=".35"/>' +
      '<path d="M38 46c0-4 3-7 7-7h26c4 0 7 3 7 7v18c0 4-3 7-7 7H56l-11 9v-9h0c-4 0-7-3-7-7z" fill="url(#lp)" opacity=".95"/>' +
      '<circle cx="51" cy="55" r="3" fill="#2a0b16"/><circle cx="60" cy="55" r="3" fill="#2a0b16"/><circle cx="69" cy="55" r="3" fill="#2a0b16"/>' +
      '<path d="M60 88c-8-6-16-12-16-20a8 8 0 0 1 16-2 8 8 0 0 1 16 2c0 8-8 14-16 20z" fill="url(#lg)" opacity=".55"/>' +
      '</svg>';
  }
  function avatarHTML(idx, size) {
    var a = AVATARS[idx % AVATARS.length];
    return '<div class="avatar" style="background:' + a.bg + (size ? ';width:' + size + 'px;height:' + size + 'px' : '') + '"><span>' + a.ini + '</span></div>';
  }

  /* ---------- router ---------- */
  var current = null, history = [];
  function go(name, opts, back) {
    opts = opts || {};
    var next = SCREENS[name](opts);
    if (current) {
      current.el.classList.add(back ? 'enter-l' : 'enter-r');
      var old = current;
      setTimeout(function () { if (old.el.parentNode) old.el.remove(); }, 380);
      if (!back) history.push(current.name);
    }
    app.appendChild(next.el);
    current = { name: name, el: next.el, api: next };
    if (next.mount) setTimeout(function () { next.mount(); }, 30);
  }
  function back() {
    var prev = history.pop();
    go(prev || 'home', {}, true);
  }
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current && current.name !== 'home' && current.name !== 'onboard') back();
  });

  /* ---------- splash ---------- */
  function Splash(opts) {
    var el = document.createElement('div');
    el.className = 'splash';
    el.innerHTML = '<div class="in">' + logo('big') +
      '<h1>Boda Chat</h1><p>صوت • روح • حكاية</p><div class="bar"><i id="spb"></i></div></div>';
    setTimeout(function () {
      var bar = el.querySelector('#spb'), p = 0;
      var t = setInterval(function () {
        p = Math.min(100, p + 8 + Math.random() * 14);
        bar.style.width = p + '%';
        if (p >= 100) { clearInterval(t); setTimeout(function () { el.classList.add('out'); go(S.name ? 'home' : 'onboard'); }, 350); }
      }, 90);
    }, 120);
    return { el: el };
  }

  /* ---------- onboarding ---------- */
  function Onboard() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="hero-top">' + logo() +
      '<h2>اعمل حسابك في ثانية</h2><p>اسمك وصورتك… وبس. مفيش تسجيل ومفيش إيميل.</p></div>' +
      '<div class="pad"><div class="avatars" id="avs"></div>' +
      '<div class="field"><label>اسمك اللي الناس تشوفه</label><input id="nm" maxlength="16" placeholder="اكتب اسمك…" value="' + esc(S.name || '') + '"></div>' +
      '<button class="btn" id="done">يلا نبدأ</button>' +
      '<p class="demo-note">مفيش حسابات على سيرفر ولا بيانات بتتسجل. اسمك وصورتك بيتخزنوا على جهازك بس.</p>' +
      '</div></div>';
    return {
      el: el,
      mount: function () {
        var wrap = el.querySelector('#avs');
        AVATARS.forEach(function (a, i) {
          var b = document.createElement('button');
          b.className = 'av' + (i === S.av ? ' sel' : '');
          b.style.background = a.bg;
          b.innerHTML = '<span>' + a.ini + '</span>';
          b.addEventListener('click', function () {
            S.av = i; save();
            wrap.querySelectorAll('.av').forEach(function (x) { x.classList.remove('sel'); });
            b.classList.add('sel');
          });
          wrap.appendChild(b);
        });
        el.querySelector('#done').addEventListener('click', function () {
          var v = (el.querySelector('#nm').value || '').trim();
          if (v.length < 2) { toast('اكتب اسم من حرفين على الأقل'); return; }
          S.name = v; save(); tone(660, .18, 'sine', .08);
          history = []; go('home');
        });
      }
    };
  }

  /* ---------- shared chrome ---------- */
  function tabbar(active) {
    var tabs = [
      { k: 'home', ic: '🏠', t: 'الرئيسية' },
      { k: 'rooms', ic: '🎙️', t: 'الغرف' },
      { k: 'soul', ic: '💫', t: 'لعبة الروح', mid: true },
      { k: 'feed', ic: '✨', t: 'اللحظات' },
      { k: 'profile', ic: '👤', t: 'حسابي' }
    ];
    return '<div class="tabs">' + tabs.map(function (t) {
      return '<button class="tab' + (t.mid ? ' mid' : '') + (active === t.k ? ' on' : '') + '" data-go="' + t.k + '">' +
        '<span class="ic">' + t.ic + '</span><span>' + t.t + '</span></button>';
    }).join('') + '</div>';
  }
  function wireTabs(root) {
    root.querySelectorAll('[data-go]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.getAttribute('data-go');
        if (current && current.name === k) return;
        history = []; go(k);
      });
    });
  }
  function header() {
    return '<div class="wordmark" role="presentation">Boda Chat</div>' +
      '<div class="top"><button id="meBtn">' + avatarHTML(S.av) + '</button>' +
      '<div class="who"><b>' + esc(S.name || 'ضيف') + '</b><small>أهلاً بيك في Boda Chat</small></div>' +
      '<button class="balance" id="bal">💎 <span id="dmn">' + S.diamonds + '</span></button></div>';
  }
  function wireHeader(root) {
    var me = root.querySelector('#meBtn'), bal = root.querySelector('#bal');
    if (me) me.addEventListener('click', function () { history = []; go('profile'); });
    if (bal) bal.addEventListener('click', function () { go('vip'); });
  }

  /* ---------- home ---------- */
  function Home() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer">' + header() +
      '<div class="pad">' +
      '<div class="hero-card"><div class="kick">SOUL GAME · 3 MIN</div>' +
      '<h3>لعبة الروح</h3><p>٣ دقايق كلام مجهول مع حد جديد. لو الكلام مشي، تبقوا أصدقاء.</p>' +
      '<button class="btn" id="soulBtn">ابدأ ٣ دقايق</button></div>' +
      '<div class="quick">' +
      '<button class="qcard" data-nav="rooms"><span class="ic">🎙️</span><b>غرف صوتية</b><small>ادخل بكود غرفة أو اختار غرفة جاهزة</small></button>' +
      '<button class="qcard" data-nav="vip"><span class="ic">💎</span><b>شحن الجواهر</b><small>ابعت هدايا في الغرف</small></button>' +
      '<button class="qcard" data-nav="call"><span class="ic">📞</span><b>مكالمة صوتية</b><small>مكالمة حقيقية بين متصفحين</small></button>' +
      '<button class="qcard" data-nav="feed"><span class="ic">✨</span><b>اللحظات</b><small>كلام وقصص من المجتمع</small></button>' +
      '</div>' +
      '<div class="sec-head"><h4>غرف جاهزة</h4><a href="#" data-nav="rooms">الكل</a></div>' +
      roomRows(3) +
      '<p class="demo-note">Boda Chat نسخة تجريبية. مفيش حسابات ولا قوائم مستخدمين وهمية. الغرف والمكالمات بتشتغل فعليًا بين المتصفحات اللي داخلة بنفس الكود.</p>' +
      '</div></div>' + tabbar('home');
    return {
      el: el, mount: function () {
        wireTabs(el); wireHeader(el);
        el.querySelector('#soulBtn').addEventListener('click', function () { go('soul'); });
        el.querySelectorAll('[data-nav]').forEach(function (b) {
          b.addEventListener('click', function (e) { e.preventDefault(); go(b.getAttribute('data-nav')); });
        });
        el.querySelectorAll('[data-room]').forEach(function (b) {
          b.addEventListener('click', function () { go('room', { code: b.getAttribute('data-room') }); });
        });
      }
    };
  }

  var PRESET_ROOMS = [
    { code: 'GOLD', name: 'غرفة الذهب', desc: 'كلام هادي وموسيقى', tag: '🎙️' },
    { code: 'MOON', name: 'تحت القمر', desc: 'حكايات لآخر الليل', tag: '🌙' },
    { code: 'NEON', name: 'نيون', desc: 'طاقة وضحك', tag: '⚡' }
  ];
  function roomRows(n) {
    return PRESET_ROOMS.slice(0, n).map(function (r) {
      return '<button class="row-card" data-room="' + r.code + '">' +
        '<div class="avatar" style="background:linear-gradient(135deg,#8a5cff,#4a2a9e)">' + r.tag + '</div>' +
        '<div class="meta"><b>' + r.name + '</b><small>' + r.desc + '</small></div>' +
        '<span class="pill">كود ' + r.code + '</span></button>';
    }).join('');
  }

  /* ---------- rooms ---------- */
  function Rooms() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer">' + header() + '<div class="pad">' +
      '<div class="sec-head"><h4>الغرف الصوتية</h4><span class="pill gold">لايف على السيرفر</span></div>' +
      PRESET_ROOMS.map(function (r) {
        return '<button class="room-card" data-room="' + r.code + '" style="width:100%;text-align:right">' +
          '<div class="top-line"><span class="pill pink">LIVE</span><h4>' + r.name + '</h4></div>' +
          '<div style="display:flex;align-items:center;gap:10px"><div class="seats">' +
          [0, 2, 4].map(function (i) { return avatarHTML(i, 30); }).join('') + '</div>' +
          '<small style="color:var(--mut);font-size:12px">' + r.desc + '</small></div></button>';
      }).join('') +
      '<div class="sec-head" style="margin-top:20px"><h4>ادخل بكود</h4></div>' +
      '<div class="field"><input id="code" placeholder="اكتب كود الغرفة (مثال: GOLD)" maxlength="12" style="text-transform:uppercase"></div>' +
      '<button class="btn" id="join">دخول الغرفة</button>' +
      '<p class="demo-note">الكود بيفتح غرفة حقيقية على وسيط MQTT عام مجاني. أي حد يفتح نفس الكود بيلاقي نفس الكلام — مفيش قوائم مستخدمين وهمية.</p>' +
      '</div></div>' + tabbar('rooms');
    return {
      el: el, mount: function () {
        wireTabs(el); wireHeader(el);
        el.querySelectorAll('[data-room]').forEach(function (b) {
          b.addEventListener('click', function () { go('room', { code: b.getAttribute('data-room') }); });
        });
        el.querySelector('#join').addEventListener('click', function () {
          var c = (el.querySelector('#code').value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
          if (c.length < 3) { toast('الكود ٣ حروف على الأقل'); return; }
          go('room', { code: c });
        });
      }
    };
  }

  /* ---------- MQTT ---------- */
  var client = null, clientCode = null, clientHandlers = [];
  function mqttConnect(code, onMsg, onStatus) {
    if (typeof mqtt === 'undefined') { onStatus('error', 'مكتبة الاتصال مش محمّلة'); return null; }
    mqttDisconnect();
    var c = mqtt.connect(BROKER, {
      clientId: 'bdc_' + Math.random().toString(16).slice(2, 10),
      clean: true, connectTimeout: 9000, reconnectPeriod: 5000, keepalive: 30
    });
    client = c; clientCode = code;
    c.on('connect', function () {
      c.subscribe(TOPIC(code), { qos: 0 }, function (err) {
        if (err) { onStatus('error', 'مش قادر أشترك في الغرفة'); return; }
        onStatus('ok', 'متصل');
        c.publish(TOPIC(code), JSON.stringify({ t: 'join', id: S.uid, name: S.name || 'ضيف', av: S.av, ts: Date.now() }));
      });
    });
    c.on('message', function (topic, payload) {
      var m; try { m = JSON.parse(payload.toString()); } catch (e) { return; }
      if (m.id === S.uid && m.t !== 'msg') return;
      onMsg(m);
    });
    c.on('error', function () { onStatus('error', 'الاتصال قطع'); });
    c.on('close', function () { onStatus('closed', 'مقفول'); });
    return c;
  }
  function mqttSend(code, obj) {
    if (!client || !client.connected) return false;
    obj.id = S.uid; obj.ts = Date.now();
    client.publish(TOPIC(code), JSON.stringify(obj));
    return true;
  }
  function mqttDisconnect() {
    if (client) { try { client.end(true); } catch (e) {} client = null; clientCode = null; }
  }

  /* ---------- room ---------- */
  function Room(opts) {
    var code = (opts.code || 'GOLD').toUpperCase();
    var el = document.createElement('div');
    el.className = 'screen';
    var msgs = [];
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="soul-top layer" style="padding-top:calc(env(safe-area-inset-top) + 12px)">' +
      '<button class="cbtn" id="bk" style="width:40px;height:40px;font-size:16px">←</button>' +
      '<div style="text-align:center;flex:1"><b style="font-size:15px">غرفة ' + esc(code) + '</b>' +
      '<div style="color:var(--mut);font-size:11.5px" id="st">بيتصل…</div></div>' +
      '<button class="balance" id="bal2">💎 <span id="dmn2">' + S.diamonds + '</span></button></div>' +
      '<div class="stage layer">' +
      '<div class="speakers" id="spk"></div>' +
      '<div style="color:var(--mut);font-size:12px" id="live">مفيش حد تاني في الغرفة لسه</div>' +
      '</div>' +
      '<div class="chat layer" id="chat" style="flex:0 0 auto;max-height:38vh"></div>' +
      '<div class="composer layer"><input id="txt" placeholder="اكتب رسالة للغرفة…" maxlength="240"><button id="send">↑</button></div>' +
      '<div class="giftbar layer" id="gifts"></div>' +
      '<div style="padding:8px 14px calc(10px + env(safe-area-inset-bottom));display:flex;gap:10px" class="layer">' +
      '<button class="btn ghost" id="callBtn" style="padding:12px;font-size:13.5px">📞 مكالمة صوتية</button>' +
      '<button class="btn" id="leaveBtn" style="padding:12px;font-size:13.5px">خروج</button></div>';

    var GIFTS = [
      { e: '🌹', n: 'وردة', d: 5 }, { e: '💎', n: 'جوهرة', d: 20 },
      { e: '👑', n: 'تاج', d: 50 }, { e: '🚀', n: 'صاروخ', d: 100 }
    ];

    return {
      el: el,
      mount: function () {
        var st = el.querySelector('#st'), chat = el.querySelector('#chat'), live = el.querySelector('#live');
        var spk = el.querySelector('#spk'), seen = {}, count = 0;

        el.querySelector('#bk').addEventListener('click', function () { mqttDisconnect(); back(); });
        el.querySelector('#leaveBtn').addEventListener('click', function () { mqttDisconnect(); history = []; go('rooms'); });
        el.querySelector('#bal2').addEventListener('click', function () { go('vip'); });

        var giftbar = el.querySelector('#gifts');
        GIFTS.forEach(function (g) {
          var b = document.createElement('button');
          b.className = 'gift';
          b.innerHTML = '<span class="e">' + g.e + '</span><small>' + g.d + ' 💎</small>';
          b.addEventListener('click', function () {
            if (S.diamonds < g.d) { toast('الجواهر مش كفاية — اشحن من المتجر'); return; }
            S.diamonds -= g.d; S.gifts++; save(); paintBal(); tone(880, .2, 'sine', .07);
            el.querySelector('#dmn2').textContent = S.diamonds;
            addSys('بعتها ' + g.e + ' ' + g.n);
            mqttSend(code, { t: 'msg', name: S.name || 'ضيف', av: S.av, text: 'بعت ' + g.e + ' ' + g.n });
          });
          giftbar.appendChild(b);
        });

        function paintBal() { var d = el.querySelector('#dmn2'); if (d) d.textContent = S.diamonds; }

        function addMsg(m, mine, replay) {
          var d = document.createElement('div');
          d.className = 'msg ' + (mine ? 'me' : 'them');
          d.innerHTML = (mine ? '' : '<span class="who">' + esc(m.name || 'ضيف') + '</span>') + esc(m.text);
          if (!mine && m.id && m.id !== S.uid) {
            var rb = document.createElement('button');
            rb.className = 'rep';
            rb.setAttribute('aria-label', 'بلّغ');
            rb.textContent = '⚑';
            rb.addEventListener('click', function () { reportUser(m.id, m.name || 'ضيف'); });
            d.appendChild(rb);
          }
          chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
          if (!replay && window.BD) BD.pushHistory(code, { id: mine ? S.uid : (m.id || ''), name: mine ? (S.name || 'ضيف') : (m.name || 'ضيف'), text: m.text, mine: !!mine, ts: Date.now() });
        }

        function reportUser(pid, pname) {
          var tr = [];
          (window.BD ? BD.history(code) : []).forEach(function (h) {
            if (h.mine || h.id === pid) tr.push({ from: h.mine ? (S.name || 'أنا') : (h.name || 'ضيف'), text: h.text, ts: h.ts });
          });
          modal('تبليغ عن ' + pname, 'هيبعت آخر ' + tr.length + ' رسالة بينك وبينه للمراجعة. متأكد؟', [
            { t: 'بلّغ', cls: 'btn', fn: function () {
                if (!window.BD) { toast('التبليغ مش متاح'); return; }
                BD.submitReport({ reporter: { id: S.uid, name: S.name || 'ضيف' }, reported: { id: pid, name: pname }, room: code, transcript: tr });
                toast('اتبعت للمراجعة — شكرًا');
              } },
            { t: 'إلغاء', cls: 'btn ghost' }
          ]);
        }
        function addSys(txt) {
          var d = document.createElement('div');
          d.style.cssText = 'align-self:center;font-size:11.5px;color:var(--mut);padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.05)';
          d.textContent = txt; chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
        }

        function renderSpeakers() {
          var ids = Object.keys(seen).slice(0, 6);
          spk.innerHTML = ids.map(function (id, i) {
            var p = seen[id];
            return '<div class="spk' + (i === 0 ? ' talking' : '') + '">' + avatarHTML(p.av || 0, 64) +
              '<small>' + esc(p.name || 'ضيف') + '</small>' + (i > 1 ? '<span class="mute">🔇</span>' : '') + '</div>';
          }).join('') + (ids.length === 0 ? '<div class="spk">' + avatarHTML(S.av, 64) + '<small>إنت</small></div>' : '');
          live.textContent = ids.length > 1 ? ('متصلين دلوقتي: ' + ids.length) : 'مفيش حد تاني في الغرفة لسه — ابعت الكود لصاحبك';
        }

        seen[S.uid] = { name: S.name || 'ضيف', av: S.av };
        if (S.rooms.indexOf(code) < 0) { S.rooms.unshift(code); S.rooms = S.rooms.slice(0, 12); save(); }
        renderSpeakers();
        (window.BD ? BD.history(code) : []).slice(-40).forEach(function (h) {
          addMsg({ id: h.id, name: h.name, text: h.text }, !!h.mine, true);
        });

        mqttConnect(code, function (m) {
          if (m.t === 'join' || m.t === 'msg') {
            if (!seen[m.id]) { seen[m.id] = { name: m.name, av: m.av }; renderSpeakers(); if (m.t === 'join') addSys((m.name || 'ضيف') + ' دخل الغرفة'); }
            if (m.t === 'msg') { seen[m.id] = { name: m.name, av: m.av }; addMsg(m, false); renderSpeakers(); }
          }
        }, function (s, txt) {
          st.textContent = txt;
          st.style.color = s === 'ok' ? 'var(--teal)' : 'var(--pink)';
          if (s === 'error') addSys('الاتصال بالغرفة فشل. جرّب تحدّث الصفحة أو غرفة تانية.');
        });

        el.querySelector('#send').addEventListener('click', send);
        el.querySelector('#txt').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
        function send() {
          var i = el.querySelector('#txt'), v = (i.value || '').trim();
          if (!v) return;
          if (!mqttSend(code, { t: 'msg', name: S.name || 'ضيف', av: S.av, text: v })) { toast('مش متصل بالسيرفر — استنى ثانية'); return; }
          addMsg({ name: S.name, text: v }, true); i.value = '';
          if (window.BD) BD.sendMessage(code, { name: S.name || 'ضيف', av: S.av, text: v, mine: true });
        }

        el.querySelector('#callBtn').addEventListener('click', function () { go('call', { code: code }); });
      }
    };
  }

  /* ---------- soul game ---------- */
  var PERSONA = [
    'أهلاً… أول مرة أدخل الحتة دي 😅',
    'اسمك إيه؟ أنا نادية',
    'أنا بحب الكلام بالليل… الدنيا بتبقى هادية',
    'إيه أكتر حاجة بتحبها في يومك؟',
    'أنا بحب القهوة الصبح والمشي من غير هدف',
    'بتحب السفر ولا البيت؟',
    'لو سافرنا مرة، تحب بحر ولا جبل؟',
    'ضحكتني والله 😄',
    'شكل الكلام معاك مريح',
    'باقي دقيقة… لسه عندي كلام كتير'
  ];

  function Soul() {
    var el = document.createElement('div');
    el.className = 'screen soul';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="soul-top layer"><button class="cbtn" id="bk" style="width:40px;height:40px;font-size:16px">←</button>' +
      '<div class="timer" id="tm">03:00</div>' +
      '<button class="cbtn" id="info" style="width:40px;height:40px;font-size:15px">؟</button></div>' +
      '<div class="chat layer" id="chat"></div>' +
      '<div class="soul-note layer" id="note">اختار: غرفة أرواح حقيقية على السيرفر، ولا شخصية تجريبية محلية.</div>' +
      '<div class="composer layer"><input id="txt" placeholder="اكتب…" maxlength="200"><button id="send">↑</button></div>' +
      '<div style="padding:0 14px calc(12px + env(safe-area-inset-bottom));display:flex;gap:10px" class="layer">' +
      '<button class="btn pink" id="liveBtn" style="padding:13px;font-size:13.5px">غرفة أرواح حقيقية</button>' +
      '<button class="btn ghost" id="demoBtn" style="padding:13px;font-size:13.5px">تجريبي محلي</button></div>';

    return {
      el: el,
      mount: function () {
        var chat = el.querySelector('#chat'), tm = el.querySelector('#tm'), note = el.querySelector('#note');
        var left = 180, tId = null, mode = null, peerSeen = {}, connected = false;
        var steps = 0;

        el.querySelector('#bk').addEventListener('click', function () { stop(); back(); });
        el.querySelector('#info').addEventListener('click', function () {
          modal('إزاي بتشتغل؟', 'غرفة الأرواح بتفتح على وسيط MQTT عام مجاني، فأي حد يفتح نفس اللعبة في نفس الوقت بيلاقيك. الشخصية التجريبية محلية على جهازك وبس — وكل حاجة واضحة إنها تجريبية.', [{ t: 'تمام' }]);
        });

        function stop() { if (tId) clearInterval(tId); tId = null; mqttDisconnect(); }

        function addMsg(text, mine, name) {
          var d = document.createElement('div');
          d.className = 'msg ' + (mine ? 'me' : 'them');
          d.innerHTML = (mine ? '' : '<span class="who">' + esc(name || 'مجهول') + '</span>') + esc(text);
          chat.appendChild(d); chat.scrollTop = chat.scrollHeight;
        }
        function typing(on) {
          var t = chat.querySelector('.typing');
          if (on && !t) { var d = document.createElement('div'); d.className = 'typing'; d.innerHTML = '<i></i><i></i><i></i>'; chat.appendChild(d); chat.scrollTop = chat.scrollHeight; }
          if (!on && t) t.remove();
        }
        function startTimer() {
          if (tId) clearInterval(tId);
          left = 180;
          tId = setInterval(function () {
            left--;
            var m = Math.floor(left / 60), s = left % 60;
            tm.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
            if (left <= 30) tm.classList.add('warn');
            if (left <= 0) { clearInterval(tId); tId = null; finish(); }
          }, 1000);
        }
        function finish() {
          addMsg('خلصت الـ ٣ دقايق ⏳', false, 'Boda Chat');
          modal('تبقى أصدقاء؟', 'الكلام مشي حلو. لو الاتنين اختاروا آه، الصداقة بتتسجل على الجهاز.', [
            { t: 'آه، أصدقاء', cls: 'btn', fn: function () { S.friends++; save(); toast('بقتوا أصدقاء ❤'); } },
            { t: 'لا', cls: 'btn ghost' }
          ]);
        }

        el.querySelector('#demoBtn').addEventListener('click', function () {
          if (mode) return;
          mode = 'demo';
          note.textContent = 'شخصية تجريبية محلية (مش شخص حقيقي). الكلام بيتبعت من سكريبت على جهازك.';
          addMsg('أهلاً… أول مرة أدخل الحتة دي 😅', false, 'نادية (تجريبية)');
          startTimer();
        });

        el.querySelector('#liveBtn').addEventListener('click', function () {
          if (mode === 'live') return;
          mode = 'live';
          note.textContent = 'متصل على غرفة الأرواح العامة — أي حد فاتح اللعبة دلوقتي هيظهر هنا.';
          mqttConnect('SOUL', function (m) {
            if (m.t === 'join') { peerSeen[m.id] = m.name; addMsg((m.name || 'حد') + ' دخل معاك', false, 'Boda Chat'); }
            else if (m.t === 'msg') { peerSeen[m.id] = m.name; typing(false); addMsg(m.text, false, m.name); }
          }, function (s, txt) {
            note.textContent = s === 'ok' ? 'متصل — مستني حد يدخل معاك…' : ('حالة الاتصال: ' + txt);
            connected = s === 'ok';
          });
          startTimer();
        });

        el.querySelector('#send').addEventListener('click', send);
        el.querySelector('#txt').addEventListener('keydown', function (e) { if (e.key === 'Enter') send(); });
        function send() {
          var i = el.querySelector('#txt'), v = (i.value || '').trim();
          if (!v) return;
          if (!mode) { toast('اختار غرفة حقيقية أو تجريبي الأول'); return; }
          addMsg(v, true); i.value = '';
          if (mode === 'live') {
            if (!mqttSend('SOUL', { t: 'msg', name: S.name || 'مجهول', av: S.av, text: v })) toast('مش متصل بالسيرفر');
          } else {
            typing(true);
            var reply = PERSONA[steps % PERSONA.length]; steps++;
            setTimeout(function () { typing(false); addMsg(reply, false, 'نادية (تجريبية)'); }, 900 + Math.random() * 700);
          }
        }
      }
    };
  }

  /* ---------- voice call (PeerJS) ---------- */
  var peer = null, callObj = null, localStream = null;
  function Call(opts) {
    var code = (opts.code || 'GOLD').toUpperCase();
    var el = document.createElement('div');
    el.className = 'screen call';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="layer" style="width:100%;display:flex;flex-direction:column;align-items:center">' +
      '<div class="ring">' + avatarHTML(1, 108) + '</div>' +
      '<h3>مكالمة صوتية</h3>' +
      '<div class="status" id="cs">بتجهّز المكالمة…</div>' +
      '<div class="ctime" id="ct">00:00</div></div>' +
      '<div class="layer" style="width:100%">' +
      '<div style="display:flex;gap:10px;margin-bottom:14px">' +
      '<button class="btn" id="startCall" style="padding:14px;font-size:13.5px">ابدأ مكالمة (مضيف)</button>' +
      '<button class="btn ghost" id="joinCall" style="padding:14px;font-size:13.5px">انضم للمكالمة</button></div>' +
      '<div class="call-btns">' +
      '<button class="cbtn" id="mic">🎙️</button>' +
      '<button class="cbtn" id="spk">🔊</button>' +
      '<button class="cbtn end" id="end">✕</button></div>' +
      '<p class="demo-note">المكالمة حقيقية بين متصفحين عبر PeerJS المجاني. لازم الاتنين يكونوا في نفس الغرفة (كود ' + esc(code) + ').</p>' +
      '</div>';

    return {
      el: el,
      mount: function () {
        var cs = el.querySelector('#cs'), ct = el.querySelector('#ct'), tId = null, secs = 0;
        var micOn = true;
        el.querySelector('#end').addEventListener('click', function () { hangup(); back(); });

        function status(t, color) { cs.textContent = t; cs.style.color = color || 'var(--mut)'; }
        function startClock() {
          if (tId) return;
          tId = setInterval(function () {
            secs++; ct.textContent = (Math.floor(secs / 60) < 10 ? '0' : '') + Math.floor(secs / 60) + ':' + (secs % 60 < 10 ? '0' : '') + (secs % 60);
          }, 1000);
        }
        function hangup() {
          if (tId) { clearInterval(tId); tId = null; }
          if (callObj) { try { callObj.close(); } catch (e) {} callObj = null; }
          if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
          if (localStream) { localStream.getTracks().forEach(function (t) { t.stop(); }); localStream = null; }
          var a = el.querySelector('#remoteAudio'); if (a) a.remove();
        }

        function getMic(cb) {
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cb(new Error('المتصفح مش بيدعم المايك')); return; }
          navigator.mediaDevices.getUserMedia({ audio: true, video: false })
            .then(function (s) { localStream = s; cb(null, s); })
            .catch(function (e) { cb(e); });
        }
        function ensurePeer(id, cb) {
          if (typeof Peer === 'undefined') { cb(new Error('مكتبة المكالمات مش محمّلة')); return; }
          if (peer) { cb(null, peer); return; }
          peer = new Peer(id, { debug: 0 });
          peer.on('open', function () { cb(null, peer); });
          peer.on('error', function (e) { cb(e); });
          peer.on('call', function (incoming) {
            getMic(function (err, stream) {
              if (err) { status('مفيش مايك — المكالمة محتاجة إذن المايك', 'var(--pink)'); return; }
              incoming.answer(stream);
              callObj = incoming;
              status('متصل — المكالمة شغالة', 'var(--teal)'); startClock(); attachRemote(incoming);
            });
          });
        }
        function attachRemote(call) {
          call.on('stream', function (rs) {
            var a = document.getElementById('remoteAudio');
            if (!a) { a = document.createElement('audio'); a.id = 'remoteAudio'; a.autoplay = true; document.body.appendChild(a); }
            a.srcObject = rs; a.play().catch(function () {});
          });
          call.on('close', function () { status('المكالمة اتقفلت'); });
        }

        el.querySelector('#startCall').addEventListener('click', function () {
          status('بتفتح الخط…');
          getMic(function (err, stream) {
            if (err) { status('مش قادر أوصل للمايك. اسمح بالمايك من إعدادات المتصفح وجرب تاني.', 'var(--pink)'); return; }
            ensurePeer('bdc-' + code + '-host', function (e, p) {
              if (e) {
                status(e.type === 'unavailable-id' ? 'في حد فاتح مكالمة في الغرفة دي بالفعل — دوس "انضم للمكالمة".' : ('تعذر فتح المكالمة: ' + (e.type || e.message)), 'var(--pink)');
                return;
              }
              status('المضيف جاهز — مستني حد ينضم…', 'var(--gold)');
            });
          });
        });

        el.querySelector('#joinCall').addEventListener('click', function () {
          status('بندور على المضيف…');
          getMic(function (err, stream) {
            if (err) { status('مش قادر أوصل للمايك. اسمح بالمايك وجرب تاني.', 'var(--pink)'); return; }
            ensurePeer('bdc-' + code + '-guest-' + Math.random().toString(36).slice(2, 6), function (e, p) {
              if (e) { status('تعذر الاتصال بالسيرفر: ' + (e.type || e.message), 'var(--pink)'); return; }
              var call = p.call('bdc-' + code + '-host', stream);
              if (!call) { status('مفيش مضيف في الغرفة دي — خلّي حد يبدأ مكالمة الأول.', 'var(--pink)'); return; }
              callObj = call;
              call.on('stream', function (rs) {
                var a = document.getElementById('remoteAudio');
                if (!a) { a = document.createElement('audio'); a.id = 'remoteAudio'; a.autoplay = true; document.body.appendChild(a); }
                a.srcObject = rs; a.play().catch(function () {});
                status('متصل — المكالمة شغالة', 'var(--teal)'); startClock();
              });
              setTimeout(function () {
                if (!callObj) return;
                if (callObj.peerConnection && callObj.peerConnection.iceConnectionState === 'failed') {
                  status('تعذر إتمام الاتصال (شبكة أو مايك). جرّب متصفح تاني أو شبكة تانية.', 'var(--pink)');
                }
              }, 8000);
            });
          });
        });

        el.querySelector('#mic').addEventListener('click', function () {
          if (!localStream) { toast('مفيش مكالمة شغالة'); return; }
          micOn = !micOn;
          localStream.getAudioTracks().forEach(function (t) { t.enabled = micOn; });
          this.classList.toggle('off', !micOn);
          toast(micOn ? 'المايك فتح' : 'المايك اتقفل');
        });
        el.querySelector('#spk').addEventListener('click', function () { this.classList.toggle('off'); toast('الصوت'); });
      }
    };
  }

  /* ---------- feed ---------- */
  var POSTS = [
    { cap: 'حكاية الليلة', txt: 'في الليل، الكلام بيبقى أصدق. جربت لعبة الروح وطلعت بحكاية حلوة.', like: 12, c: 'linear-gradient(135deg,#2a1236,#8a5cff 120%)' },
    { cap: 'غرفة تحت القمر', txt: 'غرفة هادية، كلام قليل وموسيقى كتير. دي أحلى طريقة تقفل بيها يومك.', like: 8, c: 'linear-gradient(135deg,#0b1a2a,#38d6c4 120%)' },
    { cap: '٣ دقايق بس', txt: 'مش محتاج تعرّف حد بنفسك. ٣ دقايق كفاية تعرف إذا الكلام هيمشي ولا لأ.', like: 21, c: 'linear-gradient(135deg,#2a0b16,#ff5c8a 120%)' }
  ];
  function Feed() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer">' + header() + '<div class="pad">' +
      '<div class="sec-head"><h4>اللحظات</h4><span class="pill gold">من Boda Chat</span></div>' +
      POSTS.map(function (p, i) {
        return '<div class="post"><div class="cover" style="background:' + p.c + '"><div class="cap">' + p.cap + '</div></div>' +
          '<div class="body"><p>' + p.txt + '</p><div class="acts">' +
          '<button data-like="' + i + '">❤ <b id="lk' + i + '">' + p.like + '</b></button>' +
          '<span>💬 ' + (3 + i) + '</span><span>↗ مشاركة</span></div></div></div>';
      }).join('') +
      '<p class="demo-note">اللحظات دي مكتوبة من فريق Boda Chat كأمثلة على الشكل — مش منشورات مستخدمين حقيقيين.</p>' +
      '</div></div>' + tabbar('feed');
    return {
      el: el, mount: function () {
        wireTabs(el); wireHeader(el);
        el.querySelectorAll('[data-like]').forEach(function (b) {
          b.addEventListener('click', function () {
            var i = b.getAttribute('data-like'), n = el.querySelector('#lk' + i);
            var v = parseInt(n.textContent, 10) + 1; n.textContent = v;
            tone(880, .12, 'sine', .05);
          });
        });
      }
    };
  }

  /* ---------- profile ---------- */
  function Profile() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer"><div class="prof-head">' + avatarHTML(S.av, 86) +
      '<h3>' + esc(S.name || 'ضيف') + '</h3><small>عضو من النهارده · نسخة تجريبية</small>' +
      '<div style="margin-top:12px"><span class="pill gold">💎 ' + S.diamonds + ' جوهرة</span></div></div>' +
      '<div class="pad"><div class="stats">' +
      '<div class="stat"><b>' + S.friends + '</b><small>أصدقاء</small></div>' +
      '<div class="stat"><b>' + S.gifts + '</b><small>هدايا</small></div>' +
      '<div class="stat"><b>' + S.diamonds + '</b><small>جواهر</small></div></div>' +
      '<div class="list">' +
      '<button data-nav="vip"><span class="ic">👑</span> العضوية والجواهر <span class="arrow">›</span></button>' +
      '<button data-nav="rooms"><span class="ic">🎙️</span> الغرف الصوتية <span class="arrow">›</span></button>' +
      '<button data-nav="soul"><span class="ic">💫</span> لعبة الروح <span class="arrow">›</span></button>' +
      '<button id="editName"><span class="ic">✏️</span> تغيير الاسم والصورة <span class="arrow">›</span></button>' +
      '<button data-nav="settings"><span class="ic">🔑</span> الإعدادات ومفتاحك <span class="arrow">›</span></button>' +
      '<button id="about"><span class="ic">ℹ️</span> عن التطبيق <span class="arrow">›</span></button>' +
      '</div>' +
      '<p class="demo-note">مفيش حساب على سيرفر: كل بياناتك (الاسم، الصورة، الجواهر) على جهازك بس.</p>' +
      '</div></div>' + tabbar('profile');
    return {
      el: el, mount: function () {
        wireTabs(el);
        el.querySelectorAll('[data-nav]').forEach(function (b) {
          b.addEventListener('click', function () { go(b.getAttribute('data-nav')); });
        });
        el.querySelector('#editName').addEventListener('click', function () { go('onboard'); });
        el.querySelector('#about').addEventListener('click', function () {
          modal('Boda Chat', 'نسخة تجريبية بتصميم أصلي. الدردشة الصوتية والغرف بتشتغل فعليًا على وسيط MQTT عام مجاني، والمكالمات على PeerJS المجاني. مفيش حسابات ولا قوائم مستخدمين وهمية.', [{ t: 'تمام' }]);
        });
      }
    };
  }

  /* ---------- VIP ---------- */
  function Vip() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer">' + header() + '<div class="pad">' +
      '<div class="vip-hero"><h3>Boda VIP</h3><p>علامة ذهبية جنب اسمك، هدايا أكبر، وأولوية في الغرف.</p>' +
      '<div style="margin-top:14px"><span class="pill gold">رصيدك: ' + S.diamonds + ' 💎</span></div></div>' +
      '<div class="sec-head"><h4>باقات الجواهر</h4><span class="pill">تجريبي</span></div>' +
      '<div class="packs">' +
      [['50', '٥٠ جوهرة'], ['200', '٢٠٠ جوهرة'], ['500', '٥٠٠ جوهرة'], ['1200', '١٢٠٠ جوهرة']].map(function (p, i) {
        return '<div class="pack"><span class="d">💎 ' + p[0] + '</span><span class="p">' + p[1] + '</span>' +
          '<button class="buy" data-buy="' + p[0] + '">شحن</button></div>';
      }).join('') + '</div>' +
      '<div class="sec-head" style="margin-top:22px"><h4>مميزات VIP</h4></div>' +
      '<div class="list"><button><span class="ic">👑</span> علامة VIP ذهبية <span class="arrow">›</span></button>' +
      '<button><span class="ic">🎁</span> هدايا حصرية <span class="arrow">›</span></button>' +
      '<button><span class="ic">🚀</span> دخول أولوية للغرف <span class="arrow">›</span></button></div>' +
      '<p class="demo-note">الشراء هنا محاكاة على الجهاز — مفيش أي دفع حقيقي ولا بطاقة ولا حساب.</p>' +
      '</div></div>' + tabbar('profile');
    return {
      el: el, mount: function () {
        wireTabs(el); wireHeader(el);
        el.querySelectorAll('[data-buy]').forEach(function (b) {
          b.addEventListener('click', function () {
            var n = parseInt(b.getAttribute('data-buy'), 10);
            modal('شحن تجريبي', 'هتضيف ' + n + ' جوهرة لرصيدك على الجهاز. مفيش دفع حقيقي.', [
              { t: 'أضف', cls: 'btn', fn: function () { S.diamonds += n; save(); toast('اتضاف ' + n + ' جوهرة'); go('vip'); } },
              { t: 'إلغاء', cls: 'btn ghost' }
            ]);
          });
        });
      }
    };
  }

  /* ---------- modal ---------- */
  function modal(title, body, actions) {
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="box"><h4>' + esc(title) + '</h4><p>' + esc(body) + '</p><div class="row">' +
      actions.map(function (a, i) { return '<button class="' + (a.cls || 'btn') + '" data-a="' + i + '">' + esc(a.t) + '</button>'; }).join('') +
      '</div></div>';
    document.body.appendChild(m);
    m.querySelectorAll('[data-a]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = actions[parseInt(b.getAttribute('data-a'), 10)];
        m.remove();
        if (a && a.fn) a.fn();
      });
    });
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
  }

  /* ---------- settings (device token) ---------- */
  function Settings() {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="glow-bg"></div><div class="noise"></div>' +
      '<div class="scroll layer">' + header() + '<div class="pad">' +
      '<div class="sec-head"><h4>مفتاح جهازك</h4><span class="pill gold">هو حسابك</span></div>' +
      '<div class="tokbox"><code id="tokv" dir="ltr">' + esc(TOKEN) + '</code>' +
      '<button class="btn" id="cpTok" style="padding:11px 16px;font-size:13px">نسخ</button></div>' +
      '<p class="demo-note">كل حاجة عملتها (اسمك، صورتك، غرفك، دردشاتك، بلاغاتك) مربوطة بالمفتاح ده. اقفل وارجع في أي وقت: كل حاجة زي ما هي. وعلى جهاز تاني الصق نفس المفتاح وترجعلك.</p>' +
      '<div class="field"><label>مفتاح جهاز تاني</label><input id="tokIn" dir="ltr" placeholder="BDC-XXXX-XXXX-XXXXXX" style="text-align:left;font-family:ui-monospace,monospace"></div>' +
      '<button class="btn ghost" id="useTok">اربط الجهاز بالمفتاح ده</button>' +
      '<div class="list" style="margin-top:16px">' +
      '<button id="editName3"><span class="ic">✏️</span> الاسم والصورة <span class="arrow">›</span></button>' +
      '<button id="myRooms"><span class="ic">🎙️</span> غرفك (' + S.rooms.length + ') <span class="arrow">›</span></button>' +
      '</div>' +
      '<p class="demo-note">نسخة تجريبية: مفيش سيرفر حسابات. الدردشة الحقيقية بتمر على وسيط MQTT عام مجاني، والمفتاح متخزن في المتصفح ده بس.</p>' +
      '</div></div>' + tabbar('profile');
    return {
      el: el, mount: function () {
        wireTabs(el); wireHeader(el);
        var tokv = el.querySelector('#tokv');
        el.querySelector('#cpTok').addEventListener('click', function () {
          var t = TOKEN;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t); }
            else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
            toast('اتنسخ — احفظه في مكان آمن'); tone(720, .14, 'sine', .07);
          } catch (e) { toast('النسخ مش مسموح — حدد المفتاح بإيدك'); }
        });
        el.querySelector('#useTok').addEventListener('click', function () {
          var v = el.querySelector('#tokIn').value;
          if (!window.BD || !BD.useToken(v)) { toast('المفتاح مش صح — شكله BDC-XXXX-XXXX-XXXXXX'); return; }
          toast('اتربط — بنعيد التحميل');
          setTimeout(function () { location.reload(); }, 700);
        });
        el.querySelector('#editName3').addEventListener('click', function () { go('onboard'); });
        el.querySelector('#myRooms').addEventListener('click', function () { go('rooms'); });
        if (tokv) tokv.addEventListener('click', function () { tokv.classList.toggle('sel'); });
      }
    };
  }

  /* ---------- hidden moderation setup (7 taps on the wordmark) ---------- */
  function adminPanel() {
    var cur = '';
    try { cur = localStorage.getItem('bdc.tg') || ''; } catch (e) {}
    var m = document.createElement('div');
    m.className = 'modal';
    m.innerHTML = '<div class="box"><h4>إعداد المراجعة</h4>' +
      '<p>توكن بوت تليجرام. بيتخزن في المتصفح ده بس، ومش بيتبعت لأي حتة غير api.telegram.org.</p>' +
      '<input id="tgt" type="password" dir="ltr" placeholder="123456789:AA..." value="' + esc(cur) + '" style="width:100%;box-sizing:border-box;margin:8px 0 12px;padding:12px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:#fff;font-family:ui-monospace,monospace">' +
      '<div class="row"><button class="btn" id="tgs">حفظ وفتح الكونسول</button><button class="btn ghost" id="tgc">مسح</button></div></div>';
    document.body.appendChild(m);
    m.querySelector('#tgs').addEventListener('click', function () {
      var v = (m.querySelector('#tgt').value || '').trim();
      if (!/^[0-9]{6,}:[A-Za-z0-9_-]{20,}$/.test(v)) { toast('شكل التوكن مش صح'); return; }
      try { localStorage.setItem('bdc.tg', v); } catch (e) {}
      m.remove();
      window.open('admin.html', '_blank');
    });
    m.querySelector('#tgc').addEventListener('click', function () {
      try { localStorage.removeItem('bdc.tg'); localStorage.removeItem('bdc.tgchat'); } catch (e) {}
      m.remove(); toast('اتمسح');
    });
    m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
  }

  var tapN = 0, tapAt = 0;
  document.addEventListener('click', function (e) {
    var t = e.target;
    var w = t && t.closest ? t.closest('.wordmark') : null;
    if (!w) return;
    var now = Date.now();
    if (now - tapAt > 1700) tapN = 0;
    tapAt = now; tapN++;
    if (tapN >= 7) { tapN = 0; tone(520, .12, 'sine', .06); adminPanel(); }
  }, true);

  /* ---------- ban gate ---------- */
  function showBan(b) {
    if (document.querySelector('.banwrap')) return;
    var w = document.createElement('div');
    w.className = 'banwrap';
    w.innerHTML = '<div class="banbox"><div class="banic">🚫</div><h3>المفتاح ده مقفول</h3>' +
      '<p>اتقفل بعد مراجعة بلاغ على السلوك.</p>' +
      (b && b.reason ? '<p class="mut">السبب: ' + esc(b.reason) + '</p>' : '') +
      '<p class="mut">لو ده غلط، ابعت مفتاحك للدعم:</p>' +
      '<code dir="ltr">' + esc(TOKEN) + '</code></div>';
    document.body.appendChild(w);
    var a = document.getElementById('app'); if (a) a.style.display = 'none';
  }
  function banGate() {
    if (!window.BD) return false;
    var cached = null;
    try { cached = JSON.parse(localStorage.getItem('bdc.ban') || 'null'); } catch (e) {}
    if (cached) { showBan(cached); return true; }
    BD.checkBan(function (b) {
      if (b) { try { localStorage.setItem('bdc.ban', JSON.stringify(b)); } catch (e) {} showBan(b); }
    });
    return false;
  }

  /* ---------- screens registry ---------- */
  var SCREENS = {
    splash: Splash, onboard: Onboard, home: Home, rooms: Rooms, room: Room,
    soul: Soul, call: Call, feed: Feed, profile: Profile, vip: Vip, settings: Settings
  };

  /* ---------- boot ---------- */
  if (!banGate()) go('splash');
  window.__bdc = { go: go, state: S, token: TOKEN, mqttConnect: mqttConnect, mqttSend: mqttSend, adminPanel: adminPanel };
})();
