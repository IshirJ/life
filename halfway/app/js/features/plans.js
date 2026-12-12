// Plans: a shared calendar for calls, dates and trips, shown in both of your local times.
import { TZ } from '../core/api.js';

const KINDS = [['call', 'Call'], ['date', 'Date'], ['trip', 'Trip']];
const valid = (b) => b && typeof b.title === 'string' && b.title.length <= 60 && Number.isFinite(b.at) && KINDS.some(([k]) => k === b.kind);
const safeTz = (tz) => { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return TZ; } };
export const when = (at, tz) => new Intl.DateTimeFormat(undefined, { timeZone: safeTz(tz), weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
export const timeOnly = (at, tz) => new Intl.DateTimeFormat(undefined, { timeZone: safeTz(tz), hour: 'numeric', minute: '2-digit', weekday: 'short' }).format(new Date(at));

/** Upcoming plans, soonest first (deleted ones excluded by the item store). */
export async function upcoming(api) {
  return (await api.items.list('plan')).filter((p) => valid(p.body) && p.body.at > Date.now() - 3 * 3600_000).sort((a, b) => a.body.at - b.body.at);
}

export default {
  async mount(root, api) {
    const { el, icon, sheet, toast, withUndo } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/plans.css' }));
    const list = el('div.plans');
    root.append(
      el('div.screen-head', {}, el('button.icon-btn', { onclick: () => api.nav('us'), 'aria-label': 'Back' }, icon('back')), el('button.btn.primary.sm', { onclick: addSheet }, icon('plus', 'sm'), 'Add a plan')),
      el('h1.screen-title', { text: 'Plans' }),
      list);
    const hidden = new Set();

    async function paint() {
      const items = (await upcoming(api)).filter((p) => !hidden.has(p.id));
      list.replaceChildren(...(items.length ? items.map(row) : [el('p.meta', { text: 'Nothing planned yet. Add your next call, date or trip.' })]));
    }
    function row(p) {
      const b = p.body;
      const mine = p.person === api.me.person;
      const soon = b.at - Date.now() < 86400_000;
      return el(`div.plan${soon ? '.soon' : ''}`, {},
        el('div.plan-kind', { text: KINDS.find(([k]) => k === b.kind)[1] }),
        el('div.plan-main', {},
          el('div.plan-title', { text: b.title }),
          el('div.meta', { text: `You: ${when(b.at, api.me.tz)}` }),
          el('div.meta', { text: `${api.partner.name}: ${timeOnly(b.at, api.partner.tz)}` })),
        el('button.icon-btn.plain', { 'aria-label': 'Delete plan', onclick: () => { hidden.add(p.id); paint(); withUndo('Plan removed', () => api.items.remove(p.id), () => { hidden.delete(p.id); paint(); }); } }, icon('trash', 'sm')),
        mine ? null : el('span.plan-by.meta', { text: `Added by ${api.partner.name}` }));
    }
    function addSheet() {
      const title = el('input.input', { placeholder: 'What', maxlength: 60 });
      const at = el('input.input', { type: 'datetime-local' });
      let kind = 'call';
      const chips = el('div.chips', {}, KINDS.map(([k, label]) => el(`button.chip${k === kind ? '.on' : ''}`, { onclick: (e) => { kind = k; for (const c of chips.children) c.classList.toggle('on', c === e.currentTarget); } }, label)));
      sheet('Add a plan', (close) => el('div.stack', chips, title, at,
        el('p.meta', { text: `In your time (${api.me.city || TZ}). ${api.partner.name} sees it in theirs.` }),
        el('button.btn.primary.block', { onclick: async () => {
          const t = title.value.trim().slice(0, 60);
          const ms = at.value ? new Date(at.value).getTime() : NaN;
          if (!t || !Number.isFinite(ms)) { toast('Add what and when', { error: true }); return; }
          await api.items.put('plan', { title: t, at: ms, kind }, { notice: 'added a plan' });
          api.sfx?.done();
          close();
        } }, 'Save')));
    }
    api.items.on('plan', paint);
    paint();
  },
};
