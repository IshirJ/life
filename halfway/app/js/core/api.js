// The API every feature module receives in mount(root, api). See halfway/FEATURE_API.md.
import * as sync from './sync.js';
import * as ui from './ui.js';

export const NICK = { A: 'Muffy', B: 'Guppy' };
export const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

export function makeApi(nav) {
  const offs = [];
  const track = (off) => { offs.push(off); return off; };
  const profileCache = {};

  const api = {
    get me() { return { person: sync.me(), ...profileOf(sync.me()) }; },
    // Names are fixed: Ishir created the space (person A) and calls her Muffy; she (person B) calls him Guppy.
    get partner() { const p = profileOf(sync.partner()); return { person: sync.partner(), ...p, realName: p.name, name: NICK[sync.me()] || p.name }; },
    // Fixed names everywhere: person A is Guppy, person B is Muffy (NICK is keyed by the viewer).
    nameOf: (person) => (person === 'A' ? NICK.B : person === 'B' ? NICK.A : api.partner.name),
    items: {
      list: (type) => sync.list(type),
      put: (type, body, opts) => sync.putItem(type, body, opts),
      remove: (id) => sync.removeItem(id),
      /** cb({item, local, deleted}) for every new item of `type` ('*' for all). */
      on: (type, cb) => track(sync.on('item', (e) => { if (type === '*' || e.item.type === type) cb(e); })),
    },
    fields: {
      get: (k) => sync.field(k),
      set: (k, v) => sync.setField(k, v),
      prefix: (p) => sync.fieldsWithPrefix(p),
      /** cb({k, v, local}) when field k (or any key starting with k if it ends in '*') changes. */
      on: (k, cb) => track(sync.on('field', (e) => { if (k.endsWith('*') ? e.k.startsWith(k.slice(0, -1)) : e.k === k) cb(e); })),
    },
    live: {
      send: (ch, data) => sync.sendLive(ch, data),
      on: (ch, cb) => track(sync.on(`live:${ch}`, cb)),
    },
    presence: {
      partnerOnline: () => sync.partnerOnline(),
      on: (cb) => track(sync.on('presence', () => cb(sync.partnerOnline()))),
      status: () => sync.S.status,
      onStatus: (cb) => track(sync.on('status', cb)),
    },
    files: {
      put: (blob, meta) => sync.putFile(blob, meta),
      url: (f) => sync.fileUrl(f),
      blob: (f) => sync.fileBlob(f),
      on: (cb) => track(sync.on('blob', cb)),
    },
    pairing: {
      paired: () => sync.isPaired(),
      current: () => sync.currentInvite('partner'),
      create: () => sync.createInvite('partner'),
      on: (cb) => { track(sync.on('paired', cb)); track(sync.on('members', cb)); },
    },
    timelock: { seal: sync.tlSeal, open: sync.tlOpen },
    ui,
    nav,
    onCleanup: (fn) => offs.push(fn),
    _destroy: () => { while (offs.length) { try { offs.pop()(); } catch {} } },
  };

  function profileOf(person) { return profileCache[person] || { name: person === sync.me() ? 'You' : 'your person', tz: TZ, sleepFrom: 23, sleepTo: 7 }; }
  api._loadProfiles = async () => {
    for (const p of ['A', 'B']) { const v = await sync.field(`profile.${p}`); if (v) profileCache[p] = v; }
  };
  track(sync.on('field', (e) => { if (e.k.startsWith('profile.')) profileCache[e.k.slice(8)] = e.v; }));
  return api;
}

/** Local time parts for a timezone. */
export function zoned(tz, ts = Date.now()) {
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = TZ; } // a bad partner value can't break the tab
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: false, weekday: 'short', month: 'short', day: 'numeric' });
  const parts = Object.fromEntries(f.formatToParts(new Date(ts)).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  return { hour, minute: Number(parts.minute), weekday: parts.weekday, label: `${String(hour).padStart(2, '0')}:${parts.minute}`, date: `${parts.weekday}, ${parts.month} ${parts.day}` };
}
export function isAsleep(profile, ts = Date.now()) {
  const { hour } = zoned(profile.tz || TZ, ts);
  const a = profile.sleepFrom ?? 23, b = profile.sleepTo ?? 7;
  return a > b ? (hour >= a || hour < b) : (hour >= a && hour < b);
}
