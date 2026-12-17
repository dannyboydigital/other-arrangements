'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const tau=2*Math.PI;
  // Isolated item prints use one reusable renderer, including on the full file.
  const paper=document.createElement('canvas');
  const prints=new Map(),pending=new Map();
  let printer,job;
  function itemPrint(piece,look,large=false) {
    const size=large?640:256,key=piece.id+'-'+size;
    if(prints.has(key))return prints.get(key);
    const mesh=FitParts.make([piece],look,piece.id);
    const shoes=piece.category==='Shoes';
    const yaw=shoes ? .72 : piece.category==='Bags' ? .62 : .24;
    const pitch=shoes ? .39 : .12;
    const center=mesh.min.map((n,i)=>(n+mesh.max[i])/2);
    let extent=0;
    const v=mesh.vertices,c=Math.cos(yaw),s=Math.sin(yaw);
    for(let i=0;i<v.length;i+=15){
      const x=v[i]-center[0],y=v[i+1]-center[1],z=v[i+2]-center[2];
      extent=Math.max(extent,Math.abs(c*x+s*z),Math.abs(Math.cos(pitch)*y-Math.sin(pitch)*(c*z-s*x)));
    }
    if(paper.width!==size)paper.width=paper.height=size;
    printer=printer||FitParts.software(paper);
    printer.render(mesh,{center,span:extent*2.24,yaw,pitch,highlight:0},false);
    const data=paper.toDataURL('image/png');
    if(large){
      for(const k of prints.keys())if(k.endsWith('-640'))prints.delete(k);
    }
    prints.set(key,data);return data;
  }
  function work(){
    job=null;
    for(const [node,fn] of pending){
      pending.delete(node);
      if(!node.isConnected)continue;
      if(!node.getClientRects().length){watch?.observe(node);continue}
      try{
        const result=fn();
        if(!result)continue;
        node.src=result;
      }catch(err){console.warn('Could not draw garment',err)}
      break;
    }
    if(pending.size)job=requestAnimationFrame(work);
  }
  const watch=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(isIntersecting&&target.drawPrint){
        pending.set(target,target.drawPrint);watch.unobserve(target);
        if(!job)job=requestAnimationFrame(work);
      }
    }
  },{rootMargin:'120px'});
  window.printPiece=(target,piece,look,large=false)=>{
    const key=piece.id+'-'+(large?640:256);
    const draw=()=>{
      const more=FitParts.loadPrints([piece]);
      if(more)more.then(()=>{
        prints.delete(key);
        if(!target.isConnected)return;
        pending.set(target,()=>itemPrint(piece,look,large));
        if(!job)job=requestAnimationFrame(work);
      });
      if(!more||large||!watch||prints.has(key))return itemPrint(piece,look,large);
    };
    if(large||prints.has(key)||!watch){target.src=draw();return}
    target.drawPrint=draw;watch.observe(target);
  };
  window.forgetPrints=container=>container.querySelectorAll('img').forEach(img=>{
    watch?.unobserve(img);pending.delete(img);
  });

  window.createTurntable=function(inspect) {
    let canvas=$('turntable'),renderer,mesh,software=false,active=true;
    let spin=false,drag=null,velocity=0,frame,previous=0,zoom=1,pan=0;
    let current=[],hover=0,hidden=false,painted=false;
    const camera={yaw:.17,pitch:.105,center:[0,84,0],span:211,highlight:0};
    const stage=$('stage'),tip=$('hoverName');
    function fallback(){
      if(software)throw Error('Canvas unavailable');
      const next=canvas.cloneNode(false);
      canvas.replaceWith(next);canvas=next;
      software=true;renderer=FitParts.software(canvas);
      bind();
    }
    try{renderer=FitParts.studio(canvas,queue)}catch(e){console.warn('Starting software renderer',e)}
    if(!renderer)fallback();else bind();
    function draw(moving=false){
      if(!mesh||!active||hidden)return;
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const dpi=Math.min(moving?(software?500:960)/h:(software?1150:2048)/h,Math.max(2,devicePixelRatio||1),2.8);
      const width=Math.round(w*dpi),height=Math.round(h*dpi);
      if(width!==canvas.width||height!==canvas.height){canvas.width=width;canvas.height=height}
      camera.span=Math.max(211,112*h/w)/zoom;
      camera.center[1]=84+pan;camera.highlight=hover;
      try{renderer.render(mesh,camera,moving);painted=true}
      catch(err){if(software)throw err;console.warn(err);fallback();draw()}
      $('smaller').disabled=zoom<=1;
      $('bigger').disabled=zoom>=2.5;
      stage.classList.toggle('zoomed',zoom>1);
    }
    function animate(now){
      frame=null;
      if(!active||document.hidden||hidden)return;
      const delta=clamp(now-previous,1,48);previous=now;
      if(spin)camera.yaw+=delta*.00064;
      if(velocity){camera.yaw+=velocity*delta;velocity*=Math.exp(-delta/175);if(Math.abs(velocity)<.00015)velocity=0}
      const playing=spin||!!velocity;
      draw(playing||!!drag);
      if(playing)queue();
    }
    function queue(){if(!frame)frame=requestAnimationFrame(animate)}
    function spinning(value){
      spin=value;velocity=0;previous=performance.now();
      $('spin').setAttribute('aria-pressed',String(spin));
      if(value)stage.classList.add('touched');
      queue();
    }
    function setZoom(v){
      zoom=clamp(v,1,2.5);pan=zoom>1?Math.min(27,(zoom-1)*39):0;
      stage.classList.add('touched');queue();
    }
    function reset(){
      spinning(false);zoom=1;pan=0;camera.yaw=0;camera.pitch=.105;
      queue();
    }
    function at(event){
      const r=canvas.getBoundingClientRect();
      if(!r.width||!r.height||!painted)return 0;
      const x=Math.floor((event.clientX-r.left)*canvas.width/r.width);
      const y=Math.floor((event.clientY-r.top)*canvas.height/r.height);
      if(x<0||y<0||x>=canvas.width||y>=canvas.height)return 0;
      const code=renderer.pick(x,y);
      return current[code-1]?code:0;
    }
    function highlight(code,event){
      if(code!==hover){
        hover=code;
        for(const card of $('pieceList').children)card.classList.toggle('lit',!!code&&card.dataset.id===current[code-1].id);
        queue();
      }
      tip.hidden=!code||!event;
      canvas.classList.toggle('over',!!code);
      if(!tip.hidden){
        tip.textContent=current[code-1].name;
        const r=stage.getBoundingClientRect();
        tip.style.left=clamp(event.clientX-r.left+14,0,r.width-tip.offsetWidth)+'px';
        tip.style.top=Math.max(0,event.clientY-r.top-39)+'px';
      }
    }
    function bind(){
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();fallback();draw();
      },{once:true});
      canvas.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        spinning(false);highlight(0);canvas.setPointerCapture(e.pointerId);
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,angle:camera.yaw,pan,time:e.timeStamp,speed:0,moved:false};
      });
      canvas.addEventListener('pointermove',e=>{
        if(!drag){
          if(e.pointerType==='mouse'&&!spin&&!velocity)highlight(at(e),e);
          return;
        }
        if(e.pointerId!==drag.id)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(dx,dy)<6)return;
        drag.moved=true;stage.classList.add('touched');
        const gain=tau/Math.max(340,canvas.clientWidth*.87);
        camera.yaw=drag.angle+gain*dx;
        if(zoom>1)pan=clamp(drag.pan+dy*camera.span/canvas.clientHeight,-84+95/zoom,99-95/zoom);

        const delta=Math.max(8,e.timeStamp-drag.time);
        drag.speed=.45*drag.speed+.55*gain*(e.clientX-drag.last)/delta;
        drag.last=e.clientX;drag.time=e.timeStamp;queue();
      });
      function release(e){
        if(!drag||e.pointerId!==drag.id)return;
        const previous=drag;drag=null;
        if(e.type==='pointerup'){
          if(previous.moved||Math.hypot(e.clientX-previous.x,e.clientY-previous.y)>7){
            if(!reduced.matches&&e.timeStamp-previous.time<70)velocity=clamp(previous.speed,-.009,.009);
          }else{
            const piece=current[at(e)-1];
            if(piece)inspect(piece.id);
          }
        }
        queue();
      }
      for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);
      canvas.addEventListener('pointerleave',()=>highlight(0));
      canvas.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-',' '].includes(e.key))return;
        e.preventDefault();
        if(e.key===' ')return spinning(!spin);
        spinning(false);
        if(e.key==='Home')reset();
        if(e.key==='+'||e.key==='-')setZoom(zoom+(e.key==='+'?.5:-.5));
        if(e.key==='ArrowLeft'||e.key==='ArrowRight')camera.yaw+=(e.key==='ArrowLeft'?-1:1)*Math.PI/8;
        if(e.key==='ArrowUp'||e.key==='ArrowDown'){
          const dir=e.key==='ArrowUp'?1:-1;
          if(zoom>1)pan=clamp(pan+dir*15,-84+95/zoom,99-95/zoom);
        }
        stage.classList.add('touched');queue();
      });
    }
    $('spin').onclick=()=>spinning(!spin);
    $('bigger').onclick=()=>setZoom(zoom+.5);
    $('smaller').onclick=()=>setZoom(zoom-.5);
    $('reset').onclick=reset;
    function expand(value){
      document.body.classList.toggle('expanded',value);
      $('expand').setAttribute('aria-pressed',String(value));
      $('expand').title=value?'Exit expanded view':'Expand view';
      $('expand').setAttribute('aria-label',$('expand').title);
      queue();
    }
    $('expand').onclick=()=>expand(!document.body.classList.contains('expanded'));
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false);
    });
    window.addEventListener('resize',queue);
    if(window.ResizeObserver)new ResizeObserver(queue).observe(stage);
    document.addEventListener('visibilitychange',queue);
    return {
      show(look,pieces,keep=false){
        highlight(0);current=pieces;drag=null;velocity=0;
        if(!keep){zoom=1;pan=0;camera.yaw=.17}
        mesh=FitParts.make(pieces,look);
        draw();
        // While images decode, the complete fitted mesh remains interactive.
        // Ignore late completions after a change of look.
        FitParts.loadPrints(pieces)?.then(()=>{
          if(current!==pieces)return;
          mesh=FitParts.make(pieces,look);
          queue();
        });
      },
      hover(id){if(!spin&&!drag)highlight(current.findIndex(p=>p.id===id)+1)},
      active(value){active=value;if(!value)spinning(false);else queue()},
      modal(value){hidden=value;highlight(0);if(!value)queue()},
      collapse(){expand(false)}
    };
  };
})();
