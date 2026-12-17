'use strict';
const storage={
  read(key,fallback){try{const value=window.localStorage.getItem(key);const data=JSON.parse(value);return Array.isArray(data)?data:fallback}catch{return fallback}},
  write(key,value){try{window.localStorage.setItem(key,JSON.stringify(value))}catch{}}
};
const state={looks:[],pieces:[],pieceMap:new Map(),current:null,pinnedPiece:null,choices:{weather:'mild',occasion:'casual',vibe:'soft'},favourites:new Set(storage.read('dailyFit:favourites',[])),wears:storage.read('dailyFit:wears',[])};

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
  home:'Try your least-worn soft layers at home.',
  casual:'Try a day-off look you haven’t worn recently.',
  clean:'A simple tonal layer would create more clean combinations.',
  sharp:'A structured but relaxed layer would support more sharp arrangements.',
  utility:'Try the least-worn workwear pieces first.',
  playful:'A small colour accessory could unlock more playful combinations cheaply.',
  sporty:'Sporty coverage is concentrated in a few pieces rather than broad options.',
  soft:'Try one of your softer knits.'
};

function textFor(look){return [look.title,look.why,look.wear,...look.items.map(id=>state.pieceMap.get(id)?.name||'')].join(' ').toLowerCase()}
function tagsFor(look){const text=textFor(look);const result={};for(const [group,values] of Object.entries(TAGS)){result[group]=Object.fromEntries(Object.entries(values).map(([tag,words])=>[tag,words.reduce((n,w)=>n+(text.includes(w)?1:0),0)]))}return result}
function lastWorn(id){const entry=state.wears.find(w=>w.id===id);return entry?new Date(entry.date):null}
function daysSince(date){return date?Math.floor((Date.now()-date.getTime())/86400000):9999}
const el=id=>document.getElementById(id);
const lookup=id=>state.looks.find(look=>look.id===id);
const label=value=>({casual:'day off',evening:'going out',rain:'rain-ready'}[value]||value);
const formatDate=iso=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(new Date(iso));
const escapeHtml=(value='')=>value.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const automatic=()=>state.looks.filter(look=>!look.manualOnly);
const knownWears=()=>state.wears.filter(w=>lookup(w.id));

// Only explicit selections from the piece file can open checked-trouser looks.
function candidates() {
  const pool=automatic().filter(l=>!state.pinnedPiece||l.items.includes(state.pinnedPiece));
  const fresh=pool.filter(l=>daysSince(lastWorn(l.id))>=14);
  return el('freshToggle').checked&&fresh.length?fresh:pool;
}
function scoreLook(look){
  const reasons=[];
  let score=0;
  for(const [group,choice] of Object.entries(state.choices)){
    const points=look._tags[group][choice]||0;
    score+=Math.min(points,4)*3;
    if(points)reasons.push(choice);
  }
  if(state.choices.weather==='cold'&&!/coat|jacket|bomber|shearling|knit|jumper|cardigan|rollneck|scarf/.test(look._text))score-=6;
  if(state.choices.weather==='warm'&&/coat|shearling|padded|rollneck/.test(look._text))score-=7;
  if(state.choices.occasion==='home'&&/pointed|chiffon|pinstripe/.test(look._text))score-=3;
  return {look,score,reasons};
}
function buildFit(){
  const pool=candidates();
  if(!pool.length)return;
  const ranked=pool.filter(l=>pool.length===1||l!==state.current).map(scoreLook).sort((a,b)=>b.score-a.score);
  const shortlist=ranked.filter(x=>x.score>=ranked[0].score-3);
  const pick=shortlist[Math.floor(Math.random()*shortlist.length)];
  showLook(pick.look,pick.reasons);
}
function showLook(look,reasons=[]){
  if(!look)return;
  state.current=look;
  el('lookImage').src=look.image;
  el('lookImage').alt=look.title+' outfit';
  el('lookTitle').textContent=look.title;
  el('lookNumber').textContent=look.manualOnly?'From Pieces':'Look '+String(automatic().indexOf(look)+1).padStart(3,'0');
  el('lookWhy').textContent=look.why||look.wear;
  el('try3D').href='studio.html?look='+encodeURIComponent(look.id);
  el('matchBadge').textContent=reasons.length?reasons.length+'/3':'Edit';
  el('matchReasons').innerHTML=reasons.map(r=>'<span>'+escapeHtml(label(r))+' match</span>').join('');
  const pieces=look.items.map(id=>state.pieceMap.get(id)).filter(Boolean);
  el('pieceCount').textContent=pieces.length;
  el('pieceList').innerHTML=pieces.map(p=>`<li><button type="button" data-piece-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button><span>${escapeHtml(p.category)}</span></li>`).join('');
  el('againButton').hidden=candidates().every(l=>l===look);
  syncButtons();
  el('result').hidden=false;
  el('result').scrollIntoView({block:'start'});
}
function reopen(look){
  clearPiecePin();
  showTab('builder',false);
  showLook(look);
}
function wornToday(){
  const d=lastWorn(state.current.id);
  return d&&d.toDateString()===new Date().toDateString();
}
function syncButtons(){
  if(!state.current)return;
  const saved=state.favourites.has(state.current.id);
  const b=el('favouriteButton');
  b.classList.toggle('saved',saved);
  b.setAttribute('aria-pressed',String(saved));
  b.textContent=saved?'♥ Saved':'♡ Save';
  el('wornButton').textContent=wornToday()?'Worn today ✓ · Undo':'I wore this';
}
function toggleFavourite(){
  if(!state.current)return;
  const id=state.current.id;
  if(state.favourites.has(id))state.favourites.delete(id);else state.favourites.add(id);
  storage.write('dailyFit:favourites',[...state.favourites]);
  syncButtons();
}
function markWorn(){
  if(!state.current)return;
  const id=state.current.id;
  if(wornToday())state.wears.splice(state.wears.findIndex(w=>w.id===id),1);
  else state.wears.unshift({id,date:new Date().toISOString()});
  storage.write('dailyFit:wears',state.wears);
  syncButtons();
}
// Keep IDs belonging to the 3D builder intact, even when this view can't show them.
function refreshHistory(){
  state.favourites=new Set(storage.read('dailyFit:favourites',[...state.favourites]));
  state.wears=storage.read('dailyFit:wears',state.wears).filter(w=>w&&typeof w.id==='string'&&Number.isFinite(Date.parse(w.date)));
  syncButtons();
  if(el('view-rotation').classList.contains('active'))renderRotation();
  if(el('view-wardrobe').classList.contains('active'))renderWardrobe();
}
function emptyNode(){return el('emptyTemplate').content.cloneNode(true)}
function renderRotation(){
  const saved=state.looks.filter(l=>state.favourites.has(l.id));
  const box=el('savedLooks');
  box.replaceChildren();
  if(!saved.length)box.append(emptyNode());
  for(const l of saved){
    const b=document.createElement('button');
    b.className='mini-look';
    b.innerHTML=`<img loading="lazy" src="${l.image}" alt=""><b>${escapeHtml(l.title)}</b><small>${l.items.length} pieces</small>`;
    b.onclick=()=>reopen(l);
    box.append(b);
  }
  el('savedCount').textContent=saved.length+(saved.length===1?' look':' looks');
  el('savedStat').textContent=saved.length;
  const grouped=new Map(),wears=knownWears();
  for(const w of wears){
    const row=grouped.get(w.id)||{count:0,date:w.date};
    row.count++;
    if(w.date>row.date)row.date=w.date;
    grouped.set(w.id,row);
  }
  const worn=el('wornLooks');
  worn.replaceChildren();
  if(!grouped.size)worn.append(emptyNode());
  for(const [id,data] of [...grouped.entries()].sort((a,b)=>b[1].date.localeCompare(a[1].date))){
    const l=lookup(id),row=document.createElement('button');
    row.className='wear-row';
    row.innerHTML=`<img loading="lazy" src="${l.image}" alt=""><div><b>${escapeHtml(l.title)}</b><span>Last worn ${formatDate(data.date)}</span></div><em>×${data.count}</em>`;
    row.onclick=()=>reopen(l);
    worn.append(row);
  }
  el('wornCount').textContent=grouped.size+(grouped.size===1?' look':' looks');
  el('wornStat').textContent=wears.length;
  el('streakStat').textContent=new Set(wears.flatMap(w=>lookup(w.id).items)).size;
}
function tagStrength(look,tag){return look._tags.weather[tag]||look._tags.occasion[tag]||look._tags.vibe[tag]||0}
function coverageCount(a,b){return automatic().filter(l=>tagStrength(l,a)>=3&&tagStrength(l,b)>=3).length}
function renderWardrobe(){document.querySelector('#pieceTotal').textContent=state.pieces.length;const counts=new Map();state.wears.forEach(w=>{const l=state.looks.find(x=>x.id===w.id);l?.items.forEach(id=>counts.set(id,(counts.get(id)||0)+1))});const ranked=[...counts.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6);const top=document.querySelector('#topPieces');top.innerHTML='';if(!ranked.length){top.append(emptyNode())}else ranked.forEach(([id,count])=>{const p=state.pieceMap.get(id);const li=document.createElement('li');li.innerHTML=`<b>${escapeHtml(p?.name||id)}</b><span>${count} wear${count===1?'':'s'}</span>`;top.append(li)});const combos=[['rain','work'],['cold','evening'],['warm','sharp'],['date','soft'],['sporty','work'],['playful','cold']].map(([a,b])=>({a,b,count:coverageCount(a,b)})).sort((x,y)=>x.count-y.count).slice(0,4);document.querySelector('#gapList').innerHTML=combos.map(g=>`<article class="gap-card"><header><b>${label(g.a)} + ${label(g.b)}</b><strong>${g.count} strong look${g.count===1?'':'s'}</strong></header><p>${escapeHtml(GAP_COPY[g.a]||GAP_COPY[g.b]||'This combination has fewer complete looks than the rest of your wardrobe.')}</p></article>`).join('');const used=new Set(counts.keys());const under=state.pieces.filter(p=>!used.has(p.id)).slice(0,16);document.querySelector('#underusedPieces').innerHTML=under.map(p=>`<span>${escapeHtml(p.name)}</span>`).join('')}

function renderPieces(){
  const query=document.querySelector('#pieceSearch').value.trim().toLowerCase();
  const category=document.querySelector('#pieceCategory').value;
  const filtered=state.pieces.filter(p=>(category==='all'||p.category===category)&&(!query||`${p.name} ${p.label||''} ${p.category}`.toLowerCase().includes(query)));
  document.querySelector('#pieceResultCount').textContent=`${filtered.length} piece${filtered.length===1?'':'s'}`;
  const grid=document.querySelector('#pieceGrid');grid.innerHTML='';
  if(!filtered.length){grid.innerHTML='<p class="piece-no-results">Nothing in that drawer.</p>';return}
  filtered.forEach((piece,index)=>{
    const button=document.createElement('button');button.type='button';button.className='piece-card';button.style.setProperty('--tilt',`${((index%5)-2)*.22}deg`);
    button.innerHTML=`<div class="piece-photo" data-category="${escapeHtml(piece.category)}" data-index="Piece ${String(state.pieces.indexOf(piece)+1).padStart(3,'0')}"><img loading="lazy" src="${piece.representativeImage}" alt="${escapeHtml(piece.name)} shown within a wardrobe visualisation"></div><h2>${escapeHtml(piece.name)}</h2><p>${escapeHtml(piece.category)} · ${piece.looks.length} look${piece.looks.length===1?'':'s'}</p>`;
    button.addEventListener('click',()=>openPiece(piece.id));grid.append(button);
  });
}

function piecePhoto(piece,className=''){return `<div class="piece-photo ${className}" data-category="${escapeHtml(piece.category)}" data-index="Piece ${String(state.pieces.indexOf(piece)+1).padStart(3,'0')}"><img loading="lazy" src="${piece.representativeImage}" alt="${escapeHtml(piece.name)} shown within a wardrobe visualisation"></div>`}
function openPiece(id){
  const piece=state.pieceMap.get(id);if(!piece)return;
  const looks=piece.looks.map(lookId=>state.looks.find(l=>l.id===lookId)).filter(Boolean);
  document.querySelector('#pieceDialogContent').innerHTML=`<article class="piece-detail"><div class="piece-hero">${piecePhoto(piece)}</div><h2 id="pieceDialogTitle">${escapeHtml(piece.name)}</h2><p class="piece-meta">${escapeHtml(piece.category)} · ${looks.length} complete look${looks.length===1?'':'s'} in the book</p><button class="build-around" type="button" data-build-piece="${escapeHtml(piece.id)}">Build a fit around this</button><h3>Seen in the lookbook</h3><div class="piece-look-strip">${looks.map(l=>`<button type="button" data-look-id="${escapeHtml(l.id)}"><img loading="lazy" src="${l.image}" alt="${escapeHtml(l.title)}"><span>${escapeHtml(l.title)}</span></button>`).join('')}</div></article>`;
  const build=el("pieceDialogContent").querySelector("[data-build-piece]");
  if(looks.some(l=>!l.manualOnly))build.onclick=()=>pinPiece(piece.id);
  else build.remove();
  el('pieceDialog').showModal();el('pieceDialog').scrollTop=0;
}
function pinPiece(id){
  state.pinnedPiece=id;
  el('piecePinName').textContent=state.pieceMap.get(id).name;
  el('piecePin').hidden=false;
  el('pieceDialog').close();
  showTab('builder',false);
  el('result').hidden=true;
  el('piecePin').scrollIntoView({block:'start'});
}
function clearPiecePin(){
  state.pinnedPiece=null;
  el('piecePin').hidden=true;
  el('againButton').hidden=false;
}
function showTab(tab,scroll=true){
  document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===tab));
  document.querySelectorAll('[data-tab]').forEach(b=>{
    const active=b.dataset.tab===tab;
    b.classList.toggle('active',active);
    if(active)b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  });
  if(tab==='rotation')renderRotation();
  if(tab==='wardrobe')renderWardrobe();
  if(tab==='pieces')renderPieces();
  if(scroll)window.scrollTo({top:0});
}
function setupEvents(){
  document.querySelectorAll('[data-choice]').forEach(group=>{
    const options=group.querySelectorAll('button');
    options.forEach(button=>{
      button.setAttribute('aria-pressed',String(button.classList.contains('selected')));
      button.onclick=()=>{
        options.forEach(b=>{
          b.classList.toggle('selected',b===button);
          b.setAttribute('aria-pressed',String(b===button));
        });
        state.choices[group.dataset.choice]=button.dataset.value;
      };
    });
  });
  el('fitForm').onsubmit=e=>{e.preventDefault();buildFit()};
  el('againButton').onclick=buildFit;
  el('favouriteButton').onclick=toggleFavourite;
  el('wornButton').onclick=markWorn;
  el('clearPiecePin').onclick=clearPiecePin;
  el('pieceSearch').oninput=renderPieces;
  el('pieceCategory').onchange=renderPieces;
  el('closePieceDialog').onclick=()=>el('pieceDialog').close();
  el('pieceDialog').onclick=e=>{
    if(e.target===e.currentTarget)e.currentTarget.close();
    const button=e.target.closest('[data-look-id]');
    if(button){
      el('pieceDialog').close();
      reopen(lookup(button.dataset.lookId));
    }
  };
  el('pieceList').onclick=e=>{
    const button=e.target.closest('[data-piece-id]');
    if(button)openPiece(button.dataset.pieceId);
  };
  document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));
  window.addEventListener('pageshow',e=>{if(e.persisted)refreshHistory()});
  window.addEventListener('storage',e=>{
    if(e.key===null||e.key==='dailyFit:wears'||e.key==='dailyFit:favourites')refreshHistory();
  });
}
async function init(){
  setupEvents();
  el('today').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(new Date());
  const load=async file=>{
    const response=await fetch(file+'.json?v=8',{cache:'no-store'});
    if(!response.ok)throw Error('Missing '+file);
    return response.json();
  };
  try{
    const [looks,pieces]=await Promise.all([load('looks'),load('garment-index')]);
    state.looks=looks.filter(l=>l.collection==='core').map(l=>({...l,image:'../'+l.image}));
    state.pieces=pieces.filter(p=>p.looks.some(lookup)).map(p=>({...p,representativeImage:'../'+p.representativeImage}));
    state.pieceMap=new Map(state.pieces.map(p=>[p.id,p]));
    state.looks.forEach(l=>{l._text=textFor(l);l._tags=tagsFor(l)});
    const categories=[...new Set(state.pieces.map(p=>p.category))].sort();
    categories.forEach(c=>el('pieceCategory').add(new Option(c,c)));
    el('weatherLine').textContent=automatic().length+' arrangements';
    el('buildButton').disabled=false;
    el('buildButton').innerHTML='<span>BUILD TODAY’S FIT</span><i>+</i>';
    refreshHistory();
    if(el('view-pieces').classList.contains('active'))renderPieces();
    const shared=lookup(new URLSearchParams(location.search).get('look'));
    if(shared)reopen(shared);
  }catch(error){
    showTab('builder');
    el('loadError').hidden=false;
    el('buildButton').hidden=true;
    console.error(error);
  }
}
init();
