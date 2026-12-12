/* ============================================================
   v4 — sound, the projector player, the gate, the footage
   ============================================================ */

/* ---------- the song ---------- */
var SONG=new Audio('../rav/song.mp3');
SONG.loop=true; SONG.preload='auto'; SONG.volume=.82;
var songReady=false, wantSong=false, muted=false;
SONG.addEventListener('canplaythrough',function(){songReady=true});
SONG.addEventListener('error',function(){songReady=true});
try{SONG.load()}catch(e){}
setTimeout(function(){songReady=true},9000);
function playSong(){
  wantSong=true;
  try{ var p=SONG.play(); if(p&&p.catch)p.catch(function(){}) }catch(e){}
}

/* ---------- projector player ---------- */
(function(){
  var dock=$('dock'), btn=$('dkBtn'), fill=$('dkFill'), bar=$('dkBar'), disc=$('dkDisc');
  var knob=$('dkKnob'), clock=$('dkTime');
  if(!dock||!btn)return;
  if(IMG_HERO) disc.style.backgroundImage='url("'+IMG_HERO+'")';
  function paint(){
    var playing=!SONG.paused;
    dock.classList.toggle('playing',playing);
  }
  btn.addEventListener('click',function(){
    if(SONG.paused) playSong(); else { try{SONG.pause()}catch(e){} }
    setTimeout(paint,60);
  });
  SONG.addEventListener('play',paint);
  SONG.addEventListener('pause',paint);
  function mmss(t){
    if(!isFinite(t)||t<0)t=0;
    var m=Math.floor(t/60), s=Math.floor(t%60);
    return ar(m)+':'+(s<10?'٠':'')+ar(s);
  }
  function paintAt(r){
    if(fill) fill.style.width=(r*100).toFixed(2)+'%';
    if(knob) knob.style.left=(r*100).toFixed(2)+'%';
    if(clock) clock.textContent=mmss(r*(SONG.duration||0));
  }
  SONG.addEventListener('timeupdate',function(){
    if(dragging)return;
    var d=SONG.duration||0;
    if(d>0) paintAt(SONG.currentTime/d);
  });
  SONG.addEventListener('loadedmetadata',function(){
    if(clock) clock.textContent=mmss(SONG.currentTime)+' / '+mmss(SONG.duration||0);
  });
  SONG.addEventListener('durationchange',function(){
    if(clock) clock.textContent=mmss(SONG.currentTime)+' / '+mmss(SONG.duration||0);
  });
  /* scrub: tap, or drag with a finger */
  var dragging=false, wasPlaying=false;
  function seekTo(clientX){
    if(!bar)return 0;
    var r=bar.getBoundingClientRect();
    var x=Math.max(0,Math.min(1,(clientX-r.left)/Math.max(1,r.width)));
    paintAt(x);
    if(SONG.duration) try{ SONG.currentTime=Math.max(0,Math.min(SONG.duration-.05,SONG.duration*x)) }catch(err){}
    return x;
  }
  if(bar){
    bar.addEventListener('pointerdown',function(e){
      dragging=true; wasPlaying=!SONG.paused;
      try{ bar.setPointerCapture(e.pointerId) }catch(err){}
      seekTo(e.clientX);
      if(clock&&SONG.duration) clock.textContent=mmss(SONG.currentTime)+' / '+mmss(SONG.duration);
      e.preventDefault();
    });
    bar.addEventListener('pointermove',function(e){
      if(!dragging)return;
      seekTo(e.clientX);
      e.preventDefault();
    });
    function endDrag(e){
      if(!dragging)return;
      dragging=false;
      seekTo(e.clientX);
      if(clock&&SONG.duration) clock.textContent=mmss(SONG.currentTime)+' / '+mmss(SONG.duration);
      if(wasPlaying) playSong();
    }
    bar.addEventListener('pointerup',endDrag);
    bar.addEventListener('pointercancel',function(){ dragging=false });
    bar.addEventListener('lostpointercapture',function(){ dragging=false });
  }
  window.__dockPaint=paint;
})();
function dockShow(on){
  var d=$('dock');
  if(d){ d.classList.toggle('on',!!on) }
}

/* ---------- loader ---------- */
var loadDone=false;
(function(){
  var fill=$('ldrFill'), t0=performance.now();
  var iv=setInterval(function(){
    var el=(performance.now()-t0)/1000;
    var p=Math.min(100,el/2.1*100);
    if(!songReady) p=Math.min(p,90);
    if(fill) fill.style.width=p+'%';
    if(p>=100){ clearInterval(iv); setTimeout(finishLoad,420) }
  },70);
  var sk=$('skipLoad');
  if(sk) sk.addEventListener('click',finishLoad);
})();
function finishLoad(){
  if(loadDone)return; loadDone=true;
  var s=$('sLoad');
  if(s){ s.classList.add('gone'); setTimeout(function(){ s.style.display='none' },900) }
  setTimeout(function(){
    var g=$('sGate'); if(g) g.classList.remove('gone');
  },420);
}

/* ---------- the gate ---------- */
(function(){
  var pw=$('pw'), go=$('go'), hint=$('hint');
  if(!pw||!go)return;
  var OK=['27/7','٢٧/٧','27-7','٢٧-٧','27.7','٢٧.٧','raneem','رانيم','رنيم','27/07','٢٧/٠٧'];
  function norm(v){
    return String(v||'').replace(/[\u0660-\u0669]/g,function(d){return String(d.charCodeAt(0)-0x0660)})
      .replace(/\s+/g,'').replace(/[\\\/\.\-ـ]/g,'/').toLowerCase();
  }
  function tryOpen(){
    var v=norm(pw.value);
    var ok=OK.some(function(k){ return norm(k)===v });
    if(ok){
      var g=$('sGate');
      if(g){ g.classList.add('gone'); setTimeout(function(){ g.style.display='none' },900) }
      document.body.classList.remove('locked');
      try{ window.scrollTo(0,0) }catch(e){}
      if(window.__film) window.__film.size();
      playSong();
      setTimeout(function(){ dockShow(true); if(window.__dockPaint)window.__dockPaint() },900);
      if(window.__loadPosters) setTimeout(window.__loadPosters,1200);
    }else{
      if(hint) hint.textContent='مش ده… جرّبي تاني';
      var f=pw.parentNode;
      if(f){ f.classList.remove('gt-shake'); void f.offsetWidth; f.classList.add('gt-shake') }
      pw.value='';
    }
  }
  go.addEventListener('click',tryOpen);
  pw.addEventListener('keydown',function(e){ if(e.key==='Enter') tryOpen() });
  pw.addEventListener('input',function(){ if(hint) hint.textContent='' });
})();

/* ---------- the footage ---------- */
(function(){
  var wraps=[].slice.call(document.querySelectorAll('.vwrap'));
  if(!wraps.length)return;
  var TITLES=['١','٢','٣','٤','٥','٦'];
  var VIDS={}, pending={}, el=null, curWrap=null, curIdx=0, posterLoaded=false;

  function posterFor(i){ return (window.BODA_POSTERS&&window.BODA_POSTERS[i])?window.BODA_POSTERS[i]:'' }

  window.__loadPosters=function(){
    if(posterLoaded)return; posterLoaded=true;
    var sc=document.createElement('script');
    sc.src='../raneem/posters.js';
    sc.onload=function(){
      wraps.forEach(function(w,i){
        var p=posterFor(i); if(!p)return;
        var pe=w.querySelector('.vposter'); if(pe) pe.style.backgroundImage='url("'+p+'")';
        w.dataset.poster='1';
      });
      [].slice.call(document.querySelectorAll('.vbg')).forEach(function(b){
        var p=posterFor((+b.getAttribute('data-vbg'))-1);
        if(p) b.style.backgroundImage='url("'+p+'")';
      });
    };
    document.body.appendChild(sc);
  };

  function collect(i){
    var raw=window.BODA_V?window.BODA_V[i+1]:null;
    if(!raw)return null;
    if(raw.indexOf('data:')!==0) raw='data:video/mp4;base64,'+raw;
    VIDS[i]=raw; return raw;
  }
  function loadClip(i,done){
    if(VIDS[i]){ done(); return }
    if(pending[i]){ pending[i].push(done); return }
    pending[i]=[done];
    var seq=['a','b','c'], n=0;
    (function next(){
      if(n>=seq.length){
        var cbs=pending[i]||[]; pending[i]=null; collect(i);
        cbs.forEach(function(f){try{f()}catch(e){}});
        return;
      }
      var sc=document.createElement('script');
      sc.src='../raneem/v'+(i+1)+seq[n]+'.js';
      sc.onload=function(){ n++; next() };
      sc.onerror=function(){ n++; next() };
      document.body.appendChild(sc);
    })();
  }

  function stopOther(){
    if(el&&!el.paused){ try{el.pause()}catch(e){} }
  }
  function play(i,wrap){
    curIdx=i; curWrap=wrap;
    var p=posterFor(i);
    if(!el){
      el=document.createElement('video');
      el.setAttribute('playsinline',''); el.setAttribute('webkit-playsinline','');
      el.playsInline=true; el.controls=true; el.preload='metadata';
      el.addEventListener('play',function(){
        wrap.classList.add('playing');
        try{ if(!SONG.paused){ SONG.pause(); el.dataset.ducked='1' } }catch(e){}
      });
      el.addEventListener('pause',function(){
        if(curWrap) curWrap.classList.remove('playing');
        if(el.dataset.ducked==='1'){ el.dataset.ducked='0'; if(wantSong) playSong() }
      });
      el.addEventListener('ended',function(){
        if(curWrap) curWrap.classList.remove('playing');
        if(wantSong) playSong();
      });
    }
    if(p) el.poster=p;
    el.src=VIDS[i];
    wrap.appendChild(el);
    try{ var pr=el.play(); if(pr&&pr.catch)pr.catch(function(){}) }catch(e){}
  }

  wraps.forEach(function(w,i){
    var btn=w.querySelector('.vplay');
    if(btn) btn.addEventListener('click',function(ev){
      ev.stopPropagation();
      if(VIDS[i]){ play(i,w); return }
      var tag=w.querySelector('.vtag');
      if(tag) tag.textContent='بيتحمّل…';
      loadClip(i,function(){
        if(tag) tag.textContent='مقطع '+TITLES[i];
        if(VIDS[i]) play(i,w);
        else if(tag) tag.textContent='المقطع مش راضي يفتح';
      });
    });
  });

  /* keep only one clip playing as the film moves */
  window.addEventListener('scroll',function(){
    if(!el||el.paused)return;
    var r=el.getBoundingClientRect();
    if(r.bottom<40||r.top>window.innerHeight-40){ try{el.pause()}catch(e){} }
  },{passive:true});
})();

/* ---------- install ---------- */
(function(){
  var box=$('inst'), btn=$('instBtn'), ok=$('instOk'), p=$('instP'), steps=$('instSteps');
  if(!box||!btn)return;
  var ua=navigator.userAgent||'';
  var iOS=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var android=/Android/i.test(ua);
  var standalone=window.navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);

  if(standalone){
    if(p) p.textContent='هي متثبتة عندك خلاص. افتحيها من الشاشة الرئيسية.';
    if(steps) steps.textContent='';
  }else if(iOS){
    if(p) p.textContent='افتحي الصفحة من سفاري، وبعدين من زرار المشاركة اختاري «إضافة إلى الشاشة الرئيسية».';
    if(steps) steps.textContent='زرار المشاركة تحت… وبعدين «إضافة إلى الشاشة الرئيسية»';
  }else if(android){
    if(p) p.textContent='من كروم: دوسي على النقط التلاتة فوق، واختاري «إضافة إلى الشاشة الرئيسية».';
    if(steps) steps.textContent='النقط التلاتة فوق… وبعدين «إضافة إلى الشاشة الرئيسية»';
  }else{
    if(p) p.textContent='من المتصفح: زوّديها على الشاشة الرئيسية أو المفضلة.';
  }
  btn.addEventListener('click',function(){ box.classList.add('on') });
  if(ok) ok.addEventListener('click',function(){ box.classList.remove('on') });
  box.addEventListener('click',function(e){ if(e.target===box) box.classList.remove('on') });
})();
