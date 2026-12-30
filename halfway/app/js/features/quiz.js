// Our quiz: three rounds (about you, about them as guesses, about us). Answers sync encrypted;
// each person sees the other's self-answers next to their own guesses.
const Q = [
  { id: 'colour', self: 'Your favourite colour?', guess: (n) => `${n}'s favourite colour?` },
  { id: 'flower', self: 'Your favourite flower?', guess: (n) => `${n}'s favourite flower?` },
  { id: 'food', self: 'A food you could eat every day?', guess: (n) => `A food ${n} could eat every day?` },
  { id: 'drink', self: 'Your usual coffee, tea or drink order?', guess: (n) => `${n}'s usual drink order?` },
  { id: 'snack', self: 'Your comfort snack?', guess: (n) => `${n}'s comfort snack?` },
  { id: 'song', self: 'A song you have on repeat right now?', guess: (n) => `A song ${n} has on repeat?` },
  { id: 'cheer', self: 'What cheers you up on a bad day?', guess: (n) => `What cheers ${n} up on a bad day?` },
  { id: 'sleep', self: 'When do you actually fall asleep?', guess: (n) => `When does ${n} actually fall asleep?` },
  { id: 'trip', self: 'Your dream trip?', guess: (n) => `${n}'s dream trip?` },
  { id: 'obsession', self: 'Your current obsession?', guess: (n) => `${n}'s current obsession?` },
  { id: 'gift', self: 'The best gift you ever got?', guess: (n) => `The best gift ${n} ever got?` },
  { id: 'scent', self: 'A smell you love?', guess: (n) => `A smell ${n} loves?` },
  { id: 'film', self: 'A film you never get tired of?', guess: (n) => `A film ${n} never gets tired of?` },
  { id: 'fear', self: 'Something small that scares you?', guess: (n) => `Something small that scares ${n}?` },
];
const US = [
  { id: 'met', q: 'Where did we first meet?' },
  { id: 'first', q: 'What did you notice first about the other?' },
  { id: 'date1', q: 'Our first date, in a few words?' },
  { id: 'official', type: 'date', q: 'When did we become official?' },
  { id: 'oursong', q: 'Our song?' },
  { id: 'bestday', q: 'Our best day together so far?' },
  { id: 'next', q: 'Where should we go next together?' },
  { id: 'joke', q: 'Our best inside joke?' },
];
/** Short labels for showing answers around the app (About page, the daily little thing). */
export const LABELS = {
  colour: 'Favourite colour', flower: 'Favourite flower', food: 'Could eat every day', drink: 'Drink order', snack: 'Comfort snack',
  song: 'On repeat', cheer: 'What helps on a bad day', sleep: 'Falls asleep', trip: 'Dream trip', obsession: 'Current obsession',
  gift: 'Best gift ever', scent: 'A smell to love', film: 'Never tired of this film', fear: 'A small fear',
};
export const US_LABELS = {
  met: 'Where we met', first: 'Noticed first about you', date1: 'Our first date', oursong: 'Our song',
  bestday: 'Best day with you', next: 'Where to go next, together', joke: 'Our inside joke',
};
/** One person's answers as { self: {q: a}, guess: {q: a}, us: {q: a} }. Dates other than 'official' are never included. */
export async function factsOf(api, person) {
  const A = await answers(api);
  const out = { self: {}, guess: {}, us: {} };
  for (const [k, v] of Object.entries(A)) { const [who, s, q] = k.split('|'); if (who === person && out[s] && (LABELS[q] || US_LABELS[q])) out[s][q] = v.a; }
  return out;
}
const ROUNDS = { self: Q.map((x) => x.id), guess: Q.map((x) => x.id), us: US.map((x) => x.id) };
const MAX = 300;

/** Latest answer per (person, round, question). */
export async function answers(api) {
  const out = {};
  for (const it of await api.items.list('quiz')) {
    const b = it.body || {};
    if (!ROUNDS[b.s]?.includes(b.q) || typeof b.a !== 'string' || b.a.length > MAX) continue;
    const k = `${it.person}|${b.s}|${b.q}`;
    if (!out[k] || out[k].ts <= it.ts) out[k] = { a: b.a, ts: it.ts };
  }
  return out;
}

export default {
  async mount(root, api) {
    const { el, icon, toast, clear } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/quiz.css' }));
    const me = api.me.person, them = api.partner.person;
    const nick = () => api.partner.name;
    const view = el('div.quiz');
    const put = (...kids) => view.append(...kids.flat(Infinity).filter((k) => k != null && k !== false));
    root.appendChild(view);
    let A = await answers(api);
    const get = (person, s, q) => A[`${person}|${s}|${q}`]?.a;
    const count = (person, s) => ROUNDS[s].filter((q) => get(person, s, q)).length;
    const qText = (s, q) => (s === 'us' ? US.find((x) => x.id === q).q : s === 'self' ? Q.find((x) => x.id === q).self : Q.find((x) => x.id === q).guess(nick()));
    const qType = (s, q) => (s === 'us' ? US : Q).find((x) => x.id === q).type || 'text';
    const fmt = (s, q, a) => (qType(s, q) === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(a) ? new Date(`${a}T12:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long', ...(q === 'official' ? { year: 'numeric' } : {}) }) : a);
    const back = (to) => el('button.icon-btn', { onclick: to, 'aria-label': 'Back' }, icon('back'));

    // The same hand-drawn arrow as the Together list: navigation lists are hairline rows everywhere.
    const arrow = () => {
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', '0 0 32 16'); svg.setAttribute('class', 'qr-arrow'); svg.setAttribute('aria-hidden', 'true');
      for (const d of ['M2 8.5 C10 7.6 18 8.4 28 8', 'M22.5 3 L28.5 8 L22.8 13.2']) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); svg.appendChild(p); }
      return svg;
    };
    function home() {
      clear(view);
      screen = 'home';
      const rounds = [['self', 'About you', 'Your favourites and little habits'], ['guess', `About ${nick()}`, `What you think ${nick()} would say`], ['us', 'About us', 'The story of you two']];
      const theirTotal = count(them, 'self') + count(them, 'us');
      put(
        el('div.screen-head', {}, back(() => api.nav('together')), el('span')),
        el('h1.screen-title', { text: 'Our quiz' }),
        el('div.quiz-rounds', {}, rounds.map(([s, label, sub]) => {
          const n = count(me, s), total = ROUNDS[s].length;
          return el('button.quiz-round', { onclick: () => play(s, firstOpen(s)) },
            el('span.qr-top', {}, el('span.qr-name', { text: label }), el(`span.qr-count${n === total ? '.done' : ''}`, { text: n === total ? 'All done' : `${n} of ${total}` })),
            el('span.meta', { text: sub }),
            el('span.qr-bar', {}, el('span', { style: { transform: `scaleX(${n / total})` } })),
            arrow());
        })),
        theirTotal || count(them, 'guess') ? el('button.btn.primary.block', { onclick: results }, `See ${nick()}'s answers`) : el('p.meta.quiz-wait', { text: `${nick()} hasn't answered yet.` }));
    }
    const firstOpen = (s) => Math.max(0, ROUNDS[s].findIndex((q) => !get(me, s, q)));

    let screen = 'home';
    function play(s, i, ret = home) {
      if (i < 0 || i >= ROUNDS[s].length) { ret(); return; }
      screen = 'play';
      clear(view);
      const q = ROUNDS[s][i];
      const type = qType(s, q);
      const prev = get(me, s, q) || '';
      const input = type === 'date' ? el('input.input.quiz-input', { type: 'date', value: prev, 'aria-label': 'Answer' }) : el('textarea.textarea.quiz-input', { maxlength: MAX, rows: 3, placeholder: 'Your answer', 'aria-label': 'Answer', enterkeyhint: 'next' });
      if (type !== 'date') input.value = prev;
      let saving = false;
      const save = async (next) => {
        if (saving) return; saving = true;
        const a = input.value.trim().slice(0, MAX);
        if (a && a !== prev) {
          const last = ret === home && i === ROUNDS[s].length - 1;
          await api.items.put('quiz', { s, q, a }, { notice: last ? 'finished a quiz round' : null });
          A = await answers(api);
        }
        play(s, next, ret);
      };
      put(
        el('div.screen-head', {}, back(ret), el('span.cap.num', { text: `${i + 1} of ${ROUNDS[s].length}` })),
        el('div.qr-bar.wide', {}, el('span', { style: { transform: `scaleX(${(i + 1) / ROUNDS[s].length})` } })),
        el('div.meta.quiz-round-label', { text: s === 'self' ? 'About you' : s === 'guess' ? `About ${nick()}` : 'About us' }),
        el('h2.quiz-q', { text: qText(s, q) }),
        input,
        el('div.quiz-nav', {},
          i > 0 && ret === home ? el('button.btn', { onclick: () => play(s, i - 1, ret) }, 'Back') : el('span'),
          ret === home ? el('button.link-btn', { onclick: () => play(s, i + 1, ret) }, 'Skip') : el('span'),
          el('button.btn.primary', { onclick: () => save(ret === home ? i + 1 : ROUNDS[s].length) }, ret !== home || i === ROUNDS[s].length - 1 ? 'Done' : 'Next')));
      if (type !== 'date') input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save(ret === home ? i + 1 : ROUNDS[s].length); } });
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }

    function results() {
      clear(view);
      screen = 'results';
      const qa = (question, theirs, mineLabel, mine, noMine, s, q) => el('div.qa', {},
        el('div.qa-top', {}, el('div.qa-q', { text: question }), el('button.link-btn.qa-edit', { 'aria-label': `Edit your answer: ${question}`, onclick: () => play(s, ROUNDS[s].indexOf(q), results) }, mine ? 'Edit' : 'Answer')),
        el(`p.qa-a${theirs ? '.hi' : '.none'}`, { text: theirs || 'Not answered yet' }),
        el(`p.qa-mine${mine ? '' : '.none'}`, {}, mine ? el('span.meta', { text: `${mineLabel}  ` }) : null, mine || noMine));
      const rows = [];
      for (const q of ROUNDS.self) {
        const theirs = get(them, 'self', q), mine = get(me, 'guess', q);
        if (!theirs && !mine) continue;
        rows.push(qa(qText('guess', q), theirs && fmt('self', q, theirs), 'You guessed', mine && fmt('guess', q, mine), 'No guess from you yet', 'guess', q));
      }
      const usRows = ROUNDS.us.filter((q) => get(them, 'us', q) || get(me, 'us', q)).map((q) => qa(qText('us', q), get(them, 'us', q) && fmt('us', q, get(them, 'us', q)), 'You said', get(me, 'us', q) && fmt('us', q, get(me, 'us', q)), 'You haven\'t answered yet', 'us', q));
      put(
        el('div.screen-head', {}, back(home), el('span')),
        el('h1.screen-title', { text: `${nick()}'s answers` }),
        rows.length ? [el('h2.qa-head', { text: `About ${nick()}` }), ...rows] : null,
        usRows.length ? [el('h2.qa-head', { text: 'About us' }), ...usRows] : null);
    }

    api.items.on('quiz', async ({ local }) => { if (local) return; A = await answers(api); if (screen === 'home') home(); else if (screen === 'results') { const y = window.scrollY; results(); window.scrollTo(0, y); } });
    home();
  },
};
