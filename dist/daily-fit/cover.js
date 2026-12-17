'use strict';
(async()=>{
  const link=document.querySelector('.room'),canvas=link.querySelector('canvas');
  const [looks,pieces]=await Promise.all(['looks','garment-index'].map(n=>fetch(n+'.json').then(r=>r.json())));
  const look=looks.find(l=>l.id==='short-red');
  const mesh=FitParts.make(look.items.map(id=>pieces.find(p=>p.id===id)),look);
  const camera={center:[0,84,0],yaw:.28,pitch:.105,highlight:0,span:205};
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
      camera.yaw=.28+((e.clientX-r.left)/r.width-.5)*1.7;
      if(!frame)frame=requestAnimationFrame(()=>{frame=null;draw()});
    });
    link.addEventListener('pointerleave',()=>{camera.yaw=.28;draw()});
  }
  draw();link.classList.add('ready');
  window.addEventListener('pageshow',draw);
})().catch(()=>{});
