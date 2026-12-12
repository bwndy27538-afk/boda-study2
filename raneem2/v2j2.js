/* ============================================================
   3D ENGINE — real WebGL scenes (three.js)
   ============================================================ */
    /* videos: each clip is embedded as three base64 parts (v<n>a/b/c.js), loaded on tap */
    try{
    /* videos: each clip is embedded as three base64 parts (v<n>a/b/c.js) and is fetched only when its card is tapped */
    (function(){
      var grid=$('vgrid'); if(!grid)return;
      var CAPS=['أول فيديو ليكي عندي','الضحكة دي','صوتك','لحظة حلوة','من غير ما تعرفي','بحب أشوفك'];
      var N=6, cards=[], players=[], VIDS=[], POSTERS=[], pending={};
      for(var i=0;i<N;i++){
        (function(idx){
          var c=document.createElement('div'); c.className='vgcard';
          var num=document.createElement('div'); num.className='vgnum'; num.textContent='فيديو '+ar2(idx+1); c.appendChild(num);
          var pb=document.createElement('div'); pb.className='vgplay'; pb.textContent='▶'; c.appendChild(pb);
          var cap=document.createElement('div'); cap.className='vgcap'; cap.textContent=CAPS[idx]||('فيديو '+ar2(idx+1)); c.appendChild(cap);
          c.addEventListener('click',function(){ tap(idx) });
          grid.appendChild(c); cards[idx]=c;
        })(i);
      }
      function anyPlaying(){
        for(var k=0;k<players.length;k++){ if(players[k]&&!players[k].paused) return true }
        return false;
      }
      function paintPosters(){
        if(window.BODA_POSTERS) POSTERS=window.BODA_POSTERS;
        for(var j=0;j<cards.length;j++){ if(POSTERS[j]) cards[j].style.backgroundImage='url("'+POSTERS[j]+'")' }
      }
      function collect(i){
        var raw=window.BODA_V?window.BODA_V[i+1]:null;
        if(!raw)return null;
        if(raw.indexOf('data:')!==0) raw='data:video/mp4;base64,'+raw;
        VIDS[i]=raw; return raw;
      }
      function loadClip(i,done){
        if(pending[i])return;
        pending[i]={cbs:[done]};
        var seq=['a','b','c'], n=0;
        function nextPart(){
          if(n>=seq.length){ var st=pending[i]; pending[i]=null; collect(i); st.cbs.forEach(function(f){try{f()}catch(e){}}); return }
          var sc=document.createElement('script');
          sc.src='v'+(i+1)+seq[n]+'.js';
          sc.onload=function(){ n++; nextPart() };
          sc.onerror=function(){ n++; nextPart() };
          document.body.appendChild(sc);
        }
        nextPart();
      }
      function busy(card,on){
        var t=card.querySelector('.vgnum');
        if(t) t.textContent = on ? 'بيتحمّل…' : ('فيديو '+ar2(Array.prototype.indexOf.call(cards,card)+1));
      }
      function tap(i){
        var src=VIDS[i]||collect(i);
        if(src){ play(i); return }
        busy(cards[i],true);
        loadClip(i,function(){ busy(cards[i],false); if(VIDS[i]) play(i) });
      }
      function play(i){
        for(var k=0;k<players.length;k++){ if(players[k]&&k!==i){ try{players[k].pause()}catch(e){} } }
        var v=players[i];
        if(!v){
          v=document.createElement('video');
          v.setAttribute('playsinline',''); v.setAttribute('webkit-playsinline','');
          v.playsInline=true; v.controls=true; v.preload='metadata';
          if(POSTERS[i]) v.poster=POSTERS[i];
          v.src=VIDS[i];
          v.style.cssText='width:100%;display:block;background:#000;max-height:70vh;border-radius:18px';
          var card=cards[i];
          var pb=card.querySelector('.vgplay'); if(pb&&pb.parentNode)pb.parentNode.removeChild(pb);
          card.style.backgroundImage='none'; card.style.aspectRatio='auto'; card.style.cursor='default';
          card.style.gridColumn='1 / -1';
          card.appendChild(v);
          players[i]=v;
          v.addEventListener('play',function(){
            try{SONG.pause()}catch(e){}
            for(var k=0;k<players.length;k++){ if(players[k]&&players[k]!==v&&!players[k].paused){try{players[k].pause()}catch(e){}} }
          });
          v.addEventListener('pause',function(){ if(!anyPlaying()&&!muted)playSong() });
          v.addEventListener('ended',function(){ if(!anyPlaying()&&!muted)playSong() });
        }
        try{ var pr=v.play(); if(pr&&pr.catch)pr.catch(function(){}) }catch(e){}
      }
      if('IntersectionObserver' in window){
        var io=new IntersectionObserver(function(es){
          for(var k=0;k<es.length;k++){
            if(es[k].isIntersecting){
              io.disconnect();
              var sc=document.createElement('script'); sc.src='../raneem/posters.js'; sc.onload=paintPosters;
              document.body.appendChild(sc);
              return;
            }
          }
        },{rootMargin:'900px 0px'});
        io.observe($('vidSec')||grid);
      }
    })();
    }catch(e){}

  function fillPhotos(){
    var HERO_FIX='https://lh3.googleusercontent.com/d/19bG2rvwak5KCFZITc737DyKbLIpxzAPi=w1200';
    var heroSrc=HERO_FIX||IMG_HERO;
    if(heroSrc){var h=$('heroPhoto');if(h){h.style.backgroundImage='url("'+heroSrc+'")';h.classList.add('has');h.classList.add('contain');h.classList.remove('empty');h.textContent='';
      var hb=$('heroBack'); if(hb){ hb.style.backgroundImage='url("'+heroSrc+'")'; hb.classList.add('has') } }}
    var SLEEP_FIX='https://lh3.googleusercontent.com/d/10GgROUET_-uFc0YtRfyqGbBZOTrRcu65=w1200';
    var sleepSrc=SLEEP_FIX||IMG_SLEEP;
    if(sleepSrc){var sp=$('sleepPhoto');if(sp){sp.style.backgroundImage='url("'+sleepSrc+'")';sp.classList.add('has');sp.classList.add('contain');sp.classList.remove('empty');sp.textContent='';
      var sb=$('sleepBack'); if(sb){ sb.style.backgroundImage='url("'+sleepSrc+'")'; sb.classList.add('has') } }}
    if(IMG_BDAY.length){var bw=$('bdayWrap');if(bw){
      bw.innerHTML='';
      IMG_BDAY.forEach(function(u,i){
        var d=document.createElement('div');d.className='bcard b'+i;
        d.style.backgroundImage='url("'+u+'")'; bw.appendChild(d);
      });
    }}
  }

window.__init3D=function(){
  try{fillPhotos()}catch(e){}
  if(!window.THREE){document.body.classList.add('no3d');return}
  var T=THREE, DPR=Math.min(window.devicePixelRatio||1,2);
  var REDUCED=(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function mkRenderer(canvas,alpha){
    try{
      var r=new T.WebGLRenderer({canvas:canvas,antialias:true,alpha:!!alpha,powerPreference:'high-performance'});
      r.setPixelRatio(DPR); r.outputEncoding=T.sRGBEncoding;
      return r;
    }catch(e){
      try{ canvas.style.display='none'; if(canvas.parentNode)canvas.parentNode.classList.add('nogl') }catch(e2){}
      if(!document.body.classList.contains('no3d')&&document.querySelectorAll('canvas.t3d').length>2){
        try{ var pv=canvas.parentNode; if(pv&&pv.classList)pv.classList.add('nogl') }catch(e3){}
      } else { document.body.classList.add('no3d') }
      return null;
    }
  }
  function sizeTo(canvas,r,cam){
    var w=canvas.clientWidth||canvas.parentNode.clientWidth||360;
    var h=canvas.clientHeight||canvas.parentNode.clientHeight||360;
    r.setSize(w,h,false);
    cam.aspect=w/h; cam.updateProjectionMatrix();
    return {w:w,h:h};
  }
  function visible(el){var b=el.getBoundingClientRect();return b.bottom>-80&&b.top<window.innerHeight+80}
  /* ---------- 3D toys: memory chest, bottle, promise jar ---------- */
  (function(){
    var ENV=null;
    function envMap(renderer){
      if(ENV)return ENV;
      var c=document.createElement('canvas'); c.width=128; c.height=64;
      var x=c.getContext('2d');
      var g=x.createLinearGradient(0,0,0,64);
      g.addColorStop(0,'#12100a'); g.addColorStop(.45,'#08161d'); g.addColorStop(1,'#030a10');
      x.fillStyle=g; x.fillRect(0,0,128,64);
      x.fillStyle='rgba(255,214,150,.55)'; x.beginPath(); x.ellipse(38,13,16,5,0,0,6.3); x.fill();
      x.fillStyle='rgba(46,196,182,.25)'; x.beginPath(); x.ellipse(96,30,12,6,0,0,6.3); x.fill();
      var tex=new T.CanvasTexture(c);
      tex.mapping=T.EquirectangularReflectionMapping;
      try{
        var pm=new T.PMREMGenerator(renderer); pm.compileEquirectangularShader();
        ENV=pm.fromEquirectangular(tex).texture; pm.dispose();
      }catch(e){ ENV=tex }
      return ENV;
    }
    var LIVE3D=[], MAX3D=2;
    window.__live3d=function(){return LIVE3D.length};
    function world(canvasId, camZ, build, opts){
      opts=opts||{};
      var cv=document.getElementById(canvasId); if(!cv)return null;
      var host=cv.parentNode||cv;
      var api={}, inst=null, queued=[];
      function fresh(){
        var old=document.getElementById(canvasId); if(!old||!old.parentNode)return null;
        var n=old.cloneNode(false); old.parentNode.replaceChild(n,old); return n;
      }
      function kill(i){
        if(!i)return;
        i.live=false;
        if(i.raf){try{cancelAnimationFrame(i.raf)}catch(e){}}
        var k=LIVE3D.indexOf(i); if(k>=0)LIVE3D.splice(k,1);
        try{i.r.dispose()}catch(e){}
        try{i.r.forceContextLoss()}catch(e){}
        if(inst===i)inst=null;
      }
      function boot(){
        if(inst)return true;
        cv=fresh(); if(!cv)return false;
        var r=mkRenderer(cv,true); if(!r)return false;
        r.toneMapping=T.ACESFilmicToneMapping; r.toneMappingExposure=opts.exposure||.8;
        r.outputEncoding=T.sRGBEncoding;
        r.shadowMap.enabled=true; r.shadowMap.type=T.PCFSoftShadowMap;
        var env=envMap(r);
        var sc=new T.Scene();
        var cam=new T.PerspectiveCamera(34,1,.1,100); cam.position.set(0,.9,camZ); cam.lookAt(0,0,0);
        var root=new T.Group(); sc.add(root);
        sc.add(new T.HemisphereLight(0x8fc0d8,0x06141c,.22));
        var key=new T.DirectionalLight(0xffeccd,1.25); key.position.set(4,7,6); key.castShadow=true;
        key.shadow.mapSize.width=1024; key.shadow.mapSize.height=1024; key.shadow.radius=4;
        key.shadow.camera.near=1; key.shadow.camera.far=25; key.shadow.camera.left=-4; key.shadow.camera.right=4;
        key.shadow.camera.top=4; key.shadow.camera.bottom=-4; sc.add(key);
        var rim=new T.DirectionalLight(0x35c7bb,.62); rim.position.set(-6,3,-5); sc.add(rim);
        var glow=new T.PointLight(0xe8b64c,.45,9); glow.position.set(0,1.4,2.2); sc.add(glow);
        if(!opts.noGround){
          var ground=new T.Mesh(new T.CircleGeometry(3.2,48),new T.ShadowMaterial({opacity:.5}));
          ground.rotation.x=-Math.PI/2; ground.position.y=-1.02; ground.receiveShadow=true; sc.add(ground);
        }
        var built=null;
        try{ built=build(sc,root,cam,env)||{} }catch(e){ built={} }
        inst={r:r,sc:sc,cam:cam,glow:glow,built:built,raf:null,t0:performance.now(),live:true};
        LIVE3D.push(inst);
        while(LIVE3D.length>MAX3D) kill(LIVE3D[0]);
        sizeTo(cv,r,cam);
        (function frame(){
          if(!inst||!inst.live)return;
          inst.raf=requestAnimationFrame(frame);
          var t=(performance.now()-inst.t0)/1000;
          try{ if(inst.built.tick)inst.built.tick(t) }catch(e){}
          inst.glow.intensity=.38+Math.sin(t*1.6)*.12;
          try{ inst.r.render(inst.sc,inst.cam) }catch(e){}
        })();
        while(queued.length){ var q=queued.shift(); try{ if(inst.built[q[0]])inst.built[q[0]].apply(inst.built,q[1]) }catch(e){} }
        return true;
      }
      function stop(){ if(inst)kill(inst) }
      ['tick','fly','spin','toggle','flip','tap'].forEach(function(nm){
        api[nm]=function(){
          if(inst&&inst.built&&inst.built[nm])return inst.built[nm].apply(inst.built,arguments);
          var a=[].slice.call(arguments);
          if(!inst)boot();
          if(inst&&inst.built&&inst.built[nm])return inst.built[nm].apply(inst.built,a);
          queued.push([nm,a]);
        };
      });
      if('IntersectionObserver' in window){
        new IntersectionObserver(function(es){
          for(var i=0;i<es.length;i++){ if(es[i].isIntersecting)boot(); else stop() }
        },{rootMargin:'160px'}).observe(host);
      } else boot();
      window.addEventListener('resize',function(){ if(inst&&cv)sizeTo(cv,inst.r,inst.cam) });
      return api;
    }
    function roundedRect(w,h,r){
      var s=new T.Shape();
      s.moveTo(-w/2+r,-h/2);
      s.lineTo(w/2-r,-h/2); s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
      s.lineTo(w/2,h/2-r); s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
      s.lineTo(-w/2+r,h/2); s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
      s.lineTo(-w/2,-h/2+r); s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
      return s;
    }
    function bevelled(w,h,d,r){
      var geo=new T.ExtrudeGeometry(roundedRect(w,h,r),{depth:d,bevelEnabled:true,bevelSize:.045,bevelThickness:.045,bevelSegments:3,curveSegments:12});
      geo.center();
      return geo;
    }

    /* memory chest */
    world('boxCanvas',5.0,function(sc,root,cam,env){
      cam.position.set(0,1.5,4.2); cam.lookAt(0,-.14,0);
      var wood=new T.MeshStandardMaterial({color:0x040a14,roughness:.72,metalness:.02,envMap:env,envMapIntensity:.14,emissive:0x000000,emissiveIntensity:0});
      var brass=goldMat(env);
      var body=new T.Mesh(bevelled(2.0,.8,1.35,.06),wood);
      body.position.y=-.42; body.castShadow=true; body.receiveShadow=true; root.add(body);
      /* open rim: four walls above the body, leaving a real cavity */
      var wallMat=new T.MeshStandardMaterial({color:0x060e18,roughness:.78,metalness:.02,envMap:env,envMapIntensity:.12});
      var walls=[[0,.08,.63,1.9,.2,.09],[0,.08,-.63,1.9,.2,.09],[-.955,.08,0,.09,.2,1.35],[.955,.08,0,.09,.2,1.35]];
      for(var wi=0;wi<walls.length;wi++){
        var wq=walls[wi];
        var wm=new T.Mesh(new T.BoxGeometry(wq[3],wq[4],wq[5]),wallMat);
        wm.position.set(wq[0],wq[1],wq[2]); wm.castShadow=true; wm.receiveShadow=true; root.add(wm);
      }
      /* velvet tray with the keepsakes on it */
      var trayMat=new T.MeshStandardMaterial({color:0x120a10,roughness:.95,metalness:0,envMap:env,envMapIntensity:.1});
      var tray=new T.Mesh(bevelled(1.78,.16,1.13,.04),trayMat);
      tray.position.y=.05; tray.receiveShadow=true; root.add(tray);
      /* folded paper */
      var paperMat=new T.MeshStandardMaterial({color:0xf3e9d6,roughness:.92,metalness:0,envMap:env,envMapIntensity:.25});
      var note=new T.Mesh(bevelled(.56,.06,.4,.02),paperMat);
      note.position.set(-.42,.14,.06); note.rotation.y=.28; note.castShadow=true; root.add(note);
      var note2=new T.Mesh(bevelled(.38,.035,.27,.015),paperMat);
      note2.position.set(-.3,.19,.02); note2.rotation.y=-.15; note2.castShadow=true; root.add(note2);
      /* small brass key */
      var key=new T.Group(); key.position.set(.36,.17,-.2); key.rotation.y=-.5; key.scale.setScalar(1.25); root.add(key);
      var shaft=new T.Mesh(new T.CylinderGeometry(.018,.018,.34,10),brass);
      shaft.rotation.z=Math.PI/2; key.add(shaft);
      var bow=new T.Mesh(new T.TorusGeometry(.075,.018,8,20),brass);
      bow.position.x=-.2; key.add(bow);
      var t1=new T.Mesh(new T.BoxGeometry(.05,.02,.07),brass); t1.position.set(.14,-.03,0); key.add(t1);
      var t2=new T.Mesh(new T.BoxGeometry(.05,.02,.045),brass); t2.position.set(.06,-.03,0); key.add(t2);
      /* photo edge */
      var pc=document.createElement('canvas'); pc.width=128; pc.height=96;
      var px=pc.getContext('2d');
      var pg2=px.createLinearGradient(0,0,128,96);
      pg2.addColorStop(0,'#3a2b26'); pg2.addColorStop(.5,'#8a6a58'); pg2.addColorStop(1,'#241a18');
      px.fillStyle=pg2; px.fillRect(0,0,128,96);
      px.strokeStyle='#f7f2e8'; px.lineWidth=7; px.strokeRect(3.5,3.5,121,89);
      var photo=new T.Mesh(new T.BoxGeometry(.42,.014,.32),new T.MeshStandardMaterial({map:new T.CanvasTexture(pc),roughness:.6,metalness:0,envMap:env,envMapIntensity:.3}));
      photo.position.set(.18,.135,.3); photo.rotation.y=-.22; photo.castShadow=true; root.add(photo);
      var cavGlow=new T.PointLight(0xffcf7a,0,2.6); cavGlow.position.set(0,.5,.05); root.add(cavGlow);
      var hinge=new T.Group(); hinge.position.set(0,.2,-.66); root.add(hinge);
      var lid=new T.Mesh(bevelled(2.0,.2,1.35,.06),wood);
      lid.position.set(0,.1,.66); lid.castShadow=true; hinge.add(lid);
      var lidStrap=new T.Mesh(new T.BoxGeometry(.16,.06,1.4),brass);
      lidStrap.position.set(0,.21,.66); hinge.add(lidStrap);
      var lidEdge=new T.Mesh(new T.BoxGeometry(2.04,.05,1.39),brass);
      lidEdge.position.set(0,.01,.66); hinge.add(lidEdge);
      var band1=new T.Mesh(new T.BoxGeometry(2.06,.07,1.41),brass); band1.position.y=-.79; root.add(band1);
      var rim=[[0,.1,.69,2.08,.07,.07],[0,.1,-.69,2.08,.07,.07],[-.99,.1,0,.07,.07,1.45],[.99,.1,0,.07,.07,1.45]];
      for(var ri=0;ri<rim.length;ri++){
        var rq=rim[ri];
        var rm=new T.Mesh(new T.BoxGeometry(rq[3],rq[4],rq[5]),brass);
        rm.position.set(rq[0],rq[1],rq[2]); rm.castShadow=true; root.add(rm);
      }
      var bracket=new T.BoxGeometry(.13,.13,.13);
      [[-.98,-.8,.66],[.98,-.8,.66],[-.98,-.8,-.66],[.98,-.8,-.66],[-.98,.15,.66],[.98,.15,.66],[-.98,.15,-.66],[.98,.15,-.66]].forEach(function(q){
        var m=new T.Mesh(bracket,brass); m.position.set(q[0],q[1],q[2]); m.castShadow=true; root.add(m);
      });
      var plate=new T.Mesh(bevelled(.26,.3,.06,.03),brass); plate.position.set(0,-.32,.68); plate.castShadow=true; root.add(plate);
      var keyhole=new T.Mesh(new T.CylinderGeometry(.035,.035,.06,12),new T.MeshStandardMaterial({color:0x1a1208,roughness:.9}));
      keyhole.rotation.x=Math.PI/2; keyhole.position.set(0,-.3,.73); root.add(keyhole);
      var plateHalo=halo(.5,.16); plateHalo.position.set(0,-.32,.8); root.add(plateHalo);
      var open=false, target=0;
      var cv=$('boxCanvas');
      if(cv)cv.addEventListener('click',function(){ open=!open; target=open?-1.75:0; var el=$('memBox'); if(el)el.click() });
      var y0=0;
      return { tick:function(t){
        hinge.rotation.x += (target-hinge.rotation.x)*.11;
        cavGlow.intensity=Math.max(0,-hinge.rotation.x)*.55;
        root.rotation.y = Math.sin(t*.35)*.22;
        root.position.y = Math.sin(t*.9)*.03;
      } };
    });

    /* bottle */
    world('bottleCanvas',4.6,function(sc,root,cam,env){
      var pts=[];
      var prof=[[0,-1.15],[.44,-1.12],[.5,-.95],[.5,.1],[.46,.42],[.22,.68],[.2,1.02],[.23,1.08],[0,1.08]];
      prof.forEach(function(p){ pts.push(new T.Vector2(p[0],p[1])) });
      var glass=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.19,roughness:.02,metalness:0,
        clearcoat:1,clearcoatRoughness:.04,envMap:env,envMapIntensity:2.9,side:T.DoubleSide});
      var bottle=new T.Mesh(new T.LatheGeometry(pts,72),glass); bottle.castShadow=true; root.add(bottle);
      var cork=new T.Mesh(new T.CylinderGeometry(.18,.2,.3,28),new T.MeshStandardMaterial({color:0xc08a3e,roughness:.85,metalness:.05,envMap:env,envMapIntensity:.5}));
      cork.position.y=1.18; cork.castShadow=true; root.add(cork);
      var paper=new T.Mesh(new T.CylinderGeometry(.11,.11,.78,20),new T.MeshStandardMaterial({color:0xf7f2e8,roughness:.95,metalness:0,envMap:env,envMapIntensity:.35}));
      paper.position.y=-.25; paper.rotation.z=.28; root.add(paper);
      var up=false, ty=1.18;
      var cv=$('bottleCanvas');
      if(cv)cv.addEventListener('click',function(){ up=!up; ty=up?1.52:1.18; var el=$('bottle'); if(el)el.click() });
      return { tick:function(t){
        cork.position.y += (ty-cork.position.y)*.1;
        cork.rotation.z = up?.4:0;
        root.rotation.y=Math.sin(t*.4)*.3;
        root.position.y=Math.sin(t*.8)*.04;
      } };
    });

    /* promise jar */
    world('jarCanvas',4.6,function(sc,root,cam,env){
      var glass=new T.MeshPhysicalMaterial({color:0xffffff,transparent:true,opacity:.15,roughness:.03,metalness:0,
        clearcoat:1,clearcoatRoughness:.05,envMap:env,envMapIntensity:2.5,side:T.DoubleSide});
      var jar=new T.Mesh(new T.CylinderGeometry(.64,.64,1.75,44,1,true),glass); jar.castShadow=true; root.add(jar);
      var base=new T.Mesh(new T.CylinderGeometry(.64,.64,.06,44),glass); base.position.y=-.88; root.add(base);
      var lid=new T.Mesh(new T.CylinderGeometry(.68,.68,.16,44),goldMat(env,{envMapIntensity:1.4}));
      lid.position.y=.94; lid.castShadow=true; root.add(lid);
      var knob=new T.Mesh(new T.SphereGeometry(.09,20,14),goldMat(env,{envMapIntensity:1.6}));
      knob.position.y=1.06; root.add(knob);
      var lidHalo=halo(1.5,.26); lidHalo.position.set(0,.98,0); root.add(lidHalo);
      var paperMat=new T.MeshStandardMaterial({color:0xf7f2e8,roughness:.95,metalness:0,envMap:env,envMapIntensity:.3});
      var papers=[];
      for(var i=0;i<8;i++){
        var pp=new T.Mesh(bevelled(.3,.12,.2,.03),paperMat);
        pp.position.set((Math.random()-.5)*.62,-.66+Math.random()*.95,(Math.random()-.5)*.62);
        pp.rotation.set(Math.random()*.6,Math.random()*3,Math.random()*.6);
        pp.castShadow=true; root.add(pp); papers.push(pp);
      }
      var cv2=$('jarCanvas'); if(cv2)cv2.addEventListener('click',function(){ var el=$('jar'); if(el)el.click() });
      return { tick:function(t){
        for(var i=0;i<papers.length;i++){ papers[i].rotation.y+=.005; papers[i].rotation.x+=.002 }
        root.rotation.y=Math.sin(t*.32)*.28;
        root.position.y=Math.sin(t*.75)*.035;
      } };
    });

    /* ---------- gold glow, star shape, small shared bits ---------- */
    var HALO=null;
    function haloTex(){
      if(HALO)return HALO;
      var c=document.createElement('canvas'); c.width=c.height=128;
      var x=c.getContext('2d');
      var g=x.createRadialGradient(64,64,0,64,64,64);
      g.addColorStop(0,'rgba(255,226,158,.95)');
      g.addColorStop(.28,'rgba(240,196,92,.45)');
      g.addColorStop(1,'rgba(232,182,76,0)');
      x.fillStyle=g; x.fillRect(0,0,128,128);
      HALO=new T.CanvasTexture(c); return HALO;
    }
    function halo(size,op){
      var s=new T.Sprite(new T.SpriteMaterial({map:haloTex(),transparent:true,opacity:op==null?.5:op,blending:T.AdditiveBlending,depthWrite:false}));
      s.scale.set(size,size,1); return s;
    }
    function goldMat(env,o){
      var p={color:0xd0a03a,roughness:.26,metalness:.96,envMap:env,envMapIntensity:1.0,emissive:0x3d2600,emissiveIntensity:.55};
      if(o)for(var k in o)p[k]=o[k];
      return new T.MeshStandardMaterial(p);
    }
    function starShape(outer,inner,pts){
      var sh=new T.Shape();
      for(var i=0;i<pts*2;i++){
        var r=(i%2)?inner:outer, a=(i/(pts*2))*Math.PI*2-Math.PI/2;
        var x=Math.cos(a)*r, y=Math.sin(a)*r;
        if(i===0)sh.moveTo(x,y); else sh.lineTo(x,y);
      }
      sh.closePath(); return sh;
    }
    function heartGeo(){
      var sh=new T.Shape(), x=0,y=0;
      sh.moveTo(x+5,y+5);
      sh.bezierCurveTo(x+5,y+5,x+4,y,x,y);
      sh.bezierCurveTo(x-6,y,x-6,y+7,x-6,y+7);
      sh.bezierCurveTo(x-6,y+11,x-3,y+15.4,x+5,y+19);
      sh.bezierCurveTo(x+12,y+15.4,x+16,y+11,x+16,y+7);
      sh.bezierCurveTo(x+16,y+7,x+16,y,x+10,y);
      sh.bezierCurveTo(x+7,y,x+5,y+5,x+5,y+5);
      var g=new T.ExtrudeGeometry(sh,{depth:2.4,bevelEnabled:true,bevelSegments:8,bevelSize:.5,bevelThickness:.5,curveSegments:20});
      g.center(); g.scale(.06,.06,.06); return g;
    }
    function rnd(a){ return a[Math.floor(Math.random()*a.length)] }
    window.__toy3d=window.__toy3d||{};

try{
    /* ---------- 3D star field: tap a star, it is hers ---------- */
    var starApi=world('starFieldCanvas',6.2,function(sc,root,cam,env){
      cam.position.set(0,.15,6.2); cam.lookAt(0,0,0);
      var N=460,pos=new Float32Array(N*3);
      for(var i=0;i<N;i++){
        var r=2.6+Math.random()*6.5, th=Math.random()*Math.PI*2, ph=Math.acos(2*Math.random()-1);
        pos[i*3]=r*Math.sin(ph)*Math.cos(th);
        pos[i*3+1]=r*Math.cos(ph)*.75;
        pos[i*3+2]=r*Math.sin(ph)*Math.sin(th)-4.5;
      }
      var pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(pos,3));
      var field=new T.Points(pg,new T.PointsMaterial({color:0xd6ecf6,size:.055,transparent:true,opacity:.8,depthWrite:false}));
      sc.add(field);
      var geo=new T.ExtrudeGeometry(starShape(1,.44,5),{depth:.32,bevelEnabled:true,bevelSize:.055,bevelThickness:.055,bevelSegments:2,curveSegments:2});
      geo.center();
      var spots=[[-1.32,.62,.3],[.12,1.02,-.1],[1.36,.44,.25],[-.72,-.62,.45],[.94,-.5,0]];
      var heroes=[],halos=[],picked=-1;
      for(var j=0;j<5;j++){
        var m=new T.Mesh(geo,goldMat(env,{emissiveIntensity:.85}));
        m.scale.setScalar(j%2?.34:.3);
        m.position.set(spots[j][0],spots[j][1],spots[j][2]);
        m.rotation.z=Math.random()*.4-.2; m.rotation.y=(j%2)?.52:-.44;
        root.add(m); heroes.push(m);
        var h=halo(1.35,.24); h.position.set(spots[j][0],spots[j][1],spots[j][2]-.08); root.add(h); halos.push(h);
      }
      var ray=new T.Raycaster(), ndc=new T.Vector2(), cv=$('starFieldCanvas');
      function tap(e){
        if(!cv)return;
        var r=cv.getBoundingClientRect();
        var p=e.changedTouches&&e.changedTouches[0]?e.changedTouches[0]:e;
        ndc.x=((p.clientX-r.left)/r.width)*2-1; ndc.y=-((p.clientY-r.top)/r.height)*2+1;
        ray.setFromCamera(ndc,cam);
        var hit=ray.intersectObjects(heroes,false);
        if(hit.length){
          var idx=heroes.indexOf(hit[0].object);
          if(idx>=0){ picked=idx; if(window.__starTap)window.__starTap(idx) }
        }
      }
      if(cv)cv.addEventListener('click',tap);
      return { tick:function(t){
        root.rotation.y=Math.sin(t*.18)*.16;
        field.rotation.y-=.0006;
        for(var k=0;k<5;k++){
          heroes[k].rotation.y=((k%2)?.52:-.44)+Math.sin(t*.5+k)*.2;
          heroes[k].rotation.z=(k%2?1:-1)*Math.sin(t*.4+k)*.18;
          halos[k].material.opacity=(picked===k?.62:.22)+Math.sin(t*1.6+k*1.3)*.1;
          var want=(k===picked)?.44:(k%2?.34:.3);
          var cur=heroes[k].scale.x;
          heroes[k].scale.setScalar(cur+(want-cur)*.12);
          var hw=halos[k].scale.x, hwant=(k===picked)?1.95:1.35;
          halos[k].scale.set(hw+(hwant-hw)*.12,hw+(hwant-hw)*.12,1);
        }
      } };
    },{noGround:true,exposure:.95});
    window.__toy3d.stars=starApi;
}catch(e){}


try{
    /* ---------- 3D map: Egypt to Saudi, a heart on the arc ---------- */
    try{
    var mapApi=world('mapCanvas',5.6,function(sc,root,cam,env){
      cam.position.set(0,2.2,5.6); cam.lookAt(0,-.06,0);
      var R=6.0, CY=-5.55;
      var globe=new T.Mesh(new T.SphereGeometry(R,64,40),new T.MeshBasicMaterial({color:new T.Color(0x0c1f30).convertSRGBToLinear()}));
      globe.position.y=CY; sc.add(globe);
      var grid=new T.Mesh(new T.SphereGeometry(R+.012,28,18),new T.MeshBasicMaterial({color:new T.Color(0x2f7f92).convertSRGBToLinear(),wireframe:true,transparent:true,opacity:.16}));
      grid.position.y=CY; sc.add(grid);
      function onGlobe(x,z){
        var y=Math.sqrt(Math.max(.01,R*R-x*x-z*z));
        return new T.Vector3(x,y+CY,z);
      }
      var A=onGlobe(-1.55,1.0), B=onGlobe(1.45,.55);
      function marker(p,col){
        var m=new T.Mesh(new T.SphereGeometry(.07,18,14),new T.MeshStandardMaterial({color:new T.Color(col).convertSRGBToLinear(),emissive:new T.Color(col).convertSRGBToLinear(),emissiveIntensity:1.2,roughness:.3,metalness:.4}));
        m.position.copy(p); root.add(m);
        var h=halo(.62,.42); h.position.copy(p); root.add(h);
      }
      marker(A,0x2ec4b6); marker(B,0xe8b64c);
      function label(txt,col,pos){
        var c=document.createElement('canvas'); c.width=256; c.height=64;
        var x=c.getContext('2d'); x.font='bold 40px "Aref Ruqaa", serif'; x.textAlign='center'; x.textBaseline='middle';
        x.shadowColor='rgba(0,0,0,.9)'; x.shadowBlur=8;
        x.fillStyle=col; x.fillText(txt,128,34);
        var s=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,depthTest:false,toneMapped:false}));
        s.position.copy(pos); s.scale.set(.95,.24,1); s.renderOrder=5; root.add(s);
      }
      label('مصر','#c6fff2',A.clone().add(new T.Vector3(.06,.34,.32)));
      label('السعودية','#ffe4ae',B.clone().add(new T.Vector3(.26,.34,.35)));
      var mid=A.clone().add(B).multiplyScalar(.5); mid.y+=.78; mid.z+=.22;
      var curve=new T.QuadraticBezierCurve3(A,mid,B);
      var glowTube=new T.Mesh(new T.TubeGeometry(curve,72,.055,8,false),new T.MeshBasicMaterial({color:new T.Color(0xffd479).convertSRGBToLinear(),transparent:true,opacity:.1,depthWrite:false}));
      root.add(glowTube);
      var tube=new T.Mesh(new T.TubeGeometry(curve,72,.019,8,false),new T.MeshBasicMaterial({color:new T.Color(0xffd479).convertSRGBToLinear(),transparent:true,opacity:.85}));
      root.add(tube);
      var hg=heartGeo(); hg.scale(.4,.4,.4);
      var heart=new T.Mesh(hg,goldMat(env,{emissiveIntensity:1.15}));
      heart.rotation.x=Math.PI; heart.position.copy(A); root.add(heart);
      var hh=halo(.34,.5); root.add(hh);
      var tp=0, flying=false, t0=0;
      function fly(){ if(flying)return; flying=true; t0=performance.now(); tp=0 }
      return { fly:fly, tick:function(t){
        if(flying){
          var el=(performance.now()-t0)/2400;
          if(el>=1){ el=1; flying=false }
          tp=(1-Math.cos(el*Math.PI))/2;
        }
        var pt=curve.getPoint(Math.min(1,Math.max(0,tp)));
        heart.position.copy(pt); heart.position.y+=Math.sin(t*2)*.015;
        hh.position.copy(heart.position);
        heart.rotation.y=Math.sin(t*1.4)*.5;
        heart.scale.setScalar(1+Math.sin(t*3)*.06);
        root.rotation.y=Math.sin(t*.16)*.07;
      } };
    },{noGround:true,exposure:.9});
    window.__toy3d.map=mapApi;
    }catch(e){}

}catch(e){}


try{
    /* ---------- 3D slot machine: three brass drums ---------- */
    var slotApi=world('slotCanvas',3.9,function(sc,root,cam,env){
      cam.position.set(0,.42,3.9); cam.lookAt(0,-.02,0);
      var brass=goldMat(env);
      var bodyMat=new T.MeshStandardMaterial({color:0x0f1a2b,roughness:.55,metalness:.25,envMap:env,envMapIntensity:.4});
      var cab=new T.Mesh(bevelled(2.9,2.1,.5,.09),bodyMat);
      cab.position.z=-.42; cab.castShadow=true; cab.receiveShadow=true; root.add(cab);
      function bar(w,h,d,x,y,z){
        var m=new T.Mesh(new T.BoxGeometry(w,h,d),brass); m.position.set(x,y,z); m.castShadow=true; root.add(m); return m;
      }
      bar(2.92,.1,.62,0,1.0,.02);
      bar(2.92,.1,.62,0,-1.0,.02);
      bar(.1,2.1,.62,-1.41,0,.02);
      bar(.1,2.1,.62,1.41,0,.02);
      bar(.07,2.0,.5,-.48,0,.06);
      bar(.07,2.0,.5,.48,0,.06);
      var topGlow=halo(1.0,.32); topGlow.position.set(0,1.12,.1); root.add(topGlow);
      var drums=[],cvs=[],texs=[];
      for(var i=0;i<3;i++){
        var g=new T.Group(); g.rotation.z=-Math.PI/2; g.position.set(-.96+i*.96,0,-.05); root.add(g);
        var drum=new T.Mesh(new T.CylinderGeometry(.46,.46,1.02,32,1,true),
          new T.MeshStandardMaterial({color:0x0b1420,roughness:.34,metalness:.7,envMap:env,envMapIntensity:.55,side:T.DoubleSide,emissive:0x080f18,emissiveIntensity:.6}));
        drum.rotation.y=Math.random()*3; g.add(drum); drums.push(drum);
        for(var k=0;k<7;k++){
          var ring=new T.Mesh(new T.TorusGeometry(.462,.011,6,32),brass);
          ring.rotation.x=Math.PI/2; ring.position.y=-.45+k*.15; g.add(ring);
        }
        var c=document.createElement('canvas'); c.width=256; c.height=128;
        var tx=new T.CanvasTexture(c); cvs.push(c); texs.push(tx);
        var pl=new T.Mesh(new T.PlaneGeometry(.8,.4),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));
        pl.position.set(-.96+i*.96,.02,.47); root.add(pl);
      }
      var spinning=false, finals=['','',''], pools=null, spinT0=0, cyc=[0,0,0];
      function draw(i,w){
        var c=cvs[i], x=c.getContext('2d');
        x.clearRect(0,0,c.width,c.height);
        var fs=78;
        x.font='bold '+fs+'px "Aref Ruqaa", serif';
        var wd=x.measureText(w).width;
        if(wd>0){
          var fit=Math.floor(fs*c.width*.72/wd);
          fs=Math.max(34,Math.min(96,fit));
          x.font='bold '+fs+'px "Aref Ruqaa", serif';
        }
        x.textAlign='center'; x.textBaseline='middle';
        x.shadowColor='rgba(232,182,76,.85)'; x.shadowBlur=14;
        x.fillStyle='#f8e2a6'; x.fillText(w,128,68);
        texs[i].needsUpdate=true;
      }
      draw(0,'؟'); draw(1,'؟'); draw(2,'؟');
      function spin(f,p){
        if(spinning)return;
        spinning=true; finals=f.slice(); pools=p; spinT0=performance.now(); cyc=[0,0,0];
      }
      return { spin:spin, tick:function(t){
        root.rotation.y=Math.sin(t*.25)*.09;
        if(!spinning)return;
        var el=performance.now()-spinT0, allDone=true;
        for(var i=0;i<3;i++){
          var stopAt=760+i*230;
          if(el<stopAt){
            allDone=false;
            drums[i].rotation.y+=.42+i*.06;
            if(el>cyc[i]){ cyc[i]=el+90; draw(i,rnd(pools[i])) }
          }else{
            var target=Math.round(drums[i].rotation.y/(Math.PI*2))*Math.PI*2;
            drums[i].rotation.y+=(target-drums[i].rotation.y)*.2;
            if(Math.abs(target-drums[i].rotation.y)<.01) drums[i].rotation.y=target;
            draw(i,finals[i]);
          }
        }
        if(allDone){ spinning=false; if(window.__slotDone)window.__slotDone(finals[0],finals[1],finals[2]) }
      } };
    },{noGround:true,exposure:.95});
    window.__toy3d.slot=slotApi;

    /* ---------- 3D little house: tap the window, the light comes on ---------- */
    try{
    var houseApi=world('houseCanvas',4.4,function(sc,root,cam,env){
      cam.position.set(1.3,1.5,4.6); cam.lookAt(0,.3,0);
      var wallMat=new T.MeshStandardMaterial({color:0xbdb2a0,roughness:.88,metalness:.02,envMap:env,envMapIntensity:.22});
      var roofMat=new T.MeshStandardMaterial({color:0x1c0d0c,roughness:.82,metalness:.05,envMap:env,envMapIntensity:.3});
      var base=new T.Mesh(bevelled(1.7,1.1,1.5,.05),wallMat);
      base.position.y=-.35; base.castShadow=true; base.receiveShadow=true; root.add(base);
      var rs=new T.Shape();
      rs.moveTo(-1.0,0); rs.lineTo(1.0,0); rs.lineTo(0,.7); rs.closePath();
      var rg=new T.ExtrudeGeometry(rs,{depth:1.6,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:2});
      rg.center();
      var roof=new T.Mesh(rg,roofMat);
      roof.position.y=.55; roof.castShadow=true; root.add(roof);
      var door=new T.Mesh(bevelled(.34,.6,.06,.02),new T.MeshStandardMaterial({color:0x2a1410,roughness:.7,metalness:.05,envMap:env,envMapIntensity:.25}));
      door.position.set(-.3,-.62,.75); root.add(door);
      var knob=new T.Mesh(new T.SphereGeometry(.035,12,10),goldMat(env)); knob.position.set(-.17,-.64,.81); root.add(knob);
      var winMat=new T.MeshStandardMaterial({color:0x241708,emissive:0xffb347,emissiveIntensity:0,roughness:.4,metalness:.1,envMap:env,envMapIntensity:.3});
      var win=new T.Mesh(bevelled(.44,.38,.05,.02),winMat); win.position.set(.36,-.42,.75); root.add(win);
      var winFrame=new T.Mesh(new T.BoxGeometry(.5,.44,.03),roofMat); winFrame.position.set(.36,-.42,.73); root.add(winFrame);
      var winHalo=halo(.5,0); winHalo.position.set(.36,-.42,.92); root.add(winHalo);
      var lamp=new T.PointLight(0xffb347,0,4.5); lamp.position.set(.36,-.38,.95); root.add(lamp);
      var chim=new T.Mesh(new T.BoxGeometry(.2,.55,.2),roofMat); chim.position.set(.48,.8,-.22); chim.castShadow=true; root.add(chim);
      var hg2=heartGeo(); hg2.scale(.42,.42,.42);
      var hheart=new T.Mesh(hg2,goldMat(env,{emissiveIntensity:1.2}));
      hheart.rotation.x=Math.PI; hheart.position.set(0,1.12,0); root.add(hheart);
      var hh2=halo(.55,.32); hh2.position.copy(hheart.position); root.add(hh2);
      var on=false, level=0, cv=$('houseCanvas');
      if(cv)cv.addEventListener('click',function(){ on=!on; if(window.__houseTap)window.__houseTap(on) });
      return { tick:function(t){
        level+=((on?1:0)-level)*.07;
        winMat.emissiveIntensity=level*.85;
        winHalo.material.opacity=level*.3;
        lamp.intensity=level*.7;
        hheart.position.y=1.12+Math.sin(t*1.3)*.05;
        hh2.position.y=hheart.position.y;
        hheart.rotation.y=Math.sin(t*.8)*.4;
        root.rotation.y=Math.sin(t*.22)*.14;
      } };
    },{exposure:.85});
    window.__toy3d.house=houseApi;
    }catch(e){}

    /* ---------- 3D notebook: flip a page, read a day ---------- */
    try{
    var bookApi=world('bookCanvas',3.0,function(sc,root,cam,env){
      cam.position.set(0,2.16,1.38); cam.lookAt(0,-.03,0);
      var spreads=[
        {t:'٢٧ / ٧',b:'أول يوم اتكلمنا. غمزة شات، ومن يومها حياتي اتقسمت نصين.'},
        {t:'١٢ / ١٢',b:'اليوم اللي بقى تاريخنا. مش محتاج أفتكره، هو جوّايا.'},
        {t:'صوتك',b:'أول مرة سمعت صوتك، قعدت أفكر إزاي حلاوة زي دي تطلع من تليفون.'},
        {t:'ضحكتك',b:'ضحكتك بتظبّط يومي، حتى لو اليوم كله كان تعبان.'},
        {t:'المسافة',b:'بيني وبينك بحر وصحرا، وأنا بحسبها بالساعات.'},
        {t:'وعد',b:'الدفتر مش هيكمل لوحده. كل صفحة جاية هتتكتب معاكي.'}
      ];
      var coverMat=new T.MeshStandardMaterial({color:0x3a1019,roughness:.72,metalness:.1,envMap:env,envMapIntensity:.3});
      var shc=document.createElement('canvas'); shc.width=shc.height=128;
      var sx2=shc.getContext('2d'), sg=sx2.createRadialGradient(64,64,4,64,64,64);
      sg.addColorStop(0,'rgba(0,0,0,.62)'); sg.addColorStop(.6,'rgba(0,0,0,.28)'); sg.addColorStop(1,'rgba(0,0,0,0)');
      sx2.fillStyle=sg; sx2.fillRect(0,0,128,128);
      var shp=new T.Mesh(new T.PlaneGeometry(2.6,2.1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shc),transparent:true,depthWrite:false}));
      shp.rotation.x=-Math.PI/2; shp.position.y=-.152; root.add(shp);
      var back=new T.Mesh(bevelled(1.9,.08,1.35,.03),coverMat);
      back.position.y=-.1; back.castShadow=true; back.receiveShadow=true; root.add(back);
      var pageMat=new T.MeshStandardMaterial({color:0xe8dcc4,roughness:.95,metalness:0,envMap:env,envMapIntensity:.2});
      var block=new T.Mesh(new T.BoxGeometry(1.76,.08,1.24),pageMat);
      block.position.y=-.03; block.castShadow=true; block.receiveShadow=true; root.add(block);
      function pageCanvas(){
        var c=document.createElement('canvas'); c.width=512; c.height=680; return c;
      }
      var lc=pageCanvas(), rc=pageCanvas();
      var lt=new T.CanvasTexture(lc), rt=new T.CanvasTexture(rc);
      function drawPage(cv,tx,sp,side){
        var x=cv.getContext('2d');
        x.clearRect(0,0,cv.width,cv.height);
        x.fillStyle='#f7f1e4'; x.fillRect(0,0,cv.width,cv.height);
        x.fillStyle='rgba(120,90,60,.12)';
        if(side==='left') x.fillRect(cv.width-28,0,28,cv.height); else x.fillRect(0,0,28,cv.height);
        x.textAlign='center';
        x.fillStyle='#8a5a2b';
        x.font='bold 58px "Aref Ruqaa", serif';
        x.fillText(sp.t,cv.width/2,124);
        x.strokeStyle='rgba(138,90,43,.45)'; x.lineWidth=1.5;
        x.beginPath(); x.moveTo(108,160); x.lineTo(cv.width-108,160); x.stroke();
        x.fillStyle='#2c2118';
        x.font='56px "Aref Ruqaa", serif';
        var words=sp.b.split(' '), line='', y=252;
        for(var i=0;i<words.length;i++){
          var test=line?line+' '+words[i]:words[i];
          if(x.measureText(test).width>cv.width-92 && line){
            x.fillText(line,cv.width/2,y); y+=78; line=words[i];
          } else line=test;
        }
        if(line) x.fillText(line,cv.width/2,y);
        tx.needsUpdate=true;
      }
      var lpage=new T.Mesh(new T.PlaneGeometry(.84,1.16),new T.MeshBasicMaterial({map:lt,transparent:true}));
      lpage.rotation.x=-Math.PI/2; lpage.position.set(-.44,.015,0); root.add(lpage);
      var rpage=new T.Mesh(new T.PlaneGeometry(.84,1.16),new T.MeshBasicMaterial({map:rt,transparent:true}));
      rpage.rotation.x=-Math.PI/2; rpage.position.set(.44,.015,0); root.add(rpage);
      var turn=new T.Group(); turn.position.set(0,.03,0); root.add(turn);
      var tpage=new T.Mesh(new T.PlaneGeometry(.84,1.16),new T.MeshBasicMaterial({map:rt,transparent:true,side:T.DoubleSide}));
      tpage.rotation.x=-Math.PI/2; tpage.position.x=.44; turn.add(tpage);
      var idx=0, turning=false, t0=0, turningNext=0;
      drawPage(lc,lt,spreads[0],'left'); drawPage(rc,rt,spreads[1]||spreads[0],'right');
      turn.visible=false;
      function flip(){
        if(turning)return;
        turning=true; t0=performance.now();
        turningNext=(idx+2)%spreads.length;
        turn.visible=true; turn.rotation.z=0;
      }
      var cv=$('bookCanvas');
      if(cv)cv.addEventListener('click',flip);
      return { flip:flip, tick:function(t){
        if(turning){
          var el=(performance.now()-t0)/760;
          if(el>=1){
            el=1; turning=false; turn.visible=false; turn.rotation.z=0;
            idx=(idx+1)%spreads.length;
            drawPage(lc,lt,spreads[idx],'left');
            drawPage(rc,rt,spreads[(idx+1)%spreads.length],'right');
            if(window.__bookPage)window.__bookPage(idx+1,spreads.length);
          } else {
            turn.rotation.z=-Math.PI*(el<.5?2*el*el:1-Math.pow(-2*el+2,2)/2);
          }
        }
        root.rotation.y=Math.sin(t*.25)*.1;
        root.position.y=Math.sin(t*.8)*.02;
      } };
    },{noGround:true,exposure:.82});
    window.__toy3d.book=bookApi;
    }catch(e){}

    /* ---------- 3D music box: lid opens, disc spins, notes rise ---------- */
    try{
    var musicApi=world('musicCanvas',3.1,function(sc,root,cam,env){
      cam.position.set(0,1.22,2.02); cam.lookAt(0,.02,0);
      var shc2=document.createElement('canvas'); shc2.width=shc2.height=128;
      var sxx=shc2.getContext('2d'), sgg=sxx.createRadialGradient(64,64,4,64,64,64);
      sgg.addColorStop(0,'rgba(0,0,0,.55)'); sgg.addColorStop(.62,'rgba(0,0,0,.24)'); sgg.addColorStop(1,'rgba(0,0,0,0)');
      sxx.fillStyle=sgg; sxx.fillRect(0,0,128,128);
      var shq=new T.Mesh(new T.PlaneGeometry(2.3,1.9),new T.MeshBasicMaterial({map:new T.CanvasTexture(shc2),transparent:true,depthWrite:false}));
      shq.rotation.x=-Math.PI/2; shq.position.y=-.335; root.add(shq);
      var brass=goldMat(env,{color:0xdcae4a,roughness:.24,metalness:.88,envMapIntensity:1.25,emissive:0x4a2e00,emissiveIntensity:.5});
      var body=new T.Mesh(bevelled(1.36,.44,.94,.06),brass);
      body.position.y=-.1; body.castShadow=true; body.receiveShadow=true; root.add(body);
      var velvet=new T.Mesh(new T.BoxGeometry(1.2,.02,.78),new T.MeshStandardMaterial({color:0x2a0710,roughness:.95,metalness:0}));
      velvet.position.y=.115; velvet.receiveShadow=true; root.add(velvet);
      var disc=new T.Mesh(new T.CylinderGeometry(.34,.34,.07,44),new T.MeshStandardMaterial({color:0x1c1512,roughness:.42,metalness:.55,envMap:env,envMapIntensity:.9}));
      disc.position.set(0,.17,.02); disc.castShadow=true; root.add(disc);
      var rim2=new T.Mesh(new T.TorusGeometry(.34,.014,10,48),goldMat(env,{color:0xf0c96a,roughness:.14,envMapIntensity:1.8}));
      rim2.rotation.x=Math.PI/2; rim2.position.set(0,.205,.02); root.add(rim2);
      var label=new T.Mesh(new T.CylinderGeometry(.1,.1,.072,32),goldMat(env,{color:0xe8c05c,roughness:.2}));
      label.position.set(0,.171,.02); root.add(label);
      for(var i=0;i<3;i++){
        var ring=new T.Mesh(new T.TorusGeometry(.16+i*.06,.0045,8,44),goldMat(env,{color:0xf0c96a,roughness:.22,envMapIntensity:1.6}));
        ring.rotation.x=Math.PI/2; ring.position.set(0,.206,.02); root.add(ring);
      }
      var pin=new T.Mesh(new T.CylinderGeometry(.035,.035,.3,16),brass);
      pin.position.set(0,.3,.02); root.add(pin);
      var lidPivot=new T.Group(); lidPivot.position.set(0,.13,-.47); root.add(lidPivot);
      var lid=new T.Mesh(bevelled(1.36,.07,.94,.06),brass);
      lid.position.set(0,.02,.47); lid.castShadow=true; lidPivot.add(lid);
      var lidHeart=new T.Mesh(heartGeo(),goldMat(env,{color:0xf2cf72,emissive:0x5a2a00,emissiveIntensity:.75}));
      lidHeart.scale.set(.34,.34,.34); lidHeart.rotation.x=-Math.PI/2; lidHeart.position.set(0,.052,.47); lidPivot.add(lidHeart);
      var lidVelvet=new T.Mesh(new T.BoxGeometry(1.2,.015,.78),new T.MeshStandardMaterial({color:0x2a0710,roughness:.95,metalness:0}));
      lidVelvet.position.set(0,-.012,.47); lidPivot.add(lidVelvet);
      var hh=halo(.8,.3); hh.position.set(0,.09,.47); lidPivot.add(hh);
      var notes=[];
      for(var i=0;i<7;i++){
        var n=halo(.26,.0); n.position.set((Math.random()-.5)*.5,.3+Math.random()*.6,(Math.random()-.5)*.4);
        n.userData.ph=Math.random()*6.28; root.add(n); notes.push(n);
      }
      var open=false, spin=0, lastT=0;
      var cv2=$('musicCanvas');
      function toggle(){
        open=!open; openT=0;
        if(open){
          try{ if(SONG.paused){ SONG.muted=false; muted=false; var mb=$('mute'); if(mb)mb.textContent='🔊'; playSong(); } }catch(e){}
        }
        if(window.__musicTap)window.__musicTap(open);
      }
      if(cv2)cv2.addEventListener('click',toggle);
      return { toggle:toggle, tick:function(t){
        var dt=Math.min(.05,lastT?t-lastT:.016); lastT=t;
        var target=open?-1.24:0;
        lidPivot.rotation.x+= (target-lidPivot.rotation.x)*Math.min(1,dt*4.5);
        if(open) spin+=dt*1.4;
        disc.rotation.y=spin;
        for(var j=0;j<notes.length;j++){
          var nn=notes[j], u=nn.userData;
          var y=((t*.35+u.ph)%1);
          nn.position.y=.24+y*1.05;
          nn.position.x=Math.sin(t*.7+u.ph)*.32;
          nn.material.opacity=open? Math.max(0,(1-y)*.8) : 0;
        }
        hh.material.opacity=open?.34:.12;
        root.rotation.y=Math.sin(t*.3)*.12;
      } };
    },{noGround:true,exposure:.86});
    window.__toy3d.music=musicApi;
    }catch(e){}
    /* ---------- 3D snow globe: gold heart inside glass ---------- */
    try{
    var globeApi=world('globeCanvas',3.2,function(sc,root,cam,env){
      cam.position.set(0,1.05,2.55); cam.lookAt(0,.05,0);
      var marble=new T.MeshStandardMaterial({color:0xf1e6d4,roughness:.42,metalness:.05,envMap:env,envMapIntensity:.7});
      var base=new T.Mesh(new T.CylinderGeometry(.8,.92,.26,52),marble);
      base.position.y=-.66; base.castShadow=true; base.receiveShadow=true; root.add(base);
      var ringG=new T.Mesh(new T.TorusGeometry(.83,.022,12,64),goldMat(env,{roughness:.18}));
      ringG.rotation.x=Math.PI/2; ringG.position.y=-.53; root.add(ringG);
      var glass=new T.Mesh(new T.SphereGeometry(.76,42,34),new T.MeshPhysicalMaterial({color:0xffffff,roughness:.04,metalness:0,transparent:true,opacity:.2,envMap:env,envMapIntensity:1.8,clearcoat:1,clearcoatRoughness:.05}));
      glass.position.y=.06; root.add(glass);
      var hg2=heartGeo(); hg2.scale(.52,.52,.52);
      var heart2=new T.Mesh(hg2,goldMat(env,{color:0xf2cf72,emissive:0x6b3a00,emissiveIntensity:.85}));
      heart2.position.set(0,-.06,0); heart2.castShadow=true; root.add(heart2);
      var flakes=[];
      for(var i=0;i<24;i++){
        var f=halo(.1,.55);
        f.position.set((Math.random()-.5)*1.0,(Math.random()-.5)*1.0,(Math.random()-.5)*1.0);
        f.userData.ph=Math.random()*6.28; f.userData.sp=.2+Math.random()*.5;
        root.add(f); flakes.push(f);
      }
      var boost=0, tapN=0;
      var cv3=document.getElementById('globeCanvas');
      function shake(){ boost=1; tapN++; if(window.__globeTap)window.__globeTap(tapN); }
      if(cv3)cv3.addEventListener('click',shake);
      return { shake:shake, tick:function(t){
        if(boost>0)boost=Math.max(0,boost-.006);
        var sp=.25+boost*2.4;
        heart2.rotation.y=Math.sin(t*.5)*.5;
        for(var k=0;k<flakes.length;k++){
          var fl=flakes[k], u=fl.userData;
          var a=u.ph+t*sp*(1+u.sp);
          fl.position.x=Math.cos(a)*.5;
          fl.position.z=Math.sin(a)*.5;
          fl.position.y=Math.sin(t*sp*1.3+u.ph)*.55;
          fl.material.opacity=.25+Math.abs(Math.sin(t*1.2+u.ph))*.4;
        }
        root.rotation.y=Math.sin(t*.28)*.14;
      } };
    },{noGround:true,exposure:.95});
    window.__toy3d.globe=globeApi;
    }catch(e){}




}catch(e){}

  })();

  /* ---------- 1. HEART ---------- */
  (function(){
    var cv=$('heartCanvas'); if(!cv)return;
    var r=mkRenderer(cv,true); if(!r)return;
    var sc=new T.Scene();
    var cam=new T.PerspectiveCamera(45,1,.1,100); cam.position.set(0,0,6.0);
    var group=new T.Group(); sc.add(group);

    function heartShape(){
      var s=new T.Shape(), x=0,y=0;
      s.moveTo(x+5,y+5);
      s.bezierCurveTo(x+5,y+5,x+4,y,x,y);
      s.bezierCurveTo(x-6,y,x-6,y+7,x-6,y+7);
      s.bezierCurveTo(x-6,y+11,x-3,y+15.4,x+5,y+19);
      s.bezierCurveTo(x+12,y+15.4,x+16,y+11,x+16,y+7);
      s.bezierCurveTo(x+16,y+7,x+16,y,x+10,y);
      s.bezierCurveTo(x+7,y,x+5,y+5,x+5,y+5);
      return s;
    }
    var geo=new T.ExtrudeGeometry(heartShape(),{depth:2.4,bevelEnabled:true,bevelSegments:12,steps:2,bevelSize:.7,bevelThickness:.7,curveSegments:28});
    geo.center(); geo.scale(.10,.10,.10);
    var mat=new T.MeshPhysicalMaterial({color:0xd99a2b,metalness:.32,roughness:.34,clearcoat:.7,clearcoatRoughness:.2,reflectivity:.6,emissive:0x8a4a00,emissiveIntensity:.38});
    var heart=new T.Mesh(geo,mat); heart.rotation.x=Math.PI; group.add(heart); group.scale.setScalar(.92);

    var wire=new T.LineSegments(new T.EdgesGeometry(geo,24),new T.LineBasicMaterial({color:0xfff0c8,transparent:true,opacity:.16}));
    wire.rotation.x=Math.PI; wire.scale.setScalar(1.012); group.add(wire);

    sc.add(new T.AmbientLight(0xfff4e2,.7));
    var k=new T.PointLight(0xffffff,1.5,30); k.position.set(4,5,7); sc.add(k);
    var p=new T.PointLight(0xffb3cf,1.9,26); p.position.set(-5,-3,4); sc.add(p);
    var b=new T.PointLight(0xffd9a0,1.5,24); b.position.set(0,4,-6); sc.add(b);

    var N=520,pos=new Float32Array(N*3),spd=new Float32Array(N);
    for(var i=0;i<N;i++){
      var rr=2.1+Math.random()*3.6, th=Math.random()*Math.PI*2, ph=Math.acos(2*Math.random()-1);
      pos[i*3]=rr*Math.sin(ph)*Math.cos(th); pos[i*3+1]=rr*Math.cos(ph)*.8; pos[i*3+2]=rr*Math.sin(ph)*Math.sin(th);
      spd[i]=.0015+Math.random()*.005;
    }
    var pg=new T.BufferGeometry(); pg.setAttribute('position',new T.BufferAttribute(pos,3));
    var pm=new T.PointsMaterial({color:0xe4a3bb,size:.045,transparent:true,opacity:.55,depthWrite:false});
    var pts=new T.Points(pg,pm); sc.add(pts);

    var tx=0,ty=0,cx=0,cy=0,drag=false,lx=0,ly=0,auto=.0038,mode=null;
    function down(e){drag=true;mode=null;var t=e.touches?e.touches[0]:e;lx=t.clientX;ly=t.clientY}
    function move(e){
      if(!drag)return; var t=e.touches?e.touches[0]:e;
      var dx=t.clientX-lx, dy=t.clientY-ly;
      if(mode===null){
        if(Math.abs(dx)>Math.abs(dy)+3)mode='x';
        else if(Math.abs(dy)>6){mode='y';drag=false;return}
        else return;
      }
      if(e.cancelable)e.preventDefault();
      ty+=dx*.007; tx+=dy*.005;
      tx=Math.max(-.9,Math.min(.9,tx)); lx=t.clientX; ly=t.clientY;
    }
    function up(){drag=false}
    cv.addEventListener('mousedown',down); window.addEventListener('mousemove',move); window.addEventListener('mouseup',up);
    cv.addEventListener('touchstart',down,{passive:true}); cv.addEventListener('touchmove',move,{passive:false}); cv.addEventListener('touchend',up);

    var live=false,raf=null;
    function loop(){
      if(!live){raf=null;return}
      raf=requestAnimationFrame(loop);
      if(!drag)ty+=auto;
      cx+=(tx-cx)*.08; cy+=(ty-cy)*.08;
      group.rotation.x=cx; group.rotation.y=cy;
      var s=1+Math.sin(performance.now()*.0011)*.028; heart.scale.setScalar(s); wire.scale.setScalar(1.012*s);
      mat.emissiveIntensity=.75+Math.sin(performance.now()*.0016)*.35;
      pts.rotation.y-=.0011; pts.rotation.x+=.0006;
      r.render(sc,cam);
    }
    function resize(){sizeTo(cv,r,cam); cam.position.z=Math.max(6.6,5.4/cam.aspect); cam.updateProjectionMatrix(); group.position.y=-.15}
    window.addEventListener('resize',resize); resize();
    new IntersectionObserver(function(es){es.forEach(function(e){
      if(e.isIntersecting){live=true; if(!raf)loop()}else{live=false}
    })},{threshold:.05}).observe(cv);
  })();

  /* ---------- 2. PHOTO COVERFLOW (real 3D, DOM) ---------- */
  (function(){
    var wrap=$('cf'), track=$('cftrack'); if(!wrap||!track)return;
    var list=IMG_GAL.length?IMG_GAL:IMG_FLIP; if(!list.length){wrap.style.display='none';return}
    var idx=0, cards=[];
    list.forEach(function(u,i){
      var d=document.createElement('div'); d.className='cfcard';
      d.style.backgroundImage='url("'+u+'")';
      d.onclick=function(){ if(i!==idx){ idx=i; render() } };
      track.appendChild(d); cards.push(d);
    });
    var dots=document.createElement('div'); dots.className='cfdots';
    list.forEach(function(u,i){ var b=document.createElement('i'); b.onclick=function(){idx=i;render()}; dots.appendChild(b) });
    wrap.appendChild(dots);
    function render(){
      cards.forEach(function(c,i){
        var o=i-idx;
        if(Math.abs(o)>3){ c.style.opacity=0; c.style.pointerEvents='none'; c.style.transform='translate(-50%,-50%) scale(.5)'; return }
        var tx=o*58, tz=-Math.abs(o)*150, ry=-o*26, sc=1-Math.abs(o)*.13;
        c.style.transform='translate(-50%,-50%) translateX('+tx+'px) translateZ('+tz+'px) rotateY('+ry+'deg) scale('+sc+')';
        c.style.opacity=o===0?1:(Math.abs(o)===1?.72:.4);
        c.style.zIndex=100-Math.abs(o);
        c.style.pointerEvents='auto';
      });
      Array.prototype.forEach.call(dots.children,function(b,i){ b.className=i===idx?'on':'' });
    }
    var sx=0,sy=0,drag=false,decided=null,moved=0;
    function down(e){ drag=true;decided=null;moved=0;var t=e.touches?e.touches[0]:e;sx=t.clientX;sy=t.clientY }
    function move(e){
      if(!drag)return; var t=e.touches?e.touches[0]:e;
      var dx=t.clientX-sx, dy=t.clientY-sy;
      if(decided===null){
        if(Math.abs(dx)>Math.abs(dy)+4)decided='x';
        else if(Math.abs(dy)>8){decided='y';drag=false;return}
        else return;
      }
      if(e.cancelable)e.preventDefault();
      moved=dx;
      track.style.transform='translateX('+(dx*.35)+'px)';
    }
    function up(){
      if(!drag){track.style.transform='';return}
      drag=false; track.style.transform='';
      if(decided==='x'){
        if(moved<-34){ idx=Math.min(list.length-1,idx+1); render() }
        else if(moved>34){ idx=Math.max(0,idx-1); render() }
      }
      moved=0;
    }
    wrap.addEventListener('mousedown',down); window.addEventListener('mousemove',move); window.addEventListener('mouseup',up);
    wrap.addEventListener('touchstart',down,{passive:true}); wrap.addEventListener('touchmove',move,{passive:false}); wrap.addEventListener('touchend',up);
    window.addEventListener('keydown',function(e){
      if(e.key==='ArrowLeft'){idx=Math.min(list.length-1,idx+1);render()}
      if(e.key==='ArrowRight'){idx=Math.max(0,idx-1);render()}
    });
    var cnt=$('cfCount'); if(cnt)cnt.textContent='١ / '+ar(list.length);
    render();
    window.__cf={next:function(){idx=Math.min(list.length-1,idx+1);render()},go:function(i){idx=i;render()}};
  })();

  /* ---------- 3. RING ---------- */
  (function(){
    var cv=$('ringCanvas'); if(!cv)return;
    var r=mkRenderer(cv,true); if(!r)return;
    var sc=new T.Scene();
    var cam=new T.PerspectiveCamera(40,1,.1,60); cam.position.set(0,1.4,7); cam.lookAt(0,0,0);
    var gold=new T.MeshPhysicalMaterial({color:0xffd27a,metalness:1,roughness:.13,clearcoat:1,emissive:0x3a2400,emissiveIntensity:.35});
    var ring=new T.Mesh(new T.TorusGeometry(1.9,.16,42,140),gold); ring.rotation.x=.62; sc.add(ring);
    var gem=new T.Mesh(new T.OctahedronGeometry(.46,0),new T.MeshPhysicalMaterial({color:0x9ff0e4,metalness:.1,roughness:.02,transmission:.9,transparent:true,opacity:.95,emissive:0x146b63,emissiveIntensity:.5}));
    gem.position.set(0,1.95,.36); gem.scale.set(1,.8,.8); sc.add(gem);
    sc.add(new T.AmbientLight(0xffffff,.75));
    var l1=new T.PointLight(0xffffff,2.2,26); l1.position.set(3,4,6); sc.add(l1);
    var l2=new T.PointLight(0xff4d7d,1.6,22); l2.position.set(-4,-2,3); sc.add(l2);
    var l3=new T.PointLight(0x2ec4b6,1.3,22); l3.position.set(0,3,-5); sc.add(l3);
    var live=false,raf=null,tx=0,ty=0,cx=0,cy=0,drag=false,lx=0,ly=0;
    var rm=null;
    function down(e){drag=true;rm=null;var t=e.touches?e.touches[0]:e;lx=t.clientX;ly=t.clientY}
    function move(e){
      if(!drag)return;var t=e.touches?e.touches[0]:e;
      var dx=t.clientX-lx, dy=t.clientY-ly;
      if(rm===null){
        if(Math.abs(dx)>Math.abs(dy)+3)rm='x';
        else if(Math.abs(dy)>6){rm='y';drag=false;return}
        else return;
      }
      if(e.cancelable)e.preventDefault();
      ty+=dx*.008;tx+=dy*.006;lx=t.clientX;ly=t.clientY;
    }
    function up(){drag=false}
    cv.addEventListener('mousedown',down);window.addEventListener('mousemove',move);window.addEventListener('mouseup',up);
    cv.addEventListener('touchstart',down,{passive:true});cv.addEventListener('touchmove',move,{passive:false});cv.addEventListener('touchend',up);
    function loop(){
      if(!live){raf=null;return} raf=requestAnimationFrame(loop);
      if(!drag)ty+=.0055;
      cx+=(tx-cx)*.07; cy+=(ty-cy)*.07;
      ring.rotation.y=cy; ring.rotation.z=Math.sin(cy*.5)*.12;
      ring.rotation.x=.62+cx*.5;
      gem.rotation.y+=.012; gem.position.y=1.95+Math.sin(performance.now()*.0014)*.06;
      r.render(sc,cam);
    }
    function resize(){sizeTo(cv,r,cam)} window.addEventListener('resize',resize); resize();
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){live=true;if(!raf)loop()}else live=false})},{threshold:.05}).observe(cv);
  })();

  /* ---------- 4. STARFIELD ---------- */
  (function(){
    var cv=$('starCanvas'); if(!cv)return;
    var r=mkRenderer(cv,false); if(!r)return;
    var sc=new T.Scene(); sc.fog=new T.FogExp2(0x04101a,.045);
    var cam=new T.PerspectiveCamera(58,1,.1,300); cam.position.z=1;
    var N=1700,pos=new Float32Array(N*3),col=new Float32Array(N*3),z=new Float32Array(N),c=new T.Color();
    for(var i=0;i<N;i++){
      pos[i*3]=(Math.random()-.5)*80; pos[i*3+1]=(Math.random()-.5)*80; pos[i*3+2]=-Math.random()*90;
      z[i]=Math.random()*.06+.012;
      c.setHSL(.45+Math.random()*.12,.6,.6+Math.random()*.35);
      col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
    }
    var g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3)); g.setAttribute('color',new T.BufferAttribute(col,3));
    var m=new T.PointsMaterial({size:.42,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:T.AdditiveBlending});
    var stars=new T.Points(g,m); sc.add(stars);
    var live=false,raf=null,mx=0,my=0;
    window.addEventListener('mousemove',function(e){mx=(e.clientX/window.innerWidth-.5)*2;my=(e.clientY/window.innerHeight-.5)*2},{passive:true});
    function loop(){
      if(!live){raf=null;return} raf=requestAnimationFrame(loop);
      var a=g.attributes.position.array;
      for(var i=0;i<N;i++){
        a[i*3+2]+=z[i]*1.7;
        if(a[i*3+2]>8){a[i*3+2]=-90;a[i*3]=(Math.random()-.5)*80;a[i*3+1]=(Math.random()-.5)*80}
      }
      g.attributes.position.needsUpdate=true;
      cam.position.x+=(mx*.9-cam.position.x)*.03;
      cam.position.y+=(-my*.6-cam.position.y)*.03;
      cam.lookAt(0,0,-30);
      r.render(sc,cam);
    }
    function resize(){sizeTo(cv,r,cam)} window.addEventListener('resize',resize); resize();
    new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){live=true;if(!raf)loop()}else live=false})},{threshold:.02}).observe(cv);
  })();

};
