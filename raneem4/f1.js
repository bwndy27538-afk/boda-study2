/* ============================================================
   v4 — the film engine: scroll is the timeline
   ============================================================ */
var $=function(id){return document.getElementById(id)};
var AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function ar(n){return String(n).replace(/[0-9]/g,function(d){return AR[+d]})}
function clamp01(v){return v<0?0:(v>1?1:v)}
function smooth01(v){v=clamp01(v);return v*v*(3-2*v)}
function lerp(a,b,t){return a+(b-a)*t}

/* ---------- photographs from the manifest ---------- */
var M=window.PHOTOS_MANIFEST||null;
function fm(k){ if(!M||!M[k])return []; var v=M[k]; return Array.isArray(v)?v.slice():[v] }
var IMG_GAL=fm('gallery'), IMG_HERO=fm('hero').length?fm('hero')[0]:(IMG_GAL[0]||'');
var IMG_ASLEEP=fm('asleep').length?fm('asleep')[0]:'';

(function(){
  var els=[].slice.call(document.querySelectorAll('[data-ph]'));
  els.forEach(function(el){
    var spec=(el.getAttribute('data-ph')||'').split(':'), src='';
    if(spec[0]==='hero') src=IMG_HERO;
    else if(spec[0]==='asleep') src=IMG_ASLEEP;
    else if(spec[0]==='gallery') src=IMG_GAL[+spec[1]||0]||'';
    if(!src) src=IMG_GAL[0]||IMG_HERO;
    if(src) el.style.backgroundImage='url("'+src+'")';
    el.style.backgroundPosition='50% '+(el.classList.contains('xs')?'24%':'18%');
  });
})();

/* ---------- split lines into reveal units ---------- */
function splitLine(el){
  if(el.getAttribute('data-split'))return;
  el.setAttribute('data-split','1');
  var txt=(el.textContent||'').trim();
  if(!txt)return;
  el.textContent='';
  txt.split(/\s+/).forEach(function(w){
    var s=document.createElement('span');
    s.className='w'; s.textContent=w;
    el.appendChild(s);
    el.appendChild(document.createTextNode(' '));
  });
}
(function(){
  [].slice.call(document.querySelectorAll('.ln')).forEach(splitLine);
  [].slice.call(document.querySelectorAll('.lt,.dt,.fin-name,.ttl-name')).forEach(function(el){
    if(!el.querySelector('.w')){
      var s=document.createElement('span'); s.className='w'; s.textContent=el.textContent.trim();
      el.textContent=''; el.appendChild(s);
    }
  });
})();

/* ---------- the timeline ---------- */
(function(){
  var stage=$('stage'), track=$('track');
  if(!stage||!track)return;
  var items=[].slice.call(stage.querySelectorAll('.sc')).map(function(el){
    return {
      el:el,
      a:parseFloat(el.getAttribute('data-in'))||0,
      b:parseFloat(el.getAttribute('data-out'))||1,
      camType:el.getAttribute('data-cam')||'push',
      cam:el.querySelector('.cam'),
      lyrs:[].slice.call(el.querySelectorAll('[data-depth]')).map(function(l){
        return {el:l,d:parseFloat(l.getAttribute('data-depth'))||.5,last:1e9};
      }),
      words:[].slice.call(el.querySelectorAll('.w')).map(function(w){return {el:w,last:-1}}),
      stills:[].slice.call(el.querySelectorAll('.still')).map(function(s){return {el:s,last:''}}),
      frames:[].slice.call(el.querySelectorAll('.vwrap')).map(function(f){return {el:f,last:-1}}),
      on:false
    };
  });
  var N=items.length||15;
  var vh=window.innerHeight, scrollMax=1, raf=0, target=0, cur=0, dirty=true;

  function size(){
    vh=window.innerHeight;
    var total=Math.round(vh*(N*1.9));
    track.style.height=total+'px';
    scrollMax=Math.max(1,total-vh);
    target=clamp01(window.pageYOffset/scrollMax);
    dirty=true; kick();
  }

  function camTransform(it,e){
    var s=1,y=0,x=0,rot=0;
    switch(it.camType){
      case 'pull':      s=lerp(1.17,1.02,e); y=lerp(0,-1.5,e); break;
      case 'drift':     s=lerp(1.06,1.12,e); x=lerp(3.4,-3.4,e); break;
      case 'drift-r':   s=lerp(1.06,1.12,e); x=lerp(-3.4,3.4,e); break;
      case 'rise':      s=lerp(1.05,1.1,e);  y=lerp(2.6,-2.6,e); break;
      case 'slowpush':  s=lerp(1.02,1.09,e); y=lerp(1,-1,e); break;
      default:          s=lerp(1.04,1.14,e); y=lerp(1.4,-1.4,e); break;
    }
    return 'translate3d('+x.toFixed(2)+'%,'+y.toFixed(2)+'%,0) scale('+s.toFixed(4)+') rotate('+rot.toFixed(2)+'deg)';
  }

  function draw(p){
    for(var i=0;i<items.length;i++){
      var it=items[i];
      var span=Math.max(.0001,it.b-it.a);
      var t=(p-it.a)/span;
      if(t<-.3||t>1.3){
        if(it.on){ it.el.classList.remove('on'); it.el.style.opacity='0'; it.on=false }
        continue;
      }
      if(!it.on){ it.el.classList.add('on'); it.on=true }
      var fade=Math.min(clamp01(t/0.15),clamp01((1-t)/0.15));
      it.el.style.opacity=fade.toFixed(3);
      var e=smooth01(t);
      if(it.cam) it.cam.style.transform=camTransform(it,e);

      /* parallax layers */
      for(var j=0;j<it.lyrs.length;j++){
        var L=it.lyrs[j];
        var ty=(e-.5)*L.d*-9;
        var tx=(e-.5)*L.d*5;
        if(Math.abs(ty-L.last)>0.02){
          L.el.style.transform='translate3d('+tx.toFixed(2)+'vh,'+ty.toFixed(2)+'vh,0) rotate(var(--rot,0deg))';
          L.last=ty;
        }
      }

      /* words */
      var tp=clamp01((t-0.12)/0.5);
      var nw=it.words.length;
      for(var k=0;k<nw;k++){
        var W=it.words[k];
        var st=nw>1?(k/(nw-1))*0.62:0;
        var wp=clamp01((tp-st)/0.34);
        if(Math.abs(wp-W.last)>0.012){
          W.el.style.opacity=wp.toFixed(3);
          W.el.style.transform='translate3d(0,'+((1-wp)*16).toFixed(1)+'px,0)';
          W.el.style.filter=wp>0.985?'none':'blur('+((1-wp)*5).toFixed(1)+'px)';
          W.last=wp;
        }
      }

      /* photographs develop */
      for(var m=0;m<it.stills.length;m++){
        var S=it.stills[m];
        var d=smooth01(t/0.42);
        var key=d.toFixed(2);
        if(key!==S.last){
          var isFade=S.el.classList.contains('fade');
          S.el.style.opacity=isFade?'':String(0.06+0.94*d);
          if(!isFade){
            S.el.style.filter='brightness('+(1.7-0.54*d).toFixed(3)+') contrast('+(0.66+0.36*d).toFixed(3)+
              ') saturate('+(0.3+0.72*d).toFixed(3)+') blur('+((1-d)*6).toFixed(2)+'px)';
          }
          S.last=key;
        }
      }

      /* video frame expands then contracts */
      for(var v=0;v<it.frames.length;v++){
        var F=it.frames[v];
        var ex=smooth01((t-0.06)/0.34)*(1-smooth01((t-0.86)/0.14));
        var sc=1.03+0.09*ex;
        if(Math.abs(sc-F.last)>0.002){
          F.el.style.transform='scale('+sc.toFixed(3)+')';
          F.last=sc;
        }
      }
    }

    /* letterbox */
    var bh;
    if(p<0.05) bh=lerp(34,4.5,smooth01(p/0.05));
    else if(p>0.982) bh=lerp(4.5,34,smooth01((p-0.982)/0.018));
    else bh=4.5;
    var T=$('barT'), B=$('barB');
    if(T)T.style.height=bh.toFixed(2)+'%';
    if(B)B.style.height=bh.toFixed(2)+'%';
  }

  function kick(){
    if(raf)return;
    raf=requestAnimationFrame(loop);
  }
  function loop(){
    raf=0;
    var d=target-cur;
    if(Math.abs(d)<0.0004) cur=target;
    else cur+=d*0.14;
    draw(cur);
    if(Math.abs(target-cur)>0.0004) kick();
  }

  window.addEventListener('scroll',function(){
    target=clamp01(window.pageYOffset/scrollMax);
    kick();
  },{passive:true});
  window.addEventListener('resize',function(){ size() },{passive:true});
  window.addEventListener('orientationchange',function(){ setTimeout(size,260) });

  window.__film={ set:function(v){ target=clamp01(v); cur=target; draw(cur) }, size:size,
    progress:function(){return cur} };
  size();
  draw(target);
})();
