// Halfway service worker: offline app shell + encrypted push notifications.
const VERSION = 'hw-v4';
const SHELL = [
  '/', '/index.html', '/manifest.webmanifest', '/css/app.css',
  '/fonts/great-vibes.woff2', '/fonts/dm-sans.woff2', '/icons/grain.png',
  '/icons/icon-192.png', '/icons/apple-touch-icon.png',
  '/js/app.js', '/js/core/api.js', '/js/core/crypto.js', '/js/core/db.js', '/js/core/icons.js', '/js/core/store.js', '/js/core/sync.js', '/js/core/ui.js', '/js/core/words.js', '/js/core/fx.js', '/js/core/keep.js', '/icons/mark.svg',
  '/css/us.css', '/css/draw.css', '/css/photos.css', '/css/together.css', '/css/letters.css',
  '/js/features/data/questions.js', '/js/features/data/thisorthat.js', '/js/features/data/cities.js',
  '/js/features/us.js', '/js/features/draw.js', '/js/features/photos.js', '/js/features/together.js', '/js/features/letters.js', '/js/features/quiz.js', '/css/quiz.css', '/js/features/plans.js', '/css/plans.css', '/js/features/about.js', '/css/about.css',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(SHELL.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (so updates land on the next open), cache as the offline fallback. API never cached.
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith((e.request.mode === 'navigate' ? fetch(e.request) : fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('/') : Response.error()))));
});

// ---------- push ----------
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function get(d, store, key) {
  return new Promise((res) => { try { const r = d.transaction(store).objectStore(store).get(key); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); } catch { res(undefined); } });
}
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }

// Names are fixed in Halfway: person A is Guppy, person B is Muffy. The device -> person map is kept in
// clear ('members'), so even a locked phone can say who without saying what.
const NAMES = { A: 'Guppy', B: 'Muffy' };
const ROUTE = /^[a-z]+(\/[A-Za-z0-9:_-]+)?$/;
async function noticeText(p) {
  if (p.k === 'join') return { title: 'Halfway', body: 'Someone entered your invite code. Open Halfway to finish pairing.' };
  let who = null;
  let d = null;
  try { d = await idb(); const members = (await get(d, 'kv', 'members')) || {}; who = NAMES[members[p.f]] || null; } catch {}
  const fallback = who ? { title: who, body: `${who} sent you something` } : { title: 'Halfway', body: 'Something new in Halfway' };
  if (p.k !== 'msg' || !p.nt || !d) return fallback;
  try {
    // Notice keys exist only while the app is unlocked (removed on lock), so a locked phone shows the generic text.
    const cur = await get(d, 'kv', 'ntKey');
    const byEp = (await get(d, 'kv', 'ntKeys')) || {};
    const key = byEp[p.e || '0'] || cur;
    const members = (await get(d, 'kv', 'members')) || {};
    if (!key) return fallback;
    const iv = unb64u(p.nt.slice(0, 16));
    const ct = unb64u(p.nt.slice(16));
    const n = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`nt|${p.i}`) }, key, ct)));
    const person = members[p.f];
    let name = NAMES[person] || 'Halfway';
    try {
      // Local items are encrypted at rest; the app keeps the two first names under the notice key for this.
      const w = await get(d, 'kv', 'ntNames');
      const names = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(w.iv), additionalData: new TextEncoder().encode('nt-names') }, cur, unb64u(w.ct))));
      if (person && typeof names[person] === 'string' && names[person]) name = names[person];
    } catch { /* keep the generic name */ }
    const url = typeof n.url === 'string' && n.url.length <= 80 && ROUTE.test(n.url) ? n.url : 'us';
    // App lock on and the app out of view for 5+ minutes: say who, not what.
    const hiddenAt = await get(d, 'kv', 'hiddenAt');
    if ((await get(d, 'kv', 'lock')) && (!Number.isFinite(hiddenAt) || Date.now() - hiddenAt > 300000)) return { title: name, body: `${name} sent you something`, tag: n.type === 'tap' ? 'tap' : undefined, url };
    return { title: name, body: `${name} ${String(n.text).slice(0, 160)}`, tag: n.type === 'tap' ? 'tap' : undefined, url };
  } catch { return fallback; }
}

self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(noticeText(p).then((n) => self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: n.url || 'us' } })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const raw = e.notification.data && e.notification.data.url;
  const route = typeof raw === 'string' && ROUTE.test(raw) ? raw : 'us';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    for (const c of cs) { c.postMessage({ nav: route }); if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(`/#${route}`);
  }));
});
