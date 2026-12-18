const CACHE='nexora-offline-v1';
const SHELL=['/','/index.html','/manifest.webmanifest','/favicon.svg','/assets/nexora/game-placeholder.svg','/assets/skyhop/hero.webp','/assets/skyhop/cover.webp','/assets/skyhop/thumbnail.webp','/assets/skyhop/icon.webp'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;const url=new URL(req.url);
 if(url.origin!==self.location.origin)return;
 if(req.mode==='navigate'){e.respondWith(fetch(req).then(r=>{const copy=r.clone();caches.open(CACHE).then(c=>c.put('/index.html',copy));return r}).catch(()=>caches.match('/index.html')));return}
 e.respondWith(caches.match(req).then(cached=>{
  const network=fetch(req).then(r=>{if(r.ok&&['script','style','font','image'].includes(req.destination))caches.open(CACHE).then(c=>c.put(req,r.clone()));return r}).catch(()=>cached);
  return cached||network;
 }));
});
