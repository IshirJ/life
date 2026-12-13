// Face ID sign-in: deleting and re-adding the home-screen app wipes its storage. A passkey (synced by
// iCloud Keychain, so it survives the reinstall) unlocks an encrypted copy of this device's keys kept
// on the relay. The key that opens the copy comes from the passkey's PRF output and never leaves the
// phone; the relay holds only ciphertext under a random id. No code, no partner approval needed.
import * as db from './db.js';
import * as C from './crypto.js';
import * as sync from './sync.js';

const SALT = new TextEncoder().encode('halfway keep v1 :: prf salt 2026'); // 32 bytes
const AAD = (id) => `keep-v1|${id}`;
const post = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status }); return j; });
const sha = async (bytes) => C.b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));

export async function supported() {
  try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; }
}
export async function enabled() { return !!(await db.kvGet('keep')); }

async function keyFrom(prf) {
  const base = await crypto.subtle.importKey('raw', prf, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: SALT, info: new TextEncoder().encode('halfway keep key') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function assert(allow) {
  const cred = await navigator.credentials.get({ publicKey: {
    challenge: C.rand(32), userVerification: 'required', timeout: 120000,
    ...(allow ? { allowCredentials: [{ type: 'public-key', id: allow }] } : {}),
    extensions: { prf: { eval: { first: SALT } } },
  } });
  const prf = cred?.getClientExtensionResults?.().prf?.results?.first;
  if (!prf) throw Object.assign(new Error('This iPhone needs iOS 18 or newer for Face ID sign-in.'), { code: 'noprf' });
  return { rawId: new Uint8Array(cred.rawId), prf: new Uint8Array(prf) };
}

/** Turn on: make a passkey, read its PRF secret, upload the encrypted copy. Two Face ID prompts. */
export async function enable(label) {
  const cred = await navigator.credentials.create({ publicKey: {
    rp: { name: 'Halfway' },
    user: { id: C.rand(16), name: `${label} · Halfway`, displayName: `${label} · Halfway` },
    challenge: C.rand(32),
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
    authenticatorSelection: { residentKey: 'required', requireResidentKey: true, userVerification: 'required' },
    timeout: 120000,
    extensions: { prf: { eval: { first: SALT } } },
  } });
  const rawId = new Uint8Array(cred.rawId);
  let prf = cred.getClientExtensionResults?.().prf?.results?.first;
  prf = prf ? new Uint8Array(prf) : (await assert(rawId)).prf; // Safari gives the PRF only on sign-in
  const rec = { id: await sha(rawId), tok: C.b64u(C.rand(32)), key: await keyFrom(prf) };
  const old = await db.kvGet('keep');
  await upload(rec, true);            // only "on" once the copy is really on the relay
  await db.kvSet('keep', rec);
  if (old && old.id !== rec.id) post('/api/keep/del', { id: old.id, tok: old.tok }).catch(() => {});
}

let pending = null;
let dirty = false;
async function upload(rec, strict = false) {
  rec ||= await db.kvGet('keep');
  if (!rec) return;
  const p = await sync.keepPayload();
  if (!p) { if (strict) throw new Error('This phone was set up before Face ID sign-in existed. Ask me to re-add it once.'); return; }
  const w = await C.aesEncrypt(rec.key, C.utf8(JSON.stringify({ ...p, tok: rec.tok })), AAD(rec.id));
  await post('/api/keep/put', { id: rec.id, tok: rec.tok, blob: `${w.iv}.${w.ct}` });
}
/** Keep the copy current after key changes (new device, rotation). */
const later = () => { clearTimeout(pending); pending = setTimeout(() => upload().then(() => { dirty = false; }).catch((e) => { dirty = true; console.warn('keep', e); }), 1500); };
sync.on('secrets', later);
sync.on('status', (st) => { if (st === 'online' && dirty) later(); });

/** On a fresh install: Face ID, fetch, decrypt, become the saved device. */
export async function restore() {
  const { rawId, prf } = await assert(null);
  const id = await sha(rawId);
  let r;
  try { r = await post('/api/keep/get', { id }); } catch (e) { throw Object.assign(new Error(e.status === 404 ? 'No saved sign-in for this passkey yet.' : 'Could not reach Halfway. Try again.'), { code: 'fetch' }); }
  const key = await keyFrom(prf);
  const [iv, ct] = String(r.blob).split('.');
  let payload;
  try { payload = JSON.parse(C.fromUtf8(await C.aesDecrypt(key, iv, ct, AAD(id)))); } catch { throw new Error('That passkey could not open the saved sign-in.'); }
  await db.kvSet('keep', { id, tok: payload.tok, key });
  delete payload.tok;
  return sync.restoreFromKeep(payload);
}
