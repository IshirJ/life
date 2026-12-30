// Calendar: what each of you has on, day by day, plus calls, dates and trips you plan together.
// Timed entries show in both local times. All-day entries keep the date they were added for.
import { TZ } from '../core/api.js';
import { flip, leave, enter, sfx } from '../core/fx.js';

const KINDS = [['day', 'My day'], ['call', 'Call'], ['date', 'Date'], ['trip', 'Trip']];
const KIND = Object.fromEntries(KINDS);
const DAY_MS = 86400_000;
const D_RE = /^\d{4}-\d{2}-\d{2}$/;
const valid = (b) => b && typeof b.title === 'string' && b.title.length <= 60 && Number.isFinite(b.at) && Math.abs(b.at) <= 4e12 && Object.hasOwn(KIND, b.kind || 'call') && (b.d === undefined || (D_RE.test(b.d) && !Number.isNaN(Date.parse(`${b.d}T12:00:00Z`))));
const safeTz = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return TZ; } };
const fmt = (tz, o) => new Intl.DateTimeFormat(undefined, { timeZone: safeTz(tz), ...o });
export const when = (at, tz) => fmt(tz, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
export const timeOnly = (at, tz) => fmt(tz, { hour: 'numeric', minute: '2-digit', weekday: 'short' }).format(new Date(at));
export const clock = (at, tz) => fmt(tz, { hour: 'numeric', minute: '2-digit' }).format(new Date(at));
/** YYYY-MM-DD of a moment in a time zone. */
export const dayKey = (at, tz) => { const p = Object.fromEntries(fmt(tz, { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(at)).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; };
const keyOf = (b, tz) => b.d || dayKey(b.at, tz);
// By calendar day first, then all-day entries, then by time.
const order = (tz) => (x, y) => { const a = x.body, b = y.body, ka = keyOf(a, tz), kb = keyOf(b, tz); return ka < kb ? -1 : ka > kb ? 1 : (a.d ? 0 : 1) - (b.d ? 0 : 1) || a.at - b.at; };
/** "Mon 14 Dec" for an all-day entry, else the local date and time. */
export const whenOf = (b, tz) => (b.d ? new Date(`${b.d}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }) : when(b.at, tz));

/** Every valid entry. */
export async function all(api) {
  return (await api.items.list('plan')).filter((p) => valid(p.body)).map((p) => ({ ...p, body: { kind: 'call', ...p.body } }));
}
/** Upcoming entries, soonest first. */
export async function upcoming(api) {
  const today = dayKey(Date.now(), api.me.tz);
  return (await all(api)).filter((p) => (p.body.d ? p.body.d >= today : p.body.at > Date.now() - 3 * 3600_000)).sort(order(api.me.tz));
}
/** Entries on one day (in the viewer's calendar). */
export async function onDay(api, key) {
  return (await all(api)).filter((p) => keyOf(p.body, api.me.tz) === key).sort(order(api.me.tz));
}

export default {
  async mount(root, api) {
    const { el, icon, sheet, toast, withUndo } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/plans.css' }));
    const tz = api.me.tz || TZ;
    const todayKey = () => dayKey(Date.now(), tz);
    const shift = (k, n) => { const d = new Date(`${k}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
    // #plans/2027-01-10 opens on that day.
    let sel = typeof api.sub === 'string' && D_RE.test(api.sub) && !Number.isNaN(Date.parse(`${api.sub}T12:00:00Z`)) ? api.sub : todayKey();
    const hidden = new Set();
    const strip = el('div.cal-strip.no-swipe', { role: 'tablist', 'aria-label': 'Days' });
    const dayTitle = el('h2.cal-day-title');
    const list = el('div.plans');
    root.append(
      el('div.screen-head', {}, el('button.icon-btn', { onclick: () => api.nav((() => { try { return sessionStorage.getItem('hw.from') || 'us'; } catch { return 'us'; } })()), 'aria-label': 'Back' }, icon('back')), el('button.btn.primary.sm', { onclick: () => addSheet() }, icon('plus', 'sm'), 'Add')),
      el('h1.screen-title', { text: 'Our calendar' }),
      strip, dayTitle, list);

    // A week back to a month ahead as day chips (or a window around the chosen day), a dot for each person with something on.
    async function paintStrip(items) {
      const t = todayKey();
      let from = shift(t, -7), to = shift(t, 30);
      if (sel < from || sel > to) { from = shift(sel, -7); to = shift(sel, 21); }
      const days = [];
      for (let k = from; k <= to && days.length < 60; k = shift(k, 1)) days.push(k);
      const who = (k) => new Set(items.filter((p) => !hidden.has(p.id) && keyOf(p.body, tz) === k).map((p) => p.person));
      const prevScroll = strip.scrollLeft, had = strip.children.length;
      strip.replaceChildren(...days.map((k) => {
        const d = new Date(`${k}T12:00:00`);
        const w = who(k);
        return el(`button.cal-chip${k === sel ? '.on' : ''}${k === t ? '.today' : ''}${k < t ? '.past' : ''}`, { role: 'tab', 'aria-selected': String(k === sel), 'aria-label': d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), dataset: { k }, onclick: () => { if (sel === k) return; sel = k; paint(); } },
          el('span.cal-dow', { text: d.toLocaleDateString(undefined, { weekday: 'short' }) }),
          el('span.cal-num', { text: String(d.getDate()) }),
          el('span.cal-dots', {}, w.has(api.me.person) ? el('i.me') : null, w.has(api.partner.person) ? el('i.them') : null));
      }));
      if (had) strip.scrollLeft = prevScroll;
      // Centre the chosen day once the strip has a layout (on first mount it isn't in the page yet).
      requestAnimationFrame(() => {
        const on = strip.querySelector('.on');
        if (!on || !strip.isConnected) return;
        const target = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2;
        strip.scrollTo({ left: target, behavior: had && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' });
      });
    }
    let lastSel = null;
    async function paint() {
      const everything = await all(api);
      await paintStrip(everything);
      const t = todayKey();
      const d = new Date(`${sel}T12:00:00`);
      dayTitle.textContent = sel === t ? 'Today' : sel === shift(t, 1) ? 'Tomorrow' : sel === shift(t, -1) ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', ...(sel.slice(0, 4) !== t.slice(0, 4) ? { year: 'numeric' } : {}) });
      const items = everything.filter((p) => keyOf(p.body, tz) === sel && !hidden.has(p.id)).sort(order(tz));
      // Same day: rows slide into their new places. New day: plain swap.
      const same = lastSel === sel, done = same ? flip(list) : () => {};
      lastSel = sel;
      list.replaceChildren(...(items.length ? items.map(row) : [el('div.cal-empty', { dataset: { key: 'empty' } },
        el('p.meta', { text: sel < t ? 'Nothing was on' : 'Nothing on yet' }),
        el('button.link-btn', { onclick: () => addSheet(sel) }, 'Add to this day'))]));
      done();
      if (!same && lastSel !== null && list.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) list.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    // Their local time, with the weekday when it falls on a different day for them.
    const theirTime = (at) => (dayKey(at, api.partner.tz) === dayKey(at, tz) ? clock(at, api.partner.tz) : timeOnly(at, api.partner.tz));
    function row(p) {
      const b = p.body;
      const mine = p.person === api.me.person;
      const past = b.d ? b.d < todayKey() : b.at < Date.now();
      const times = b.d ? [el('div.meta', { text: 'All day' })] : [
        el('div.meta.plan-t', {}, el('span.plan-clock', { text: clock(b.at, tz) }), ' for you'),
        el('div.meta', { text: `${theirTime(b.at)} for ${api.partner.name}` }),
      ];
      const node = el(`div.plan${mine ? '.mine' : '.theirs'}${past ? '.past' : ''}`, { dataset: { key: p.id } },
        el('span.plan-bar', { 'aria-hidden': 'true' }),
        el('div.plan-main', {},
          el('div.plan-top', {}, el('span.plan-who', { text: mine ? 'You' : api.partner.name }), el('span.plan-kind', { text: KIND[b.kind] })),
          el('div.plan-title', { text: b.title }),
          ...times),
        mine ? el('button.icon-btn.plain', { 'aria-label': `Delete ${b.title}`, onclick: async () => {
          if (hidden.has(p.id)) return;
          hidden.add(p.id);
          const f = flip(list);
          await leave(node);
          node.remove(); f();
          if (!list.children.length) paint(); else paintStrip(await all(api));
          withUndo('Removed', () => api.items.remove(p.id), async () => {
            hidden.delete(p.id);
            await paint();
            enter(list.querySelector(`[data-key="${CSS.escape(p.id)}"]`));
          });
        } }, icon('trash', 'sm')) : null);
      return node;
    }
    function addSheet(day = sel) {
      const title = el('input.input', { placeholder: 'What are you up to?', maxlength: 60, 'aria-label': 'What' });
      const date = el('input.input', { type: 'date', value: day, 'aria-label': 'Day' });
      const time = el('input.input', { type: 'time', 'aria-label': 'Time' });
      let kind = 'day', allDay = false;
      const allBtn = el('button.chip.cal-allday', { 'aria-pressed': 'false', onclick: () => { allDay = !allDay; allBtn.classList.toggle('on', allDay); allBtn.setAttribute('aria-pressed', String(allDay)); time.hidden = allDay; } }, 'All day');
      const chips = el('div.chips', {}, KINDS.map(([k, label]) => el(`button.chip${k === kind ? '.on' : ''}`, { 'aria-pressed': String(k === kind), onclick: (e) => { kind = k; for (const c of chips.children) { c.classList.toggle('on', c === e.currentTarget); c.setAttribute('aria-pressed', String(c === e.currentTarget)); } } }, label)));
      let busy = false;
      sheet('Add to our calendar', (close) => el('div.stack', title, chips, el('div.row.cal-when', {}, date, time), allBtn,
        el('p.meta', { text: `Use your own time. ${api.partner.name} sees it in ${api.partner.name}'s time.` }),
        el('button.btn.primary.block', { onclick: async () => {
          if (busy) return;
          const t = title.value.trim().slice(0, 60);
          if (!t) { title.focus(); toast('Add what it is', { error: true }); return; }
          if (!D_RE.test(date.value)) { date.focus(); toast('Pick a day', { error: true }); return; }
          if (!allDay && !time.value) { time.focus(); toast('Pick a time or tap All day', { error: true }); return; }
          const at = allDay ? new Date(`${date.value}T00:00`).getTime() : new Date(`${date.value}T${time.value}`).getTime();
          if (!Number.isFinite(at)) { toast('Check the day and time', { error: true }); return; }
          const body = allDay ? { title: t, kind, d: date.value, at } : { title: t, kind, at };
          busy = true;
          const nice = new Date(`${date.value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
          try { await api.items.put('plan', body, { notice: `added “${t}” on ${nice}`, url: `plans/${date.value}` }); } finally { busy = false; }
          sfx.done();
          sel = allDay ? date.value : dayKey(body.at, tz);
          close();
          paint();
        } }, 'Save')));
      setTimeout(() => title.focus({ preventScroll: true }), 60);
    }
    api.items.on('plan', ({ deleted, item }) => { if (deleted) hidden.delete(item.id); paint(); });
    let day = todayKey();
    const timer = setInterval(() => { if (todayKey() !== day) { day = todayKey(); paint(); } }, 60000);
    paint();
    return { unmount() { clearInterval(timer); } };
  },
};
