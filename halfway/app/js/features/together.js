// Together tab: a hub of small couple activities that work across time zones.
// Daily question, this or that, tic-tac-toe, date night timer, bucket list, halfway point.
import { ICONS } from '../core/icons.js';
import { QUESTIONS } from './data/questions.js';
import { PAIRS } from './data/thisorthat.js';
import { CITIES } from './data/cities.js';
import { upcoming as upcomingPlans, whenOf } from './plans.js';
import { countUp, flip, leave, enter } from '../core/fx.js';

ICONS.versus = 'M8 4v16|M16 4v16|M4 8l4-4 4 4|M12 16l4 4 4-4';
ICONS.hash = 'M9 4v16|M15 4v16|M4 9h16|M4 15h16';
ICONS.chevron = 'M9 5l7 7-7 7';
ICONS.grip = 'M9 6h.01|M15 6h.01|M9 12h.01|M15 12h.01|M9 18h.01|M15 18h.01';
ICONS.search = 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z|M20 20l-4-4';

// ---------- time ----------
const DAY = 86_400_000;
const EPOCH_DAY = Date.UTC(2026, 0, 1) / DAY;
const utcDay = () => Math.floor(Date.now() / DAY);
const mod = (a, n) => ((a % n) + n) % n;
const todayQ = () => utcDay() - EPOCH_DAY;
const questionFor = (q) => QUESTIONS[mod(q, QUESTIONS.length)];
const utcWeek = () => Math.floor((utcDay() + 3) / 7); // weeks start Monday 00:00 UTC
const msToNextDay = () => (utcDay() + 1) * DAY - Date.now();
const msToNextWeek = () => ((utcWeek() + 1) * 7 - 3) * DAY - Date.now();
function fmtLeft(ms) {
  const m = Math.max(1, Math.ceil(ms / 60_000));
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  return `${d}d ${h % 24}h`;
}
const dayLabel = (q) => new Date((EPOCH_DAY + q) * DAY).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });

// ---------- validation (partner bodies are untrusted) ----------
const isP = (p) => p === 'A' || p === 'B';
const other = (p) => (p === 'A' ? 'B' : 'A');
const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
const isNum = (n, lo, hi) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
const isStr = (s, lo, hi) => typeof s === 'string' && s.length >= lo && s.length <= hi;
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const okItem = (it) => isObj(it) && isP(it.person) && isObj(it.body) && isNum(it.ts, 0, 1e15) && typeof it.id === 'string';

const V = {
  answer: (b) => isInt(b.q, -1000, 100000) && isStr(b.text, 1, 1000) && b.text.trim().length > 0,
  tot: (b) => isInt(b.week, 0, 1e6) && Array.isArray(b.picks) && b.picks.length === 10 && b.picks.every((x) => x === 0 || x === 1),
  ttt: (b) => isStr(b.g, 1, 40) && isInt(b.i, 0, 8) && (b.n === undefined || isInt(b.n, 0, 8)),
  tttnew: (b) => isStr(b.g, 1, 40) && isP(b.first),
  bucket: (b) => isStr(b.text, 1, 140) && b.text.trim().length > 0,
  datenight: (v) => isObj(v) && isNum(v.at, Date.now() - DAY, Date.now() + 15 * 60_000) && isP(v.by) && (v.label === undefined || isStr(v.label, 0, 80)),
  done: (v) => isObj(v) && isP(v.by) && isNum(v.ts, 0, 1e15),
  geo: (v) => isObj(v) && isStr(v.name, 1, 60) && isStr(v.country, 0, 60) && isNum(v.lat, -90, 90) && isNum(v.lon, -180, 180),
};
const byTs = (a, b) => a.ts - b.ts || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
async function validItems(api, type) {
  return (await api.items.list(type)).filter((it) => okItem(it) && V[type](it.body)).sort(byTs);
}

// ---------- data ----------
async function loadAnswers(api) {
  const m = new Map(); // `${q}:${person}` -> item (first answer wins)
  for (const it of await validItems(api, 'answer')) { const k = `${it.body.q}:${it.person}`; if (!m.has(k)) m.set(k, it); }
  return m;
}
async function loadTot(api, week) {
  const out = {};
  for (const it of await validItems(api, 'tot')) if (it.body.week === week && !out[it.person]) out[it.person] = it;
  return out;
}
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** 10 pair indices for a week. Every 12 weeks cycles through all 120 pairs in a fresh order. */
function roundPairs(week) {
  const per = Math.floor(PAIRS.length / 10);
  const r = rng(0x9e37 + Math.floor(week / per) * 7919);
  const idx = PAIRS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  const s = (week % per) * 10;
  return idx.slice(s, s + 10);
}

/** Short stable id from a string (FNV-1a, base36). */
function gid(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
/** Derive a board from ordered moves. Each turn takes the earliest legal move by the right player for that turn number. */
function deriveGame(game, allMoves) {
  const first = game.body.first, g = game.body.g;
  const moves = allMoves.filter((m) => m.body.g === g);
  const cells = Array(9).fill(null);
  const used = new Set();
  let n = 0, winner = null, line = null;
  for (; n < 9; n++) {
    const player = n % 2 === 0 ? first : other(first);
    const m = moves.find((x) => !used.has(x.id) && x.person === player && (x.body.n === undefined || x.body.n === n) && cells[x.body.i] === null);
    if (!m) break;
    used.add(m.id);
    cells[m.body.i] = player;
    const w = LINES.find((l) => l.every((c) => cells[c] === player));
    if (w) { winner = player; line = w; n++; break; }
  }
  const draw = !winner && n === 9;
  const over = !!winner || draw;
  return { g, first, cells, n, winner, line, draw, over, turn: over ? null : (n % 2 === 0 ? first : other(first)) };
}
async function loadTtt(api) {
  const seen = new Set();
  // Both phones can tap Rematch at the same moment: game ids are derived, so the two starts share an id; keep the first.
  const games = (await validItems(api, 'tttnew')).filter((gm) => (seen.has(gm.body.g) ? false : (seen.add(gm.body.g), true)));
  const moves = await validItems(api, 'ttt');
  const all = games.map((gm) => deriveGame(gm, moves));
  return { all, cur: all[all.length - 1] || null };
}

async function loadBucket(api) {
  const items = await validItems(api, 'bucket');
  const raw = await api.fields.prefix('bucket.done.');
  const done = {};
  for (const [k, v] of Object.entries(raw)) if (V.done(v)) done[k.slice(12)] = v;
  const ord = await api.fields.get('bucket.order');
  const order = Array.isArray(ord) && ord.length <= 2000 ? ord.filter((x) => typeof x === 'string' && x.length <= 80) : [];
  return { items, done, order };
}
/** Next date night from the shared calendar (plan items of kind 'date'). */
async function nextDate(api) {
  try { return (await upcomingPlans(api)).find((p) => p.body.kind === 'date' && !p.body.d && p.body.at > Date.now() - 2 * 3600_000) || null; } catch { return null; }
}
function fmtUntil(ms) {
  if (ms <= 0) return 'Now';
  const t = Math.floor(ms / 1000), d = Math.floor(t / 86400), h = Math.floor((t % 86400) / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
  if (d) return `${d}d ${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
  if (h) return `${h}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
  return `${m}m ${String(sec).padStart(2, '0')}s`;
}

async function loadDate(api) {
  const v = await api.fields.get('datenight');
  if (!V.datenight(v)) return null;
  if (Date.now() > v.at + 30_000) return null;
  return v;
}

async function loadGeo(api, person) { const v = await api.fields.get(`geo.${person}`); return V.geo(v) ? v : null; }
/** The city a person picked here, else the one in their profile (when it's in the city list). */
async function geoOf(api, person) {
  const g = await loadGeo(api, person);
  if (g) return g;
  const prof = person === api.me.person ? api.me : api.partner;
  const name = String(prof?.city || '').split(',')[0].trim().toLowerCase();
  const ct = name ? CITIES.find((x) => x.name.toLowerCase() === name) : null;
  return ct ? { name: ct.name, country: ct.country, lat: ct.lat, lon: ct.lon, prof: true } : null;
}

// ---------- geography ----------
const RAD = Math.PI / 180;
const EARTH_KM = 6371.0088;
function haversine(a, b) {
  const p1 = a.lat * RAD, p2 = b.lat * RAD, dp = p2 - p1, dl = (b.lon - a.lon) * RAD;
  const h = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}
function midpoint(a, b) {
  const p1 = a.lat * RAD, p2 = b.lat * RAD, l1 = a.lon * RAD, dl = (b.lon - a.lon) * RAD;
  const bx = Math.cos(p2) * Math.cos(dl), by = Math.cos(p2) * Math.sin(dl);
  const lat = Math.atan2(Math.sin(p1) + Math.sin(p2), Math.sqrt((Math.cos(p1) + bx) ** 2 + by ** 2));
  const lon = l1 + Math.atan2(by, Math.cos(p1) + bx);
  return { lat: lat / RAD, lon: mod(lon / RAD + 540, 360) - 180 };
}
/** Points along the great circle from a to b (spherical linear interpolation). */
function greatCircle(a, b, steps = 64) {
  const v = (p) => [Math.cos(p.lat * RAD) * Math.cos(p.lon * RAD), Math.cos(p.lat * RAD) * Math.sin(p.lon * RAD), Math.sin(p.lat * RAD)];
  const A = v(a), B = v(b);
  const d = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
  const out = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s1 = d < 1e-9 ? 1 - t : Math.sin((1 - t) * d) / Math.sin(d), s2 = d < 1e-9 ? t : Math.sin(t * d) / Math.sin(d);
    const x = s1 * A[0] + s2 * B[0], y = s1 * A[1] + s2 * B[1], z = s1 * A[2] + s2 * B[2];
    out.push({ lat: Math.atan2(z, Math.hypot(x, y)) / RAD, lon: Math.atan2(y, x) / RAD });
  }
  for (let i = 1; i < out.length; i++) { // unwrap across the antimeridian so the path stays continuous
    while (out[i].lon - out[i - 1].lon > 180) out[i].lon -= 360;
    while (out[i].lon - out[i - 1].lon < -180) out[i].lon += 360;
  }
  return out;
}
// Rough boxes, smallest first. Only used when no listed city is within 300 km.
const SEAS = [
  ['the Persian Gulf', 24, 30.5, 48, 56.4], ['the Gulf of Oman', 22.5, 26, 56.4, 61], ['the Red Sea', 12.5, 28, 32.5, 43.5],
  ['the Black Sea', 40.9, 46.6, 27.6, 41.7], ['the Caspian Sea', 36.6, 47, 46.8, 54.8], ['the Aegean Sea', 35.2, 40.9, 22.6, 27.8],
  ['the Adriatic Sea', 40.2, 45.7, 12.3, 19.6], ['the Tyrrhenian Sea', 37.8, 43, 9.5, 15.8], ['the Baltic Sea', 53.8, 65.8, 10, 30],
  ['the North Sea', 51, 61, -3.5, 8.5], ['the Bay of Biscay', 43.4, 47.8, -9.5, -1.3], ['the Mediterranean Sea', 31.5, 44, -5.5, 36],
  ['the Gulf of Mexico', 18.5, 30.3, -97.5, -81], ['the Caribbean Sea', 9.5, 21.5, -87.5, -61], ['the Arabian Sea', 1, 24.5, 51, 73.5],
  ['the Bay of Bengal', 5, 22, 80.5, 94.5], ['the South China Sea', 0, 22.5, 103, 120.5], ['the Sea of Japan', 34, 51, 128, 141.5],
  ['the Tasman Sea', -47, -29, 148, 172], ['the Arctic Ocean', 75, 90, -180, 180], ['the Southern Ocean', -90, -60, -180, 180],
  ['the North Atlantic', 0, 70, -75, -10], ['the South Atlantic', -60, 0, -55, 12], ['the Indian Ocean', -60, 10, 40, 115],
  ['the Pacific Ocean', -60, 55, 125, 180], ['the Pacific Ocean', -60, 20, -180, -82], ['the Pacific Ocean', 20, 60, -180, -126],
];
function describePlace(p) {
  let best = null, bd = Infinity;
  for (const c of CITIES) { const d = haversine(p, c); if (d < bd) { bd = d; best = c; } }
  if (bd <= 300) return { text: bd < 30 ? `Right by ${best.name}` : `Near ${best.name}, ${best.country}`, sub: `${Math.round(bd)} km from ${best.name}` };
  const sea = SEAS.find(([, a, b, c, d]) => p.lat >= a && p.lat <= b && p.lon >= c && p.lon <= d);
  if (sea) return { text: `Over ${sea[0]}`, sub: `Nearest listed city: ${best.name}, ${Math.round(bd).toLocaleString()} km` };
  return { text: `Somewhere quiet`, sub: `Nearest listed city: ${best.name}, ${Math.round(bd).toLocaleString()} km` };
}
const fmtCoord = (p) => `${Math.abs(p.lat).toFixed(2)}° ${p.lat >= 0 ? 'N' : 'S'}, ${Math.abs(p.lon).toFixed(2)}° ${p.lon >= 0 ? 'E' : 'W'}`;

// ---------- SVG ----------
const NS = 'http://www.w3.org/2000/svg';
function s(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, String(v));
  for (const c of kids.flat()) if (c != null) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
  return n;
}
const MARK = {
  A: ['M29 31 Q50 51 71 71', 'M71 29 Q49 51 30 72'], // X, slightly hand-drawn
  B: ['M51 25 C67 24 76 37 75 51 C74 66 62 76 49 75 C35 74 25 63 26 49 C27 36 37 26 53 27'], // O, not quite closed
};
function markSvg(person, mine) {
  return s('svg', { viewBox: '0 0 100 100', class: `tg-mark ${mine ? 'mine' : 'theirs'}`, 'aria-hidden': 'true' }, MARK[person].map((d) => s('path', { d })));
}

// ---------- module ----------
export default {
  async mount(root, api) {
    const { el, clear, icon } = api.ui;
    root.classList.add('tg');
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/together.css' }));
    let alive = true;
    const timers = [];
    const every = (fn, ms) => { const t = setInterval(() => { if (alive) fn(); }, ms); timers.push(t); return t; };
    const debounce = (fn, ms = 60) => { let t; return () => { clearTimeout(t); t = setTimeout(() => { if (alive) fn(); }, ms); }; };
    const me = api.me.person, them = api.partner.person;
    const P = () => api.nameOf(them);
    const nameOf = (p) => (p === me ? 'You' : P());
    const ctx = { root, api, el, clear, icon, every, debounce, me, them, P, nameOf, alive: () => alive };

    const sub = VIEWS[api.sub] ? api.sub : null;
    try { await (sub ? VIEWS[sub](ctx) : hub(ctx)); } catch (e) { console.warn(e); }
    return { unmount() { alive = false; timers.forEach(clearInterval); } };
  },
};

function subHead(c, title, right) {
  const { el, icon, api } = c;
  // One pattern for every pushed screen: back on its own row (actions right), title below.
  const f = document.createDocumentFragment();
  f.append(
    el('div.screen-head.sub-head', {}, el('button.icon-btn', { onclick: () => api.nav('together'), 'aria-label': 'Back to Together' }, icon('back')), right || el('span')),
    el('h1.screen-title', { text: title }));
  return f;
}

// ---------- hub ----------
const ENTRIES = [
  { id: 'calendar', title: 'Our calendar' },
  { id: 'quiz', title: 'Our quiz' },
  { id: 'daily', title: 'Daily question' },
  { id: 'tot', title: 'This or that' },
  { id: 'ttt', title: 'Tic-tac-toe' },
  { id: 'date', title: 'Date night' },
  { id: 'bucket', title: 'Bucket list' },
  { id: 'geo', title: 'Halfway point' },
];

async function hub(c) {
  const { root, api, el, P, me, them } = c;
  root.appendChild(el('div.screen-head', {}, el('h1.screen-title', { text: 'Together' })));
  const dn = el('button.tg-dn', { hidden: true, 'aria-label': 'Open date night' });
  const rows = {};
  const list = el('nav.tg-hub', { 'aria-label': 'Activities' }, ENTRIES.map((e) => {
    const status = el('span.tg-status', { text: '\u00a0' });
    const row = el('button.tg-entry', { onclick: () => (e.id === 'quiz' ? api.nav('quiz') : e.id === 'calendar' ? api.nav('plans') : api.nav('together', e.id)), dataset: { id: e.id } },
      el('span.tg-entry-name', { text: e.title }),
      status,
      arrow());
    rows[e.id] = { row, status };
    return row;
  }));
  root.append(dn, list);

  const set = (id, text, due = false) => { rows[id].status.textContent = text; rows[id].row.classList.toggle('due', due); };
  let dnVal = null;
  async function refresh() {
    let plans = [];
    try { plans = await upcomingPlans(api); } catch {}
    const np = plans[0];
    set('calendar', np ? `Next: ${np.body.title}, ${whenOf(np.body, api.me.tz)}` : 'Nothing planned yet');

    let quiz = [];
    try { quiz = (await api.items.list('quiz')).filter((it) => isObj(it) && isP(it.person)); } catch {}
    const qMine = quiz.filter((it) => it.person === me).length, qThem = quiz.length - qMine;
    if (qThem) set('quiz', `${P()} answered ${qThem}`, qThem > qMine);
    else if (qMine) set('quiz', `You answered ${qMine}`);
    else set('quiz', 'Not started');

    const q = todayQ();
    const ans = await loadAnswers(api);
    const a = ans.get(`${q}:${me}`), b = ans.get(`${q}:${them}`);
    if (a && b) set('daily', 'You both answered');
    else if (b) set('daily', `${P()} answered, your turn`, true);
    else if (a) set('daily', `Waiting for ${P()}`);
    else set('daily', questionFor(q));

    const week = utcWeek();
    const tot = await loadTot(api, week);
    if (tot[me] && tot[them]) set('tot', `You matched on ${tot[me].body.picks.filter((x, i) => x === tot[them].body.picks[i]).length} of 10`);
    else if (tot[them]) set('tot', `${P()} finished, your turn`, true);
    else if (tot[me]) set('tot', `Waiting for ${P()}`);
    else set('tot', 'New round of 10 this week');

    const { cur } = await loadTtt(api);
    if (!cur) set('ttt', 'Start a game');
    else if (cur.winner) set('ttt', cur.winner === me ? 'You won. Rematch?' : `${P()} won. Rematch?`);
    else if (cur.draw) set('ttt', 'Draw. Rematch?');
    else if (cur.turn === me) set('ttt', 'Your move', true);
    else set('ttt', `Waiting for ${P()}`);

    dnVal = await loadDate(api);
    const nd = plans.find((p) => p.body.kind === 'date' && !p.body.d && p.body.at > Date.now() - 2 * 3600_000);
    set('date', dnVal ? 'Counting down now' : nd ? `${nd.body.title}, ${nd.body.at > Date.now() ? `in ${fmtLeft(nd.body.at - Date.now())}` : 'now'}` : 'Plan one, or press play together');

    const bk = await loadBucket(api);
    const nDone = bk.items.filter((it) => bk.done[it.id]).length;
    set('bucket', bk.items.length ? `${bk.items.length - nDone} to do, ${nDone} done` : 'Add the first thing');

    const ga = await geoOf(api, me), gb = await geoOf(api, them);
    if (ga && gb) set('geo', `${Math.round(haversine(ga, gb)).toLocaleString()} km apart`);
    else set('geo', ga ? `Waiting for ${P()}'s city` : 'Choose your city');
    tickDn();
  }

  // Date night countdown on the hub too, so both screens see it wherever they are.
  const dnNum = el('span.tg-dn-num.num');
  const dnLabel = el('span.tg-dn-label');
  dn.append(el('span.kicker', { text: 'Date night' }), dnNum, dnLabel);
  dn.addEventListener('click', () => api.nav('together', 'date'));
  function tickDn() {
    if (!dnVal || Date.now() > dnVal.at + 30_000) { dn.hidden = true; return; }
    dn.hidden = false;
    const left = dnVal.at - Date.now();
    dnNum.textContent = left > 0 ? fmtCountdown(left) : 'Press play now';
    dn.classList.toggle('zero', left <= 0);
    dnLabel.textContent = dnVal.label || '';
  }
  c.every(tickDn, 200);
  const later = c.debounce(refresh);
  api.items.on('*', later);
  api.fields.on('datenight', later);
  api.fields.on('geo.*', later);
  api.fields.on('bucket.done.*', later);
  c.every(later, 60_000);
  await refresh();
}

/** A small hand-drawn arrow, ink. */
function arrow() {
  return s('svg', { viewBox: '0 0 32 16', class: 'tg-arrow', 'aria-hidden': 'true' },
    s('path', { d: 'M2 8.5 C10 7.6 18 8.4 28 8' }), s('path', { d: 'M22.5 3 L28.5 8 L22.8 13.2' }));
}
/** Little ceramic vase, a line drawing for empty states. */
function vase() {
  return s('svg', { viewBox: '0 0 64 64', class: 'tg-vase', 'aria-hidden': 'true' },
    s('path', { d: 'M25 7 H39' }),
    s('path', { d: 'M27.5 7 C27.5 13 26.5 15 23.5 18.5 C18 24.5 15 30 15 37.5 C15 49 22.5 57 32 57 C41.5 57 49 49 49 37.5 C49 30 46 24.5 40.5 18.5 C37.5 15 36.5 13 36.5 7' }),
    s('path', { d: 'M16.5 32 C26 35.5 38 35.5 47.5 32' }),
    s('path', { d: 'M18 42 C27 45 37 45 46 42', class: 'soft' }));
}

function fmtCountdown(ms) {
  const t = Math.ceil(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

// ---------- 1. daily question ----------
async function daily(c) {
  const { root, api, el, clear, me, them, P } = c;
  const q = todayQ();
  const nextIn = el('span.cap');
  root.appendChild(subHead(c, 'Daily question'));
  const qCard = el('div.tg-qcard', {},
    el('div.row.between', {}, el('span.kicker', { text: `${dayLabel(q)} · No. ${mod(q, 365) + 1}` }), nextIn),
    el('p.tg-question', { text: questionFor(q) }));
  const body = el('div.stack');
  const past = el('div.stack');
  root.append(el('div.stack', {}, qCard, body, past));

  const ta = el('textarea.textarea', { maxlength: 1000, placeholder: 'Your answer', rows: 4, 'aria-label': 'Your answer' });
  const count = el('span.cap', { text: '0 / 1000' });
  ta.addEventListener('input', () => { count.textContent = `${ta.value.length} / 1000`; });
  const send = el('button.btn.primary', {}, 'Answer');
  send.addEventListener('click', async () => {
    const text = ta.value.trim().slice(0, 1000);
    if (!text) { api.ui.toast('Write an answer first', { error: true }); return; }
    send.disabled = true;
    try { await api.items.put('answer', { q, text }); api.ui.haptic(); ta.value = ''; } catch (e) { api.ui.toast(e.message, { error: true }); }
    send.disabled = false;
  });

  const ansBlock = (person, text, label) => el(`div.tg-ans.${person === me ? 'me' : 'them'}`, {}, el('div.cap', { text: label }), el('p', { text }));

  async function render() {
    const ans = await loadAnswers(api);
    const mine = ans.get(`${q}:${me}`), theirs = ans.get(`${q}:${them}`);
    const hadFocus = document.activeElement === ta;
    clear(body);
    if (!mine) {
      body.append(
        el('div.stack.tg-write', {}, ta, el('div.row.between', {}, count, send)),
        el('div.tg-wait', {}, el(`span.dot${theirs ? '.on' : ''}`), el('span', { text: theirs ? `${P()} answered. Answer to see theirs.` : `${P()} hasn't answered yet` })));
      if (hadFocus) ta.focus();
    } else {
      body.append(el('div.stack.tg-answers', {},
        ansBlock(me, mine.body.text, 'You'),
        theirs ? ansBlock(them, theirs.body.text, P()) : el('div.tg-wait', {}, el('span.dot'), el('span', { text: `Waiting for ${P()}` }))));
    }
    clear(past);
    const rows = [];
    for (let d = q - 1; d >= q - 30; d--) {
      const a = ans.get(`${d}:${me}`), b = ans.get(`${d}:${them}`);
      if (!a && !b) continue;
      rows.push(el('div.stack.tg-past', {},
        el('div.kicker', { text: dayLabel(d) }),
        el('p.tg-past-q', { text: questionFor(d) }),
        a ? ansBlock(me, a.body.text, 'You') : el('div.cap.faint', { text: 'You skipped this one' }),
        b ? ansBlock(them, b.body.text, P()) : el('div.cap.faint', { text: `${P()} skipped this one` })));
    }
    if (rows.length) past.append(el('div.tg-section.kicker', { text: 'Earlier' }), ...rows);
  }
  const tick = () => {
    nextIn.textContent = `New question in ${fmtLeft(msToNextDay())}`;
    if (todayQ() !== q) api.nav('together', 'daily');
  };
  tick();
  c.every(tick, 30_000);
  const later = c.debounce(render);
  api.items.on('answer', later);
  await render();
}

// ---------- 2. this or that ----------
async function tot(c) {
  const { root, api, el, clear, me, them, P } = c;
  const week = utcWeek();
  const pairs = roundPairs(week);
  const key = `hw.tot.${week}`;
  let picks = [];
  try { const saved = JSON.parse(localStorage.getItem(key) || '[]'); if (Array.isArray(saved) && saved.every((x) => x === 0 || x === 1)) picks = saved.slice(0, 10); } catch {}
  const nextIn = el('span.cap');
  root.appendChild(subHead(c, 'This or that'));
  const body = el('div.stack');
  root.appendChild(body);
  let saving = false;
  let shownScore = 0;

  async function choose(x) {
    if (saving || picks.length >= 10) return;
    api.ui.haptic();
    picks.push(x);
    try { localStorage.setItem(key, JSON.stringify(picks)); } catch {}
    if (picks.length === 10) {
      saving = true;
      try { await api.items.put('tot', { week, picks: picks.slice() }, { notice: 'finished this week\'s this or that' }); localStorage.removeItem(key); } catch (e) { api.ui.toast(e.message, { error: true }); picks.pop(); }
      saving = false;
    }
    render();
  }

  async function render() {
    const t = await loadTot(api, week);
    const mine = t[me], theirs = t[them];
    clear(body);
    body.appendChild(el('div.row.between', {}, el('span.kicker', { text: 'This week' }), nextIn));
    if (!mine && picks.length < 10) {
      const i = picks.length;
      const [l, r] = PAIRS[pairs[i]];
      body.append(
        el('div.tg-progress', { 'aria-label': `${i + 1} of 10` }, Array.from({ length: 10 }, (_, k) => el(`span${k < i ? '.done' : k === i ? '.cur' : ''}`))),
        el('div.tg-pair', {},
          el('div.tg-pair-n.num', { text: `${i + 1}` }, el('span', { text: ' / 10' })),
          el('button.tg-opt.a', { onclick: () => choose(0) }, l),
          el('div.tg-or', { text: 'or' }),
          el('button.tg-opt.b', { onclick: () => choose(1) }, r)),
        theirs ? el('div.tg-wait', {}, el('span.dot.on'), el('span', { text: `${P()} finished. Your turn.` })) : null,
        el('div', { hidden: i === 0 }, el('button.btn.ghost.sm', { onclick: () => { picks.pop(); try { localStorage.setItem(key, JSON.stringify(picks)); } catch {} render(); } }, api.ui.icon('undo', 'sm'), 'Back one')));
      return;
    }
    const my = mine ? mine.body.picks : picks;
    if (!theirs) {
      body.append(el('div.tg-score', {},
        el('div.title-serif', { text: mine ? 'Done' : 'Saving' }),
        el('div.tg-wait', {}, el('span.dot'), el('span', { text: `Waiting for ${P()} to finish` }))));
      body.append(resultList(my, null));
      return;
    }
    const th = theirs.body.picks;
    const n = my.filter((x, k) => x === th[k]).length;
    const scoreN = el('span', { text: String(shownScore) });
    requestAnimationFrame(() => countUp(scoreN, n, { ms: 900 }));
    shownScore = n;
    body.append(el('div.tg-score', { 'aria-label': `You matched on ${n} of 10` },
      el('div.tg-score-n.num', {}, scoreN, el('span.tg-of', { text: '/10' })),
      el('div.tg-quip', { text: n >= 8 ? 'Practically the same person.' : n >= 5 ? 'Enough in common, enough to argue about.' : 'Opposites, apparently.' })));
    body.append(resultList(my, th));
  }
  function resultList(my, th) {
    return el('div.tg-reslist', {}, el('div.tg-section.kicker', { text: th ? 'Every pair' : 'Your picks' }), pairs.map((pi, k) => {
      const opt = (x) => el(`div.tg-res-opt${my[k] === x ? '.me' : ''}${th && th[k] === x ? '.them' : ''}`, {},
        el('span', { text: PAIRS[pi][x] }),
        el('span.tg-who', {}, my[k] === x ? el('span.tg-tag.me', { text: 'You' }) : null, th && th[k] === x ? el('span.tg-tag.them', { text: P() }) : null));
      const matched = th && my[k] === th[k];
      return el(`div.tg-res${matched ? '.match' : ''}`, {}, opt(0), el('span.tg-res-or', { text: 'or' }), opt(1));
    }));
  }
  const tick = () => { nextIn.textContent = `Next round in ${fmtLeft(msToNextWeek())}`; if (utcWeek() !== week) api.nav('together', 'tot'); };
  tick();
  c.every(tick, 60_000);
  api.items.on('tot', c.debounce(render));
  await render();
}

// ---------- 3. tic-tac-toe ----------
async function ttt(c) {
  const { root, api, el, clear, me, them, P } = c;
  root.appendChild(subHead(c, 'Tic-tac-toe'));
  const scW = el('b.num', { text: '0' }), scL = el('b.num', { text: '0' }), scD = el('b.num', { text: '0' });
  const scDraw = el('span.tg-sc', { hidden: true }, 'Draws ', scD);
  const score = el('div.tg-scoreline', {}, el('span.tg-sc.me', {}, 'You ', scW), el('span.tg-sc.them', {}, `${P()} `, scL), scDraw);
  const status = el('div.tg-ttt-status');
  const board = el('div.tg-board', { role: 'grid', 'aria-label': 'Board' });
  const lineSvg = s('svg', { class: 'tg-winline', viewBox: '0 0 300 300', 'aria-hidden': 'true' });
  const actions = el('div.stack');
  const grid = s('svg', { class: 'tg-grid', viewBox: '0 0 300 300', 'aria-hidden': 'true' },
    ['M100 14 C98.5 100 102.5 200 100.5 287', 'M199.5 12 C201.5 110 197.5 192 199 289', 'M13 101 C110 98 190 103.5 288 99.5', 'M11 199.5 C100 202 212 197 290 200.5'].map((d) => s('path', { d })));
  root.append(el('div.tg-ttt', {}, status, el('div.paper.tg-sheet', {}, el('div.tg-board-wrap', {}, grid, board, lineSvg)), score, actions));
  const cellBtns = Array.from({ length: 9 }, (_, i) => {
    const b = el('button.tg-cell', { 'aria-label': `Cell ${i + 1}`, onclick: () => play(i) });
    board.appendChild(b);
    return b;
  });
  let state = null;
  let busy = false;

  // The next game's id comes from the one before it, so if both phones tap Rematch at once they start the same game.
  let starting = false;
  async function newGame(first, from, why = 'r') {
    if (starting) return;
    starting = true;
    const g = from ? `${why}${gid(from.g + why)}` : 'g1';
    try { await api.items.put('tttnew', { g, first }, { notice: 'started a game of tic-tac-toe' }); api.ui.haptic(); }
    catch (e) { api.ui.toast(e.message, { error: true }); }
    finally { starting = false; }
  }
  async function play(i) {
    if (busy || !state || state.over || state.turn !== me || state.cells[i]) return;
    busy = true;
    try { await api.items.put('ttt', { g: state.g, i, n: state.n }, { notice: 'made a move' }); api.ui.haptic(); } catch (e) { api.ui.toast(e.message, { error: true }); }
    busy = false;
  }

  async function render() {
    const { all, cur } = await loadTtt(api);
    state = cur;
    let w = 0, l = 0, d = 0;
    for (const gm of all) { if (gm.winner === me) w++; else if (gm.winner) l++; else if (gm.draw) d++; }
    countUp(scW, w); countUp(scL, l); countUp(scD, d);
    scDraw.hidden = !d;
    clear(actions);
    clear(lineSvg);
    if (!cur) {
      cellBtns.forEach((b) => { clear(b); b.className = 'tg-cell'; b.disabled = true; });
      status.textContent = 'No game yet';
      actions.append(el('button.btn.primary.block', { onclick: () => newGame(me, all[all.length - 1] || null, 'n') }, 'Start a game'));
      return;
    }
    cur.cells.forEach((p, i) => {
      const b = cellBtns[i];
      const had = b.dataset.p || '';
      if (had !== (p || '')) { clear(b); if (p) b.appendChild(markSvg(p, p === me)); b.dataset.p = p || ''; }
      b.className = `tg-cell${cur.line && cur.line.includes(i) ? ' win' : ''}${cur.line && !cur.line.includes(i) ? ' dim' : ''}`;
      b.disabled = cur.over || cur.turn !== me || !!p;
      b.setAttribute('aria-label', `Cell ${i + 1}${p ? `, ${p === me ? 'yours' : `${P()}'s`}` : ''}`);
    });
    if (cur.line) {
      const ctr = (k) => [50 + (k % 3) * 100, 50 + Math.floor(k / 3) * 100];
      const [x1, y1] = ctr(cur.line[0]), [x2, y2] = ctr(cur.line[2]);
      const ex = (x2 - x1) * 0.12, ey = (y2 - y1) * 0.12;
      lineSvg.appendChild(s('line', { x1: x1 - ex, y1: y1 - ey, x2: x2 + ex, y2: y2 + ey, class: cur.winner === me ? 'mine' : 'theirs' }));
    }
    if (cur.winner) status.textContent = cur.winner === me ? 'You won' : `${P()} won`;
    else if (cur.draw) status.textContent = 'Draw';
    else status.textContent = cur.turn === me ? 'Your move' : `Waiting for ${P()}`;
    status.classList.toggle('due', !cur.over && cur.turn === me);
    if (cur.over) actions.append(el('button.btn.primary.block', { onclick: () => newGame(other(cur.first), cur) }, 'Rematch'), el('p.cap.center', { text: `${other(cur.first) === me ? 'You go' : `${P()} goes`} first next` }));
    else actions.append(el('button.btn.ghost.block.sm', { onclick: async () => { if (await api.ui.confirm('Start over?', 'This game will be left unfinished.', 'Start over')) newGame(other(cur.first), cur, 's'); } }, 'Start over'));
  }
  api.items.on('ttt', c.debounce(render, 30));
  api.items.on('tttnew', c.debounce(render, 30));
  await render();
}

// ---------- 4. date night timer ----------
async function date(c) {
  const { root, api, el, clear, me, P } = c;
  root.appendChild(subHead(c, 'Date night'));
  const body = el('div.stack');
  const planBox = el('section.tg-plan', { 'aria-label': 'Next date night' });
  root.append(planBox, el('h2.tg-section.kicker.tg-sync-h', { text: 'Press play together' }), body);

  // ----- the next date night, from the shared calendar -----
  let plan = null;
  // One primary at a time: with nothing planned, "Plan a date night" leads; once there's a plan, "Start countdown" does.
  const startBtn = el('button.btn.block', { onclick: () => start() }, api.ui.icon('play', 'sm'), 'Start countdown');
  const syncPrimary = () => startBtn.classList.toggle('primary', !!plan);
  const planCount = el('div.tg-plan-count.num');
  function planSheet(old) {
    const pad = (n) => String(n).padStart(2, '0');
    const base = old ? new Date(old.body.at) : (() => { const d = new Date(Date.now() + DAY); d.setHours(20, 0, 0, 0); return d; })();
    const title = el('input.input', { placeholder: 'Dinner over video', maxlength: 60, value: old ? old.body.title : '', 'aria-label': 'What' });
    const day = el('input.input', { type: 'date', value: `${base.getFullYear()}-${pad(base.getMonth() + 1)}-${pad(base.getDate())}`, 'aria-label': 'Day' });
    const time = el('input.input', { type: 'time', value: `${pad(base.getHours())}:${pad(base.getMinutes())}`, 'aria-label': 'Time' });
    api.ui.sheet(old ? 'Change date night' : 'Plan a date night', (close) => el('div.stack.tg-plan-form', {},
      title, el('div.row.tg-plan-when', {}, day, time),
      el('p.cap', { text: `Use your own time. ${P()} sees it in their time.` }),
      el('button.btn.primary.block', { onclick: async (ev) => {
        const t = title.value.trim().slice(0, 60) || 'Date night';
        const at = new Date(`${day.value}T${time.value}`).getTime();
        if (!Number.isFinite(at)) { api.ui.toast('Pick a day and a time', { error: true }); return; }
        if (at < Date.now()) { api.ui.toast('Pick a time that hasn\u2019t passed', { error: true }); return; }
        ev.currentTarget.disabled = true;
        try {
          if (old && old.person === me) await api.items.remove(old.id);
          const nice = new Date(at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
          await api.items.put('plan', { title: t, kind: 'date', at }, { notice: `planned a date night: ${t}, ${nice}`, url: 'together/date' });
          api.ui.haptic(); close();
        } catch (e) { api.ui.toast(e.message, { error: true }); ev.currentTarget.disabled = false; }
      } }, old ? 'Save' : 'Plan it'),
      old && old.person === me ? el('button.btn.ghost.block.danger', { onclick: async () => { close(); await api.items.remove(old.id); } }, 'Remove') : null));
  }
  async function renderPlan() {
    plan = await nextDate(api);
    clear(planBox);
    if (!plan) {
      planBox.append(el('div.kicker', { text: 'Next date night' }), el('p.tg-plan-none', { text: 'Nothing planned yet' }),
        el('button.btn.primary', { onclick: () => planSheet(null) }, api.ui.icon('calendar', 'sm'), 'Plan a date night'));
      planBox.classList.remove('has');
      syncPrimary();
      return;
    }
    planBox.classList.add('has');
    const mine = plan.person === me;
    planBox.append(
      el('div.kicker', { text: 'Next date night' }),
      el('div.tg-plan-title', { text: plan.body.title }),
      el('div.cap', { text: `${whenOf(plan.body, api.me.tz)} for you · ${whenOf(plan.body, api.partner.tz)} for ${P()}` }),
      planCount,
      el('div.row.tg-plan-acts', {},
        mine ? el('button.btn.sm', { onclick: () => planSheet(plan) }, api.ui.icon('pen', 'sm'), 'Change') : el('button.btn.sm', { onclick: () => api.nav('plans') }, api.ui.icon('calendar', 'sm'), 'Open calendar')));
    syncPrimary();
    planTick();
  }
  function planTick() { if (plan) { const t = fmtUntil(plan.body.at - Date.now()); if (planCount.textContent !== t) planCount.textContent = t; } }
  c.every(planTick, 1000);
  api.items.on('plan', c.debounce(renderPlan));
  await renderPlan();
  const label = el('input.input', { placeholder: 'Past Lives, episode 3', maxlength: 80, 'aria-label': 'What are you watching' });
  const delays = [[10_000, '10 s'], [30_000, '30 s'], [60_000, '1 min']];
  let delay = 10_000;
  const seg = el('div.seg', { role: 'radiogroup' }, delays.map(([ms, t]) => el(`button${ms === delay ? '.on' : ''}`, { role: 'radio', 'aria-checked': String(ms === delay), onclick: (e) => { delay = ms; const idle = body.querySelector('.tg-dn-idle'); if (idle) idle.firstChild.textContent = `${ms / 1000}`; for (const b of seg.children) { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', String(b === e.currentTarget)); } } }, t)));
  let val = null, shownAt = null, clearing = false;
  const num = el('div.tg-count.mono-num');
  const sub = el('div.cap');

  async function render() {
    val = await loadDate(api);
    clear(body);
    shownAt = val ? val.at : null;
    if (!val) {
      body.append(
        el('div.tg-dn-idle.num', { 'aria-hidden': 'true' }, `${delay / 1000}`, el('span', { text: 's' })),
        el('div.stack.tg-dn-form', {},
          el('label.kicker', { text: 'Watching' }), label,
          el('label.kicker', { text: 'Count down from' }), seg,
          startBtn),
        el('div.tg-wait', {}, el(`span.dot${api.presence.partnerOnline() ? '.on' : ''}`), el('span', { text: api.presence.partnerOnline() ? `${P()} has the app open` : `${P()} sees it when they open Halfway` })));
      return;
    }
    body.append(el('div.tg-dn-face', {},
      el('div.kicker', { text: val.by === me ? 'You started it' : `${P()} started it` }),
      val.label ? el('div.tg-dn-label', { text: val.label }) : null,
      num, sub),
    el('button.btn.ghost.block', { onclick: () => api.fields.set('datenight', null) }, 'Cancel'));
    tick();
  }
  async function start() {
    const v = { at: Date.now() + delay, by: me, label: label.value.trim().slice(0, 80) };
    await api.fields.set('datenight', v);
    api.ui.haptic();
  }
  function tick() {
    if (!val) return;
    const left = val.at - Date.now();
    if (left > 0) { num.textContent = fmtCountdown(left); num.classList.remove('zero'); sub.textContent = 'Get ready'; }
    else { num.textContent = 'Press play now'; num.classList.add('zero'); sub.textContent = `Clears in ${Math.max(0, Math.ceil((val.at + 30_000 - Date.now()) / 1000))} s`; }
    if (Date.now() > val.at + 30_000 && !clearing) {
      clearing = true;
      const at = val.at;
      api.fields.get('datenight').then((cur) => (cur && cur.at === at ? api.fields.set('datenight', null) : null)).finally(() => { clearing = false; render(); });
    }
  }
  c.every(tick, 100);
  api.fields.on('datenight', c.debounce(render, 20));
  await render();
}

// ---------- 5. bucket list ----------
async function bucket(c) {
  const { root, api, el, clear, me, P, nameOf } = c;
  root.appendChild(subHead(c, 'Bucket list'));
  const input = el('input.input', { placeholder: 'Somewhere to go, something to try', maxlength: 140, 'aria-label': 'New bucket list item', enterkeyhint: 'done' });
  const add = el('button.icon-btn.tg-add', { 'aria-label': 'Add' }, api.ui.icon('plus'));
  const doAdd = async () => {
    const text = input.value.trim().slice(0, 140);
    if (!text) return;
    add.disabled = true;
    try { await api.items.put('bucket', { text }); input.value = ''; api.ui.haptic(); } catch (e) { api.ui.toast(e.message, { error: true }); }
    add.disabled = false;
  };
  add.addEventListener('click', doAdd);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doAdd(); } });
  const body = el('div.stack');
  root.append(el('div.stack', {}, el('div.row.tg-addrow', {}, input, add), body));
  const vaseEmpty = () => el('div.tg-empty', {}, vase(), el('p', { text: 'Nothing yet' }));
  const hidden = new Set();
  const sheet = el('div.paper.tg-list');
  let order = [];
  let dragging = false, pending = false;

  async function render() {
    if (dragging) { pending = true; return; }
    const { items, done, order: ord } = await loadBucket(api);
    order = ord;
    const vis = items.filter((it) => !hidden.has(it.id));
    const pos = new Map(order.map((id, i) => [id, i]));
    // Hand-ordered rows keep their place; anything not ordered yet sits on top, newest first.
    const todo = vis.filter((it) => !done[it.id]).sort((a, b) => {
      const pa = pos.has(a.id) ? pos.get(a.id) : -1, pb = pos.has(b.id) ? pos.get(b.id) : -1;
      if (pa < 0 && pb < 0) return b.ts - a.ts;
      return pa - pb;
    });
    const fin = vis.filter((it) => done[it.id]).sort((a, b) => done[b.id].ts - done[a.id].ts);
    if (!vis.length) { clear(body).appendChild(vaseEmpty()); return; }
    if (sheet.parentNode !== body) clear(body).appendChild(sheet);
    const row = (it) => {
      const d = done[it.id];
      const meta = d ? `Done by ${nameOf(d.by).replace('You', 'you')}, ${api.ui.fmtDate(d.ts)}` : `Added by ${nameOf(it.person).replace('You', 'you')}`;
      const grip = d ? null : el('button.icon-btn.plain.tg-grip', { 'aria-label': `Move ${it.body.text}`, title: 'Drag to reorder' }, api.ui.icon('grip', 'sm'));
      const node = el(`div.tg-bk${d ? '.done' : ''}`, { dataset: { id: it.id, key: it.id } },
        el('button.tg-check', { 'aria-label': d ? 'Mark not done' : 'Mark done', 'aria-pressed': String(!!d), onclick: () => toggle(it, d) }, d ? api.ui.icon('check', 'sm') : null),
        el('div.tg-bk-txt', {}, el('div', { text: it.body.text }), el('div.cap', { text: meta })),
        grip,
        el('button.icon-btn.plain.tg-del', { 'aria-label': 'Delete', onclick: () => del(it, node) }, api.ui.icon('trash', 'sm')));
      if (grip) grip.addEventListener('pointerdown', (e) => startDrag(e, node));
      return node;
    };
    const after = flip(sheet);
    const nTodo = el('span.num.tg-list-n', { text: String(todo.length) });
    sheet.replaceChildren(
      el('div.tg-list-head', { dataset: { key: 'h-todo' } }, el('span.kicker', { text: 'To do' }), nTodo),
      ...(todo.length ? todo.map(row) : [el('p.cap.tg-list-none', { text: 'All done. Add the next one.', dataset: { key: 'none' } })]),
      ...(fin.length ? [el('div.tg-list-head', { dataset: { key: 'h-done' } }, el('span.kicker', { text: 'Done' }), el('span.num.tg-list-n', { text: String(fin.length) })), ...fin.map(row)] : []));
    after();
  }
  async function toggle(it, d) {
    api.ui.haptic();
    await api.fields.set(`bucket.done.${it.id}`, d ? null : { by: me, ts: Date.now() });
  }
  async function del(it, node) {
    await leave(node);
    hidden.add(it.id);
    await render();
    api.ui.withUndo('Removed from the list', () => api.items.remove(it.id), async () => {
      hidden.delete(it.id);
      if (!c.alive()) return;
      await render();
      enter(sheet.querySelector(`[data-key="${CSS.escape(it.id)}"]`));
    });
  }

  // ----- drag to reorder: the lifted row follows the finger, the others slide out of its way -----
  function startDrag(e, node) {
    if (e.button > 0) return;
    e.preventDefault();
    const rows = [...sheet.querySelectorAll('.tg-bk:not(.done)')];
    const from = rows.indexOf(node);
    if (from < 0 || rows.length < 2) return;
    dragging = true;
    const rects = rows.map((r) => r.getBoundingClientRect());
    const h = rects[from].height;
    const y0 = e.clientY;
    let to = from;
    node.classList.add('lift');
    sheet.classList.add('sorting');
    api.ui.haptic();
    const grip = e.currentTarget;
    try { grip.setPointerCapture(e.pointerId); } catch {}
    const move = (ev) => {
      const dy = ev.clientY - y0;
      node.style.transform = `translateY(${dy}px) scale(1.02)`;
      const mid = rects[from].top + h / 2 + dy;
      let n = 0;
      for (let i = 0; i < rects.length; i++) if (i !== from && rects[i].top + rects[i].height / 2 < mid) n++;
      if (n !== to) { to = n; api.ui.haptic(); }
      rows.forEach((r, i) => {
        if (i === from) return;
        const shift = from < to ? (i > from && i <= to ? -h : 0) : (i >= to && i < from ? h : 0);
        r.style.transform = shift ? `translateY(${shift}px)` : '';
      });
    };
    const end = async () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', end);
      grip.removeEventListener('pointercancel', end);
      const ids = rows.map((r) => r.dataset.id);
      const [m] = ids.splice(from, 1);
      ids.splice(to, 0, m);
      node.classList.remove('lift');
      sheet.classList.remove('sorting');
      if (to === from) { rows.forEach((r) => { r.style.transform = ''; }); dragging = false; if (pending) { pending = false; render(); } return; }
      // Settle: put the DOM in the new order, then FLIP every row from where it was drawn.
      const drawn = new Map(rows.map((r) => [r, r.getBoundingClientRect()]));
      rows.forEach((r) => { r.style.transform = ''; });
      const anchor = rows[rows.length - 1].nextSibling;
      for (const id of ids) sheet.insertBefore(rows.find((r) => r.dataset.id === id), anchor);
      for (const r of rows) {
        const a = drawn.get(r), b = r.getBoundingClientRect();
        const dy = a.top - b.top;
        if (dy) r.animate?.([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      const keep = order.filter((id) => !ids.includes(id));
      order = [...ids, ...keep].slice(0, 2000);
      dragging = false;
      try { await api.fields.set('bucket.order', order); } catch (er) { api.ui.toast(er.message, { error: true }); }
      if (pending) { pending = false; render(); }
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
  }
  const later = c.debounce(render);
  api.items.on('bucket', later);
  api.fields.on('bucket.done.*', later);
  api.fields.on('bucket.order', later);
  await render();
}

// ---------- 6. halfway point ----------
async function geo(c) {
  const { root, api, el, clear, me, them, P } = c;
  root.appendChild(subHead(c, 'Halfway point'));
  const body = el('div.stack');
  root.appendChild(body);

  function picker() {
    const q = el('input.input', { placeholder: 'Search cities', autocomplete: 'off', spellcheck: false, 'aria-label': 'Search cities' });
    const results = el('div.stack.tg-results');
    const sh = api.ui.sheet('Where are you now', (close) => {
      const draw = () => {
        const term = q.value.trim().toLowerCase();
        const scored = CITIES.map((ct) => {
          const n = ct.name.toLowerCase(), co = ct.country.toLowerCase();
          const sc = !term ? 3 : n.startsWith(term) ? 0 : n.includes(term) ? 1 : co.startsWith(term) ? 2 : -1;
          return [sc, ct];
        }).filter(([sc]) => sc >= 0).sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name)).slice(0, 8);
        clear(results);
        if (!scored.length) results.appendChild(el('p.cap', { text: 'Not in the list. Try the nearest big city.' }));
        for (const [, ct] of scored) {
          results.appendChild(el('button.tg-city', { onclick: async () => { close(); await api.fields.set(`geo.${me}`, { name: ct.name, country: ct.country, lat: ct.lat, lon: ct.lon }); api.ui.haptic(); } },
            el('span', { text: ct.name }), el('span.cap', { text: ct.country })));
        }
      };
      q.addEventListener('input', draw);
      draw();
      return el('div.stack', {}, q, results);
    });
    setTimeout(() => q.focus(), 50);
    return sh;
  }

  async function render() {
    // Both profiles already name a city, so the result shows straight away; "Change" on your own row is the one way to pick another.
    const a = await geoOf(api, me), b = await geoOf(api, them);
    clear(body);
    const who = (label, g, mine) => el(`${mine ? 'button' : 'div'}.tg-who-row${mine ? '.mine' : ''}`, mine ? { onclick: picker, 'aria-label': g ? `Change your city, now ${g.name}` : 'Choose your city' } : {},
      el('div.tg-who-top', {}, el(`span.tg-pin.${mine ? 'me' : 'them'}`), el('span.kicker', { text: label }), mine ? el('span.tg-who-act', { text: g ? 'Change' : 'Choose' }) : null),
      el(`div.tg-who-city${g ? '' : '.none'}`, { text: g ? g.name : mine ? 'Your city' : 'Not yet' }),
      el('div.cap.tg-who-co', { text: g ? g.country : mine ? '\u00a0' : `Waiting for ${P()}` }));
    body.append(el('div.grid2.tg-who-grid', {}, who('You', a, true), who(P(), b, false)));
    if (!a || !b) return;
    const km = haversine(a, b);
    if (km < 1) {
      body.append(el('div.tg-dist', {}, el('div.big', { text: 'Same city' }), el('p.muted', { text: 'Go and find each other.' })));
      return;
    }
    const mid = midpoint(a, b);
    const place = describePlace(mid);
    body.append(
      el('div.tg-dist', {},
        el('div.kicker', { text: 'Apart' }),
        el('div.big.num', { text: `${Math.round(km).toLocaleString()}` }, el('span.tg-unit', { text: ' km' })),
        el('div.cap.mono-num', { text: `${Math.round(km * 0.621371).toLocaleString()} miles` })),
      el('div.paper.tg-map', {}, arcSvg(a, b)),
      el('div.tg-mid', {},
        el('div.kicker', { text: 'Halfway point' }),
        el('div.title-serif', { text: place.text }),
        el('div.cap.mono-num', { text: `${fmtCoord(mid)} · ${place.sub}` })));
  }
  api.fields.on('geo.*', c.debounce(render));
  await render();
}

function arcSvg(a, b) {
  const W = 340, H = 200, pad = 34;
  const pts = greatCircle(a, b, 72);
  const lats = pts.map((p) => p.lat), lons = pts.map((p) => p.lon);
  let minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const k = Math.cos(((minLat + maxLat) / 2) * RAD) || 0.2;
  const spanX = Math.max((maxLon - minLon) * k, 4), spanY = Math.max(maxLat - minLat, 4);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);
  const cx = (minLon + maxLon) / 2, cy = (minLat + maxLat) / 2;
  const X = (lon) => W / 2 + (lon - cx) * k * scale, Y = (lat) => H / 2 - (lat - cy) * scale;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'tg-arc', role: 'img', 'aria-label': `Arc from ${a.name} to ${b.name}` });
  // graticule
  const lonMin = cx - (W / 2) / (k * scale), lonMax = cx + (W / 2) / (k * scale), latMin = cy - (H / 2) / scale, latMax = cy + (H / 2) / scale;
  const step = Math.max(lonMax - lonMin, latMax - latMin) > 90 ? 30 : Math.max(lonMax - lonMin, latMax - latMin) > 30 ? 10 : 5;
  const grid = s('g', { class: 'tg-grat' });
  for (let lo = Math.ceil(lonMin / step) * step; lo <= lonMax; lo += step) grid.appendChild(s('line', { x1: X(lo), x2: X(lo), y1: 0, y2: H }));
  for (let la = Math.ceil(latMin / step) * step; la <= latMax; la += step) if (la > -90 && la < 90) grid.appendChild(s('line', { x1: 0, x2: W, y1: Y(la), y2: Y(la) }));
  svg.appendChild(grid);
  const half = Math.floor(pts.length / 2);
  const path = (ps) => ps.map((p, i) => `${i ? 'L' : 'M'}${X(p.lon).toFixed(1)} ${Y(p.lat).toFixed(1)}`).join(' ');
  svg.append(s('path', { d: path(pts.slice(0, half + 1)), class: 'tg-arc-path me' }), s('path', { d: path(pts.slice(half)), class: 'tg-arc-path them' }));
  // midpoint: nearest sample to the true midpoint keeps it on the unwrapped path
  const m = pts[Math.floor(pts.length / 2)];
  const mx = X(m.lon), my = Y(m.lat);
  svg.append(s('circle', { cx: mx, cy: my, r: 8, class: 'tg-mid-halo' }), s('circle', { cx: mx, cy: my, r: 3, class: 'tg-mid-dot' }));
  svg.appendChild(s('text', { x: mx, y: my - 14, class: 'tg-svg-lbl mid', 'text-anchor': 'middle' }, 'Halfway'));
  const end = (p, cls, name) => {
    const x = X(p.lon), y = Y(p.lat);
    const anchor = x < W * 0.3 ? 'start' : x > W * 0.7 ? 'end' : 'middle';
    const i = p === pts[0] ? 1 : pts.length - 2;
    const below = Y(pts[i].lat) <= y + 1; // put the label on the side away from the arc
    return s('g', {}, s('circle', { cx: x, cy: y, r: 5.5, class: `tg-end ${cls}` }),
      s('text', { x: anchor === 'start' ? x - 6 : anchor === 'end' ? x + 6 : x, y: below ? y + 24 : y - 16, class: 'tg-svg-lbl', 'text-anchor': anchor }, name));
  };
  svg.append(end(pts[0], 'me', a.name), end(pts[pts.length - 1], 'them', b.name));
  return svg;
}

const VIEWS = { daily, tot, ttt, date, bucket, geo };
