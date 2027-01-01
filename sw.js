const V='doodlepanic-13';
const FILES=['./','index.html','style.css?v=23','app.js?v=23','woorden.js?v=5','woorden-en.js?v=3','manifest.json','icon-192.png','icon-180.png','fonts/unbounded-latin.woff2','fonts/manrope-latin.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Pagina zelf: eerst internet (dan heb je altijd de nieuwste versie), offline uit de opslag.
// Overige bestanden hebben een versienummer en komen uit de opslag.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(e.request.mode==='navigate'){
    e.respondWith(Promise.race([
      fetch(e.request).then(res=>{ if(res.ok){const cp=res.clone();caches.open(V).then(c=>c.put('index.html',cp));} return res; }),
      new Promise((_,nee)=>setTimeout(nee,4000))
    ]).catch(()=>caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
    if(res.ok&&e.request.url.startsWith(self.location.origin)){const cp=res.clone();caches.open(V).then(c=>c.put(e.request,cp));}
    return res;}).catch(()=>caches.match('index.html'))));
});
