// Halfway client crypto. WebCrypto only. Private device keys are created non-extractable.
// Formats here must match halfway/worker/src/util.js and index.js exactly.
import { WORDS } from './words.js';
const te = new TextEncoder();
const td = new TextDecoder();
export const utf8 = (s) => te.encode(s);
export const fromUtf8 = (b) => td.decode(b);
const S = crypto.subtle;

export function b64u(bytes) {
  const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unb64u(str) {
  const s = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '==='.slice((s.length + 3) % 4));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
export const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
export const newId = () => b64u(rand(16)); // 22 chars, 128 bits
export const concat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
export async function sha256(bytes) { return new Uint8Array(await S.digest('SHA-256', bytes)); }

// ---------- device identity ----------
// Private keys are generated extractable only long enough to export a PKCS#8 copy, which is kept
// inside the local vault (PIN-wrapped when the app lock is on). The working copies are non-extractable.
export async function makeDevice() {
  const ecdh = await S.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const sig = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  const pk8 = { ecdh: b64u(await S.exportKey('pkcs8', ecdh.privateKey)), sig: b64u(await S.exportKey('pkcs8', sig.privateKey)) };
  const priv = await importDevicePriv(pk8);
  return {
    id: newId(),
    ecdhPriv: priv.ecdh,
    sigPriv: priv.sig,
    ecdhPub: b64u(await S.exportKey('raw', ecdh.publicKey)),
    sigPub: b64u(await S.exportKey('raw', sig.publicKey)),
    pk8,
  };
}
/** Non-extractable working keys from the vault's PKCS#8 copies. */
export async function importDevicePriv(pk8) {
  return {
    ecdh: await S.importKey('pkcs8', unb64u(pk8.ecdh), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']),
    sig: await S.importKey('pkcs8', unb64u(pk8.sig), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']),
  };
}
export async function sign(sigPriv, message) {
  return b64u(await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, sigPriv, typeof message === 'string' ? utf8(message) : message));
}
const verifyKeys = new Map();
export async function verify(sigPub, sigB64u, message) {
  try {
    let k = verifyKeys.get(sigPub);
    if (!k) { k = await S.importKey('raw', unb64u(sigPub), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); verifyKeys.set(sigPub, k); }
    const sig = unb64u(sigB64u);
    if (sig.length !== 64) return false;
    return await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, sig, typeof message === 'string' ? utf8(message) : message);
  } catch { return false; }
}

// ---------- couple key ----------
export const makeCoupleKey = () => rand(32);

/** Derive the purpose-specific, non-extractable subkeys from the 32-byte couple key. */
export async function deriveKeys(coupleKeyBytes, space) {
  const base = await S.importKey('raw', coupleKeyBytes, 'HKDF', false, ['deriveKey', 'deriveBits']);
  const sub = (info) => S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: utf8(`halfway:${space}`), info: utf8(info) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return {
    msg: await sub('msg-v1'),
    nt: await sub('notice-v1'),
    live: await sub('live-v1'),
    tlBase: base, // used only to derive time-locked letter keys together with the relay's share
  };
}

export async function aesEncrypt(key, plaintext, aad) {
  const iv = rand(12);
  const ct = new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(aad) }, key, plaintext));
  return { iv: b64u(iv), ct: b64u(ct) };
}
export async function aesDecrypt(key, ivB64, ctB64, aad) {
  return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: unb64u(ivB64), additionalData: utf8(aad) }, key, unb64u(ctB64)));
}

// Size buckets hide what kind of item a ciphertext is.
const BUCKETS = [1024, 16384, 131072, 196608 + 1024, 524288];
export function padJson(obj) {
  const body = utf8(JSON.stringify(obj));
  const need = body.length + 4;
  const size = BUCKETS.find((b) => b >= need) || Math.ceil(need / 65536) * 65536;
  const out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, body.length);
  out.set(body, 4);
  return out;
}
export function unpadJson(bytes) {
  const len = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0);
  if (len > bytes.length - 4) throw new Error('bad padding');
  return JSON.parse(fromUtf8(bytes.subarray(4, 4 + len)));
}

// `ep` (key epoch) is only present after a couple-key rotation; epoch '0' (the original key) keeps the
// original formats so older envelopes still verify and decrypt.
export const envelopeSigInput = (space, e) => `hw1|env|${space}|${e.id}|${e.dev}|${e.kind}|${e.nonce}|${e.ct}|${e.nt || ''}|${(e.to || []).join(',')}${e.ep ? `|${e.ep}` : ''}`;
export const msgAad = (space, id, dev, ep) => `hw1|msg|${space}|${id}|${dev}${ep && ep !== '0' ? `|${ep}` : ''}`;

// ---------- key epochs ----------
// An epoch id is "<n>.<8 random chars>": n orders rotations, the random part keeps two devices that
// rotate at the same moment from colliding. '0' is the couple key from pairing.
const EPOCH_RE = /^[1-9][0-9]{0,8}\.[A-Za-z0-9_-]{8}$/;
export const isEpoch = (ep) => ep === '0' || (typeof ep === 'string' && EPOCH_RE.test(ep));
export const epochNum = (ep) => (ep === '0' ? 0 : Number(ep.split('.')[0]));
export const newEpoch = (n) => `${n}.${b64u(rand(6))}`;
/** true if epoch a should replace epoch b as the current one (higher number; ties by id, so every device agrees). */
export const epochNewer = (a, b) => epochNum(a) > epochNum(b) || (epochNum(a) === epochNum(b) && a > b);
export const rekeyTarget = (ep, dev) => `rekey|${ep}|${dev}`;

// ---------- pairing ----------
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function makeInviteCode() {
  const r = rand(20);
  let s = '';
  for (const x of r) s += B32[x & 31];
  return { code: `HW-${s.slice(0, 6)}-${s.slice(6, 13)}-${s.slice(13)}`, lookup: s.slice(0, 6), secret: s.slice(6) };
}
export function parseInviteCode(input) {
  const s = String(input).toUpperCase().replace(/^HW/, '').replace(/[^A-Z2-7]/g, '');
  if (s.length !== 20) return null;
  return { lookup: s.slice(0, 6), secret: s.slice(6) };
}
async function secretKey(secret, lookup) {
  const base = await S.importKey('raw', utf8(secret), 'HKDF', false, ['deriveKey']);
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: utf8(`halfway-invite:${lookup}`), info: utf8('mac-v1') }, base, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']);
}
export async function inviteMac(secret, lookup, message) {
  return b64u(await S.sign('HMAC', await secretKey(secret, lookup), utf8(message)));
}
export async function inviteMacOk(secret, lookup, message, mac) {
  try { return await S.verify('HMAC', await secretKey(secret, lookup), unb64u(mac), utf8(message)); } catch { return false; }
}
export const joinMacInput = (lookup, id, ecdh, sig) => `hw1|joinmac|${lookup}|${id}|${ecdh}|${sig}`;
export const approveMacInput = (space, by, ecdh, sig, target) => `hw1|approvemac|${space}|${by}|${ecdh}|${sig}|${target}`;

/** AES key shared by two devices from their static ECDH keys. */
async function pairKey(myEcdhPriv, theirEcdhPub, space, target) {
  const pub = await S.importKey('raw', unb64u(theirEcdhPub), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const bits = await S.deriveBits({ name: 'ECDH', public: pub }, myEcdhPriv, 256);
  const base = await S.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: utf8(`halfway-wrap:${space}`), info: utf8(`wrap-v1|${target}`) }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function wrapFor(myEcdhPriv, theirEcdhPub, space, target, payloadObj) {
  const k = await pairKey(myEcdhPriv, theirEcdhPub, space, target);
  return aesEncrypt(k, utf8(JSON.stringify(payloadObj)), `wrap|${space}|${target}`);
}
export async function unwrapFrom(myEcdhPriv, theirEcdhPub, space, target, wrap) {
  const k = await pairKey(myEcdhPriv, theirEcdhPub, space, target);
  return JSON.parse(fromUtf8(await aesDecrypt(k, wrap.iv, wrap.ct, `wrap|${space}|${target}`)));
}

// ---------- safety words ----------
/** 8 words from SHA-256 of every member device's signing key, sorted. Same on every honest device. */
export async function safetyWords(members) {
  const keys = Object.entries(members).map(([id, d]) => `${id}:${d.person}:${d.sig}:${d.ecdh}`).sort().join('|');
  const h = await sha256(utf8(`halfway-safety-v1|${keys}`));
  return [...h.subarray(0, 8)].map((x) => WORDS[x]);
}

// ---------- files ----------
// Files travel as 96 KB plaintext chunks inside normal encrypted items, plus a manifest with a SHA-256.
export const CHUNK = 96 * 1024;

// ---------- PIN lock / backups ----------
export async function passKey(pass, saltBytes, usages = ['encrypt', 'decrypt']) {
  const base = await S.importKey('raw', utf8(pass), 'PBKDF2', false, ['deriveKey']);
  return S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, usages);
}

// ---------- time-locked letters ----------
/** Letter key = HKDF(couple key, salt = relay share): needs both the couple key and the share the relay releases on the date. */
export async function letterKey(tlBase, shareB64, letterId) {
  return S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: unb64u(shareB64), info: utf8(`letter-v1|${letterId}`) }, tlBase, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
