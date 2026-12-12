// Shared helpers for the Halfway relay. WebCrypto only, no dependencies.
const enc = new TextEncoder();
const dec = new TextDecoder();
export const utf8 = (s) => enc.encode(s);
export const fromUtf8 = (b) => dec.decode(b);

export function b64uEncode(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64uDecode(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str)) throw new Error('bad b64u');
  const s = str.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export function concatBytes(...arrs) {
  const out = new Uint8Array(arrs.reduce((n, a) => n + a.length, 0));
  let o = 0;
  for (const a of arrs) { out.set(a, o); o += a.length; }
  return out;
}
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n));
export const randomHex = (n) => [...randomBytes(n)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function hmacSha256(keyBytes, dataBytes) {
  const k = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, dataBytes));
}

// ---- identifiers & validation ----
export const isId = (s, min = 8, max = 64) => typeof s === 'string' && s.length >= min && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);
export const isHex = (s, len) => typeof s === 'string' && s.length === len && /^[0-9a-f]+$/.test(s);
export const isB64u = (s, max) => typeof s === 'string' && s.length > 0 && s.length <= max && /^[A-Za-z0-9_-]+$/.test(s);
// An uncompressed P-256 public key is 65 bytes -> 87 base64url chars.
export const isPub = (s) => typeof s === 'string' && s.length === 87 && /^[A-Za-z0-9_-]+$/.test(s);

const pubCache = new Map();
async function importSigPub(pub) {
  let k = pubCache.get(pub);
  if (!k) {
    k = await crypto.subtle.importKey('raw', b64uDecode(pub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    if (pubCache.size > 500) pubCache.clear();
    pubCache.set(pub, k);
  }
  return k;
}
/** Verify a raw r||s ECDSA P-256/SHA-256 signature (WebCrypto format) over a UTF-8 string. */
export async function verifySig(pub, sigB64u, message) {
  try {
    if (!isPub(pub) || !isB64u(sigB64u, 100)) return false;
    const sig = b64uDecode(sigB64u);
    if (sig.length !== 64) return false;
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, await importSigPub(pub), sig, typeof message === 'string' ? utf8(message) : message);
  } catch { return false; }
}

/** The exact bytes a device signs for a durable envelope. Clients use the identical function. */
export function envelopeSigInput(space, e) {
  return `hw1|env|${space}|${e.id}|${e.dev}|${e.kind}|${e.nonce}|${e.ct}|${e.nt || ''}|${(e.to || []).join(',')}${e.ep ? `|${e.ep}` : ''}`;
}
/** Key epoch tag on envelopes sent after a couple-key rotation ("<n>.<8 chars>"). Opaque to the relay. */
export const isEpochTag = (s) => typeof s === 'string' && /^[1-9][0-9]{0,8}\.[A-Za-z0-9_-]{8}$/.test(s);

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
export const err = (status, error) => json({ error }, status);

export async function readJson(request, maxBytes = 16384) {
  const len = Number(request.headers.get('content-length') || 0);
  if (len > maxBytes) throw new HttpError(413, 'too large');
  const buf = new Uint8Array(await request.arrayBuffer());
  if (buf.length > maxBytes) throw new HttpError(413, 'too large');
  try { return JSON.parse(fromUtf8(buf)); } catch { throw new HttpError(400, 'bad json'); }
}
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function fetchT(url, init = {}, ms = 10000) {
  return fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
}

// Signed requests must be fresh (±5 min). Replays inside the window are rejected per device by the Space.
export const FRESH_MS = 5 * 60 * 1000;
export const isFresh = (ts, now = Date.now()) => Number.isFinite(ts) && Math.abs(now - ts) <= FRESH_MS;

// Only real browser push services, so a stored subscription can't make the relay fetch arbitrary URLs.
const PUSH_HOSTS = [/^web\.push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /^[a-z0-9-]+\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
export function validPushSub(sub) {
  try {
    if (!sub || typeof sub.endpoint !== 'string' || sub.endpoint.length > 1000) return false;
    const u = new URL(sub.endpoint);
    if (u.protocol !== 'https:' || !PUSH_HOSTS.some((r) => r.test(u.hostname))) return false;
    if (!isB64u(sub.keys?.p256dh, 100) || !isB64u(sub.keys?.auth, 40)) return false;
    return true;
  } catch { return false; }
}
