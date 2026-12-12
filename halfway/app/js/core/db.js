// Tiny IndexedDB wrapper. Everything Halfway keeps lives here, on this device only.
const NAME = 'halfway';
const VERSION = 1;
let dbp = null;

export function open() {
  if (dbp) return dbp;
  dbp = new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, VERSION);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('kv');
      const items = d.createObjectStore('items', { keyPath: 'id' });
      items.createIndex('type', 'type');
      items.createIndex('ts', 'ts');
      d.createObjectStore('blobs', { keyPath: 'id' });
      d.createObjectStore('outbox', { keyPath: 'id' });
      d.createObjectStore('chunks', { keyPath: 'k' });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then((d) => new Promise((resolve, reject) => {
    const t = d.transaction(store, mode);
    const s = t.objectStore(store);
    let out;
    Promise.resolve(fn(s)).then((v) => { out = v; });
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}
const req = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

export const kvGet = (k) => tx('kv', 'readonly', (s) => req(s.get(k)));
export const kvSet = (k, v) => tx('kv', 'readwrite', (s) => { s.put(v, k); });
export const kvDel = (k) => tx('kv', 'readwrite', (s) => { s.delete(k); });

export const get = (store, k) => tx(store, 'readonly', (s) => req(s.get(k)));
export const put = (store, v) => tx(store, 'readwrite', (s) => { s.put(v); });
export const del = (store, k) => tx(store, 'readwrite', (s) => { s.delete(k); });
export const all = (store) => tx(store, 'readonly', (s) => req(s.getAll()));
export const byType = (type) => tx('items', 'readonly', (s) => req(s.index('type').getAll(type)));
export const keys = (store) => tx(store, 'readonly', (s) => req(s.getAllKeys()));
export const count = (store) => tx(store, 'readonly', (s) => req(s.count()));
export const clearAll = async () => { const d = await open(); d.close(); dbp = null; await req(indexedDB.deleteDatabase(NAME)); };

/** Delete chunk records for one file. */
export const delChunks = (fileId, n) => tx('chunks', 'readwrite', (s) => { for (let i = 0; i < n; i++) s.delete(`${fileId}:${i}`); });
