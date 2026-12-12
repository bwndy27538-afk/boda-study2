/* ============================================================
   v4 — one brass reel, lit by a lamp (single WebGL context)
   ============================================================ */
(function(){
  var cv=$('reelCanvas');
  if(!cv||!window.THREE)return;
  var T=window.THREE, r=null, scene=null, cam=null, reel=null, raf=0, live=false, booted=false;

  function mk(){
    r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true});
    r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    r.toneMapping=T.ACESFilmicToneMapping;
    r.toneMappingExposure=1.0;
    if(T.sRGBEncoding!==undefined) r.outputEncoding=T.sRGBEncoding;
    scene=new T.Scene();
    cam=new T.PerspectiveCamera(42,1,.1,100);
    cam.position.set(0,0,6.4);

    var hemi=new T.HemisphereLight(0xffe6c0,0x2a1710,.55); scene.add(hemi);
    var key=new T.DirectionalLight(0xffd9a0,1.5); key.position.set(2.4,3.2,4); scene.add(key);
    var rim=new T.DirectionalLight(0xff8f5a,.75); rim.position.set(-3.4,-1.6,2); scene.add(rim);
    var fill=new T.DirectionalLight(0xa8703c,.4); fill.position.set(0,-3,-2); scene.add(fill);

    var brass=new T.MeshStandardMaterial({color:0xb98b3f,roughness:.32,metalness:.92,emissive:0x2a1400,emissiveIntensity:.35});
    var brassDark=new T.MeshStandardMaterial({color:0x6d4f22,roughness:.45,metalness:.9});
    var filmMat=new T.MeshStandardMaterial({color:0x140d0a,roughness:.7,metalness:.1,transparent:true,opacity:.92});

    reel=new T.Group(); scene.add(reel);

    /* the two plates */
    [ .22, -.22 ].forEach(function(z){
      var ring=new T.Mesh(new T.TorusGeometry(1.55,.055,14,72),brass);
      ring.position.z=z; reel.add(ring);
      var inner=new T.Mesh(new T.TorusGeometry(.52,.05,12,48),brass);
      inner.position.z=z; reel.add(inner);
      for(var i=0;i<6;i++){
        var a=i/6*Math.PI*2;
        var sp=new T.Mesh(new T.CylinderGeometry(.035,.035,1.03,8),brass);
        sp.position.set(Math.cos(a)*1.03,Math.sin(a)*1.03,z);
        sp.rotation.z=a-Math.PI/2; reel.add(sp);
      }
    });

    /* the film wound on the hub */
    var hub=new T.Mesh(new T.CylinderGeometry(.5,.5,.42,40),filmMat);
    hub.rotation.x=Math.PI/2; reel.add(hub);
    var core=new T.Mesh(new T.CylinderGeometry(.2,.2,.5,28),brassDark);
    core.rotation.x=Math.PI/2; reel.add(core);

    /* a thin rim of exposed film catching the light */
    var edge=new T.Mesh(new T.TorusGeometry(.5,.028,10,48),new T.MeshStandardMaterial({color:0x3a1b12,roughness:.5,metalness:.3}));
    edge.position.z=.215; reel.add(edge);

    reel.rotation.x=-.42; reel.rotation.z=.16;

    var glow=new T.Mesh(new T.SphereGeometry(3.4,24,18),new T.MeshBasicMaterial({color:0x3a1c0c,transparent:true,opacity:.16,side:T.BackSide}));
    scene.add(glow);

    live=true; booted=true;
    resize(); tick(0);
  }

  function resize(){
    if(!r)return;
    var w=cv.clientWidth||300, h=cv.clientHeight||300;
    r.setSize(w,h,false);
    cam.aspect=w/h; cam.updateProjectionMatrix();
  }

  function tick(t){
    if(!live)return;
    raf=requestAnimationFrame(tick);
    var s=t/1000;
    if(reel){
      reel.rotation.y=Math.sin(s*.28)*.55;
      reel.rotation.x=-.42+Math.sin(s*.19)*.09;
      reel.rotation.z=.16+Math.sin(s*.13)*.05;
    }
    r.render(scene,cam);
  }

  function stop(){
    live=false;
    if(raf){ cancelAnimationFrame(raf); raf=0 }
    if(r){ try{ r.dispose() }catch(e){} try{ r.forceContextLoss() }catch(e){} r=null }
    scene=null; reel=null; booted=false;
  }

  function boot(){
    if(booted)return;
    try{ mk() }catch(e){ stop() }
  }

  window.addEventListener('resize',resize,{passive:true});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting) boot();
        else if(booted) stop();
      });
    },{rootMargin:'420px 0px'});
    io.observe(cv);
  }else{
    boot();
  }
})();
