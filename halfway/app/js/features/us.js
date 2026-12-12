// Us: the home dashboard. Two clocks, presence, the hold-to-send heart, moods, the sticky note,
// the next meet-up countdown and the goodnight ritual.
import { zoned, isAsleep, TZ } from '../core/api.js';

const MOODS = ['missing you', 'in class', 'at work', 'out with friends', 'tired', 'happy', 'busy', 'sleeping'];
const DAY = 86400000;
const utcDay = (ts = Date.now()) => Math.floor(ts / DAY);
const refill = (node, ...kids) => { while (node.firstChild) node.removeChild(node.firstChild); node.append(...kids.flat().filter((k) => k != null && k !== false)); return node; };
const clean = (s, n) => (typeof s === 'string' ? s.slice(0, n) : '');

export default {
  async mount(root, api) {
    const { el, icon, clear, toast, sheet, haptic, relTime } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/us.css' }));
    const P = () => (api.pairing.paired() ? api.partner : { ...api.partner, name: 'Your person' }), M = () => api.me;

    // ---------- header ----------
    const presence = el('span.pill', {}, el('span.dot'), el('span', { text: '' }));
    root.appendChild(el('div.us-head', {},
      el('div.brand', { text: 'Halfway' }),
      el('div.row', { style: { gap: '8px' } }, presence, el('button.icon-btn', { onclick: () => api.openSettings(), 'aria-label': 'Settings' }, icon('settings')))));
    const paintPresence = () => {
      if (!api.pairing.paired()) { presence.firstChild.className = 'dot'; presence.lastChild.textContent = 'Not paired yet'; return; }
      const on = api.presence.partnerOnline();
      presence.firstChild.className = `dot${on ? ' on' : isAsleep(P()) ? ' sleep' : ''}`;
      presence.lastChild.textContent = on ? `${P().name} is here` : isAsleep(P()) ? `${P().name} is probably asleep` : `${P().name} is away`;
    };

    const stack = el('div.stack');
    root.appendChild(stack);

    // ---------- not paired yet: keep the invite one tap away ----------
    const inviteCard = el('div.card.raised.stack', { hidden: true });
    stack.appendChild(inviteCard);
    const paintInvite = async () => {
      if (api.pairing.paired()) { inviteCard.hidden = true; return; }
      inviteCard.hidden = false;
      const code = await api.pairing.current();
      refill(inviteCard, 
        el('div.h2', { text: 'Invite your person' }),
        el('p.muted', { text: code ? 'She opens Halfway from her home screen, taps "I have a code" and pastes this. You can keep using the app meanwhile; everything you make is sent to her when you pair.' : 'Your last code expired. Make a new one and send it to her.' }),
        code ? api.ui.inviteCode(code) : null,
        code ? el('div.grid2', {},
          el('button.btn.sm', { onclick: async () => { await navigator.clipboard?.writeText(code); toast('Copied'); } }, icon('note', 'sm'), 'Copy'),
          el('button.btn.sm', { onclick: () => navigator.share?.({ text: `Our Halfway code: ${code}\nOpen Halfway from your home screen and tap "I have a code".` }).catch(() => {}) }, icon('share', 'sm'), 'Share'))
          : el('button.btn.primary.block', { onclick: async () => { try { await api.pairing.create(); paintInvite(); } catch (e) { toast(e.message, { error: true }); } } }, 'New code'));
    };
    api.pairing.on(() => { paintInvite(); paintAll(); });

    // ---------- clocks ----------
    const clockCard = el('div.card.raised.clocks');
    const clockEl = (cls) => { const c = el(`div.clock.${cls}`, {}, el('div.who', {}, el('span.sw'), el('span.nm')), el('span.sky'), el('div.time.mono-num'), el('div.sub.dt'), el('div.sub.st')); return c; };
    const cMe = clockEl('me'), cThem = clockEl('them');
    const foot = el('div.clocks-foot', {}, el('span.diff'), el('span.mid'));
    clockCard.append(cMe, cThem, foot);
    stack.appendChild(clockCard);
    const paintClock = (c, prof, isMe) => {
      const z = zoned(prof.tz || TZ);
      const asleep = isAsleep(prof);
      const night = z.hour < 6 || z.hour >= 19;
      c.classList.toggle('night', night); c.classList.toggle('day', !night);
      c.querySelector('.nm').textContent = isMe ? `${prof.name || 'You'}` : prof.name || 'Them';
      clear(c.querySelector('.sky')).appendChild(icon(night ? 'moon' : 'sun', 'sm'));
      c.querySelector('.time').textContent = z.label;
      c.querySelector('.dt').textContent = `${z.date}${prof.city ? ` · ${prof.city}` : ''}`;
      c.querySelector('.st').textContent = asleep ? 'Probably asleep' : night ? 'Evening' : z.hour < 12 ? 'Morning' : 'Afternoon';
    };
    const tzOffset = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); } catch { tz = TZ; } const d = new Date(); const s = d.toLocaleString('en-US', { timeZone: tz }); return (new Date(s) - new Date(d.toLocaleString('en-US', { timeZone: 'UTC' }))) / 3600000; };
    const paintClocks = () => {
      paintClock(cMe, M(), true); paintClock(cThem, P(), false);
      if (!api.pairing.paired()) {
        cThem.querySelector('.time').textContent = '--:--';
        cThem.querySelector('.dt').textContent = 'Shows her time';
        cThem.querySelector('.st').textContent = 'once she joins';
        foot.querySelector('.diff').textContent = ''; foot.querySelector('.mid').textContent = '';
        paintPresence();
        return;
      }
      const diff = tzOffset(P().tz || TZ) - tzOffset(M().tz || TZ);
      const h = Math.abs(diff), hs = Number.isInteger(h) ? `${h}` : h.toFixed(1);
      foot.querySelector('.diff').textContent = diff === 0 ? 'Same time zone' : `${P().name} is ${hs} h ${diff > 0 ? 'ahead' : 'behind'}`;
      const meAwake = !isAsleep(M()), themAwake = !isAsleep(P());
      foot.querySelector('.mid').textContent = meAwake && themAwake ? 'You\'re both awake' : '';
      paintPresence();
    };

    // ---------- heart ----------
    const fill = el('span.fill');
    const heart = el('button.heart-btn', { 'aria-label': 'Hold to send a heartbeat' }, fill, el('span.ring'), icon('heart'));
    const hint = el('div.heart-hint', { text: 'Hold to send a heartbeat' });
    const lastTap = el('div.cap');
    stack.appendChild(el('div.card.heart-card', {}, heart, hint, lastTap));
    let holdStart = 0, raf = 0;
    const MAX = 10000;
    const tick = () => { const t = Math.min(1, (Date.now() - holdStart) / 3000); fill.style.transform = `scale(${t})`; hint.textContent = `${((Date.now() - holdStart) / 1000).toFixed(1)} s`; raf = requestAnimationFrame(tick); };
    heart.addEventListener('pointerdown', (e) => { e.preventDefault(); heart.setPointerCapture?.(e.pointerId); holdStart = Date.now(); heart.classList.add('holding'); haptic(); raf = requestAnimationFrame(tick); });
    const release = async () => {
      if (!holdStart) return;
      cancelAnimationFrame(raf);
      const ms = Math.min(MAX, Date.now() - holdStart);
      holdStart = 0;
      heart.classList.remove('holding');
      fill.style.transform = 'scale(0)';
      if (ms < 250) { hint.textContent = 'Hold a little longer'; return; }
      await api.items.put('tap', { ms }, { notice: `is thinking of you (held ${Math.round(ms / 1000) || 1} s)` });
      hint.textContent = api.presence.partnerOnline() ? `Sent. ${P().name} felt it just now.` : `Sent. ${P().name} gets it when their phone wakes.`;
      haptic();
    };
    heart.addEventListener('pointerup', release);
    heart.addEventListener('pointercancel', release);
    heart.addEventListener('contextmenu', (e) => e.preventDefault());
    const paintLastTap = async () => {
      const taps = (await api.items.list('tap')).filter((t) => t.person === P().person);
      const t = taps.at(-1);
      lastTap.textContent = t ? `Last heartbeat from ${P().name}: ${relTime(t.ts)}` : '';
    };
    api.items.on('tap', ({ item, local }) => {
      if (local || item.person !== P().person) return;
      heart.classList.remove('pulse'); void heart.offsetWidth; heart.classList.add('pulse');
      const ms = Number(item.body?.ms) || 0;
      toast(`${P().name} is thinking of you${ms ? ` · held ${Math.max(1, Math.round(ms / 1000))} s` : ''}`);
      paintLastTap();
    });

    // ---------- moods ----------
    const moodCard = el('div.card.stack');
    stack.appendChild(moodCard);
    const paintMoods = async () => {
      const mine = await api.fields.get(`mood.${M().person}`);
      const theirs = await api.fields.get(`mood.${P().person}`);
      refill(moodCard, 
        el('div.row.between', {}, el('div.h2', { text: 'Right now' }), el('button.btn.sm.ghost', { onclick: moodSheet }, 'Set mine')),
        el('div.mood-line', {}, el('span.dot', { style: { background: 'var(--accent)' } }), el('span.label', { text: P().name }), el('span.muted', { text: theirs ? `${clean(theirs.text, 80)}${theirs.ts ? ` · ${relTime(theirs.ts)}` : ''}` : 'No status yet' })),
        el('div.mood-line', {}, el('span.dot', { style: { background: 'var(--me)' } }), el('span.label', { text: 'You' }), el('span.muted', { text: mine ? clean(mine.text, 80) : 'Tap Set mine' })));
    };
    function moodSheet() {
      const custom = el('input.input', { placeholder: 'Or write your own', maxlength: 80 });
      sheet('How are you right now?', (close) => el('div.stack',
        el('div.chips', {}, MOODS.map((m) => el('button.chip', { onclick: async () => { await api.fields.set(`mood.${M().person}`, { text: m, ts: Date.now() }); close(); } }, m))),
        custom,
        el('button.btn.primary.block', { onclick: async () => { const t = custom.value.trim(); if (!t) return; await api.fields.set(`mood.${M().person}`, { text: t.slice(0, 80), ts: Date.now() }); close(); } }, 'Share')));
    }

    // ---------- sticky note ----------
    const noteCard = el('div.card.note-card');
    stack.appendChild(noteCard);
    const paintNote = async () => {
      const theirs = await api.fields.get(`note.${P().person}`);
      const mine = await api.fields.get(`note.${M().person}`);
      refill(noteCard, 
        el('div.row.between', {}, el('div.cap', { text: theirs?.text ? `A note from ${P().name}` : 'Sticky note' }), el('button.btn.sm.ghost', { onclick: () => noteSheet(mine) }, mine?.text ? 'Edit yours' : `Leave one for ${P().name}`)),
        theirs?.text ? el('div.note-text', { text: clean(theirs.text, 280) }) : el('p.muted', { text: `Nothing pinned yet. Your note stays on ${P().name}'s screen until you change it.` }),
        theirs?.ts ? el('div.cap', { text: relTime(theirs.ts) }) : null);
    };
    function noteSheet(mine) {
      const ta = el('textarea.textarea', { maxlength: 280, placeholder: `Something for ${P().name} to find` });
      ta.value = mine?.text || '';
      sheet('Sticky note', (close) => el('div.stack', ta,
        el('button.btn.primary.block', { onclick: async () => { await api.items.put('field', { k: `note.${M().person}`, v: { text: ta.value.trim().slice(0, 280), ts: Date.now() } }, { id: `f:note.${M().person}`, notice: ta.value.trim() ? 'left you a note' : null }); close(); toast('Pinned'); } }, 'Pin it')));
    }

    // ---------- countdown ----------
    const countCard = el('div.card');
    stack.appendChild(countCard);
    const paintCount = async () => {
      const meet = await api.fields.get('meet.next');
      const since = await api.fields.get('together.since');
      const kids = [];
      if (meet?.date && /^\d{4}-\d{2}-\d{2}$/.test(meet.date)) {
        const days = Math.ceil((Date.parse(`${meet.date}T00:00:00`) - Date.now()) / DAY);
        kids.push(el('div.row.between', {}, el('div', {},
          el('div.cap', { text: days > 0 ? `Until you see each other${meet.place ? ` in ${clean(meet.place, 40)}` : ''}` : days === 0 ? 'Today' : 'Since you last met' }),
          el('div.row', { style: { alignItems: 'baseline', gap: '8px' } }, el('span.count-num', { text: String(Math.abs(days)) }), el('span.muted', { text: Math.abs(days) === 1 ? 'day' : 'days' }))),
          el('button.icon-btn', { onclick: meetSheet, 'aria-label': 'Edit meet-up' }, icon('calendar'))));
      } else {
        kids.push(el('div.row.between', {}, el('div', {}, el('div.h2', { text: 'Next time together' }), el('div.cap', { text: 'Add the date to start the countdown' })), el('button.btn.sm', { onclick: meetSheet }, 'Add')));
      }
      if (since && /^\d{4}-\d{2}-\d{2}$/.test(since)) {
        const d0 = Date.parse(`${since}T00:00:00`);
        const days = Math.floor((Date.now() - d0) / DAY);
        const s = new Date(d0), n = new Date();
        let anniv = new Date(n.getFullYear(), s.getMonth(), s.getDate());
        if (anniv < new Date(n.getFullYear(), n.getMonth(), n.getDate())) anniv = new Date(n.getFullYear() + 1, s.getMonth(), s.getDate());
        const toAnniv = Math.round((anniv - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / DAY);
        kids.push(el('div.divider'), el('div.row.between', {}, el('span.muted', { text: `${days.toLocaleString()} days together` }), el('span.cap', { text: toAnniv === 0 ? 'Happy anniversary' : toAnniv <= 14 ? `Anniversary in ${toAnniv} days` : '' })));
      }
      refill(countCard, ...kids);
    };
    async function meetSheet() {
      const meet = (await api.fields.get('meet.next')) || {};
      const since = (await api.fields.get('together.since')) || '';
      const d = el('input.input', { type: 'date', value: meet.date || '' });
      const p = el('input.input', { placeholder: 'Where (optional)', maxlength: 40, value: meet.place || '' });
      const s = el('input.input', { type: 'date', value: since });
      sheet('Dates', (close) => el('div.stack',
        el('label.cap.label', { text: 'Next time you see each other' }), d, p,
        el('label.cap.label', { text: 'Together since' }), s,
        el('button.btn.primary.block', { onclick: async () => {
          if (d.value !== (meet.date || '') || p.value !== (meet.place || '')) await api.fields.set('meet.next', d.value ? { date: d.value, place: p.value.trim().slice(0, 40) } : null);
          if (s.value !== since) await api.fields.set('together.since', s.value || null);
          close();
        } }, 'Save')));
    }

    // ---------- goodnight ritual ----------
    const ritualCard = el('div.card.stack');
    stack.appendChild(ritualCard);
    const paintRitual = async () => {
      const gn = await api.items.list('goodnight');
      const gm = await api.items.list('goodmorning');
      const today = utcDay();
      const sentToday = (list, person) => list.some((x) => x.person === person && utcDay(x.ts) === today);
      // streak: consecutive UTC days (ending today or yesterday) where both said goodnight
      const days = (person) => new Set(gn.filter((x) => x.person === person).map((x) => utcDay(x.ts)));
      const a = days(M().person), b = days(P().person);
      let streak = 0;
      let d = a.has(today) && b.has(today) ? today : today - 1;
      while (a.has(d) && b.has(d)) { streak++; d--; }
      const gnMe = sentToday(gn, M().person), gmMe = sentToday(gm, M().person);
      const theirGn = gn.filter((x) => x.person === P().person).at(-1), theirGm = gm.filter((x) => x.person === P().person).at(-1);
      const theirLast = [theirGn, theirGm].filter(Boolean).sort((x, y) => y.ts - x.ts)[0];
      refill(ritualCard, 
        el('div.row.between', {}, el('div.h2', { text: 'Morning and night' }), el('div.streak', {}, el('span.count-num', { text: String(streak), style: { fontSize: '28px' } }), el('span.cap', { text: streak === 1 ? 'night in a row' : 'nights in a row' }))),
        el('div.ritual', {},
          el(`button.btn${gmMe ? '.done' : ''}`, { onclick: () => send('goodmorning') }, icon('sun', 'sm'), gmMe ? 'Morning sent' : 'Good morning'),
          el(`button.btn${gnMe ? '.done' : ''}`, { onclick: () => send('goodnight') }, icon('moon', 'sm'), gnMe ? 'Night sent' : 'Goodnight')),
        el('div.cap', { text: theirLast ? `${P().name} said ${theirLast.type === 'goodnight' ? 'goodnight' : 'good morning'} ${relTime(theirLast.ts)}` : `Say it every day you both can. The streak counts nights you both said goodnight.` }));
    };
    async function send(type) { await api.items.put(type, { tz: TZ }); haptic(); toast(type === 'goodnight' ? 'Goodnight sent' : 'Good morning sent'); }

    // ---------- wiring ----------
    const paintAll = () => { paintInvite(); paintClocks(); paintMoods(); paintNote(); paintCount(); paintRitual(); paintLastTap(); };
    paintAll();
    const timer = setInterval(() => { paintClocks(); }, 15000);
    api.presence.on(paintPresence);
    api.fields.on('mood.*', paintMoods);
    api.fields.on('note.*', paintNote);
    api.fields.on('meet.next', paintCount);
    api.fields.on('together.since', paintCount);
    api.fields.on('profile.*', () => paintAll());
    api.items.on('goodnight', paintRitual);
    api.items.on('goodmorning', paintRitual);
    return { unmount() { clearInterval(timer); cancelAnimationFrame(raf); } };
  },
};
