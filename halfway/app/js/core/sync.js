// Sync engine: pairing, the encrypted outbox, item merge rules, file transfer, live channel, presence.
import * as C from './crypto.js';
import * as db from './db.js';
import * as store from './store.js';

const listeners = new Map(); // event -> Set(cb)
export function on(ev, cb) { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(cb); return () => listeners.get(ev).delete(cb); }
function emit(ev, data) { for (const cb of listeners.get(ev) || []) { try { cb(data); } catch (e) { console.error(ev, e); } } }

export const S = {
  session: null,   // { space, dev, person, members, verified }
  keys: null,      // derived non-extractable keys of the current epoch (null while locked)
  coupleKey: null, // Uint8Array of the current epoch, memory only while unlocked
  ep: '0',         // current key epoch
  epKeys: new Map(), // epoch -> derived keys (old epochs kept to read items and letters sealed under them)
  vault: null,     // { v: 2, cur, keys: { ep: b64u }, sk: b64u, dev?: { ecdh, sig } } memory only while unlocked
  pinKey: null,    // { key, salt } PBKDF2 PIN key while unlocked with the app lock on
  dev: null,       // this device with its private keys, while unlocked
  ws: null,
  status: 'offline',
  online: new Set(),
  vapid: null,
  sentIds: new Set(),
};
const api = (path, body) => fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || `HTTP ${r.status}`), { status: r.status }); return j; });
const now = () => Date.now();
const partnerOf = (p) => (p === 'A' ? 'B' : 'A');

// ---------- session + local vault ----------
// The vault holds every secret this device keeps: couple keys by epoch, the local storage key that
// encrypts IndexedDB records and blobs, and (for devices made by this version) the device's private
// keys. With the app lock off it is encrypted under a non-extractable AES key stored in IndexedDB
// ('kek' + 'vault'); with the lock on, only the PIN-wrapped form exists ('lock', v2).
export async function load() {
  const s = await db.kvGet('session');
  if (!s) return null;
  S.session = s;
  const lock = await db.kvGet('lock');
  if (!lock) await openVault();
  return s;
}
export const isLocked = () => !!S.session && !S.keys;

async function openVault() {
  const kek = await db.kvGet('kek');
  const v = await db.kvGet('vault');
  if (kek && v) return unlockWith(JSON.parse(C.fromUtf8(await C.aesDecrypt(kek, v.iv, v.ct, 'vault-v2'))));
  const ck = await db.kvGet('ck'); // before the vault existed: the raw couple key
  if (!ck) return;
  await unlockWith(newVault('0', { 0: C.b64u(ck) }));
  await saveVault();
  await db.kvDel('ck');
}
function newVault(cur, keys, dev) { return { v: 2, cur, keys, sk: C.b64u(C.rand(32)), ...(dev ? { dev } : {}) }; }

async function saveVault() {
  const plain = C.utf8(JSON.stringify(S.vault));
  if (S.pinKey) {
    const w = await C.aesEncrypt(S.pinKey.key, plain, 'pin-v2');
    await db.kvSet('lock', { v: 2, salt: S.pinKey.salt, ...w });
    await db.kvDel('vault');
    await db.kvDel('kek');
  } else {
    let kek = await db.kvGet('kek');
    if (!kek) { kek = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); await db.kvSet('kek', kek); }
    await db.kvSet('vault', await C.aesEncrypt(kek, plain, 'vault-v2'));
  }
  emit('secrets');
}

// ---------- Face ID sign-in (see core/keep.js) ----------
/** What a reinstall needs to come back as this same device: session, public device record, vault. */
export async function keepPayload() {
  if (!S.session || !S.vault?.dev) return null;
  const d = await db.kvGet('device');
  if (!d) return null;
  return { v: 1, session: S.session, device: pubOnly(d), vault: S.vault };
}
/** Become the saved device again on a fresh install, then ask the partner to re-send our history. */
export async function restoreFromKeep(p) {
  if (!p || p.v !== 1 || !p.session?.space || !p.vault?.dev || !p.device?.id || p.device.id !== p.session.dev) throw new Error('bad payload');
  const m = p.session.members;
  if (!m || typeof m !== 'object' || !m[p.session.dev] || !['A', 'B'].includes(p.session.person) || !p.vault.keys?.[p.vault.cur]) throw new Error('bad payload');
  const before = { session: S.session, pinKey: S.pinKey };
  S.session = p.session;
  S.pinKey = null;
  await db.kvSet('device', p.device);
  try { await unlockWith(p.vault); } catch { S.keys = null; }
  if (!S.keys) { S.session = before.session; S.pinKey = before.pinKey; await db.kvDel('device'); throw new Error('bad payload'); }
  await saveVault();
  await saveSession();
  connect();
  const ask = () => putItem('ctl', { c: 'resync', to: S.session.dev }, { notice: null }).catch(() => {});
  if (S.status === 'online') ask(); else { const off = on('status', (st) => { if (st === 'online') { off(); ask(); } }); }
  return S.session;
}

async function unlockWith(vault) {
  if (!vault?.keys?.[vault.cur]) return;
  const epKeys = new Map();
  for (const [ep, k] of Object.entries(vault.keys)) epKeys.set(ep, await C.deriveKeys(C.unb64u(k), S.session.space));
  const sk = await crypto.subtle.importKey('raw', C.unb64u(vault.sk), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  const d = await db.kvGet('device');
  let dev = d;
  if (d && !d.sigPriv && vault.dev) { const p = await C.importDevicePriv(vault.dev); dev = { ...d, ecdhPriv: p.ecdh, sigPriv: p.sig }; }
  S.vault = vault;
  S.epKeys = epKeys;
  S.dev = dev;
  setEpoch(vault.cur);
  store.setKey(sk);
  await store.migrate();
  await writeNoticeKeys();
}
function setEpoch(ep) {
  S.ep = ep;
  S.coupleKey = C.unb64u(S.vault.keys[ep]);
  S.keys = S.epKeys.get(ep);
}
/** Lets the notification worker show "Ishir sent a photo" while unlocked. Removed on lock. */
async function writeNoticeKeys() {
  if (!S.keys) return;
  const all = {};
  for (const [ep, k] of S.epKeys) all[ep] = k.nt;
  await db.kvSet('ntKey', S.keys.nt);
  await db.kvSet('ntKeys', all);
  await writeNoticeNames();
}
async function writeNoticeNames() {
  if (!S.keys) return;
  // Fixed names, as in the app: A is Guppy, B is Muffy (each phone calls the other by these).
  const names = { A: 'Guppy', B: 'Muffy' };
  await db.kvSet('ntNames', await C.aesEncrypt(S.keys.nt, C.utf8(JSON.stringify(names)), 'nt-names'));
}
async function saveSession() { await db.kvSet('session', S.session); await db.kvSet('members', memberPersons()); emit('secrets'); }
function memberPersons() { const o = {}; for (const [id, d] of Object.entries(S.session?.members || {})) o[id] = d.person; return o; }
export const me = () => S.session?.person;
export const partner = () => partnerOf(S.session?.person);
export const personOfDev = (dev) => S.session?.members?.[dev]?.person;

// ---------- PIN lock ----------
const pubOnly = (d) => ({ id: d.id, ecdhPub: d.ecdhPub, sigPub: d.sigPub });
export async function setPin(pin) {
  if (!S.vault) throw new Error('locked');
  const salt = C.rand(16);
  S.pinKey = { key: await C.passKey(pin, salt), salt: C.b64u(salt) };
  await saveVault(); // writes the PIN-wrapped vault, then drops the unwrapped one
  await db.kvDel('ck');
  const d = await db.kvGet('device');
  if (S.vault.dev && d?.sigPriv) await db.kvSet('device', pubOnly(d)); // private keys now only inside the PIN vault
}
export async function unlock(pin) {
  const lock = await db.kvGet('lock');
  const fails = (await db.kvGet('pinFails')) || { n: 0, until: 0 };
  if (now() < fails.until) throw Object.assign(new Error('wait'), { wait: fails.until - now() });
  const k = await C.passKey(pin, C.unb64u(lock.salt));
  let plain;
  try { plain = await C.aesDecrypt(k, lock.iv, lock.ct, lock.v === 2 ? 'pin-v2' : 'pin-v1'); } catch (e) {
    fails.n++;
    if (fails.n >= 5) fails.until = now() + Math.min(3600_000, 30_000 * 2 ** (fails.n - 5));
    await db.kvSet('pinFails', fails);
    throw e;
  }
  await db.kvDel('pinFails');
  S.pinKey = { key: k, salt: lock.salt };
  if (lock.v === 2) await unlockWith(JSON.parse(C.fromUtf8(plain)));
  else { await unlockWith(newVault('0', { 0: C.b64u(plain) })); await saveVault(); } // v1 lock wrapped only the couple key
  connect();
}
export async function clearPin() {
  if (!S.vault) throw new Error('locked');
  S.pinKey = null;
  await saveVault(); // unwrapped vault first, then drop the PIN one
  await db.kvDel('lock');
  const d = await db.kvGet('device');
  if (d && !d.sigPriv && S.dev?.sigPriv) await db.kvSet('device', S.dev);
}
export async function lockNow() {
  if (!(await db.kvGet('lock'))) return;
  S.keys = null; S.coupleKey = null; S.vault = null; S.epKeys = new Map(); S.pinKey = null; S.dev = null; S.ep = '0';
  store.setKey(null);
  for (const u of urls.values()) URL.revokeObjectURL(u);
  urls.clear();
  held.clear();
  await db.kvDel('ntKey'); await db.kvDel('ntKeys'); await db.kvDel('ntNames');
  disconnect();
  emit('locked');
}

// ---------- pairing ----------
async function storeDevice(dev) { await db.kvSet('device', { id: dev.id, ecdhPriv: dev.ecdhPriv, sigPriv: dev.sigPriv, ecdhPub: dev.ecdhPub, sigPub: dev.sigPub }); }
const device = async () => S.dev || db.kvGet('device');

export async function createSpace() {
  const dev = await C.makeDevice();
  const ts = now();
  const s = await C.sign(dev.sigPriv, `hw1|create|${dev.id}|${dev.ecdhPub}|${dev.sigPub}|${ts}`);
  const r = await api('/api/create', { dev: { id: dev.id, ecdh: dev.ecdhPub, sig: dev.sigPub }, ts, s });
  await storeDevice(dev);
  const ck = C.makeCoupleKey();
  S.session = { space: r.space, dev: dev.id, person: 'A', members: { [dev.id]: { ecdh: dev.ecdhPub, sig: dev.sigPub, person: 'A', added: ts } }, verified: false, created: ts };
  await saveSession();
  await unlockWith(newVault('0', { 0: C.b64u(ck) }, dev.pk8));
  await saveVault();
  connect();
  return S.session;
}

async function signedMember(action, extra) {
  const d = await device();
  const ts = now();
  const s = await C.sign(d.sigPriv, `hw1|${action}|${S.session.space}|${d.id}|${extra}|${ts}`);
  return { space: S.session.space, dev: d.id, ts, s };
}

/** type: 'partner' (first pairing), 'device' (another device of mine), 'restore' (partner's replacement phone). */
export async function createInvite(type = 'partner') {
  const inv = C.makeInviteCode();
  await api('/api/invite', { ...(await signedMember('invite', `${inv.lookup}|${type}`)), lookup: inv.lookup, type });
  const list = ((await db.kvGet('invites')) || []).filter((x) => x.exp > now());
  list.push({ lookup: inv.lookup, secret: inv.secret, type, exp: now() + 24 * 3600_000 });
  await db.kvSet('invites', list);
  return inv.code;
}

export async function joinWithCode(code) {
  const p = C.parseInviteCode(code);
  if (!p) throw new Error('That code doesn\'t look right. It starts with HW- and has 20 letters and numbers.');
  const dev = await C.makeDevice();
  const mac = await C.inviteMac(p.secret, p.lookup, C.joinMacInput(p.lookup, dev.id, dev.ecdhPub, dev.sigPub));
  const ts = now();
  const s = await C.sign(dev.sigPriv, `hw1|join|${p.lookup}|${dev.id}|${dev.ecdhPub}|${dev.sigPub}|${mac}|${ts}`);
  const r = await api('/api/join', { lookup: p.lookup, dev: { id: dev.id, ecdh: dev.ecdhPub, sig: dev.sigPub }, mac, ts, s });
  await storeDevice(dev);
  await db.kvSet('devx', dev.pk8); // moves into the vault once approved
  await db.kvSet('joining', { space: r.space, person: r.person, type: r.type, lookup: p.lookup, secret: p.secret, dev: dev.id, at: now() });
  return r;
}

/** Joining device: poll until a member approves, then verify and unwrap the couple key. */
export async function pollJoin() {
  const j = await db.kvGet('joining');
  if (!j) return { state: 'none' };
  const d = await device();
  const ts = now();
  const s = await C.sign(d.sigPriv, `hw1|status|${j.space}|${d.id}||${ts}`);
  let r;
  try { r = await api('/api/status', { space: j.space, dev: d.id, ts, s }); } catch (e) { if (e.status === 404) { await db.kvDel('joining'); return { state: 'denied' }; } throw e; }
  if (r.state !== 'approved') return r;
  const w = r.wrap;
  const by = r.members[w.by];
  if (!by) throw new Error('approver missing');
  const ok = await C.inviteMacOk(j.secret, j.lookup, C.approveMacInput(j.space, w.by, by.ecdh, by.sig, d.id), w.mac);
  if (!ok) throw new Error('The approval could not be verified. Ask for a new code.');
  const payload = await C.unwrapFrom(d.ecdhPriv, by.ecdh, j.space, d.id, w);
  if (payload.space !== j.space || !['A', 'B'].includes(payload.person)) throw new Error('space mismatch');
  const mine = payload.members?.[d.id];
  if (!mine || mine.sig !== d.sigPub || mine.ecdh !== d.ecdhPub || mine.person !== payload.person) throw new Error('The approval could not be verified. Ask for a new code.');
  if (C.unb64u(payload.k).length !== 32) throw new Error('bad key');
  // Older epochs come along so letters sealed before a key rotation still open on this device.
  const cur = payload.ep && C.isEpoch(payload.ep) ? payload.ep : '0';
  const keys = cleanKeys(payload.keys);
  keys[cur] = payload.k;
  S.session = { space: j.space, dev: d.id, person: payload.person, members: payload.members, verified: false, created: now() };
  await saveSession();
  await unlockWith(newVault(cur, keys, (await db.kvGet('devx')) || undefined));
  await saveVault();
  await db.kvDel('devx');
  await db.kvDel('joining');
  connect();
  return { state: 'approved' };
}

async function handleJoinRequest(jr) {
  const invites = ((await db.kvGet('invites')) || []).filter((x) => x.exp > now());
  const inv = invites.find((x) => x.lookup === jr.lookup);
  if (!inv || !S.coupleKey) return; // not my invite: another of our devices will handle it
  const good = await C.inviteMacOk(inv.secret, inv.lookup, C.joinMacInput(inv.lookup, jr.dev, jr.ecdh, jr.sig), jr.mac);
  if (!good) { await api('/api/deny', { ...(await signedMember('deny', jr.dev)), target: jr.dev }).catch(() => {}); return; }
  const d = await device();
  const person = inv.type === 'device' ? me() : partner(); // never the relay's claim
  if (person !== jr.person) { await api('/api/deny', { ...(await signedMember('deny', jr.dev)), target: jr.dev }).catch(() => {}); return; }
  const members = { ...S.session.members, [jr.dev]: { ecdh: jr.ecdh, sig: jr.sig, person, added: now() } };
  const wrap = await C.wrapFor(d.ecdhPriv, jr.ecdh, S.session.space, jr.dev, { k: C.b64u(S.coupleKey), space: S.session.space, members, person, type: inv.type, ep: S.ep, keys: S.vault.keys });
  wrap.mac = await C.inviteMac(inv.secret, inv.lookup, C.approveMacInput(S.session.space, d.id, d.ecdhPub, d.sigPub, jr.dev));
  await api('/api/approve', { ...(await signedMember('approve', jr.dev)), target: jr.dev, wrap });
  await db.kvSet('invites', invites.filter((x) => x.lookup !== jr.lookup));
  S.session.members = members;
  await saveSession();
  emit('members', members);
  await putItem('member', { id: jr.dev, ecdh: jr.ecdh, sig: jr.sig, person }, { notice: null }); // tell our other devices
  await resyncTo(jr.dev); // anything sent before they joined (profiles, history) reaches them now
  emit('paired', { dev: jr.dev, person: jr.person, type: jr.type });
}

/** Keep only well-formed { epoch: 32-byte key } entries from a peer. */
function cleanKeys(keys) {
  const out = {};
  if (!keys || typeof keys !== 'object') return out;
  for (const [ep, k] of Object.entries(keys).slice(0, 64)) {
    try { if (C.isEpoch(ep) && typeof k === 'string' && C.unb64u(k).length === 32) out[ep] = k; } catch {}
  }
  return out;
}

export const isPaired = () => !!S.session && Object.values(S.session.members).some((m) => m.person !== S.session.person);
/** The live partner invite code, if one hasn't expired yet. */
export async function currentInvite(type = 'partner') {
  const inv = ((await db.kvGet('invites')) || []).filter((x) => x.exp > now() + 60_000 && x.type === type).at(-1);
  return inv ? `HW-${inv.lookup}-${inv.secret.slice(0, 7)}-${inv.secret.slice(7)}` : null;
}
export async function safetyWords() { return C.safetyWords(S.session.members); }
const memberPrint = () => Object.entries(S.session.members).map(([id, d]) => `${id}:${d.person}:${d.sig}:${d.ecdh}`).sort().join('|');
export async function markVerified() { S.session.verified = true; S.session.verifiedSet = memberPrint(); await saveSession(); emit('members', S.session.members); }
export const needsVerify = () => !!S.session && Object.values(S.session.members).some((m) => m.person !== S.session.person) && (!S.session.verified || S.session.verifiedSet !== memberPrint());

// ---------- connection ----------
let retry = 0;
let retryTimer = null;
let pingTimer = null;
function setStatus(s) { if (S.status !== s) { S.status = s; emit('status', s); } }

export function connect() {
  if (!S.session || !S.keys || S.ws || S.removed) return;
  setStatus('connecting');
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  const ws = new WebSocket(`${proto}://${location.host}/api/ws?space=${S.session.space}&dev=${encodeURIComponent(S.session.dev)}`);
  S.ws = ws;
  ws.onmessage = (ev) => onMessage(ws, ev.data).catch((e) => console.error('msg', e));
  ws.onclose = (ev) => {
    if (S.ws === ws) S.ws = null;
    clearInterval(pingTimer);
    S.online.clear();
    emit('presence', S.online);
    setStatus('offline');
    if (ev.code === 4003) { S.removed = true; emit('removed'); return; } // the relay refuses this device from now on
    if (!S.keys) return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++));
  };
}
export function disconnect() { clearTimeout(retryTimer); const ws = S.ws; S.ws = null; if (ws) ws.close(); }
document.addEventListener?.('visibilitychange', () => { if (document.visibilityState === 'visible' && !S.ws) { retry = 0; connect(); } });
// With app lock on, notifications stop showing what was written once the app has been out of view for 5 minutes (see sw.js).
document.addEventListener?.('visibilitychange', () => { (document.visibilityState === 'hidden' ? db.kvSet('hiddenAt', Date.now()) : db.kvDel('hiddenAt')).catch(() => {}); });
window.addEventListener?.('online', () => { retry = 0; connect(); });

const wsSend = (o) => { if (S.ws && S.ws.readyState === 1 && S.status === 'online') { S.ws.send(JSON.stringify(o)); return true; } return false; };

async function onMessage(ws, raw) {
  const m = JSON.parse(raw);
  switch (m.t) {
    case 'challenge': {
      const d = await device();
      ws.send(JSON.stringify({ t: 'auth', s: await C.sign(d.sigPriv, `hw1|ws|${S.session.space}|${d.id}|${m.n}`) }));
      return;
    }
    case 'ready': {
      retry = 0;
      setStatus('online');
      S.vapid = m.vapid;
      await mergeMembers(m.members);
      S.online = new Set(m.online.filter((x) => x !== S.session.dev));
      emit('presence', S.online);
      clearInterval(pingTimer);
      pingTimer = setInterval(() => { try { ws.send('{"t":"ping"}'); } catch {} }, 25000);
      for (const jr of m.pending || []) handleJoinRequest(jr).catch(console.error);
      flushOutbox();
      refreshPushSub().catch(() => {});
      return;
    }
    case 'presence':
      if (m.on) S.online.add(m.dev); else S.online.delete(m.dev);
      emit('presence', S.online);
      return;
    case 'members': await mergeMembers(m.members); return;
    case 'join-request': handleJoinRequest(m).catch(console.error); return;
    case 'stored': await db.del('outbox', m.id); S.sentIds.delete(m.id); emit('outbox'); return;
    case 'msg': await receive(m.e); return;
    case 'synced': emit('synced'); return;
    case 'live': await receiveLive(m.e); return;
    case 'tl': emit('tl', m); return;
    case 'tl-ok': emit('tl-ok', m); return;
    case 'error':
      console.warn('relay error', m.error);
      if (m.id && /^bad /.test(m.error)) { await db.del('outbox', m.id); S.sentIds.delete(m.id); } // can never succeed
      else { S.sentIds.clear(); clearTimeout(flushTimer); flushTimer = setTimeout(flushOutbox, 15_000); } // slow down / full: retry later
      return;
    default: return;
  }
}

/** Server member lists are untrusted for keys we already know; new devices change the safety code. */
async function mergeMembers(serverMembers) {
  // The relay can only take devices away from our list, never add or re-key one. New devices
  // arrive only through our own approval or a signed, encrypted 'member' item from a known device.
  const mine = S.session.members;
  const revoked = new Set(S.session.revoked || []);
  let changed = false;
  for (const id of Object.keys(mine)) {
    if (id !== S.session.dev && !serverMembers[id]) { delete mine[id]; revoked.add(id); changed = true; }
  }
  S.session.revoked = [...revoked];
  if (changed) { await saveSession(); emit('members', mine); }
}
async function addMember(id, d, { announce }) {
  if (!isId(id) || (S.session.revoked || []).includes(id) || S.session.members[id]) return false;
  if (typeof d.ecdh !== 'string' || typeof d.sig !== 'string' || !['A', 'B'].includes(d.person)) return false;
  S.session.members[id] = { ecdh: d.ecdh, sig: d.sig, person: d.person, added: now() };
  await saveSession();
  emit('members', S.session.members);
  if (announce) await putItem('member', { id, ecdh: d.ecdh, sig: d.sig, person: d.person }, { notice: null });
  return true;
}

// ---------- outbox / sending ----------
async function sealItem(item, { to, notice } = {}) {
  const id = C.newId();
  const dev = S.session.dev;
  const ep = S.ep, keys = S.keys; // read together: a rotation mid-seal must not mix epochs
  const { iv, ct } = await C.aesEncrypt(keys.msg, C.padJson(item), C.msgAad(S.session.space, id, dev, ep));
  const e = { v: 1, id, dev, kind: 'durable', nonce: iv, ct };
  if (notice) { const n = await C.aesEncrypt(keys.nt, C.utf8(JSON.stringify(notice)), `nt|${id}`); e.nt = n.iv + n.ct; } // iv is always 16 b64u chars
  if (to) e.to = to;
  if (ep !== '0') e.ep = ep;
  const d = await device();
  e.s = await C.sign(d.sigPriv, C.envelopeSigInput(S.session.space, e));
  return e;
}
async function enqueue(e) { await db.put('outbox', { id: e.id, e, at: now() }); flushOutbox(); }
let flushing = false;
let flushTimer = null;
export async function flushOutbox() {
  if (flushing || S.status !== 'online') return;
  flushing = true;
  try {
    const box = (await db.all('outbox')).sort((a, b) => a.at - b.at);
    let sent = 0;
    for (const o of box) {
      if (S.sentIds.has(o.id)) continue;
      if (sent >= 50) { clearTimeout(flushTimer); flushTimer = setTimeout(flushOutbox, 10_000); break; } // stay under the relay's rate budget
      if (!wsSend({ t: 'put', e: o.e })) break;
      S.sentIds.add(o.id); sent++;
    }
  } finally { flushing = false; }
  emit('outbox');
}
export const pendingCount = () => db.count('outbox');

// Where tapping the notification opens (a #route inside the app).
const NOTICE_ROUTE = { tap: 'us', photo: 'photos', drawing: 'photos', note: 'us', mood: 'us', letter: 'letters', lreply: 'letters', voice: 'letters', hold: 'draw/touch', plan: 'plans', reason: 'us', quiz: 'quiz', tot: 'together/tot', ttt: 'together/ttt', tttnew: 'together/ttt', answer: 'together/daily', bucket: 'together/bucket' };
const DEFAULT_NOTICE = { tap: 'is thinking of you', photo: 'sent a photo', stroke: null, drawing: 'saved a drawing', mood: 'updated their mood', note: 'left you a note', letter: 'wrote you a letter', voice: 'sent a voice note', answer: 'answered today\'s question', goodnight: 'said goodnight', goodmorning: 'said good morning', move: 'made a move', bucket: 'added to the bucket list', reaction: null, field: null };

/** Create, store and send a durable item. Returns the stored item. */
export async function putItem(type, body, opts = {}) {
  if (!S.keys) throw new Error('locked');
  const item = { id: opts.id || C.newId(), type, ts: opts.ts || now(), person: me(), dev: S.session.dev, body, ...(opts.ref ? { ref: opts.ref } : {}) };
  await applyItem(item, true);
  const noticeText = opts.notice !== undefined ? opts.notice : DEFAULT_NOTICE[type];
  const url = typeof opts.url === 'string' ? opts.url.slice(0, 80) : (NOTICE_ROUTE[type] || 'us');
  const e = await sealItem(item, { to: opts.to, notice: noticeText ? { type, text: String(noticeText).slice(0, 160), url } : null });
  await enqueue(e);
  return item;
}
export function setField(k, v) { return putItem('field', { k, v }, { id: `f:${k}`, notice: null }); }
export function removeItem(targetId) { return putItem('del', { target: targetId }, { notice: null }); }
export function sendCtl(body) { return putItem('ctl', body, { notice: null, to: body.to ? [body.to] : undefined }); }

// ---------- receiving ----------
// Items sealed under an epoch we don't know yet (the rekey item is still on its way) wait here,
// unacknowledged, so the relay keeps them; they are retried once the new key arrives.
const held = new Map();
function replayHeld() { const list = [...held.values()]; held.clear(); for (const e of list) receive(e).catch((err) => console.warn('held', err)); }

async function receive(e) {
  const ack = () => wsSend({ t: 'ack', ids: [e.id] });
  const sender = S.session.members[e.dev];
  if (!S.keys || !sender || !(await C.verify(sender.sig, e.s, C.envelopeSigInput(S.session.space, e)))) { ack(); return; }
  const ep = e.ep == null ? '0' : e.ep;
  if (!C.isEpoch(ep) || (e.ep != null && ep === '0')) { ack(); return; }
  const keys = S.epKeys.get(ep);
  if (!keys) { if (held.size < 2000) held.set(e.id, e); return; }
  let item;
  try { item = C.unpadJson(await C.aesDecrypt(keys.msg, e.nonce, e.ct, C.msgAad(S.session.space, e.id, e.dev, ep))); } catch { ack(); return; }
  if (!item || !isId(item.id, 1, 60) || typeof item.type !== 'string' || item.type.length > 24 || !item.body || typeof item.body !== 'object' || !Number.isFinite(item.ts)) { ack(); return; }
  // History re-sent by a member device keeps its original author (see resyncTo). Only this wrapper may
  // carry a claimed author, and only for stored item types, never control items.
  if (item.type === 'hist') {
    const h = item.body.item;
    const okShape = h && isId(h.id, 1, 60) && typeof h.type === 'string' && h.type.length <= 24 && !['ctl', 'member', 'rekey', 'hist', 'chunk'].includes(h.type)
      && h.body && typeof h.body === 'object' && Number.isFinite(h.ts) && (h.person === 'A' || h.person === 'B') && typeof h.dev === 'string' && h.dev.length <= 60;
    if (okShape) {
      const inner = { id: h.id, type: h.type, ts: Math.min(h.ts, now() + 86400_000), person: h.person, dev: h.dev, body: h.body };
      try { await applyItem(inner, false); } catch (err) { console.warn('hist skipped', err); }
    }
    ack(); return;
  }
  item.dev = e.dev;
  item.person = sender.person; // never trust the claimed author: it is the signing device's owner
  item.ts = Math.min(item.ts, now() + 86400_000); // a skewed or hostile clock can't freeze a value forever
  try { await applyItem(item, false); } catch (err) { console.warn('item skipped', err); }
  ack();
}

/** Merge rules: immutable items dedupe by id; fields are last-writer-wins; deletes are tombstones. */
async function applyItem(item, local) {
  if (item.type === 'ctl') { if (!local) await handleCtl(item); return; }
  if (item.type === 'member') { if (!local) await addMember(item.body.id, item.body, { announce: false }); return; }
  if (item.type === 'rekey') { if (!local) await handleRekey(item); return; }
  if (item.type === 'chunk') {
    const b = item.body || {};
    if (!isId(b.f) || !Number.isInteger(b.i) || b.i < 0 || b.i >= MAX_CHUNKS || typeof b.d !== 'string' || b.d.length > C.CHUNK * 1.4) return;
    await store.putChunk({ k: `${item.body.f}:${item.body.i}`, f: item.body.f, d: item.body.d }); await tryAssemble(item.body.f); return; }
  const prev = await store.getItem(item.id);
  if (item.type === 'field') {
    const k = item.body?.k;
    if (typeof k !== 'string' || !k || k.length > 120 || item.id !== `f:${k}`) return;
    // Per-person values can only be written by that person's devices.
    const own = /^(profile|mood|note|geo)\.([AB])$/.exec(k);
    if (own && own[2] !== item.person) return;
    if (prev && (prev.ts > item.ts || (prev.ts === item.ts && prev.dev >= item.dev))) return;
    await store.putItem(item);
    if (own && own[1] === 'profile') writeNoticeNames().catch(() => {});
    emit('field', { k: item.body.k, v: item.body.v, item, local });
    return;
  }
  if (prev) return;
  if (item.type === 'del') {
    if (!isId(item.body.target, 1, 60)) return;
    const t = await store.getItem(item.body.target);
    await store.putItem({ ...item, ts: item.ts });
    if (t && !t.deleted && (t.person === item.person || t.type === 'bucket')) { t.deleted = true; await store.putItem(t); emit('item', { item: t, local, deleted: true }); }
    return;
  }
  if (await store.hasTomb(item.id)) item.deleted = true;
  await store.putItem(item);
  if (item.type === 'file') await tryAssemble(item.body.f);
  emit('item', { item, local });
}

// A device may only ask for its own history, at most once every 10 minutes, and never while one is running.
const resyncing = new Set();
async function handleCtl(item) {
  if (item.body.c !== 'resync' || !isId(item.body.to) || item.body.to !== item.dev || !S.session.members[item.body.to]) return;
  const dev = item.body.to;
  const last = (await db.kvGet('resyncAt')) || {};
  if (resyncing.has(dev) || now() - (last[dev] || 0) < 600_000) return;
  resyncing.add(dev);
  last[dev] = now();
  await db.kvSet('resyncAt', last);
  // Not awaited: the request is acknowledged first, so a dropped socket can't make the relay replay it.
  resyncTo(dev).catch((e) => console.warn('resync', e)).finally(() => resyncing.delete(dev));
}
const MAX_CHUNKS = 160; // ~15 MB per file
const isId = (x, min = 16, max = 40) => typeof x === 'string' && x.length >= min && x.length <= max && /^[A-Za-z0-9_:.-]+$/.test(x);

/** Re-send everything this device holds to a newly approved device, oldest first. */
async function resyncTo(dev) {
  const items = (await store.allItems()).sort((a, b) => a.ts - b.ts);
  for (const it of items) {
    if (it.type === 'file') {
      const blob = await store.getBlob(it.body.f);
      if (blob) await sendChunks(it.body.f, blob.blob, [dev]);
    }
    const { deleted, ...clean } = it;
    await enqueue(await sealItem({ id: C.newId(), type: 'hist', ts: now(), person: me(), body: { item: clean } }, { to: [dev] }));
  }
}

// ---------- files ----------
async function sendChunks(fileId, blob, to) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const n = Math.ceil(bytes.length / C.CHUNK) || 1;
  for (let i = 0; i < n; i++) {
    const item = { id: C.newId(), type: 'chunk', ts: now(), person: me(), body: { f: fileId, i, d: C.b64u(bytes.subarray(i * C.CHUNK, (i + 1) * C.CHUNK)) } };
    await enqueue(await sealItem(item, { to }));
  }
  return n;
}
/** Send a Blob (already resized by the caller). Returns the file id; refer to it from your item body. */
export async function putFile(blob, meta = {}) {
  const f = C.newId();
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const hash = C.b64u(await C.sha256(bytes));
  await store.putBlob({ id: f, blob, at: now() });
  const n = await sendChunks(f, blob);
  await putItem('file', { f, n, hash, mime: blob.type, size: blob.size, ...meta }, { notice: null });
  emit('blob', { f });
  return f;
}
async function tryAssemble(f) {
  if (await store.hasBlob(f)) return;
  const man = await store.fileManifest(f);
  if (!man || !Number.isInteger(man.body.n) || man.body.n < 1 || man.body.n > MAX_CHUNKS) return;
  const parts = [];
  for (let i = 0; i < man.body.n; i++) { const c = await store.getChunk(`${f}:${i}`); if (!c) return; parts.push(C.unb64u(c.d)); }
  const bytes = C.concat(...parts);
  if (C.b64u(await C.sha256(bytes)) !== man.body.hash) { console.warn('file hash mismatch', f); return; }
  const blob = new Blob([bytes], { type: man.body.mime || 'application/octet-stream' });
  await store.putBlob({ id: f, blob, at: now() });
  await db.delChunks(f, man.body.n);
  emit('blob', { f });
}
const urls = new Map();
export async function fileUrl(f) {
  if (urls.has(f)) return urls.get(f);
  const b = await store.getBlob(f);
  if (!b) return null;
  const u = URL.createObjectURL(b.blob);
  urls.set(f, u);
  return u;
}
export async function fileBlob(f) { return (await store.getBlob(f))?.blob || null; }

// ---------- live channel ----------
export async function sendLive(channel, data) {
  if (!S.keys || S.status !== 'online' || !S.online.size) return false;
  const { iv, ct } = await C.aesEncrypt(S.keys.live, C.utf8(JSON.stringify({ c: channel, d: data, t: now() })), `hw1|live|${S.session.space}|${S.session.dev}`);
  return wsSend({ t: 'live', e: { nonce: iv, ct } });
}
/** Current epoch first, then older ones newest first. */
const keysByAge = () => [S.keys, ...[...S.epKeys.entries()].filter(([ep]) => ep !== S.ep).sort((a, b) => (C.epochNewer(a[0], b[0]) ? -1 : 1)).map(([, k]) => k)];
async function receiveLive(e) {
  if (!S.keys || !S.session.members[e.dev]) return;
  for (const k of keysByAge()) { // live has no epoch tag: a partner mid-rotation may still use the previous key
    let m;
    try { m = JSON.parse(C.fromUtf8(await C.aesDecrypt(k.live, e.nonce, e.ct, `hw1|live|${S.session.space}|${e.dev}`))); } catch { continue; }
    if (!Number.isFinite(m.t) || Math.abs(now() - m.t) > 60_000 || typeof m.c !== 'string') return; // stale replay
    emit(`live:${m.c}`, { data: m.d, dev: e.dev, person: personOfDev(e.dev), t: m.t });
    return;
  }
}
export const partnerOnline = () => [...S.online].some((d) => personOfDev(d) === partner());

// ---------- time locks ----------
/** Resolves true only once the relay confirms it stored the share. */
export function tlPut(id, share, at) {
  return new Promise((resolve) => {
    const off = on('tl-ok', (m) => { if (m.id === id) { off(); clearTimeout(t); resolve(true); } });
    const t = setTimeout(() => { off(); resolve(false); }, 8000);
    if (!wsSend({ t: 'tl-put', id, share, at })) { off(); clearTimeout(t); resolve(false); }
  });
}
export function tlGet(id) {
  return new Promise((resolve) => {
    const off = on('tl', (m) => { if (m.id === id) { off(); resolve(m); } });
    if (!wsSend({ t: 'tl-get', id })) { off(); resolve({ id, offline: true }); }
    setTimeout(() => { off(); resolve({ id, timeout: true }); }, 8000);
  });
}
export const tlBase = () => null; // kept for compatibility; features use tlSeal/tlOpen
/** Seal obj so it opens only after `at`. Returns { iv, ct } or null if the relay didn't confirm. */
export async function tlSeal(lid, obj, at) {
  if (!S.keys) return null;
  const share = C.b64u(C.rand(32));
  if (!(await tlPut(lid, share, at))) return null;
  const key = await C.letterKey(S.keys.tlBase, share, lid);
  return C.aesEncrypt(key, C.utf8(JSON.stringify(obj)), `letter|${lid}`);
}
/** Returns { obj } | { locked, at } | { offline } | { timeout } | { error }. */
export async function tlOpen(lid, iv, ct) {
  if (!S.keys) return { error: 'locked' };
  let share = await db.kvGet(`tl:${lid}`);
  if (!share) {
    const r = await tlGet(lid);
    if (typeof r.share !== 'string') return r;
    share = r.share;
  }
  for (const k of keysByAge()) { // a letter sealed before a key rotation opens with that epoch's key
    try {
      const key = await C.letterKey(k.tlBase, share, lid);
      const obj = JSON.parse(C.fromUtf8(await C.aesDecrypt(key, iv, ct, `letter|${lid}`)));
      await db.kvSet(`tl:${lid}`, share); // the relay deletes it later; keep it so the letter stays readable
      return { obj };
    } catch { /* try the next epoch */ }
  }
  return { error: 'bad' };
}

// ---------- push ----------
export async function refreshPushSub() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || Notification.permission !== 'granted' || !S.vapid) return;
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: C.unb64u(S.vapid) });
  wsSend({ t: 'push-sub', sub: sub.toJSON() });
}
export async function enablePush() {
  if (!('Notification' in window)) throw new Error('Notifications need the app opened from your home screen (iOS 16.4+).');
  const p = await Notification.requestPermission();
  if (p !== 'granted') throw new Error('Notifications were not allowed. You can turn them on in iPhone Settings → Notifications → Halfway.');
  await refreshPushSub();
}

// ---------- device removal + couple-key rotation ----------
/**
 * Remove a device and rotate the couple key so it can't read anything sent afterwards. The new key
 * is wrapped (ECDH) to each remaining member device and travels in a signed 'rekey' item sealed under
 * the old key and addressed only to those devices. Older keys are kept, by epoch, to read items and
 * letters sealed before. Resolves true once the relay was told.
 */
export async function removeDevice(target) {
  if (!S.keys || !isId(target) || target === S.session.dev) return false;
  if (!wsSend({ t: 'remove-dev', target })) return false;
  dropMember(target);
  await saveSession();
  emit('members', S.session.members);
  await rotateKey(target);
  return true;
}
function dropMember(id) {
  delete S.session.members[id];
  S.session.revoked = [...new Set([...(S.session.revoked || []), id])];
}
async function rotateKey(removed) {
  const old = S.ep;
  const ep = C.newEpoch(Math.max(...[...S.epKeys.keys()].map(C.epochNum)) + 1);
  const ck = C.makeCoupleKey();
  const keys = { ...S.vault.keys, [ep]: C.b64u(ck) };
  const d = await device();
  const wraps = {};
  for (const [id, m] of Object.entries(S.session.members)) {
    if (id === S.session.dev || id === removed) continue;
    wraps[id] = await C.wrapFor(d.ecdhPriv, m.ecdh, S.session.space, C.rekeyTarget(ep, id), { space: S.session.space, ep, keys });
  }
  const to = Object.keys(wraps);
  if (to.length) await putItem('rekey', { ep, prev: old, wraps, removed }, { notice: null, to }); // sealed under the old epoch
  await adoptKeys(keys, ep);
}
async function adoptKeys(keys, ep) {
  for (const [e, k] of Object.entries(keys)) {
    if (S.vault.keys[e]) continue;
    S.vault.keys[e] = k;
    S.epKeys.set(e, await C.deriveKeys(C.unb64u(k), S.session.space));
  }
  if (C.epochNewer(ep, S.vault.cur)) { S.vault.cur = ep; setEpoch(ep); }
  await saveVault();
  await writeNoticeKeys();
  replayHeld();
  emit('rekey', { ep: S.ep });
}
async function handleRekey(item) {
  const b = item.body || {};
  if (!C.isEpoch(b.ep) || b.ep === '0' || S.vault.keys[b.ep]) return;
  const sender = S.session.members[item.dev]; // receive() already checked the signature of a known member
  const w = b.wraps?.[S.session.dev];
  if (!sender || !w || typeof w.iv !== 'string' || typeof w.ct !== 'string') return; // not addressed to this device
  const d = await device();
  let p;
  try { p = await C.unwrapFrom(d.ecdhPriv, sender.ecdh, S.session.space, C.rekeyTarget(b.ep, S.session.dev), w); } catch { return; }
  if (!p || p.space !== S.session.space || p.ep !== b.ep) return;
  const keys = cleanKeys(p.keys);
  if (!keys[b.ep]) return;
  if (isId(b.removed) && b.removed !== S.session.dev && S.session.members[b.removed]) { dropMember(b.removed); await saveSession(); emit('members', S.session.members); }
  await adoptKeys(keys, b.ep);
}

// ---------- local reads ----------
export async function list(type) { return (await store.byType(type)).filter((x) => !x.deleted).sort((a, b) => a.ts - b.ts); }
export async function field(k) { return (await store.getItem(`f:${k}`))?.body?.v; }
export async function fieldsWithPrefix(prefix) {
  const out = {};
  for (const it of await store.byType('field')) if (typeof it.body?.k === 'string' && it.body.k.startsWith(prefix)) out[it.body.k] = it.body.v;
  return out;
}

// ---------- backup ----------
export async function exportBackup(pass) {
  const items = await store.allItems();
  const blobs = [];
  for (const id of await store.allBlobIds()) { const b = await store.getBlob(id); if (b) blobs.push({ id: b.id, mime: b.mime, d: C.b64u(new Uint8Array(await b.blob.arrayBuffer())) }); }
  const salt = C.rand(16);
  const k = await C.passKey(pass, salt);
  const plain = C.utf8(JSON.stringify({ v: 1, space: S.session.space, items, blobs, at: now() }));
  const { iv, ct } = await C.aesEncrypt(k, plain, 'halfway-backup-v1');
  return new Blob([JSON.stringify({ halfway: 1, salt: C.b64u(salt), iv, ct })], { type: 'application/octet-stream' });
}
export async function importBackup(file, pass) {
  const j = JSON.parse(await file.text());
  const k = await C.passKey(pass, C.unb64u(j.salt));
  const data = JSON.parse(C.fromUtf8(await C.aesDecrypt(k, j.iv, j.ct, 'halfway-backup-v1')));
  if (data.space !== S.session.space) throw new Error('This backup belongs to a different space.');
  for (const b of data.blobs) if (!(await store.hasBlob(b.id))) await store.putBlob({ id: b.id, blob: new Blob([C.unb64u(b.d)], { type: b.mime }), at: now() });
  let n = 0;
  for (const it of data.items) {
    if (!it || typeof it.id !== 'string' || typeof it.type !== 'string' || ['ctl', 'member', 'chunk', 'rekey'].includes(it.type) || await store.hasItem(it.id)) continue;
    try { await applyItem(it, true); n++; } catch {}
  }
  emit('reload');
  return n;
}
