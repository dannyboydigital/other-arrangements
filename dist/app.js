'use strict';
(() => {
  const data=window.OA_DATA,model=window.OA_FLOW,byId=new Map(data.looks.map(l=>[l.id,l])),pieces=new Map(data.pieces.map(p=>[p.id,p]));
  const main=document.querySelector('main'),dialog=document.querySelector('#photo-dialog'),filters=document.querySelector('#filter-dialog');
  const state={view:'core',palette:'all',direction:'all',piece:'all',index:0};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset=p=>window.OA_ASSETS?.[p]||p;
  let list=[],cards=[],saved=new Set(),notes=false,drag=null,suppressClickUntil=0,wheelTotal=0,wheelAt=0,wheelMoveAt=0,toastTimer;
  try{saved=new Set(JSON.parse(localStorage.getItem('other-arrangements-saved')||'[]').filter(id=>byId.has(id)));notes=localStorage.getItem('other-arrangements-notes')==='true';}catch{}
  main.innerHTML='<section id="coverflow" class="coverflow" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Lookbook pages"><p class="sr-only">Swipe or drag to flick through pages. Use the left and right arrow keys, or the page slider.</p><div class="flow-lane"></div></section><div class="flow-toolbar"><button data-step="-1">Previous</button><div class="scrubber"><label class="sr-only" for="page-position">Lookbook page</label><input id="page-position" type="range" min="0" max="0" value="0" step="1"><output id="page-counter"></output></div><button data-step="1">Next</button></div><section id="active-look" aria-labelledby="look-heading"></section><details id="saved-tools" hidden><summary>Saved look names</summary><textarea id="saved-names" aria-label="Saved look names" readonly rows="6"></textarea><button data-copy-saved>Copy names</button></details><p id="page-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p>';
  const stage=document.querySelector('#coverflow'),lane=document.querySelector('.flow-lane'),range=document.querySelector('#page-position'),counter=document.querySelector('#page-counter'),active=document.querySelector('#active-look'),live=document.querySelector('#page-status');
  const current=()=>list[state.index],names=l=>l.items.map(id=>pieces.get(id).label);
  const bookmark=on=>'<svg viewBox="0 0 24 30" fill="'+(on?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 2h16v25l-8-5-8 5z"/></svg>';
  function card(l,i){
    const page=l.pageImage,pair=l.underneath||l.alternative,pairLabel=l.underneath?'Underneath':l.alternative?.label||'Alternative';
    const picture=page?'<img class="page-art" data-src="'+esc(asset(page))+'" alt="'+esc(l.title+', lookbook PDF page')+'" width="675" height="1050" decoding="async">':'<figure class="fallback-polaroid"><img data-src="'+esc(asset(l.image))+'" alt="'+esc(l.title)+'" width="900" height="1350" decoding="async"><figcaption><img data-src="'+esc(asset(l.caption))+'" alt="'+esc(l.title)+'"></figcaption></figure>';
    return '<article class="flow-card" data-index="'+i+'" aria-label="'+esc(l.title)+'" aria-hidden="true" style="visibility:hidden">'+'<div class="page-surface">'+picture+'<button class="page-open" data-open-page="'+l.id+'" aria-label="Enlarge page: '+esc(l.title)+'" tabindex="-1"></button><button class="page-hotspot '+(pair?'paired-main':'single-main')+'" data-photo="'+l.id+'" aria-label="Enlarge outfit: '+esc(l.title)+'" tabindex="-1"></button>'+(pair?'<button class="page-hotspot under-area" data-photo="'+l.id+'" data-under aria-label="Enlarge '+esc(pairLabel)+': '+esc(l.title)+'" tabindex="-1"></button>':'')+'</div>'+(page?'<div class="reflection" aria-hidden="true"><div class="reflect-surface"><img data-src="'+esc(asset(page))+'" alt="" width="675" height="1050"></div></div>':'')+'</article>';
  }
  function syncNotes(){
    document.body.classList.toggle('notes-on',notes);
    const n=document.querySelector('#notes');n.setAttribute('aria-pressed',String(notes));n.innerHTML='Notes <span>'+(notes?'On':'Off')+'</span>';
  }
  function updateDetails(){
    const l=current();if(!l){active.innerHTML='';live.textContent='';return;}
    const t=data.themes.find(t=>t.id===l.theme),colour=data.palettes.find(p=>p.id===l.palette).title;
    const pdf=window.OA_STANDALONE?(data.pdf?.webUrl||data.pdf?.libraryUrl):data.pdf?.url;
    const pdfLink=pdf?'<a id="pdf-link" href="'+esc(pdf+(window.OA_STANDALONE?'':'#page='+l.pdfPage))+'" target="_blank" rel="noopener">PDF</a>':'';
    active.innerHTML='<h1 id="look-heading" class="sr-only">'+esc(l.title)+'</h1><div class="look-actions"><span class="context">'+esc(colour+(t?' / '+t.title:' / The edit'))+'</span><button data-open-page="'+l.id+'">Open page</button>'+pdfLink+'<button class="save" data-save="'+l.id+'" aria-pressed="'+saved.has(l.id)+'" aria-label="'+(saved.has(l.id)?'Unsave ':'Save ')+esc(l.title)+'">'+bookmark(saved.has(l.id))+'</button></div><details class="piece-list"><summary>Pieces · '+l.items.length+'</summary><p>'+names(l).map(esc).join(' · ')+'</p></details><div class="notes-body"><h2>'+esc(l.title)+'</h2><p class="why">'+esc(l.why)+'</p><p>'+esc(l.wear)+'</p>'+((l.underneath||l.alternative)?'<p class="under-note">'+esc(l.underneath?'Underneath':l.alternative.label)+': '+esc((l.underneath||l.alternative).wear)+'</p>':'')+(l.annotations?.length?'<ul>'+l.annotations.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':'')+(l.outside?'<p>'+esc(l.outside.note)+'</p>':'')+(t?'<details class="inspiration"><summary>'+esc(t.title)+'</summary><p>'+esc(t.scene+' · '+t.designer)+'</p><p>'+esc(t.observed)+'</p><p>'+esc(t.styling)+'</p>'+(t.forecast?'<p>'+esc(t.forecast)+'</p>':'')+'<div class="sources">'+t.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.label)+'</a>').join('')+'</div></details>':'')+'</div><nav class="related" aria-label="Related looks">'+l.related.map(id=>'<button data-jump="'+id+'">'+esc(byId.get(id).title)+'</button>').join('')+'</nav>';
    counter.textContent=String(state.index+1).padStart(2,'0')+' / '+list.length;range.value=state.index;
    range.setAttribute('aria-valuetext',l.title+', '+(state.index+1)+' of '+list.length);
    document.querySelector('[data-step="-1"]').disabled=state.index===0;document.querySelector('[data-step="1"]').disabled=state.index===list.length-1;
    live.textContent=l.title+'. '+(state.index+1)+' of '+list.length+'.';
  }
  function paint(position=state.index){
    const width=cards[0]?.offsetWidth||330;
    cards.forEach((n,i)=>{
      const offset=i-position,p=model.pose(offset,width),selected=i===state.index;
      n.style.visibility=Math.abs(offset)<=5?'visible':'hidden';n.style.willChange=Math.abs(offset)<=5?'transform':'auto';n.style.opacity=p.opacity;n.style.zIndex=p.order;n.style.transform='translate(-50%,-50%) translateX('+p.x+'px) translateZ('+p.z+'px) rotateY('+p.angle+'deg)';n.style.filter='brightness('+p.brightness+')';
      n.dataset.active=String(selected);n.setAttribute('aria-hidden',String(!selected));n.querySelectorAll('button').forEach(b=>b.tabIndex=selected?0:-1);
      if(Math.abs(offset)<=5)n.querySelectorAll('[data-src]').forEach(img=>{img.src=img.dataset.src;img.removeAttribute('data-src');});
    });
  }
  function move(i){
    if(!list.length)return;state.index=model.clamp(i,0,list.length-1);paint();updateDetails();
    try{localStorage.setItem('other-arrangements-position-'+state.view,current().id);}catch{}
  }
  function syncFilters(){
    document.querySelectorAll('[data-view]').forEach(n=>{if(n.dataset.view===state.view)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});
    document.querySelectorAll('[data-palette]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.palette===state.palette)));
    document.querySelector('.direction-wrap').hidden=state.view!=='explore';document.querySelector('#direction').value=state.direction;document.querySelector('#piece').value=state.piece;
    document.querySelector('.saved-count').textContent=saved.size?' '+saved.size:'';
    document.querySelector('[data-view="core"] span').textContent=data.looks.filter(l=>l.collection==='core').length;
    document.querySelector('[data-view="explore"] span').textContent=data.looks.filter(l=>l.collection==='explore').length;
    document.querySelector('#saved-tools').hidden=state.view!=='saved'||!saved.size;
    document.querySelector('#saved-names').value=[...saved].map(id=>byId.get(id).title).join('\n');
    const count=[state.palette,state.direction,state.piece].filter(x=>x!=='all').length;
    const b=document.querySelector('#filter-button');b.textContent=count?'Filter · '+count:'Filter';b.setAttribute('aria-pressed',String(count>0));
    document.querySelector('#filter-result').textContent=list.length+(list.length===1?' look':' looks');
  }
  function render(desired){
    const previous=desired||current()?.id;list=model.select(data,state,saved);state.index=Math.max(0,list.findIndex(l=>l.id===previous));lane.innerHTML=list.map(card).join('');cards=Array.from(lane.querySelectorAll('.flow-card'));
    stage.classList.toggle('is-empty',!list.length);document.querySelector('.flow-toolbar').hidden=!list.length;
    if(!list.length)lane.innerHTML='<div class="empty"><p>'+(state.view==='saved'?'Save the looks you want to come back to.':'No looks with these filters.')+'</p>'+(state.view==='saved'&&!saved.size?'<button data-browse>Browse the edit</button>':'<button data-reset>Clear filters</button>')+'</div>';
    range.max=Math.max(0,list.length-1);paint();updateDetails();syncFilters();document.title=(state.view==='core'?'':(state.view==='saved'?'Saved':state.view==='all'?'Piece selections':'Further out')+' — ')+'Other Arrangements';
  }
  function route(){
    const hash=location.hash.slice(1);if(hash==='main'||hash==='top'){stage.focus({preventScroll:true});return;}
    state.palette=state.direction=state.piece='all';let id;
    if(hash.startsWith('piece-')&&pieces.has(hash.slice(6))){state.view='all';state.piece=hash.slice(6);}
    else if(hash.startsWith('look-')&&byId.has(hash.slice(5))){id=hash.slice(5);state.view=byId.get(id).collection;}
    else{state.view=['core','explore','saved'].includes(hash)?hash:'core';try{id=localStorage.getItem('other-arrangements-position-'+state.view);}catch{}}
    render(id);window.scrollTo({top:0,behavior:'instant'});if(hash.startsWith('look-'))stage.focus({preventScroll:true});
  }
  function openImage(id,under,page){
    const l=byId.get(id);if(!l)return;const pageView=page&&!!l.pageImage,image=document.querySelector('#viewer-image'),caption=document.querySelector('#viewer-caption');
    const pair=l.underneath||l.alternative,label=l.underneath?'Underneath':l.alternative?.label||'Alternative';image.src=asset(pageView?l.pageImage:under?pair.image:l.image);image.alt=l.title+(under?', '+label:pageView?', PDF page '+l.pdfPage:'');
    caption.src=asset(under?(l.underneath?'assets/underneath-label.svg':l.alternative.caption):l.caption);caption.alt=under?l.title+' — '+label:l.title;caption.parentElement.hidden=pageView;
    dialog.classList.toggle('is-page',pageView);dialog.setAttribute('aria-label',image.alt);dialog.showModal();
  }
  function toast(message){
    const box=document.querySelector('.toast');box.textContent=message;box.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.classList.remove('visible'),1800);
  }
  document.addEventListener('click',async event=>{
    const b=event.target.closest('button,a');if(!b)return;const cover=b.closest('.flow-card');
    if(cover){if(performance.now()<suppressClickUntil){event.preventDefault();return;}const i=Number(cover.dataset.index);if(i!==state.index){event.preventDefault();move(i);return;}}
    if(b.id==='close-photo')dialog.close();else if(b.id==='filter-button')filters.showModal();else if(b.id==='close-filters')filters.close();
    else if(b.id==='notes'){notes=!notes;syncNotes();try{localStorage.setItem('other-arrangements-notes',String(notes));}catch{}}
    else if(b.hasAttribute('data-copy-saved')){const field=document.querySelector('#saved-names');try{await navigator.clipboard.writeText(field.value);toast('Saved names copied');}catch{field.focus();field.select();toast('Select and copy the names below');}}
    else if(b.hasAttribute('data-step'))move(state.index+Number(b.dataset.step));
    else if(b.hasAttribute('data-open-page'))openImage(b.dataset.openPage,false,true);
    else if(b.hasAttribute('data-photo'))openImage(b.dataset.photo,b.hasAttribute('data-under'),false);
    else if(b.hasAttribute('data-palette')){state.palette=b.dataset.palette;render();}
    else if(b.hasAttribute('data-reset')){if(state.view==='all'){location.hash='#core';return;}state.palette=state.direction=state.piece='all';render();}
    else if(b.hasAttribute('data-browse'))location.hash='#core';
    else if(b.hasAttribute('data-save')){
      const id=b.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);let durable=true;
      try{localStorage.setItem('other-arrangements-saved',JSON.stringify([...saved]));}catch{durable=false;}
      if(state.view==='saved')render();else{updateDetails();syncFilters();}
      toast(saved.has(id)?(durable?'Saved on this device':'Saved for this visit'):'Removed from saved');
    }else if(b.hasAttribute('data-jump')){const h='#look-'+b.dataset.jump;if(location.hash===h)route();else location.hash=h;}
    else if(b.hasAttribute('data-view')&&location.hash===b.getAttribute('href')){event.preventDefault();route();}
  });
  document.querySelector('#direction').innerHTML='<option value="all">All directions</option>'+data.themes.map(t=>'<option value="'+t.id+'">'+esc(t.title)+'</option>').join('');
  document.querySelector('#direction').addEventListener('change',e=>{state.direction=e.target.value;render();});
  const categories=Array.from(new Set(data.pieces.map(p=>p.category)));
  document.querySelector('#piece').innerHTML='<option value="all">All '+data.pieces.length+' pieces</option>'+categories.map(c=>'<optgroup label="'+esc(c)+'">'+data.pieces.filter(p=>p.category===c).sort((a,b)=>a.label.localeCompare(b.label)).map(p=>'<option value="'+p.id+'">'+esc(p.label)+' ('+data.looks.filter(l=>l.items.includes(p.id)).length+')</option>').join('')+'</optgroup>').join('');
  document.querySelector('#piece').addEventListener('change',e=>{
    if(state.view==='saved'){state.piece=e.target.value;render();return;}
    const hash=e.target.value==='all'?'#core':'#piece-'+e.target.value;
    if(location.hash===hash)route();else location.hash=hash;
  });
  range.addEventListener('input',e=>move(Number(e.target.value)));
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||!list.length)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,at:performance.now(),velocity:0,origin:state.index,moved:false};
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)))return;
    if(!drag.moved){drag.moved=true;stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');}
    const now=performance.now(),dt=now-drag.at;if(dt>0)drag.velocity=.4*drag.velocity+.6*(e.clientX-drag.lastX)/dt;drag.lastX=e.clientX;drag.at=now;
    paint(model.clamp(drag.origin-dx/Math.max(120,(cards[0]?.offsetWidth||330)*.65),-.16,list.length-.84));
  });
  function releasePointer(e,cancelled){
    if(!drag||drag.id!==e.pointerId)return;const g=drag;drag=null;stage.classList.remove('is-dragging');
    if(g.moved){suppressClickUntil=performance.now()+350;const step=Math.max(120,(cards[0]?.offsetWidth||330)*.65),v=performance.now()-g.at>100?0:g.velocity;move(cancelled?g.origin:model.release(g.origin,e.clientX-g.x,v,step,list.length));}
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  }
  stage.addEventListener('pointerup',e=>releasePointer(e,false));stage.addEventListener('pointercancel',e=>releasePointer(e,true));
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||!list.length)return;const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!delta)return;e.preventDefault();
    const now=performance.now();if(now-wheelAt>180)wheelTotal=0;wheelAt=now;wheelTotal+=delta;
    if(Math.abs(wheelTotal)>36&&now-wheelMoveAt>180){move(state.index+Math.sign(wheelTotal));wheelTotal=0;wheelMoveAt=now;}
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(dialog.open||filters.open||e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    const i={ArrowLeft:state.index-1,ArrowRight:state.index+1,PageUp:state.index-1,PageDown:state.index+1,Home:0,End:list.length-1}[e.key];
    if(i!==undefined){e.preventDefault();move(i);}
  });
  for(const modal of [dialog,filters])modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  window.addEventListener('hashchange',route);window.addEventListener('resize',()=>paint());syncNotes();route();
  if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!window.OA_STANDALONE)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
