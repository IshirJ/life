// Us: the home screen. Order, top to bottom: who and where (hero), the heartbeat and our jar,
// what each of you is up to right now (mood, pinned note), a reason a day, today, morning and night,
// the counting, both clocks, then the daily little thing and on this day.
import { zoned, isAsleep, TZ } from '../core/api.js';
import { sfx, countUp } from '../core/fx.js';
import { factsOf, LABELS, US_LABELS } from './quiz.js';
import { upcoming, onDay, dayKey, clock, whenOf } from './plans.js';

const MOODS = ['Missing you', 'In class', 'At work', 'Out with friends', 'Tired', 'Happy', 'Busy', 'Sleeping'];
const DAY = 86400000;
const HOLD_FULL = 3000;
const clean = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T12:00:00Z`));
/** True when a section's inputs haven't changed since it was last built (then the caller skips the rebuild). */
const same = (node, sig) => { if (node._sig === sig) return true; node._sig = sig; return false; };
const refill = (node, ...kids) => { while (node.firstChild) node.removeChild(node.firstChild); node.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return node; };
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
/** Next yearly occurrence of a date, in whole days from today (0 = today). 29 Feb falls on 28 Feb in other years. */
export function daysToYearly(iso, today = startOfToday()) {
  const [, mo, da] = iso.split('-').map(Number);
  const at = (y) => new Date(y, mo - 1, Math.min(da, daysIn(y, mo - 1)));
  let next = at(today.getFullYear());
  if (next < today) next = at(today.getFullYear() + 1);
  return Math.round((next - today) / DAY);
}
/** True on the monthly day of `since` (the 12th, or the last day of a shorter month). */
export function monthlyToday(iso, now = new Date()) {
  const da = Number(iso.slice(8, 10));
  return now.getDate() === Math.min(da, daysIn(now.getFullYear(), now.getMonth()));
}
const ord = (d) => `${d}${(d % 10 > 3 || Math.floor((d % 100) / 10) === 1 || d % 10 === 0) ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10]}`;
const SAD = /\b(sad|tired|bad|stress|stressed|down|anxious|sick|upset|cry|crying|lonely|exhausted|overwhelmed|ugh|rough|hard)\b/i;
const validReason = (r) => typeof r.body?.text === 'string' && r.body.text.trim().length > 0 && r.body.text.length <= 240;
const dayIndex = () => Math.floor((startOfToday().getTime() - startOfToday().getTimezoneOffset() * 60000) / DAY);
const BLOB = 'M60 6c18 0 37 8 46 24s9 38 0 54-27 30-46 30S20 108 11 92 2 46 12 30 42 6 60 6z';

const okTz = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return TZ; } };
/** UTC offset of a zone at a moment, in minutes (handles DST and half/quarter-hour zones). */
export function offsetMin(tz, ts = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: okTz(tz), hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
    .formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
  return Math.round((asUtc - Math.floor(ts / 60000) * 60000) / 60000);
}
/** "3 h ahead", "1 h 30 min behind", "Same time": how far `them` is from `me`. */
export function gapText(meTz, themTz, ts = Date.now()) {
  const d = offsetMin(themTz, ts) - offsetMin(meTz, ts);
  if (d === 0) return 'Same time';
  const a = Math.abs(d), h = Math.floor(a / 60), m = a % 60;
  return `${h ? `${h} h` : ''}${h && m ? ' ' : ''}${m ? `${m} min` : ''} ${d > 0 ? 'ahead' : 'behind'}`;
}
/** Local YYYY-MM-DD for a ritual item; a goodnight sent before 6 am counts for the night before. */
export function ritualDay(item) {
  const tz = okTz(typeof item.body?.tz === 'string' ? item.body.tz : TZ);
  const shift = item.type === 'goodnight' ? 6 * 3600000 : 0;
  return dayKey(item.ts - shift, tz);
}
const prevKey = (k) => { const d = new Date(`${k}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };

export default {
  async mount(root, api) {
    const { el, icon, toast, sheet, haptic, relTime } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/us.css' }));
    root.classList.add('us-screen');
    const paired = () => api.pairing.paired();
    const P = () => api.partner;
    const M = () => api.me;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };
    const head = (title, action) => el('div.us-head', {}, el('h2.kicker', { text: title }), action || null);
    const page = el('div.us');
    root.appendChild(page);

    // ---------- hero: full bleed, a shared photo behind her name when there is one ----------
    const heroBg = el('div.hero-photo', { 'aria-hidden': 'true' });
    const heroName = el('h1.us-name');
    const heroWhere = el('div.hero-where');
    const heroState = el('div.us-state', {}, el('span.dot'), el('span'));
    const heroBody = el('div.hero-body', {}, heroName, heroWhere, heroState);
    const hero = el('header.us-hero', {},
      heroBg, el('div.hero-glow', { 'aria-hidden': 'true' }), el('div.hero-scrim', { 'aria-hidden': 'true' }),
      el('div.us-top', {}, el('span.logo-mini'), el('button.icon-btn.us-gear', { onclick: () => api.openSettings(), 'aria-label': 'Settings' }, icon('settings'))),
      heroBody);
    page.appendChild(hero);
    let bgF = '';
    const dirty = new Set();
    let flushT = 0, jarDrop = false;
    const flush = () => { flushT = 0; const fns = [...dirty]; dirty.clear(); for (const f of fns) { try { const p = f(); if (p && p.catch) p.catch(() => {}); } catch {} } };
    function later(...fns) { for (const f of fns) dirty.add(f); if (!flushT) flushT = setTimeout(flush, 150); }
    api.onCleanup(() => { clearTimeout(flushT); dirty.clear(); });
    const paintJarQ = () => { const d = jarDrop; jarDrop = false; return paintJar(d); };
    async function paintBg() {
      const photos = (await api.items.list('photo')).filter((p) => typeof p.body?.f === 'string' && p.body.f.length < 80);
      if (!photos.length) { bgF = ''; heroBg.classList.remove('on'); hero.classList.remove('has-photo'); return; }
      const pick = photos[dayIndex() % photos.length];
      const url = await api.files.url(pick.body.f);
      if (!url) return;
      if (bgF !== pick.body.f) { heroBg.style.backgroundImage = `url("${url}")`; bgF = pick.body.f; }
      heroBg.classList.add('on');
      hero.classList.add('has-photo');
    }
    function paintHero() {
      const p = P();
      const z = zoned(p.tz || TZ);
      heroName.textContent = p.name;
      heroWhere.textContent = paired() ? [clean(p.city, 40), z.label].filter(Boolean).join(' · ') : '';
      const on = paired() && api.presence.partnerOnline();
      const asleep = paired() && isAsleep(p);
      heroState.firstChild.className = `dot${on ? ' on' : asleep ? ' sleep' : ''}`;
      heroState.lastChild.textContent = !paired() ? `Waiting for ${p.name}` : on ? 'Here now' : asleep ? 'Probably asleep' : 'Away';
    }

    // ---------- invite (until paired), right under the hero ----------
    const invite = el('section.us-invite', { hidden: true });
    page.appendChild(invite);
    async function paintInvite() {
      if (paired()) { invite.hidden = true; return; }
      invite.hidden = false;
      const code = await api.pairing.current();
      refill(invite,
        el('h2.kicker', { text: `Send ${P().name} this code` }),
        code ? api.ui.inviteCode(code) : el('p.meta', { text: 'This code expired.' }),
        code ? el('div.grid2', {},
          el('button.btn.sm', { onclick: async () => { try { await navigator.clipboard.writeText(code); toast('Copied'); } catch { toast('Copy did not work here', { error: true }); } } }, 'Copy'),
          el('button.btn.sm', { onclick: () => (navigator.share ? navigator.share({ text: code }).catch(() => {}) : navigator.clipboard?.writeText(code).then(() => toast('Copied'), () => {})) }, 'Share'))
          : el('button.btn.primary.block', { onclick: async () => { try { await api.pairing.create(); paintInvite(); } catch (e) { toast(e.message, { error: true }); } } }, 'New code'));
    }

    // ---------- never need a code again: Face ID sign-in on both phones ----------
    const signin = el('section.us-signin', { hidden: true });
    page.appendChild(signin);
    async function paintSignin() {
      if (!paired() || !api.signin) { signin.hidden = true; return; }
      const mine = await api.fields.get(`keep.${M().person}`);
      const theirs = await api.fields.get(`keep.${P().person}`);
      const meOn = await api.signin.enabled(), meSup = await api.signin.supported();
      const themOn = theirs?.on === true;
      if (meOn && themOn) { signin.hidden = true; return; }
      signin.hidden = false;
      const rows = [];
      if (!meOn) rows.push(meSup
        ? el('div.signin-row', {}, el('div', {}, el('div.signin-t', { text: 'Turn on Face ID sign-in' }), el('div.meta', { text: 'If this app is ever deleted or re-added, you come straight back with everything. No code.' })),
            el('button.btn.primary.sm', { onclick: async (e) => { e.currentTarget.disabled = true; await api.signin.enable(); paintSignin(); } }, 'Turn on'))
        : el('div.meta', { text: 'Face ID sign-in needs iOS 18 or newer on this phone. Until then, keep a backup (Settings) and don\'t delete the app.' }));
      if (meOn && !themOn) rows.push(el('div.meta', { text: theirs?.sup === false ? `${P().name}'s phone needs iOS 18 for Face ID sign-in.` : `${P().name} hasn't turned on Face ID sign-in yet. Once both are on, you'll never need a code again.` }));
      else if (!themOn) rows.push(el('div.meta', { text: `${P().name} needs to turn it on too.` }));
      refill(signin, ...rows);
      void mine;
    }
    api.fields.on('keep.*', () => later(paintSignin));

    // ---------- heartbeat: hold to send ----------
    const R = 64, CIRC = 2 * Math.PI * R;
    const ring = svg('svg', { viewBox: '0 0 140 140', class: 'heart-prog', 'aria-hidden': 'true' });
    const arc = svg('circle', { cx: 70, cy: 70, r: R, class: 'heart-arc' });
    arc.style.strokeDasharray = `${CIRC}`; arc.style.strokeDashoffset = `${CIRC}`;
    ring.append(svg('circle', { cx: 70, cy: 70, r: R, class: 'heart-track' }), arc);
    const blob = svg('svg', { viewBox: '0 0 120 120', class: 'heart-blob', 'aria-hidden': 'true' });
    blob.appendChild(svg('path', { d: BLOB }));
    const heart = el('button.heart-btn', { 'aria-label': 'Hold to send a heartbeat' }, ring, blob, el('span.heart-ring'), el('span.heart-ring.r2'), icon('heart', 'lg'));
    const HINT = 'Hold to send a heartbeat';
    const hint = el('div.heart-hint', { text: HINT, 'aria-live': 'polite' });
    const lastTap = el('div.meta.heart-last');
    page.appendChild(el('section.us-heart', {}, heart, el('div.heart-text', {}, el('h2.heart-title', { text: 'Heartbeat' }), hint, lastTap)));
    let holdStart = 0, raf = 0, hintT = 0;
    const setHint = (t, back = 0) => { clearTimeout(hintT); hint.textContent = t; if (back) hintT = setTimeout(() => { hint.textContent = HINT; }, back); };
    const tick = () => {
      const ms = Date.now() - holdStart, t = Math.min(1, ms / HOLD_FULL);
      arc.style.strokeDashoffset = String(CIRC * (1 - t));
      heart.classList.toggle('full', t >= 1);
      hint.textContent = `${(ms / 1000).toFixed(1)} s`;
      raf = requestAnimationFrame(tick);
    };
    heart.addEventListener('pointerdown', (e) => {
      e.preventDefault(); heart.setPointerCapture?.(e.pointerId);
      clearTimeout(hintT); holdStart = Date.now(); heart.classList.add('holding'); haptic();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    });
    const release = async () => {
      if (!holdStart) return;
      cancelAnimationFrame(raf);
      const ms = Math.min(10000, Date.now() - holdStart);
      holdStart = 0;
      heart.classList.remove('holding', 'full');
      arc.style.strokeDashoffset = String(CIRC);
      if (ms < 250) { setHint('Hold a little longer', 2200); return; }
      sfx.beat(); haptic();
      setHint('Sent', 2600);
      heart.classList.remove('sent'); void heart.offsetWidth; heart.classList.add('sent');
      try { await api.items.put('tap', { ms }, { notice: `is thinking of you (held ${Math.round(ms / 1000) || 1} s)` }); }
      catch { setHint('Not sent. Try again', 3000); }
    };
    heart.addEventListener('pointerup', release);
    heart.addEventListener('pointercancel', release);
    heart.addEventListener('lostpointercapture', release);
    heart.addEventListener('contextmenu', (e) => e.preventDefault());
    async function paintLastTap() {
      const t = (await api.items.list('tap')).filter((x) => x.person === P().person).at(-1);
      lastTap.textContent = t && paired() ? `From ${P().name} · ${relTime(t.ts)}` : '';
    }
    api.items.on('tap', ({ item, local }) => {
      jarDrop = true; later(paintJarQ);
      if (local || item.person !== P().person) return;
      heart.classList.remove('pulse'); void heart.offsetWidth; heart.classList.add('pulse');
      sfx.arrive(); haptic();
      toast(`${P().name} is thinking of you`);
      later(paintLastTap);
    });

    // ---------- our jar: every heartbeat this week drops a little heart in ----------
    const jarSvg = svg('svg', { viewBox: '0 0 200 220', class: 'jar', 'aria-hidden': 'true' });
    const hearts = svg('g', {});
    jarSvg.append(
      svg('path', { class: 'jar-body', d: 'M62 30h76v14c0 6 8 10 14 18 10 14 16 34 16 62 0 54-30 84-68 84s-68-30-68-84c0-28 6-48 16-62 6-8 14-12 14-18z' }),
      hearts,
      svg('path', { class: 'jar-lid', d: 'M54 18h92a6 6 0 0 1 0 12H54a6 6 0 0 1 0-12z' }));
    const jarCount = el('span.jar-n.num', { text: '0' });
    const jarMeta = el('div.meta');
    page.appendChild(el('section.section.us-jar', {}, jarSvg, el('div.jar-text', {}, el('h2.kicker', { text: 'Our jar' }), el('div.jar-line', {}, jarCount, el('span.jar-unit', { text: 'this week' })), jarMeta)));
    const HEART = 'M0 3c-3-5-10-5-10 1 0 5 6 8 10 12 4-4 10-7 10-12 0-6-7-6-10-1z';
    const JAR_MAX = 42;
    let shownIds = new Set();
    async function paintJar(dropNew = false) {
      const since = Date.now() - 7 * DAY;
      const taps = (await api.items.list('tap')).filter((t) => t.ts > since);
      const mine = taps.filter((t) => t.person === M().person).length;
      countUp(jarCount, taps.length);
      jarMeta.textContent = !taps.length ? `Every heartbeat drops a heart in` : paired() ? `${mine} from you, ${taps.length - mine} from ${P().name}` : `${mine} from you`;
      const show = taps.slice(-JAR_MAX);
      while (hearts.firstChild) hearts.removeChild(hearts.firstChild);
      show.forEach((t, i) => {
        const row = Math.floor(i / 6), col = i % 6;
        const x = 54 + col * 18 + (row % 2 ? 9 : 0), y = 184 - row * 17;
        const h = svg('path', { d: HEART, transform: `translate(${x} ${y}) rotate(${((i * 37) % 30) - 15})`, class: `jar-heart${t.person === M().person ? ' mine' : ''}` });
        if (dropNew && !shownIds.has(t.id)) { const g = svg('g', { class: 'drop' }); g.appendChild(h); hearts.appendChild(g); } else hearts.appendChild(h);
      });
      shownIds = new Set(show.map((t) => t.id));
    }

    // ---------- right now: moods ----------
    const mood = el('section.section.us-mood');
    page.appendChild(mood);
    const setMood = (text) => api.items.put('field', { k: `mood.${M().person}`, v: { text, ts: Date.now() } }, { id: `f:mood.${M().person}`, notice: `is feeling: ${text}`, url: 'us' });
    async function paintMood() {
      const mine = await api.fields.get(`mood.${M().person}`);
      const theirs = paired() ? await api.fields.get(`mood.${P().person}`) : null;
      refill(mood,
        head('Right now', el('button.link-btn', { onclick: () => moodSheet(mine) }, mine?.text ? 'Change yours' : 'Set yours')),
        theirs?.text ? el('div.mood-them', {}, el('span.mood-who', { text: P().name }), el('span.mood-text', { text: clean(theirs.text, 80) }), theirs.ts ? el('span.cap', { text: relTime(theirs.ts) }) : null)
          : paired() ? el('p.meta', { text: `Nothing from ${P().name} yet` }) : null,
        el('div.meta.mood-mine', { text: mine?.text ? `You: ${clean(mine.text, 80)}` : 'You haven\'t set one' }),
        await care(theirs));
    }
    // When their mood sounds low, show what they said helps (from the quiz) and two quick things to do.
    async function care(theirs) {
      if (!paired() || !theirs?.text || !SAD.test(theirs.text) || Date.now() - (theirs.ts || 0) > DAY) return null;
      const f = (await factsOf(api, P().person)).self;
      if (!f.cheer && !f.snack) return null;
      return el('div.care', {},
        f.cheer ? el('div.care-row', {}, el('span.meta', { text: `What helps ${P().name} on a bad day` }), el('p.care-text', { text: clean(f.cheer, 200) })) : null,
        f.snack ? el('div.meta', { text: `Comfort snack: ${clean(f.snack, 80)}` }) : null,
        el('div.care-actions', {},
          el('button.btn.sm', { onclick: () => api.nav('letters') }, 'Write a letter'),
          el('button.btn.sm', { onclick: () => api.nav('draw', 'touch') }, 'Hold thumbs')));
    }
    function moodSheet(mine) {
      const custom = el('input.input', { placeholder: 'Or your own words', maxlength: 80, 'aria-label': 'Your own words', enterkeyhint: 'send' });
      sheet('Right now', (close) => {
        const go = async (t) => { t = t.trim().slice(0, 80); if (!t) { custom.focus(); return; } await setMood(t); haptic(); close(); };
        custom.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(custom.value); } });
        return el('div.stack',
          el('div.chips', {}, MOODS.map((m) => el(`button.chip${mine?.text === m ? '.on' : ''}`, { onclick: () => go(m) }, m))),
          custom,
          el('button.btn.primary.block', { onclick: () => go(custom.value) }, 'Share'));
      });
    }

    // ---------- pinned note ----------
    const note = el('section.section.us-note');
    page.appendChild(note);
    async function paintNote() {
      const theirs = paired() ? await api.fields.get(`note.${P().person}`) : null;
      const mine = await api.fields.get(`note.${M().person}`);
      refill(note,
        // One stable heading; who pinned it lives in the meta line under the note.
        head('Pinned note', el('button.link-btn', { onclick: () => noteSheet(mine) }, mine?.text ? 'Edit yours' : 'Leave one')),
        theirs?.text ? el('blockquote.note-text', { text: clean(theirs.text, 280) }) : el('p.meta', { text: paired() ? `Nothing pinned by ${P().name} yet` : 'Nothing pinned yet' }),
        theirs?.text ? el('div.cap.note-by', { text: [`From ${P().name}`, theirs.ts ? relTime(theirs.ts) : null].filter(Boolean).join(' · ') }) : null,
        mine?.text ? el('div.meta.note-mine', { text: `Yours: ${clean(mine.text, 280)}` }) : null);
    }
    function noteSheet(mine) {
      const ta = el('textarea.textarea', { maxlength: 280, placeholder: `Something for ${P().name} to find`, 'aria-label': 'Note' });
      ta.value = mine?.text || '';
      const left = el('span.cap.note-left');
      const upd = () => { left.textContent = `${280 - ta.value.length} left`; };
      ta.addEventListener('input', upd); upd();
      const save = async (text, close) => {
        close();
        await api.items.put('field', { k: `note.${M().person}`, v: { text, ts: Date.now() } }, { id: `f:note.${M().person}`, notice: text ? `left you a note: “${text.slice(0, 90)}”` : null });
        toast(text ? 'Pinned' : 'Note removed');
      };
      sheet('Pinned note', (close) => el('div.stack', ta, left,
        el('button.btn.primary.block', { onclick: () => { const t = ta.value.trim().slice(0, 280); if (!t) { ta.focus(); return; } save(t, close); } }, 'Pin it'),
        mine?.text ? el('button.btn.block.ghost', { onclick: () => save('', close) }, 'Remove my note') : null));
    }

    // ---------- a reason a day: each of you adds reasons; the other sees one a day ----------
    const reason = el('section.section.us-reason', { hidden: true });
    page.appendChild(reason);
    async function paintReason() {
      if (!paired()) { reason.hidden = true; return; }
      const all = (await api.items.list('reason')).filter(validReason).sort((a, b) => a.ts - b.ts);
      const theirs = all.filter((r) => r.person === P().person), mine = all.filter((r) => r.person === M().person);
      reason.hidden = false;
      const iDay = theirs.length ? dayIndex() % theirs.length : -1;
      if (same(reason, [P().name, theirs.length, iDay, theirs[iDay]?.id, mine.length].join('|'))) return;
      const add = el('button.link-btn', { onclick: reasonSheet }, mine.length ? `Add another for ${P().name}` : `Write one for ${P().name}`);
      const foot = el('div.us-foot', {}, el('span.meta', { text: mine.length ? `${mine.length} written by you` : '' }), add);
      if (theirs.length) {
        const i = dayIndex() % theirs.length;
        refill(reason,
          el('div.reason-card', {},
            el('div.reason-head', { text: `Why ${P().name} loves you` }),
            el('p.reason-text', { text: clean(theirs[i].body.text.trim(), 240) }),
            el('div.cap', { text: theirs.length > 1 ? `${i + 1} of ${theirs.length} · a new one each day` : 'A new one each day' })),
          foot);
      } else {
        refill(reason, head('A reason a day'), el('p.meta', { text: `Write why you love ${P().name}. One shows on ${P().name}'s phone each day.` }), foot);
      }
    }
    function reasonSheet() {
      const ta = el('textarea.textarea', { maxlength: 240, placeholder: 'I love you because…', 'aria-label': 'Reason' });
      let busy = false;
      sheet(`For ${P().name}`, (close) => el('div.stack', ta,
        el('p.meta', { text: `${P().name} sees one a day, in turn.` }),
        el('button.btn.primary.block', { onclick: async () => {
          const text = ta.value.trim().slice(0, 240);
          if (!text) { ta.focus(); return; }
          if (busy) return; busy = true;
          await api.items.put('reason', { text }, { notice: 'wrote a new reason they love you', url: 'us' });
          sfx.done(); haptic(); close(); toast('Saved');
        } }, 'Save')));
    }
    api.items.on('reason', () => later(paintReason));

    // ---------- today / next on the calendar ----------
    const plans = el('section.section.us-plans');
    page.appendChild(plans);
    async function paintPlans() {
      const today = await onDay(api, dayKey(Date.now(), M().tz || TZ));
      const next = today.length ? [] : (await upcoming(api)).slice(0, 1);
      const line = (p) => {
        const b = p.body, mine = p.person === M().person;
        return el(`button.plan-mini${mine ? '' : '.theirs'}`, { onclick: () => api.nav('plans', b.d || dayKey(b.at, M().tz || TZ)) },
          el('span.plan-mini-who', { text: mine ? 'You' : P().name }),
          el('span.plan-mini-t', { text: clean(b.title, 60) }),
          el('span.meta', { text: today.length ? (b.d ? 'All day' : clock(b.at, M().tz)) : whenOf(b, M().tz) }));
      };
      refill(plans,
        head(today.length ? 'Today' : 'Next up', el('button.link-btn', { onclick: () => api.nav('plans') }, 'Calendar')),
        today.length ? today.slice(0, 4).map(line) : next.length ? next.map(line) : el('p.meta', { text: paired() ? `Add your day so ${P().name} can see it` : 'Nothing planned yet' }),
        today.length > 4 ? el('button.link-btn', { onclick: () => api.nav('plans') }, `${today.length - 4} more today`) : null);
    }

    // ---------- morning and night ----------
    const ritual = el('section.section.us-ritual');
    page.appendChild(ritual);
    async function paintRitual() {
      const gn = await api.items.list('goodnight'), gm = await api.items.list('goodmorning');
      const today = dayKey(Date.now(), TZ), tonight = dayKey(Date.now() - 6 * 3600000, TZ);
      const sentGm = gm.some((x) => x.person === M().person && ritualDay(x) === today);
      const sentGn = gn.some((x) => x.person === M().person && ritualDay(x) === tonight);
      const days = (person) => new Set(gn.filter((x) => x.person === person).map(ritualDay));
      const a = days(M().person), b = days(P().person);
      let streak = 0, k = a.has(tonight) && b.has(tonight) ? tonight : prevKey(tonight);
      while (a.has(k) && b.has(k) && streak < 3660) { streak++; k = prevKey(k); }
      const last = [...gn, ...gm].filter((x) => x.person === P().person).sort((x, y) => y.ts - x.ts)[0];
      const n = el('span.num.streak-n', { text: ritual.querySelector('.streak-n')?.textContent || '0' });
      const btn = (type, sent, ic, label) => el(`button.btn${sent ? '.done' : ''}`, { disabled: sent, 'aria-pressed': String(sent), onclick: () => send(type) }, icon(sent ? 'check' : ic, 'sm'), sent ? 'Sent' : label);
      refill(ritual,
        head('Morning and night', paired() && streak > 0 ? el('span.meta.streak', {}, n, streak === 1 ? ' night in a row' : ' nights in a row') : null),
        el('div.ritual', {}, btn('goodmorning', sentGm, 'sun', 'Good morning'), btn('goodnight', sentGn, 'moon', 'Goodnight')),
        last && paired() ? el('div.meta', { text: `${P().name} said ${last.type === 'goodnight' ? 'goodnight' : 'good morning'} ${relTime(last.ts)}` }) : null);
      countUp(n, streak);
    }
    let sending = false;
    async function send(type) {
      if (sending) return; sending = true;
      try { await api.items.put(type, { tz: TZ }); haptic(); sfx.done(); } finally { sending = false; }
    }

    // ---------- counting ----------
    const count = el('section.section.us-count');
    page.appendChild(count);
    const localBday = () => { try { const v = localStorage.getItem('hw.bday') || ''; return isDate(v) ? v : ''; } catch { return ''; } };
    async function paintCount() {
      const meet = await api.fields.get('meet.next');
      const since = await api.fields.get('together.since');
      const dating = await api.fields.get('together.dating');
      const big = [];
      if (meet?.date && isDate(meet.date)) {
        const d = Math.round((new Date(`${meet.date}T00:00:00`) - startOfToday()) / DAY);
        if (d >= 0) big.push(['meet', d, d === 0 ? `Together today${meet.place ? `, ${clean(meet.place, 30)}` : ''}` : `${d === 1 ? 'day' : 'days'} until ${meet.place ? clean(meet.place, 30) : 'you meet'}`, true]);
      }
      if (isDate(since)) {
        const d = Math.round((startOfToday() - new Date(`${since}T00:00:00`)) / DAY);
        if (d >= 0) big.push(['since', d, d === 1 ? 'day together' : 'days together', false]);
      }
      const lines = [];
      const yearly = (label, iso) => { const a = daysToYearly(iso); lines.push(el(`div.cnt-line${a === 0 ? '.today' : ''}`, {}, el('span', { text: label }), el('span.meta', { text: a === 0 ? 'Today' : a === 1 ? 'Tomorrow' : `In ${a} days` }))); };
      let monthly = null;
      if (isDate(since)) {
        if (monthlyToday(since) && daysToYearly(since) !== 0 && startOfToday() > new Date(`${since}T00:00:00`)) monthly = el('div.cnt-monthly', { text: `Happy ${ord(Number(since.slice(8, 10)))}` });
        yearly('Exclusive anniversary', since);
      }
      if (isDate(dating)) yearly('Dating anniversary', dating);
      const bday = localBday();
      if (bday) yearly(`${P().name}'s birthday`, bday);
      const nums = big.map(([key, n, label, hi]) => {
        const num = el(`span.cnt-num.num${hi ? '.hi' : ''}`, { text: '0' });
        countUp(num, n, { format: (v) => v.toLocaleString() });
        return el('div.cnt', { dataset: { key } }, num, el('div.meta', { text: label }));
      });
      refill(count,
        head('Counting', el('button.link-btn', { onclick: datesSheet }, big.length || lines.length ? 'Edit dates' : 'Add dates')),
        monthly,
        nums.length ? el('div.cnt-grid', {}, nums) : null,
        lines.length ? el('div.cnt-lines', {}, lines) : null,
        !nums.length && !lines.length ? el('p.meta', { text: 'Your next visit, anniversaries and a birthday' }) : null);
    }
    // Their birthday is kept on this phone only: never synced, so it stays a surprise.
    async function datesSheet() {
      const meet = (await api.fields.get('meet.next')) || {};
      const since = (await api.fields.get('together.since')) || '';
      const dating = (await api.fields.get('together.dating')) || '';
      const d = el('input.input', { type: 'date', value: meet.date || '', 'aria-label': 'Next time together' });
      const p = el('input.input', { placeholder: 'Where', maxlength: 30, value: meet.place || '', 'aria-label': 'Where' });
      const s = el('input.input', { type: 'date', value: since, 'aria-label': 'Exclusive since' });
      const g = el('input.input', { type: 'date', value: dating, 'aria-label': 'Started dating' });
      const bd = el('input.input', { type: 'date', value: localBday(), 'aria-label': `${P().name}'s birthday` });
      const field = (label, ...control) => el('label.field', {}, el('span.cap', { text: label }), ...control);
      sheet('Dates', (close) => el('div.stack.form',
        el('div.field', {}, el('span.cap', { text: 'Next time together' }), d, p),
        field('Exclusive since', s),
        field('Started dating', g),
        field(`${P().name}'s birthday · only on this phone`, bd),
        el('button.btn.primary.block', { onclick: async () => {
          for (const x of [d, s, g, bd]) if (x.value && !isDate(x.value)) { x.focus(); toast('Check that date', { error: true }); return; }
          const place = p.value.trim().slice(0, 30);
          if (d.value !== (meet.date || '') || place !== (meet.place || '')) await api.fields.set('meet.next', d.value ? { date: d.value, place } : null);
          if (s.value !== since) await api.fields.set('together.since', s.value || null);
          if (g.value !== dating) await api.fields.set('together.dating', g.value || null);
          try { if (bd.value) localStorage.setItem('hw.bday', bd.value); else localStorage.removeItem('hw.bday'); } catch {}
          paintCount();
          close();
        } }, 'Save')));
    }

    // ---------- both clocks ----------
    const times = el('section.section.us-times');
    page.appendChild(times);
    function paintTimes() {
      const cell = (label, prof, cls) => { const z = zoned(prof.tz || TZ); return el(`div.ut.${cls}`, {}, el('div.meta', { text: label }), el('div.ut-time.num', { text: z.label }), el('div.meta', { text: [clean(prof.city, 40), z.weekday].filter(Boolean).join(' · ') })); };
      const kids = [cell('You', M(), 'me')];
      if (paired()) {
        kids.push(cell(P().name, P(), 'them'));
        const g = gapText(M().tz || TZ, P().tz || TZ);
        kids.push(el('div.ut-diff.meta', { text: g === 'Same time' ? 'Same time as you' : `${P().name} is ${g}` }));
      }
      refill(times, kids);
    }

    // ---------- a little thing: one of their quiz answers, a different one each day ----------
    const fact = el('section.section.us-fact', { hidden: true });
    page.appendChild(fact);
    async function paintFact() {
      if (!paired()) { fact.hidden = true; return; }
      const f = await factsOf(api, P().person);
      const pool = [
        ...Object.keys(LABELS).filter((q) => f.self[q] && q !== 'cheer').map((q) => [LABELS[q], f.self[q]]),
        ...Object.keys(US_LABELS).filter((q) => f.us[q] && q !== 'met').map((q) => [US_LABELS[q], f.us[q]]),
      ];
      fact.hidden = false;
      if (!pool.length) {
        refill(fact, head(`All about ${P().name}`, el('button.link-btn', { onclick: () => api.nav('quiz') }, 'Our quiz')),
          el('p.meta', { text: `When ${P().name} answers the quiz, one answer shows here each day.` }));
        return;
      }
      const [label, value] = pool[dayIndex() % pool.length];
      refill(fact,
        head(`A little thing about ${P().name}`, el('button.link-btn', { onclick: () => api.nav('about') }, 'See all')),
        el('button.fact-card', { onclick: () => api.nav('about') }, el('span.meta', { text: label }), el('span.fact-text', { text: clean(value, 200) })));
    }

    // ---------- on this day: photos from this date in earlier months ----------
    const otd = el('section.section.us-otd', { hidden: true });
    page.appendChild(otd);
    async function paintOtd() {
      const now = new Date();
      const hits = (await api.items.list('photo')).filter((p) => { const d = new Date(p.ts); return d.getDate() === now.getDate() && (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) && d < now && typeof p.body?.f === 'string'; });
      if (!hits.length) { otd.hidden = true; return; }
      const p = hits[hits.length - 1];
      const d = new Date(p.ts);
      const months = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
      const url = await api.files.url(p.body.f);
      otd.hidden = false;
      refill(otd,
        head('On this day'),
        el('button.otd-card', { onclick: () => api.nav('photos', `view:${p.id}`) },
          url ? el('img', { src: url, alt: '' }) : el('span.otd-ph', { 'aria-hidden': 'true' }, icon('image')),
          el('div.otd-main', {}, el('div.otd-when', { text: months % 12 === 0 ? `${months / 12} year${months > 12 ? 's' : ''} ago` : `${months} month${months > 1 ? 's' : ''} ago` }), typeof p.body.caption === 'string' && p.body.caption ? el('div.meta', { text: clean(p.body.caption, 80) }) : null)));
    }

    // ---------- wiring ----------
    // Item and field events are coalesced: each section is marked dirty and painted at most once per ~150 ms,
    // so a big history resync with Us open doesn't rebuild the page once per item.
    const paintAll = () => { paintHero(); paintInvite(); paintBg(); paintLastTap(); paintJar(); paintMood(); paintNote(); paintReason(); paintPlans(); paintRitual(); paintCount(); paintTimes(); paintFact(); paintOtd(); };
    paintAll();
    let lastDay = dayKey(Date.now(), TZ);
    const timer = setInterval(() => {
      paintHero(); paintTimes(); paintLastTap();
      const k = dayKey(Date.now(), TZ);
      if (k !== lastDay) { lastDay = k; paintAll(); } else paintRitual();
    }, 15000);
    // Scrolling fades the hero text and lets the photo drift up a little slower than the page.
    let sraf = 0;
    const onScroll = () => { cancelAnimationFrame(sraf); sraf = requestAnimationFrame(() => {
      const y = Math.max(0, Math.min(400, window.scrollY));
      heroBody.style.opacity = String(Math.max(0, 1 - y / 320));
      heroBg.style.transform = `translate3d(0, ${y * 0.35}px, 0) scale(1.06)`;
    }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    api.onCleanup(() => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(sraf); });
    const ALL = [paintHero, paintInvite, paintSignin, paintBg, paintLastTap, paintJarQ, paintMood, paintNote, paintReason, paintPlans, paintRitual, paintCount, paintTimes, paintFact, paintOtd];
    api.pairing.on(() => later(...ALL));
    api.presence.on(() => later(paintHero));
    api.fields.on('mood.*', () => later(paintMood));
    api.fields.on('note.*', () => later(paintNote));
    api.fields.on('meet.next', () => later(paintCount));
    api.fields.on('together.*', () => later(paintCount));
    api.fields.on('profile.*', () => later(...ALL));
    api.items.on('quiz', () => later(paintFact, paintMood));
    api.items.on('plan', () => later(paintPlans));
    api.items.on('photo', () => later(paintBg, paintOtd));
    api.files.on(() => later(paintBg, paintOtd));
    api.items.on('goodnight', () => later(paintRitual));
    api.items.on('goodmorning', () => later(paintRitual));
    return { unmount() { clearInterval(timer); cancelAnimationFrame(raf); clearTimeout(hintT); } };
  },
};
