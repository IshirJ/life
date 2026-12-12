// Our quiz: three rounds — about you, about them (guesses), about us. Answers sync encrypted;
// each person sees the other's self-answers next to their own guesses.
const Q = [
  { id: 'bday', type: 'date', self: 'When is your birthday?', guess: (n) => `When is ${n}'s birthday?` },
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

    function home() {
      clear(view);
      const rounds = [['self', 'About you'], ['guess', `About ${nick()}`], ['us', 'About us']];
      const theirTotal = count(them, 'self') + count(them, 'us');
      put(
        el('div.screen-head', {}, back(() => api.nav('together')), el('span')),
        el('h1.screen-title', { text: 'Our quiz' }),
        el('div.quiz-rounds', {}, rounds.map(([s, label]) => {
          const n = count(me, s), total = ROUNDS[s].length;
          return el('button.quiz-round', { onclick: () => play(s, firstOpen(s)) },
            el('span.qr-name', { text: label }),
            el('span.qr-meta', {}, el('span.num', { text: `${n}/${total}` }), el('span.qr-bar', {}, el('span', { style: { transform: `scaleX(${n / total})` } }))));
        })),
        theirTotal || count(them, 'guess') ? el('button.btn.primary.block', { onclick: results }, `See ${nick()}'s answers`) : el('p.cap', { text: `${nick()} hasn't answered yet.` }));
    }
    const firstOpen = (s) => Math.max(0, ROUNDS[s].findIndex((q) => !get(me, s, q)));

    function play(s, i) {
      if (i >= ROUNDS[s].length) { home(); return; }
      clear(view);
      const q = ROUNDS[s][i];
      const type = qType(s, q);
      const prev = get(me, s, q) || '';
      const input = type === 'date' ? el('input.input.quiz-input', { type: 'date', value: prev }) : el('textarea.textarea.quiz-input', { maxlength: MAX, rows: 3 });
      if (type !== 'date') input.value = prev;
      const save = async (next) => {
        const a = input.value.trim().slice(0, MAX);
        if (a && a !== prev) {
          const last = i === ROUNDS[s].length - 1;
          await api.items.put('quiz', { s, q, a }, { notice: last ? 'finished a quiz round' : null });
          A = await answers(api);
        }
        play(s, next);
      };
      put(
        el('div.screen-head', {}, back(home), el('span.cap.num', { text: `${i + 1} of ${ROUNDS[s].length}` })),
        el('div.qr-bar.wide', {}, el('span', { style: { transform: `scaleX(${(i + 1) / ROUNDS[s].length})` } })),
        el('h2.quiz-q', { text: qText(s, q) }),
        input,
        el('div.quiz-nav', {},
          i > 0 ? el('button.btn', { onclick: () => play(s, i - 1) }, 'Back') : el('span'),
          el('button.link-btn', { onclick: () => play(s, i + 1) }, 'Skip'),
          el('button.btn.primary', { onclick: () => save(i + 1) }, i === ROUNDS[s].length - 1 ? 'Done' : 'Next')));
      setTimeout(() => input.focus({ preventScroll: true }), 50);
    }

    function results() {
      clear(view);
      const rows = [];
      for (const q of ROUNDS.self) {
        const theirs = get(them, 'self', q), mine = get(me, 'guess', q);
        if (!theirs && !mine) continue;
        rows.push(el('div.qa', {},
          el('div.qa-q', { text: qText('guess', q) }),
          el('div.qa-row', {}, el('span.kicker', { text: nick() }), el('span.qa-a.hi', { text: theirs ? fmt('self', q, theirs) : 'Not answered' })),
          el('div.qa-row', {}, el('span.kicker', { text: 'Your guess' }), el('span.qa-a', { text: mine ? fmt('guess', q, mine) : 'No guess yet' }))));
      }
      const usRows = ROUNDS.us.filter((q) => get(them, 'us', q) || get(me, 'us', q)).map((q) => el('div.qa', {},
        el('div.qa-q', { text: qText('us', q) }),
        el('div.qa-row', {}, el('span.kicker', { text: nick() }), el('span.qa-a.hi', { text: get(them, 'us', q) ? fmt('us', q, get(them, 'us', q)) : 'Not answered' })),
        el('div.qa-row', {}, el('span.kicker', { text: 'You' }), el('span.qa-a', { text: get(me, 'us', q) ? fmt('us', q, get(me, 'us', q)) : 'Not answered' }))));
      put(
        el('div.screen-head', {}, back(home), el('span')),
        el('h1.screen-title', { text: `${nick()}'s answers` }),
        rows.length ? el('div', {}, rows) : null,
        usRows.length ? el('div', {}, el('div.kicker.qa-head', { text: 'About us' }), usRows) : null);
    }

    api.items.on('quiz', async ({ local }) => { if (local) return; A = await answers(api); if (view.querySelector('.quiz-rounds')) home(); });
    home();
  },
};
