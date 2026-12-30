// Space: one Durable Object per couple. Holds the member device list (public keys only), the
// encrypted store-and-forward queue, push subscriptions and time-lock shares. It never holds the
// couple key and cannot read any item.
import { json, err, isId, isPub, isB64u, isFresh, verifySig, envelopeSigInput, isEpochTag, randomHex, validPushSub } from './util.js';
import { makeVapid, sendPush } from './webpush.js';

const DAY = 86400_000;
export const KEEP_MS = 7 * DAY;          // undelivered ciphertext is purged after 7 days
export const MAX_DEVICES = 8;           // a wiped phone stays listed until removed; leave room to restore
export const MAX_CT = 400_000;            // b64u chars per envelope (~300 KB)
const MAX_LIVE = 65_536;
const PUSH_GAP = 120_000;                 // at most one push per device per 2 minutes
const BATCH = 40;
const PENDING_TTL = DAY;
const TL_MAX = 400 * DAY;
const MAX_QUEUE_BYTES = 400_000_000;      // ~400 MB of undelivered ciphertext per couple
const MAX_QUEUE_ITEMS = 20_000;
const MAX_TL = 1000;
const MAX_INVITES_PER_HOUR = 6;
const MSG_BUDGET = 240;                   // non-live WebSocket messages per socket per 10 s (clients pace puts to 100)
const LIVE_BUDGET = 600;                  // live messages per socket per 10 s (drawing sends ~30/s; dropped silently beyond)
const PUSH_CONTACT = 'https://halfway.ishir1089.workers.dev/';

const pad = (n) => String(n).padStart(12, '0');

export class Space {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    if (typeof WebSocketRequestResponsePair !== 'undefined') this.ctx.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }

  // ---------- storage helpers ----------
  async meta() { return (await this.ctx.storage.get('meta')) || null; }
  async saveMeta(m) { await this.ctx.storage.put('meta', m); }

  /** Replay guard for signed HTTP requests: timestamps must strictly increase per device. */
  async freshFor(dev, ts) {
    if (!isFresh(ts)) return false;
    const last = (await this.ctx.storage.get(`ts:${dev}`)) || 0;
    if (ts <= last) return false;
    await this.ctx.storage.put(`ts:${dev}`, ts);
    return true;
  }

  async arm() {
    if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 3600_000);
  }

  sockets() { return this.ctx.getWebSockets(); }
  att(ws) { try { return ws.deserializeAttachment() || {}; } catch { return {}; } }
  send(ws, msg) { try { ws.send(JSON.stringify(msg)); } catch { /* closed */ } }
  authed(dev) { return this.sockets().filter((ws) => { const a = this.att(ws); return a.authed && (!dev || a.dev === dev); }); }
  broadcast(msg, exceptDev) { for (const ws of this.authed()) if (this.att(ws).dev !== exceptDev) this.send(ws, msg); }

  publicMembers(m) {
    const out = {};
    for (const [id, d] of Object.entries(m.members)) out[id] = { ecdh: d.ecdh, sig: d.sig, person: d.person, added: d.added, ...(d.seen ? { seen: d.seen } : {}) };
    return out;
  }

  // ---------- HTTP (called by the Worker) ----------
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/ws') return this.upgrade(request, url);
    const b = await request.json();
    switch (url.pathname) {
      case '/create': return this.create(b);
      case '/invite': return this.invite(b);
      case '/pending': return this.addPending(b);
      case '/approve': return this.approve(b);
      case '/deny': return this.deny(b);
      case '/status': return this.status(b);
      default: return err(404, 'nope');
    }
  }

  async create(b) {
    if (await this.meta()) return err(409, 'exists');
    const m = { space: b.space, created: Date.now(), members: { [b.dev.id]: { ecdh: b.dev.ecdh, sig: b.dev.sig, person: 'A', added: Date.now() } }, ctr: 0 };
    await this.saveMeta(m);
    await this.ctx.storage.put(`ts:${b.dev.id}`, b.ts);
    await this.ctx.storage.put('vapid', await makeVapid());
    return json({ ok: true });
  }

  async member(b, action, extra) {
    const m = await this.meta();
    if (!m) return { error: err(404, 'no space') };
    const d = m.members[b.dev];
    if (!d) return { error: err(403, 'not a member') };
    if (!(await verifySig(d.sig, b.s, `hw1|${action}|${m.space}|${b.dev}|${extra}|${b.ts}`))) return { error: err(401, 'bad signature') };
    if (!(await this.freshFor(b.dev, b.ts))) return { error: err(401, 'stale') };
    return { m, d };
  }

  async invite(b) {
    const type = ['device', 'restore'].includes(b.type) ? b.type : 'partner';
    const { m, d, error } = await this.member(b, 'invite', `${b.lookup}|${type}`);
    if (error) return error;
    if (Object.keys(m.members).length >= MAX_DEVICES) return err(409, 'device limit');
    const ih = (await this.ctx.storage.get('invh')) || { start: Date.now(), n: 0 };
    if (Date.now() - ih.start > 3600_000) { ih.start = Date.now(); ih.n = 0; }
    if (++ih.n > MAX_INVITES_PER_HOUR) return err(429, 'slow down');
    await this.ctx.storage.put('invh', ih);
    let person = d.person;
    if (type === 'restore') person = d.person === 'A' ? 'B' : 'A'; // partner lets a lost phone back in
    if (type === 'partner') {
      if (Object.values(m.members).some((x) => x.person === 'B')) return err(409, 'already paired');
      person = 'B';
    }
    return json({ ok: true, space: m.space, type, person });
  }

  async addPending(b) {
    const m = await this.meta();
    if (!m) return err(404, 'no space');
    if (m.members[b.dev.id]) return err(409, 'already member');
    const key = `pj:${b.dev.id}`;
    const prev = await this.ctx.storage.get(key);
    const pj = { ecdh: b.dev.ecdh, sig: b.dev.sig, mac: b.mac, lookup: b.lookup, person: b.person, type: b.type, ts: Date.now(), state: prev?.state === 'approved' ? 'approved' : 'pending' };
    await this.ctx.storage.put(key, pj);
    await this.ctx.storage.put(`ts:${b.dev.id}`, b.ts);
    await this.arm();
    this.broadcast({ t: 'join-request', dev: b.dev.id, ecdh: pj.ecdh, sig: pj.sig, mac: pj.mac, lookup: pj.lookup, person: pj.person, type: pj.type });
    // Wake offline members so pairing finishes even if your phone was in your pocket.
    const lastJoinPush = (await this.ctx.storage.get('joinPushAt')) || 0;
    if (Date.now() - lastJoinPush > 60_000) { await this.ctx.storage.put('joinPushAt', Date.now()); await this.pushAll({ k: 'join' }, null, true); }
    return json({ ok: true });
  }

  async approve(b) {
    if (!isId(b.target) || !b.wrap || typeof b.wrap !== 'object' || JSON.stringify(b.wrap).length > 8000) return err(400, 'bad request');
    const { m, error } = await this.member(b, 'approve', b.target);
    if (error) return error;
    const pj = await this.ctx.storage.get(`pj:${b.target}`);
    if (!pj || pj.state !== 'pending') return err(404, 'no such request');
    if (Object.keys(m.members).length >= MAX_DEVICES) return err(409, 'device limit');
    // Only a first pairing is limited to one B. A replacement phone (restore) or a second device of hers is fine:
    // her old, wiped phone is still listed as a member, and refusing here locked her out of her own space.
    if (pj.type === 'partner' && pj.person === 'B' && Object.values(m.members).some((x) => x.person === 'B')) return err(409, 'already paired');
    m.members[b.target] = { ecdh: pj.ecdh, sig: pj.sig, person: pj.person, added: Date.now() };
    await this.saveMeta(m);
    pj.state = 'approved';
    pj.wrap = { ...b.wrap, by: b.dev };
    await this.ctx.storage.put(`pj:${b.target}`, pj);
    await this.env.DIR.get(this.env.DIR.idFromName('dir')).fetch(new Request('https://dir/del', { method: 'POST', body: JSON.stringify({ lookup: pj.lookup }) }));
    this.broadcast({ t: 'members', members: this.publicMembers(m) });
    return json({ ok: true });
  }

  async deny(b) {
    if (!isId(b.target)) return err(400, 'bad request');
    const { error } = await this.member(b, 'deny', b.target);
    if (error) return error;
    await this.ctx.storage.delete(`pj:${b.target}`);
    this.broadcast({ t: 'join-denied', dev: b.target });
    return json({ ok: true });
  }

  /** A joining device polls this (signed with its own key) until it is approved. */
  async status(b) {
    const m = await this.meta();
    if (!m) return err(404, 'no space');
    const pj = await this.ctx.storage.get(`pj:${b.dev}`);
    if (!pj) return err(404, 'no request');
    if (!(await verifySig(pj.sig, b.s, `hw1|status|${m.space}|${b.dev}||${b.ts}`))) return err(401, 'bad signature');
    if (!(await this.freshFor(b.dev, b.ts))) return err(401, 'stale');
    if (pj.state !== 'approved') return json({ state: 'pending' });
    return json({ state: 'approved', wrap: pj.wrap, members: this.publicMembers(m) });
  }

  // ---------- WebSocket ----------
  async upgrade(request, url) {
    if (request.headers.get('Upgrade') !== 'websocket') return err(426, 'websocket only');
    const dev = url.searchParams.get('dev');
    const m = await this.meta();
    if (!m || !m.members[dev]) return err(403, 'not a member');
    const pair = new WebSocketPair();
    const [client, server] = [pair[0], pair[1]];
    this.ctx.acceptWebSocket(server, [dev]);
    const n = randomHex(16);
    server.serializeAttachment({ dev, authed: false, n, since: Date.now() });
    server.send(JSON.stringify({ t: 'challenge', n }));
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > MAX_CT + 4096) { ws.close(1009, 'too big'); return; }
    let msg;
    try { msg = JSON.parse(raw); } catch { ws.close(1007, 'bad json'); return; }
    const a = this.att(ws);
    const m = await this.meta();
    if (!m || !m.members[a.dev]) { ws.close(4003, 'removed'); return; }

    if (!a.authed) {
      if (msg.t !== 'auth') { ws.close(4001, 'auth first'); return; }
      const ok = await verifySig(m.members[a.dev].sig, msg.s, `hw1|ws|${m.space}|${a.dev}|${a.n}`);
      if (!ok) { ws.close(4001, 'bad auth'); return; }
      a.authed = true; a.sent = 0;
      ws.serializeAttachment(a);
      // Last time each device connected, so a phone that was wiped (and never comes back) can be spotted and removed.
      if (Date.now() - (m.members[a.dev].seen || 0) > 3600_000) { m.members[a.dev].seen = Date.now(); await this.saveMeta(m); }
      const vapid = await this.ctx.storage.get('vapid');
      const pending = [];
      for (const [k, v] of await this.ctx.storage.list({ prefix: 'pj:' })) if (v.state === 'pending') pending.push({ dev: k.slice(3), ecdh: v.ecdh, sig: v.sig, mac: v.mac, lookup: v.lookup, person: v.person, type: v.type });
      const online = [...new Set(this.authed().map((s) => this.att(s).dev))];
      this.send(ws, { t: 'ready', members: this.publicMembers(m), online, vapid: vapid?.publicKey, pending });
      this.broadcast({ t: 'presence', dev: a.dev, on: true }, a.dev);
      await this.flush(ws, a);
      return;
    }

    const t = Date.now();
    if (!a.win || t - a.win > 10_000) { a.win = t; a.cnt = 0; a.lcnt = 0; }
    // Live strokes have their own, larger budget: a minute of drawing must not starve puts and acks
    // (one shared budget of 120 froze the partner's canvas after ~4 s of continuous drawing).
    if (msg.t === 'live') {
      a.lcnt = (a.lcnt || 0) + 1;
      ws.serializeAttachment(a);
      if (a.lcnt > LIVE_BUDGET) return;
    } else {
      if (++a.cnt > MSG_BUDGET) { if (a.cnt === MSG_BUDGET + 1) this.send(ws, { t: 'error', error: 'slow down' }); ws.serializeAttachment(a); return; }
      ws.serializeAttachment(a);
    }
    switch (msg.t) {
      case 'put': return this.put(ws, a, m, msg.e);
      case 'ack': return this.ack(ws, a, msg.ids);
      case 'live': {
        const e = msg.e;
        if (!e || !isB64u(e.ct, MAX_LIVE) || !isB64u(e.nonce, 24)) return;
        const out = JSON.stringify({ t: 'live', e: { dev: a.dev, nonce: e.nonce, ct: e.ct } });
        for (const s of this.authed()) if (this.att(s).dev !== a.dev) { try { s.send(out); } catch {} }
        return;
      }
      case 'push-sub':
        if (msg.sub === null) { await this.ctx.storage.delete(`push:${a.dev}`); return; }
        if (!validPushSub(msg.sub)) { this.send(ws, { t: 'error', error: 'bad push subscription' }); return; }
        await this.ctx.storage.put(`push:${a.dev}`, { endpoint: msg.sub.endpoint, keys: { p256dh: msg.sub.keys.p256dh, auth: msg.sub.keys.auth } });
        this.send(ws, { t: 'push-ok' });
        return;
      case 'tl-put': {
        if (!isId(msg.id, 16, 40) || !isB64u(msg.share, 64) || !Number.isFinite(msg.at) || msg.at > Date.now() + TL_MAX) return;
        const key = `tl:${msg.id}`;
        if ((m.tl || 0) >= MAX_TL) { this.send(ws, { t: 'error', error: 'too many letters' }); return; }
        if (!(await this.ctx.storage.get(key))) { m.tl = (m.tl || 0) + 1; await this.saveMeta(m); }
        if (!(await this.ctx.storage.get(key))) await this.ctx.storage.put(key, { share: msg.share, at: msg.at, by: a.dev, exp: msg.at + 30 * DAY });
        this.send(ws, { t: 'tl-ok', id: msg.id });
        await this.arm();
        return;
      }
      case 'tl-get': {
        if (!isId(msg.id, 16, 40)) return;
        const tl = await this.ctx.storage.get(`tl:${msg.id}`);
        if (!tl) { this.send(ws, { t: 'tl', id: msg.id, error: 'missing' }); return; }
        if (Date.now() < tl.at) { this.send(ws, { t: 'tl', id: msg.id, locked: true, at: tl.at }); return; }
        this.send(ws, { t: 'tl', id: msg.id, share: tl.share, at: tl.at });
        return;
      }
      case 'remove-dev': {
        if (!isId(msg.target) || !m.members[msg.target] || msg.target === a.dev) return;
        delete m.members[msg.target];
        await this.saveMeta(m);
        await this.ctx.storage.delete(`push:${msg.target}`);
        for (const s of this.sockets()) if (this.att(s).dev === msg.target) { try { s.close(4003, 'removed'); } catch {} }
        await this.dropQueue(msg.target);
        this.broadcast({ t: 'members', members: this.publicMembers(m) });
        return;
      }
      default: return;
    }
  }

  async put(ws, a, m, e) {
    if (!e || e.dev !== a.dev || !isId(e.id, 16, 40) || (e.kind !== 'durable') || !isB64u(e.nonce, 24) || !isB64u(e.ct, MAX_CT)
      || (e.nt != null && !isB64u(e.nt, 600)) || (e.ep != null && !isEpochTag(e.ep)) || (e.to != null && (!Array.isArray(e.to) || e.to.length > MAX_DEVICES || !e.to.every((x) => isId(x))))) {
      this.send(ws, { t: 'error', error: 'bad envelope', id: e?.id }); return;
    }
    if (!(await verifySig(m.members[a.dev].sig, e.s, envelopeSigInput(m.space, e)))) { this.send(ws, { t: 'error', error: 'bad signature', id: e.id }); return; }
    if (await this.ctx.storage.get(`m:${e.id}`)) { this.send(ws, { t: 'stored', id: e.id }); return; }
    const recips = Object.keys(m.members).filter((d) => d !== a.dev && (!e.to || e.to.includes(d)));
    m.ctr = (m.ctr || 0) + 1;
    const ctr = m.ctr;
    const env = { v: 1, id: e.id, dev: e.dev, kind: e.kind, nonce: e.nonce, ct: e.ct, s: e.s, ...(e.nt ? { nt: e.nt } : {}), ...(e.to ? { to: e.to } : {}), ...(e.ep ? { ep: e.ep } : {}) };
    const now = Date.now();
    const size = e.ct.length;
    if (recips.length && ((m.qBytes || 0) + size > MAX_QUEUE_BYTES || (m.qItems || 0) >= MAX_QUEUE_ITEMS)) { this.send(ws, { t: 'error', error: 'relay full', id: e.id }); return; }
    if (recips.length) {
      m.qBytes = (m.qBytes || 0) + size;
      m.qItems = (m.qItems || 0) + 1;
      const puts = { meta: m, [`m:${e.id}`]: { e: env, ctr, ts: now, left: recips.length, size }, [`ix:${pad(ctr)}`]: { id: e.id, ts: now } };
      for (const d of recips) puts[`q:${d}:${pad(ctr)}`] = e.id;
      await this.ctx.storage.put(puts);
    } else {
      await this.saveMeta(m);
    }
    this.send(ws, { t: 'stored', id: e.id });
    await this.arm();
    const msgOut = JSON.stringify({ t: 'msg', e: env });
    const onlineDevs = new Set();
    for (const s of this.authed()) {
      const sa = this.att(s);
      if (recips.includes(sa.dev)) { onlineDevs.add(sa.dev); try { s.send(msgOut); sa.sent = Math.max(sa.sent || 0, ctr); s.serializeAttachment(sa); } catch {} }
    }
    const offline = recips.filter((d) => !onlineDevs.has(d));
    if (offline.length) await this.pushTo(offline, { k: 'msg', i: e.id, f: e.dev, ...(e.nt ? { nt: e.nt } : {}), ...(e.ep ? { e: e.ep } : {}) });
  }

  /** Delete a message record and its index entry, and give its bytes back to the quota. */
  async release(id, rec) {
    await this.ctx.storage.delete([`m:${id}`, `ix:${pad(rec.ctr)}`]);
    const m = await this.meta();
    if (m) { m.qBytes = Math.max(0, (m.qBytes || 0) - (rec.size || 0)); m.qItems = Math.max(0, (m.qItems || 0) - 1); await this.saveMeta(m); }
  }

  async ack(ws, a, ids) {
    if (!Array.isArray(ids) || ids.length > 200) return;
    const dels = [];
    for (const id of ids) {
      if (!isId(id, 16, 40)) continue;
      const rec = await this.ctx.storage.get(`m:${id}`);
      if (!rec) continue;
      const qk = `q:${a.dev}:${pad(rec.ctr)}`;
      if (!(await this.ctx.storage.get(qk))) continue;
      dels.push(qk);
      rec.left--;
      if (rec.left <= 0) await this.release(id, rec); else await this.ctx.storage.put(`m:${id}`, rec);
    }
    if (dels.length) await this.ctx.storage.delete(dels);
    await this.flush(ws, a);
  }

  /** Send queued items after a.sent, a batch at a time; the client acks to get the next batch. */
  async flush(ws, a) {
    const list = await this.ctx.storage.list({ prefix: `q:${a.dev}:`, start: `q:${a.dev}:${pad((a.sent || 0) + 1)}`, limit: BATCH });
    if (!list.size) { this.send(ws, { t: 'synced' }); return; }
    let last = a.sent || 0;
    for (const [k, id] of list) {
      const rec = await this.ctx.storage.get(`m:${id}`);
      last = Number(k.slice(k.lastIndexOf(':') + 1));
      if (rec) this.send(ws, { t: 'msg', e: rec.e });
    }
    a.sent = last;
    ws.serializeAttachment(a);
  }

  async dropQueue(dev) {
    for (const [k, id] of await this.ctx.storage.list({ prefix: `q:${dev}:` })) {
      const rec = await this.ctx.storage.get(`m:${id}`);
      await this.ctx.storage.delete(k);
      if (rec) { rec.left--; if (rec.left <= 0) await this.release(id, rec); else await this.ctx.storage.put(`m:${id}`, rec); }
    }
  }

  async pushTo(devs, payload, force = false) {
    const vapid = await this.ctx.storage.get('vapid');
    if (!vapid) return;
    const now = Date.now();
    for (const d of devs) {
      const sub = await this.ctx.storage.get(`push:${d}`);
      if (!sub) continue;
      const lastAt = (await this.ctx.storage.get(`pushAt:${d}`)) || 0;
      if (!force && now - lastAt < PUSH_GAP) continue;
      await this.ctx.storage.put(`pushAt:${d}`, now);
      const r = await sendPush(vapid, sub, payload, PUSH_CONTACT);
      if (r.gone) await this.ctx.storage.delete(`push:${d}`);
    }
  }

  async pushAll(payload, exceptDev, force) {
    const m = await this.meta();
    if (!m) return;
    const online = new Set(this.authed().map((s) => this.att(s).dev));
    await this.pushTo(Object.keys(m.members).filter((d) => d !== exceptDev && !online.has(d)), payload, force);
  }

  async webSocketClose(ws) {
    const a = this.att(ws);
    if (a.authed && !this.authed(a.dev).some((s) => s !== ws)) this.broadcast({ t: 'presence', dev: a.dev, on: false }, a.dev);
  }
  async webSocketError(ws) { return this.webSocketClose(ws); }

  // ---------- housekeeping ----------
  async alarm() {
    const now = Date.now();
    let more = false;
    const meta = await this.meta();
    for (const [ik, ix] of await this.ctx.storage.list({ prefix: 'ix:', limit: 1000 })) {
      more = true;
      if (now - ix.ts <= KEEP_MS) break; // index is in time order
      const rec = await this.ctx.storage.get(`m:${ix.id}`);
      if (!rec) { await this.ctx.storage.delete(ik); continue; }
      const dels = Object.keys(meta?.members || {}).map((d) => `q:${d}:${pad(rec.ctr)}`);
      for (const [qk] of await this.ctx.storage.list({ prefix: 'q:' })) if (qk.endsWith(`:${pad(rec.ctr)}`)) dels.push(qk);
      await this.ctx.storage.delete([...new Set(dels)]);
      await this.release(ix.id, rec);
    }
    // forget replay stamps and push records of devices that are not members
    for (const prefix of ['ts:', 'push:', 'pushAt:']) {
      for (const [k] of await this.ctx.storage.list({ prefix })) {
        const dev = k.slice(prefix.length);
        const pending = await this.ctx.storage.get(`pj:${dev}`);
        if (!meta?.members?.[dev] && !pending) await this.ctx.storage.delete(k);
      }
    }
    for (const [k, v] of await this.ctx.storage.list({ prefix: 'pj:' })) {
      if (now - v.ts > PENDING_TTL) await this.ctx.storage.delete(k); else more = true;
    }
    for (const [k, v] of await this.ctx.storage.list({ prefix: 'tl:' })) {
      if (now > v.exp) await this.ctx.storage.delete(k); else more = true;
    }
    if (more) await this.ctx.storage.setAlarm(now + 3600_000);
  }
}
