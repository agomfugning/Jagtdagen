const V='falbejagt-v17';
const SHELL=['./','index.html','app.js','jagttider.js','schweiss.js','fugle.js','skud.js','manifest.webmanifest','icon-192.png','icon-180.png','vendor/leaflet.css','vendor/leaflet.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='tiles').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname.includes('nominatim')||u.hostname.includes('open-meteo')||u.pathname.includes('/fugle/models/'))return;
  if(u.hostname.includes('tile.openstreetmap.org')||u.hostname.includes('arcgisonline')){
    e.respondWith(caches.open('tiles').then(async c=>{const hit=await c.match(e.request);const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);return hit||net}));return;
  }
  // netværk først for appens egne filer, så opdateringer kommer hurtigt ud
  // GitHub Pages og telefonens cache gemmer filer i op til 10 min; spørg altid serveren direkte
  const fresh=u.origin===location.origin&&!u.pathname.includes('/fugle/')?fetch(u.href+(u.search?'&':'?')+'_='+Date.now(),{cache:'no-store'}):fetch(e.request);
  e.respondWith(fresh.then(r=>{if(r.ok&&(u.origin===location.origin)){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
