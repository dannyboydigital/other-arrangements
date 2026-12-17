'use strict';
(() => {
  const source=window.OA_DATA;
  // Leave the original archive and its deep links intact. Only show the Edit
  // in the lookbook reached from the two-way entrance.
  const archive=location.hash==='#explore'||source.looks.some(l=>l.collection==='explore'&&location.hash==='#look-'+l.id);
  const edited=source.looks.filter(l=>l.collection==='core'&&!l.items.some(id=>['9734','9736','9756'].includes(id)));
  const data=archive?source:{...source,looks:edited.map(l=>({...l,related:l.related.filter(id=>edited.some(r=>r.id===id))})),pieces:source.pieces.filter(p=>edited.some(l=>l.items.includes(p.id)))};
  const extra=document.querySelector('[data-view="explore"]');if(extra){extra.hidden=!archive;extra.style.display=archive?'':'none';}
  const model=window.OA_FLOW,byId=new Map(data.looks.map(l=>[l.id,l])),pieces=new Map(data.pieces.map(p=>[p.id,p]));
  const main=document.querySelector('main'),dialog=document.querySelector('#photo-dialog'),filters=document.querySelector('#filter-dialog');
  const state={view:'core',palette:'all',direction:'all',piece:'all',index:0};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const asset=p=>window.OA_ASSETS?.[p]||p;
  const compact=matchMedia('(orientation: landscape) and (max-height: 600px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let list=[],cards=new Map(),saved=new Set(),notes=false,drag=null,suppressClickUntil=0,toastTimer,position=0,cardWidth=0,motionFrame=0,paintFrame=0,wheelTimer=0,compactMode=null;
  try{saved=new Set(JSON.parse(localStorage.getItem('other-arrangements-saved')||'[]').filter(id=>byId.has(id)));notes=localStorage.getItem('other-arrangements-notes')==='true';}catch{}
  main.innerHTML='<div class="flow-view"><section id="coverflow" class="coverflow" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Lookbook pages"><p class="sr-only">Swipe or drag to flick through pages. Use the left and right arrow keys, or the page slider.</p><div class="flow-lane"></div></section><div class="flow-toolbar"><button data-step="-1">Previous</button><div class="scrubber"><label class="sr-only" for="page-position">Lookbook page</label><input id="page-position" type="range" min="0" max="0" value="0" step="1"><output id="page-counter"></output></div><button data-step="1">Next</button><button id="flow-save" class="save flow-save" hidden></button><button id="details-open" aria-haspopup="dialog" aria-controls="details-dialog" hidden>Details</button></div></div><section id="active-look" aria-labelledby="look-heading"></section><details id="saved-tools" hidden><summary>Saved look names</summary><textarea id="saved-names" aria-label="Saved look names" readonly rows="6"></textarea><button data-copy-saved>Copy names</button></details><p id="page-status" class="sr-only" role="status" aria-live="polite" aria-atomic="true"></p>';
  const stage=document.querySelector('#coverflow'),lane=document.querySelector('.flow-lane'),range=document.querySelector('#page-position'),counter=document.querySelector('#page-counter'),active=document.querySelector('#active-look'),live=document.querySelector('#page-status');
  const details=document.querySelector('#details-dialog'),detailSlot=document.querySelector('#details-content'),detailTitle=document.querySelector('#details-title'),savedTools=document.querySelector('#saved-tools'),flowSave=document.querySelector('#flow-save'),detailsOpen=document.querySelector('#details-open');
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
    document.querySelectorAll('[data-toggle-notes]').forEach(b=>{b.setAttribute('aria-pressed',String(notes));b.textContent='Notes '+(notes?'On':'Off');});
  }
  function updateDetails(){
    const l=current();const fitting=document.getElementById('try3d');if(fitting)fitting.href='./daily-fit/studio.html'+(l?.collection==='core'?'?look='+encodeURIComponent(l.id):'');if(!l){active.innerHTML='';live.textContent='';detailsOpen.disabled=flowSave.disabled=true;return;}
    const t=data.themes.find(t=>t.id===l.theme),colour=data.palettes.find(p=>p.id===l.palette).title;
    const pdf=window.OA_STANDALONE?(data.pdf?.webUrl||data.pdf?.libraryUrl):data.pdf?.url;
    const pdfLink=pdf?'<a id="pdf-link" href="'+esc(pdf+(window.OA_STANDALONE?'':'#page='+l.pdfPage))+'" target="_blank" rel="noopener">PDF</a>':'';
    active.innerHTML='<h1 id="look-heading" class="sr-only">'+esc(l.title)+'</h1><div class="look-actions"><span class="context">'+esc(colour+(t?' / '+t.title:' / The edit'))+'</span><button class="sheet-notes" data-toggle-notes aria-pressed="'+notes+'">Notes</button><button data-open-page="'+l.id+'">Open page</button>'+pdfLink+'<button class="save" data-save="'+l.id+'" aria-pressed="'+saved.has(l.id)+'" aria-label="'+(saved.has(l.id)?'Unsave ':'Save ')+esc(l.title)+'">'+bookmark(saved.has(l.id))+'</button></div><details class="piece-list"><summary>Pieces · '+l.items.length+'</summary><p>'+names(l).map(esc).join(' · ')+'</p></details><div class="notes-body"><h2>'+esc(l.title)+'</h2><p class="why">'+esc(l.why)+'</p><p>'+esc(l.wear)+'</p>'+((l.underneath||l.alternative)?'<p class="under-note">'+esc(l.underneath?'Underneath':l.alternative.label)+': '+esc((l.underneath||l.alternative).wear)+'</p>':'')+(l.annotations?.length?'<ul>'+l.annotations.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ul>':'')+(l.outside?'<p>'+esc(l.outside.note)+'</p>':'')+(t?'<details class="inspiration"><summary>'+esc(t.title)+'</summary><p>'+esc(t.scene+' · '+t.designer)+'</p><p>'+esc(t.observed)+'</p><p>'+esc(t.styling)+'</p>'+(t.forecast?'<p>'+esc(t.forecast)+'</p>':'')+'<div class="sources">'+t.sources.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener">'+esc(s.label)+'</a>').join('')+'</div></details>':'')+'</div><nav class="related" aria-label="Related looks">'+l.related.map(id=>'<button data-jump="'+id+'">'+esc(byId.get(id).title)+'</button>').join('')+'</nav>';
    syncNotes();updateReadout();detailTitle.textContent=l.title;
    live.textContent=l.title+'. '+(state.index+1)+' of '+list.length+'.';
  }
  function updateReadout(){
    const l=current();if(!l)return;
    counter.textContent=String(state.index+1).padStart(2,'0')+' / '+list.length;range.value=state.index;
    range.setAttribute('aria-valuetext',l.title+', '+(state.index+1)+' of '+list.length);
    document.querySelector('[data-step="-1"]').disabled=state.index===0;document.querySelector('[data-step="1"]').disabled=state.index===list.length-1;
    detailsOpen.disabled=flowSave.disabled=false;flowSave.dataset.save=l.id;flowSave.setAttribute('aria-pressed',String(saved.has(l.id)));flowSave.setAttribute('aria-label',(saved.has(l.id)?'Unsave ':'Save ')+l.title);flowSave.innerHTML=bookmark(saved.has(l.id));
  }
  function paint(){
    if(!list.length)return;
    const middle=model.clamp(Math.round(position),0,list.length-1),first=Math.max(0,middle-7),last=Math.min(list.length-1,middle+7);
    for(const [i,n] of cards)if(i<first||i>last){n.remove();cards.delete(i);}
    for(let i=first;i<=last;i++)if(!cards.has(i)){
      const template=document.createElement('template');template.innerHTML=card(list[i],i);const n=template.content.firstElementChild;lane.append(n);cards.set(i,n);n.style.visibility='visible';
      n.querySelectorAll('[data-src]').forEach(img=>{img.src=img.dataset.src;img.removeAttribute('data-src');});
    }
    if(!cardWidth)cardWidth=cards.values().next().value.offsetWidth||300;
    for(const [i,n] of cards){
      const p=model.pose(i-position,cardWidth,compact.matches),selected=i===middle;
      n.style.opacity=p.opacity;n.style.zIndex=p.order;n.style.transform='translate(-50%,-50%) translate3d('+p.x+'px,0,'+p.z+'px) rotateY('+p.angle+'deg)';n.style.filter='brightness('+p.brightness+')';
      if(n.dataset.active!==String(selected)){n.dataset.active=String(selected);n.setAttribute('aria-hidden',String(!selected));n.querySelectorAll('button').forEach(b=>b.tabIndex=selected?0:-1);}
    }
  }
  function setPosition(value,immediate=false){
    position=model.clamp(value,-.18,Math.max(0,list.length-1)+.18);
    const next=model.clamp(Math.round(position),0,Math.max(0,list.length-1));
    if(next!==state.index){state.index=next;updateReadout();}
    if(immediate)paint();else if(!paintFrame)paintFrame=requestAnimationFrame(()=>{paintFrame=0;paint();});
  }
  function stopMotion(){cancelAnimationFrame(motionFrame);cancelAnimationFrame(paintFrame);motionFrame=paintFrame=0;clearTimeout(wheelTimer);}
  function finish(index){
    state.index=model.clamp(Math.round(index),0,list.length-1);position=state.index;paint();updateDetails();
    try{localStorage.setItem('other-arrangements-position-'+state.view,current().id);}catch{}
  }
  function move(index,instant=false){
    if(!list.length)return;stopMotion();const target=model.clamp(Math.round(index),0,list.length-1),from=position,distance=target-from;
    if(instant||reduced.matches||Math.abs(distance)<.005){finish(target);return;}
    const started=performance.now(),duration=model.duration(distance);
    function frame(now){const t=Math.min(1,(now-started)/duration);setPosition(from+distance*(1-Math.pow(1-t,3)),true);if(t<1)motionFrame=requestAnimationFrame(frame);else{motionFrame=0;finish(target);}}
    motionFrame=requestAnimationFrame(frame);
  }
  function openDetails(){if(compact.matches&&current()&&!details.open){stopMotion();finish(state.index);details.showModal();}}
  function syncLayout(){
    const changed=compactMode!==compact.matches;compactMode=compact.matches;
    if(changed){
      if(details.open)details.close();detailsOpen.hidden=flowSave.hidden=!compact.matches;
      if(compact.matches){detailSlot.append(active,savedTools);}else{main.insertBefore(active,live);main.insertBefore(savedTools,live);}
      stopMotion();drag=null;stage.classList.remove('is-dragging');cardWidth=0;if(list.length)finish(state.index);
    }else{cardWidth=0;paint();}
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
    stopMotion();drag=null;stage.classList.remove('is-dragging');const previous=desired||current()?.id;list=model.select(data,state,saved);state.index=Math.max(0,list.findIndex(l=>l.id===previous));position=state.index;cardWidth=0;lane.innerHTML='';cards.clear();
    stage.classList.toggle('is-empty',!list.length);document.querySelector('.flow-toolbar').hidden=!list.length;
    if(!list.length)lane.innerHTML='<div class="empty"><p>'+(state.view==='saved'?'Save the looks you want to come back to.':'No looks with these filters.')+'</p>'+(state.view==='saved'&&!saved.size?'<button data-browse>Browse the edit</button>':'<button data-reset>Clear filters</button>')+'</div>';
    range.max=Math.max(0,list.length-1);paint();updateDetails();syncFilters();document.title=(state.view==='core'?'':(state.view==='saved'?'Saved':state.view==='all'?'Piece selections':'Further out')+' — ')+'Other Arrangements';
  }
  function route(){
    if(details.open)details.close();const hash=location.hash.slice(1);if(hash==='main'||hash==='top'){stage.focus({preventScroll:true});return;}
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
    if(b.id==='details-open')openDetails();else if(b.id==='close-details')details.close();else if(b.id==='close-photo')dialog.close();else if(b.id==='filter-button')filters.showModal();else if(b.id==='close-filters')filters.close();
    else if(b.id==='notes'||b.hasAttribute('data-toggle-notes')){notes=!notes;syncNotes();if(notes)openDetails();try{localStorage.setItem('other-arrangements-notes',String(notes));}catch{}}
    else if(b.hasAttribute('data-copy-saved')){const field=document.querySelector('#saved-names');try{await navigator.clipboard.writeText(field.value);toast('Saved names copied');}catch{field.focus();field.select();toast('Select and copy the names below');}}
    else if(b.hasAttribute('data-step'))move(state.index+Number(b.dataset.step));
    else if(b.hasAttribute('data-open-page'))openImage(b.dataset.openPage,false,true);
    else if(b.hasAttribute('data-photo'))openImage(b.dataset.photo,b.hasAttribute('data-under'),false);
    else if(b.hasAttribute('data-palette')){state.palette=b.dataset.palette;render();}
    else if(b.hasAttribute('data-reset')){if(state.view==='all'){location.hash='#core';return;}state.palette=state.direction=state.piece='all';render();}
    else if(b.hasAttribute('data-browse'))location.hash='#core';
    else if(b.hasAttribute('data-save')){
      const id=b.dataset.save;saved.has(id)?saved.delete(id):saved.add(id);let durable=true;
      try{
        const previous=JSON.parse(localStorage.getItem('other-arrangements-saved')||'[]');
        const retained=Array.isArray(previous)?previous.filter(id=>!byId.has(id)):[];
        localStorage.setItem('other-arrangements-saved',JSON.stringify([...new Set([...retained,...saved])]));
      }catch{durable=false;}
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
  range.addEventListener('input',e=>move(Number(e.target.value),true));
  stage.addEventListener('pointerdown',e=>{
    if(e.button!==0||e.isPrimary===false||!list.length)return;stopMotion();drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,at:performance.now(),velocity:0,origin:position,moved:false};
  });
  stage.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved&&(Math.abs(dx)<8||Math.abs(dx)<Math.abs(dy)))return;
    if(!drag.moved){drag.moved=true;stage.setPointerCapture(e.pointerId);stage.classList.add('is-dragging');}
    const now=performance.now(),dt=now-drag.at;if(dt>0)drag.velocity=.25*drag.velocity+.75*model.clamp((e.clientX-drag.lastX)/dt,-3,3);drag.lastX=e.clientX;drag.at=now;
    setPosition(drag.origin-dx/model.step(cardWidth||300,compact.matches));
  });
  function releasePointer(e,cancelled){
    if(!drag||drag.id!==e.pointerId)return;const g=drag;drag=null;stage.classList.remove('is-dragging');
    if(g.moved){suppressClickUntil=performance.now()+450;const velocity=performance.now()-g.at>100?0:g.velocity;move(cancelled?state.index:model.release(g.origin,e.clientX-g.x,velocity,model.step(cardWidth||300,compact.matches),list.length));}
    else finish(state.index);
    if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  }
  stage.addEventListener('pointerup',e=>releasePointer(e,false));stage.addEventListener('pointercancel',e=>releasePointer(e,true));
  stage.addEventListener('wheel',e=>{
    if(e.ctrlKey||!list.length)return;let delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;if(!delta)return;e.preventDefault();
    if(e.deltaMode===1)delta*=16;else if(e.deltaMode===2)delta*=stage.clientHeight;
    stopMotion();setPosition(position+delta/model.step(cardWidth||300,compact.matches));wheelTimer=setTimeout(()=>move(Math.round(position)),110);
  },{passive:false});
  document.addEventListener('keydown',e=>{
    if(dialog.open||filters.open||details.open||e.altKey||e.ctrlKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
    const i={ArrowLeft:state.index-1,ArrowRight:state.index+1,PageUp:state.index-1,PageDown:state.index+1,Home:0,End:list.length-1}[e.key];
    if(i!==undefined){e.preventDefault();move(i);}
  });
  for(const modal of [dialog,filters,details])modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});
  window.addEventListener('hashchange',route);compact.addEventListener('change',syncLayout);window.addEventListener('resize',syncLayout);window.visualViewport?.addEventListener('resize',syncLayout);syncNotes();route();syncLayout();
  if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)&&!window.OA_STANDALONE)navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
