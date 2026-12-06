/* Boda Chat — screens C: moments, profile, user pages, DMs, notifications, search, settings, boot */
(function () {
  'use strict';
  var B = window.BDC, S = B.S, t = B.t, ic = B.ic, esc = B.esc, go = B.go, SC = B.SCREENS, NS = B.NS, TOKEN = B.TOKEN;

  /* ---------------- moments ---------------- */
  var posts = {}, feedOff = null;
  function watchFeed() {
    if (feedOff) return;
    feedOff = BD.subscribe(NS + '/feed/#', function (topic, txt) {
      var p = String(topic).split('/');
      if (p[2] !== 'feed') return;
      var id = p[3]; if (!id) return;
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      var post = posts[id] || (posts[id] = { id: id, likes: {}, cmts: [] });
      if (p.length === 4) { post.uid = m.uid; post.name = m.name; post.text = m.text; post.img = m.img; post.ts = m.ts; }
      else if (p[4] === 'like') post.likes[p[5]] = m.on ? 1 : 0;
      else if (p[4] === 'cmt') {
        if (!post.cmts.some(function (c) { return c.k === p[5]; })) post.cmts.push({ k: p[5], name: m.name, text: m.text, ts: m.ts });
      }
      if (document.getElementById('feedWrap')) paintFeed(true);
      if (document.getElementById('preview')) preview();
    });
    B.onProfiles(function () { if (document.getElementById('feedWrap')) paintFeed(true); });
  }
  function postHTML(p, compact) {
    var liked = !!p.likes[TOKEN];
    var n = Object.keys(p.likes).filter(function (k) { return p.likes[k]; }).length;
    return '<div class="post"><div class="hd"><span data-uid="' + esc(p.uid || '') + '" data-name="' + esc(p.name || '') + '" style="cursor:pointer;display:inline-flex">' + B.avp(p.uid, p.name, 40) + '</span>' +
      '<div style="flex:1;min-width:0"><b>' + esc(p.name || t('guest')) + '</b><small>' + esc(B.when(p.ts)) + '</small></div></div>' +
      (p.text ? '<p>' + esc(p.text) + '</p>' : '') +
      (p.img ? '<img src="' + p.img + '" alt="">' : '') +
      '<div class="facts"><button data-like="' + p.id + '" class="' + (liked ? 'on' : '') + '">' + ic('heart', 17) + '<b>' + n + '</b></button>' +
      '<span style="display:flex;align-items:center;gap:6px">' + ic('comment', 17) + p.cmts.length + '</span></div>' +
      (compact ? '' : (p.cmts.length ? '<div class="cmts">' + p.cmts.map(function (c) {
        return '<div class="cmt"><b>' + esc(c.name) + '</b> ' + esc(c.text) + '</div>';
      }).join('') + '</div>' : '') +
        '<div class="cmtrow"><input data-cmt="' + p.id + '" placeholder="' + esc(t('comment')) + '…"></div>') + '</div>';
  }
  function wireFeed(root) {
    root.querySelectorAll('[data-like]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-like'), on = !b.classList.contains('on');
        BD.publish(NS + '/feed/' + id + '/like/' + TOKEN, { on: on, ts: Date.now() }, { retain: true });
        B.tone(on ? 720 : 420, .1, 'sine', .05);
      });
    });
    root.querySelectorAll('[data-cmt]').forEach(function (i) {
      i.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return;
        var v = (i.value || '').trim(); if (!v) return;
        BD.publish(NS + '/feed/' + i.getAttribute('data-cmt') + '/cmt/' + TOKEN + Date.now().toString(36),
          { name: S.name || t('guest'), text: v.slice(0, 200), ts: Date.now() }, { retain: true });
        i.value = '';
      });
    });
  }
  function listPosts() {
    return Object.keys(posts).map(function (k) { return posts[k]; })
      .filter(function (p) { return p.text || p.img; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }
  function paintFeed(withComments) {
    var wrap = document.getElementById('feedWrap');
    if (!wrap) return;
    var list = listPosts();
    if (!list.length) {
      wrap.innerHTML = '<div class="empty">' + ic('spark', 40) + '<b>' + esc(t('noPosts')) + '</b><small>' + esc(t('noPostsSub')) + '</small></div>';
      return;
    }
    wrap.innerHTML = list.map(function (p) { return postHTML(p, !withComments); }).join('');
    wireFeed(wrap);
  }
  function preview() {
    var wrap = document.getElementById('preview');
    if (!wrap) return;
    var list = listPosts().slice(0, 2);
    if (!list.length) {
      wrap.innerHTML = '<div class="empty" style="padding:22px 14px">' + ic('spark', 30) +
        '<b>' + esc(t('noPosts')) + '</b><small>' + esc(t('noPostsSub')) + '</small></div>';
      return;
    }
    wrap.innerHTML = list.map(function (p) { return postHTML(p, true); }).join('');
    wireFeed(wrap);
  }
  B.previewMoments = function (cb) { watchFeed(); setTimeout(function () { cb(''); preview(); }, 700); };

  SC.moments = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><div class="who"><b>' + esc(t('moments')) + '</b><small>' + esc(S.lang === 'en' ? 'What people are posting right now' : 'اللي الناس بتنزله دلوقتي') + '</small></div>' +
      '<button class="ib" id="cam">' + ic('image', 18) + '</button></div>' +
      '<div class="scroll"><div class="pad" id="feedWrap"></div><div style="height:18px"></div></div>' +
      '<div id="pv" style="display:none;position:relative;margin:0 14px 8px"></div>' +
      '<div class="composer"><textarea id="pt" rows="1" placeholder="' + esc(t('newPost')) + '"></textarea>' +
      '<button class="ib" id="cam2">' + ic('camera', 18) + '</button>' +
      '<button class="ib gold" id="post">' + ic('plus', 19) + '</button></div>' + B.tabbar('moments');
    B.wireTabs(el);
    var img = null;
    var pv = el.querySelector('#pv');
    function showPv() {
      if (!pv) return;
      if (!img) { pv.style.display = 'none'; pv.innerHTML = ''; return; }
      pv.style.display = 'block';
      pv.innerHTML = '<img src="' + img + '" alt="" style="max-height:190px;border-radius:14px;display:block">' +
        '<button class="ib" id="pvx" style="position:absolute;inset-inline-end:8px;top:8px">' + ic('close', 14) + '</button>';
      pv.querySelector('#pvx').addEventListener('click', function () { img = null; showPv(); });
    }
    function pickPhoto(cam) {
      B.pickImage(900, .72, cam).then(function (d) { if (d) { img = d; showPv(); B.toast(t('photoSaved')); } });
    }
    el.querySelector('#cam').addEventListener('click', function () { pickPhoto(false); });
    el.querySelector('#cam2').addEventListener('click', function () { pickPhoto(true); });
    el.querySelector('#post').addEventListener('click', function () {
      var ta = el.querySelector('#pt'), v = (ta.value || '').trim();
      if (!v && !img) { B.toast(S.lang === 'en' ? 'Write something or pick a photo' : 'اكتب حاجة أو اختار صورة'); return; }
      var id = 'p' + Date.now().toString(36);
      BD.publish(NS + '/feed/' + id, { uid: TOKEN, name: S.name || t('guest'), text: v.slice(0, 600), img: img || null, ts: Date.now() }, { retain: true });
      ta.value = ''; img = null; showPv(); B.xp(8); B.tone(820, .12, 'sine', .05);
      setTimeout(function () { paintFeed(true); }, 500);
    });
    return { el: el, mount: function () { watchFeed(); setTimeout(function () { paintFeed(true); }, 900); paintFeed(true); } };
  };

  /* ---------------- profile (self) ---------------- */
  function statBox(n, label) { return '<div style="flex:1;text-align:center"><b style="font-size:17px">' + n + '</b><div class="sub" style="font-size:11px">' + esc(label) + '</div></div>'; }
  SC.profile = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div><div class="scroll">' +
      '<div class="topbar"><div class="who"><b>' + esc(t('profile')) + '</b><small>' + esc(t('keyNote').slice(0, 46)) + '…</small></div>' +
      '<button class="ib" id="set">' + ic('gear', 18) + '</button></div>' +
      '<div class="pad" style="text-align:center">' +
      '<div style="display:flex;justify-content:center;margin:4px 0 10px"><span class="av ring" style="width:104px;height:104px;font-size:36px;' +
      (S.photo ? 'background-image:url(' + S.photo + ')' : '') + '">' + (S.photo ? '' : esc((S.name || 'ب').slice(0, 1))) + '</span></div>' +
      '<h2 class="h2">' + esc(S.name || t('guest')) + '</h2>' +
      '<p class="sub" style="margin-top:3px">' + esc(S.bio || t('noBio')) + '</p>' +
      '<div class="tags" style="justify-content:center;margin-top:10px">' +
      '<span class="pill gold">' + esc(t('level') + ' ' + B.level()) + '</span>' +
      (S.vip ? '<span class="pill teal">VIP ' + S.vip + '</span>' : '') +
      (S.tags.length ? S.tags.slice(0, 4).map(function (x) { return '<span class="tag on">' + esc(x) + '</span>'; }).join('') : '') + '</div>' +
      '<div style="display:flex;gap:6px;margin-top:14px">' + statBox(S.followers, t('followers')) +
      statBox(S.following, t('following')) + statBox(S.giftsGot, t('giftsReceived')) + '</div>' +
      '<div class="card" style="margin-top:14px;text-align:start"><div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mut)">' +
      '<span>' + esc(t('myLevel')) + '</span><span>' + esc(B.levelProgress() + '% ' + t('nextLevel')) + '</span></div>' +
      '<div style="height:8px;border-radius:8px;background:rgba(255,255,255,.08);margin-top:8px;overflow:hidden">' +
      '<i style="display:block;height:100%;width:' + B.levelProgress() + '%;background:linear-gradient(90deg,var(--gold-2),var(--gold))"></i></div></div>' +
      '</div>' +
      '<div class="pad">' +
      '<div class="sec"><h4>' + esc(t('settings')) + '</h4></div>' +
      '<button class="row" id="edit">' + '<span class="ic">' + ic('user', 18) + '</span><span class="tx"><b>' + esc(t('editProfile')) + '</b><small>' + esc(t('name')) + '</small></span><span class="go">' + ic('fwd', 15) + '</span></button>' +
      '<button class="row" id="dm">' + '<span class="ic">' + ic('comment', 18) + '</span><span class="tx"><b>' + esc(t('dm')) + '</b><small>' + esc(t('dmSub')) + '</small></span><span class="go">' + ic('fwd', 15) + '</span></button>' +
      '<button class="row" id="vis">' + '<span class="ic">' + ic('eye', 18) + '</span><span class="tx"><b>' + esc(t('visitors')) + '</b><small>' + (S.visitors.length || 0) + '</small></span><span class="go">' + ic('fwd', 15) + '</span></button>' +
      '<button class="row" id="vip">' + '<span class="ic">' + ic('crown', 18) + '</span><span class="tx"><b>' + esc(t('vip')) + '</b><small>' + esc(t('vipSub')) + '</small></span><span class="go">' + ic('fwd', 15) + '</span></button>' +
      '<div class="sec"><h4>' + esc(t('key')) + '</h4></div>' +
      '<div class="tokbox"><code dir="ltr">' + esc(TOKEN) + '</code>' +
      '<button class="btn sm" id="cp" style="width:auto">' + esc(t('copy')) + '</button></div>' +
      '<p class="note">' + esc(t('keyNote')) + '</p><div style="height:22px"></div></div></div>' + B.tabbar('profile');
    B.wireTabs(el);
    el.querySelector('#set').addEventListener('click', function () { go('settings'); });
    el.querySelector('#edit').addEventListener('click', function () { go('setup'); });
    el.querySelector('#dm').addEventListener('click', function () { go('dm'); });
    el.querySelector('#vis').addEventListener('click', function () { go('visitors'); });
    el.querySelector('#vip').addEventListener('click', function () { go('vip'); });
    el.querySelector('#cp').addEventListener('click', function () { B.copy(TOKEN); });
    return { el: el };
  };

  /* ---------------- settings ---------------- */
  SC.settings = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('settings')) + '</b><small>' + esc(t('privacy')) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad">' +
      '<div class="sec"><h4>' + esc(t('language')) + '</h4></div>' +
      '<div class="seg" id="lang"><button data-l="ar" class="' + (S.lang === 'ar' ? 'on' : '') + '">العربية</button>' +
      '<button data-l="en" class="' + (S.lang === 'en' ? 'on' : '') + '">English</button></div>' +
      '<div class="sec"><h4>' + esc(t('theme')) + '</h4></div>' +
      '<div class="tags" id="th">' + Object.keys(B.THEMES).map(function (k) {
        return '<button class="sw ' + (S.theme === k ? 'on' : '') + '" data-th="' + k + '" style="background:linear-gradient(135deg,' + B.THEMES[k][0] + ',' + B.THEMES[k][1] + ')"></button>';
      }).join('') + '</div>' +
      '<div class="sec"><h4>' + esc(t('install')) + '</h4></div>' +
      '<button class="btn ghost" id="inst">' + ic('bolt', 17) + esc(t('install')) + '</button>' +
      '<p class="note">' + esc(t('installNote')) + '</p>' +
      '<div class="sec"><h4>' + esc(t('blockedList')) + '</h4></div><div id="bl"></div>' +
      '<div class="sec"><h4>' + esc(t('about')) + '</h4></div>' +
      '<p class="note" style="font-size:12.5px">' + esc(t('aboutBody')) + '</p>' +
      '<div style="height:22px"></div></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelectorAll('[data-l]').forEach(function (b) {
      b.addEventListener('click', function () { S.lang = b.getAttribute('data-l'); B.save(); B.applyTheme(); go('settings'); });
    });
    el.querySelectorAll('[data-th]').forEach(function (b) {
      b.addEventListener('click', function () {
        S.theme = b.getAttribute('data-th'); B.save(); B.applyTheme();
        el.querySelectorAll('[data-th]').forEach(function (x) { x.classList.remove('on'); });
        b.classList.add('on'); B.tone(700, .1, 'sine', .05);
      });
    });
    el.querySelector('#inst').addEventListener('click', function () {
      if (window.__bip) {
        window.__bip.prompt();
        if (window.__bip.userChoice) window.__bip.userChoice.then(function () { window.__bip = null; });
      } else if (/iPhone|iPad|iPod/.test(navigator.userAgent)) B.toast(t('iosInstall'));
      else B.toast(t('browserInstall'));
    });
    function paintBlocked() {
      var w = el.querySelector('#bl');
      if (!S.blocked.length) { w.innerHTML = '<p class="note">' + esc(t('blockedEmpty')) + '</p>'; return; }
      w.innerHTML = S.blocked.map(function (id) {
        return '<div class="row"><span class="ic">' + ic('lock', 17) + '</span>' +
          '<span class="tx"><b dir="ltr" style="font-family:ui-monospace,monospace;font-size:12px">' + esc(id) + '</b></span>' +
          '<button class="btn sm ghost" data-un="' + esc(id) + '" style="width:auto">' + esc(t('unblock')) + '</button></div>';
      }).join('');
      w.querySelectorAll('[data-un]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-un');
          S.blocked = S.blocked.filter(function (x) { return x !== id; });
          B.save(); paintBlocked(); B.toast(t('cleared'));
        });
      });
    }
    return { el: el, mount: paintBlocked };
  };

  /* ---------------- user profile ---------------- */
  SC.user = function (opts) {
    var id = opts.id;
    var p = B.livePeople().filter(function (x) { return x.id === id; })[0];
    var d = p ? p.d : { name: opts.name || t('guest'), lvl: 1 };
    var el = document.createElement('div');
    el.className = 'screen';
    var blocked = S.blocked.indexOf(id) >= 0;
    var pr = B.prof(id) || {};
    var bio = pr.bio || '';
    var myPosts = listPosts().filter(function (x) { return x.uid === id; });
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(d.name || t('guest')) + '</b><small>' + esc((d.lvl ? t('level') + ' ' + d.lvl : '') + ' · ' + (p ? t('online') : t('offline'))) + '</small></div>' +
      '<button class="ib" id="more">' + ic('flag', 17) + '</button></div>' +
      '<div class="scroll"><div class="pad" style="text-align:center">' +
      '<div style="display:flex;justify-content:center;margin:6px 0 10px"><span class="av ring" style="width:98px;height:98px;font-size:34px;' +
      'background-image:' + (pr.photo ? 'url(' + pr.photo + ')' : 'linear-gradient(135deg,' + B.colOf(id)[0] + ',' + B.colOf(id)[1] + ')') + '">' + (pr.photo ? '' : esc((d.name || '؟').slice(0, 1))) + '</span></div>' +
      '<h2 class="h2">' + esc(d.name || t('guest')) + '</h2>' +
      '<p class="sub" style="margin-top:3px" dir="ltr">' + esc(id) + '</p>' +
      (bio ? '<p class="sub" style="margin-top:9px;line-height:1.7">' + esc(bio) + '</p>' : '') +
      '<div style="display:flex;gap:8px;margin-top:14px">' +
      '<button class="btn" id="dmBtn">' + ic('comment', 17) + esc(t('dm')) + '</button>' +
      '<button class="btn ghost" id="giftBtn">' + ic('gift', 17) + esc(t('gift')) + '</button></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
      '<button class="btn ghost sm" id="fol">' + (S.following && S.followingList && S.followingList.indexOf(id) >= 0 ? esc(t('unfollow')) : esc(t('follow'))) + '</button>' +
      '<button class="btn ghost sm" id="blk">' + esc(blocked ? t('unblock') : t('block')) + '</button></div>' +
      '<div style="display:flex;gap:8px;margin-top:8px"><button class="btn ghost sm" id="rep">' + ic('flag', 14) + esc(t('report')) + '</button></div>' +
      (myPosts.length
        ? '<div style="text-align:start;margin-top:20px"><b style="font-size:12.5px;color:var(--mut);display:block;margin-bottom:8px">' + esc(t('moments')) + '</b>' + myPosts.map(function (x) { return postHTML(x, true); }).join('') + '</div>'
        : '<p class="sub" style="margin-top:18px">' + esc(t('noPosts')) + '</p>') +
      '<div style="height:22px"></div></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelector('#dmBtn').addEventListener('click', function () { go('dmthread', { peer: id, name: d.name }); });
    el.querySelector('#giftBtn').addEventListener('click', function () { go('gifts'); });
    el.querySelector('#fol').addEventListener('click', function () {
      S.followingList = S.followingList || [];
      var at = S.followingList.indexOf(id);
      if (at >= 0) { S.followingList.splice(at, 1); S.following = Math.max(0, S.following - 1); }
      else { S.followingList.push(id); S.following++; }
      B.save(); B.toast(t('saved')); go('user', { id: id, name: d.name });
    });
    el.querySelector('#blk').addEventListener('click', function () {
      var at = S.blocked.indexOf(id);
      if (at >= 0) S.blocked.splice(at, 1); else S.blocked.push(id);
      B.save(); B.toast(t('saved')); go('user', { id: id, name: d.name });
    });
    function openReport() {
      var box = document.createElement('div');
      box.className = 'sheet';
      box.innerHTML = '<div class="box"><h3>' + esc(t('reportQ') + (d.name || '')) + '</h3><p>' + esc(t('reportBody')) + '</p>' +
        '<div class="actions"><button class="btn danger" id="ry">' + esc(t('report')) + '</button>' +
        '<button class="btn ghost" id="rn">' + esc(t('cancel')) + '</button></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) { if (e.target === box) box.remove(); });
      box.querySelector('#rn').addEventListener('click', function () { box.remove(); });
      box.querySelector('#ry').addEventListener('click', function () {
        BD.submitReport({ reporter: { id: TOKEN, name: S.name || t('guest') }, reported: { id: id, name: d.name }, room: '', transcript: [] });
        box.remove(); B.toast(t('sentReview'));
      });
    }
    el.querySelector('#more').addEventListener('click', openReport);
    el.querySelector('#rep').addEventListener('click', openReport);
    wireFeed(el);
    B.onProfiles(function () {
      var q = B.prof(id); if (!q || !q.photo) return;
      var sp = el.querySelector('.av.ring');
      if (sp) { sp.style.backgroundImage = 'url(' + q.photo + ')'; sp.textContent = ''; }
    });
    return { el: el };
  };

  /* ---------------- visitors ---------------- */
  SC.visitors = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('visitors')) + '</b><small>' + (S.visitors.length || 0) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad" id="v"></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    var v = el.querySelector('#v');
    v.innerHTML = S.visitors.length ? S.visitors.map(function (x) {
      return '<button class="row" data-u="' + esc(x.id) + '"><span class="ic">' + ic('eye', 17) + '</span>' +
        '<span class="tx"><b>' + esc(x.name || t('guest')) + '</b><small>' + esc(B.when(x.ts)) + '</small></span>' +
        '<span class="go">' + ic('fwd', 15) + '</span></button>';
    }).join('') : '<div class="empty">' + ic('eye', 36) + '<b>' + esc(t('visitorsEmpty')) + '</b></div>';
    v.querySelectorAll('[data-u]').forEach(function (b) {
      b.addEventListener('click', function () { go('user', { id: b.getAttribute('data-u') }); });
    });
    return { el: el };
  };

  /* ---------------- DMs ---------------- */
  function dmKey(a, b) { return [a, b].sort().join('__'); }
  var dmStore = {}, dmOff = null;
  try { dmStore = JSON.parse(localStorage.getItem('bdc.dm.' + TOKEN) || '{}') || {}; } catch (e) { dmStore = {}; }
  function dmSave() { try { localStorage.setItem('bdc.dm.' + TOKEN, JSON.stringify(dmStore)); } catch (e) {} }
  function watchDm() {
    if (dmOff) return;
    dmOff = BD.subscribe(NS + '/dm/#', function (topic, txt) {
      var p = String(topic).split('/');
      if (p[2] !== 'dm') return;
      var key = p[3], mid = p[4];
      if (!key || !mid) return;
      var m; try { m = JSON.parse(txt); } catch (e) { return; }
      var box = dmStore[key] || (dmStore[key] = { peer: m.from === TOKEN ? (m.peer || '') : m.from, name: m.name || '', msgs: [] });
      if (m.from !== TOKEN) box.peer = m.from;
      if (!box.msgs.some(function (x) { return x.id === mid; })) {
        box.msgs.push({ id: mid, from: m.from, name: m.name, text: m.text, ts: m.ts });
        box.msgs.sort(function (a, b) { return a.ts - b.ts; });
        dmSave();
      }
      if (document.getElementById('dchat')) paintThread(key);
      if (m.from !== TOKEN) B.tone(520, .1, 'sine', .05);
    });
  }
  SC.dm = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('dm')) + '</b><small>' + esc(t('dmSub')) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad">' +
      '<div class="card"><div class="kick">' + esc(t('startChat')) + '</div>' +
      '<div class="field" style="margin:8px 0 0"><input class="input" id="pk" dir="ltr" placeholder="BDC-XXXX-XXXX-XXXXXX" style="text-align:left;font-family:ui-monospace,monospace"></div>' +
      '<button class="btn" id="open" style="margin-top:4px">' + esc(t('open')) + '</button></div>' +
      '<div class="sec"><h4>' + esc(t('people')) + '</h4></div><div id="conv"></div><div id="pl"></div>' +
      '<div style="height:18px"></div></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    el.querySelector('#open').addEventListener('click', function () {
      var k = (el.querySelector('#pk').value || '').trim().toUpperCase();
      if (!/^BDC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4,8}$/.test(k)) { B.toast(t('keyBad')); return; }
      if (k === TOKEN) { B.toast(t('yourKey')); return; }
      go('dmthread', { peer: k, name: '' });
    });
    function paint() {
      var conv = el.querySelector('#conv'), pl = el.querySelector('#pl');
      var keys = Object.keys(dmStore).filter(function (k) { return dmStore[k].msgs.length; });
      conv.innerHTML = keys.map(function (k) {
        var b = dmStore[k], last = b.msgs[b.msgs.length - 1];
        return '<button class="row" data-k="' + esc(k) + '"><span class="ic">' + ic('comment', 17) + '</span>' +
          '<span class="tx"><b>' + esc(b.name || b.peer) + '</b><small>' + esc((last.text || '').slice(0, 34)) + '</small></span>' +
          '<span class="go">' + ic('fwd', 15) + '</span></button>';
      }).join('');
      conv.querySelectorAll('[data-k]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-k');
          go('dmthread', { peer: dmStore[k].peer, name: dmStore[k].name, key: k });
        });
      });
      var ppl = B.livePeople().slice(0, 10);
      pl.innerHTML = ppl.length ? '<div class="sec"><h4>' + esc(t('onlineNow')) + '</h4></div>' + ppl.map(function (p) {
        return '<button class="row" data-p="' + p.id + '"><span class="ic">' + ic('user', 17) + '</span>' +
          '<span class="tx"><b>' + esc(p.d.name || t('guest')) + '</b><small dir="ltr">' + esc(p.id) + '</small></span>' +
          '<span class="go">' + ic('fwd', 15) + '</span></button>';
      }).join('') : '<div class="empty">' + ic('user', 34) + '<b>' + esc(t('noPeople')) + '</b></div>';
      pl.querySelectorAll('[data-p]').forEach(function (b) {
        b.addEventListener('click', function () {
          var id = b.getAttribute('data-p');
          var p = B.livePeople().filter(function (x) { return x.id === id; })[0];
          go('dmthread', { peer: id, name: p ? p.d.name : '' });
        });
      });
    }
    return { el: el, mount: function () { watchDm(); paint(); B.onPresence(paint); } };
  };

  SC.dmthread = function (opts) {
    var peer = String(opts.peer || '').toUpperCase();
    var key = opts.key || dmKey(TOKEN, peer);
    var box = dmStore[key] || (dmStore[key] = { peer: peer, name: opts.name || '', msgs: [] });
    if (opts.name) box.name = opts.name;
    if (peer) box.peer = peer;
    dmSave();
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(box.name || box.peer) + '</b><small dir="ltr">' + esc(box.peer) + '</small></div>' +
      '<button class="ib" id="up">' + ic('user', 17) + '</button></div>' +
      '<div class="chat" id="dchat"></div>' +
      '<div class="composer"><textarea id="dt" rows="1" placeholder="' + esc(t('writeMsg')) + '"></textarea>' +
      '<button class="ib gold" id="ds">' + ic('send', 19) + '</button></div>';
    el.querySelector('#bk').addEventListener('click', function () { go('dm'); });
    el.querySelector('#up').addEventListener('click', function () { go('user', { id: box.peer, name: box.name }); });
    function send() {
      var ta = el.querySelector('#dt'), v = (ta.value || '').trim();
      if (!v) return;
      var mid = 'm' + Date.now().toString(36);
      BD.publish(NS + '/dm/' + key + '/' + mid, { from: TOKEN, peer: box.peer, name: S.name || t('guest'), text: v.slice(0, 400), ts: Date.now() }, { retain: true });
      box.msgs.push({ id: mid, from: TOKEN, name: S.name || t('guest'), text: v, ts: Date.now() });
      dmSave(); ta.value = ''; B.tone(760, .07, 'sine', .04); paintThread(key);
    }
    el.querySelector('#ds').addEventListener('click', send);
    el.querySelector('#dt').addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
    return { el: el, mount: function () { watchDm(); paintThread(key); } };
  };
  function paintThread(key) {
    var chat = document.getElementById('dchat');
    var box = dmStore[key];
    if (!chat || !box) return;
    if (!box.msgs.length) {
      chat.innerHTML = '<div class="empty">' + ic('comment', 36) + '<b>' + esc(t('dmEmpty')) + '</b><small>' + esc(t('dmEmptySub')) + '</small></div>';
      return;
    }
    chat.innerHTML = box.msgs.map(function (m) {
      var mine = m.from === TOKEN;
      return '<div class="msg ' + (mine ? 'me' : 'them') + '">' + (mine ? '' : '<span class="who">' + esc(m.name || box.name) + '</span>') + esc(m.text) + '</div>';
    }).join('');
    chat.scrollTop = chat.scrollHeight;
  }

  /* ---------------- notifications ---------------- */
  SC.notif = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    var items = [];
    Object.keys(dmStore).forEach(function (k) {
      var b = dmStore[k], last = b.msgs[b.msgs.length - 1];
      if (last && last.from !== TOKEN) items.push({ ic: 'comment', t: (b.name || b.peer) + ': ' + last.text, ts: last.ts, go: function () { go('dmthread', { peer: b.peer, name: b.name, key: k }); } });
    });
    B.livePeople().slice(0, 5).forEach(function (p) {
      items.push({ ic: 'user', t: (p.d.name || t('guest')) + ' ' + t('online'), ts: p.d.ts, go: function () { go('user', { id: p.id }); } });
    });
    items.sort(function (a, b) { return b.ts - a.ts; });
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('notif')) + '</b><small>' + items.length + '</small></div><span style="width:42px"></span></div>' +
      '<div class="scroll"><div class="pad" id="n"></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    var w = el.querySelector('#n');
    w.innerHTML = items.length ? items.map(function (x, i) {
      return '<button class="row" data-i="' + i + '"><span class="ic">' + ic(x.ic, 17) + '</span>' +
        '<span class="tx"><b style="font-size:13.5px">' + esc(x.t) + '</b><small>' + esc(B.when(x.ts)) + '</small></span></button>';
    }).join('') : '<div class="empty">' + ic('bell', 34) + '<b>' + esc(t('notifEmpty')) + '</b></div>';
    w.querySelectorAll('[data-i]').forEach(function (b) {
      b.addEventListener('click', function () { items[parseInt(b.getAttribute('data-i'), 10)].go(); });
    });
    return { el: el, mount: watchDm };
  };

  /* ---------------- search ---------------- */
  SC.search = function () {
    var el = document.createElement('div');
    el.className = 'screen';
    el.innerHTML = '<div class="grain"></div>' +
      '<div class="topbar"><button class="ib" id="bk">' + ic('back', 18) + '</button>' +
      '<div class="who"><b>' + esc(t('searchTitle')) + '</b><small>' + esc(t('searchPh')) + '</small></div><span style="width:42px"></span></div>' +
      '<div class="pad"><input class="input" id="q" placeholder="' + esc(t('searchPh')) + '"></div>' +
      '<div class="scroll"><div class="pad" id="r"></div></div>';
    el.querySelector('#bk').addEventListener('click', function () { B.back(); });
    function run() {
      var q = (el.querySelector('#q').value || '').trim().toLowerCase();
      var all = B.livePeople();
      var hits = !q ? all : all.filter(function (p) {
        return (p.d.name || '').toLowerCase().indexOf(q) >= 0 || p.id.toLowerCase().indexOf(q) >= 0;
      });
      el.querySelector('#r').innerHTML = hits.length ? hits.map(function (p) {
        return '<button class="row" data-u="' + p.id + '"><span class="ic">' + ic('user', 17) + '</span>' +
          '<span class="tx"><b>' + esc(p.d.name || t('guest')) + '</b><small dir="ltr">' + esc(p.id) + '</small></span>' +
          '<span class="go">' + ic('fwd', 15) + '</span></button>';
      }).join('') : '<div class="empty">' + ic('search', 34) + '<b>' + esc(t('searchEmpty')) + '</b></div>';
      el.querySelectorAll('[data-u]').forEach(function (b) {
        b.addEventListener('click', function () { go('user', { id: b.getAttribute('data-u') }); });
      });
    }
    el.querySelector('#q').addEventListener('input', run);
    return { el: el, mount: function () { run(); el.querySelector('#q').focus(); } };
  };

  /* ---------------- boot ---------------- */
  function showBan(b) {
    var w = document.createElement('div');
    w.className = 'banwrap';
    w.innerHTML = '<div class="banbox"><div style="color:#ff8fb0">' + ic('lock', 38) + '</div>' +
      '<h3>' + esc(t('blockedYou')) + '</h3><p>' + esc(t('blockedBody')) + '</p>' +
      (b && b.reason ? '<p style="color:#8f819a;font-size:12px">' + esc(b.reason) + '</p>' : '') +
      '<p style="color:#8f819a;font-size:12px">' + esc(t('support')) + '</p><code dir="ltr">' + esc(TOKEN) + '</code></div>';
    document.body.appendChild(w);
    var a = document.getElementById('app');
    if (a) a.style.display = 'none';
  }
  B.applyTheme();
  document.addEventListener('pointerdown', function () { B.tone(520, .05, 'sine', .025); }, { passive: true });
  watchFeed(); watchDm();
  BD.checkBan(function (b) {
    if (b) { showBan(b); return; }
    B.watchPresence(); B.beat(); go('splash');
  });
  try {
    var q = new URLSearchParams(location.search).get('room');
    if (q && /^[A-Za-z0-9_-]{3,}$/.test(q)) setTimeout(function () { go('room', { code: q.toUpperCase() }); }, 2500);
  } catch (e) {}
})();
