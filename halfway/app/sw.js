// Halfway service worker: offline app shell + encrypted push notifications.
const VERSION = 'hw-v3';
const SHELL = [
  '/', '/index.html', '/manifest.webmanifest', '/css/app.css',
  '/fonts/geist.woff2', '/fonts/instrument-serif.woff2', '/fonts/instrument-serif-italic.woff2',
  '/icons/icon-192.png', '/icons/apple-touch-icon.png',
  '/js/app.js', '/js/core/api.js', '/js/core/crypto.js', '/js/core/db.js', '/js/core/icons.js', '/js/core/sync.js', '/js/core/ui.js', '/js/core/words.js',
  '/css/us.css', '/css/draw.css', '/css/photos.css', '/css/together.css', '/css/letters.css',
  '/js/features/data/questions.js', '/js/features/data/thisorthat.js', '/js/features/data/cities.js',
  '/js/features/us.js', '/js/features/draw.js', '/js/features/photos.js', '/js/features/together.js', '/js/features/letters.js',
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
  }).catch(() => caches.match(e.request).then((r) => r || caches.match('/'))));
});

// ---------- push ----------
function idb() {
  return new Promise((res, rej) => { const r = indexedDB.open('halfway'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}
function get(d, store, key) {
  return new Promise((res) => { try { const r = d.transaction(store).objectStore(store).get(key); r.onsuccess = () => res(r.result); r.onerror = () => res(undefined); } catch { res(undefined); } });
}
function unb64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); const b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, (c) => c.charCodeAt(0)); }

async function noticeText(p) {
  const fallback = { title: 'Halfway', body: p.k === 'join' ? 'Someone entered your invite code. Open Halfway to finish pairing.' : 'Something new from your person' };
  if (p.k !== 'msg' || !p.nt) return fallback;
  try {
    const d = await idb();
    const key = await get(d, 'kv', 'ntKey');
    const members = (await get(d, 'kv', 'members')) || {};
    if (!key) return fallback;
    const iv = unb64u(p.nt.slice(0, 16));
    const ct = unb64u(p.nt.slice(16));
    const n = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`nt|${p.i}`) }, key, ct)));
    const person = members[p.f];
    const prof = person ? (await get(d, 'items', `f:profile.${person}`))?.body?.v : null;
    const name = prof?.name || 'Your person';
    return { title: 'Halfway', body: `${name} ${String(n.text).slice(0, 120)}`, tag: n.type === 'tap' ? 'tap' : undefined };
  } catch { return fallback; }
}

self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch {}
  e.waitUntil(noticeText(p).then((n) => self.registration.showNotification(n.title, { body: n.body, tag: n.tag, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png', data: { url: '/' } })));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((cs) => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow('/'); }));
});
