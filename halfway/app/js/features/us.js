// Us: the home screen. Their name and time, the hold-to-send heart, moods, the note,
// a reason a day, a daily little thing from their quiz answers, the countdowns and the ritual.
import { zoned, isAsleep, TZ } from '../core/api.js';
import { factsOf, LABELS, US_LABELS } from './quiz.js';
import { upcoming, onDay, dayKey, when, clock, whenOf } from './plans.js';

const MOODS = ['Missing you', 'In class', 'At work', 'Out with friends', 'Tired', 'Happy', 'Busy', 'Sleeping'];
const DAY = 86400000;
const utcDay = (ts = Date.now()) => Math.floor(ts / DAY);
const clean = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const refill = (node, ...kids) => { while (node.firstChild) node.removeChild(node.firstChild); node.append(...kids.flat(Infinity).filter((k) => k != null && k !== false)); return node; };
const startOfToday = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
function daysToYearly(iso) {
  const d = new Date(`${iso}T12:00:00`), t = startOfToday();
  let next = new Date(t.getFullYear(), d.getMonth(), d.getDate());
  if (next < t) next = new Date(t.getFullYear() + 1, d.getMonth(), d.getDate());
  return Math.round((next - t) / DAY);
}
const ord = (d) => `${d}${(d % 10 > 3 || Math.floor((d % 100) / 10) === 1 || d % 10 === 0) ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10]}`;
const SAD = /\b(sad|tired|bad|stress|stressed|down|anxious|sick|upset|cry|crying|lonely|missing|miss|exhausted|overwhelmed|ugh|rough|hard)\b/i;
const validReason = (r) => typeof r.body?.text === 'string' && r.body.text.trim().length > 0 && r.body.text.length <= 240;
const dayIndex = () => Math.floor(startOfToday().getTime() / DAY);
const BLOB = 'M60 6c18 0 37 8 46 24s9 38 0 54-27 30-46 30S20 108 11 92 2 46 12 30 42 6 60 6z';

export default {
  async mount(root, api) {
    const { el, icon, toast, sheet, haptic, relTime } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/us.css' }));
    const paired = () => api.pairing.paired();
    const P = () => api.partner; // nickname I gave them, else their name, else 'your person'
    const M = () => api.me;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); return n; };

    const today = el('span.logo-mini');
    root.appendChild(el('div.us-top', {}, today, el('button.icon-btn', { onclick: () => api.openSettings(), 'aria-label': 'Settings' }, icon('settings'))));
    const page = el('div.us');
    root.appendChild(page);

    // ---------- invite (until paired) ----------
    const invite = el('div.us-invite.paper', { hidden: true });
    page.appendChild(invite);
    async function paintInvite() {
      if (paired()) { invite.hidden = true; return; }
      invite.hidden = false;
      const code = await api.pairing.current();
      refill(invite,
        el('div.kicker', { text: 'Invite your person' }),
        code ? api.ui.inviteCode(code) : el('p.muted', { text: 'Your code expired.' }),
        code ? el('div.grid2', {},
          el('button.btn.sm', { onclick: async () => { await navigator.clipboard?.writeText(code); toast('Copied'); } }, 'Copy'),
          el('button.btn.sm', { onclick: () => navigator.share?.({ text: code }).catch(() => {}) }, 'Share'))
          : el('button.btn.primary.block', { onclick: async () => { try { await api.pairing.create(); paintInvite(); } catch (e) { toast(e.message, { error: true }); } } }, 'New code'));
    }

    // ---------- hero ----------
    const heroWhere = el('div.meta');
    const heroName = el('h1.us-name');
    const heroState = el('div.us-state', {}, el('span.dot'), el('span'));
    const heroBg = el('div.hero-photo', { 'aria-hidden': 'true' });
    page.appendChild(el('header.us-hero', {}, heroBg, heroName, heroWhere, heroState));
    // One of your shared photos behind her name, a different one each day.
    async function paintBg() {
      const photos = (await api.items.list('photo')).filter((p) => typeof p.body?.f === 'string');
      if (!photos.length) { heroBg.classList.remove('on'); return; }
      const pick = photos[Math.floor(Date.now() / DAY) % photos.length];
      const url = await api.files.url(pick.body.f);
      if (!url) return;
      heroBg.style.backgroundImage = `url("${url}")`;
      heroBg.classList.add('on');
      heroBg.closest('.us-hero').classList.add('has-photo');
    }
    function paintHero() {
      const p = P();
      const z = zoned(p.tz || TZ);
      heroWhere.textContent = paired() ? [clean(p.city, 40), z.label].filter(Boolean).join(' · ') : 'Not paired yet';
      heroName.textContent = p.name;
      const on = paired() && api.presence.partnerOnline();
      const asleep = paired() && isAsleep(p);
      heroState.firstChild.className = `dot${on ? ' on' : asleep ? ' sleep' : ''}`;
      heroState.lastChild.textContent = !paired() ? 'Send the code above' : on ? 'Here now' : asleep ? 'Probably asleep' : 'Away';
    }

    // ---------- heart ----------
    const blob = svg('svg', { viewBox: '0 0 120 120', class: 'heart-blob', 'aria-hidden': 'true' });
    blob.appendChild(svg('path', { d: BLOB }));
    const fill = el('span.heart-fill');
    const heart = el('button.heart-btn', { 'aria-label': 'Hold to send a heartbeat' }, fill, blob, el('span.heart-ring'), icon('heart', 'lg'));
    const hint = el('div.heart-hint', { text: 'Hold to send a heartbeat' });
    const lastTap = el('div.meta');
    page.appendChild(el('section.us-heart', {}, heart, el('div.heart-text', {}, el('div.heart-title', { text: 'Heartbeat' }), hint, lastTap)));
    // ---------- a reason a day: each of you adds reasons; the other sees one a day ----------
    const reason = el('section.us-reason', { hidden: true });
    page.appendChild(reason);
    async function paintReason() {
      if (!paired()) { reason.hidden = true; return; }
      const all = (await api.items.list('reason')).filter(validReason).sort((a, b) => a.ts - b.ts);
      const theirs = all.filter((r) => r.person === P().person), mine = all.filter((r) => r.person === M().person);
      reason.hidden = false;
      const add = el('button.link-btn', { onclick: reasonSheet }, mine.length ? `Add another for ${P().name}` : `Write one for ${P().name}`);
      if (theirs.length) {
        const i = dayIndex() % theirs.length;
        refill(reason,
          el('div.reason-card', {},
            el('div.reason-head', { text: `Why ${P().name} loves you` }),
            el('p.reason-text', { text: clean(theirs[i].body.text.trim(), 240) }),
            el('div.meta', { text: theirs.length > 1 ? `Reason ${i + 1} of ${theirs.length}. A different one tomorrow.` : 'More will show up here, one a day.' })),
          el('div.row.between', {}, el('span.meta', { text: mine.length ? `${mine.length} from you` : '' }), add));
      } else {
        refill(reason,
          el('div.reason-card.blank', {},
            el('div.reason-head', { text: 'A reason a day' }),
            el('p.meta', { text: `Write the reasons you love ${P().name}. One shows up on ${P().name}'s phone each day.` })),
          el('div.row.between', {}, el('span.meta', { text: mine.length ? `${mine.length} from you` : '' }), add));
      }
    }
    function reasonSheet() {
      const ta = el('textarea.textarea', { maxlength: 240, placeholder: `I love you because…`, 'aria-label': 'Reason' });
      sheet(`For ${P().name}`, (close) => el('div.stack', ta,
        el('p.meta', { text: `${P().name} sees one reason a day, in turn.` }),
        el('button.btn.primary.block', { onclick: async () => {
          const text = ta.value.trim().slice(0, 240);
          if (!text) return;
          await api.items.put('reason', { text }, { notice: 'wrote a new reason they love you', url: 'us' });
          api.sfx?.done(); haptic(); close(); toast('Saved'); paintReason();
        } }, 'Save')));
    }
    api.items.on('reason', () => paintReason());

    let holdStart = 0, raf = 0;
    const tick = () => { const t = Math.min(1, (Date.now() - holdStart) / 3000); fill.style.transform = `scale(${0.2 + t * 0.8})`; fill.style.opacity = String(0.12 + t * 0.25); hint.textContent = `${((Date.now() - holdStart) / 1000).toFixed(1)} s`; raf = requestAnimationFrame(tick); };
    heart.addEventListener('pointerdown', (e) => { e.preventDefault(); heart.setPointerCapture?.(e.pointerId); holdStart = Date.now(); heart.classList.add('holding'); haptic(); raf = requestAnimationFrame(tick); });
    const release = async () => {
      if (!holdStart) return;
      cancelAnimationFrame(raf);
      const ms = Math.min(10000, Date.now() - holdStart);
      holdStart = 0;
      heart.classList.remove('holding');
      fill.style.transform = 'scale(0)'; fill.style.opacity = '0';
      if (ms < 250) { hint.textContent = 'Hold a little longer'; return; }
      await api.items.put('tap', { ms }, { notice: `is thinking of you (held ${Math.round(ms / 1000) || 1} s)` });
      api.sfx?.beat();
      hint.textContent = 'Sent';
      haptic();
    };
    heart.addEventListener('pointerup', release);
    heart.addEventListener('pointercancel', release);
    heart.addEventListener('contextmenu', (e) => e.preventDefault());
    async function paintLastTap() {
      const t = (await api.items.list('tap')).filter((x) => x.person === P().person).at(-1);
      lastTap.textContent = t ? `From ${P().name} · ${relTime(t.ts)}` : '';
    }
    api.items.on('tap', ({ item, local }) => {
      paintJar(true);
      if (local || item.person !== P().person) return;
      heart.classList.remove('pulse'); void heart.offsetWidth; heart.classList.add('pulse');
      toast(`${P().name} is thinking of you`);
      paintLastTap();
    });

    // ---------- our jar: every heartbeat this week drops a little heart in ----------
    const jarSvg = svg('svg', { viewBox: '0 0 200 220', class: 'jar', 'aria-hidden': 'true' });
    const hearts = svg('g', {});
    jarSvg.append(
      svg('path', { class: 'jar-body', d: 'M62 30h76v14c0 6 8 10 14 18 10 14 16 34 16 62 0 54-30 84-68 84s-68-30-68-84c0-28 6-48 16-62 6-8 14-12 14-18z' }),
      hearts,
      svg('path', { class: 'jar-lid', d: 'M54 18h92a6 6 0 0 1 0 12H54a6 6 0 0 1 0-12z' }));
    const jarCount = el('div.jar-n.num');
    const jarMeta = el('div.meta');
    page.appendChild(el('section.section.us-jar', {}, jarSvg, el('div.jar-text', {}, el('div.kicker', { text: 'Our jar' }), jarCount, jarMeta)));
    const HEART = 'M0 3c-3-5-10-5-10 1 0 5 6 8 10 12 4-4 10-7 10-12 0-6-7-6-10-1z';
    let shown = 0;
    async function paintJar(dropNew = false) {
      const since = Date.now() - 7 * DAY;
      const taps = (await api.items.list('tap')).filter((t) => t.ts > since);
      const mine = taps.filter((t) => t.person === M().person).length;
      jarCount.textContent = String(taps.length);
      jarMeta.textContent = taps.length ? `heartbeats this week · ${mine} from you, ${taps.length - mine} from ${P().name}` : 'Fills up with every heartbeat this week';
      const n = Math.min(taps.length, 42);
      while (hearts.firstChild) hearts.removeChild(hearts.firstChild);
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / 6), col = i % 6;
        const x = 54 + col * 18 + (row % 2 ? 9 : 0), y = 184 - row * 17;
        const t = taps[taps.length - n + i];
        const h = svg('path', { d: HEART, transform: `translate(${x} ${y}) rotate(${((i * 37) % 30) - 15})`, class: `jar-heart${t.person === M().person ? ' mine' : ''}` });
        if (dropNew && i >= shown) { const g = svg('g', { class: 'drop' }); g.appendChild(h); hearts.appendChild(g); } else hearts.appendChild(h);
      }
      shown = n;
    }

    // ---------- times ----------
    const times = el('section.section.us-times');
    page.appendChild(times);
    const tzOffset = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = TZ; } const d = new Date(); return (new Date(d.toLocaleString('en-US', { timeZone: tz })) - new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }))) / 3600000; };
    function paintTimes() {
      const cell = (label, prof, cls) => { const z = zoned(prof.tz || TZ); return el(`div.ut.${cls}`, {}, el('div.meta', { text: label }), el('div.ut-time.num', { text: z.label }), el('div.cap', { text: prof.city || z.date })); };
      const kids = [cell('You', M(), 'me')];
      if (paired()) {
        kids.push(cell(P().name, P(), 'them'));
        const diff = tzOffset(P().tz || TZ) - tzOffset(M().tz || TZ);
        const h = Math.abs(diff);
        kids.push(el('div.ut-diff.cap', { text: diff === 0 ? 'Same time' : `${Number.isInteger(h) ? h : h.toFixed(1)} h ${diff > 0 ? 'ahead' : 'behind'}` }));
      }
      refill(times, kids);
    }

    // ---------- right now ----------
    const mood = el('section.section.us-mood');
    page.appendChild(mood);
    // Mood goes out with a notification that says what it is.
    const setMood = (text) => api.items.put('field', { k: `mood.${M().person}`, v: { text, ts: Date.now() } }, { id: `f:mood.${M().person}`, notice: `is feeling: ${text}`, url: 'us' });
    async function paintMood() {
      const mine = await api.fields.get(`mood.${M().person}`);
      const theirs = await api.fields.get(`mood.${P().person}`);
      refill(mood,
        el('div.row.between', {}, el('div.kicker', { text: 'Right now' }), el('button.link-btn', { onclick: moodSheet }, 'Set yours')),
        paired() && theirs?.text ? el('div.mood-them', {}, el('span.mood-text', { text: clean(theirs.text, 80) }), theirs.ts ? el('span.cap', { text: `  ${relTime(theirs.ts)}` }) : null) : null,
        el('div.cap', { text: mine ? `You: ${clean(mine.text, 80)}` : 'You haven\'t set one' }),
        await care(theirs));
    }
    // When their mood sounds low, show what they said helps (from the quiz) and two quick things to do.
    async function care(theirs) {
      if (!paired() || !theirs?.text || !SAD.test(theirs.text) || Date.now() - (theirs.ts || 0) > DAY) return null;
      const f = (await factsOf(api, P().person)).self;
      if (!f.cheer && !f.snack) return null;
      return el('div.care', {},
        f.cheer ? el('div', {}, el('span.meta', { text: `${P().name} says this helps on a bad day` }), el('p.care-text', { text: clean(f.cheer, 200) })) : null,
        f.snack ? el('div.meta', { text: `Comfort snack: ${clean(f.snack, 80)}` }) : null,
        el('div.care-actions', {},
          el('button.btn.sm', { onclick: () => api.nav('letters') }, 'Write a letter'),
          el('button.btn.sm', { onclick: () => api.nav('draw', 'touch') }, 'Hold thumbs')));
    }
    function moodSheet() {
      const custom = el('input.input', { placeholder: 'Or your own words', maxlength: 80 });
      sheet('Right now', (close) => el('div.stack',
        el('div.chips', {}, MOODS.map((m) => el('button.chip', { onclick: async () => { await setMood(m); close(); } }, m))),
        custom,
        el('button.btn.primary.block', { onclick: async () => { const t = custom.value.trim(); if (!t) return; await setMood(t.slice(0, 80)); close(); } }, 'Share')));
    }

    // ---------- note ----------
    const note = el('section.section.us-note');
    page.appendChild(note);
    async function paintNote() {
      const theirs = await api.fields.get(`note.${P().person}`);
      const mine = await api.fields.get(`note.${M().person}`);
      refill(note,
        el('div.row.between', {}, el('div.kicker', { text: theirs?.text ? `From ${P().name}` : 'Note' }), el('button.link-btn', { onclick: () => noteSheet(mine) }, mine?.text ? 'Edit yours' : 'Leave one')),
        theirs?.text ? el('blockquote.note-text', { text: clean(theirs.text, 280) }) : el('p.cap', { text: 'Nothing pinned yet' }),
        theirs?.ts ? el('div.cap', { text: relTime(theirs.ts) }) : null);
    }
    function noteSheet(mine) {
      const ta = el('textarea.textarea', { maxlength: 280, placeholder: `Something for ${P().name} to find`, 'aria-label': 'Note' });
      ta.value = mine?.text || '';
      sheet('Note', (close) => el('div.stack', ta,
        el('button.btn.primary.block', { onclick: async () => { await api.items.put('field', { k: `note.${M().person}`, v: { text: ta.value.trim().slice(0, 280), ts: Date.now() } }, { id: `f:note.${M().person}`, notice: ta.value.trim() ? `left you a note: “${ta.value.trim().slice(0, 90)}”` : null }); close(); toast('Pinned'); } }, 'Pin it')));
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
      if (!pool.length) {
        fact.hidden = false;
        refill(fact,
          el('div.row.between', {}, el('div.kicker', { text: `All about ${P().name}` }), el('button.link-btn', { onclick: () => api.nav('quiz') }, 'Our quiz')),
          el('p.meta', { text: `When ${P().name} answers the quiz, a little thing shows up here every day.` }));
        return;
      }
      const [label, value] = pool[dayIndex() % pool.length];
      fact.hidden = false;
      refill(fact,
        el('div.row.between', {}, el('div.kicker', { text: `A little thing about ${P().name}` }), el('button.link-btn', { onclick: () => api.nav('about') }, 'See all')),
        el('button.fact-card', { onclick: () => api.nav('about') }, el('span.meta', { text: label }), el('span.fact-text', { text: clean(value, 200) })));
    }

    // ---------- on this day: photos from this date in earlier months ----------
    const otd = el('section.section.us-otd', { hidden: true });
    page.appendChild(otd);
    async function paintOtd() {
      const now = new Date();
      const hits = (await api.items.list('photo')).filter((p) => { const d = new Date(p.ts); return d.getDate() === now.getDate() && (d.getMonth() !== now.getMonth() || d.getFullYear() !== now.getFullYear()) && typeof p.body?.f === 'string'; });
      if (!hits.length) { otd.hidden = true; return; }
      const p = hits[hits.length - 1];
      const d = new Date(p.ts);
      const months = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth();
      const url = await api.files.url(p.body.f);
      otd.hidden = false;
      refill(otd,
        el('div.kicker', { text: 'On this day' }),
        el('button.otd-card', { onclick: () => api.nav('photos', `view:${p.id}`) },
          url ? el('img', { src: url, alt: '' }) : null,
          el('div', {}, el('div.otd-when', { text: months % 12 === 0 ? `${months / 12} year${months > 12 ? 's' : ''} ago` : `${months} month${months > 1 ? 's' : ''} ago` }), p.body.caption ? el('div.meta', { text: clean(p.body.caption, 80) }) : null)));
    }

    // ---------- plans ----------
    const plans = el('section.section.us-plans');
    page.appendChild(plans);
    async function paintPlans() {
      const today = await onDay(api, dayKey(Date.now(), M().tz));
      const next = today.length ? [] : (await upcoming(api)).slice(0, 1);
      const line = (p) => {
        const b = p.body, mine = p.person === M().person;
        const t = b.d ? 'All day' : clock(b.at, M().tz);
        return el(`button.plan-mini${mine ? '' : '.theirs'}`, { onclick: () => api.nav('plans') },
          el('span.plan-mini-who', { text: mine ? 'You' : P().name }),
          el('span.plan-mini-t', { text: b.title }),
          el('span.meta', { text: today.length ? t : whenOf(b, M().tz) }));
      };
      refill(plans,
        el('div.row.between', {}, el('div.kicker', { text: today.length ? 'Today' : 'Calendar' }), el('button.link-btn', { onclick: () => api.nav('plans') }, 'Open')),
        today.length ? today.slice(0, 4).map(line) : next.length ? [el('p.meta', { text: 'Nothing on today. Next up:' }), ...next.map(line)] : el('p.meta', { text: `Add what you're up to so ${P().name} can see your day` }));
    }

    // ---------- counting ----------
    const count = el('section.section.us-count');
    page.appendChild(count);
    async function paintCount() {
      const meet = await api.fields.get('meet.next');
      const since = await api.fields.get('together.since');
      const dating = await api.fields.get('together.dating');
      const big = [];
      if (meet?.date && isDate(meet.date)) {
        const d = Math.ceil((Date.parse(`${meet.date}T00:00:00`) - Date.now()) / DAY);
        big.push(el('div.cnt', {}, el('div.cnt-num.num.hi', { text: String(Math.max(0, d)) }), el('div.cap', { text: d > 0 ? `days until ${meet.place ? clean(meet.place, 30) : 'you meet'}` : 'Today' })));
      }
      if (isDate(since)) {
        const d = Math.floor((startOfToday() - new Date(`${since}T00:00:00`)) / DAY);
        big.push(el('div.cnt', {}, el('div.cnt-num.num', { text: d.toLocaleString() }), el('div.cap', { text: 'days together' })));
      }
      const lines = [];
      const yearly = (label, iso) => { const a = daysToYearly(iso); lines.push(el(`div.cnt-line${a === 0 ? '.hi' : ''}`, {}, el('span', { text: label }), el('span.cap', { text: a === 0 ? 'today' : `in ${a} days` }))); };
      if (isDate(since)) {
        const day = new Date(`${since}T12:00:00`).getDate();
        if (new Date().getDate() === day && daysToYearly(since) !== 0) lines.push(el('div.cnt-line.hi', { text: `Happy ${ord(day)}` }));
        yearly('Exclusive anniversary', since);
      }
      if (isDate(dating)) yearly('Dating anniversary', dating);
      const bday = localBday();
      if (isDate(bday)) yearly(`${P().name}'s birthday`, bday);
      refill(count,
        el('div.row.between', {}, el('div.kicker', { text: 'Counting' }), el('button.link-btn', { onclick: datesSheet }, big.length || lines.length ? 'Edit' : 'Add dates')),
        big.length ? el('div.cnt-grid', {}, big) : null,
        lines.length ? el('div.cnt-lines', {}, lines) : null);
    }
    // Their birthday is kept on this phone only: never synced, so it stays a surprise.
    const localBday = () => { try { return localStorage.getItem('hw.bday') || ''; } catch { return ''; } };
    async function datesSheet() {
      const meet = (await api.fields.get('meet.next')) || {};
      const since = (await api.fields.get('together.since')) || '';
      const dating = (await api.fields.get('together.dating')) || '';
      const d = el('input.input', { type: 'date', value: meet.date || '', 'aria-label': 'Date' });
      const p = el('input.input', { placeholder: 'Where', maxlength: 30, value: meet.place || '' });
      const s = el('input.input', { type: 'date', value: since });
      const g = el('input.input', { type: 'date', value: dating });
      const bd = el('input.input', { type: 'date', value: localBday() });
      const field = (label, control) => el('label.field', {}, el('span.cap', { text: label }), control);
      sheet('Dates', (close) => el('div.stack.form',
        el('div.field', {}, el('span.cap', { text: 'Next time together' }), d, p),
        field('Exclusive since', s),
        field('Started dating', g),
        field(`${P().name}'s birthday (stays on this phone only)`, bd),
        el('button.btn.primary.block', { onclick: async () => {
          if (d.value !== (meet.date || '') || p.value !== (meet.place || '')) await api.fields.set('meet.next', d.value ? { date: d.value, place: p.value.trim().slice(0, 30) } : null);
          if (s.value !== since) await api.fields.set('together.since', s.value || null);
          if (g.value !== dating) await api.fields.set('together.dating', g.value || null);
          try { if (bd.value) localStorage.setItem('hw.bday', bd.value); else localStorage.removeItem('hw.bday'); } catch {}
          paintCount();
          close();
        } }, 'Save')));
    }

    // ---------- morning and night ----------
    const ritual = el('section.section.us-ritual');
    page.appendChild(ritual);
    async function paintRitual() {
      const gn = await api.items.list('goodnight'), gm = await api.items.list('goodmorning');
      const t = utcDay();
      const sent = (list) => list.some((x) => x.person === M().person && utcDay(x.ts) === t);
      const days = (person) => new Set(gn.filter((x) => x.person === person).map((x) => utcDay(x.ts)));
      const a = days(M().person), b = days(P().person);
      let streak = 0, d = a.has(t) && b.has(t) ? t : t - 1;
      while (a.has(d) && b.has(d)) { streak++; d--; }
      const last = [...gn, ...gm].filter((x) => x.person === P().person).sort((x, y) => y.ts - x.ts)[0];
      refill(ritual,
        el('div.row.between', {}, el('div.kicker', { text: 'Morning and night' }), el('span.cap', {}, el('span.num.streak-n', { text: String(streak) }), ' in a row')),
        el('div.ritual', {},
          el(`button.btn${sent(gm) ? '.done' : ''}`, { onclick: () => send('goodmorning') }, icon('sun', 'sm'), sent(gm) ? 'Sent' : 'Good morning'),
          el(`button.btn${sent(gn) ? '.done' : ''}`, { onclick: () => send('goodnight') }, icon('moon', 'sm'), sent(gn) ? 'Sent' : 'Goodnight')),
        last ? el('div.cap', { text: `${P().name} said ${last.type === 'goodnight' ? 'goodnight' : 'good morning'} ${relTime(last.ts)}` }) : null);
    }
    async function send(type) { await api.items.put(type, { tz: TZ }); haptic(); }

    // ---------- wiring ----------
    const paintAll = () => { paintReason(); paintFact(); paintBg(); paintOtd(); paintPlans(); paintJar(); paintInvite(); paintHero(); paintTimes(); paintMood(); paintNote(); paintCount(); paintRitual(); paintLastTap(); };
    paintAll();
    const timer = setInterval(() => { paintHero(); paintTimes(); }, 15000);
    let sraf = 0;
    // Scrolling fades the whole hero together (name, place, presence) so nothing slides over anything.
    const onScroll = () => { cancelAnimationFrame(sraf); sraf = requestAnimationFrame(() => { const hero = heroName.parentNode; if (!hero) return; const y = Math.max(0, Math.min(220, window.scrollY)); hero.style.opacity = String(1 - y / 280); hero.style.transform = `scale(${1 - y / 1600})`; }); };
    window.addEventListener('scroll', onScroll, { passive: true });
    api.onCleanup(() => window.removeEventListener('scroll', onScroll));
    api.pairing.on(paintAll);
    api.presence.on(paintHero);
    api.fields.on('mood.*', paintMood);
    api.fields.on('note.*', paintNote);
    api.fields.on('meet.next', paintCount);
    api.fields.on('together.*', paintCount);
    api.fields.on('profile.*', paintAll);
    api.items.on('quiz', () => { paintFact(); paintMood(); });
    api.items.on('plan', paintPlans);
    api.items.on('photo', () => { paintBg(); paintOtd(); });
    api.files.on(() => { paintBg(); paintOtd(); });
    api.items.on('goodnight', paintRitual);
    api.items.on('goodmorning', paintRitual);
    return { unmount() { clearInterval(timer); cancelAnimationFrame(raf); } };
  },
};
