// Directory: one global Durable Object that maps short invite lookups to spaces and enforces
// per-IP rate limits. It never sees invite secrets (only the 6-char lookup part).
import { json, err } from './util.js';

const HOUR = 3600_000;
export const INVITE_TTL = 24 * HOUR;
export const MAX_TRIES = 30;      // join attempts per invite before it burns
const IP_JOIN_LIMIT = 10;          // join attempts per IP per hour
const IP_CREATE_LIMIT = 5;         // new spaces per IP per hour
const IP_INVITE_LIMIT = 20;        // invites per IP per hour
const IP_KEEP_PUT_LIMIT = 30;      // Face ID sign-in copy updates per IP per hour
const MAX_KEEP = 2000;              // Face ID sign-in copies stored in total
const IP_KEEP_GET_LIMIT = 20;      // Face ID sign-in fetches per IP per hour
const sha256hex = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');

export class Directory {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async limit(kind, ip, max) {
    if (this.env.HW_DEV === '1') return true; // local wrangler dev only (.dev.vars, never deployed)
    const key = `rl:${kind}:${ip}`;
    const now = Date.now();
    let r = await this.ctx.storage.get(key);
    if (!r || now - r.start > HOUR) r = { start: now, n: 0 };
    if (r.n >= max) return false;
    r.n++;
    await this.ctx.storage.put(key, r);
    await this.arm();
    return true;
  }

  async arm() {
    if (!(await this.ctx.storage.getAlarm?.())) await this.ctx.storage.setAlarm?.(Date.now() + HOUR);
  }

  async fetch(request) {
    const url = new URL(request.url);
    const b = await request.json();
    const now = Date.now();
    switch (url.pathname) {
      case '/limit-create':
        return (await this.limit('c', b.ip, IP_CREATE_LIMIT)) ? json({ ok: true }) : err(429, 'slow down');
      case '/put': {
        if (!(await this.limit('i', b.ip, IP_INVITE_LIMIT))) return err(429, 'slow down');
        const existing = await this.ctx.storage.get(`i:${b.lookup}`);
        if (existing && existing.exp > now && existing.space !== b.space) return err(409, 'lookup taken');
        await this.ctx.storage.put(`i:${b.lookup}`, { space: b.space, type: b.type, person: b.person, exp: now + INVITE_TTL, tries: 0 });
        await this.arm();
        return json({ ok: true });
      }
      case '/join': {
        if (!(await this.limit('j', b.ip, IP_JOIN_LIMIT))) return err(429, 'slow down');
        const key = `i:${b.lookup}`;
        const inv = await this.ctx.storage.get(key);
        if (!inv || inv.exp < now) { if (inv) await this.ctx.storage.delete(key); return err(404, 'invite not found'); }
        inv.tries++;
        if (inv.tries > MAX_TRIES) { await this.ctx.storage.delete(key); return err(404, 'invite not found'); }
        await this.ctx.storage.put(key, inv);
        return json({ space: inv.space, type: inv.type, person: inv.person });
      }
      case '/keep-put': {
        if (!(await this.limit('kp', b.ip, IP_KEEP_PUT_LIMIT))) return err(429, 'slow down');
        const h = await sha256hex(b.tok);
        const cur = await this.ctx.storage.get(`k:${b.id}`);
        if (cur && cur.h !== h) return err(403, 'not yours');
        if (!cur) {
          // New records are capped overall so nobody can fill this object with junk.
          const n = (await this.ctx.storage.get('kcount')) || 0;
          if (n >= MAX_KEEP) return err(507, 'full');
          await this.ctx.storage.put('kcount', n + 1);
        }
        await this.ctx.storage.put(`k:${b.id}`, { h, blob: b.blob, at: now });
        return json({ ok: true });
      }
      case '/keep-del': {
        if (!(await this.limit('kp', b.ip, IP_KEEP_PUT_LIMIT))) return err(429, 'slow down');
        const cur = await this.ctx.storage.get(`k:${b.id}`);
        if (cur && cur.h === await sha256hex(b.tok)) {
          await this.ctx.storage.delete(`k:${b.id}`);
          await this.ctx.storage.put('kcount', Math.max(0, ((await this.ctx.storage.get('kcount')) || 1) - 1));
        }
        return json({ ok: true });
      }
      case '/keep-get': {
        if (!(await this.limit('kg', b.ip, IP_KEEP_GET_LIMIT))) return err(429, 'slow down');
        const cur = await this.ctx.storage.get(`k:${b.id}`);
        if (!cur) return err(404, 'none');
        return json({ blob: cur.blob });
      }
      case '/del':
        await this.ctx.storage.delete(`i:${b.lookup}`);
        return json({ ok: true });
      default:
        return err(404, 'nope');
    }
  }

  async alarm() {
    const now = Date.now();
    // Only invites and rate-limit counters expire; Face ID copies (k:) are never loaded here.
    const inv = await this.ctx.storage.list({ prefix: 'i:' });
    const rl = await this.ctx.storage.list({ prefix: 'rl:' });
    const dead = [];
    for (const [k, v] of inv) if (v.exp < now) dead.push(k);
    for (const [k, v] of rl) if (now - v.start > HOUR) dead.push(k);
    for (let i = 0; i < dead.length; i += 128) await this.ctx.storage.delete(dead.slice(i, i + 128));
    if (inv.size + rl.size - dead.length > 0) await this.ctx.storage.setAlarm(now + HOUR);
  }
}
