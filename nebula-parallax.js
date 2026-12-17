/* AstroLife website backdrop: offline-rendered nebula textures, scroll-driven 2D compositor.
   No game generator or gameplay code is included. */
(() => {
  'use strict';
  const canvas = document.getElementById('cosmic-backdrop');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const planes = [
    {file:'nebula-far.webp', depth:.08},
    {file:'nebula-mid.webp', depth:.34},
    {file:'nebula-near.webp', depth:.48}
  ];
  let width=1,height=1,dpr=1,raf=0,ready=false,px=0,py=0;
  let seed=21771;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const stars=[];
  [.08,.11,.22,.54,.78].forEach((depth,tier)=>{
    for(let i=0;i<[150,105,82,52,21][tier];i++){
      stars.push({x:(random()-.5)*3100,y:(random()-.5)*3100,depth,
        radius:(.45+random()*1.25)*(.55+tier*.23),alpha:.18+random()*.62,
        flare:tier>=3&&random()>.86,tint:random()>.77?'#b4eaff':'#d6fff5'});
    }
  });
  const sprites=new Map();
  function starSprite(color){
    if(sprites.has(color))return sprites.get(color);
    const c=document.createElement('canvas');c.width=c.height=64;
    const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);
    r.addColorStop(0,'#fff');r.addColorStop(.12,color);r.addColorStop(.24,color+'88');r.addColorStop(.58,color+'18');r.addColorStop(1,color+'00');
    g.fillStyle=r;g.fillRect(0,0,64,64);sprites.set(color,c);return c;
  }
  function resize(){
    width=Math.max(1,window.innerWidth);height=Math.max(1,window.innerHeight);
    dpr=Math.min(window.devicePixelRatio||1,1.25,Math.sqrt(1500000/(width*height)));
    canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
    schedule();
  }
  function sample(plane,viewW,viewH,travel,axis,mask){
    const image=plane.image,tw=image.naturalWidth/2,th=image.naturalHeight;
    const sw=viewW/2400*tw,sh=viewH/2800*th;
    const sx=(1200+axis*plane.depth-viewW/2)/2400*tw;
    const sy=(1400+travel*plane.depth-viewH/2)/2800*th;
    ctx.drawImage(image,(mask?tw:0)+sx,sy,sw,sh,0,0,canvas.width,canvas.height);
  }
  function draw(){
    raf=0;if(!ready||document.hidden)return;
    const maxScroll=Math.max(1,document.documentElement.scrollHeight-height);
    const progress=reduced.matches ? .5 :Math.max(0,Math.min(1,window.scrollY/maxScroll));
    const travel=(progress-.5)*1600+(reduced.matches?0:py*55);
    const axis=reduced.matches?0:px*100;
    const worldPerCss=Math.min(1700/width,1500/height);
    const viewW=width*worldPerCss,viewH=height*worldPerCss;
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    sample(planes[0],viewW,viewH,travel,axis,false);
    for(let i=1;i<planes.length;i++){
      ctx.globalCompositeOperation='multiply';sample(planes[i],viewW,viewH,travel,axis,true);
      ctx.globalCompositeOperation='lighter';sample(planes[i],viewW,viewH,travel,axis,false);
    }
    ctx.globalCompositeOperation='screen';
    for(const s of stars){
      const x=(width/2+(s.x-axis*s.depth)/worldPerCss)*dpr;
      const y=(height/2+(s.y-travel*s.depth)/worldPerCss)*dpr;
      const r=s.radius*dpr;
      if(x<-15||x>canvas.width+15||y<-15||y>canvas.height+15)continue;
      ctx.globalAlpha=s.alpha;
      ctx.drawImage(starSprite(s.tint),x-r*5,y-r*5,r*10,r*10);
      if(s.flare){ctx.globalAlpha=s.alpha*.45;ctx.fillStyle=s.tint;ctx.fillRect(x-r*5,y-.4*dpr,r*10,.8*dpr);ctx.fillRect(x-.4*dpr,y-r*5,.8*dpr,r*10);}
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  function schedule(){if(ready&&!raf&&!document.hidden)raf=requestAnimationFrame(draw);}
  function load(plane){return new Promise((resolve,reject)=>{
    const image=new Image();image.onload=()=>{plane.image=image;resolve();};
    image.onerror=reject;image.src=plane.file;
  });}
  Promise.all(planes.map(load)).then(()=>{
    resize();ready=true;draw();document.body.classList.add('cosmic-ready');
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',resize,{passive:true});
    window.addEventListener('pointermove',e=>{if(reduced.matches||e.pointerType!=='mouse')return;px=e.clientX/width*2-1;py=e.clientY/height*2-1;schedule();},{passive:true});
    document.addEventListener('visibilitychange',schedule);
    reduced.addEventListener?.('change',schedule);
    if('ResizeObserver' in window)new ResizeObserver(schedule).observe(document.body);
  }).catch(()=>{/* Original static background remains visible if artwork cannot load. */});
})();