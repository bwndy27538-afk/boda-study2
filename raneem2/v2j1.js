window.__dw=document.write;document.write=function(){};
document.write=window.__dw;

/* ============================================================
   0. helpers
   ============================================================ */
var $=function(id){return document.getElementById(id)};
var AR=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function ar(n){return String(n).replace(/[0-9]/g,function(d){return AR[+d]})}
function ar2(n){return (n<10?'٠':'')+ar(n)}

/* photo sources: a manifest of URLs wins, else the local photo files */
var M=window.PHOTOS_MANIFEST||null;
var LOCAL=window.PHOTOS||[];
function fromManifest(key){
  if(!M||!M[key])return [];
  var v=M[key];
  return Array.isArray(v)?v.slice():[v];
}
var IMG_FLIP  = fromManifest('flip').length?fromManifest('flip'):LOCAL.slice(0,4);
var IMG_GAL   = fromManifest('gallery').length?fromManifest('gallery'):LOCAL.slice(4,8);
var IMG_HERO  = fromManifest('hero').length?fromManifest('hero')[0]:(IMG_FLIP[0]||'');
var IMG_BDAY  = fromManifest('birthday');
var IMG_SLEEP = fromManifest('asleep').length?fromManifest('asleep')[0]:'';

/* ============================================================
   1. music
   ============================================================ */
var SONG=new Audio('../rav/song.mp3');SONG.loop=true;SONG.preload='auto';SONG.volume=.8;
var songReady=false,muted=false;
SONG.addEventListener('canplaythrough',function(){songReady=true});
SONG.addEventListener('error',function(){songReady=true});
try{SONG.load()}catch(e){}
setTimeout(function(){songReady=true},9000);
function playSong(){try{var p=SONG.play();if(p&&p.catch)p.catch(function(){})}catch(e){}}
$('mute').onclick=function(){
  if(muted){SONG.muted=false;muted=false;$('mute').textContent='🔊'}
  else{SONG.muted=true;muted=true;$('mute').textContent='🔇'}
};

/* ============================================================
   2. loader
   ============================================================ */
(function(){
  var bar=$('bar'),pc=$('pc'),t0=performance.now(),p=0,iv,done=false,fontsOk=false;
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){fontsOk=true})}else{fontsOk=true}
  function tick(){
    var el=(performance.now()-t0)/1000, target=Math.min(100,el/2.4*100);
    if(!songReady)target=Math.min(target,92);
    if(!fontsOk)target=Math.min(target,88);
    p+=(target-p)*.17+.6; if(p>target)p=target;
    bar.style.width=p+'%'; pc.textContent=ar(Math.floor(p))+'٪';
    if(p>=99&&songReady&&fontsOk){clearInterval(iv);bar.style.width='100%';pc.textContent='١٠٠٪';setTimeout(finish,480)}
  }
  function finish(){
    if(done)return; done=true; clearInterval(iv);
    $('sLoad').classList.add('hide');
    setTimeout(function(){$('sLoad').classList.add('gone');startFlip()},950);
  }
  $('skipLoad').onclick=finish;
  iv=setInterval(tick,90);
  setTimeout(function(){songReady=true;fontsOk=true},9500);
})();

/* ============================================================
   3. photo flip (kept sequence)
   ============================================================ */
var flipDone=false;
function startFlip(){
  if(flipDone)return; flipDone=true;
  var scr=$('sFlip'); scr.classList.remove('gone');
  requestAnimationFrame(function(){scr.classList.remove('hide')});
  var stage=$('flipStage'),cards=[],i=0,pool=IMG_FLIP.slice(0,4);
  for(var k=0;k<pool.length;k++){
    var d=document.createElement('div');
    d.className='fcard'; d.style.backgroundImage='url("'+pool[k]+'")';
    stage.appendChild(d); cards.push(d);
  }
  var cnt=$('flipCount');
  function step(){
    if(i>0&&cards[i-1])cards[i-1].className='fcard past';
    if(i>=cards.length){
      setTimeout(function(){$('flipLine').textContent='خليكي فاكرة الوش ده';setTimeout(openGate,1400)},900);
      return;
    }
    cards[i].className='fcard on';
    cnt.textContent=ar2(i+1)+' / '+ar2(cards.length);
    i++; setTimeout(step,i===1?1700:2500);
  }
  setTimeout(step,320);
}

/* ============================================================
   4. gate
   ============================================================ */
var unlocked=false;
function openGate(){
  if(unlocked)return;
  var s=$('sGate'); s.classList.remove('gone');
  $('sFlip').classList.add('hide');
  setTimeout(function(){$('sFlip').classList.add('gone')},950);
  requestAnimationFrame(function(){s.classList.remove('hide')});
  setTimeout(function(){try{$('pw').focus()}catch(e){}},800);
}
var tries=0;
function norm(v){
  return v.replace(/[٠-٩]/g,function(d){return String(AR.indexOf(d))})
          .replace(/[^0-9a-zA-Z\u0600-\u06FF]/g,'').toLowerCase();
}
function okPw(v){
  var n=norm(v);
  if(['2772026','27072026','277','27726','2707','27720'].indexOf(n)>=0)return true;
  if(['raneem','رنيم','رنيمحبيبتي','بحبك','حبيبتي'].indexOf(n)>=0)return true;
  return false;
}
function tryPw(){
  if(okPw($('pw').value)){
    unlocked=true;
    $('hint').textContent='صح… أهلاً بيكي';
    $('sGate').classList.add('hide');
    setTimeout(function(){$('sGate').classList.add('gone');enterWorld()},900);
  }else{
    tries++;
    $('hint').textContent=tries>=1?'السر هو ٢٧ / ٧… أول يوم اتكلمنا فيه':'جرّبي تاني يا قمر';
    var inp=$('pw'); inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake');
  }
}
$('go').onclick=tryPw;
$('pw').addEventListener('keydown',function(e){if(e.key==='Enter')tryPw()});

/* ============================================================
   5. enter the world
   ============================================================ */
var worldOn=false;
function enterWorld(){
  if(worldOn)return; worldOn=true;
  playSong();
  document.body.classList.remove('locked');
  $('book').classList.add('on');
  $('mute').classList.add('show');
  $('progress').classList.add('show');
  setTimeout(function(){window.scrollTo(0,0)},40);
  if(window.__init3D)window.__init3D();
}

/* ============================================================
   6. counter
   ============================================================ */
(function(){
  var start=new Date(2026,6,27,0,0,0);
  function tick(){
    var d=Math.max(0,Date.now()-start.getTime()),s=Math.floor(d/1000);
    $('cDays').textContent=ar(Math.floor(s/86400));
    $('cHours').textContent=ar(Math.floor(s%86400/3600));
    $('cMins').textContent=ar(Math.floor(s%3600/60));
    $('cSecs').textContent=ar(s%60);
  }
  tick(); setInterval(tick,1000);
})();

/* ============================================================
   7. memory cards / hidden notes / promises
   ============================================================ */
(function(){
  var MEM=[
    ['أول صوت','أول مرة سمعت صوتك','قعدت أعيد المقطع وأنا بضحك لوحدي، ومحدش فاهم أنا بضحك على إيه.'],
    ['كلت؟','أول سؤال في اليوم','قبل أي حاجة، وقبل أي كلام… «كلت؟». من يومها وأنا بفكر فيكي وقت الأكل.'],
    ['٢٧ / ٧','اليوم اللي بدأنا فيه','غمزة شات، ساعتين كلام، وطلعت منها وأنا مش عارف أقول إيه.'],
    ['ضحكتك','في نص الجملة','بتخرب الجملة، وأنا بحبها أكتر من الجملة نفسها.'],
    ['الصبر','لما تغيبي','بحسب الثواني، وبفتح الشات كل شوية زي حد لسه بيعرفك.'],
    ['البيت','إنتي البيت','مش مكان… إنتي الحاجة اللي بحس إني فيها أمان.']
  ];
  var w=$('mems');
  MEM.forEach(function(m,i){
    var d=document.createElement('div');
    d.className='mem';
    d.innerHTML='<div class="inner"><div class="face front"><div class="n">'+ar2(i+1)+'</div><div class="t">'+m[0]+'</div></div>'+
                '<div class="face back"><div class="b">'+m[2]+'</div></div></div>';
    d.onclick=function(){d.classList.toggle('open')};
    w.appendChild(d);
  });

  var HID=[
    ['لو كنت عارف إننا هنكمل، كنت بدأت أتكلم بدري','كنت داخل غمزة شات مش متوقع حاجة، وطلعت منها وإحنا لسه بنتكلم. لو كنت عارف إنك هتبقي إنتي، كنت بدأت أتكلم من أول يوم بدري.'],
    ['أنا بخاف من حاجة واحدة','إنك تصحى يوم وتحس إنك لوحدك. عشان كده بكتب وبعمل وبفتكر… مش عشان أعمل حاجة كبيرة، عشان أعمل حاجة تفضل موجودة لما أنام.'],
    ['أنا محفظ الكلام اللي بتقوليه','حتى اللي بتقوليه وإنتي زهقانة أو مش مركزة. بحفظه، وبفكر فيه بعدين.'],
    ['اللي بتعمليه وأنتي مش واخدة بالك','لما بتسألي على حد غيرك، ولما بتفتكري حاجة صغيرة قلتهالي. ده اللي بيخليني مطمن.'],
    ['حاجة عمري ما قولتها','أنا بحس إني أقل من اللي تستاهليه، وبحاول كل يوم أوصل. عشان كده بعمل حاجات زي دي بإيدي — عشان أحس إني عملت حاجة تستاهليها.'],
    ['وعد صغير','أول ما أقدر أجي، هجيلك. مش هقولك «قريب»… هقولك يوم.']
  ];
  var hw=$('hid');
  HID.forEach(function(h){
    var d=document.createElement('div');
    d.className='hitem';
    d.innerHTML='<button><span class="q">'+h[0]+'</span><span class="plus">+</span></button><div class="a"><p>'+h[1]+'</p></div>';
    d.querySelector('button').onclick=function(){d.classList.toggle('open')};
    hw.appendChild(d);
  });

  var P=['هفضل أسأل عليكي الأول، قبل أي حد وقبل أي حاجة.',
         'مش هخليكي تحسي إنك لوحدك في أي حاجة، حتى لو بعيد.',
         'لو زعلتك، هعتذر قبل ما تنامي… ومش هنام أنا كمان.',
         'هفضل أعملك حاجات صغيرة زي دي، طول ما أنا عارف أعملك.',
         'هفضل أقولك إني بحبك، حتى لو قلتلك امبارح.'];
  var pw=$('proms'),n=0;
  P.forEach(function(t){
    var d=document.createElement('div');
    d.className='prom';
    d.innerHTML='<span class="dot">♥</span><span class="t">'+t+'</span>';
    d.onclick=function(){
      if(d.classList.contains('done'))return;
      d.classList.add('done'); n++;
      if(n===P.length)$('pnote').classList.add('on');
    };
    pw.appendChild(d);
  });
})();

/* ============================================================
   8. reveal on scroll + progress bar
   ============================================================ */
(function(){
  var els=document.querySelectorAll('.reveal');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}});
    },{threshold:.16});
    els.forEach(function(e){io.observe(e)});
  }else{els.forEach(function(e){e.classList.add('in')})}
  window.addEventListener('scroll',function(){
    var h=document.documentElement.scrollHeight-window.innerHeight;
    var pct=h>0?Math.min(100,window.scrollY/h*100):0;
    $('progress').style.width=pct+'%';
  },{passive:true});
})();

/* ============================================================
   9. finale
   ============================================================ */
$('revealBtn').onclick=function(){
  $('surprise').classList.add('on');
  this.style.opacity=.35; this.style.pointerEvents='none';
  if(navigator.vibrate)try{navigator.vibrate([14,50,14])}catch(e){}
};
