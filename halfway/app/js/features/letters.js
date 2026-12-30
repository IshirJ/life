// Letters tab: open-when letters, date-locked letters (time capsules) and voice notes.
// Partner content is untrusted: every body is validated, every string goes in via el()/textContent.
import { el, clear, icon, toast, sheet, withUndo, haptic, relTime } from '../core/ui.js';
import { ICONS } from '../core/icons.js';
import { leave, enter, sfx } from '../core/fx.js';

/** 128-bit random id, base64url (22 chars), same shape as core ids. */
function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  let s = ''; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

ICONS.seal = 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z|M9 12.5l2 2 4-4.5';

const CONDITIONS = ['you miss me', 'you can\'t sleep', 'you had a bad day', 'you need a laugh', 'it\'s our anniversary'];
const MAX_TITLE = 80, MAX_TEXT = 5000, MAX_WHEN = 60, MAX_HINT = 60, MAX_REC = 60;
const DAY = 86400_000;
const NS = 'http://www.w3.org/2000/svg';

// Memory only: decrypted capsules, unsent draft, last segment. Lost when the app closes.
const plain = new Map();
let draft = { mode: 'when', when: CONDITIONS[0], custom: '', title: '', text: '', hint: '', at: null };
// A plain letter is stored as an open-when letter ("Open when you like") with plain: true, so older phones still read it.
const PLAIN_WHEN = 'you like';
const isPlain = (l) => l.body.mode === 'when' && l.body.plain === true;
let lastSeg = 'letters';

// ---------- validation ----------
const B64U = /^[A-Za-z0-9_-]+$/;
const str = (v, max, min = 0) => typeof v === 'string' && v.length >= min && v.length <= max;
const b64 = (v, min, max) => typeof v === 'string' && v.length >= min && v.length <= max && B64U.test(v);

function validLetter(it) {
  const b = it && it.body;
  if (!b || typeof b !== 'object' || !b64(b.lid, 8, 40)) return false;
  if (b.mode === 'when') return str(b.when, MAX_WHEN, 1) && str(b.title, MAX_TITLE) && str(b.text, MAX_TEXT, 1);
  if (b.mode === 'date') {
    return Number.isFinite(b.at) && b.at > 0 && b.at < it.ts + 400 * DAY
      && (b.hint === undefined || b.hint === '' || str(b.hint, MAX_HINT))
      && b64(b.iv, 16, 16) && b64(b.ct, 24, 30000);
  }
  return false;
}
function validReply(it) { const b = it && it.body; return !!b && typeof b.lid === 'string' && b.lid.length <= 80 && typeof b.text === 'string' && b.text.trim().length > 0 && b.text.length <= 2000 && Number.isFinite(it.ts); }
function validVoice(it) {
  const b = it && it.body;
  return !!b && b64(b.f, 8, 40) && Number.isFinite(b.dur) && b.dur > 0 && b.dur <= MAX_REC + 2 && (b.mime === undefined || str(b.mime, 60));
}
const validOpened = (v) => v && typeof v === 'object' && (v.by === 'A' || v.by === 'B') && Number.isFinite(v.ts);
function validPlain(o) { return o && typeof o === 'object' && str(o.title, MAX_TITLE) && str(o.text, MAX_TEXT, 1); }

// ---------- formatting ----------
function until(ms) {
  const s = Math.max(1, Math.ceil(ms / 1000));
  if (s < 60) return `${s} s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`;
  const d = Math.floor(h / 24), hh = h % 24;
  return `${d} ${d === 1 ? 'day' : 'days'}${hh ? `, ${hh} h` : ''}`;
}
const mmss = (sec) => { const s = Math.max(0, Math.round(sec)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const whenStamp = (ts) => new Date(ts).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const pad2 = (n) => String(n).padStart(2, '0');
function toLocalInput(ts) { const d = new Date(ts); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function fromLocalInput(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(v || '');
  if (!m) return NaN;
  return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)).getTime();
}

function svgEl(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
  for (const c of kids.flat()) if (c) n.appendChild(c);
  return n;
}
/** Envelope flap: one ink line, stretched to the envelope. */
function flap() {
  return svgEl('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'lt-flap', 'aria-hidden': 'true' },
    svgEl('path', { d: 'M3 4 L50 96 L97 4', class: 'edge' }));
}
/** A lidded ceramic jar, line drawing. The lid lifts when the capsule is ready. */
function jar() {
  return svgEl('svg', { viewBox: '0 0 64 72', class: 'lt-jar', 'aria-hidden': 'true' },
    svgEl('g', { class: 'lid' },
      svgEl('path', { d: 'M29.5 9.5 a2.5 2.5 0 1 1 5 0' }),
      svgEl('path', { d: 'M19 18.5 C19 13 25 11.5 32 11.5 C39 11.5 45 13 45 18.5' }),
      svgEl('path', { d: 'M16.5 18.5 H47.5' })),
    svgEl('path', { d: 'M20.5 21.5 C13 29 10.5 40 13 50 C15.5 60 23 65 32 65 C41 65 48.5 60 51 50 C53.5 40 51 29 43.5 21.5' }),
    svgEl('path', { d: 'M24.5 65.5 C27 67.5 37 67.5 39.5 65.5' }),
    svgEl('path', { d: 'M13.5 36 C24 40 40 40 50.5 36' }),
    svgEl('path', { d: 'M16 45 C25 48 39 48 48 45', class: 'soft' }));
}
/** Little ceramic vase for empty states. */
function vase() {
  return svgEl('svg', { viewBox: '0 0 64 64', class: 'lt-vase', 'aria-hidden': 'true' },
    svgEl('path', { d: 'M25 7 H39' }),
    svgEl('path', { d: 'M27.5 7 C27.5 13 26.5 15 23.5 18.5 C18 24.5 15 30 15 37.5 C15 49 22.5 57 32 57 C41.5 57 49 49 49 37.5 C49 30 46 24.5 40.5 18.5 C37.5 15 36.5 13 36.5 7' }),
    svgEl('path', { d: 'M16.5 32 C26 35.5 38 35.5 47.5 32' }),
    svgEl('path', { d: 'M18 42 C27 45 37 45 46 42', class: 'soft' }));
}
/** Stable small number in [0, 1) from a string, for per-letter tilt and waveforms. */
function hash01(str, salt = 0) {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
const tilt = (key) => `${(hash01(key) * 3 - 1.5).toFixed(2)}deg`;

export default {
  async mount(root, api) {
    const me = api.me.person;
    let alive = true;
    let letters = [];
    let opened = {};
    let voices = [];
    let replies = [];   // letter thread replies, oldest first
    let seen = {};      // lthread.seen.<lid>.<person> -> ts
    let seg = lastSeg;
    let countdowns = []; // { node, at, card }
    let view = null; // open letter overlay
    let writeSheet = null;
    const hidden = new Set(); // ids pending delete (undo window)

    root.classList.add('lt');
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/letters.css' }));
    const writeBtn = el('button.btn.sm.primary', { onclick: () => openWrite(), 'aria-label': 'Write a letter' }, icon('pen', 'sm'), 'Write');
    const segEl = el('div.seg', { role: 'tablist' });
    const lettersPane = el('div.stack.lt-pane');
    const voicePane = el('div.stack.lt-pane');
    root.append(
      el('div.screen-head', {}, el('h1.screen-title', { text: 'Letters' }), writeBtn),
      segEl, lettersPane, voicePane);

    function drawSeg() {
      clear(segEl);
      for (const [id, label] of [['letters', 'Letters'], ['voice', 'Voice']]) {
        segEl.appendChild(el(`button${seg === id ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(seg === id), onclick: () => { seg = lastSeg = id; drawSeg(); } }, label));
      }
      lettersPane.hidden = seg !== 'letters';
      voicePane.hidden = seg !== 'voice';
      writeBtn.hidden = seg !== 'letters';
    }
    drawSeg();

    // =====================================================================
    // Letters
    // =====================================================================
    async function loadLetters() {
      const all = await api.items.list('letter');
      const f = await api.fields.prefix('letter.opened.');
      replies = (await api.items.list('lreply')).filter(validReply).sort((a, b) => a.ts - b.ts);
      seen = await api.fields.prefix('lthread.seen.');
      if (!alive) return;
      letters = all.filter(validLetter);
      opened = {};
      for (const [k, v] of Object.entries(f)) if (validOpened(v)) opened[k.slice('letter.opened.'.length)] = v;
      renderLetters();
    }

    function section(title, sub) {
      return el('div.lt-sec', {}, el('h2.kicker', { text: title }), sub ? el('p.cap', { text: sub }) : null);
    }

    function renderLetters() {
      clear(lettersPane);
      countdowns = [];
      const list = letters.filter((l) => !hidden.has(l.id));
      const forMe = list.filter((l) => l.body.mode === 'when' && l.person !== me)
        .sort((a, b) => (!!opened[a.body.lid] - !!opened[b.body.lid]) || b.ts - a.ts);
      const capsules = list.filter((l) => l.body.mode === 'date').sort((a, b) => a.body.at - b.body.at);
      const sent = list.filter((l) => l.body.mode === 'when' && l.person === me).sort((a, b) => b.ts - a.ts);

      // One primary per screen: with nothing written yet, the empty state's button is the call to action.
      writeBtn.classList.toggle('primary', !!list.length);
      if (!list.length) {
        lettersPane.appendChild(el('div.lt-empty', {},
          vase(),
          el('p.lt-empty-title', { text: 'Nothing sealed yet' }),
          el('button.btn.primary', { onclick: () => openWrite() }, 'Write the first one')));
        return;
      }

      if (forMe.length) {
        lettersPane.appendChild(section(`From ${api.partner.name}`, null));
        lettersPane.appendChild(el('div.lt-grid', {}, forMe.map(envelopeCard)));
      }
      if (capsules.length) {
        lettersPane.appendChild(section('Time capsules', 'Each one stays locked until its date, on both phones.'));
        lettersPane.appendChild(el('div.lt-caps', {}, capsules.map(capsuleCard)));
      }
      if (sent.length) {
        lettersPane.appendChild(section('Sent', null));
        lettersPane.appendChild(el('div.lt-grid', {}, sent.map(envelopeCard)));
      }
      tick();
    }

    function envelopeCard(l) {
      const mine = l.person === me;
      const o = opened[l.body.lid];
      const th = replies.filter((r) => r.body.lid === l.body.lid);
      const mySeen = Number.isFinite(seen[`lthread.seen.${l.body.lid}.${me}`]) ? seen[`lthread.seen.${l.body.lid}.${me}`] : 0;
      const unread = th.some((r) => r.person !== me && r.ts > mySeen);
      const base = mine ? (o ? `Opened ${relTime(o.ts)}` : 'Not opened yet') : (o ? 'Opened' : null);
      const status = [base, th.length ? `${th.length} repl${th.length === 1 ? 'y' : 'ies'}` : null].filter(Boolean).join(' · ') || null;
      const plainL = isPlain(l);
      const head = plainL ? (l.body.title || l.body.text.split('\n').find((x) => x.trim()) || 'A letter').slice(0, 80) : l.body.when;
      const card = el(`button.lt-env${unread ? '.unread' : ''}${mine ? '.mine' : ''}${o ? '.opened' : ''}${plainL ? '.plain' : ''}`, {
        onclick: () => openWhen(l, card),
        'aria-label': `${plainL ? `Letter: ${head}` : `Open when ${l.body.when}`}${unread ? '. New reply' : ''}${status ? `. ${status}` : ''}`,
        dataset: { lid: l.body.lid },
      },
      flap(),
      !o ? el(`span.lt-seal${mine ? '.me' : ''}`) : null,
      el('div.lt-env-body', {},
        el('div.lt-env-cap', { text: plainL ? 'A letter' : 'Open when' }),
        el('div.lt-env-when', { text: head }),
        status ? el(`div.lt-env-status${o && mine ? '.ok' : ''}`, { text: status }) : null));
      card.style.setProperty('--tilt', tilt(l.body.lid));
      return card;
    }

    function capsuleCard(l) {
      const mine = l.person === me;
      const lid = l.body.lid;
      const count = el('div.lt-cap-count.mono-num');
      const o = opened[lid];
      const card = el(`button.lt-capsule${mine ? '.mine' : ''}`, { onclick: () => openCapsule(l, card), dataset: { lid } },
        jar(),
        el('div.lt-cap-body', {},
          el('div.lt-env-cap', { text: `Sealed until ${whenStamp(l.body.at)}` }),
          count,
          l.body.hint ? el('div.lt-cap-hint', { text: l.body.hint }) : null,
          el('div.lt-cap-from', { text: [mine ? `From you to ${api.partner.name}` : `From ${api.partner.name}`, o ? (mine ? `opened ${relTime(o.ts)}` : 'opened') : null].filter(Boolean).join(' · ') })));
      card.style.setProperty('--tilt', tilt(lid));
      countdowns.push({ node: count, at: l.body.at, card, lid });
      return card;
    }

    function tick() {
      const now = Date.now();
      for (const c of countdowns) {
        const ready = now >= c.at;
        c.card.classList.toggle('ready', ready);
        c.card.classList.toggle('done', plain.has(c.lid) || !!opened[c.lid]);
        const txt = plain.has(c.lid) ? 'Opened' : ready ? 'Ready to open' : `Opens in ${until(c.at - now)}`;
        if (c.node.textContent !== txt) c.node.textContent = txt;
      }
    }
    const tickTimer = setInterval(tick, 1000);

    function markOpened(l) {
      if (l.person === me || opened[l.body.lid]) return;
      const v = { by: me, ts: Date.now() };
      opened[l.body.lid] = v;
      api.fields.set(`letter.opened.${l.body.lid}`, v);
    }

    function openWhen(l, from) {
      haptic();
      const mine = l.person === me;
      const o = opened[l.body.lid];
      markOpened(l);
      showLetter({
        item: l, from,
        cap: isPlain(l) ? (mine ? `For ${api.partner.name}` : `From ${api.partner.name}`) : `Open when ${l.body.when}`,
        title: l.body.title,
        text: l.body.text,
        meta: mine ? (o ? `Opened ${relTime(o.ts)}` : 'Not opened yet') : `Written ${relTime(l.ts)}`,
      });
      if (!mine) renderLetters();
    }

    let opening = false;
    async function openCapsule(l, card) {
      const { lid, at } = l.body;
      const cached = plain.get(lid);
      if (cached) return showCapsule(l, cached, card);
      if (Date.now() < at) { nudge(card); toast(`Opens in ${until(at - Date.now())}`); return; }
      if (opening) return;
      opening = true;
      for (let i = 0; i < 30 && api.presence.status() !== 'online'; i++) await new Promise((r) => setTimeout(r, 200));
      if (api.presence.status() !== 'online') { opening = false; toast('Opening a time capsule needs a connection.', { error: true }); return; }
      card.classList.add('busy');
      try {
        const r = await api.timelock.open(lid, l.body.iv, l.body.ct);
        if (!alive) return;
        if (r && r.obj) {
          const obj = r.obj;
          if (!validPlain(obj)) throw new Error('bad letter');
          plain.set(lid, { title: obj.title, text: obj.text });
          haptic();
          markOpened(l);
          showCapsule(l, plain.get(lid), card);
          renderLetters();
        } else if (r && r.locked) {
          nudge(card);
          toast(`Opens in ${until((Number.isFinite(r.at) ? r.at : at) - Date.now())}`);
        } else if (r && (r.offline || r.timeout)) {
          toast('Opening a time capsule needs a connection. Try again in a moment.', { error: true });
        } else {
          toast('This capsule\'s key has expired, so it can\'t be opened on this phone.', { error: true });
        }
      } catch {
        if (alive) toast('This letter couldn\'t be opened on this phone.', { error: true });
      } finally {
        opening = false;
        card.classList.remove('busy');
      }
    }
    function showCapsule(l, p, from) {
      const mine = l.person === me;
      showLetter({ item: l, from, cap: `Sealed ${whenStamp(l.ts)}, opened on ${whenStamp(l.body.at)}`, title: p.title, text: p.text, meta: mine ? `For ${api.partner.name}` : null });
    }
    function nudge(card) { card.classList.remove('nudge'); void card.offsetWidth; card.classList.add('nudge'); }

    function showLetter({ item, cap, title, text, meta, from }) {
      closeView(true);
      const mine = item.person === me;
      const close = el('button.icon-btn.lt-glass', { onclick: () => closeView(), 'aria-label': 'Close letter' }, icon('close'));
      const del = mine ? el('button.btn.sm.lt-glass.lt-del', { onclick: () => { closeView(); removeLetter(item); } }, icon('trash', 'sm'), 'Delete') : null;
      const paper = el(`article.lt-paper${mine ? '.mine' : ''}`, {},
        el(`span.lt-paper-seal${mine ? '.me' : ''}`),
        el('div.lt-paper-text', { text }),
        el(`div.lt-sign${mine ? '.me' : ''}`, { text: api.nameOf(item.person) }),
        meta ? el('div.cap.lt-paper-meta', { text: meta }) : null);
      view = el('div.lt-view', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title || cap },
        el('div.lt-glow', { 'aria-hidden': 'true' }),
        el('div.lt-view-bar', {}, close, del),
        el('header.lt-hero', {},
          el('div.lt-hero-cap', { text: cap }),
          title ? el('h1.lt-hero-title', { text: title }) : null),
        paper,
        item.body?.lid ? thread(item) : null);
      document.body.appendChild(view);
      document.documentElement.classList.add('lt-open');
      document.body.classList.add('has-overlay');
      document.addEventListener('keydown', onKey);
      // Motion 4: the letter grows out of the envelope (or jar) it was tapped on.
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (from && from.isConnected && !still && paper.animate) {
        const a = from.getBoundingClientRect(), b = paper.getBoundingClientRect();
        if (a.width && b.width) {
          view.classList.add('flip');
          const sy = Math.min(1, a.height / Math.max(1, b.height));
          paper.animate([
            { transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${sy})`, opacity: 0.4 },
            { transformOrigin: '0 0', transform: 'none', opacity: 1 },
          ], { duration: 420, easing: 'cubic-bezier(.2,.9,.25,1.02)' });
        }
      }
      close.focus({ preventScroll: true });
    }
    // ----- replies: a thread under each letter, like notes pinned below it -----
    function thread(item) {
      const lid = item.body.lid;
      const wrap = el('section.lt-thread', { 'aria-label': 'Replies' });
      const list = el('div.lt-thread-list');
      const ta = el('textarea.textarea.lt-reply-input', { placeholder: `Write back to ${item.person === me ? api.partner.name : api.partner.name}…`, maxlength: 2000, rows: 2, 'aria-label': 'Reply' });
      const send = el('button.btn.primary.sm', { onclick: async () => {
        const text = ta.value.trim();
        if (!text) return;
        send.disabled = true;
        try {
          await api.items.put('lreply', { lid, text }, { notice: `replied to your letter: “${text.slice(0, 80)}”`, url: `letters/l:${lid}` });
          ta.value = ''; sfx.done(); haptic();
        } catch (e) { toast('Could not send', { error: true }); } finally { send.disabled = false; }
      } }, icon('send', 'sm'), 'Reply');
      const paint = () => {
        const th = replies.filter((r) => r.body.lid === lid);
        const theirSeen = Number.isFinite(seen[`lthread.seen.${lid}.${api.partner.person}`]) ? seen[`lthread.seen.${lid}.${api.partner.person}`] : 0;
        const lastMine = [...th].reverse().find((r) => r.person === me);
        list.replaceChildren(...th.map((r, i) => {
          const mine = r.person === me;
          const node = el(`div.lt-reply${mine ? '.me' : '.them'}`, {},
            el('span.lt-reply-knot', { 'aria-hidden': 'true' }),
            el('div.lt-reply-card', {},
              el('div.lt-reply-head', {}, el('span.lt-reply-who', { text: mine ? 'You' : api.partner.name }), el('span.meta', { text: relTime(r.ts) })),
              el('div.lt-reply-text', { text: r.body.text }),
              r === lastMine ? el('div.lt-reply-seen', { text: theirSeen >= r.ts ? `Seen by ${api.partner.name}` : 'Delivered' }) : null));
          node.style.setProperty('--i', String(Math.min(i, 10)));
          return node;
        }));
        wrap.classList.toggle('empty', !th.length);
      };
      wrap.append(
        el('div.lt-thread-head', {}, el('span.lt-thread-title', { text: 'Replies' })),
        list,
        el('div.lt-reply-box', {}, ta, send));
      paint();
      threadPaint = paint;
      markSeen(lid);
      openLid = lid;
      return wrap;
    }
    let threadPaint = null, openLid = null;
    async function refreshThreads() {
      replies = (await api.items.list('lreply')).filter(validReply).sort((a, b) => a.ts - b.ts);
      seen = await api.fields.prefix('lthread.seen.');
      if (!alive) return;
      if (view && threadPaint) { threadPaint(); if (openLid) markSeen(openLid); }
      renderLetters();
    }
    api.items.on('lreply', () => refreshThreads());
    api.fields.on('lthread.seen.*', ({ local } = {}) => { if (!local) refreshThreads(); });
    // Mark a thread read up to its newest reply. Writes only when that moves forward, so it can never loop,
    // even if the other phone's clock runs ahead.
    const seenAt = (lid, who) => { const v = seen[`lthread.seen.${lid}.${who}`]; return Number.isFinite(v) ? v : 0; };
    function markSeen(lid) {
      const newest = replies.filter((r) => r.body.lid === lid && r.person !== me).reduce((m, r) => Math.max(m, r.ts), 0);
      const to = Math.max(newest, Date.now());
      if (newest <= seenAt(lid, me) && seenAt(lid, me) > 0) return;
      seen[`lthread.seen.${lid}.${me}`] = to;
      api.fields.set(`lthread.seen.${lid}.${me}`, to).catch(() => {});
    }

    function onKey(e) { if (e.key === 'Escape') closeView(); }
    function closeView(instant = false) {
      if (!view) return;
      const v = view;
      view = null; threadPaint = null; openLid = null;
      document.removeEventListener('keydown', onKey);
      document.documentElement.classList.remove('lt-open');
      document.body.classList.remove('has-overlay');
      if (instant || !v.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) v.remove();
      else { v.style.pointerEvents = 'none'; v.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(16px)' }], { duration: 200, easing: 'ease-in' }).finished.then(() => v.remove(), () => v.remove()); }
      if (alive) renderLetters();
    }

    function removeLetter(item) {
      hidden.add(item.id);
      renderLetters();
      withUndo('Letter deleted', () => { if (hidden.has(item.id)) api.items.remove(item.id); }, () => { hidden.delete(item.id); if (alive) renderLetters(); });
    }

    // ---------- write ----------
    function openWrite() {
      if (writeSheet) return;
      if (!draft.at || draft.at < Date.now() + 60_000) draft.at = Date.now() + 7 * DAY;
      const body = el('div.stack.lt-write');
      writeSheet = sheet('Write a letter', body, { onClose: () => { writeSheet = null; } });
      const s = writeSheet;
      const modeSeg = el('div.seg');
      const whenBox = el('div.stack');
      const dateBox = el('div.stack');
      const title = el('input.input', { placeholder: 'Title (optional)', maxlength: MAX_TITLE, value: draft.title, 'aria-label': 'Title' });
      const text = el('textarea.textarea.lt-textarea', { placeholder: 'Write it the way you\'d say it.', maxlength: MAX_TEXT, 'aria-label': 'Letter' });
      text.value = draft.text;
      const counter = el('div.cap.lt-counter.mono-num');
      const updCount = () => { counter.textContent = `${text.value.length} / ${MAX_TEXT}`; counter.classList.toggle('warn', text.value.length > MAX_TEXT - 200); };
      updCount();
      title.addEventListener('input', () => { draft.title = title.value; });
      text.addEventListener('input', () => { draft.text = text.value; updCount(); });

      // open-when chips
      const chips = el('div.chips');
      const custom = el('input.input', { placeholder: 'you finish your last exam', maxlength: MAX_WHEN, value: draft.custom, 'aria-label': 'Open when (custom)' });
      custom.addEventListener('input', () => { draft.custom = custom.value; });
      const drawChips = () => {
        clear(chips);
        for (const c of [...CONDITIONS, '']) {
          const on = draft.when === c;
          chips.appendChild(el(`button.chip${on ? '.on' : ''}`, { 'aria-pressed': String(on), onclick: () => { draft.when = c; drawChips(); if (!c) custom.focus(); } }, c || 'Something else'));
        }
        custom.hidden = draft.when !== '';
      };
      drawChips();
      whenBox.append(el('label.kicker.label', { text: 'Open when' }), chips, custom);

      // date
      const dt = el('input.input.lt-date', { type: 'datetime-local', 'aria-label': 'Opens on', min: toLocalInput(Date.now() + 60_000), max: toLocalInput(Date.now() + 365 * DAY) });
      dt.value = toLocalInput(draft.at);
      dt.addEventListener('input', () => { const t = fromLocalInput(dt.value); if (Number.isFinite(t)) draft.at = t; });
      const hint = el('input.input', { placeholder: `A line ${api.partner.name} can read now (optional)`, maxlength: MAX_HINT, value: draft.hint, 'aria-label': 'Visible line' });
      hint.addEventListener('input', () => { draft.hint = hint.value; });
      const lockNote = el('span');
      const updLock = () => { lockNote.textContent = `It can't be opened before ${whenStamp(draft.at)}, on either phone. Sealing needs a connection.`; };
      dt.addEventListener('input', updLock);
      updLock();
      dateBox.append(el('label.kicker.label', { text: 'Opens on' }), dt, hint,
        el('p.cap.lt-note', {}, icon('lock', 'sm'), lockNote));

      const drawMode = () => {
        clear(modeSeg);
        for (const [id, label] of [['when', 'Open when'], ['plain', 'Just a letter'], ['date', 'On a date']]) {
          modeSeg.appendChild(el(`button${draft.mode === id ? '.on' : ''}`, { onclick: () => { draft.mode = id; drawMode(); } }, label));
        }
        whenBox.hidden = draft.mode !== 'when';
        dateBox.hidden = draft.mode !== 'date';
        go.textContent = draft.mode === 'date' ? 'Seal until then' : draft.mode === 'plain' ? 'Send letter' : 'Seal letter';
      };
      const go = el('button.btn.primary.block');
      go.addEventListener('click', async () => {
        go.disabled = true;
        try { if (await seal()) { s.close(); } } finally { go.disabled = false; }
      });
      body.append(modeSeg, whenBox, dateBox, title, text, counter, go);
      drawMode();
    }

    async function seal() {
      const title = draft.title.trim().slice(0, MAX_TITLE);
      const text = draft.text.replace(/\s+$/, '').slice(0, MAX_TEXT);
      if (!text.trim()) { toast('Write something first.', { error: true }); return false; }
      if (draft.mode === 'plain') {
        const lid = newId();
        await api.items.put('letter', { lid, mode: 'when', when: PLAIN_WHEN, plain: true, title, text }, { notice: 'wrote you a letter', url: `letters/l:${lid}` });
        toast(`Sent. ${api.partner.name} will see it in Letters.`);
      } else if (draft.mode === 'when') {
        const when = (draft.when || draft.custom).trim().replace(/\s+/g, ' ').slice(0, MAX_WHEN);
        if (!when) { toast('Finish the "Open when" line.', { error: true }); return false; }
        const lid = newId();
        await api.items.put('letter', { lid, mode: 'when', when, title, text }, { notice: 'wrote you a letter', url: `letters/l:${lid}` });
        toast(`Sealed. ${api.partner.name} will see it in Letters.`);
      } else {
        const at = draft.at;
        if (!Number.isFinite(at) || at <= Date.now()) { toast('Pick a time in the future.', { error: true }); return false; }
        if (at > Date.now() + 365 * DAY) { toast('Pick a date within a year.', { error: true }); return false; }
        if (api.presence.status() !== 'online') { toast('Sealing a time capsule needs a connection. Try again when you\'re online.', { error: true, ms: 5000 }); return false; }
        const lid = newId();
        const sealed = await api.timelock.seal(lid, { title, text }, at);
        if (!sealed) { toast('Couldn\'t connect. Nothing was sent.', { error: true }); return false; }
        const { iv, ct } = sealed;
        const hint = draft.hint.trim().slice(0, MAX_HINT);
        await api.items.put('letter', { lid, mode: 'date', at, ...(hint ? { hint } : {}), iv, ct }, { notice: 'sealed a letter for you', url: `letters/l:${lid}` });
        toast(`Sealed until ${whenStamp(at)}.`);
      }
      haptic();
      draft = { mode: draft.mode, when: CONDITIONS[0], custom: '', title: '', text: '', hint: '', at: null };
      return true;
    }

    // =====================================================================
    // Voice
    // =====================================================================
    const recBox = el('div.vr');
    const vlist = el('div.stack.vn-list');
    voicePane.append(recBox, vlist);
    const R = { phase: 'idle', stream: null, rec: null, chunks: [], t0: 0, timer: null, raf: 0, ctx: null, blob: null, url: null, dur: 0, cancelled: false, error: '' };

    function pickMime() {
      if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
      for (const m of ['audio/mp4', 'audio/webm;codecs=opus']) if (MediaRecorder.isTypeSupported(m)) return m;
      return '';
    }

    function stopMic() {
      cancelAnimationFrame(R.raf);
      clearInterval(R.timer);
      R.stream?.getTracks().forEach((t) => t.stop());
      R.stream = null;
      R.ctx?.close().catch(() => {});
      R.ctx = null;
    }
    function dropPreview() { if (R.url) URL.revokeObjectURL(R.url); R.url = null; R.blob = null; }

    async function startRec() {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') { R.phase = 'error'; R.error = 'unsupported'; return drawRec(); }
      R.phase = 'asking'; drawRec();
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      } catch (e) {
        R.phase = 'error';
        R.error = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'denied' : e && e.name === 'NotFoundError' ? 'nomic' : 'other';
        return drawRec();
      }
      if (!alive) { stream.getTracks().forEach((t) => t.stop()); return; }
      R.stream = stream;
      const mime = pickMime();
      let rec;
      try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined); } catch { rec = new MediaRecorder(stream); }
      R.rec = rec;
      R.chunks = [];
      R.cancelled = false;
      rec.ondataavailable = (e) => { if (e.data && e.data.size) R.chunks.push(e.data); };
      rec.onstop = () => {
        R.dur = Math.min(MAX_REC, (performance.now() - R.t0) / 1000);
        stopMic();
        if (R.cancelled || !alive) { R.phase = 'idle'; R.chunks = []; if (alive) drawRec(); return; }
        const type = (rec.mimeType || mime || 'audio/mp4').slice(0, 60);
        R.blob = new Blob(R.chunks, { type });
        R.chunks = [];
        if (R.dur < 0.6 || !R.blob.size) { dropPreview(); R.phase = 'idle'; drawRec(); toast('Too short. Hold on a little longer.'); return; }
        R.url = URL.createObjectURL(R.blob);
        R.phase = 'preview';
        drawRec();
      };
      rec.start(250);
      R.t0 = performance.now();
      R.phase = 'recording';
      haptic();
      drawRec();
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        R.ctx = new Ctx();
        const an = R.ctx.createAnalyser();
        an.fftSize = 256;
        an.smoothingTimeConstant = 0.7;
        R.ctx.createMediaStreamSource(stream).connect(an);
        const data = new Uint8Array(an.fftSize);
        const freq = new Uint8Array(an.frequencyBinCount);
        const loop = () => {
          if (R.phase !== 'recording') return;
          // Overall loudness (RMS) shapes a centred bell; spectrum adds a little per-bar movement.
          an.getByteTimeDomainData(data);
          let sq = 0;
          for (let j = 0; j < data.length; j++) { const x = (data[j] - 128) / 128; sq += x * x; }
          const level = Math.min(1, Math.sqrt(sq / data.length) * 4);
          an.getByteFrequencyData(freq);
          const bars = recBox.querySelectorAll('.vr-meter i');
          const n = bars.length;
          for (let i = 0; i < n; i++) {
            const bell = 1 - Math.abs(i - (n - 1) / 2) / n;
            const wob = freq[2 + i * 3] / 255;
            const v = Math.min(1, level * (0.55 + 0.45 * bell) * (0.75 + 0.5 * wob));
            bars[i].style.transform = `scaleY(${(0.12 + v * 0.88).toFixed(3)})`;
          }
          R.raf = requestAnimationFrame(loop);
        };
        R.raf = requestAnimationFrame(loop);
      } catch { /* meter is decoration */ }
      R.timer = setInterval(() => {
        const s = (performance.now() - R.t0) / 1000;
        const t = recBox.querySelector('.vr-time');
        if (t) t.textContent = mmss(Math.floor(s));
        if (s >= MAX_REC) stopRec();
      }, 200);
    }
    function stopRec() { if (R.rec && R.rec.state !== 'inactive') R.rec.stop(); }

    // One record button for idle and recording, so it can grow a label instead of being swapped out.
    // Hold to talk (release stops), or tap to start and tap again to stop.
    const recLbl = el('span.vr-lbl');
    const recIc = el('span.vr-ic', {}, icon('mic'), icon('stop'));
    const recBtn = el('button.vr-btn', { type: 'button' }, recIc, el('span.vr-lbl-wrap', {}, recLbl));
    const hold = { down: false, at: 0, wantStop: false };
    recBtn.addEventListener('pointerdown', (e) => {
      if (e.button > 0) return;
      if (R.phase === 'recording') { hold.down = false; stopRec(); return; }
      if (R.phase !== 'idle') return;
      hold.down = true; hold.at = performance.now(); hold.wantStop = false;
      try { recBtn.setPointerCapture(e.pointerId); } catch {}
      startRec().then(() => { if (hold.wantStop && R.phase === 'recording') stopRec(); });
    });
    const release = () => {
      if (!hold.down) return;
      hold.down = false;
      const held = performance.now() - hold.at > 450;
      if (!held) { const l = recBox.querySelector('.vr-lbl'); if (l && R.phase === 'recording') l.textContent = 'Tap to stop'; return; }
      if (R.phase === 'recording') stopRec(); else hold.wantStop = true;
    };
    recBtn.addEventListener('pointerup', release);
    recBtn.addEventListener('pointercancel', release);
    recBtn.addEventListener('click', (e) => { if (e.detail !== 0) return; if (R.phase === 'recording') stopRec(); else if (R.phase === 'idle') startRec(); }); // keyboard
    recBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    function cancelRec() { R.cancelled = true; stopRec(); }

    async function sendVoice(btn) {
      if (!R.blob) return;
      btn.disabled = true;
      R.phase = 'sending'; drawRec();
      try {
        const blob = R.blob;
        const f = await api.files.put(blob, { kind: 'voice' });
        await api.items.put('voice', { f, dur: Math.round(R.dur * 10) / 10, mime: blob.type.slice(0, 60) }, { notice: 'sent a voice note' });
        dropPreview();
        R.phase = 'idle';
        haptic();
        toast('Voice note sent');
      } catch {
        R.phase = 'preview';
        toast('Couldn\'t send that. Try again.', { error: true });
      }
      if (alive) drawRec();
    }

    function drawRec() {
      clear(recBox);
      recBox.dataset.phase = R.phase;
      if (R.phase === 'error') {
        const msg = {
          denied: ['Halfway can\'t use the microphone', 'On iPhone open Settings, then Halfway, and turn on Microphone. In Safari, tap the aA button, then Website Settings, and allow Microphone.'],
          nomic: ['No microphone found', 'Connect one, or try on your phone.'],
          unsupported: ['Recording isn\'t available here', 'Update iOS, or open Halfway from your home screen.'],
          other: ['The microphone didn\'t start', 'Close other apps using it and try again.'],
        }[R.error] || ['The microphone didn\'t start', 'Try again.'];
        recBox.append(el('div.vr-err', {}, el('div.title-serif', { text: msg[0] }), el('p.muted.vr-help', { text: msg[1] }),
          el('button.btn.sm', { onclick: () => { R.phase = 'idle'; drawRec(); } }, 'Try again')));
        return;
      }
      if (R.phase === 'idle' || R.phase === 'asking') {
        recBtn.classList.remove('rec');
        recBtn.disabled = R.phase === 'asking' && !hold.down;
        recBtn.setAttribute('aria-label', 'Record a voice note');
        recLbl.textContent = '';
        recBox.append(recBtn,
          el('div.vr-txt', {}, el('div.title-serif', { text: 'Say something' }), el('div.cap', { text: 'Hold to talk, or tap to start. Up to a minute.' })));
        return;
      }
      if (R.phase === 'recording') {
        recBtn.disabled = false;
        recBtn.setAttribute('aria-label', 'Stop recording');
        recLbl.textContent = hold.down ? 'Release to stop' : 'Tap to stop';
        recBox.append(recBtn,
          el('div.vr-txt', {},
            el('div.row.vr-timer', {}, el('span.vr-time.num', { text: '0:00' }), el('span.cap', { text: `of ${mmss(MAX_REC)}` })),
            el('div.vr-meter', { 'aria-hidden': 'true' }, Array.from({ length: 13 }, () => el('i')))),
          el('button.btn.sm.ghost.vr-cancel', { onclick: cancelRec }, 'Cancel'));
        requestAnimationFrame(() => recBtn.classList.add('rec')); // motion 8: the button grows its label while recording
        return;
      }
      // preview / sending
      const player = makePlayer(R.url, R.dur, null, `rec${Math.round(R.dur * 10)}`);
      const sendBtn = el('button.btn.primary', { onclick: () => sendVoice(sendBtn), disabled: R.phase === 'sending' }, icon('send', 'sm'), R.phase === 'sending' ? 'Sending…' : 'Send');
      recBox.append(
        el('div.kicker.vr-ptitle', { text: 'Listen back' }),
        el('div.vr-preview', {}, player.node),
        el('div.grid2.vr-actions', {},
          el('button.btn.ghost', { onclick: () => { player.stop(); dropPreview(); R.phase = 'idle'; drawRec(); }, disabled: R.phase === 'sending' }, 'Discard'),
          sendBtn));
    }

    // ---------- players ----------
    const players = new Set();
    function makePlayer(src, dur, meta, seed = '') {
      const audio = el('audio', { preload: 'metadata' });
      const btn = el('button.icon-btn.vn-play', { 'aria-label': 'Play' }, el('span.vn-ic', {}, icon('play'), icon('pause')));
      // Waveform-ish bars: stable per note, shaped by a soft envelope so it reads like speech.
      const N = 34;
      const bars = Array.from({ length: N }, (_, i) => {
        const env = Math.sin(Math.PI * (i + 0.5) / N) ** 0.6;
        const r = hash01(seed, i + 1);
        const v = 0.14 + 0.86 * env * (0.2 + 0.8 * r * r);
        const b = el('i');
        b.style.transform = `scaleY(${v.toFixed(3)})`;
        return b;
      });
      const wave = el('div.vn-wave', { role: 'slider', 'aria-label': 'Position', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' }, bars);
      const time = el('span.cap.mono-num.vn-dur', { text: mmss(dur) });
      const info = el('div.row.between.vn-info', {}, meta ? el('span.cap.vn-meta', { text: meta }) : el('span'), time);
      const node = el('div.row.vn-player', {}, btn, el('div.vn-mid', {}, wave, info), audio);
      let raf = 0, lit = -1;
      const total = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : dur);
      wave.addEventListener('click', (e) => {
        if (!audio.src) return;
        const r = wave.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        audio.currentTime = p * total();
        paint();
      });
      const paint = () => {
        const p = Math.min(1, audio.currentTime / total() || 0);
        const n = audio.currentTime > 0 ? Math.ceil(p * N) : 0;
        if (n !== lit) { lit = n; bars.forEach((b, i) => b.classList.toggle('on', i < n)); wave.setAttribute('aria-valuenow', String(Math.round(p * 100))); }
        time.textContent = audio.paused && audio.currentTime === 0 ? mmss(dur) : mmss(audio.currentTime);
      };
      const loop = () => { paint(); if (!audio.paused) raf = requestAnimationFrame(loop); };
      // Motion 7: play and pause morph into each other (both drawn, cross-scaled), never a hard swap.
      const setIcon = (playing) => { btn.setAttribute('aria-label', playing ? 'Pause' : 'Play'); node.classList.toggle('playing', playing); };
      audio.addEventListener('play', () => { for (const p of players) if (p.audio !== audio) p.audio.pause(); setIcon(true); raf = requestAnimationFrame(loop); });
      audio.addEventListener('pause', () => { setIcon(false); cancelAnimationFrame(raf); paint(); });
      audio.addEventListener('ended', () => { audio.currentTime = 0; setIcon(false); paint(); });
      // MediaRecorder WebM files report an infinite duration until seeked once.
      audio.addEventListener('loadedmetadata', () => {
        if (audio.duration === Infinity) {
          const fix = () => { audio.removeEventListener('durationchange', fix); audio.currentTime = 0; };
          audio.addEventListener('durationchange', fix);
          audio.currentTime = 1e7;
        }
      });
      btn.addEventListener('click', () => {
        if (!audio.src) return;
        if (audio.paused) audio.play().catch(() => toast('Couldn\'t play this note.', { error: true })); else audio.pause();
      });
      const p = {
        node, audio,
        setSrc(u) { if (u && audio.src !== u) { audio.src = u; btn.disabled = false; node.classList.remove('arriving'); } },
        stop() { audio.pause(); cancelAnimationFrame(raf); },
        destroy() { audio.pause(); cancelAnimationFrame(raf); audio.removeAttribute('src'); audio.load(); players.delete(p); },
      };
      if (src) p.setSrc(src); else { btn.disabled = true; node.classList.add('arriving'); }
      players.add(p);
      return p;
    }

    // ---------- voice list ----------
    const rows = new Map(); // item id -> { node, player, item, statusEl }
    async function loadVoices() {
      const all = await api.items.list('voice');
      if (!alive) return;
      voices = all.filter(validVoice);
      await renderVoices();
    }
    let vgen = 0;
    async function renderVoices() {
      const gen = ++vgen;
      const show = voices.filter((v) => !hidden.has(v.id)).sort((a, b) => b.ts - a.ts);
      const keep = new Set(show.map((v) => v.id));
      for (const [id, r] of rows) if (!keep.has(id)) { r.player.destroy(); r.node.remove(); rows.delete(id); }
      clear(vlist);
      if (!show.length) {
        vlist.appendChild(el('div.lt-empty.sm', {}, vase(), el('p.lt-empty-title', { text: 'No voice notes yet' })));
        return;
      }
      vlist.appendChild(section('Voice notes', null));
      for (const v of show) {
        let r = rows.get(v.id);
        if (!r) {
          const mine = v.person === me;
          const who = mine ? 'You' : api.nameOf(v.person);
          const player = makePlayer(null, v.body.dur, `${who} · ${relTime(v.ts)}`, v.body.f);
          const node = el(`div.vn-row${mine ? '.mine' : '.them'}`, { dataset: { id: v.id } }, player.node,
            mine ? el('button.icon-btn.plain.vn-del', { 'aria-label': 'Delete voice note', onclick: () => removeVoice(v) }, icon('trash', 'sm')) : null);
          r = { node, player, item: v };
          rows.set(v.id, r);
        }
        const meta = r.node.querySelector('.vn-meta');
        if (meta) meta.textContent = `${v.person === me ? 'You' : api.nameOf(v.person)} · ${relTime(v.ts)}`;
        vlist.appendChild(r.node);
        if (!r.player.audio.src) {
          const u = await api.files.url(v.body.f);
          if (!alive || gen !== vgen) return;
          if (u) r.player.setSrc(u);
          else if (meta) meta.textContent = `${v.person === me ? 'You' : api.nameOf(v.person)} · arriving…`;
        }
      }
    }
    async function removeVoice(v) {
      const r = rows.get(v.id);
      r?.player.stop();
      if (r) await leave(r.node);
      hidden.add(v.id);
      renderVoices();
      withUndo('Voice note deleted', () => { if (hidden.has(v.id)) api.items.remove(v.id); }, async () => {
        hidden.delete(v.id);
        if (!alive) return;
        await renderVoices();
        const n = rows.get(v.id)?.node; if (n) { n.getAnimations?.().forEach((a) => a.cancel()); enter(n); }
      });
    }

    // ---------- subscriptions ----------
    api.items.on('letter', () => loadLetters());
    api.fields.on('letter.opened.*', ({ k, v }) => {
      if (!validOpened(v)) return;
      opened[k.slice('letter.opened.'.length)] = v;
      renderLetters();
    });
    api.items.on('voice', () => loadVoices());
    api.files.on(({ f }) => { if (voices.some((v) => v.body.f === f)) renderVoices(); });
    const relTimer = setInterval(() => { if (!view) { renderLetters(); renderVoices(); } }, 60_000);

    drawRec();
    await Promise.all([loadLetters(), loadVoices()]);
    // Deep link #letters/l:<lid> (notifications) opens that letter, whatever its kind.
    async function deepLink(lid) {
      // Drop the sub-route once handled, so the same link (a second tap on the notification) fires again.
      if (location.hash === `#letters/l:${lid}`) history.replaceState(null, '', '#letters');
      const l = letters.find((x) => x.body.lid === lid);
      const card = [...lettersPane.querySelectorAll('[data-lid]')].find((n) => n.dataset.lid === lid) || null;
      if (l && l.body.mode === 'when') openWhen(l, card);
      else if (l && card) {
        card.scrollIntoView({ block: 'center' });
        // A time capsule only opens once its date has passed; before that the link shows the jar and how long is left.
        await openCapsule(l, card);
      } else if (!l) toast('That letter hasn\u2019t arrived on this phone yet.');
    }
    const mountLid = typeof api.sub === 'string' && api.sub.startsWith('l:') ? api.sub.slice(2) : null;
    // The shell only re-mounts when the sub-route changes, so a repeat of this mount's own link is handled here.
    const onHash = () => { if (mountLid && location.hash === `#letters/l:${mountLid}`) deepLink(mountLid); };
    window.addEventListener('hashchange', onHash);
    if (mountLid) await deepLink(mountLid);

    return {
      unmount() {
        alive = false;
        window.removeEventListener('hashchange', onHash);
        clearInterval(tickTimer);
        clearInterval(relTimer);
        closeView(true);
        writeSheet?.close();
        if (R.rec && R.rec.state !== 'inactive') { R.cancelled = true; try { R.rec.stop(); } catch {} }
        stopMic();
        dropPreview();
        for (const p of [...players]) p.destroy();
      },
    };
  },
};
