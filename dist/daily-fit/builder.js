'use strict';
// Clothing order is always inside out. A second top is a separate layer,
// so a T-shirt over a button-down doesn't replace the shirt underneath it.
const slots=[
  ['Top',['Tops','Knitwear']],['Layer',['Knitwear','Tops','Outerwear']],
  ['Outerwear',['Outerwear']],['Bottoms',['Bottoms']],['Footwear',['Shoes']],
  ['Bag',['Bags']],['Headwear',['Accessories']],['Glasses',['Accessories']]
];
const glasses=p=>p.id.endsWith('shades');
const allowed=(p,n)=>slots[n][1].includes(p.category)&&(n<6||glasses(p)===(n===7));
// A garment's cut is independent of where it sits in the outfit. These
// browsing groups leave the eight saved slots and the Edit categories intact.
const garmentTypes={
  'T-shirts':['9692','9703','9713','9716','9726','9729','9743','9744','9746','9748'],
  Shirts:['9676','9677','9680','9682','9683','9690','9693','9696','9709','9710','9757'],
  Vests:['9686','9701','9702','9731','9742','9749'],
  Knits:['9679','9720','9730','9735','9741','9751','9752','archive-boy-jumper','archive-beige-rib-jumper'],
  Cardigans:['9684','9685','9708'],
  Rollnecks:['9719','9737','black-rollneck'],
  Sweats:['9711','9721','9745'],
  Jeans:['9707','9714','9723','9724','9728'],
  Boots:['9769','9771','9772','9773','9774','9775'],
  Beanies:['9764b','9764g'],
  Caps:['9760','9762','9763','9765','9776'],
  Scarves:['9717','archive-black-bandana']
};
const typeById=new Map(Object.entries(garmentTypes).flatMap(([type,ids])=>ids.map(id=>[id,type])));
function garmentType(p){
  return typeById.get(p.id)||(p.category==='Bottoms'?'Trousers':p.category);
}
let draft=null;
function splitOutfit(look){
  if(look.slots)return look.slots.slice();
  const row=slots.map(()=>null),tops=[],outer=[];
  const ordered={'red-thread':['9677','9685'],'after-hours':['9749','9696'],'yellow-note':['9719','9754']}[look.id];
  for(const id of look.items){
    const p=state.pieceMap.get(id);
    if(allowed(p,0))tops.push(id);
    else if(allowed(p,2))outer.push(id);
    else row[slots.findIndex((s,i)=>i>=3&&allowed(p,i))]=id;
  }
  if(ordered)tops.sort((a,b)=>ordered.indexOf(a)-ordered.indexOf(b));
  row[0]=tops[0]||null;
  row[1]=tops[1]||(outer.length===2?outer[0]:null);
  row[2]=outer[outer.length-1]||null;
  if(tops.length===3){row[1]=tops[1];row[2]=tops[2]}
  return row;
}
function slotFor(id){
  const p=state.pieceMap.get(id);
  return allowed(p,0)?0:allowed(p,2)?2:slots.findIndex((s,n)=>n>=3&&allowed(p,n));
}
function openEditor(id){
  if(!state.current)return;
  if(!draft){
    showTab('builder');viewer.collapse();
    const row=splitOutfit(state.current);
    draft={row,n:0,source:state.current};
    el('editor').hidden=false;
    document.body.classList.add('editing');
    el('lookNumber').textContent='Build a fit';
    el('lookTotal').textContent='';
    el('lookTitle').textContent='Your mix';
    el('lookTitle').classList.remove('long');
  }
  if(id){
    const n=draft.row.indexOf(id);
    draft.n=n<0?slotFor(id):n;
    if(n<0)draft.row[draft.n]=id;
  }
  drawChoices();
  previewDraft();
}
function stopEditing(){
  if(!draft)return;
  forgetPrints(el('drawer'));el('drawer').replaceChildren();
  draft=null;document.body.classList.remove('editing');el('editor').hidden=true;
}
function draftLook(){
  const items=draft.row.filter(Boolean);
  return {id:'mix-'+draft.row.map(id=>id||'_').join('.'),custom:true,items,slots:draft.row.slice(),manualOnly:true,title:'Your mix'};
}
function previewDraft(){
  const look=draftLook();
  if(draft.preview!==look.id){
    const original=splitOutfit(draft.source);
    const same=draft.row.every((id,i)=>id===original[i]);
    viewer.show(same?draft.source:look,look.items.map(id=>state.pieceMap.get(id)),true);
    draft.preview=look.id;
  }
  const n=draft.n,id=draft.row[n],p=state.pieceMap.get(id);
  el('wearing').textContent=p?p.name:'Choose '+(['a top','a layer','outerwear','bottoms','footwear','a bag','headwear','glasses'][n]);
  el('takeOff').hidden=!id;
  const missing=[!draft.row[0]&&!draft.row[1]&&!draft.row[2]&&'top',!draft.row[3]&&'bottoms',!draft.row[4]&&'shoes'].filter(Boolean);
  el('saveFit').textContent=missing.length?'Add '+missing[0]:'Save fit';
  el('saveFit').dataset.missing=missing[0]||'';
  for(const b of el('drawer').children){
    const selected=b.dataset.id===id,other=draft.row.indexOf(b.dataset.id);
    const name=state.pieceMap.get(b.dataset.id).name;
    b.setAttribute('aria-pressed',String(selected));
    b.disabled=!selected&&other!==-1;
    b.title=b.disabled?name+' · Already in '+slots[other][0]:(selected?'Remove ':'Wear ')+name;
    b.setAttribute('aria-label',b.title);
  }
  Array.from(el('slots').children).forEach((b,i)=>b.classList.toggle('picked',!!draft.row[i]));
}
function drawChoices(){
  const group=el('slots'),list=el('drawer');
  group.replaceChildren();forgetPrints(list);list.replaceChildren();
  slots.forEach(([title],n)=>{
    const b=document.createElement('button');
    b.textContent=title;b.setAttribute('aria-pressed',String(n===draft.n));
    b.onclick=()=>{draft.n=n;drawChoices();previewDraft()};
    group.appendChild(b);
  });
  const current=group.children[draft.n];
  group.scrollLeft=Math.max(0,current.offsetLeft-group.offsetLeft-group.clientWidth/2+current.clientWidth/2);
  const choices=state.pieces.filter(p=>allowed(p,draft.n)||draft.row[draft.n]===p.id||(draft.n===2&&p.category==='Knitwear'));
  const type=el('builderType'),types=Array.from(new Set(choices.map(garmentType))).sort();
  type.hidden=types.length<2;
  type.replaceChildren(new Option('All types',''),...types.map(t=>new Option(t,t)));
  type.value='';
  choices.sort((a,b)=>Number(b.id===draft.row[draft.n])-Number(a.id===draft.row[draft.n])||
    Number(['9734','9756'].includes(a.id))-Number(['9734','9756'].includes(b.id))||
    (draft.n===2?Number(a.category!=='Outerwear')-Number(b.category!=='Outerwear'):slots[draft.n][1].indexOf(a.category)-slots[draft.n][1].indexOf(b.category))||
    garmentType(a).localeCompare(garmentType(b)));
  choices.forEach(p=>{
    const b=document.createElement('button');b.className='swatch';b.dataset.id=p.id;b.dataset.type=garmentType(p);
    b.innerHTML='<span class="thumb"><img alt=""></span><span>'+escapeHtml(p.name)+'</span>';
    b.onclick=()=>{draft.row[draft.n]=draft.row[draft.n]===p.id?null:p.id;previewDraft()};
    list.appendChild(b);printPiece(b.querySelector('img'),p,forPiece(p));
  });
  list.scrollTop=list.scrollLeft=0;
}
function fitPhoto(look){
  // A small, regenerable preview saves only garment IDs and a name to storage.
  const canvas=document.createElement('canvas');
  canvas.width=318;canvas.height=424;
  const mesh=FitParts.make(look.items.map(id=>state.pieceMap.get(id)),look);
  FitParts.software(canvas).render(mesh,{center:[0,84,0],yaw:.17,pitch:.105,span:207,highlight:0},false);
  return canvas.toDataURL();
}
function makeCustom(look){
  let preview;
  Object.defineProperty(look,'image',{configurable:true,get(){
    if(preview)return preview;
    preview=fitPhoto(look);
    FitParts.loadPrints(look.items.map(id=>state.pieceMap.get(id)))?.then(()=>{
      const old=preview;
      preview=fitPhoto(look);
      for(const img of document.images)if(img.src===old)img.src=preview;
    });
    return preview;
  }});
  look._text=textFor(look);look._tags=tagsFor(look);
  const existing=state.looks.findIndex(l=>l.id===look.id);
  if(existing>=0)state.looks[existing]=look;else state.looks.push(look);
  return look;
}
function loadFits(){
  const stored=storage.read('dailyFit:mixes',[]);
  for(const l of stored){
    if(!l||typeof l.title!=='string'||!Array.isArray(l.slots)||l.slots.length!==slots.length)continue;
    if(!l.slots.every((id,i)=>id===null||state.pieceMap.has(id)&&(allowed(state.pieceMap.get(id),i)||i===2&&allowed(state.pieceMap.get(id),0))))continue;
    if(!l.slots[3]||!l.slots[4]||!l.slots.slice(0,3).some(Boolean))continue;
    makeCustom({id:'mix-'+l.slots.map(id=>id||'_').join('.'),custom:true,manualOnly:true,title:l.title,slots:l.slots,items:l.slots.filter(Boolean)});
  }
}
function setupBuilder(){
  const type=document.createElement('select');
  type.id='builderType';type.setAttribute('aria-label','Filter by garment type');
  type.setAttribute('aria-controls','drawer');
  el('takeOff').after(type);
  type.onchange=()=>{
    const drawer=el('drawer');
    for(const b of drawer.children)b.hidden=!!type.value&&b.dataset.type!==type.value;
    drawer.scrollTop=drawer.scrollLeft=0;
  };
  el('cancelEdit').onclick=()=>{const l=draft.source;displayLook(l)};
  el('takeOff').onclick=()=>{draft.row[draft.n]=null;previewDraft()};
  el('clearFit').onclick=()=>{draft.row.fill(null);draft.n=0;drawChoices();previewDraft()};
  el('saveFit').onclick=()=>{
    const missing=el('saveFit').dataset.missing;
    if(missing){draft.n=({top:0,bottoms:3,shoes:4})[missing];drawChoices();previewDraft();return}
    const old=resolveLook(draftLook().id);
    el('fitName').value=old?.title||'My fit '+String(state.looks.filter(l=>l.custom).length+1).padStart(2,'0');
    openModal('nameDialog');el('fitName').select();
  };
  el('nameForm').onsubmit=e=>{
    e.preventDefault();
    const l=makeCustom({...draftLook(),title:el('fitName').value.trim()||'My fit'});
    const updated=state.looks.filter(l=>l.custom).map(({slots,title})=>({slots,title}));
    storage.write('dailyFit:mixes',updated);
    state.favourites.add(l.id);saveLocal();
    el('nameDialog').close();displayLook(l);
  };
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&draft&&!document.querySelector('dialog[open]')&&!document.body.classList.contains('expanded'))el('cancelEdit').click();
  });
}
