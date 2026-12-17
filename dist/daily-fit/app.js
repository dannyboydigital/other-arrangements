const storage={
  read(key,fallback){try{const value=window.localStorage.getItem(key);const parsed=JSON.parse(value);return Array.isArray(parsed)?parsed:fallback}catch{return fallback}},
  write(key,value){try{window.localStorage.setItem(key,JSON.stringify(value))}catch{}}
};
const state={looks:[],pieces:[],pieceMap:new Map(),current:null,pinnedPiece:null,choices:{weather:'mild',occasion:'casual',vibe:'soft'},favourites:new Set(storage.read('dailyFit:favourites',[])),wears:storage.read('dailyFit:wears',[]).filter(w=>w&&typeof w.id==='string'&&typeof w.date==='string'&&Number.isFinite(Date.parse(w.date)))};

const TAGS={
  weather:{
    cold:['coat','jacket','bomber','shearling','jumper','knit','cardigan','rollneck','scarf','hood','layer','winter','leather'],
    mild:['shirt','cardigan','jacket','vest','long sleeve','layers','soft','denim'],
    warm:['tee','t-shirt','tank','muscle','sleeveless','open-collar','short'],
    rain:['technical','rubber','padded','bomber','coat','utility','shell','zip','boot']
  },
  occasion:{
    casual:['jeans','cargo','tee','cardigan','day','soft','unhurried','weekend','collage'],
    work:['trousers','shirt','pinstripe','office','accounts','meeting','pressed','collar','library','check','lace-up'],
    date:['leather','chiffon','pointed','black','sharp','after dark','shadow','night','satin'],
    evening:['night','christmas','after hours','witching','party','black','chiffon','leather','red','yellow'],
    home:['home','sofa','kitchen','worn at home','soft','cardigan','drawstring','waffle','hoodie']
  },
  vibe:{
    clean:['plain','fine','black','cream','grey','minimal','quiet','soft uniform','chalk','line'],
    soft:['soft','pale','cream','knit','cardigan','waffle','lilac','cowl','folded','unhurried'],
    sharp:['pinstripe','pointed','coat','leather','trousers','collar','pressed','black','line'],
    utility:['cargo','technical','utility','workwear','vest','bomber','pocket','service','industrial'],
    playful:['red','yellow','graphic','print','check','tartan','colour','crochet','stripe','argyle'],
    sporty:['adidas','track','sport','raglan','varsity','tee','puma','half time','court']
  }
};

const GAP_COPY={
  rain:'A proper rain layer would unlock more of the wardrobe without compromising the silhouette.',
  cold:'A dressier warm layer could stop cold weather defaulting to the same outerwear.',
  warm:'A breathable dark top would extend your sharper looks into warm days.',
  work:'One more office-friendly shoe or structured trouser would widen the work rotation.',
  date:'A versatile evening layer would bridge soft and sharper date-night looks.',
  evening:'Cold-weather evening options are the thinnest part of the current edit.',
  home:'You already have good home coverage; rotate the underused soft pieces first.',
  casual:'This is well covered. The gap is wear, not buying.',
  clean:'A simple tonal layer would create more clean combinations.',
  sharp:'A structured but relaxed layer would support more sharp arrangements.',
  utility:'Utility is already strong; focus on wearing the least-used pieces.',
  playful:'A small colour accessory could unlock more playful combinations cheaply.',
  sporty:'Sporty coverage is concentrated in a few pieces rather than broad options.',
  soft:'Soft looks are well supplied; no purchase needed here.'
};

function textFor(look){return [look.title,look.why,look.wear,...look.items.map(id=>state.pieceMap.get(id)?.name||'')].join(' ').toLowerCase()}
function tagsFor(look){const text=textFor(look);const result={};for(const [group,values] of Object.entries(TAGS)){result[group]=Object.fromEntries(Object.entries(values).map(([tag,words])=>[tag,words.reduce((n,w)=>n+(text.includes(w)?1:0),0)]))}return result}
function lastWorn(id){const entry=state.wears.find(w=>w.id===id);return entry?new Date(entry.date):null}
function daysSince(date){return date?Math.floor((Date.now()-date.getTime())/86400000):9999}
function scoreLook(look){const profile=look._tags;let score=0;const reasons=[];for(const group of ['weather','occasion','vibe']){const choice=state.choices[group];const points=profile[group][choice]||0;score+=Math.min(points,4)*3;if(points){reasons.push(choice)}}if(state.pinnedPiece){if(look.items.includes(state.pinnedPiece)){score+=40;reasons.push('chosen piece')}else score-=40}if(state.choices.weather==='cold'&&!/coat|jacket|bomber|shearling|knit|jumper|cardigan|rollneck|scarf/.test(look._text))score-=6;if(state.choices.weather==='warm'&&/coat|shearling|padded|rollneck/.test(look._text))score-=7;if(state.choices.occasion==='home'&&/pointed|chiffon|pinstripe/.test(look._text))score-=3;if(document.querySelector('#freshToggle').checked&&daysSince(lastWorn(look.id))<14)score-=30;score+=Math.random()*3;return{look,score,reasons}}


const el=id=>document.getElementById(id);
const pad=n=>String(n).padStart(3,'0');
const inRotation=()=>state.looks.filter(l=>!l.manualOnly);
let viewer;
const resolveLook=id=>state.looks.find(l=>l.id===id);
const forPiece=p=>resolveLook(p.representativeLook);
const looksFor=p=>state.looks.filter(l=>l.items.includes(p.id));
const wearLog=piece=>state.wears.filter(w=>resolveLook(w.id)?.items.includes(piece.id));
function openModal(id){
  const dialog=el(id);
  viewer?.modal(true);
  dialog.showModal();
  dialog.scrollTop=0;
}
function buildFit(){
  const eligible=inRotation().filter(look=>!state.pinnedPiece||look.items.includes(state.pinnedPiece));
  const fresh=eligible.filter(look=>daysSince(lastWorn(look.id))>=14);
  const pool=el('freshToggle').checked&&fresh.length?fresh:eligible;
  let ranked=pool.map(scoreLook).sort((a,b)=>b.score-a.score);
  if(ranked.length>1)ranked=ranked.filter(x=>x.look!==state.current);
  const top=ranked.filter(x=>x.score>=ranked[0].score-3).slice(0,4);
  el('builderDialog').close();
  if(!top.length)return;
  displayLook(top[Math.floor(Math.random()*top.length)].look);
}
function displayLook(look){
  stopEditing();
  viewer?.collapse();
  showTab('builder');
  el('room').hidden=false;
  state.current=look;
  const pieces=look.items.map(id=>state.pieceMap.get(id));
  el('lookNumber').textContent=look.custom?'Your fit':look.manualOnly?'From Pieces':'Look '+pad(inRotation().indexOf(look)+1);
  el('lookTotal').textContent=look.manualOnly?'':'/ '+pad(inRotation().length);
  el('lookTitle').textContent=look.title;
  el('lookTitle').classList.toggle('long',look.title.length>14);
  el('lookImage').src=look.image;
  el('photo').querySelector('span').firstChild.textContent=look.custom?'Your fit ':'Original ';
  el('photo').setAttribute('aria-label',look.custom?'Open fit preview':'Open original lookbook photo');
  el('sourceDialog').querySelector('small').hidden=!!look.custom;
  el('lookImage').alt=look.title+(look.custom?' on the mannequin':' in the lookbook');
  syncButtons();
  const list=el('pieceList');
  forgetPrints(list);list.replaceChildren();list.scrollLeft=0;
  const order=['Accessories','Outerwear','Knitwear','Tops','Bottoms','Shoes','Bags'];
  pieces.slice().sort((a,b)=>order.indexOf(a.category)-order.indexOf(b.category)).forEach(piece=>{
    const card=document.createElement('button');card.className='slot';card.dataset.id=piece.id;
    card.setAttribute('aria-label','Inspect '+piece.name);
    card.innerHTML='<span class="thumb"><img alt=""></span><span class="piece-label">'+escapeHtml(piece.name)+'</span>';
    card.onclick=()=>openPiece(piece.id);
    card.onpointerenter=e=>{if(e.pointerType==='mouse')viewer?.hover(piece.id)};
    card.onpointerleave=()=>viewer?.hover(null);
    list.append(card);printPiece(card.querySelector('img'),piece,forPiece(piece));
  });
  try{
    if(!viewer)viewer=createTurntable(id=>draft?openEditor(id):openPiece(id));
    viewer.show(look,pieces);
  }catch(err){
    console.error(err);
    el('stage').classList.add('flat');el('flat').src=look.image;
    el('flat').alt=look.title;el('flat').hidden=false;
  }
}
function stepLook(delta){
  const pool=inRotation(),n=pool.length;
  let index=pool.indexOf(state.current);
  if(index===-1&&delta<0)index=0;
  displayLook(pool[(index+delta+n)%n]);
}
function label(value){return({casual:'day off',evening:'going out',clean:'clean',rain:'rain-ready'}[value]||value)}
function escapeHtml(value=''){return value.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function saveLocal(){storage.write('dailyFit:favourites',[...state.favourites]);storage.write('dailyFit:wears',state.wears)}

function syncButtons(){
  const saved=state.favourites.has(state.current.id);
  el('favouriteButton').setAttribute('aria-pressed',String(saved));
  el('favouriteButton').setAttribute('aria-label',saved?'Unsave look':'Save look');
  el('favouriteButton').querySelector('span').textContent=saved?'Saved':'Save';
  el('favouriteButton').title=saved?'Unsave look':'Save look';
  const last=lastWorn(state.current.id);
  const worn=last&&last.toDateString()===new Date().toDateString();
  el('wornButton').setAttribute('aria-pressed',String(!!worn));
  el('wornButton').querySelector('span').textContent=worn?'Worn today':'Wore today';
  el('wornButton').setAttribute('aria-label',worn?'Undo today’s wear':'Wore today');
  el('wornButton').title=worn?'Undo today’s wear':'Log today’s wear';
}
function toggleFavourite(){
  const id=state.current.id;
  if(state.favourites.has(id))state.favourites.delete(id);else state.favourites.add(id);
  saveLocal();syncButtons();
}
function markWorn(){
  const id=state.current.id;
  if(el('wornButton').getAttribute('aria-pressed')==='true'){
    const index=state.wears.findIndex(w=>w.id===id);
    if(index!==-1)state.wears.splice(index,1);
  }else state.wears.unshift({id,date:new Date().toISOString()});
  saveLocal();syncButtons();
}
function emptyNode(){return document.querySelector('#emptyTemplate').content.cloneNode(true)}
function miniLook(look){const b=document.createElement('button');b.className='mini-look';b.innerHTML=`<img src="${look.image}" alt="${escapeHtml(look.title)}"><b>${escapeHtml(look.title)}</b><small>${look.items.length} pieces</small>`;b.addEventListener('click',()=>displayLook(look));return b}
function renderRotation(){const saved=state.looks.filter(l=>state.favourites.has(l.id));const savedBox=document.querySelector('#savedLooks');savedBox.innerHTML='';saved.length?saved.forEach(l=>savedBox.append(miniLook(l))):savedBox.append(emptyNode());document.querySelector('#savedCount').textContent=`${saved.length} look${saved.length===1?"":"s"}`;document.querySelector('#savedStat').textContent=saved.length;const grouped=new Map();state.wears.filter(w=>resolveLook(w.id)).forEach(w=>{const row=grouped.get(w.id)||{count:0,date:w.date};row.count++;if(w.date>row.date)row.date=w.date;grouped.set(w.id,row)});const wornBox=document.querySelector('#wornLooks');wornBox.innerHTML='';if(!grouped.size)wornBox.append(emptyNode());[...grouped.entries()].sort((a,b)=>b[1].date.localeCompare(a[1].date)).forEach(([id,data])=>{const l=state.looks.find(x=>x.id===id);if(!l)return;const row=document.createElement('button');row.className='wear-row';row.onclick=()=>displayLook(l);row.innerHTML=`<img src="${l.image}" alt=""><div><b>${escapeHtml(l.title)}</b><span>Last worn ${formatDate(data.date)}</span></div><em>×${data.count}</em>`;wornBox.append(row)});document.querySelector('#wornCount').textContent=`${grouped.size} look${grouped.size===1?"":"s"}`;document.querySelector('#wornStat').textContent=state.wears.filter(w=>resolveLook(w.id)).length;const pieceIds=new Set(state.wears.flatMap(w=>state.looks.find(l=>l.id===w.id)?.items||[]));document.querySelector('#streakStat').textContent=pieceIds.size}
function formatDate(iso){return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(new Date(iso))}

function tagStrength(look,tag){return look._tags.weather[tag]||look._tags.occasion[tag]||look._tags.vibe[tag]||0}
function coverageCount(a,b){return inRotation().filter(l=>tagStrength(l,a)>=3&&tagStrength(l,b)>=3).length}
function renderWardrobe(){document.querySelector('#pieceTotal').textContent=state.pieces.length;const counts=new Map();state.wears.forEach(w=>{const l=state.looks.find(x=>x.id===w.id);l?.items.forEach(id=>counts.set(id,(counts.get(id)||0)+1))});const ranked=[...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);const top=document.querySelector('#topPieces');top.innerHTML='';if(!ranked.length){top.append(emptyNode())}else ranked.forEach(([id,count])=>{const p=state.pieceMap.get(id);const li=document.createElement('li');li.innerHTML=`<b>${escapeHtml(p?.name||id)}</b><span>${count} wear${count===1?'':'s'}</span>`;top.append(li)});const combos=[['rain','work'],['cold','evening'],['warm','sharp'],['date','soft'],['sporty','work'],['playful','cold']].map(([a,b])=>({a,b,count:coverageCount(a,b)})).sort((x,y)=>x.count-y.count).slice(0,4);document.querySelector('#gapList').innerHTML=combos.map(g=>`<article class="gap-card"><header><b>${label(g.a)} + ${label(g.b)}</b><strong>${g.count} strong look${g.count===1?'':'s'}</strong></header><p>${escapeHtml(GAP_COPY[g.a]||GAP_COPY[g.b]||'This combination has fewer complete looks than the rest of your wardrobe.')}</p></article>`).join('');const used=new Set(counts.keys());const under=state.pieces.filter(p=>!used.has(p.id)).slice(0,16);document.querySelector('#underusedPieces').innerHTML=under.map(p=>`<span>${escapeHtml(p.name)}</span>`).join('')}


function renderPieces(){
  const query=el('pieceSearch').value.trim().toLowerCase();
  const category=el('pieceCategory').value;
  const filtered=state.pieces.filter(p=>(category==='all'||p.category===category)&&(!query||`${p.id} ${p.name} ${p.label||''} ${p.category}`.toLowerCase().includes(query)));
  el('pieceResultCount').textContent=filtered.length+' piece'+(filtered.length===1?'':'s');
  const grid=el('pieceGrid');forgetPrints(grid);grid.replaceChildren();
  if(!filtered.length){grid.innerHTML='<p class="piece-no-results">Nothing in that drawer.</p>';return}
  filtered.forEach(piece=>{
    const count=looksFor(piece).length;
    const card=document.createElement('button');card.className='piece-card';
    card.innerHTML=`<span class="print"><img alt=""><span>${escapeHtml(piece.name)}</span></span><small>${piece.category} · ${count?count+' look'+(count===1?'':'s'):'Build a fit'}</small>`;
    card.onclick=()=>openPiece(piece.id);grid.append(card);
    printPiece(card.querySelector('img'),piece,forPiece(piece));
  });
}
function openPiece(id){
  const piece=state.pieceMap.get(id);if(!piece)return;
  const looks=looksFor(piece);
  const log=wearLog(piece);
  const suggest=looks.some(l=>!l.manualOnly);
  const reference=/^\d+[a-z]?$/.test(piece.id)?piece.id:pad(state.pieces.indexOf(piece)+1);
  const on=state.current.items.includes(id);
  const body=el('pieceDialogContent');
  const related=looks.length?`
    <button class="suggest-around">${suggest?'Suggest a fit around this':looks.length===1?'View this look':'View first look'}</button>
    <h3>${looks.length===1?'In one look':'In '+looks.length+' looks'}</h3>
    <div class="piece-look-strip">${looks.map(l=>`<button data-look-id="${l.id}"><img src="${l.image}" alt="" loading="lazy"><span>${escapeHtml(l.title)}</span></button>`).join('')}</div>`:'';
  body.innerHTML=`<div class="print detail">
      <button type="button" class="print-image" id="flipPrint">
        <img alt="${escapeHtml(piece.name)}">
        <span>View photo</span>
      </button>
      <h2 id="pieceDialogTitle">${escapeHtml(piece.name)}</h2>
      <div class="meta"><span>${piece.category} &nbsp; / &nbsp; ${reference}</span>
      <span>${log.length?log.length+' wear'+(log.length===1?'':'s')+' · '+formatDate(log[0].date):'No wears logged'}</span></div>
    </div>
    <button class="build-around" id="tryOn">${on?'Swap this piece':'Try on'}</button>${related}`;
  printPiece(body.querySelector('img'),piece,forPiece(piece),true);
  const flip=el('flipPrint'),label=flip.querySelector('span');
  const shot=window.FitParts.reference(piece);
  const img=new Image();
  img.className='real-piece';
  img.alt=piece.name+' in the original lookbook';
  img.style.objectPosition='50% '+(100*(shot.cy-shot.size/2)/(480-shot.size))+'%';
  img.style.transformOrigin=(100*(shot.cx-shot.size/2)/(320-shot.size||1))+'% '+(100*(shot.cy-shot.size/2)/(480-shot.size))+'%';
  img.style.transform='scale('+(320/shot.size)+')';
  img.hidden=true;
  flip.insertBefore(img,label);
  function turn(over){
    if(over&&!img.src)img.src=shot.src;
    img.hidden=!over;
    label.textContent=over?'View 3D piece':'View photo';
    flip.setAttribute('aria-label',label.textContent+' · '+piece.name);
  }
  flip.onclick=()=>turn(img.hidden);
  img.onerror=()=>{turn(false);label.textContent='Photo unavailable'};
  turn(false);
  el('tryOn').onclick=()=>{el('pieceDialog').close();openEditor(id)};
  if(looks.length)body.querySelector('.suggest-around').onclick=()=>{
    el('pieceDialog').close();
    if(!suggest)return displayLook(looks[0]);
    state.pinnedPiece=piece.id;
    el('piecePinName').textContent=piece.name;el('piecePin').hidden=false;
    openModal('builderDialog');
  };
  body.querySelectorAll('[data-look-id]').forEach(b=>b.onclick=()=>{
    el('pieceDialog').close();displayLook(resolveLook(b.dataset.lookId));
  });
  openModal('pieceDialog');
}
function showTab(tab){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===tab));
  document.querySelectorAll('[data-tab]').forEach(b=>{
    const active=b.dataset.tab===tab;
    b.classList.toggle('active',active);
    if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
  });
  document.body.classList.toggle('browsing',tab!=='builder');
  viewer?.active(tab==='builder');
  if(tab==='rotation')renderRotation();
  if(tab==='wardrobe')renderWardrobe();
  if(tab==='pieces')renderPieces();
  window.scrollTo(0,0);
}
function setupEvents(){
  document.querySelectorAll('[data-choice]').forEach(group=>{
    const options=[...group.querySelectorAll('button')];
    options.forEach(b=>{
      b.setAttribute('aria-pressed',String(b.classList.contains('selected')));
      b.onclick=()=>{
        options.forEach(x=>{
          x.classList.toggle('selected',x===b);
          x.setAttribute('aria-pressed',String(x===b));
        });
        state.choices[group.dataset.choice]=b.dataset.value;
      };
    });
  });
  setupBuilder();el('openBuild').onclick=()=>openEditor();el('suggest').onclick=()=>openModal('builderDialog');
  el('fitForm').onsubmit=e=>{e.preventDefault();buildFit()};
  el('prev').onclick=()=>stepLook(-1);el('next').onclick=()=>stepLook(1);
  el('shuffle').onclick=()=>stepLook(1+Math.floor(Math.random()*(inRotation().length-1)));
  el('favouriteButton').onclick=toggleFavourite;el('wornButton').onclick=markWorn;
  el('clearPiecePin').onclick=()=>{state.pinnedPiece=null;el('piecePin').hidden=true};
  el('pieceSearch').oninput=renderPieces;el('pieceCategory').onchange=renderPieces;
  el('photo').onclick=()=>{
    const look=state.current;
    el('sourceImage').src=look.image;el('sourceImage').alt=look.title;
    el('sourceName').textContent=look.title;el('styling').textContent=look.custom?look.items.map(id=>state.pieceMap.get(id).name).join(' · '):look.wear||look.why;
    openModal('sourceDialog');
  };
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.querySelector('.close').onclick=()=>dialog.close();
    dialog.onclick=e=>{
      if(e.target!==dialog)return;
      const r=dialog.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
    };
    dialog.onclose=()=>{
      if(dialog.id==='builderDialog'){state.pinnedPiece=null;el('piecePin').hidden=true}
      viewer?.modal(!!document.querySelector('dialog[open]'));
    };
  });
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  function refreshHistory(){
    if(!state.current)return;
    state.favourites=new Set(storage.read('dailyFit:favourites',[]));
    state.wears=storage.read('dailyFit:wears',[]);
    loadFits();syncButtons();
    if(el('view-rotation').classList.contains('active'))renderRotation();
    if(el('view-wardrobe').classList.contains('active'))renderWardrobe();
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshHistory()});
  window.addEventListener('storage',e=>{if(e.key?.startsWith('dailyFit:'))refreshHistory()});
  document.addEventListener('keydown',e=>{
    if(draft||!state.current||e.defaultPrevented||document.querySelector('dialog[open]')||!el('view-builder').classList.contains('active'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight')stepLook(e.key==='ArrowLeft'?-1:1);
  });
}
async function init(){
  setupEvents();
  async function load(file){
    const r=await fetch(file+'.json?v=9',{cache:'no-store'});
    if(!r.ok)throw Error('Could not load '+file);
    return r.json();
  }
  try{
    const [looks,pieces]=await Promise.all([load('looks'),load('garment-index')]);
    state.looks=looks.filter(l=>l.collection==='core').map(l=>({...l,image:'../'+l.image}));
    // The generated studio catalogue includes individually added garments.
    state.pieces=pieces;
    state.pieceMap=new Map(state.pieces.map(p=>[p.id,p]));
    state.looks.forEach(l=>{l._text=textFor(l);l._tags=tagsFor(l)});
    const categories=[...new Set(state.pieces.map(p=>p.category))].sort();
    categories.forEach(c=>el('pieceCategory').add(new Option(c,c)));
    loadFits();el('openBuild').disabled=false;el('suggest').disabled=false;
    el('buildButton').disabled=false;
    el('buildButton').textContent='Suggest a look';
    el('loading').hidden=true;
    const tab=document.querySelector('[data-tab].active').dataset.tab;
    const params=new URLSearchParams(location.search);
    displayLook(resolveLook(params.get('look'))||resolveLook('short-red')||state.looks[0]);
    if(tab!=='builder')showTab(tab);
    if(params.has('piece'))openPiece(params.get('piece'));
  }catch(error){
    el('loading').hidden=true;el('loadError').hidden=false;
    console.error(error);
  }
}
init();
