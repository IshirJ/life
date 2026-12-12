// End-to-end protocol test: real client crypto (app/js/core/crypto.js) against the real relay code.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, req, ORIGIN, MockStorage } from './helpers.js';
import worker from '../src/index.js';
import * as C from '../../app/js/core/crypto.js';

const call = async (env, path, body, headers) => { const r = await worker.fetch(req(path, body, headers), env); return { status: r.status, body: await r.json().catch(() => null), r }; };
let tsc = Date.now();
const ts = () => ++tsc;

async function signedMember(dev, space, action, extra) {
  const t = ts();
  return { space, dev: dev.id, ts: t, s: await C.sign(dev.sigPriv, `hw1|${action}|${space}|${dev.id}|${extra}|${t}`) };
}

async function connect(env, space, dev) {
  const r = await worker.fetch(new Request(`${ORIGIN}/api/ws?space=${space}&dev=${dev.id}`, { headers: { Upgrade: 'websocket', Origin: ORIGIN } }), env);
  assert.equal(r.status, 101);
  const obj = env.SPACE.objs.get(space);
  const sws = obj.ctx.sockets.at(-1);
  const [ch] = sws.take();
  assert.equal(ch.t, 'challenge');
  const send = (o) => obj.webSocketMessage(sws, JSON.stringify(o));
  await send({ t: 'auth', s: await C.sign(dev.sigPriv, `hw1|ws|${space}|${dev.id}|${ch.n}`) });
  return { sws, obj, send };
}

async function seal(keys, space, dev, item, extra = {}) {
  const id = C.newId();
  const { iv, ct } = await C.aesEncrypt(keys.msg, C.padJson(item), C.msgAad(space, id, dev.id));
  const e = { v: 1, id, dev: dev.id, kind: 'durable', nonce: iv, ct, ...extra };
  e.s = await C.sign(dev.sigPriv, C.envelopeSigInput(space, e));
  return e;
}

async function pair(env) {
  const A = await C.makeDevice();
  let t = ts();
  const created = await call(env, '/api/create', { dev: { id: A.id, ecdh: A.ecdhPub, sig: A.sigPub }, ts: t, s: await C.sign(A.sigPriv, `hw1|create|${A.id}|${A.ecdhPub}|${A.sigPub}|${t}`) });
  assert.equal(created.status, 200, JSON.stringify(created.body));
  const space = created.body.space;
  const inv = C.makeInviteCode();
  const invited = await call(env, '/api/invite', { ...(await signedMember(A, space, 'invite', `${inv.lookup}|partner`)), lookup: inv.lookup, type: 'partner' });
  assert.equal(invited.status, 200, JSON.stringify(invited.body));

  const parsed = C.parseInviteCode(inv.code.toLowerCase());
  assert.deepEqual(parsed, { lookup: inv.lookup, secret: inv.secret });
  const B = await C.makeDevice();
  const mac = await C.inviteMac(parsed.secret, parsed.lookup, C.joinMacInput(parsed.lookup, B.id, B.ecdhPub, B.sigPub));
  t = ts();
  const joined = await call(env, '/api/join', { lookup: parsed.lookup, dev: { id: B.id, ecdh: B.ecdhPub, sig: B.sigPub }, mac, ts: t, s: await C.sign(B.sigPriv, `hw1|join|${parsed.lookup}|${B.id}|${B.ecdhPub}|${B.sigPub}|${mac}|${t}`) });
  assert.equal(joined.status, 200, JSON.stringify(joined.body));
  assert.equal(joined.body.person, 'B');

  const a = await connect(env, space, A);
  const ready = a.sws.take().find((m) => m.t === 'ready');
  assert.equal(ready.pending.length, 1);
  const jr = ready.pending[0];
  assert.ok(await C.inviteMacOk(inv.secret, inv.lookup, C.joinMacInput(jr.lookup, jr.dev, jr.ecdh, jr.sig), jr.mac));

  const ck = C.makeCoupleKey();
  const members = { [A.id]: { ecdh: A.ecdhPub, sig: A.sigPub, person: 'A' }, [B.id]: { ecdh: B.ecdhPub, sig: B.sigPub, person: 'B' } };
  const wrap = await C.wrapFor(A.ecdhPriv, jr.ecdh, space, jr.dev, { k: C.b64u(ck), space, members });
  wrap.mac = await C.inviteMac(inv.secret, inv.lookup, C.approveMacInput(space, A.id, A.ecdhPub, A.sigPub, jr.dev));
  const approved = await call(env, '/api/approve', { ...(await signedMember(A, space, 'approve', jr.dev)), target: jr.dev, wrap });
  assert.equal(approved.status, 200, JSON.stringify(approved.body));

  t = ts();
  const st = await call(env, '/api/status', { space, dev: B.id, ts: t, s: await C.sign(B.sigPriv, `hw1|status|${space}|${B.id}||${t}`) });
  assert.equal(st.body.state, 'approved');
  const by = st.body.members[st.body.wrap.by];
  assert.ok(await C.inviteMacOk(parsed.secret, parsed.lookup, C.approveMacInput(space, st.body.wrap.by, by.ecdh, by.sig, B.id), st.body.wrap.mac));
  const payload = await C.unwrapFrom(B.ecdhPriv, by.ecdh, space, B.id, st.body.wrap);
  assert.deepEqual(C.unb64u(payload.k), ck);

  const wA = await C.safetyWords(members);
  const wB = await C.safetyWords(payload.members);
  assert.deepEqual(wA, wB);
  assert.equal(wA.length, 8);
  const keys = await C.deriveKeys(ck, space);
  return { space, A, B, a, keys, ck, inv };
}

test('full pairing, live delivery, offline queue, ack deletion', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  const b = await connect(env, space, B);
  assert.ok(b.sws.take().some((m) => m.t === 'ready'));
  a.sws.take();

  // live delivery
  const e1 = await seal(keys, space, A, { id: 'x1', type: 'tap', ts: 1, body: { ms: 1200 } });
  await a.send({ t: 'put', e: e1 });
  assert.ok(a.sws.take().some((m) => m.t === 'stored' && m.id === e1.id));
  const got = b.sws.take().find((m) => m.t === 'msg');
  assert.equal(got.e.id, e1.id);
  assert.ok(await C.verify(B.sigPub === got.e.dev ? B.sigPub : A.sigPub, got.e.s, C.envelopeSigInput(space, got.e)));
  const item = C.unpadJson(await C.aesDecrypt(keys.msg, got.e.nonce, got.e.ct, C.msgAad(space, got.e.id, got.e.dev)));
  assert.equal(item.type, 'tap');
  assert.ok(b.obj.ctx.storage.m.has(`m:${e1.id}`));
  await b.send({ t: 'ack', ids: [e1.id] });
  assert.ok(!b.obj.ctx.storage.m.has(`m:${e1.id}`), 'deleted after ack');

  // the relay sees padded, same-size ciphertext for a tap and a short note
  const e2 = await seal(keys, space, A, { id: 'x2', type: 'note', ts: 2, body: { text: 'hi there' } });
  assert.equal(e1.ct.length, e2.ct.length);

  // offline queue
  b.sws.close(1000, 'bye');
  await b.obj.webSocketClose(b.sws);
  await a.send({ t: 'put', e: e2 });
  assert.ok(b.obj.ctx.storage.m.has(`m:${e2.id}`));
  const b2 = await connect(env, space, B);
  const flushed = b2.sws.take().filter((m) => m.t === 'msg');
  assert.equal(flushed.length, 1);
  assert.equal(flushed[0].e.id, e2.id);
  await b2.send({ t: 'ack', ids: [e2.id] });
  assert.ok(!b2.obj.ctx.storage.m.has(`m:${e2.id}`));

  // duplicate put is idempotent
  await a.send({ t: 'put', e: e2 });
  assert.ok(a.sws.take().some((m) => m.t === 'stored' && m.id === e2.id));
});

test('relay rejects forged, tampered and wrong-sender envelopes', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  const b = await connect(env, space, B);
  b.sws.take(); a.sws.take();
  const e = await seal(keys, space, A, { id: 'y', type: 'tap', ts: 1, body: {} });
  await a.send({ t: 'put', e: { ...e, ct: e.ct.slice(0, -2) + 'AA' } });
  assert.ok(a.sws.take().some((m) => m.t === 'error' && m.error === 'bad signature'));
  // B can't put an envelope claiming to be from A
  await b.send({ t: 'put', e });
  assert.ok(b.sws.take().some((m) => m.t === 'error'));
  assert.equal(b.obj.ctx.storage.m.has(`m:${e.id}`), false);
  // wrong couple key can't decrypt
  const other = await C.deriveKeys(C.makeCoupleKey(), space);
  await assert.rejects(C.aesDecrypt(other.msg, e.nonce, e.ct, C.msgAad(space, e.id, A.id)));
  // swapped context (AAD) fails
  await assert.rejects(C.aesDecrypt(keys.msg, e.nonce, e.ct, C.msgAad(space, e.id, B.id)));
});

test('unauthenticated socket gets nothing and is closed', async () => {
  const env = await makeEnv();
  const { space, A } = await pair(env);
  await worker.fetch(new Request(`${ORIGIN}/api/ws?space=${space}&dev=${A.id}`, { headers: { Upgrade: 'websocket', Origin: ORIGIN } }), env);
  const obj = env.SPACE.objs.get(space);
  const sws = obj.ctx.sockets.at(-1);
  sws.take();
  await obj.webSocketMessage(sws, JSON.stringify({ t: 'put', e: {} }));
  assert.equal(sws.closed.code, 4001);
  // wrong-key auth
  await worker.fetch(new Request(`${ORIGIN}/api/ws?space=${space}&dev=${A.id}`, { headers: { Upgrade: 'websocket', Origin: ORIGIN } }), env);
  const s2 = obj.ctx.sockets.at(-1);
  const [ch] = s2.take();
  const evil = await C.makeDevice();
  await obj.webSocketMessage(s2, JSON.stringify({ t: 'auth', s: await C.sign(evil.sigPriv, `hw1|ws|${space}|${A.id}|${ch.n}`) }));
  assert.equal(s2.closed.code, 4001);
  // non-member can't even open one
  const r = await worker.fetch(new Request(`${ORIGIN}/api/ws?space=${space}&dev=${evil.id}`, { headers: { Upgrade: 'websocket', Origin: ORIGIN } }), env);
  assert.equal(r.status, 403);
});

test('origin check, replay guard, space closes after pairing', async () => {
  const env = await makeEnv();
  const { space, A, inv } = await pair(env);
  const bad = await worker.fetch(new Request(`${ORIGIN}/api/create`, { method: 'POST', headers: { Origin: 'https://evil.example' }, body: '{}' }), env);
  assert.equal(bad.status, 403);
  const body = { ...(await signedMember(A, space, 'invite', 'ABCDEF|partner')), lookup: 'ABCDEF', type: 'partner' };
  const r1 = await call(env, '/api/invite', body);
  assert.equal(r1.status, 409, 'already paired: no second partner');
  const r2 = await call(env, '/api/invite', body);
  assert.equal(r2.status, 401, 'replayed signature refused');
  // used invite is gone
  const X = await C.makeDevice();
  const mac = await C.inviteMac(inv.secret, inv.lookup, C.joinMacInput(inv.lookup, X.id, X.ecdhPub, X.sigPub));
  const t = ts();
  const j = await call(env, '/api/join', { lookup: inv.lookup, dev: { id: X.id, ecdh: X.ecdhPub, sig: X.sigPub }, mac, ts: t, s: await C.sign(X.sigPriv, `hw1|join|${inv.lookup}|${X.id}|${X.ecdhPub}|${X.sigPub}|${mac}|${t}`) }, { 'CF-Connecting-IP': '9.9.9.9' });
  assert.equal(j.status, 404);
});

test('join attempts are rate limited per IP', async () => {
  const env = await makeEnv();
  let last;
  for (let i = 0; i < 11; i++) {
    const X = await C.makeDevice();
    const t = ts();
    last = await call(env, '/api/join', { lookup: 'ZZZZZZ', dev: { id: X.id, ecdh: X.ecdhPub, sig: X.sigPub }, mac: 'abc', ts: t, s: await C.sign(X.sigPriv, `hw1|join|ZZZZZZ|${X.id}|${X.ecdhPub}|${X.sigPub}|abc|${t}`) }, { 'CF-Connecting-IP': '5.5.5.5' });
  }
  assert.equal(last.status, 429);
});

test('undelivered ciphertext is purged after 7 days', async () => {
  const env = await makeEnv();
  const { space, A, a, keys } = await pair(env);
  a.sws.take();
  const e = await seal(keys, space, A, { id: 'z', type: 'tap', ts: 1, body: {} });
  await a.send({ t: 'put', e });
  const st = a.obj.ctx.storage;
  for (const [k, v] of st.m) if (k.startsWith('ix:')) v.ts -= 8 * 86400_000;
  await a.obj.alarm();
  assert.equal([...st.m.keys()].filter((k) => k.startsWith('ix:')).length, 0);
  assert.equal(st.m.get('meta').qItems, 0, 'quota released');
  assert.equal(st.m.has(`m:${e.id}`), false);
  assert.equal([...st.m.keys()].filter((k) => k.startsWith('q:')).length, 0);
});

test('time-locked letter share is withheld until the date', async () => {
  const env = await makeEnv();
  const { space, B, a, keys } = await pair(env);
  const b = await connect(env, space, B);
  b.sws.take(); a.sws.take();
  const share = C.b64u(C.rand(32));
  const id = C.newId();
  await a.send({ t: 'tl-put', id, share, at: Date.now() + 3600_000 });
  await b.send({ t: 'tl-get', id });
  const locked = b.sws.take().find((m) => m.t === 'tl');
  assert.equal(locked.locked, true);
  assert.equal(locked.share, undefined);
  const rec = a.obj.ctx.storage.m.get(`tl:${id}`); rec.at = Date.now() - 1;
  await b.send({ t: 'tl-get', id });
  const open = b.sws.take().find((m) => m.t === 'tl');
  assert.equal(open.share, share);
  const k1 = await C.letterKey(keys.tlBase, share, id);
  const enc = await C.aesEncrypt(k1, C.utf8('open when you miss me'), `letter|${id}`);
  const k2 = await C.letterKey(keys.tlBase, share, id);
  assert.equal(C.fromUtf8(await C.aesDecrypt(k2, enc.iv, enc.ct, `letter|${id}`)), 'open when you miss me');
});

test('assets get strict security headers', async () => {
  const env = await makeEnv();
  const r = await worker.fetch(new Request(`${ORIGIN}/`), env);
  const csp = r.headers.get('Content-Security-Policy');
  assert.match(csp, /script-src 'self'/);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.equal(r.headers.get('Referrer-Policy'), 'no-referrer');
  assert.ok(r.headers.get('Strict-Transport-Security'));
});

test('push subscriptions only accept real push services', async () => {
  const env = await makeEnv();
  const { a } = await pair(env);
  a.sws.take();
  await a.send({ t: 'push-sub', sub: { endpoint: 'https://169.254.169.254/latest', keys: { p256dh: 'abc', auth: 'def' } } });
  assert.ok(a.sws.take().some((m) => m.t === 'error'));
  await a.send({ t: 'push-sub', sub: { endpoint: 'https://web.push.apple.com/QAbc', keys: { p256dh: 'BAbc', auth: 'xyz' } } });
  assert.ok(a.sws.take().some((m) => m.t === 'push-ok'));
});

test('a stranger cannot hijack a live invite lookup', async () => {
  const env = await makeEnv();
  const { space: s1, A, inv } = await pair(env); // inv already used; make a fresh live one
  const live = C.makeInviteCode();
  // victim: a second space with a live invite
  const V = await C.makeDevice();
  let t = ts();
  const v = await call(env, '/api/create', { dev: { id: V.id, ecdh: V.ecdhPub, sig: V.sigPub }, ts: t, s: await C.sign(V.sigPriv, `hw1|create|${V.id}|${V.ecdhPub}|${V.sigPub}|${t}`) });
  const r1 = await call(env, '/api/invite', { ...(await signedMember(V, v.body.space, 'invite', `${live.lookup}|partner`)), lookup: live.lookup, type: 'partner' });
  assert.equal(r1.status, 200);
  // attacker (space s1, device A) registers the same lookup with type device
  const r2 = await call(env, '/api/invite', { ...(await signedMember(A, s1, 'invite', `${live.lookup}|device`)), lookup: live.lookup, type: 'device' });
  assert.equal(r2.status, 409);
});

test('invites per space are capped', async () => {
  const env = await makeEnv();
  const { space, A } = await pair(env);
  let last;
  for (let i = 0; i < 8; i++) {
    const c = C.makeInviteCode();
    last = await call(env, '/api/invite', { ...(await signedMember(A, space, 'invite', `${c.lookup}|device`)), lookup: c.lookup, type: 'device' });
  }
  assert.equal(last.status, 429);
});

test('websocket message budget drops floods', async () => {
  const env = await makeEnv();
  const { a } = await pair(env);
  a.sws.take();
  for (let i = 0; i < 130; i++) await a.send({ t: 'live', e: { nonce: 'AAAAAAAAAAAAAAAA', ct: 'AAAA' } });
  assert.ok(a.sws.take().some((m) => m.t === 'error' && m.error === 'slow down'));
});
