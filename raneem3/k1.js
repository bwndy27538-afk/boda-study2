/* ============================================================
   v3 — kit: helpers, dock, loader, gate, cover, reel, film, cinema
   ============================================================ */
var $=function(id){return document.getElementById(id)};
var AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function ar(n){return String(n).replace(/[0-9]/g,function(d){return AR[+d]})}
function ar2(n){return (n<10?'٠':'')+ar(n)}
function pick(a){return a[Math.floor(Math.random()*a.length)]}
function uniq(a,n){var b=a.slice(),o=[];while(b.length&&o.length<(n||a.length)){o.push(b.splice(Math.floor(Math.random()*b.length),1)[0])}return o}

/* ---------- photos ---------- */
var M=window.PHOTOS_MANIFEST||null;
var LOCAL=window.PHOTOS||[];
function fm(k){ if(!M||!M[k])return []; var v=M[k]; return Array.isArray(v)?v.slice():[v] }
var IMG_GAL  = fm('gallery').length?fm('gallery'):LOCAL.slice(4,12);
var IMG_FLIP = fm('flip').length?fm('flip'):LOCAL.slice(0,4);
var IMG_HERO = fm('hero').length?fm('hero')[0]:(IMG_GAL[0]||'');
var IMG_BDAY = fm('birthday');
var IMG_SLEEP= fm('asleep').length?fm('asleep')[0]:'';

/* ---------- song ---------- */
var SONG=new Audio('../rav/song.mp3');SONG.loop=true;SONG.preload='auto';SONG.volume=.8;
var muted=false,songReady=false;
SONG.addEventListener('canplaythrough',function(){songReady=true});
SONG.addEventListener('error',function(){songReady=true});
try{SONG.load()}catch(e){}
setTimeout(function(){songReady=true},9000);
function playSong(){try{var p=SONG.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}

/* ---------- reveal + chapter rail ---------- */
(function(){
  var els=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target) } });
    },{threshold:.14});
    els.forEach(function(e){io.observe(e)});
  }else{ els.forEach(function(e){e.classList.add('in')}) }
})();

(function(){
  var rail=$('krail'); if(!rail)return;
  var secs=[].slice.call(document.querySelectorAll('.kspread'));
  var marks=[];
  secs.forEach(function(s,i){
    var d=document.createElement('i');
    d.setAttribute('data-i',i);
    if(s.querySelector('.kch h2'))d.title=s.querySelector('.kch h2').textContent;
    rail.appendChild(d); marks.push(d);
  });
  var raf=0;
  function upd(){
    raf=0;
    var best=0,bd=1e9;
    for(var i=0;i<secs.length;i++){
      var r=secs[i].getBoundingClientRect();
      var d=Math.abs(r.top+Math.min(r.height,window.innerHeight)*.32);
      if(d<bd){bd=d;best=i}
    }
    for(var k=0;k<marks.length;k++) marks[k].classList.toggle('on',k===best);
    rail.style.setProperty('--p',(secs.length>1?best/(secs.length-1)*100:0)+'%');
  }
  window.addEventListener('scroll',function(){ if(!raf)raf=requestAnimationFrame(upd) },{passive:true});
  upd();
})();

/* ---------- mini player dock ---------- */
(function(){
  var dock=$('dock'), btn=$('dockBtn'), fill=$('dockFill'), bar=$('dockBar'), disc=$('dockDisc');
  if(!dock)return;
  var playing=false;
  function paint(){
    playing=!SONG.paused;
    dock.classList.toggle('on',playing);
    btn.classList.toggle('pause',playing);
    if(IMG_HERO&&!disc.style.backgroundImage) disc.style.backgroundImage='url("'+IMG_HERO+'")';
    if(playing) dock.classList.add('live'); else dock.classList.remove('live');
  }
  btn.addEventListener('click',function(){
    if(SONG.paused){ playSong() } else { try{SONG.pause()}catch(e){} }
    setTimeout(paint,80);
  });
  SONG.addEventListener('play',paint); SONG.addEventListener('pause',paint);
  SONG.addEventListener('timeupdate',function(){
    var d=SONG.duration||0;
    if(d>0) fill.style.width=(SONG.currentTime/d*100)+'%';
    if(!dock.classList.contains('live')&&!SONG.paused)dock.classList.add('live');
  });
  if(bar) bar.addEventListener('click',function(e){
    var b=bar.getBoundingClientRect(), x=e.clientX-b.left, r=x/b.width;
    if(SONG.duration) try{SONG.currentTime=Math.max(0,Math.min(SONG.duration,SONG.duration*r))}catch(err){}
  });
  window.__dockPaint=paint;
  setInterval(function(){ if(!SONG.paused) paint() },1200);
})();
function dockShow(on){ var d=$('dock'); if(d){ d.classList.toggle('show',!!on); d.setAttribute('aria-hidden',on?'false':'true') } }

/* ---------- loader: paper sheets ---------- */
var loadDone=false;
(function(){
  var hair=$('loadHair'), t0=performance.now(), iv;
  function tick(){
    var el=(performance.now()-t0)/1000;
    var p=Math.min(100,el/2.5*100);
    if(!songReady)p=Math.min(p,88);
    if(hair)hair.style.width=p+'%';
    if(p>=100){ clearInterval(iv); setTimeout(finishLoad,520) }
  }
  iv=setInterval(tick,80);
  setTimeout(function(){songReady=true},9000);
  var sk=$('skipLoad'); if(sk)sk.addEventListener('click',finishLoad);
})();
function finishLoad(){
  if(loadDone)return; loadDone=true;
  var s=$('sLoad');
  if(s){ s.classList.add('hide'); setTimeout(function(){s.classList.add('gone')},760) }
  setTimeout(openGate,240);
}

/* ---------- gate ---------- */
var unlocked=false;
function openGate(){
  if(unlocked)return;
  var s=$('sGate'); if(!s)return;
  var ph=$('gatePhoto');
  if(ph&&IMG_HERO) ph.style.backgroundImage='url("'+IMG_HERO+'")';
  s.classList.remove('gone');
  requestAnimationFrame(function(){ s.classList.remove('hide') });
  setTimeout(function(){ try{$('pw').focus()}catch(e){} },700);
}
var tries=0;
function norm(v){
  return v.replace(/[٠-٩]/g,function(d){return String(AR.indexOf(d))})
          .replace(/[^0-9a-zA-Z\u0600-\u06FF]/g,'').toLowerCase();
}
function okPw(v){
  var n=norm(v);
  if(['2772026','27072026','277','27726','2707','27720'].indexOf(n)>=0)return true;
  if(['raneem','رنيم','بحبك','حبيبتي'].indexOf(n)>=0)return true;
  return false;
}
function tryPw(){
  var inp=$('pw'); if(!inp)return;
  if(okPw(inp.value)){
    unlocked=true;
    var h=$('hint'); if(h)h.textContent='صح… أهلاً بيكي';
    var s=$('sGate'); s.classList.add('hide');
    setTimeout(function(){ s.classList.add('gone'); enterWorld() },820);
  }else{
    tries++;
    var h2=$('hint');
    if(h2)h2.textContent = tries>=1 ? 'السر هو ٢٧ / ٧… أول يوم اتكلمنا فيه' : 'تاني يا قمر';
    inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
  }
}
(function(){
  var b=$('go'), p=$('pw');
  if(b)b.addEventListener('click',tryPw);
  if(p)p.addEventListener('keydown',function(e){ if(e.key==='Enter')tryPw() });
})();

/* ---------- enter ---------- */
var worldOn=false;
function enterWorld(){
  if(worldOn)return; worldOn=true;
  playSong();
  document.body.classList.remove('locked');
  document.body.classList.add('in');
  var b=$('book'); if(b)b.classList.add('on');
  dockShow(true);
  var r=$('krail'); if(r)r.classList.add('show');
  setTimeout(function(){ try{window.scrollTo(0,0)}catch(e){} },40);
  if(window.__init3D)window.__init3D();
  setTimeout(function(){ if(window.__dockPaint)window.__dockPaint() },900);
}

/* ---------- cover strip ---------- */
(function(){
  var w=$('covStrip'); if(!w)return;
  var pool=IMG_GAL.slice(0,3);
  if(!pool.length&&IMG_HERO)pool=[IMG_HERO];
  pool.forEach(function(u,i){
    var d=document.createElement('div');
    d.className='kcs c'+i;
    d.style.backgroundImage='url("'+u+'")';
    w.appendChild(d);
  });
})();

/* ---------- reel (photo story) ---------- */
(function(){
  var stage=$('reelStage'), cap=$('reelCap'), dots=$('reelDots');
  if(!stage)return;
  var pool=IMG_GAL.slice(0,6);
  if(!pool.length)pool=[IMG_HERO];
  var CAPS=['أول صورة بغتها لي','يوم ما ضحكنا كتير','لما كنتي بعيدة','الوش اللي بحبه','حاجة عادية… بس ليها معنى','الصورة اللي بفتحها كتير'];
  var idx=0, timer=0, slides=[];
  pool.forEach(function(u,i){
    var d=document.createElement('div');
    d.className='kreel-slide';
    d.style.backgroundImage='url("'+u+'")';
    stage.appendChild(d); slides.push(d);
    if(dots){ var o=document.createElement('b'); dots.appendChild(o) }
  });
  function show(i){
    idx=(i+pool.length)%pool.length;
    slides.forEach(function(s,k){ s.classList.toggle('on',k===idx) });
    if(cap){ cap.textContent=CAPS[idx%CAPS.length]; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in') }
    if(dots){ [].forEach.call(dots.children,function(o,k){ o.classList.toggle('on',k===idx) }) }
    clearTimeout(timer);
    timer=setTimeout(function(){ show(idx+1) },4200);
  }
  stage.addEventListener('click',function(e){
    var b=stage.getBoundingClientRect();
    var right = (e.clientX-b.left) > b.width/2;   /* RTL: right half = previous */
    show(idx+(right?-1:1));
  });
  show(0);
})();

/* ---------- film strip ---------- */
(function(){
  var tr=$('filmTrack'); if(!tr)return;
  var pool=IMG_GAL.slice(0,10);
  if(!pool.length)pool=[IMG_HERO];
  pool.forEach(function(u,i){
    var d=document.createElement('div');
    d.className='kfilm-cell';
    d.innerHTML='<div class="im" style="background-image:url(\''+u+'\')"></div><span>'+ar2(i+1)+'</span>';
    d.addEventListener('click',function(){ openLbox(u) });
    tr.appendChild(d);
  });
})();
function openLbox(u){
  var b=$('lbox'); if(!b)return;
  $('lboxImg').style.backgroundImage='url("'+u+'")';
  b.classList.add('on'); b.setAttribute('aria-hidden','false');
}
(function(){
  var x=$('lboxX'), b=$('lbox');
  if(x)x.addEventListener('click',function(){ b.classList.remove('on'); b.setAttribute('aria-hidden','true') });
  if(b)b.addEventListener('click',function(e){ if(e.target===b){ b.classList.remove('on'); b.setAttribute('aria-hidden','true') } });
})();

/* ---------- cinema (videos) ---------- */
(function(){
  var screenEl=$('cinScreen'), list=$('cinList'), poster=$('cinPoster'), playBtn=$('cinPlay'), hint=$('cinHint');
  if(!screenEl||!list)return;
  var TITLES=['أول فيديو ليكي عندي','الضحكة دي','صوتك','لحظة حلوة','من غير ما تعرفي','بحب أشوفك'];
  var POSTERS=[], VIDS=[], pending={}, cur=-1, players=[], el=null;
  var N=6, rows=[];
  for(var i=0;i<N;i++){
    (function(k){
      var r=document.createElement('button');
      r.className='kcin-row';
      r.innerHTML='<span class="n">'+ar2(k+1)+'</span><span class="t">'+TITLES[k]+'</span><span class="d">مقطع</span>';
      r.addEventListener('click',function(){ tap(k) });
      list.appendChild(r); rows.push(r);
    })(i);
  }
  function paintPosters(){
    if(window.BODA_POSTERS)POSTERS=window.BODA_POSTERS;
    for(var j=0;j<rows.length;j++){
      if(POSTERS[j]) rows[j].style.setProperty('--poster','url("'+POSTERS[j]+'")');
    }
    if(POSTERS[0]&&cur<0){ setPoster(0) }
  }
  function setPoster(i){
    if(!poster)return;
    if(POSTERS[i]) poster.style.backgroundImage='url("'+POSTERS[i]+'")';
    poster.classList.add('has');
  }
  function collect(i){
    var raw=window.BODA_V?window.BODA_V[i+1]:null;
    if(!raw)return null;
    if(raw.indexOf('data:')!==0) raw='data:video/mp4;base64,'+raw;
    VIDS[i]=raw; return raw;
  }
  function loadClip(i,done){
    if(pending[i]){ pending[i].push(done); return }
    pending[i]=[done];
    var seq=['a','b','c'], n=0;
    (function next(){
      if(n>=seq.length){ var cbs=pending[i]||[]; pending[i]=null; collect(i); cbs.forEach(function(f){try{f()}catch(e){}}); return }
      var sc=document.createElement('script');
      sc.src='../raneem/v'+(i+1)+seq[n]+'.js';
      sc.onload=function(){ n++; next() };
      sc.onerror=function(){ n++; next() };
      document.body.appendChild(sc);
    })();
  }
  function anyPlaying(){ for(var k=0;k<players.length;k++){ if(players[k]&&!players[k].paused)return true } return false }
  function tap(i){
    setPoster(i);
    if(VIDS[i]){ play(i); return }
    if(hint)hint.textContent='بيتحمّل…';
    loadClip(i,function(){
      if(hint)hint.textContent='';
      if(VIDS[i])play(i);
      else if(hint)hint.textContent='المقطع مش راضي يفتح… جرّبي تاني';
    });
  }
  function play(i){
    for(var k=0;k<players.length;k++){ if(players[k]&&k!==i){ try{players[k].pause()}catch(e){} } }
    if(!el){
      el=document.createElement('video');
      el.setAttribute('playsinline',''); el.setAttribute('webkit-playsinline','');
      el.playsInline=true; el.controls=true; el.preload='metadata';
      el.className='kcin-video';
      screenEl.appendChild(el);
      screenEl.classList.add('playing');
      el.addEventListener('play',function(){ try{SONG.pause()}catch(e){} });
      el.addEventListener('pause',function(){ if(!anyPlaying()&&!muted)playSong() });
      el.addEventListener('ended',function(){ if(!anyPlaying()&&!muted)playSong() });
    }
    if(POSTERS[i])el.poster=POSTERS[i];
    el.src=VIDS[i];
    players[i]=el;
    [].forEach.call(rows,function(r,k){ r.classList.toggle('on',k===i) });
    try{ var p=el.play(); if(p&&p.catch)p.catch(function(){}) }catch(e){}
  }
  if(playBtn)playBtn.addEventListener('click',function(){
    if(el&&el.src){ if(el.paused){ try{el.play()}catch(e){} } else { try{el.pause()}catch(e){} } }
    else tap(cur<0?0:cur);
  });
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      for(var k=0;k<es.length;k++) if(es[k].isIntersecting){
        io.disconnect();
        var sc=document.createElement('script'); sc.src='../raneem/posters.js';
        sc.onload=paintPosters; sc.onerror=function(){};
        document.body.appendChild(sc);
        return;
      }
    },{rootMargin:'700px 0px'});
    io.observe(screenEl);
  }
})();

/* ---------- counter ---------- */
(function(){
  var start=new Date(2026,6,27,0,0,0);
  function tick(){
    var s=Math.floor(Math.max(0,Date.now()-start.getTime())/1000);
    var d=$('cDays'),h=$('cHours'),m=$('cMins'),x=$('cSecs');
    if(d)d.textContent=ar(Math.floor(s/86400));
    if(h)h.textContent=ar(Math.floor(s%86400/3600));
    if(m)m.textContent=ar(Math.floor(s%3600/60));
    if(x)x.textContent=ar(s%60);
  }
  tick(); setInterval(tick,1000);
})();

/* ---------- memory cards / hidden notes / promises ---------- */
(function(){
  var MEM=[
    ['أول صوت','قعدت أعيد المقطع وأنا بضحك لوحدي في الأوضة، ومحدش فاهم أنا بضحك على إيه.'],
    ['«كلت؟»','أول سؤال في اليوم. قبل أي حاجة، وقبل أي كلام. من يومها وأنا بفكر فيكي وقت الأكل.'],
    ['٢٧ / ٧','غمزة شات، ساعتين كلام، وطلعت منها وأنا مش عارف أقول إيه.'],
    ['ضحكتك','بتيجي في نص الجملة وبتخربها، وأنا بحبها أكتر من الجملة.'],
    ['الغياب','بحسب الثواني، وبفتح الشات كل شوية زي حد لسه بيعرفك.'],
    ['البيت','مش مكان… إنتي الحاجة اللي بحس إني فيها أمان.']
  ];
  var w=$('mems');
  if(w)MEM.forEach(function(m,i){
    var d=document.createElement('div');
    d.className='kmem';
    d.innerHTML='<div class="inner"><div class="face f"><div class="n">'+ar2(i+1)+'</div><div class="t">'+m[0]+'</div></div>'+
                '<div class="face b"><div class="b">'+m[1]+'</div></div></div>';
    d.addEventListener('click',function(){ d.classList.toggle('open') });
    w.appendChild(d);
  });

  var HID=[
    ['لو كنت عارف إننا هنكمل، كنت بدأت أتكلم بدري','دخلت غمزة شات مش متوقع حاجة، وطلعت منها وإحنا لسه بنتكلم. لو كنت عارف إنك هتبقي إنتي، كنت بدأت من أول يوم.'],
    ['أنا بخاف من حاجة واحدة','إنك تصحي يوم وتحسي إنك لوحدك. عشان كده بكتب وبعمل وبفتكر… مش عشان أعمل حاجة كبيرة، عشان أعمل حاجة تفضل موجودة لما أنام.'],
    ['أنا محفظ الكلام اللي بتقوليه','حتى اللي بتقوليه وإنتي زهقانة أو مش مركزة. بحفظه، وبفكر فيه بعدين.'],
    ['اللي بتعمليه وأنتي مش واخدة بالك','لما بتسألي على حد غيرك، ولما بتفتكري حاجة صغيرة قلتهالي. ده اللي بيخليني مطمن.'],
    ['حاجة عمري ما قولتها','أنا بحس إني أقل من اللي تستاهليه، وبحاول كل يوم أوصل. عشان كده بعمل حاجات زي دي بإيدي.'],
    ['وعد صغير','أول ما أقدر أجي، هجيلك. مش هقولك «قريب»… هقولك يوم.']
  ];
  var hw=$('hid2');
  if(hw)HID.forEach(function(h){
    var d=document.createElement('div');
    d.className='khitem';
    d.innerHTML='<button><span class="q">'+h[0]+'</span><span class="plus">+</span></button><div class="a"><p>'+h[1]+'</p></div>';
    d.querySelector('button').addEventListener('click',function(){ d.classList.toggle('open') });
    hw.appendChild(d);
  });

  var P=['هفضل أسأل عليكي الأول، قبل أي حد وقبل أي حاجة.',
         'مش هخليكي تحسي إنك لوحدك في أي حاجة، حتى لو بعيد.',
         'لو زعلتك، هعتذر قبل ما تنامي… ومش هنام أنا كمان.',
         'هفضل أعملك حاجات صغيرة زي دي، طول ما أنا عارف أعملك.',
         'هفضل أقولك إني بحبك، حتى لو قلتلك امبارح.'];
  var pw=$('proms'), n=0;
  if(pw)P.forEach(function(t){
    var d=document.createElement('div');
    d.className='kprom-item';
    d.innerHTML='<span class="dot">♥</span><span class="t">'+t+'</span>';
    d.addEventListener('click',function(){
      if(d.classList.contains('done'))return;
      d.classList.add('done'); n++;
      var note=$('pnote');
      if(note&&n===P.length) note.classList.add('on');
    });
    pw.appendChild(d);
  });
})();

/* ---------- finale ---------- */
(function(){
  var b=$('revealBtn');
  if(b)b.addEventListener('click',function(){
    var s=$('surprise'); if(s)s.classList.add('on');
    b.style.opacity=.3; b.style.pointerEvents='none';
    if(navigator.vibrate)try{navigator.vibrate([14,50,14])}catch(e){}
  });
})();
