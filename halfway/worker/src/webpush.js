// Web Push: RFC 8291 (aes128gcm) + RFC 8292 (VAPID), WebCrypto only. Adapted from Life's tested module.
// The VAPID key lives in the Space Durable Object's storage, created on first use: no key to paste.
import { b64uEncode, b64uDecode, concatBytes, hmacSha256, randomBytes, utf8, fetchT } from './util.js';

const RS = 4096;

export async function makeVapid() {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return {
    privateJwk: await crypto.subtle.exportKey('jwk', kp.privateKey),
    publicKey: b64uEncode(await crypto.subtle.exportKey('raw', kp.publicKey)),
    created: Date.now(),
  };
}

export async function vapidJwt(privateJwk, aud, sub, nowSec = Math.floor(Date.now() / 1000)) {
  const header = b64uEncode(utf8(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const payload = b64uEncode(utf8(JSON.stringify({ aud, exp: nowSec + 12 * 3600, sub })));
  const key = await crypto.subtle.importKey('jwk', { ...privateJwk, key_ops: ['sign'] }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8(`${header}.${payload}`));
  return `${header}.${payload}.${b64uEncode(sig)}`;
}

async function hkdf(salt, ikm, info, len) {
  const prk = await hmacSha256(salt, ikm);
  const okm = await hmacSha256(prk, concatBytes(info, new Uint8Array([1])));
  return okm.slice(0, len);
}

export async function encryptPayload(plaintext, p256dh, auth, opts = {}) {
  const uaPublic = b64uDecode(p256dh);
  const authSecret = b64uDecode(auth);
  const salt = opts.salt || randomBytes(16);
  const local = opts.localKeyPair || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPublic = new Uint8Array(await crypto.subtle.exportKey('raw', local.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdhSecret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, local.privateKey, 256));
  const ikm = await hkdf(authSecret, ecdhSecret, concatBytes(utf8('WebPush: info\0'), uaPublic, asPublic), 32);
  const cek = await hkdf(salt, ikm, utf8('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, utf8('Content-Encoding: nonce\0'), 12);
  if (plaintext.length + 17 > RS) throw new Error('payload too large');
  const aesKey = await crypto.subtle.importKey('raw', cek, { name: 'AES-GCM' }, false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce, tagLength: 128 }, aesKey, concatBytes(plaintext, new Uint8Array([2]))));
  const header = new Uint8Array(21 + asPublic.length);
  header.set(salt, 0);
  new DataView(header.buffer).setUint32(16, RS);
  header[20] = asPublic.length;
  header.set(asPublic, 21);
  return concatBytes(header, ct);
}

/** Returns { ok, status, gone } — gone=true means the subscription is dead and should be deleted. */
export async function sendPush(vapid, subscription, payload, contact) {
  let jwt, body;
  try {
    jwt = await vapidJwt(vapid.privateJwk, new URL(subscription.endpoint).origin, contact);
    body = await encryptPayload(utf8(JSON.stringify(payload)), subscription.keys.p256dh, subscription.keys.auth);
  } catch { return { ok: false, status: 400, gone: true }; }
  try {
    const res = await fetchT(subscription.endpoint, {
      method: 'POST',
      headers: { Authorization: `vapid t=${jwt}, k=${vapid.publicKey}`, 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
      body,
    }, 15000);
    return { ok: res.ok, status: res.status, gone: res.status === 404 || res.status === 410 };
  } catch { return { ok: false, status: 0, gone: false }; }
}
