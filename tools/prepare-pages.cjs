'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist');
const files=folder=>fs.readdirSync(folder,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(folder,e.name)):[path.join(folder,e.name)]);
const data=JSON.parse(fs.readFileSync(path.join(dist,'book-data.json'),'utf8'));
fs.writeFileSync(path.join(dist,'data.js'),'window.OA_DATA='+JSON.stringify(data).replaceAll('<','\\u003c')+';');
fs.writeFileSync(path.join(dist,'looks.json'),JSON.stringify(data.looks,null,2)+'\n');
fs.writeFileSync(path.join(dist,'pieces.json'),JSON.stringify(data.pieces,null,2)+'\n');
const dailyFit=path.join(dist,'daily-fit');
if(fs.existsSync(dailyFit)){
 // The fitting room is a curated subset. Keep the source zine intact.
 const edit=data.looks.filter(look=>look.collection==='core');
 const available=new Set(edit.flatMap(look=>look.items));
 // Owner additions can be worn in the studio without moving an archive
 // outfit into the Edit or attaching a new garment to an old Polaroid.
 const additions=new Map([['9764g','Lime green beanie']]);
 const wardrobe=data.pieces.filter(piece=>available.has(piece.id)||additions.has(piece.id))
  .map(piece=>additions.has(piece.id)?{...piece,name:additions.get(piece.id)}:piece);
 const checks=new Set(['9734','9736','9756']);
 const options=edit.map(look=>({
  ...look,manualOnly:look.items.some(id=>checks.has(id)),
  related:(look.related||[]).filter(id=>edit.some(l=>l.id===id))
 }));
 fs.writeFileSync(path.join(dailyFit,'looks.json'),JSON.stringify(options,null,2)+'\n');
 fs.writeFileSync(path.join(dailyFit,'pieces.json'),JSON.stringify(wardrobe,null,2)+'\n');
 const garmentIndex=wardrobe.map(piece=>{
  const looks=options.filter(look=>look.items.includes(piece.id)).sort((a,b)=>Number(a.manualOnly)-Number(b.manualOnly));
  return {...piece,looks:looks.map(look=>look.id),representativeLook:looks[0]?.id||null,representativeImage:looks[0]?.image||null};
 });
 fs.writeFileSync(path.join(dailyFit,'garment-index.json'),JSON.stringify(garmentIndex,null,2)+'\n');
}
const hash=crypto.createHash('sha256');
for(const file of files(dist).sort()){
 if(path.basename(file)==='sw.js')continue;
 hash.update(path.relative(dist,file));hash.update(fs.readFileSync(file));
}
hash.update(fs.readFileSync(__filename));
const version=hash.digest('hex').slice(0,16);
const shell=['./','./index.html','./lookbook.html','./daily-fit/','./daily-fit/cover.css?v=9','./daily-fit/lookbook.html','./daily-fit/studio.html','./daily-fit/classic.css?v=9','./daily-fit/classic.js?v=9','./daily-fit/style.css?v=9',
 ...['model','fabrics','tailoring','lower','accessories','studio','software','viewer','builder','app'].map(n=>'./daily-fit/'+n+'.js?v=9'),
 './daily-fit/cover.js?v=10','./assets/looks/shearling-blue.jpg',
 './daily-fit/garment-index.json?v=9','./daily-fit/looks.json?v=9','./style.css','./app.js','./flow-model.js','./data.js','./manifest.webmanifest','./assets/wordmark.svg','./assets/icon-192.png','./assets/icon-512.png','./assets/fonts/NothingYouCouldDo.ttf'];
const worker=`'use strict';
const PREFIX='other-arrangements:'+self.registration.scope+':',CACHE=PREFIX+'${version}',SHELL=${JSON.stringify(shell)};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);let next=0;
 async function worker(){while(next<SHELL.length){const url=SHELL[next++],response=await fetch(new Request(url,{cache:'reload'}));if(!response.ok)throw Error('App shell unavailable');await cache.put(url,response);}}
 await Promise.all(Array.from({length:6},worker));await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
 await self.clients.claim();for(const client of await self.clients.matchAll({type:'window'})){try{await client.navigate(client.url);}catch{}}
})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url),scope=new URL(self.registration.scope);
 if(request.method!=='GET'||request.headers.has('range')||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE),dailyFitPath=new URL('./daily-fit/',self.location.href).pathname,isDailyFit=url.pathname.startsWith(dailyFitPath),isShell=request.mode==='navigate'||isDailyFit||SHELL.some(p=>new URL(p,self.location.href).pathname===url.pathname);
  if(!isShell){const cached=await cache.match(request);if(cached)return cached;}
  try{const response=await fetch(request);if(response.ok){try{await cache.put(request,response.clone());}catch{}}return response;}
  catch(error){const cached=await cache.match(request);if(cached)return cached;if(request.mode==='navigate'){const page=await cache.match(request,{ignoreSearch:true});return page||cache.match('./daily-fit/');}throw error;}
 })());
});
`;
new(require('node:vm').Script)(worker);
fs.writeFileSync(path.join(dist,'sw.js'),worker);
console.log(JSON.stringify({version,looks:data.looks.length,core:data.looks.filter(l=>l.collection==='core').length,explore:data.looks.filter(l=>l.collection==='explore').length}));
