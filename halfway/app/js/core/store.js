// At-rest encryption for the local stores. Every `items` record keeps only id/type/ts/person/dev/deleted
// in clear (for the indexes); everything else is AES-GCM under the device storage key. Blobs (photos,
// drawings, voice) and incoming file chunks are encrypted the same way. Fresh IV per write; the AAD
// binds the store and the record id, so records can't be swapped between slots.
// The storage key lives in memory only while unlocked (see sync.js vault). Only sync.js uses this.
import * as C from './crypto.js';
import * as db from './db.js';

const S = crypto.subtle;
let key = null;
let tombs = null; // Set of item ids that have a tombstone (lazy cache)
let files = null; // Map file id -> manifest item id (lazy cache)

export function setKey(k) { key = k; tombs = null; files = null; }
export const ready = () => !!key;

const CLEAR = new Set(['id', 'type', 'ts', 'person', 'dev', 'deleted']);
const itemAad = (r) => C.utf8(`hw-local|items|${r.id}|${r.type}|${r.person || ''}|${r.dev || ''}`);
const blobAad = (id) => C.utf8(`hw-local|blobs|${id}`);
const chunkAad = (k) => C.utf8(`hw-local|chunks|${k}`);

async function enc(bytes, aad) {
  if (!key) throw new Error('locked');
  const iv = C.rand(12);
  return { iv, ct: await S.encrypt({ name: 'AES-GCM', iv, additionalData: aad }, key, bytes) };
}
async function dec(x, aad) {
  return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: x.iv, additionalData: aad }, key, x.ct));
}

// ---------- items ----------
async function sealRec(item) {
  const rec = {};
  const rest = {};
  for (const [k, v] of Object.entries(item)) {
    if (k === 'x') continue;
    if (CLEAR.has(k)) { if (v !== undefined) rec[k] = v; } else rest[k] = v;
  }
  rec.x = await enc(C.utf8(JSON.stringify(rest)), itemAad(rec));
  return rec;
}
async function openRec(rec) {
  if (!rec) return undefined;
  if (!rec.x) return rec; // written before at-rest encryption; migrate() rewrites these on unlock
  if (!key) return null;
  try {
    const rest = JSON.parse(C.fromUtf8(await dec(rec.x, itemAad(rec))));
    const { x, ...clear } = rec;
    return { ...rest, ...clear };
  } catch { console.warn('unreadable local record', rec.id); return null; }
}
const openAll = async (recs) => (await Promise.all(recs.map(openRec))).filter(Boolean);

export async function getItem(id) { return (await openRec(await db.get('items', id))) || undefined; }
export async function hasItem(id) { return !!(await db.get('items', id)); }
export async function putItem(item) {
  await db.put('items', await sealRec(item));
  if (item.type === 'del' && tombs && typeof item.body?.target === 'string') tombs.add(item.body.target);
  if (item.type === 'file' && files && typeof item.body?.f === 'string' && !files.has(item.body.f)) files.set(item.body.f, item.id);
}
export async function byType(type) { return openAll(await db.byType(type)); }
export async function allItems() { return openAll(await db.all('items')); }

/** Is there a tombstone for this item id? */
export async function hasTomb(id) {
  if (!tombs) { tombs = new Set(); for (const d of await byType('del')) if (typeof d.body?.target === 'string') tombs.add(d.body.target); }
  return tombs.has(id);
}
/** The manifest item ('file') for a file id. */
export async function fileManifest(f) {
  if (!files) { files = new Map(); for (const m of await byType('file')) if (typeof m.body?.f === 'string' && !files.has(m.body.f)) files.set(m.body.f, m.id); }
  const id = files.get(f);
  return id ? getItem(id) : undefined;
}

// ---------- blobs ----------
// Plaintext layout: [u16 mime length][mime utf8][bytes].
export async function putBlob({ id, blob, at }) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const mime = C.utf8(String(blob.type || '').slice(0, 200));
  const head = new Uint8Array(2 + mime.length);
  new DataView(head.buffer).setUint16(0, mime.length);
  head.set(mime, 2);
  const x = await enc(C.concat(head, bytes), blobAad(id));
  await db.put('blobs', { id, x, size: bytes.length, at: at || Date.now() });
}
export async function getBlob(id) {
  const r = await db.get('blobs', id);
  if (!r) return undefined;
  if (r.blob) return r; // pre-migration record
  if (!key) return undefined;
  try {
    const p = await dec(r.x, blobAad(id));
    const n = new DataView(p.buffer, p.byteOffset).getUint16(0);
    const mime = C.fromUtf8(p.subarray(2, 2 + n));
    const blob = new Blob([p.subarray(2 + n)], { type: mime });
    return { id, blob, mime, size: blob.size, at: r.at };
  } catch { console.warn('unreadable local blob', id); return undefined; }
}
export const hasBlob = async (id) => !!(await db.get('blobs', id));
export const allBlobIds = () => db.keys('blobs');

// ---------- chunks (file pieces still arriving) ----------
export async function putChunk({ k, f, d }) { await db.put('chunks', { k, f, x: await enc(C.utf8(d), chunkAad(k)) }); }
export async function getChunk(k) {
  const r = await db.get('chunks', k);
  if (!r) return undefined;
  if (typeof r.d === 'string') return r;
  if (!key) return undefined;
  try { return { k, f: r.f, d: C.fromUtf8(await dec(r.x, chunkAad(k))) }; } catch { return undefined; }
}

// ---------- migration ----------
/** Encrypt anything written before at-rest encryption existed. Runs once, on the first unlock/load. */
export async function migrate() {
  if ((await db.kvGet('atRest')) === 1) return;
  for (const r of await db.all('items')) if (!r.x) await db.put('items', await sealRec(r));
  for (const id of await allBlobIds()) { const b = await db.get('blobs', id); if (b?.blob) await putBlob(b); }
  for (const c of await db.all('chunks')) if (typeof c.d === 'string') await putChunk(c);
  await db.kvSet('atRest', 1);
}
