// All about them: the quiz answers, laid out as a keepsake. Everything here is read on this phone
// from the encrypted quiz items; nothing is fetched or sent.
import { factsOf, LABELS, US_LABELS } from './quiz.js';

const FAVES = ['colour', 'flower', 'food', 'drink', 'snack', 'song', 'film', 'scent', 'trip', 'obsession', 'gift', 'fear'];
const US_ORDER = ['first', 'bestday', 'date1', 'oursong', 'joke', 'next', 'met'];
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** A guess counts when either answer contains the other, or they share a word of 4+ letters. */
export function close(a, b) {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x.includes(y) || y.includes(x)) return true;
  const wx = new Set(x.split(' ').filter((w) => w.length >= 4));
  return y.split(' ').some((w) => wx.has(w));
}

export default {
  async mount(root, api) {
    const { el, icon } = api.ui;
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/about.css' }));
    const name = () => api.partner.name;
    const body = el('div.about');
    root.append(
      el('div.screen-head', {}, el('button.icon-btn', { onclick: () => api.nav('us'), 'aria-label': 'Back' }, icon('back')), el('span')),
      el('h1.screen-title', { text: `All about ${name()}` }),
      body);

    async function paint() {
      const theirs = await factsOf(api, api.partner.person);
      const mine = await factsOf(api, api.me.person);
      const kids = [];
      const faves = FAVES.filter((q) => theirs.self[q]);
      if (theirs.self.cheer || theirs.self.snack || theirs.self.sleep) {
        kids.push(el('section.ab-care', {},
          el('h2.ab-h', { text: `Looking after ${name()}` }),
          theirs.self.cheer ? el('div.ab-care-row', {}, el('span.meta', { text: 'On a bad day, this helps' }), el('p.ab-quote', { text: theirs.self.cheer })) : null,
          theirs.self.snack ? el('div.ab-care-row', {}, el('span.meta', { text: 'Comfort snack' }), el('p.ab-val', { text: theirs.self.snack })) : null,
          theirs.self.sleep ? el('div.ab-care-row', {}, el('span.meta', { text: 'Actually falls asleep' }), el('p.ab-val', { text: theirs.self.sleep })) : null));
      }
      const tiles = faves.filter((q) => q !== 'snack');
      if (tiles.length) {
        kids.push(el('section', {},
          el('h2.ab-h', { text: `${name()}'s favourites` }),
          el('div.ab-grid', {}, tiles.map((q) => el('div.ab-tile', {}, el('span.meta', { text: LABELS[q] }), el('p.ab-val', { text: theirs.self[q] }))))));
      }
      const us = US_ORDER.filter((q) => theirs.us[q]);
      if (us.length) {
        kids.push(el('section', {},
          el('h2.ab-h', { text: `Us, in ${name()}'s words` }),
          el('div.ab-list', {}, us.map((q) => el('div.ab-us', {},
            el('span.meta', { text: US_LABELS[q] }),
            el('p.ab-quote', { text: theirs.us[q] }),
            mine.us[q] ? el('p.ab-mine', {}, el('span.meta', { text: 'You said  ' }), mine.us[q]) : null)))));
      }
      const guessed = Object.keys(LABELS).filter((q) => theirs.self[q] && mine.guess[q]);
      if (guessed.length) {
        const hits = guessed.filter((q) => close(theirs.self[q], mine.guess[q]));
        kids.push(el('section', {},
          el('h2.ab-h', { text: `How well you know ${name()}` }),
          el('div.ab-score', {}, el('span.ab-score-n', { text: `${hits.length} of ${guessed.length}` }), el('span.meta', { text: 'guesses you got right' })),
          el('div.ab-list', {}, guessed.map((q) => {
            const ok = hits.includes(q);
            return el(`div.ab-guess${ok ? '.ok' : ''}`, {},
              el('span.ab-mark', { 'aria-hidden': 'true' }, icon(ok ? 'heart' : 'close', 'sm')),
              el('div.ab-guess-main', {},
                el('span.meta', { text: LABELS[q] }),
                el('p.ab-val', { text: theirs.self[q] }),
                el('p.ab-mine', {}, el('span.meta', { text: 'You guessed  ' }), mine.guess[q])));
          }))));
      }
      if (!kids.length) {
        kids.push(el('div.ab-empty', {},
          el('p', { text: `${name()} hasn't answered the quiz yet. Once that happens, this page fills itself in.` }),
          el('button.btn.primary', { onclick: () => api.nav('quiz') }, 'Open our quiz')));
      } else {
        kids.push(el('button.btn.block', { onclick: () => api.nav('quiz') }, 'Answer more in our quiz'));
      }
      body.replaceChildren(...kids);
    }
    api.items.on('quiz', () => paint());
    paint();
  },
};
