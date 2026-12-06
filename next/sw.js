/* Life (new shell) service worker. Scope: this folder only, so it takes over from the classic app's worker for /next/.
   Cache names start with "life-fdb" on purpose: the classic worker deletes every cache that does not, on each of its updates. */
const VERSION='life-fdb-next-6f6f20b5';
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

/* the end-to-end key lives in IndexedDB as a non-extractable CryptoKey (written by the app) */
function e2eKey(){return new Promise(res=>{try{const r=indexedDB.open('life-keys',1);
  r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('k'))r.result.createObjectStore('k')};
  r.onerror=()=>res(null);r.onsuccess=()=>{try{const d=r.result,t=d.transaction('k','readonly'),q=t.objectStore('k').get('e2e');q.onsuccess=()=>{res(q.result||null);d.close()};q.onerror=()=>{res(null);d.close()}}catch(x){res(null)}}}catch(x){res(null)}})}
const unb64=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u};
async function openEnc(enc){try{const k=await e2eKey();if(!k||!enc||!enc.iv||!enc.ct)return null;
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(enc.iv)},k,unb64(enc.ct));const o=JSON.parse(new TextDecoder().decode(pt));
  return o&&typeof o==='object'?{title:String(o.title||'').slice(0,200),body:String(o.body||'').slice(0,500)}:null}catch(e){return null}}
/* only links inside this app are opened from a notification */
function safeUrl(u){try{const x=new URL(u||'./',self.registration.scope),s=new URL('./',self.registration.scope);return x.origin===s.origin&&x.pathname.startsWith(s.pathname)?x.href:s.href}catch(e){return new URL('./',self.registration.scope).href}}

/* notifications from your Life server */
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){d={title:'Life',body:e.data?e.data.text():''}}
  if(!d||typeof d!=='object')d={};
  e.waitUntil((async()=>{let title=d.title||'Life',body=d.body||'';
    if(d.enc){const o=await openEnc(d.enc);if(o&&o.title){title=o.title;body=o.body}}
    return self.registration.showNotification(String(title),{body:String(body),tag:d.tag?String(d.tag):undefined,icon:'./icon-192.png',badge:'./icon-192.png',data:{url:safeUrl(d.url)}})})());
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=safeUrl(e.notification.data&&e.notification.data.url);
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){c.navigate&&c.navigate(url).catch(()=>{});return c.focus()}}return self.clients.openWindow(url)}));
});
