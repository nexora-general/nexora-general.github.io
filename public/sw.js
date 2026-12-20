const CACHE='nexora-shell-v2-0-1';
const PRECACHE=['/','/index.html','/manifest.webmanifest','/catalog.json','/favicon.svg','/assets/nexora/merge-cover.svg','/assets/nexora/game-placeholder.svg','/assets/skyhop/hero.webp','/assets/skyhop/cover.webp','/assets/skyhop/thumbnail.webp','/assets/skyhop/icon.webp'];
async function precacheBundle(cache){
  try{
    const res=await fetch('/index.html',{cache:'no-cache'});
    if(!res.ok)return;
    const html=await res.clone().text();
    await cache.put('/index.html',res);
    const urls=new Set();
    for(const m of html.matchAll(/(?:src|href)=["'](\/assets\/[^"']+\.(?:js|css))["']/g))urls.add(m[1]);
    await Promise.all([...urls].map(async url=>{
      try{
        const r=await fetch(url);
        if(!r.ok)return;
        if(url.endsWith('.css')){
          const css=await r.clone().text();
          await cache.put(url,r);
          const fonts=new Set();
          for(const f of css.matchAll(/url\((?:["']?)(\/assets\/[^)"']+\.(?:woff2?|ttf|otf))(?:["']?)\)/g))fonts.add(f[1]);
          await Promise.all([...fonts].map(async font=>{
            try{const fr=await fetch(font);if(fr.ok)await cache.put(font,fr)}catch(e){}
          }));
        }else{
          await cache.put(url,r);
        }
      }catch(e){}
    }));
  }catch(e){}
}
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(async cache=>{await cache.addAll(PRECACHE);await precacheBundle(cache)}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{const req=event.request;if(req.method!=='GET'||new URL(req.url).origin!==self.location.origin)return;
 if(req.mode==='navigate'){event.respondWith(fetch(req).then(response=>{const copy=response.clone();caches.open(CACHE).then(cache=>cache.put('/index.html',copy));return response}).catch(()=>caches.match('/index.html').then(cached=>cached||caches.match('/'))));return}
 const url=new URL(req.url);
 if(url.pathname==='/catalog.json'){event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match('/catalog.json');const fresh=fetch(req).then(async response=>{if(response.ok)await cache.put('/catalog.json',response.clone());return response}).catch(()=>cached);return cached||fresh}));return}
 const isStatic=/\.(?:js|css|svg|webp|png|jpg|woff2?|ico|webmanifest)$/.test(url.pathname);
 if(isStatic){event.respondWith(caches.match(req).then(cached=>{const fresh=fetch(req).then(response=>{if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy))}return response}).catch(()=>cached);return cached||fresh}))}
});
