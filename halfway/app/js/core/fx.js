// Small effects: synthesized sounds (no audio files), scroll reveal, and the opening animation.
// Sound is a per-device preference (localStorage), on by default.
let ctx = null;
const KEY = 'hw.sound';
export const soundOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setSound = (on) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch {} };

function ac() {
  if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
// iOS only allows audio after a user gesture: wake the context on the first touch.
window.addEventListener('pointerdown', () => { if (soundOn()) ac(); }, { once: true, passive: true });

function tone(freq, { at = 0, dur = 0.18, type = 'sine', vol = 0.18, slide = 0 } = {}) {
  const a = ac(); if (!a || !soundOn()) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + dur + 0.02);
}
export const sfx = {
  beat() { tone(92, { dur: 0.16, vol: 0.32, slide: -30 }); tone(78, { at: 0.2, dur: 0.18, vol: 0.24, slide: -24 }); },
  arrive() { tone(660, { dur: 0.25, vol: 0.08, type: 'triangle' }); tone(990, { at: 0.12, dur: 0.35, vol: 0.06, type: 'triangle' }); },
  tick() { tone(1400, { dur: 0.03, vol: 0.04, type: 'square' }); },
  swish() { tone(420, { dur: 0.14, vol: 0.03, type: 'triangle', slide: 260 }); },
  done() { tone(523, { dur: 0.12, vol: 0.07, type: 'triangle' }); tone(784, { at: 0.09, dur: 0.22, vol: 0.07, type: 'triangle' }); },
};

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Fade/slide sections in as they scroll into view. */
let io = null;
export function reveal(root) {
  if (reduced() || !('IntersectionObserver' in window)) return;
  io ||= new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }, { rootMargin: '0px 0px -8% 0px' });
  for (const n of root.querySelectorAll('.section, .paper, .reveal')) { if (!n.classList.contains('in')) { n.classList.add('rv'); io.observe(n); } }
}

/** Opening animation: the monogram blooms, then the app slides up. Once per day, skippable by tapping. */
export function intro() {
  try {
    const today = new Date().toDateString();
    if (reduced() || localStorage.getItem('hw.intro') === today) return;
    localStorage.setItem('hw.intro', today);
  } catch { return; }
  const o = document.createElement('div');
  o.className = 'intro';
  const m = document.createElement('div');
  m.className = 'intro-mark';
  o.appendChild(m);
  document.body.appendChild(o);
  const end = () => { o.classList.add('out'); setTimeout(() => o.remove(), 500); };
  o.addEventListener('pointerdown', end, { once: true });
  setTimeout(end, 1300);
}
