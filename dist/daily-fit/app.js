const storage={
  read(key,fallback){try{const value=window.localStorage.getItem(key);return value===null?fallback:JSON.parse(value)}catch{return fallback}},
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

function buildFit(excludeCurrent=false){if(!state.looks.length)return;let ranked=state.looks.map(scoreLook).sort((a,b)=>b.score-a.score);if(excludeCurrent&&state.current)ranked=ranked.filter(x=>x.look.id!==state.current.id);const shortlist=ranked.slice(0,Math.min(7,ranked.length));const pick=shortlist[Math.floor(Math.random()*Math.min(4,shortlist.length))]||ranked[0];showLook(pick.look,pick.reasons,pick.score);document.querySelector('#result').hidden=false;setTimeout(()=>document.querySelector('#result').scrollIntoView({behavior:'smooth',block:'start'}),30)}
function showLook(look,reasons=[],score=0){state.current=look;const img=document.querySelector('#lookImage');img.src=look.image;img.alt=`${look.title} outfit`;document.querySelector('#lookTitle').textContent=look.title;document.querySelector('#lookNumber').textContent=`Look ${String(state.looks.indexOf(look)+1).padStart(3,'0')}`;document.querySelector('#lookWhy').textContent=look.why||look.wear||'An arrangement built entirely from your wardrobe.';const pct=Math.max(72,Math.min(98,76+Math.round(score*1.15)));document.querySelector('#matchBadge').textContent=`${pct}%`;const reasonBox=document.querySelector('#matchReasons');reasonBox.innerHTML=[...new Set(reasons)].map(r=>`<span>${escapeHtml(label(r))} match</span>`).join('');const pieces=look.items.map(id=>state.pieceMap.get(id)).filter(Boolean);document.querySelector('#pieceCount').textContent=`${pieces.length}`;document.querySelector('#pieceList').innerHTML=pieces.map(p=>`<li><button type="button" data-piece-id="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button><span>${escapeHtml(p.category)}</span></li>`).join('');document.querySelectorAll('#pieceList [data-piece-id]').forEach(b=>b.addEventListener('click',()=>openPiece(b.dataset.pieceId)));syncFavouriteButton()}
function label(value){return({casual:'day off',evening:'going out',clean:'clean',rain:'rain-ready'}[value]||value)}
function escapeHtml(value=''){return value.replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]))}
function saveLocal(){storage.write('dailyFit:favourites',[...state.favourites]);storage.write('dailyFit:wears',state.wears)}
function syncFavouriteButton(){const button=document.querySelector('#favouriteButton');const saved=state.current&&state.favourites.has(state.current.id);button.classList.toggle('saved',!!saved);button.setAttribute('aria-pressed',String(!!saved));button.textContent=saved?'♥ Saved':'♡ Save'}
function toggleFavourite(){if(!state.current)return;state.favourites.has(state.current.id)?state.favourites.delete(state.current.id):state.favourites.add(state.current.id);saveLocal();syncFavouriteButton();renderRotation()}
function markWorn(){if(!state.current)return;state.wears.unshift({id:state.current.id,date:new Date().toISOString()});saveLocal();const b=document.querySelector('#wornButton');b.textContent='Logged for today ✓';b.disabled=true;setTimeout(()=>{b.textContent='I wore this';b.disabled=false},1800);renderRotation();renderWardrobe()}

function emptyNode(){return document.querySelector('#emptyTemplate').content.cloneNode(true)}
function miniLook(look){const b=document.createElement('button');b.className='mini-look';b.innerHTML=`<img src="${look.image}" alt="${escapeHtml(look.title)}"><b>${escapeHtml(look.title)}</b><small>${look.items.length} pieces</small>`;b.addEventListener('click',()=>{showTab('builder');showLook(look,['saved'],8);document.querySelector('#result').hidden=false;document.querySelector('#result').scrollIntoView({behavior:'smooth'})});return b}
function renderRotation(){const saved=state.looks.filter(l=>state.favourites.has(l.id));const savedBox=document.querySelector('#savedLooks');savedBox.innerHTML='';saved.length?saved.forEach(l=>savedBox.append(miniLook(l))):savedBox.append(emptyNode());document.querySelector('#savedCount').textContent=`${saved.length} looks`;document.querySelector('#savedStat').textContent=saved.length;const grouped=new Map();state.wears.forEach(w=>{const row=grouped.get(w.id)||{count:0,date:w.date};row.count++;if(w.date>row.date)row.date=w.date;grouped.set(w.id,row)});const wornBox=document.querySelector('#wornLooks');wornBox.innerHTML='';if(!grouped.size)wornBox.append(emptyNode());[...grouped.entries()].sort((a,b)=>b[1].date.localeCompare(a[1].date)).forEach(([id,data])=>{const l=state.looks.find(x=>x.id===id);if(!l)return;const row=document.createElement('div');row.className='wear-row';row.innerHTML=`<img src="${l.image}" alt=""><div><b>${escapeHtml(l.title)}</b><span>Last worn ${formatDate(data.date)}</span></div><em>×${data.count}</em>`;wornBox.append(row)});document.querySelector('#wornCount').textContent=`${grouped.size} looks`;document.querySelector('#wornStat').textContent=state.wears.length;const pieceIds=new Set(state.wears.flatMap(w=>state.looks.find(l=>l.id===w.id)?.items||[]));document.querySelector('#streakStat').textContent=pieceIds.size}
function formatDate(iso){return new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'}).format(new Date(iso))}

function tagStrength(look,tag){return look._tags.weather[tag]||look._tags.occasion[tag]||look._tags.vibe[tag]||0}
function coverageCount(a,b){return state.looks.filter(l=>tagStrength(l,a)>=3&&tagStrength(l,b)>=3).length}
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
    button.innerHTML=`<div class="piece-photo" data-category="${escapeHtml(piece.category)}" data-index="Piece ${String(state.pieces.indexOf(piece)+1).padStart(3,'0')}"><img src="${piece.representativeImage}" alt="${escapeHtml(piece.name)} shown within a wardrobe visualisation"></div><h2>${escapeHtml(piece.name)}</h2><p>${escapeHtml(piece.category)} · ${piece.looks.length} look${piece.looks.length===1?'':'s'}</p>`;
    button.addEventListener('click',()=>openPiece(piece.id));grid.append(button);
  });
}

function piecePhoto(piece,className=''){return `<div class="piece-photo ${className}" data-category="${escapeHtml(piece.category)}" data-index="Piece ${String(state.pieces.indexOf(piece)+1).padStart(3,'0')}"><img src="${piece.representativeImage}" alt="${escapeHtml(piece.name)} shown within a wardrobe visualisation"></div>`}
function openPiece(id){
  const piece=state.pieceMap.get(id);if(!piece)return;
  const looks=piece.looks.map(lookId=>state.looks.find(l=>l.id===lookId)).filter(Boolean);
  document.querySelector('#pieceDialogContent').innerHTML=`<article class="piece-detail"><div class="piece-hero">${piecePhoto(piece)}</div><h2 id="pieceDialogTitle">${escapeHtml(piece.name)}</h2><p class="piece-meta">${escapeHtml(piece.category)} · ${looks.length} complete look${looks.length===1?'':'s'} in the book</p><button class="build-around" type="button" data-build-piece="${escapeHtml(piece.id)}">Build a fit around this</button><h3>Seen in the lookbook</h3><div class="piece-look-strip">${looks.map(l=>`<button type="button" data-look-id="${escapeHtml(l.id)}"><img src="${l.image}" alt="${escapeHtml(l.title)}"><span>${escapeHtml(l.title)}</span></button>`).join('')}</div></article>`;
  document.querySelector('[data-build-piece]').addEventListener('click',()=>pinPiece(piece.id));
  document.querySelectorAll('[data-look-id]').forEach(b=>b.addEventListener('click',()=>{const look=state.looks.find(l=>l.id===b.dataset.lookId);document.querySelector('#pieceDialog').close();showTab('builder');showLook(look,['chosen piece'],12);document.querySelector('#result').hidden=false;setTimeout(()=>document.querySelector('#result').scrollIntoView({behavior:'smooth'}),40)}));
  document.querySelector('#pieceDialog').showModal();
}
function pinPiece(id){state.pinnedPiece=id;const piece=state.pieceMap.get(id);document.querySelector('#piecePinName').textContent=piece.name;document.querySelector('#piecePin').hidden=false;document.querySelector('#pieceDialog').close();showTab('builder');document.querySelector('#fitForm').scrollIntoView({behavior:'smooth',block:'start'})}
function clearPiecePin(){state.pinnedPiece=null;document.querySelector('#piecePin').hidden=true}

function showTab(tab){document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.dataset.view===tab));document.querySelectorAll('.tabbar button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));if(tab==='rotation')renderRotation();if(tab==='wardrobe')renderWardrobe();if(tab==='pieces')renderPieces();window.scrollTo({top:0,behavior:'smooth'})}
function setupEvents(){document.querySelectorAll('[data-choice]').forEach(group=>group.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;group.querySelectorAll('button').forEach(x=>x.classList.toggle('selected',x===b));state.choices[group.dataset.choice]=b.dataset.value}));document.querySelector('#fitForm').addEventListener('submit',e=>{e.preventDefault();buildFit(false)});document.querySelector('#againButton').addEventListener('click',()=>buildFit(true));document.querySelector('#favouriteButton').addEventListener('click',toggleFavourite);document.querySelector('#wornButton').addEventListener('click',markWorn);document.querySelector('#clearPiecePin').addEventListener('click',clearPiecePin);document.querySelector('#pieceSearch').addEventListener('input',renderPieces);document.querySelector('#pieceCategory').addEventListener('change',renderPieces);document.querySelector('#closePieceDialog').addEventListener('click',()=>document.querySelector('#pieceDialog').close());document.querySelector('#pieceDialog').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.close()});document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));document.querySelectorAll('[data-tab-link]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tabLink)))}

async function init(){setupEvents();document.querySelector('#today').textContent=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short'}).format(new Date());try{const [looks,pieces]=await Promise.all([fetch('looks.json?v=5',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Looks unavailable');return r.json()}),fetch('garment-index.json?v=5',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Garment index unavailable');return r.json()})]);state.looks=looks.map(l=>({...l,image:`../${l.image}`}));state.pieces=pieces.map(p=>({...p,representativeImage:`../${p.representativeImage}`}));state.pieceMap=new Map(state.pieces.map(p=>[p.id,p]));state.looks.forEach(l=>{l._text=textFor(l);l._tags=tagsFor(l)});const categories=[...new Set(state.pieces.map(p=>p.category))].sort();document.querySelector('#pieceCategory').insertAdjacentHTML('beforeend',categories.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join(''));document.querySelector('#weatherLine').textContent=`${looks.length} arrangements`;const build=document.querySelector('#buildButton');build.disabled=false;build.innerHTML='<span>BUILD TODAY’S FIT</span><i>+</i>';renderRotation();renderWardrobe();renderPieces()}catch(error){document.querySelector('#loadError').hidden=false;document.querySelector('#buildButton').hidden=true;console.error(error)}}
init();
