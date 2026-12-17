'use strict';
const PREFIX='other-arrangements:'+self.registration.scope+':',CACHE=PREFIX+'6d754ac55d738774',SHELL=["./","./index.html","./lookbook.html","./daily-fit/","./daily-fit/cover.css?v=9","./daily-fit/lookbook.html","./daily-fit/studio.html","./daily-fit/classic.css?v=9","./daily-fit/classic.js?v=9","./daily-fit/style.css?v=9","./daily-fit/model.js?v=9","./daily-fit/fabrics.js?v=9","./daily-fit/tailoring.js?v=9","./daily-fit/lower.js?v=9","./daily-fit/accessories.js?v=9","./daily-fit/studio.js?v=9","./daily-fit/software.js?v=9","./daily-fit/viewer.js?v=9","./daily-fit/builder.js?v=9","./daily-fit/app.js?v=9","./daily-fit/cover.js?v=10","./assets/looks/shearling-blue.jpg","./daily-fit/garment-index.json?v=9","./daily-fit/looks.json?v=9","./style.css","./app.js","./flow-model.js","./data.js","./manifest.webmanifest","./assets/wordmark.svg","./assets/icon-192.png","./assets/icon-512.png","./assets/fonts/NothingYouCouldDo.ttf"];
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
