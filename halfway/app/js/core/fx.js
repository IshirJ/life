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

/** Opening animation, once per app launch: the logo blooms on a soft drifting glow with the name under it,
 *  beats twice, then morphs into the small logo at the top of the page while the glow fades away.
 *  The overlay never takes input (pointer-events: none): the page underneath is live from the first frame,
 *  and any touch or key skips straight to the morph. Only transform and opacity animate. */
export function intro() {
  try {
    if (reduced() || sessionStorage.getItem('hw.intro')) return;
    sessionStorage.setItem('hw.intro', '1');
  } catch { return; }
  const mk = (cls, parent) => { const n = document.createElement('div'); n.className = cls; if (parent) parent.appendChild(n); return n; };
  const o = mk('intro');
  o.setAttribute('aria-hidden', 'true');
  mk('intro-bg', o); mk('intro-glow', o); mk('intro-ring', o); mk('intro-ring r2', o);
  const m = mk('intro-mark', o); m.appendChild(document.createElement('i'));
  const w = mk('intro-word', o); w.textContent = 'Halfway';
  document.body.appendChild(o);
  document.documentElement.classList.add('intro-on');
  let done = false, flown = false;
  const timers = [];
  const later = (fn, ms) => timers.push(setTimeout(fn, ms));
  const finish = () => {
    if (done) return; done = true;
    timers.forEach(clearTimeout);
    o.classList.add('out');
    document.documentElement.classList.remove('intro-on');
    setTimeout(() => o.remove(), 280);
  };
  const fly = (quick = false) => {
    if (flown) return; flown = true;
    off();
    const target = document.querySelector('.logo-mini');
    const r = target && target.getBoundingClientRect();
    const main = document.getElementById('main');
    if (main) { main.classList.remove('settle'); void main.offsetWidth; main.classList.add('settle'); setTimeout(() => main.classList.remove('settle'), 620); }
    o.classList.add('fly');
    if (r && r.width && r.bottom > 0 && r.top < innerHeight) {
      const s = r.width / 148;
      const dx = r.left + r.width / 2 - innerWidth / 2;
      const dy = r.top + r.height / 2 - innerHeight / 2;
      if (quick) m.style.transitionDuration = '420ms';
      target.style.opacity = '0';
      requestAnimationFrame(() => { m.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`; });
      later(() => { target.style.transition = 'opacity 160ms'; target.style.opacity = ''; setTimeout(() => { target.style.transition = ''; }, 200); finish(); }, quick ? 420 : 640);
    } else {
      m.style.transition = 'transform 360ms cubic-bezier(.2,.9,.1,1), opacity 300ms ease';
      requestAnimationFrame(() => { m.style.transform = 'scale(0.6)'; m.style.opacity = '0'; });
      later(finish, 360);
    }
  };
  const skip = () => fly(true);
  const off = () => { removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); };
  addEventListener('pointerdown', skip, { capture: true, passive: true });
  addEventListener('keydown', skip, true);
  later(() => o.classList.add('beat'), 760);
  later(() => fly(false), 1500);
  later(finish, 4000); // never stay up, whatever happens
}

// ---------- shared motion helpers (DESIGN_RULES v4, motion 3/10/13) ----------
const still = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
/** Count a number up (or down) to `to` inside `node`. Interruptible: a newer call wins. */
export function countUp(node, to, { ms = 600, format = (n) => String(n) } = {}) {
  if (!node) return;
  const from = Number(node.dataset.n ?? (parseFloat(node.textContent) || 0));
  node.dataset.n = String(to);
  if (still() || !Number.isFinite(from) || from === to) { node.textContent = format(to); return; }
  const t0 = performance.now(), id = (node._cu = (node._cu || 0) + 1);
  const step = (t) => {
    if (node._cu !== id) return;
    const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
    node.textContent = format(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
/** FLIP: call before a DOM change with the container; returns a function to call after it. Rows need stable data-key. */
export function flip(container) {
  if (!container || still()) return () => {};
  const first = new Map([...container.children].map((c) => [c.dataset.key, c.getBoundingClientRect()]));
  return () => {
    for (const c of container.children) {
      const f = first.get(c.dataset.key);
      if (!f) { c.animate?.([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' }); continue; }
      const l = c.getBoundingClientRect(), dx = f.left - l.left, dy = f.top - l.top;
      if (dx || dy) c.animate?.([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
  };
}
/** Animated removal: collapse + fade a node, then resolve. Use before hiding a deleted row. */
export function leave(node) {
  if (!node || still() || !node.animate) return Promise.resolve();
  const h = node.offsetHeight;
  return node.animate([{ opacity: 1, height: `${h}px`, transform: 'none' }, { opacity: 0, height: '0px', transform: 'translateX(-24px)', margin: 0, padding: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
}
/** Animated return (undo): expand + fade a node back in. */
export function enter(node) { if (node && !still()) node.animate?.([{ opacity: 0, transform: 'translateX(-24px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); }
