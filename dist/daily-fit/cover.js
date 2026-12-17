'use strict';
(async()=>{
  const link=document.querySelector('.room'),canvas=link.querySelector('canvas');
  // The link defines the outfit for both the preview and the dressing room.
  const lookId=new URL(link.href).searchParams.get('look');
  const [looks,pieces]=await Promise.all(['looks','garment-index'].map(n=>fetch(n+'.json?v=9').then(r=>r.json())));
  const look=looks.find(l=>l.id===lookId);
  const outfit=look.items.map(id=>pieces.find(p=>p.id===id));
  await FitParts.loadPrints(outfit);
  const mesh=FitParts.make(outfit,look);
  const front=.17;
  const camera={center:[0,84,0],yaw:front,pitch:.105,highlight:0,span:205};
  let renderer;
  try{renderer=FitParts.studio(canvas,()=>draw())}catch{}
  const draw=()=>renderer.render(mesh,camera,false);
  if(!renderer){
    const other=canvas.cloneNode();canvas.replaceWith(other);
    renderer=FitParts.software(other);
  }else if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    let frame;
    link.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const r=link.getBoundingClientRect();
      camera.yaw=front+((e.clientX-r.left)/r.width-.5)*1.7;
      if(!frame)frame=requestAnimationFrame(()=>{frame=null;draw()});
    });
    link.addEventListener('pointerleave',()=>{camera.yaw=front;draw()});
  }
  draw();link.classList.add('ready');
  window.addEventListener('pageshow',draw);
})().catch(()=>{});
