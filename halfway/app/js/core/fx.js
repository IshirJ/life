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

/** Opening animation, each time the app opens: the logo blooms on a soft glow with the name under it,
 *  then flies into the small logo at the top of the page while the glow fades away. Tap to skip. */
export function intro() {
  try {
    if (reduced() || sessionStorage.getItem('hw.intro')) return;
    sessionStorage.setItem('hw.intro', '1');
  } catch { return; }
  const o = document.createElement('div');
  o.className = 'intro';
  o.setAttribute('aria-hidden', 'true');
  const arc = document.createElement('div'); arc.className = 'intro-arc';
  const m = document.createElement('div'); m.className = 'intro-mark';
  const w = document.createElement('div'); w.className = 'intro-word'; w.textContent = 'Halfway';
  o.append(arc, m, w);
  document.body.appendChild(o);
  let done = false;
  const finish = () => { if (done) return; done = true; o.classList.add('out'); setTimeout(() => o.remove(), 560); };
  const fly = () => {
    if (done) return;
    const target = document.querySelector('.logo-mini');
    const r = target && target.getBoundingClientRect();
    o.classList.add('fly');
    if (r && r.width) {
      const s = r.width / 148;
      const dx = r.left + r.width / 2 - window.innerWidth / 2;
      const dy = r.top + r.height / 2 - window.innerHeight / 2;
      m.style.animation = 'none';
      m.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
      m.style.borderRadius = `${12 / s}px`;
      m.style.boxShadow = 'none';
      target.style.opacity = '0';
      setTimeout(() => { target.style.transition = 'opacity 200ms'; target.style.opacity = ''; finish(); }, 700);
    } else finish();
  };
  o.addEventListener('pointerdown', fly, { once: true });
  setTimeout(fly, 1250);
}
