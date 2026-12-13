// Calendar: what each of you has on, day by day, plus calls, dates and trips you plan together.
// Timed entries show in both local times. All-day entries keep the date they were added for.
import { TZ } from '../core/api.js';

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
    const tz = api.me.tz;
    let sel = dayKey(Date.now(), tz);
    const hidden = new Set();
    const strip = el('div.cal-strip.no-swipe', { role: 'tablist', 'aria-label': 'Days' });
    const dayTitle = el('h2.cal-day-title');
    const list = el('div.plans');
    root.append(
      el('div.screen-head', {}, el('button.icon-btn', { onclick: () => api.nav('us'), 'aria-label': 'Back' }, icon('back')), el('button.btn.primary.sm', { onclick: () => addSheet() }, icon('plus', 'sm'), 'Add')),
      el('h1.screen-title', { text: 'Our calendar' }),
      strip, dayTitle, list);

    // Two weeks from today as day chips, with a dot for each person who has something on.
    async function paintStrip() {
      const items = await all(api);
      const days = [];
      for (let i = -1; i < 14; i++) days.push(dayKey(Date.now() + i * DAY_MS, tz));
      const who = (k) => new Set(items.filter((p) => !hidden.has(p.id) && keyOf(p.body, tz) === k).map((p) => p.person));
      strip.replaceChildren(...days.map((k) => {
        const d = new Date(`${k}T12:00:00`);
        const w = who(k);
        return el(`button.cal-chip${k === sel ? '.on' : ''}`, { role: 'tab', 'aria-selected': String(k === sel), onclick: () => { sel = k; paint(); } },
          el('span.cal-dow', { text: d.toLocaleDateString(undefined, { weekday: 'short' }) }),
          el('span.cal-num', { text: String(d.getDate()) }),
          el('span.cal-dots', {}, w.has(api.me.person) ? el('i.me') : null, w.has(api.partner.person) ? el('i.them') : null));
      }));
      const on = strip.querySelector('.on');
      if (on) strip.scrollLeft = on.offsetLeft - strip.clientWidth / 2 + on.offsetWidth / 2;
    }
    async function paint() {
      await paintStrip();
      const today = dayKey(Date.now(), tz);
      const d = new Date(`${sel}T12:00:00`);
      dayTitle.textContent = sel === today ? 'Today' : sel === dayKey(Date.now() + DAY_MS, tz) ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
      const items = (await onDay(api, sel)).filter((p) => !hidden.has(p.id));
      list.replaceChildren(...(items.length ? items.map(row) : [el('div.cal-empty', {},
        el('p.meta', { text: 'Nothing on yet' }),
        el('button.link-btn', { onclick: () => addSheet(sel) }, 'Add to this day'))]));
    }
    function row(p) {
      const b = p.body;
      const mine = p.person === api.me.person;
      const times = b.d ? [el('div.meta', { text: 'All day' })] : [
        el('div.meta', { text: `${clock(b.at, tz)} for you` }),
        el('div.meta', { text: `${clock(b.at, api.partner.tz)} for ${api.partner.name}` }),
      ];
      return el(`div.plan${mine ? '.mine' : '.theirs'}`, {},
        el('span.plan-bar', { 'aria-hidden': 'true' }),
        el('div.plan-main', {},
          el('div.plan-top', {}, el('span.plan-who', { text: mine ? 'You' : api.partner.name }), el('span.plan-kind', { text: KIND[b.kind] })),
          el('div.plan-title', { text: b.title }),
          ...times),
        mine ? el('button.icon-btn.plain', { 'aria-label': 'Delete', onclick: () => { hidden.add(p.id); paint(); withUndo('Removed', () => api.items.remove(p.id), () => { hidden.delete(p.id); paint(); }); } }, icon('trash', 'sm')) : null);
    }
    function addSheet(day = sel) {
      const title = el('input.input', { placeholder: 'What are you up to?', maxlength: 60 });
      const date = el('input.input', { type: 'date', value: day, 'aria-label': 'Day' });
      const time = el('input.input', { type: 'time', 'aria-label': 'Time' });
      let kind = 'day', allDay = false;
      const allBtn = el('button.chip.cal-allday', { 'aria-pressed': 'false', onclick: () => { allDay = !allDay; allBtn.classList.toggle('on', allDay); allBtn.setAttribute('aria-pressed', String(allDay)); time.hidden = allDay; } }, 'All day');
      const chips = el('div.chips', {}, KINDS.map(([k, label]) => el(`button.chip${k === kind ? '.on' : ''}`, { onclick: (e) => { kind = k; for (const c of chips.children) c.classList.toggle('on', c === e.currentTarget); } }, label)));
      sheet('Add to our calendar', (close) => el('div.stack', title, chips, el('div.row.cal-when', {}, date, time), allBtn,
        el('p.meta', { text: `Use your own time. It shows in ${api.partner.name}'s time on ${api.partner.name}'s phone.` }),
        el('button.btn.primary.block', { onclick: async () => {
          const t = title.value.trim().slice(0, 60);
          if (!t || !D_RE.test(date.value)) { toast('Add what and which day', { error: true }); return; }
          if (!allDay && !time.value) { toast('Pick a time or tap All day', { error: true }); return; }
          const body = allDay ? { title: t, kind, d: date.value, at: new Date(`${date.value}T00:00`).getTime() } : { title: t, kind, at: new Date(`${date.value}T${time.value}`).getTime() };
          const nice = new Date(`${date.value}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
          await api.items.put('plan', body, { notice: `added “${t}” on ${nice}`, url: 'plans' });
          api.sfx?.done();
          sel = allDay ? date.value : dayKey(body.at, tz);
          close();
          paint();
        } }, 'Save')));
    }
    api.items.on('plan', paint);
    paint();
  },
};
