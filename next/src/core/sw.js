/* Life (new shell) service worker. Scope: this folder only, so it takes over from the classic app's worker for /next/.
   Cache names start with "life-fdb" on purpose: the classic worker deletes every cache that does not, on each of its updates. */
const VERSION='life-fdb-next-__VER__';
const SHELL=['./','./index.html','./app.js','./app.css','./core.js','./foodworker.js','./manifest.webmanifest','./fonts/archivo.woff2'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>Promise.all(SHELL.map(u=>c.add(new Request(u,{cache:'reload'})).catch(()=>{})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('life-fdb-next-')&&k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const bare=u=>{const x=new URL(u);x.search='';x.hash='';return x.href};
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);if(url.origin!==location.origin)return;
  const scope=new URL('./',self.registration.scope).pathname,root=new URL('../',self.registration.scope).pathname;
  /* the food database, shared with the classic app: cache first, in the classic app's own cache so it is downloaded once */
  if(url.pathname.startsWith(root+'fdb/')){
    e.respondWith(caches.open('life-fdb-2').then(c=>c.match(req,{ignoreSearch:true}).then(r=>r||fetch(req).then(n=>{if(n.ok){const x=n.clone();e.waitUntil(c.put(bare(req.url),x))}return n}))));return}
  /* big shared files from the classic app (foods.txt, exercises.json, notes.js, pf.js, pdfjs, icons): cache, refresh in the background */
  if(!url.pathname.startsWith(scope)){if(!url.pathname.startsWith(root))return;
    e.respondWith(caches.open(VERSION).then(c=>c.match(req,{ignoreSearch:true}).then(r=>{const net=fetch(req).then(n=>{if(n.ok&&n.type==='basic')c.put(bare(req.url),n.clone());return n});if(r){e.waitUntil(net.catch(()=>{}));return r}return net})));return}
  /* this shell: saved copy at once (opens offline, no white screen), new version fetched for the next launch */
  const net=fetch(req.mode==='navigate'?new Request(req.url,{cache:'no-cache',credentials:'same-origin'}):req,req.mode==='navigate'?undefined:{cache:'no-cache'}).then(r=>{if(r.ok&&r.type==='basic'){const c=r.clone();caches.open(VERSION).then(x=>x.put(bare(req.url),c))}return r});
  if(req.mode==='navigate'){e.respondWith(caches.open(VERSION).then(c=>c.match('./index.html')).then(r=>{if(r){e.waitUntil(net.catch(()=>{}));return r}return net}).catch(()=>net));return}
  e.respondWith(net.catch(()=>caches.match(req,{ignoreSearch:true}).then(r=>r||Response.error())));
});
