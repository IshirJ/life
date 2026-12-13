// Halfway Worker: serves the app with strict security headers and routes the signed API to the
// Space (one per couple) and Directory (invites + rate limits) Durable Objects.
import { json, err, readJson, HttpError, isId, isPub, isB64u, isFresh, verifySig, randomHex } from './util.js';
import { Space } from './space.js';
import { Directory } from './directory.js';

export { Space, Directory };

export function securityHeaders(host) {
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self'",
      "img-src 'self' blob: data:",
      "media-src 'self' blob:",
      "font-src 'self'",
      `connect-src 'self' wss://${host}`,
      "worker-src 'self'",
      "manifest-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'none'",
    ].join('; '),
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()',
  };
}

function withHeaders(resp, host, extra = {}) {
  if (resp.status === 101) return resp;
  const r = new Response(resp.body, resp);
  for (const [k, v] of Object.entries({ ...securityHeaders(host), ...extra })) r.headers.set(k, v);
  return r;
}

const dir = (env) => env.DIR.get(env.DIR.idFromName('dir'));
const space = (env, id) => env.SPACE.get(env.SPACE.idFromName(id));
const post = (stub, path, body) => stub.fetch(new Request(`https://do${path}`, { method: 'POST', body: JSON.stringify(body) }));
const validDev = (d) => d && isId(d.id, 16, 40) && isPub(d.ecdh) && isPub(d.sig);
const isLookup = (s) => typeof s === 'string' && /^[A-Z2-7]{6}$/.test(s);
const isSpace = (s) => typeof s === 'string' && /^[0-9a-f]{32}$/.test(s);

export async function api(request, env, url) {
  const p = url.pathname;
  const ip = request.headers.get('CF-Connecting-IP') || 'local';

  if (p === '/api/ws') {
    const sp = url.searchParams.get('space');
    if (!isSpace(sp) || !isId(url.searchParams.get('dev'), 16, 40)) return err(400, 'bad request');
    return space(env, sp).fetch(new Request(`https://do/ws?dev=${encodeURIComponent(url.searchParams.get('dev'))}`, request));
  }
  if (request.method !== 'POST') return err(405, 'method');
  const b = await readJson(request);
  // Face ID sign-in copies: opaque ciphertext under a random 43-char id; overwrite needs the token.
  if (p === '/api/keep/put' || p === '/api/keep/get' || p === '/api/keep/del') {
    if (!isB64u(b.id, 43) || b.id.length !== 43) return err(400, 'bad request');
    if (p === '/api/keep/get') return post(dir(env), '/keep-get', { id: b.id, ip });
    if (p === '/api/keep/del') return isB64u(b.tok, 43) ? post(dir(env), '/keep-del', { id: b.id, tok: b.tok, ip }) : err(400, 'bad request');
    if (!isB64u(b.tok, 43) || typeof b.blob !== 'string' || b.blob.length > 15000 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(b.blob)) return err(400, 'bad request');
    return post(dir(env), '/keep-put', { id: b.id, tok: b.tok, blob: b.blob, ip });
  }
  if (!Number.isFinite(b.ts) || !isFresh(b.ts) || !isB64u(b.s, 100)) return err(400, 'bad request');

  switch (p) {
    case '/api/create': {
      if (!validDev(b.dev)) return err(400, 'bad device');
      if (!(await verifySig(b.dev.sig, b.s, `hw1|create|${b.dev.id}|${b.dev.ecdh}|${b.dev.sig}|${b.ts}`))) return err(401, 'bad signature');
      const lim = await post(dir(env), '/limit-create', { ip });
      if (!lim.ok) return lim;
      const sp = randomHex(16);
      const r = await post(space(env, sp), '/create', { space: sp, dev: b.dev, ts: b.ts });
      if (!r.ok) return r;
      return json({ space: sp });
    }
    case '/api/invite': {
      if (!isSpace(b.space) || !isId(b.dev, 16, 40) || !isLookup(b.lookup)) return err(400, 'bad request');
      const r = await post(space(env, b.space), '/invite', b);
      if (!r.ok) return r;
      const inv = await r.json();
      const d = await post(dir(env), '/put', { lookup: b.lookup, space: b.space, type: inv.type, person: inv.person, ip });
      if (!d.ok) return d;
      return json({ ok: true });
    }
    case '/api/join': {
      if (!isLookup(b.lookup) || !validDev(b.dev) || !isB64u(b.mac, 64)) return err(400, 'bad request');
      if (!(await verifySig(b.dev.sig, b.s, `hw1|join|${b.lookup}|${b.dev.id}|${b.dev.ecdh}|${b.dev.sig}|${b.mac}|${b.ts}`))) return err(401, 'bad signature');
      const r = await post(dir(env), '/join', { lookup: b.lookup, ip });
      if (!r.ok) return r;
      const inv = await r.json();
      const pr = await post(space(env, inv.space), '/pending', { dev: b.dev, mac: b.mac, lookup: b.lookup, person: inv.person, type: inv.type, ts: b.ts });
      if (!pr.ok) return pr;
      return json({ space: inv.space, person: inv.person, type: inv.type });
    }
    case '/api/approve':
    case '/api/deny':
    case '/api/status': {
      if (!isSpace(b.space) || !isId(b.dev, 16, 40)) return err(400, 'bad request');
      return space(env, b.space).fetch(new Request(`https://do/${p.slice(5)}`, { method: 'POST', body: JSON.stringify(b) }));
    }
    default:
      return err(404, 'not found');
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const host = url.host;
    if (url.pathname.startsWith('/api/')) {
      // Browsers always send Origin on these calls; refuse any other site.
      const origin = request.headers.get('Origin');
      if (origin !== url.origin) return withHeaders(err(403, 'origin'), host);
      try {
        return withHeaders(await api(request, env, url), host);
      } catch (e) {
        const status = e instanceof HttpError ? e.status : 500;
        if (status === 500) console.error('api error', e?.message);
        return withHeaders(err(status, status === 500 ? 'server error' : e.message), host);
      }
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') return withHeaders(err(405, 'method'), host);
    const res = await env.ASSETS.fetch(request);
    return withHeaders(res, host, { 'Cache-Control': 'no-cache' });
  },
};
