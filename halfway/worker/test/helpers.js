// In-memory stand-ins for Durable Object storage, namespaces and WebSockets.
export class MockStorage {
  constructor() { this.m = new Map(); this.alarm = null; }
  async get(k) {
    if (Array.isArray(k)) { const r = new Map(); for (const x of k) if (this.m.has(x)) r.set(x, structuredClone(this.m.get(x))); return r; }
    return this.m.has(k) ? structuredClone(this.m.get(k)) : undefined;
  }
  async put(k, v) {
    if (typeof k === 'object') { for (const [a, b] of Object.entries(k)) this.m.set(a, structuredClone(b)); return; }
    this.m.set(k, structuredClone(v));
  }
  async delete(k) { for (const x of Array.isArray(k) ? k : [k]) this.m.delete(x); }
  async list({ prefix = '', start, limit } = {}) {
    const keys = [...this.m.keys()].filter((k) => k.startsWith(prefix) && (!start || k >= start)).sort();
    const out = new Map();
    for (const k of keys.slice(0, limit ?? keys.length)) out.set(k, structuredClone(this.m.get(k)));
    return out;
  }
  async getAlarm() { return this.alarm; }
  async setAlarm(t) { this.alarm = t; }
}

export class FakeWS {
  constructor() { this.sent = []; this.closed = null; this.att = null; this.peer = null; }
  send(m) { if (this.closed) throw new Error('closed'); this.sent.push(m); }
  close(code, reason) { this.closed = { code, reason }; }
  serializeAttachment(a) { this.att = structuredClone(a); }
  deserializeAttachment() { return structuredClone(this.att); }
  msgs() { return this.sent.map((s) => JSON.parse(s)); }
  take() { const m = this.msgs(); this.sent = []; return m; }
}

if (typeof globalThis.WebSocketPair === 'undefined') {
  globalThis.WebSocketPair = function WebSocketPair() { return { 0: new FakeWS(), 1: new FakeWS() }; };
  const R = globalThis.Response;
  globalThis.Response = class extends R {
    constructor(body, init) {
      if (init && init.status === 101) { super(body, { ...init, status: 200 }); this._ws = 101; this.webSocket = init.webSocket; }
      else super(body, init);
    }
    get status() { return this._ws ?? super.status; }
  };
}

function namespace(Cls, env) {
  const objs = new Map();
  return {
    idFromName: (n) => n,
    get: (id) => ({
      fetch: async (req) => {
        let o = objs.get(id);
        if (!o) {
          const ctx = { storage: new MockStorage(), sockets: [], acceptWebSocket(ws) { this.sockets.push(ws); }, getWebSockets() { return this.sockets.filter((s) => !s.closed); } };
          o = new Cls(ctx, env);
          objs.set(id, o);
        }
        return o.fetch(req);
      },
    }),
    objs,
  };
}

export async function makeEnv() {
  const { Space, Directory } = await import('../src/index.js');
  const env = {};
  env.SPACE = namespace(Space, env);
  env.DIR = namespace(Directory, env);
  env.ASSETS = { fetch: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) };
  return env;
}

export const ORIGIN = 'https://halfway.test.workers.dev';
export function req(path, body, headers = {}) {
  return new Request(ORIGIN + path, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4', ...headers }, body: JSON.stringify(body) });
}
