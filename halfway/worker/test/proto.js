// Shared protocol helpers for the relay tests (real client crypto against the real relay code).

import assert from 'node:assert/strict';
import { makeEnv, req, ORIGIN, MockStorage } from './helpers.js';
import worker from '../src/index.js';
import * as C from '../../app/js/core/crypto.js';

export const call = async (env, path, body, headers) => { const r = await worker.fetch(req(path, body, headers), env); return { status: r.status, body: await r.json().catch(() => null), r }; };
let tsc = Date.now();
export const ts = () => ++tsc;

export async function signedMember(dev, space, action, extra) {
  const t = ts();
  return { space, dev: dev.id, ts: t, s: await C.sign(dev.sigPriv, `hw1|${action}|${space}|${dev.id}|${extra}|${t}`) };
}

export async function connect(env, space, dev) {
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

export async function seal(keys, space, dev, item, extra = {}) {
  const id = C.newId();
  const { iv, ct } = await C.aesEncrypt(keys.msg, C.padJson(item), C.msgAad(space, id, dev.id));
  const e = { v: 1, id, dev: dev.id, kind: 'durable', nonce: iv, ct, ...extra };
  e.s = await C.sign(dev.sigPriv, C.envelopeSigInput(space, e));
  return e;
}

export async function pair(env) {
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
