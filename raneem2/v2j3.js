/* ================= v3 extras ================= */
(function(){
  var ua=navigator.userAgent||'';
  var ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var android=/Android/i.test(ua);
  document.body.classList.add(ios?'ios':(android?'android':'otheros'));
})();

/* ---- install: android apk button, iOS auto overlay ---- */
(function(){
  var APK_URL="https://drive.google.com/file/d/12LMYddSzzGc9n8IAA1nhoz8KIeVdgAX1/view";
  var b=$('apkBtn'); if(b){b.href=APK_URL;b.target='_blank';b.rel='noopener'}
  var ov=$('iosOverlay'), done=$('ioDone'), ph=$('ioPhoto');
  if(ph&&IMG_GAL.length)ph.style.backgroundImage='url("'+IMG_GAL[1%IMG_GAL.length]+'")';
  var KEY='boda_ios_install_v1';
  function standalone(){
    return (window.navigator.standalone===true)||
           (window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
  }
  function isIOS(){
    var ua=navigator.userAgent||'';
    return /iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  }
  function dismissed(){ try{return localStorage.getItem(KEY)==='1'}catch(e){return false} }
  function show(){
    if(!ov||standalone())return;
    ov.classList.add('on'); ov.setAttribute('aria-hidden','false');
    document.body.style.overflow='hidden';
  }
  function hide(){
    if(!ov)return;
    ov.classList.remove('on'); ov.setAttribute('aria-hidden','true');
    document.body.style.overflow='';
    try{localStorage.setItem(KEY,'1')}catch(e){}
  }
  if(done)done.onclick=hide;
  var ih=$('iosHow'), oh=$('otherHow');
  if(ih)ih.onclick=function(e){e.preventDefault();show()};
  if(oh)oh.onclick=function(e){e.preventDefault();show()};
  /* appears by itself a little after the gate, once */
  var tries=0;
  var t=setInterval(function(){
    tries++;
    var book=$('book');
    var entered=book&&book.classList.contains('on');
    if(entered||tries>60){
      clearInterval(t);
      if(!isIOS()||dismissed()||standalone())return;
      setTimeout(show,2200);
    }
  },500);
})();

/* ---- scratch card ---- */
(function(){
  var box=$('scratch'), cv=$('scratchCv'); if(!box||!cv)return;
  var under=$('scratchUnder');
  if(IMG_GAL.length)under.style.backgroundImage='url("'+IMG_GAL[4%IMG_GAL.length]+'")';
  var ctx=cv.getContext('2d'), done=false, cleared=0, cells={};
  function paint(){
    var w=box.clientWidth||320, h=box.clientHeight||420;
    cv.width=w; cv.height=h;
    var g=ctx.createLinearGradient(0,0,w,h);
    g.addColorStop(0,'#e8b64c'); g.addColorStop(.45,'#ffd98a'); g.addColorStop(1,'#b8862f');
    ctx.fillStyle=g; ctx.fillRect(0,0,w,h);
    ctx.fillStyle='rgba(8,32,43,.55)'; ctx.font='600 15px Cairo,sans-serif'; ctx.textAlign='center';
    ctx.fillText('امسحي هنا',w/2,h/2);
    ctx.font='11px Cairo,sans-serif'; ctx.fillText('بإيدك… على راحتك',w/2,h/2+22);
    ctx.globalCompositeOperation='destination-out';
  }
  paint();
  window.addEventListener('resize',function(){ if(!done){cleared=0;cells={};paint()} });
  function erase(x,y){
    ctx.beginPath(); ctx.arc(x,y,26,0,7); ctx.fill();
    var k=Math.floor(x/26)+':'+Math.floor(y/26);
    if(!cells[k]){cells[k]=1;cleared++;
      if(cleared>Math.max(14,(cv.width/26)*(cv.height/26)*.42)){
        done=true; box.classList.add('done');
        ctx.clearRect(0,0,cv.width,cv.height);
        setTimeout(function(){cv.style.transition='opacity 1s';cv.style.opacity='0'},120);
      }
    }
  }
  function pos(e){
    var r=cv.getBoundingClientRect();
    var t=(e.touches&&e.touches[0])||e;
    return [t.clientX-r.left,t.clientY-r.top];
  }
  var drawing=false;
  cv.addEventListener('pointerdown',function(e){drawing=true;var p=pos(e);erase(p[0],p[1])});
  cv.addEventListener('pointermove',function(e){if(!drawing)return;var p=pos(e);erase(p[0],p[1])});
  window.addEventListener('pointerup',function(){drawing=false});
  cv.addEventListener('touchstart',function(e){var p=pos(e);erase(p[0],p[1])},{passive:true});
})();

/* ---- quiz ---- */
(function(){
  var w=$('quiz'); if(!w)return;
  var Q=[
    ['فين اتكلمنا أول مرة؟',['غمزة شات','انستجرام','في المدرسة'],0,'غمزة شات… ٢٧ / ٧، وأنا لسه فاكر أول رسالة.'],
    ['يومنا إحنا إمتى؟',['١٢ / ١٢','١ / ١','٢٥ / ١٢'],0,'١٢ / ١٢… اليوم اللي بقى بينا.'],
    ['أول كلمة بقولها في اليوم؟',['صباح الخير','كلت؟','إنتي فين'],1,'«كلت؟» — قبل أي كلام، وقبل أي حاجة.'],
    ['التاريخ اللي بدأنا فيه؟',['٢٧ / ٧','١ / ٨','٧ / ٢'],0,'٢٧ / ٧… اليوم اللي غيّر كل حاجة.']
  ];
  Q.forEach(function(q,i){
    var d=document.createElement('div'); d.className='qcard';
    var html='<div class="q">'+ar2(i+1)+'. '+q[0]+'</div>';
    q[1].forEach(function(opt,j){ html+='<button data-i="'+j+'">'+opt+'</button>' });
    html+='<div class="fb"></div>';
    d.innerHTML=html;
    d.querySelectorAll('button').forEach(function(b){
      b.onclick=function(){
        var j=+b.getAttribute('data-i');
        if(j===q[2]){b.classList.add('ok');d.querySelector('.fb').textContent=q[3];
          d.querySelectorAll('button').forEach(function(x){x.disabled=true})}
        else{b.classList.add('no');d.querySelector('.fb').textContent='لأ… فكري تاني يا قمر'}
      };
    });
    w.appendChild(d);
  });
})();

/* ---- typewriter ---- */
(function(){
  var box=$('typebox'); if(!box)return;
  var text='أنا مش عارف أوعدك بحياة مفيهاش تعب. بس أوعدك إني أفضل حد تسندي عليه في التعب، وأول حد يفرح لفرحك. ولو الدنيا بعدتنا شوية، فالوقت ده مش هيفصلنا… ده بس هيخليني أستنى أحسن.';
  var started=false;
  function start(){
    if(started)return; started=true;
    var i=0, span=document.createElement('span'), cur=document.createElement('span');
    cur.className='cur'; box.appendChild(span); box.appendChild(cur);
    var t=setInterval(function(){
      span.textContent=text.slice(0,++i);
      if(i>=text.length){clearInterval(t);cur.style.display='none'}
    },55);
  }
  if('IntersectionObserver' in window){
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)start()})},{threshold:.35}).observe(box);
  }else start();
})();
/* ============================================================
   toys: memory box, bottle, slot, hear, meter, star, jar, sos,
         firsts, map, guestbook, countdown, last letter
   ============================================================ */
(function(){
  function typer(el,txt,sp){
    if(!el)return;
    el.textContent=''; var i=0; clearInterval(el._t);
    el._t=setInterval(function(){ el.textContent=txt.slice(0,++i); if(i>=txt.length)clearInterval(el._t) },sp||26);
  }
  function pick(a){ return a[Math.floor(Math.random()*a.length)] }
  function uniq(a,n){ var c=a.slice(),o=[]; while(o.length<n&&c.length){ o.push(c.splice(Math.floor(Math.random()*c.length),1)[0]) } return o }

  /* 1. memory box */
  var mems=[
    'أول مرة شوفت اسمك على الشاشة وقعدت أقول الاسم بصوت واطي.',
    'المرة اللي ضحكتي فيها وقعدت أنا أضحك لوحدي على التليفون.',
    'أول مرة سمعت صوتك، وحسيت إن الدنيا قربت.',
    'اليوم اللي قررنا فيه إن ١٢/١٢ يبقى يومنا إحنا.',
    'كل مرة بتقولي «خلاص» وأنا بضحك وأنا عارف إنك مش زعلانة.',
    'أول مرة قلتلك إني بحبك وكنت مرتبك أكتر منك.'
  ];
  var mb=$('memBox'), mbt=$('memBoxTxt'), mi=0;
  if(mb) mb.addEventListener('click',function(){
    mb.classList.add('open');
    typer(mbt, mems[mi%mems.length], 20); mi++;
  });

  /* 2. bottle */
  var bottle=$('bottle'), bottleTxt=$('bottleTxt');
  var letters=[
    'لو الزجاجة دي وصلتك، يبقى البحر مش أطول من اللي بينا. أنا هنا، وبستنى اليوم اللي أشوفك فيه.',
    'كتبت رسالة طويلة وقطّعتها، وسيبت جملة واحدة: إنتي أحسن حاجة حصلتلي.',
    'الرسالة دي مش عشان أقول كلام حلو، عشان أقول إني بفكر فيكي في أوقات مش متوقعة.'
  ];
  if(bottle) bottle.addEventListener('click',function(){
    bottle.classList.add('open');
    typer(bottleTxt, pick(letters), 22);
  });

  /* 3. slot machine */
  var w1=['ضحكتك','عيونك','صوتك','قلبك','طيبتك'], w2=['بتنوّر','بتطيّر','بتدفّي','بتظبّط','بتغيّر'], w3=['يومي','الدنيا','قلبي','الصبح','كل حاجة'];
  var slotBtn=$('slotBtn'), slotOut=$('slotOut'), slotBusy=false;
  window.__slotDone=function(a,b,c){
    slotBusy=false;
    slotOut.textContent='«'+a+' '+b+' '+c+'» — وأقدر أقول أحلى من كده كمان.';
  };
  if(slotBtn) slotBtn.addEventListener('click',function(){
    if(slotBusy)return; slotBusy=true;
    slotOut.textContent='بتلف…';
    var a=pick(w1),b=pick(w2),c=pick(w3);
    if(window.__toy3d&&window.__toy3d.slot){ window.__toy3d.slot.spin([a,b,c],[w1,w2,w3]) }
    else setTimeout(function(){ window.__slotDone(a,b,c) },1100);
  });

  /* 4. tap to hear */
  var hearOut=$('hearOut'), hearBtn=$('hearBtn');
  var words=[
    'إنتي مش حاجة بحلم بيها، إنتي الحاجة اللي اتحققت وأنا مش مستوعب.',
    'لو رجع بيا الزمن، هختار نفس الاسم ونفس اليوم.',
    'أنا مبسوط إنك إنتي اللي بتضحكي الضحكة دي، مش حد تاني.',
    'كل يوم بعد ما نتكلم بحس إن في حاجة ناقصة، وده لأنك مش جنبي.',
    'أنا بحبك في الحلو، وبحاول أكون محترم في الوحش.',
    'لو الدنيا طلبت مني حاجة واحدة، هطلب إنك تفضلي مبسوطة.'
  ];
  if(hearBtn) hearBtn.addEventListener('click',function(){ typer(hearOut, pick(words), 24) });

  /* 5. love-o-meter */
  var mr=$('meterRange'), mv=$('meterVal'), mt=$('meterTxt');
  if(mr){
    function meterUpd(){
      var v=+mr.value;
      mv.textContent=ar2(v)+'٪';
      if(v<30) mt.textContent='المؤشر لسه في الأول… كمّلي.';
      else if(v<70) mt.textContent='شكلنا داخلين على حاجة كبيرة.';
      else if(v<100) mt.textContent='قرّبتي… شدّي لآخر المؤشر.';
      else mt.textContent='المؤشر كسر… لأني مش عارف أوقف عند رقم.';
    }
    mr.addEventListener('input',meterUpd); meterUpd();
  }

  /* 6. star */
  var starTxt=$('starTxt');
  var starLines=['النجمة دي اسمها رنيم، وأنا أول واحد سجّلها.','لو بصيتي للسما بالليل، واحدة منهم بس بتعرف ضحكتك.','النجمة دي هتفضل في مكانها مهما بعدنا.','كل نجمة في السما عايزة تبقي اسمها حاجة حلوة زيك.','النجمة دي مش صغيرة، إنتي بس بعيدة.'];
  window.__starTap=function(i){ typer(starTxt, starLines[((i%5)+5)%5], 24) };

  /* 6b. little house */
  var houseTxt=$('houseTxt'), houseN=0;
  var houseLines=[
    'نوّرتِ البيت من أول مرة، وأنا لسه بجهزه.',
    'الشباك ده هيفضل مفتوح على الطريق اللي جاي من عندك.',
    'أنا مش بحلم ببيت كبير… بحلم بحد يستناني فيه.'
  ];
  window.__houseTap=function(on){
    if(!houseTxt)return;
    if(on){ typer(houseTxt, houseLines[houseN%houseLines.length], 22); houseN++ }
    else typer(houseTxt, 'طب ليه طفيتيه… سيبيه منوّر.', 20);
  };

  /* 6c. notebook */
  window.__bookPage=function(n,total){
    var t=$('bookTxt'); if(!t)return;
    typer(t,'صفحة '+ar2(n)+' من '+ar2(total)+'… كمّلي.',18);
  };

  /* 6d. music box */
  window.__musicTap=function(open){
    var t=$('musicTxt'); if(!t)return;
    typer(t,open?'اتفتحت… والأغنية دي هي اللي بتفضل في وداني.':'قفلتيها… بس الأغنية مش بتقفل.',22);
  };

  /* 7. promise jar */
  var jarBtn=$('jarBtn'), jarTxt=$('jarTxt');
  var promises=[
    'أوعدك مسمعش صوتي عليكي، ولا أخلّي زعلك يكمل لبكرة.',
    'أوعدك أقولك الحقيقة حتى لو كانت وحشة.',
    'أوعدك مش أسيبك وإنتي محتاجة حد يسمعك.',
    'أوعدك أفضل أختارك كل يوم، مش بس أول يوم.',
    'أوعدك مخلّيش المسافة تكون حجة.',
    'أوعدك أفتكر ١٢/١٢ حتى لو الدنيا زحمتني.'
  ];
  var jp=[];
  if(jarBtn) jarBtn.addEventListener('click',function(){
    if(!jp.length) jp=uniq(promises,promises.length);
    typer(jarTxt, jp.pop(), 22);
  });

  /* 8. emergency button */
  var sosBtn=$('sosBtn'), sosTxt=$('sosTxt'), sosN=0;
  var sosLines=[
    'أنا هنا. خدي نفس، وأنا مستني تحكيلي.',
    'مش لازم تعملي حساب أي حاجة دلوقتي. أنا معاكي.',
    'لو مش قادرة تتكلمي، اقعدي ساكتة وأنا هفضل موجود.',
    'زعلك مش بيبعّدني، هو بيقرّبني.',
    'أنا آسف لو كنت السبب. وأنا موجود لو مش أنا السبب.'
  ];
  if(sosBtn) sosBtn.addEventListener('click',function(){
    typer(sosTxt, sosLines[sosN%sosLines.length], 24); sosN++;
  });

  /* 9. firsts */
  var firstsEl=$('firsts'), firstTxt=$('firstTxt');
  var firsts=[
    ['أول كلام','أول مرة كتبتلك وكنت بمسح الرسالة عشر مرات قبل ما أبعتها.'],
    ['أول صوت','أول مرة سمعت صوتك، وقعدت أعيده في دماغي بعد ما قفلنا.'],
    ['أول ضحكة','أول ضحكة ضحكتيها من قلبي، عرفت إن الوش ده هيفضل في دماغي.'],
    ['أول يومنا','يوم ما قلنا ١٢/١٢ يومنا إحنا، والدنيا بقى ليها تاريخ.'],
    ['أول غياب','أول مرة غبتي فيها، حسيت إن اليوم أطول من اللازم.'],
    ['أول مرة قلت','أول مرة قلتلك بحبك، وكنت بترعش وأنا بكتبها.']
  ];
  if(firstsEl){
    firsts.forEach(function(f,i){
      var c=document.createElement('div'); c.className='fchip'; c.textContent=f[0];
      c.addEventListener('click',function(){
        var all=firstsEl.querySelectorAll('.fchip');
        for(var k=0;k<all.length;k++) all[k].classList.remove('on');
        c.classList.add('on'); typer(firstTxt, f[1], 22);
      });
      firstsEl.appendChild(c);
    });
  }

  /* 10. map */
  var mapWrap=$('mapWrap'), mapTxt=$('mapTxt'), mapN=0;
  var mapLines=[
    'القلب بيقطع المسافة دي كل يوم، ومش بيشتكي.',
    'بحسبها بالساعات: من هنا لهناك بحر وصحرا، وبينا كلام كتير.',
    'لو المسافة كانت بتقيس الحب، كانت كسرت من زمان.'
  ];
  if(mapWrap) mapWrap.addEventListener('click',function(){
    mapWrap.classList.toggle('go');
    if(window.__toy3d&&window.__toy3d.map) window.__toy3d.map.fly();
    typer(mapTxt, mapLines[mapN%mapLines.length], 22); mapN++;
  });

  /* 11. guestbook */
  var GBK='boda_gb_v1', gbIn=$('gbIn'), gbSave=$('gbSave'), gbList=$('gbList');
  function gbRender(){
    if(!gbList)return;
    var a=[]; try{a=JSON.parse(localStorage.getItem(GBK)||'[]')}catch(e){}
    gbList.innerHTML='';
    a.slice().reverse().forEach(function(x){
      var d=document.createElement('div'); d.className='gb-item'; d.textContent=x.t;
      var sp=document.createElement('span'); sp.className='gb-date'; sp.textContent=x.d;
      d.appendChild(sp); gbList.appendChild(d);
    });
  }
  if(gbSave){
    gbRender();
    gbSave.addEventListener('click',function(){
      var v=(gbIn.value||'').trim(); if(!v)return;
      var a=[]; try{a=JSON.parse(localStorage.getItem(GBK)||'[]')}catch(e){}
      a.push({t:v,d:new Date().toLocaleDateString('ar-EG')});
      try{localStorage.setItem(GBK,JSON.stringify(a.slice(-40)))}catch(e){}
      gbIn.value=''; gbRender();
    });
  }

  /* 12. countdown to the next 12/12 */
  var cdD=$('cdD');
  if(cdD){
    var cdTxt=$('cdTxt');
    function next1212(){
      var now=new Date(), y=now.getFullYear(), t=new Date(y,11,12,0,0,0,0);
      if(t<=now) t=new Date(y+1,11,12,0,0,0,0);
      return t;
    }
    function tickCd(){
      var now=new Date(), d=next1212()-now; if(d<0)d=0;
      var s=Math.floor(d/1000);
      cdD.textContent=ar2(Math.floor(s/86400));
      $('cdH').textContent=ar2(Math.floor(s%86400/3600));
      $('cdM').textContent=ar2(Math.floor(s%3600/60));
      $('cdS').textContent=ar2(s%60);
      if(cdTxt && !cdTxt.textContent){
        var isToday=(now.getMonth()===11&&now.getDate()===12);
        cdTxt.textContent=isToday?'النهاردة ١٢/١٢… كل سنة وأنتي اليوم ده كله.':'بعد كده يبدأ العد من الأول، وأنا هفضل أعدّ معاكي.';
      }
    }
    tickCd(); setInterval(tickCd,1000);
  }

  /* 13. last letter, typed when it comes into view */
  var lastTxt=$('lastTxt');
  var lastLetter='رنيم… لو وصلتي لحد هنا يبقى قريتي كل حاجة كتبتها. أنا مش شاطر في الكلام زي ما إنتي فاكرة، بس أنا شاطر إني أفكر فيكي كل يوم. إنتي اللي خليتي الأيام العادية تبقى ليها طعم، واللي خلاني أستنى بكرة. كل حاجة في الصفحة دي عملتها عشان لما تفتحيها تحسي إن في حد بيفكر فيكي بجدول. وأنا مش هطلب منك حاجة، غير إنك تفضلي مبسوطة، وإنك تفتكري إن في واحد اسمه عبد الرحمن بيعتبرك أحسن حاجة حصلتله.';
  if(lastTxt && 'IntersectionObserver' in window){
    var ioLast=new IntersectionObserver(function(es){
      for(var i=0;i<es.length;i++){
        if(es[i].isIntersecting){ ioLast.disconnect(); typer(lastTxt, lastLetter, 34); return }
      }
    },{rootMargin:'-60px 0px'});
    ioLast.observe(lastTxt);
  }
})();



/* ============ v2 interactions ============ */
(function(){
  var q=function(id){return document.getElementById(id)};

  /* day counter since 27/7/2026 */
  function days(){
    var start=new Date(2026,6,27,0,0,0), now=new Date();
    var d=Math.floor((now-start)/86400000);
    return d>0?d:0;
  }
  var dn=q('dayNum');
  if(dn){
    var target=days(), shown=0;
    var iv=setInterval(function(){
      shown+=Math.max(1,Math.ceil(target/38));
      if(shown>=target){shown=target;clearInterval(iv)}
      dn.textContent=ar2(shown);
    },26);
    var ds=q('daySub');
    if(ds)ds.textContent='و'+ar2(target)+' يوم كل واحد فيهم كان ليكي';
  }

  /* bucket list */
  var items=['نقعد على البحر لآخر الليل','نروح مكان منعرفهوش مع بعض','نتخانق على آخر قطعة شوكولاتة',
    'نصوّر صورة وحشة ونضحك عليها سنة','نعمل عشا مع بعض في مطبخ صغير','نسمع الأغنية دي في نفس المكان',
    'نقعد ساكتين ومش محتاجين كلام'];
  var bw=q('bucket'), note=q('bucketNote');
  function paintNote(){
    if(!bw)return;
    var n=bw.querySelectorAll('.v2bitem.done').length;
    if(note)note.textContent=ar2(n)+' من '+ar2(items.length)+(n===items.length?' — كلهم خلصوا ♥':'');
  }
  if(bw){
    var saved={};
    try{saved=JSON.parse(localStorage.getItem('v2_bucket')||'{}')}catch(e){saved={}}
    items.forEach(function(t,i){
      var d=document.createElement('div');
      d.className='v2bitem'+(saved[i]?' done':'');
      d.innerHTML='<i>✓</i><span></span>';
      d.querySelector('span').textContent=t;
      d.addEventListener('click',function(){
        d.classList.toggle('done');
        try{
          var m={};
          [].forEach.call(bw.querySelectorAll('.v2bitem'),function(el,k){m[k]=el.classList.contains('done')});
          localStorage.setItem('v2_bucket',JSON.stringify(m));
        }catch(e){}
        paintNote();
      });
      bw.appendChild(d);
    });
    paintNote();
  }

  /* tape player */
  var tape=q('tape'), tt=q('tapeTxt'), playing=false;
  if(tape){
    tape.addEventListener('click',function(){
      playing=!playing;
      tape.classList.toggle('playing',playing);
      try{
        if(playing){ SONG.muted=false; muted=false; var mb=q('mute'); if(mb)mb.textContent='🔊'; SONG.play(); }
        else SONG.pause();
      }catch(e){}
      if(tt)typer(tt,playing?'شغّال… اسمعيه للآخر.':'وقفناه… بس هو في دماغي شغّال.',22);
    });
  }

  /* polaroid wall */
  var wall=q('wall');
  if(wall){
    var caps=['أول صورة بغتها لي','يوم ما ضحكنا كتير','الصورة اللي مش عايزة حد يشوفها','لما كنتي بعيدة'];
    var pool=(window.IMG_GAL&&IMG_GAL.length)?IMG_GAL:[];
    for(var i=0;i<4;i++){
      var u=pool[i%Math.max(1,pool.length)]||'';
      var d=document.createElement('div');
      d.className='v2pol';
      d.innerHTML='<div class="ph"></div><div class="t"></div>';
      if(u)d.querySelector('.ph').style.backgroundImage='url("'+u+'")';
      d.querySelector('.t').textContent=caps[i];
      d.style.setProperty('--r',(i%2?2.4:-2)+'deg');
      d.addEventListener('click',function(){
        var cur=this.style.getPropertyValue('--r');
        this.style.setProperty('--r',cur==='0deg'?'-2.4deg':'0deg');
      });
      wall.appendChild(d);
    }
  }

  /* Q&A */
  var qa=q('qa');
  if(qa){
    var pairs=[
      ['أول حاجة لاحظتها فيكي؟','ضحكتك. قبل أي حاجة. وقعدت أفكر إزاي حد يضحك بالشكل ده.'],
      ['إمتى حسّيت إن الموضوع جد؟','لما لقيت نفسي بحكيلك حاجات مش بحكيها لحد، وانا مرتاح.'],
      ['أصعب حاجة في المسافة؟','إن الواحد بيحتاج حاجة صغيرة، ومش لاقيها غير عندك، ومش قادر يوصلها.'],
      ['إيه أكتر حاجة بتخاف منها؟','إنك تزهقي من الانتظار. وانا مش بحب أفكر في كده.'],
      ['لو حاجة واحدة تتغير؟','إنك تكوني جنبي دلوقتي، وأنا أقفل التليفون.']
    ];
    pairs.forEach(function(p){
      var d=document.createElement('div');
      d.className='v2q';
      d.innerHTML='<button><b>+</b><span></span></button><div class="a"><p></p></div>';
      d.querySelector('button span').textContent=p[0];
      d.querySelector('.a p').textContent=p[1];
      d.querySelector('button').addEventListener('click',function(){
        var open=d.classList.contains('open');
        [].forEach.call(qa.querySelectorAll('.v2q'),function(x){x.classList.remove('open')});
        if(!open)d.classList.add('open');
      });
      qa.appendChild(d);
    });
  }
})();
