// Keeps the app itself on the phone so it opens with no signal. Map tiles are kept by tiles.js.
const V='downwind-8';
const FILES=['./','index.html','style.css','app.js','backup.js','deer-log.js','deer-sits.js','duck-log.js','duck-rules.js','duck-sits.js','duck.js','gps.js','hear.js','land.js','layers.js','lib.js','map.js','offline.js','owners.js','pins.js','season.js','sky.js','spots.js','store.js','survey.js','taps.js','tiles.js','trace.js','ui.js','update.js','weather.js','wind.js','manifest.webmanifest','vendor/leaflet.js','vendor/leaflet.css','vendor/suncalc.js','vendor/national-park.woff2','icons/icon-180.png','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V&&x.startsWith('downwind-')).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(caches.open(V).then(async c=>{
    // one version is one set of files: nothing here is swapped piece by piece, a new V brings them all
    return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'&&await c.match('index.html'))||fetch(e.request);
  }));
});
self.addEventListener('message',e=>{if(e.data==='version')e.source.postMessage({version:+V.split('-')[1]})});
