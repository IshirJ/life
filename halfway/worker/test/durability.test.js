// Data durability on the relay: big backlogs drain without loss or duplicates, a dropped socket mid-way
// loses nothing, lost phones (his or hers) get back in, and the Face ID copy store behaves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeEnv, ORIGIN } from './helpers.js';
import worker from '../src/index.js';
import * as C from '../../app/js/core/crypto.js';
import { call, ts, signedMember, connect, seal, pair } from './proto.js';

const DAY = 86400_000;

/** Queue n items from A for B while B is offline. */
async function backlog(env, space, A, a, keys, n) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const e = await seal(keys, space, A, { id: `it${i}`, type: 'note', ts: i, body: { i } });
    await a.send({ t: 'put', e });
    ids.push(e.id);
  }
  assert.ok(!a.sws.take().some((m) => m.t === 'error'), 'puts within budget');
  return ids;
}

/** Client behaviour: take what arrived, ack it in one batched ack, until the relay says synced. */
async function drain(b, { stopAfter = Infinity } = {}) {
  const got = [];
  for (let rounds = 0; rounds < 1000; rounds++) {
    const msgs = b.sws.take();
    assert.ok(!msgs.some((m) => m.t === 'error'), JSON.stringify(msgs.find((m) => m.t === 'error')));
    const batch = msgs.filter((m) => m.t === 'msg').map((m) => m.e.id);
    got.push(...batch);
    if (got.length >= stopAfter) return { got, synced: false };
    if (msgs.some((m) => m.t === 'synced') && !batch.length) return { got, synced: true };
    await b.send({ t: 'ack', ids: batch });
  }
  throw new Error('never synced');
}

test('a 600-item backlog drains in batches with one ack per batch: nothing lost, nothing twice, quota released', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  a.sws.take();
  // the client paces puts to 100 per 10 s; here each put window is reset to model that pacing
  const ids = [];
  for (let w = 0; w < 6; w++) {
    ids.push(...await backlog(env, space, A, a, keys, 100));
    const att = a.sws.deserializeAttachment(); att.win = 0; a.sws.serializeAttachment(att);
  }
  const b = await connect(env, space, B);
  const { got, synced } = await drain(b);
  assert.ok(synced);
  assert.equal(got.length, 600);
  assert.equal(new Set(got).size, 600, 'no duplicates');
  assert.deepEqual(got, ids, 'delivered in order');
  const st = b.obj.ctx.storage;
  assert.equal([...st.m.keys()].filter((k) => k.startsWith('m:') || k.startsWith('q:')).length, 0);
  assert.equal(st.m.get('meta').qItems, 0);
  assert.equal(st.m.get('meta').qBytes, 0);
});

test('a socket dropped mid-backlog loses nothing: unacked items come again, acked ones never do', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  a.sws.take();
  const ids = await backlog(env, space, A, a, keys, 90);
  const b = await connect(env, space, B);
  const first = b.sws.take().filter((m) => m.t === 'msg').map((m) => m.e.id);
  assert.equal(first.length, 40, 'first batch');
  await b.send({ t: 'ack', ids: first.slice(0, 25) }); // processed 25, then the socket drops
  b.sws.take();
  b.sws.close(1006, 'gone');
  await b.obj.webSocketClose(b.sws);
  const b2 = await connect(env, space, B);
  const { got } = await drain(b2);
  assert.deepEqual([...first.slice(0, 25), ...got], ids, 'the rest, in order, exactly once');
});

test('an empty ack pulls the next batch (items held for an unknown key epoch cannot stall the queue)', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  a.sws.take();
  await backlog(env, space, A, a, keys, 60);
  const b = await connect(env, space, B);
  assert.equal(b.sws.take().filter((m) => m.t === 'msg').length, 40);
  await b.send({ t: 'ack', ids: [] });
  assert.equal(b.sws.take().filter((m) => m.t === 'msg').length, 20);
});

test('a phone offline more than 7 days: the relay purges its backlog (the client then asks for a resync)', async () => {
  const env = await makeEnv();
  const { space, A, B, a, keys } = await pair(env);
  a.sws.take();
  await backlog(env, space, A, a, keys, 3);
  const st = a.obj.ctx.storage;
  for (const [k, v] of st.m) if (k.startsWith('ix:')) v.ts -= 8 * DAY;
  await a.obj.alarm();
  const b = await connect(env, space, B);
  const msgs = b.sws.take();
  assert.equal(msgs.filter((m) => m.t === 'msg').length, 0, 'purged');
  assert.ok(msgs.some((m) => m.t === 'synced'));
  // the resync request itself is an ordinary item and gets through
  const ctl = await seal(keys, space, B, { id: 'c', type: 'ctl', ts: 1, body: { c: 'resync', to: B.id, since: 1 } });
  await b.send({ t: 'put', e: ctl });
  assert.ok(b.sws.take().some((m) => m.t === 'stored' && m.id === ctl.id));
  assert.ok(a.sws.take().some((m) => m.t === 'msg' && m.e.id === ctl.id));
});

/** One member lets a replacement phone in with a 'restore' invite. Returns the new device. */
async function restoreVia(env, space, by, ip = '9.9.9.9') {
  const inv = C.makeInviteCode();
  const r = await call(env, '/api/invite', { ...(await signedMember(by, space, 'invite', `${inv.lookup}|restore`)), lookup: inv.lookup, type: 'restore' });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const N = await C.makeDevice();
  const mac = await C.inviteMac(inv.secret, inv.lookup, C.joinMacInput(inv.lookup, N.id, N.ecdhPub, N.sigPub));
  const t = ts();
  const j = await call(env, '/api/join', { lookup: inv.lookup, dev: { id: N.id, ecdh: N.ecdhPub, sig: N.sigPub }, mac, ts: t, s: await C.sign(N.sigPriv, `hw1|join|${inv.lookup}|${N.id}|${N.ecdhPub}|${N.sigPub}|${mac}|${t}`) }, { 'CF-Connecting-IP': ip });
  const ok = j.status === 200 ? await call(env, '/api/approve', { ...(await signedMember(by, space, 'approve', N.id)), target: N.id, wrap: { iv: 'AAAAAAAAAAAAAAAA', ct: 'AAAA', mac: 'x' } }) : j;
  return { N, join: j, approve: ok };
}

test('her wiped phone: his restore code lets the new phone in as B while the dead one is still listed', async () => {
  const env = await makeEnv();
  const { space, A, a } = await pair(env);
  a.sws.take();
  const { N, join, approve } = await restoreVia(env, space, A);
  assert.equal(join.body.person, 'B');
  assert.equal(approve.status, 200, JSON.stringify(approve.body));
  const n = await connect(env, space, N);
  const ready = n.sws.take().find((m) => m.t === 'ready');
  assert.equal(ready.members[N.id].person, 'B');
});

test('his wiped phone: her restore code lets his new phone in as A', async () => {
  const env = await makeEnv();
  const { space, B, a } = await pair(env);
  a.sws.take();
  const { N, join, approve } = await restoreVia(env, space, B);
  assert.equal(join.body.person, 'A');
  assert.equal(approve.status, 200, JSON.stringify(approve.body));
  const n = await connect(env, space, N);
  assert.equal(n.sws.take().find((m) => m.t === 'ready').members[N.id].person, 'A');
});

test('several wipes in a row still fit (dead phones stay listed until removed); last-seen is reported', async () => {
  const env = await makeEnv();
  const { space, A, a } = await pair(env);
  for (let i = 0; i < 5; i++) {
    const { approve } = await restoreVia(env, space, A, `10.0.0.${i}`);
    assert.equal(approve.status, 200, `restore ${i + 1}: ${JSON.stringify(approve.body)}`);
    const sp = env.SPACE.objs.get(space); const ih = await sp.ctx.storage.get('invh'); ih.n = 0; await sp.ctx.storage.put('invh', ih); // hourly invite cap, not under test
  }
  const meta = env.SPACE.objs.get(space).ctx.storage.m.get('meta');
  assert.equal(Object.keys(meta.members).length, 7);
  const a2 = await connect(env, space, A);
  const ready = a2.sws.take().find((m) => m.t === 'ready');
  assert.ok(Number.isFinite(ready.members[A.id].seen), 'A seen');
});

// ---------- Face ID sign-in copies (Directory) ----------
const kid = () => C.b64u(C.rand(32));
test('keep store: put, get, only the token owner can overwrite or delete, size and cap enforced', async () => {
  const env = await makeEnv();
  const id = kid(), tok = kid();
  assert.equal((await call(env, '/api/keep/get', { id })).status, 404);
  assert.equal((await call(env, '/api/keep/put', { id, tok, blob: 'abc.def' })).status, 200);
  assert.equal((await call(env, '/api/keep/get', { id })).body.blob, 'abc.def');
  assert.equal((await call(env, '/api/keep/put', { id, tok: kid(), blob: 'evil.evil' })).status, 403);
  assert.equal((await call(env, '/api/keep/put', { id, tok, blob: 'new.blob' })).status, 200, 'owner updates');
  assert.equal((await call(env, '/api/keep/get', { id })).body.blob, 'new.blob');
  assert.equal((await call(env, '/api/keep/put', { id, tok, blob: 'x'.repeat(15001) })).status, 400, 'size');
  assert.equal((await call(env, '/api/keep/put', { id, tok, blob: '<script>' })).status, 400, 'format');
  assert.equal((await call(env, '/api/keep/put', { id: 'short', tok, blob: 'a.b' })).status, 400, 'id');
  await call(env, '/api/keep/del', { id, tok: kid() });
  assert.equal((await call(env, '/api/keep/get', { id })).status, 200, 'wrong token cannot delete');
  const dir = env.DIR.objs.get('dir');
  assert.equal(dir.ctx.storage.m.get('kcount'), 1);
  await call(env, '/api/keep/del', { id, tok });
  assert.equal((await call(env, '/api/keep/get', { id })).status, 404);
  assert.equal(dir.ctx.storage.m.get('kcount'), 0);
  dir.ctx.storage.m.set('kcount', 2000);
  assert.equal((await call(env, '/api/keep/put', { id: kid(), tok: kid(), blob: 'a.b' })).status, 507, 'cap');
  dir.ctx.storage.m.set('kcount', 1);
  const other = kid();
  assert.equal((await call(env, '/api/keep/put', { id: other, tok, blob: 'a.b' })).status, 200);
  assert.equal((await call(env, '/api/keep/get', { id: other }, { Origin: 'https://evil.example' })).status, 403, 'origin');
});

test('keep store is rate limited per IP', async () => {
  const env = await makeEnv();
  let last = 0;
  for (let i = 0; i < 25; i++) last = (await call(env, '/api/keep/get', { id: kid() }, { 'CF-Connecting-IP': '5.5.5.5' })).status;
  assert.equal(last, 429);
  assert.equal((await call(env, '/api/keep/get', { id: kid() }, { 'CF-Connecting-IP': '6.6.6.6' })).status, 404, 'other IPs unaffected');
});

test('ws upgrade refuses a removed device', async () => {
  const env = await makeEnv();
  const { space, A, B, a } = await pair(env);
  await a.send({ t: 'remove-dev', target: B.id });
  const r = await worker.fetch(new Request(`${ORIGIN}/api/ws?space=${space}&dev=${B.id}`, { headers: { Upgrade: 'websocket', Origin: ORIGIN } }), env);
  assert.equal(r.status, 403);
});
