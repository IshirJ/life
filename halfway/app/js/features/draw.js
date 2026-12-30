// Draw tab: a live shared canvas (both draw at once, strokes stream over the live channel and are
// stored as durable `stroke` items on lift) and a "Touch" mode (hold your thumbs on the same circle).
import { ICONS } from '../core/icons.js';
import { countUp } from '../core/fx.js';

ICONS.canvasNew = 'M5 4h9l5 5v11H5z|M14 4v5h5|M12 12v6|M9 15h6';
ICONS.fingerprint = 'M6.5 6.2A8 8 0 0 1 20 12v1|M4 12a8 8 0 0 1 1-3.9|M8 12a4 4 0 0 1 8 0v1.5a12 12 0 0 1-1.3 5.5|M12 12v2a8 8 0 0 1-1.6 4.8|M8 15.5a6 6 0 0 1-1.6 3|M19.6 16.5a14 14 0 0 1-.9 3';

const ASPECT = 3 / 4;                 // width / height (portrait)
const WIDTHS = [0.006, 0.014, 0.03];  // fraction of canvas width
const WIDTH_NAMES = ['Thin', 'Medium', 'Thick'];
const ERASE_MULT = 2.4;
const SEND_MS = 40;                   // draw batches: 25 msg/s
const CURSOR_MS = 200;                // cursor: 5 msg/s (draw batches also move the ring)
const MAX_PTS = 1500;
const LIVE_MAX_PTS = 6000;
// Pens follow the theme: a stroke stores its pen key (and a hex fallback for older clients), so a
// drawing re-inks itself when the colour scheme flips. The paper is --raised, read at runtime.
const PENS = [
  { k: 'ink', n: 'Ink' },
  { k: 'hi', n: 'Red' },
  { k: 'tint', n: 'Pink' },
  { k: 'main', n: 'Cream' },
];
const PEN_KEYS = new Set(PENS.map((p) => p.k));
const THEME = { paper: '#fffdfb', ink: '#3b1e2a', hi: '#a8124a', tint: '#d3889f', main: '#f6eee8' };
const EXPORT_W = 1200, EXPORT_H = 1600;
const TOUCH_SEND_MS = 400, TOUCH_STALE_MS = 1500;

const HEX = /^#[0-9a-fA-F]{6}$/;
const ID = /^[A-Za-z0-9_-]{1,80}$/;

// ---------- geometry ----------
const r4 = (n) => Math.round(n * 10000) / 10000;
const clamp01 = (n) => Math.min(1.05, Math.max(-0.05, n));

/** Iterative Ramer–Douglas–Peucker on [[x,y],...]. */
function rdp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  const e2 = eps * eps;
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = pts[a], [bx, by] = pts[b];
    const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy;
    let best = -1, bi = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i];
      let d2;
      if (len2 === 0) d2 = (px - ax) ** 2 + (py - ay) ** 2;
      else {
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
        d2 = (px - ax - t * dx) ** 2 + (py - ay - t * dy) ** 2;
      }
      if (d2 > best) { best = d2; bi = i; }
    }
    if (best > e2 && bi > 0) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function simplify(pts) {
  let eps = 0.0007, out = rdp(pts, eps);
  while (out.length > MAX_PTS) { eps *= 1.6; out = rdp(pts, eps); }
  return out.map(([x, y]) => [r4(x), r4(y)]);
}
const flat = (pts) => pts.flatMap((p) => p);
function unflat(arr) { const out = []; for (let i = 0; i + 1 < arr.length; i += 2) out.push([arr[i], arr[i + 1]]); return out; }

// ---------- validation of partner data ----------
function validPts(a, max) {
  if (!Array.isArray(a) || a.length < 2 || a.length % 2 || a.length > max * 2) return null;
  for (const n of a) if (typeof n !== 'number' || !Number.isFinite(n) || n < -0.2 || n > 1.2) return null;
  return unflat(a);
}
function validStyle(b) {
  return b && typeof b.color === 'string' && HEX.test(b.color)
    && typeof b.w === 'number' && Number.isFinite(b.w) && b.w > 0 && b.w <= 0.2
    && (b.mode === 'draw' || b.mode === 'erase')
    && (b.pen === undefined || PEN_KEYS.has(b.pen));
}
function parseStroke(item) {
  const b = item?.body;
  if (!b || typeof b.cid !== 'string' || !ID.test(b.cid) || typeof b.sid !== 'string' || !ID.test(b.sid) || !validStyle(b)) return null;
  const pts = validPts(b.pts, MAX_PTS);
  if (!pts) return null;
  return { id: item.id, ts: Number(item.ts) || 0, person: item.person, cid: b.cid, sid: b.sid, pts, color: b.color, pen: b.pen, w: b.w, mode: b.mode };
}

// ---------- rendering ----------
function drawStroke(ctx, s, W, H) {
  const { pts } = s;
  if (!pts.length) return;
  ctx.save();
  ctx.globalCompositeOperation = s.mode === 'erase' ? 'destination-out' : 'source-over';
  ctx.strokeStyle = ctx.fillStyle = s.mode === 'erase' ? '#000' : ((s.pen && THEME[s.pen]) || s.color);
  const lw = Math.max(1, s.w * W * (s.mode === 'erase' ? ERASE_MULT : 1));
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0][0] * W, pts[0][1] * H, lw / 2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * W, pts[0][1] * H);
    // Catmull-Rom through every point: the simplified stored stroke keeps the exact shape
    // the live (dense) stroke had, so nothing shifts when a line is committed.
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      ctx.bezierCurveTo(
        (p1[0] + (p2[0] - p0[0]) / 6) * W, (p1[1] + (p2[1] - p0[1]) / 6) * H,
        (p2[0] - (p3[0] - p1[0]) / 6) * W, (p2[1] - (p3[1] - p1[1]) / 6) * H,
        p2[0] * W, p2[1] * H);
    }
    ctx.stroke();
  }
  ctx.restore();
}
function drawCover(ctx, img, W, H) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const s = Math.max(W / iw, H / ih);
  const dw = iw * s, dh = ih * s;
  ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
}
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 20);
};

export default {
  async mount(root, api) {
    const { el, icon, toast, sheet, haptic } = api.ui;
    // Local confirm: core ui.confirm() resolves false on OK because close() fires onClose first.
    const confirm = (title, body, okText) => new Promise((resolve) => {
      let done = false;
      const finish = (v) => { if (!done) { done = true; resolve(v); } };
      sheet(title, (close) => el('div.stack', {},
        el('p.muted', { text: body }),
        el('button.btn.block.primary', { onclick: () => { finish(true); close(); } }, okText),
        el('button.btn.block.ghost', { onclick: () => { finish(false); close(); } }, 'Cancel')), { onClose: () => finish(false) });
    });
    root.classList.add('draw-screen');
    root.appendChild(el('link', { rel: 'stylesheet', href: '/css/draw.css' }));

    const toHex = (c, fb) => (HEX.test(c) ? c.toLowerCase() : fb);
    const mix = (a, b, t) => {
      const ch = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
      return '#' + [0, 1, 2].map((i) => Math.round(ch(a, i) * (1 - t) + ch(b, i) * t).toString(16).padStart(2, '0')).join('');
    };
    function readTheme() {
      const css = getComputedStyle(document.documentElement);
      const v = (name, fb) => toHex(css.getPropertyValue(name).trim(), fb);
      THEME.paper = v('--raised', '#fffdfb');
      THEME.ink = v('--c-ink', '#3b1e2a');
      THEME.hi = v('--c-hi', '#a8124a');
      THEME.main = v('--c-main', '#f6eee8');
      THEME.tint = mix(THEME.hi, THEME.paper, 0.5);
    }
    readTheme();

    const partnerName = () => api.partner.name || api.nameOf(api.partner.person);
    const me = api.me.person;

    // ----- route: plain canvas or drawing over a photo -----
    const sub = typeof api.sub === 'string' ? api.sub : '';
    const photoF = sub.startsWith('photo:') && ID.test(sub.slice(6)) ? sub.slice(6) : null;

    // ----- state -----
    let cid = photoF ? `p-${photoF}` : null;
    let strokes = [];                 // committed strokes of current canvas, render order
    const committedSids = new Set();
    const live = new Map();           // sid -> { chunks: [[i, pts]], pts, color, w, mode, at }
    let mine = null;                  // my in-progress stroke { sid, pts, color, w, mode, sent }
    let pen = 'ink', wIdx = 1, erasing = false;
    let mode = 'draw';
    let W = 0, H = 0, dpr = 1;
    let bgImg = null;
    let dirty = false, raf = 0;
    let lastTs = 0;
    let destroyed = false;
    let holding = false, touchTimer = 0, touchPointer = null;
    let partnerHoldAt = 0, partnerHolding = false, wasBoth = false;
    const timers = new Set();
    const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };
    const stop = (t) => { clearInterval(t); timers.delete(t); };

    // ----- header -----
    const presDot = el('span.dot');
    const presText = el('span', {});
    const seg = el('div.seg.draw-seg', { role: 'tablist' });
    const segDraw = el('button', { role: 'tab', onclick: () => setMode('draw') }, 'Draw');
    const segTouch = el('button', { role: 'tab', onclick: () => setMode('touch') }, 'Touch');
    seg.append(segDraw, segTouch);
    const head = el('div.screen-head.draw-head', {},
      photoF ? el('button.icon-btn.plain', { onclick: () => api.nav('photos'), 'aria-label': 'Back to Photos' }, icon('back')) : null,
      el('div.draw-title', {},
        el('h1.screen-title', { text: 'Draw' }),
        el('div.cap.row.draw-pres', {}, presDot, presText)),
      el('div.spacer'),
      seg);
    root.appendChild(head);

    // ----- draw view -----
    const bgC = el('canvas.draw-bg', { 'aria-hidden': 'true' });
    const inkC = el('canvas.draw-ink', { role: 'img', 'aria-label': 'Shared drawing' });
    const committed = document.createElement('canvas');
    const ring = el('div.draw-ring', { 'aria-hidden': 'true' });
    const activity = el('div.pill.draw-activity', { 'aria-live': 'polite' }, el('span.draw-activity-dot'), el('span', {}));
    const hint = el('div.draw-hint', {}, el('div', { text: 'Draw something.' }));
    const stage = el('div.draw-stage', {}, bgC, inkC, hint, ring, activity);
    const stageWrap = el('div.draw-stage-wrap', { dataset: { noswipe: '' } }, stage);

    const swatches = PENS.map((p) => el('button.draw-swatch', {
      'aria-label': p.n, dataset: { pen: p.k },
      onclick: () => { pen = p.k; erasing = false; syncTools(); },
    }, el('span', { class: `pen-${p.k}` })));
    const eraserBtn = el('button.draw-tool', { 'aria-label': 'Eraser', onclick: () => { erasing = !erasing; syncTools(); } }, icon('eraser'));
    const widthBtns = WIDTHS.map((w, i) => el('button.draw-tool.draw-width', {
      'aria-label': `${WIDTH_NAMES[i]} line`, onclick: () => { wIdx = i; syncTools(); },
    }, el('span', { style: { width: `${[4, 8, 13][i]}px`, height: `${[4, 8, 13][i]}px` } })));
    const undoBtn = el('button.draw-tool', { 'aria-label': 'Undo my last line', onclick: () => undo() }, icon('undo'));
    const saveBtn = el('button.draw-tool', { 'aria-label': 'Save to gallery', onclick: () => save() }, icon('download'));
    const newBtn = photoF ? null : el('button.draw-tool', { 'aria-label': 'New canvas', onclick: () => newCanvas() }, icon('canvasNew'));
    const toolbar = el('div.draw-toolbar', {},
      el('div.draw-palette', {}, el('div.draw-swatches', {}, swatches), el('span.draw-sep'), el('div.draw-widths', {}, widthBtns)),
      el('div.draw-actions', {}, eraserBtn, undoBtn, el('div.spacer'), saveBtn, newBtn));
    const drawView = el('div.draw-body', {}, stageWrap, toolbar);

    // ----- touch view: a full-bleed hero (ambient glow, the newest shared photo graded under a scrim) -----
    const myRing = el('div.touch-ring.me');
    const theirRing = el('div.touch-ring.them');
    const glow = el('div.touch-glow');
    const touchPad = el('button.touch-pad', { 'aria-label': 'Hold your thumb here', dataset: { noswipe: '' } },
      glow, el('div.touch-blob'), theirRing, myRing,
      el('div.touch-core', {}, icon('fingerprint', 'lg touch-fp'), icon('heart', 'lg touch-heart')));
    const touchTitle = el('div.title-serif.center.touch-title', {});
    const touchSub = el('p.muted.center.touch-sub', {});
    const touchAction = el('button.btn.sm', { onclick: () => api.nav('us'), hidden: true }, icon('heart', 'sm'), 'Send a tap from Us');
    const touchFx = el('div.touch-fx', { 'aria-hidden': 'true' });
    const touchClock = el('div.touch-clock', { 'aria-live': 'off' }, '0:00');
    const touchBest = el('span.touch-best');
    const recDot = el('span.touch-rec', {}, el('i'), 'Recording');
    const touchMeta = el('p.meta.touch-meta', {}, touchBest, recDot);
    let micOn = (() => { try { return localStorage.getItem('hw.holdmic') !== '0'; } catch { return true; } })();
    const micBtn = el('button.chip.touch-mic', { onclick: () => { micOn = !micOn; try { localStorage.setItem('hw.holdmic', micOn ? '1' : '0'); } catch {} paintMic(); if (!micOn) dropStream(); } });
    const listen = el('div.touch-listen', { hidden: true });
    const heroImg = el('img.touch-hero-img', { alt: '', draggable: false, hidden: true });
    const hero = el('div.touch-hero', { 'aria-hidden': 'true' }, heroImg, el('div.touch-hero-scrim'), el('div.touch-hero-glow'));
    const touchView = el('div.touch-body', { hidden: true }, hero, touchFx, touchClock, touchPad,
      el('div.touch-text', {}, touchTitle, touchSub, touchAction, touchMeta), el('div.touch-foot', {}, listen, micBtn));

    root.append(drawView, touchView);

    function syncTools() {
      for (const s of swatches) {
        s.classList.toggle('on', !erasing && s.dataset.pen === pen);
        s.setAttribute('aria-pressed', String(!erasing && s.dataset.pen === pen));
        s.firstChild.style.background = THEME[s.dataset.pen];
      }
      eraserBtn.classList.toggle('on', erasing);
      eraserBtn.setAttribute('aria-pressed', String(erasing));
      widthBtns.forEach((b, i) => { b.classList.toggle('on', i === wIdx); b.setAttribute('aria-pressed', String(i === wIdx)); });
      const hasMine = strokes.some((s) => s.person === me);
      undoBtn.disabled = !hasMine;
    }
    function setMode(m) {
      mode = m;
      segDraw.classList.toggle('on', m === 'draw'); segDraw.setAttribute('aria-selected', String(m === 'draw'));
      segTouch.classList.toggle('on', m === 'touch'); segTouch.setAttribute('aria-selected', String(m === 'touch'));
      drawView.hidden = m !== 'draw';
      touchView.hidden = m !== 'touch';
      root.classList.toggle('touching', m === 'touch');
      if (!photoF && location.hash.startsWith('#draw')) { try { history.replaceState(null, '', m === 'touch' ? '#draw/touch' : '#draw'); } catch {} }
      if (m === 'touch') paintHero();
      if (m !== 'touch' && typeof dropStream === 'function') dropStream();
      if (m === 'draw') layout(); else { releaseTouch(); renderTouch(); }
    }

    // ----- presence -----
    // Live strokes or a held thumb prove the partner is here even before the presence ping lands.
    let lastLiveAt = 0;
    const partnerHere = () => api.presence.partnerOnline() || Date.now() - lastLiveAt < 4000;
    const sawLive = () => { const was = partnerHere(); lastLiveAt = Date.now(); if (!was) renderPresence(); };
    function renderPresence() {
      const on = partnerHere();
      presDot.classList.toggle('on', on);
      presText.textContent = on ? `${partnerName()} is here` : `${partnerName()} is away`;
      renderTouch();
    }
    renderPresence();
    api.presence.on(renderPresence);

    // ----- sizing -----
    function layout() {
      if (destroyed || drawView.hidden) return;
      const landscape = window.innerWidth > window.innerHeight && window.innerHeight < 560;
      drawView.classList.toggle('side', landscape);
      const availW = stageWrap.clientWidth;
      if (!availW || !stageWrap.isConnected) return;
      const top = stageWrap.getBoundingClientRect().top + window.scrollY;
      const padB = parseFloat(getComputedStyle(root).paddingBottom) || 0;
      // Portrait: toolbar sits under the canvas, above the dock. Landscape: toolbar is beside it,
      // but the canvas still has to stop above the fixed dock.
      // Stop 16px above the floating dock (not the whole scroll clearance) so the paper gets every pixel.
      // Layout boxes only (offsetHeight + computed bottom): the dock may be mid-animation (transformed).
      const dock = document.querySelector('nav.dock');
      const dockB = dock ? parseFloat(getComputedStyle(dock).bottom) : NaN;
      const clear = dock && dock.offsetHeight && Number.isFinite(dockB) ? dock.offsetHeight + dockB + 16 : padB;
      const below = landscape ? Math.max(16, clear) : toolbar.offsetHeight + 16 + clear;
      const availH = Math.max(landscape ? 180 : 260, window.innerHeight - top - below);
      const cw = Math.floor(Math.min(availW, availH * ASPECT));
      const ch = Math.floor(cw / ASPECT);
      stage.style.width = `${cw}px`;
      stage.style.height = `${ch}px`;
      const nd = Math.min(3, window.devicePixelRatio || 1);
      if (cw === W && ch === H && nd === dpr) return;
      W = cw; H = ch; dpr = nd;
      for (const c of [bgC, inkC, committed]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      for (const c of [bgC, inkC]) { c.style.width = `${W}px`; c.style.height = `${H}px`; }
      renderBg();
      renderCommitted();
    }
    const ro = new ResizeObserver(() => layout());
    ro.observe(stageWrap);
    const onResize = () => layout();
    // The shell's "Connecting…" strip above <main> shifts us down/up without changing our width.
    api.presence.onStatus(() => requestAnimationFrame(() => layout()));
    window.addEventListener('resize', onResize);
    api.onCleanup(() => { ro.disconnect(); window.removeEventListener('resize', onResize); });
    // Paper and pens follow light/dark; re-ink everything when the scheme flips.
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    const onScheme = () => { readTheme(); if (W && H) { renderBg(); renderCommitted(); } else syncTools(); };
    scheme.addEventListener('change', onScheme);
    api.onCleanup(() => scheme.removeEventListener('change', onScheme));

    function renderBg() {
      const ctx = bgC.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = THEME.paper;
      ctx.fillRect(0, 0, W, H);
      if (bgImg) drawCover(ctx, bgImg, W, H);
    }
    function renderCommitted() {
      const ctx = committed.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, committed.width, committed.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const s of strokes) drawStroke(ctx, s, W, H);
      lastTs = strokes.length ? strokes[strokes.length - 1].ts : 0;
      hint.hidden = strokes.length > 0 || live.size > 0 || !!mine;
      syncTools();
      invalidate();
    }
    function invalidate() {
      if (dirty || destroyed) return;
      dirty = true;
      raf = requestAnimationFrame(paint);
    }
    function paint() {
      dirty = false;
      if (!committed.width || !committed.height) return;
      const ctx = inkC.getContext('2d');
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, inkC.width, inkC.height);
      ctx.drawImage(committed, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const s of live.values()) drawStroke(ctx, s, W, H);
      if (mine) drawStroke(ctx, mine, W, H);
    }
    api.onCleanup(() => cancelAnimationFrame(raf));

    // ----- canvas data -----
    const sortStrokes = () => strokes.sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
    async function loadCanvas() {
      const all = await api.items.list('stroke');
      if (destroyed) return;
      strokes = [];
      committedSids.clear();
      for (const it of all) {
        const s = parseStroke(it);
        if (s && s.cid === cid) { strokes.push(s); committedSids.add(s.sid); }
      }
      sortStrokes();
      live.clear();
      renderCommitted();
      maybeArchive();
    }
    function addCommitted(s) {
      if (strokes.some((x) => x.id === s.id)) return;
      committedSids.add(s.sid);
      live.delete(s.sid);
      if (s.ts >= lastTs) {
        strokes.push(s);
        drawStroke(committed.getContext('2d'), s, W, H);
        lastTs = s.ts;
        hint.hidden = true;
        syncTools();
        invalidate();
      } else {
        strokes.push(s);
        sortStrokes();
        renderCommitted();
      }
    }

    api.items.on('stroke', ({ item, deleted }) => {
      if (deleted) {
        const n = strokes.length;
        strokes = strokes.filter((s) => s.id !== item.id);
        if (strokes.length !== n) renderCommitted();
        return;
      }
      if (item.deleted) return;
      const s = parseStroke(item);
      if (!s || s.cid !== cid) return;
      if (mine && mine.sid === s.sid) return;
      addCommitted(s);
    });

    async function initCanvasId() {
      if (photoF) return;
      let c = await api.fields.get('draw.canvas');
      if (typeof c !== 'string' || !ID.test(c)) {
        c = `c-${newId()}`;
        await api.fields.set('draw.canvas', c);
      }
      cid = c;
    }
    if (!photoF) {
      api.fields.on('draw.canvas', ({ v: val }) => {
        if (typeof val !== 'string' || !ID.test(val) || val === cid) return;
        cid = val;
        mine = null;
        loadCanvas();
      });
    }

    // ----- photo background -----
    async function loadPhoto() {
      if (!photoF) return;
      const url = await api.files.url(photoF);
      if (!url) {
        hint.firstChild.textContent = 'The photo is still arriving.';
        return;
      }
      const img = new Image();
      img.src = url;
      try { await img.decode(); } catch { return; }
      if (destroyed) return;
      bgImg = img;
      stage.classList.add('has-photo');
      hint.firstChild.textContent = 'Draw on this photo.';
      renderBg();
    }
    if (photoF) api.files.on(({ f }) => { if (f === photoF && !bgImg) loadPhoto(); });

    // ----- my drawing -----
    let sendTimer = 0, lastCursor = 0, pointerId = null;
    const pos = (e) => {
      const r = inkC.getBoundingClientRect();
      return [clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height)];
    };
    function flush() {
      if (!mine) return;
      if (mine.sent < mine.pts.length) {
        const batch = mine.pts.slice(mine.sent);
        const i = mine.sent;
        mine.sent = mine.pts.length;
        api.live.send('draw', { cid, sid: mine.sid, i, pts: flat(batch.map(([x, y]) => [r4(x), r4(y)])), color: mine.color, pen: mine.pen, w: mine.w, mode: mine.mode });
      }
    }
    inkC.addEventListener('pointerdown', (e) => {
      if (pointerId !== null || mode !== 'draw' || !cid) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      pointerId = e.pointerId;
      try { inkC.setPointerCapture(e.pointerId); } catch {}
      mine = { sid: newId(), pts: [pos(e)], color: THEME[pen], pen, w: WIDTHS[wIdx], mode: erasing ? 'erase' : 'draw', sent: 0 };
      hint.hidden = true;
      flush();
      sendTimer = every(flush, SEND_MS);
      invalidate();
    });
    inkC.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId || !mine) return;
      e.preventDefault();
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of (evs.length ? evs : [e])) {
        const p = pos(ev);
        const q = mine.pts[mine.pts.length - 1];
        if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) > 0.0008) mine.pts.push(p);
      }
      if (mine.pts.length > 8000) mine.pts.length = 8000;
      const now = performance.now();
      if (now - lastCursor > CURSOR_MS) {
        lastCursor = now;
        const p = mine.pts[mine.pts.length - 1];
        api.live.send('cursor', { cid, x: r4(p[0]), y: r4(p[1]) });
      }
      invalidate();
    });
    const finish = (e) => {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      stop(sendTimer);
      if (!mine) return;
      flush();
      const s = mine;
      const pts = simplify(s.pts);
      const body = { cid, sid: s.sid, pts: flat(pts), color: s.color, pen: s.pen, w: s.w, mode: s.mode };
      mine = null;
      committedSids.add(s.sid);
      api.items.put('stroke', body, { notice: null }).then((item) => {
        if (destroyed) return;
        const st = parseStroke(item);
        if (st && st.cid === cid) addCommitted(st);
      }).catch((err) => { console.warn('stroke not saved', err); toast('That line could not be saved', { error: true }); invalidate(); });
    };
    inkC.addEventListener('pointerup', finish);
    inkC.addEventListener('pointercancel', finish);
    inkC.addEventListener('lostpointercapture', finish);
    inkC.addEventListener('contextmenu', (e) => e.preventDefault());

    // ----- partner live strokes + cursor -----
    let partnerActiveAt = 0, ringTimer = 0;
    function showRing(x, y) {
      if (!(Number.isFinite(x) && Number.isFinite(y))) return;
      ring.style.transform = `translate(${clamp01(x) * W}px, ${clamp01(y) * H}px) translate(-50%, -50%)`;
      ring.classList.add('on');
      partnerActiveAt = Date.now();
      activity.lastChild.textContent = `${partnerName()} is drawing`;
      activity.classList.add('on');
      clearTimeout(ringTimer);
      ringTimer = setTimeout(() => { ring.classList.remove('on'); activity.classList.remove('on'); }, 1500);
    }
    api.onCleanup(() => clearTimeout(ringTimer));
    api.live.on('draw', ({ data, person }) => {
      if (person === me || mode !== 'draw' || !data || typeof data.sid !== 'string' || !ID.test(data.sid)) return;
      if (committedSids.has(data.sid) || !validStyle(data)) return;
      sawLive();
      if (data.cid !== undefined && data.cid !== cid) return; // partner is on another canvas (e.g. a photo)
      const i = Number.isInteger(data.i) && data.i >= 0 && data.i < LIVE_MAX_PTS ? data.i : null;
      const pts = validPts(data.pts, 400);
      if (i === null || !pts) return;
      let s = live.get(data.sid);
      if (!s) {
        if (live.size > 8) return;
        s = { chunks: [], pts: [], color: data.color, pen: data.pen, w: data.w, mode: data.mode, at: 0 };
        live.set(data.sid, s);
      }
      if (s.pts.length + pts.length > LIVE_MAX_PTS) return;
      s.chunks.push([i, pts]);
      if (s.chunks.length > 1 && s.chunks[s.chunks.length - 2][0] > i) s.chunks.sort((a, b) => a[0] - b[0]);
      s.pts = s.chunks.flatMap((c) => c[1]);
      s.at = Date.now();
      hint.hidden = true;
      const last = pts[pts.length - 1];
      showRing(last[0], last[1]);
      invalidate();
    });
    api.live.on('cursor', ({ data, person }) => {
      if (person === me || !data) return;
      sawLive();
      if (mode !== 'draw' || (data.cid !== undefined && data.cid !== cid)) return;
      if (typeof data.x === 'number' && typeof data.y === 'number') showRing(data.x, data.y);
    });
    // Drop live strokes whose durable item never came (partner closed the app mid-line).
    every(() => {
      const t = Date.now();
      let changed = false;
      for (const [sid, s] of live) if (t - s.at > 10000) { live.delete(sid); changed = true; }
      if (changed) invalidate();
    }, 2000);

    // ----- actions -----
    async function undo() {
      const mineStrokes = strokes.filter((s) => s.person === me);
      const last = mineStrokes.sort((a, b) => a.ts - b.ts)[mineStrokes.length - 1];
      if (!last) return;
      haptic();
      undoBtn.disabled = true;
      try { await api.items.remove(last.id); } catch (e) { toast('Could not undo', { error: true }); syncTools(); }
    }
    async function newCanvas() {
      if (!strokes.length) { toast('This canvas is already empty'); return; }
      const ok = await confirm('Start a new canvas?', `This clears the canvas for you and ${partnerName()}. Save it to the gallery first if you want to keep it.`, 'New canvas');
      if (!ok || destroyed) return;
      const c = `c-${newId()}`;
      cid = c;
      mine = null;
      strokes = [];
      committedSids.clear();
      live.clear();
      renderCommitted();
      hint.hidden = false;
      await api.fields.set('draw.canvas', c);
    }
    async function renderBlob(list) {
      const c = document.createElement('canvas');
      c.width = EXPORT_W; c.height = EXPORT_H;
      const ctx = c.getContext('2d');
      ctx.fillStyle = THEME.paper;
      ctx.fillRect(0, 0, EXPORT_W, EXPORT_H);
      if (bgImg) drawCover(ctx, bgImg, EXPORT_W, EXPORT_H);
      const ink = document.createElement('canvas');
      ink.width = EXPORT_W; ink.height = EXPORT_H;
      const ictx = ink.getContext('2d');
      for (const s of list) drawStroke(ictx, s, EXPORT_W, EXPORT_H);
      ctx.drawImage(ink, 0, 0);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
      if (!blob) throw new Error('encode');
      return blob;
    }
    const span = (list) => ({ from: list[0].ts, to: list[list.length - 1].ts });
    async function save() {
      if (!strokes.length) { toast('Draw something first'); return; }
      saveBtn.disabled = true;
      try {
        const sp = span(strokes);
        // Saving the same lines twice would put the same drawing in the gallery twice.
        if ((await api.items.list('drawing')).some((d) => d.body?.cid === cid && d.body?.to === sp.to && d.body?.from === sp.from)) { toast('Already saved in Photos'); return; }
        const blob = await renderBlob(strokes);
        const f = await api.files.put(blob, { kind: 'drawing' });
        await api.items.put('drawing', { f, w: EXPORT_W, h: EXPORT_H, cid, ...span(strokes) }, { notice: 'saved your drawing to the gallery', url: 'photos' });
        haptic();
        toast('Saved to the gallery');
      } catch (e) {
        console.warn('save failed', e);
        toast('Could not save the drawing', { error: true });
      } finally { saveBtn.disabled = false; }
    }
    // A canvas keeps going for 24 hours from its first line. After that it is saved to the gallery
    // with its date and time, and a fresh canvas starts. Whichever phone opens Draw first does it.
    const ARCHIVE_MS = 24 * 3600_000;
    let archiving = false;
    async function maybeArchive() {
      if (photoF || archiving || mine || !strokes.length) return;
      const first = strokes[0].ts, newest = strokes[strokes.length - 1].ts;
      // Old enough, and nobody has drawn in the last 10 minutes (also covers a phone with a wrong clock).
      if (Date.now() - first < ARCHIVE_MS || Date.now() - newest < 600_000) return;
      archiving = true;
      try {
        const old = cid, list = strokes.slice();
        // Both phones derive the same next canvas and the same gallery id, so archiving twice converges.
        const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(old)));
        const next = `c-${[...h.slice(0, 12)].map((x) => x.toString(16).padStart(2, '0')).join('')}`;
        if (destroyed || mine || cid !== old) return;
        // Switch first, so anything drawn from now on lands on the fresh canvas.
        cid = next; strokes = []; committedSids.clear(); live.clear();
        renderCommitted(); hint.hidden = false; syncTools();
        await api.fields.set('draw.canvas', next);
        const arcId = `arc-${old}`.slice(0, 60);
        const sp = span(list);
        if (!(await api.items.list('drawing')).some((d) => d.id === arcId || (d.body?.cid === old && (d.body?.auto || (d.body?.to === sp.to && d.body?.from === sp.from))))) {
          const blob = await renderBlob(list);
          const f = await api.files.put(blob, { kind: 'drawing' });
          await api.items.put('drawing', { f, w: EXPORT_W, h: EXPORT_H, cid: old, auto: true, ...span(list) }, { id: arcId, notice: null });
        }
        if (!destroyed) toast('Yesterday\'s canvas is saved in Photos');
      } catch (e) { console.warn('archive', e); } finally { archiving = false; }
    }

    // A phone left open on Draw past the 24 hours archives too, and so does one coming back to the foreground.
    every(() => { if (!document.hidden) maybeArchive(); }, 60_000);
    const onShow = () => { if (document.visibilityState === 'visible') maybeArchive(); };
    document.addEventListener('visibilitychange', onShow);
    api.onCleanup(() => document.removeEventListener('visibilitychange', onShow));
    // Keyboard: Cmd/Ctrl+Z undoes my last line.
    const onKey = (e) => {
      if (mode !== 'draw' || !(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return;
      if (e.target.closest?.('input, textarea, [contenteditable]') || document.querySelector('.sheet')) return;
      e.preventDefault(); undo();
    };
    document.addEventListener('keydown', onKey);
    api.onCleanup(() => document.removeEventListener('keydown', onKey));

    // ----- touch mode -----
    const sendTouch = (on) => api.live.send('touch', { on });
    function beginHold() {
      holding = true;
      haptic();
      if (partnerHere()) ensureStream(); // warm the mic only when a hold together is possible
      sendTouch(true);
      touchTimer = every(() => sendTouch(true), TOUCH_SEND_MS);
      renderTouch();
    }
    function holdStart(e) {
      if (holding) return;
      e.preventDefault();
      touchPointer = e.pointerId;
      try { touchPad.setPointerCapture(e.pointerId); } catch {}
      beginHold();
    }
    function releaseTouch() {
      if (!holding) return;
      holding = false;
      touchPointer = null;
      stop(touchTimer);
      sendTouch(false);
      renderTouch();
      dropStream(); // the mic goes off the moment the hold ends
    }
    touchPad.addEventListener('pointerdown', holdStart);
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) touchPad.addEventListener(ev, (e) => { if (e.pointerId === touchPointer) releaseTouch(); });
    touchPad.addEventListener('contextmenu', (e) => e.preventDefault());
    touchPad.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !holding && !e.repeat) { e.preventDefault(); beginHold(); } });
    touchPad.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') releaseTouch(); });
    touchPad.addEventListener('blur', () => { if (touchPointer === null) releaseTouch(); });
    const onVis = () => { if (document.visibilityState === 'hidden') { releaseTouch(); dropStream(); player?.pause(); } };
    document.addEventListener('visibilitychange', onVis);
    api.onCleanup(() => document.removeEventListener('visibilitychange', onVis));

    api.live.on('touch', ({ data, person }) => {
      if (person === me || !data || typeof data.on !== 'boolean') return;
      if (data.on) sawLive();
      partnerHoldAt = data.on ? Date.now() : 0;
      if (partnerHolding !== data.on) { partnerHolding = data.on; renderTouch(); }
    });
    let wasHere = partnerHere();
    every(() => {
      if (partnerHolding && Date.now() - partnerHoldAt > TOUCH_STALE_MS) { partnerHolding = false; renderTouch(); }
      const here = partnerHere();
      if (here !== wasHere) { wasHere = here; renderPresence(); }
    }, 300);

    function renderTouch() {
      const online = partnerHere();
      const them = partnerHolding && online;
      const both = holding && them;
      myRing.classList.toggle('on', holding);
      theirRing.classList.toggle('on', them);
      touchPad.classList.toggle('both', both);
      touchPad.classList.toggle('held', holding);
      touchView.classList.toggle('both', both);
      const n = partnerName();
      touchAction.hidden = online;
      if (!online) {
        touchTitle.textContent = `${n} isn't in the app right now`;
        touchSub.textContent = holding ? `${n} will see it on opening Halfway.` : `Touch works when you and ${n} are both here.`;
      } else if (both) {
        touchTitle.textContent = 'You\'re both here';
        touchSub.textContent = `Your thumb and ${n}'s, on the same spot.`;
      } else if (holding) {
        touchTitle.textContent = `Waiting for ${n}`;
        touchSub.textContent = `${n} can see your ring. Keep holding.`;
      } else if (them) {
        touchTitle.textContent = `${n} is holding on`;
        touchSub.textContent = 'Put your thumb on the circle.';
      } else {
        touchTitle.textContent = 'Hold your thumb on the circle';
        touchSub.textContent = `When ${n} does the same, it glows.`;
      }
      if (both && !wasBoth) { haptic(); startBoth(); }
      if (!both && wasBoth) endBoth();
      wasBoth = both;
    }

    // The hero behind Touch: the newest shared photo, warm-graded under a scrim, with a slow glow.
    let heroF = null;
    async function paintHero() {
      const p = (await api.items.list('photo')).filter((x) => typeof x.body?.f === 'string' && x.body.f.length <= 40).sort((a, b) => b.ts - a.ts)[0];
      if (destroyed || !p || p.body.f === heroF) return;
      const url = await api.files.url(p.body.f);
      if (!url || destroyed) return;
      heroF = p.body.f;
      heroImg.onload = () => { heroImg.hidden = false; hero.classList.add('has-photo'); };
      heroImg.src = url;
    }
    api.items.on('photo', () => { if (mode === 'touch') paintHero(); });

    // ----- holding together: it grows, hearts rise from a fixed pool, the clock counts up, voices are recorded -----
    const fmtSec = (t) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
    const fmtHold = (ms) => fmtSec(Math.floor(ms / 1000));
    let bothStart = 0, growRaf = 0, nextFx = 0, lastMark = 0, lastSec = -1, lastHeat = -1;
    const SHAPES = ['heart', 'spark', 'heart', 'dot'];
    const FX_MAX = 28;
    const pool = [];        // reused particle nodes; never more than FX_MAX in the DOM
    function grabFx() {
      let p = pool.find((x) => !x._busy);
      if (!p && pool.length < FX_MAX) { p = document.createElement('span'); pool.push(p); touchFx.appendChild(p); }
      return p || null;
    }
    function puff(t) {
      const p = grabFx();
      if (!p) return;
      p._busy = true;
      p.className = `fx fx-${SHAPES[Math.floor(Math.random() * SHAPES.length)]}`;
      const r = touchPad.getBoundingClientRect(), v = touchView.getBoundingClientRect();
      const a = Math.random() * Math.PI * 2, rad = r.width * (0.3 + Math.random() * 0.25);
      p.style.left = `${r.left - v.left + r.width / 2 + Math.cos(a) * rad}px`;
      p.style.top = `${r.top - v.top + r.height / 2 + Math.sin(a) * rad}px`;
      const s = 0.6 + Math.random() * 0.8 + Math.min(1, t / 60), dx = (Math.random() - 0.5) * 120;
      const anim = p.animate([
        { opacity: 0, transform: `translate(0, 0) scale(${s * 0.3}) rotate(0deg)` },
        { opacity: 1, offset: 0.15 },
        { opacity: 0, transform: `translate(${dx}px, -180px) scale(${s}) rotate(40deg)` },
      ], { duration: 1800 + Math.random() * 1600, easing: 'cubic-bezier(.25,.8,.25,1)', fill: 'forwards' });
      anim.onfinish = anim.oncancel = () => { p._busy = false; };
    }
    function growLoop() {
      const ms = Date.now() - bothStart, t = ms / 1000;
      touchPad.style.setProperty('--grow', String(1 + Math.min(0.2, t / 50)));
      const sec = Math.floor(t);
      if (sec !== lastSec) {
        lastSec = sec;
        countUp(touchClock, sec, { ms: 320, format: fmtSec });
        const heat = Math.round(Math.min(1, t / 40) * 10) / 10; // the bloom changes in steps, not every frame
        if (heat !== lastHeat) { lastHeat = heat; touchView.style.setProperty('--heat', String(heat)); }
      }
      const now = performance.now();
      if (now > nextFx) { puff(t); nextFx = now + Math.max(90, 520 - t * 18); }
      if (Math.floor(t / 10) > lastMark) { lastMark = Math.floor(t / 10); haptic(); }
      growRaf = requestAnimationFrame(growLoop);
    }
    function startBoth() {
      bothStart = Date.now(); lastMark = 0; nextFx = 0; lastSec = -1; lastHeat = -1;
      touchClock.dataset.n = '0'; touchClock.textContent = '0:00';
      touchClock.classList.add('on');
      cancelAnimationFrame(growRaf); growRaf = requestAnimationFrame(growLoop);
      if (stream) startRec(); else ensureStream();
    }
    let clockOff = 0;
    async function endBoth() {
      cancelAnimationFrame(growRaf);
      const ms = bothStart ? Date.now() - bothStart : 0;
      bothStart = 0;
      touchPad.style.setProperty('--grow', '1');
      touchView.style.setProperty('--heat', '0');
      clearTimeout(clockOff);
      clockOff = setTimeout(() => { if (!bothStart) touchClock.classList.remove('on'); }, 2500);
      stopRec();
      if (ms < 2000) return;
      const prev = await bestHold();
      try { await api.items.put('hold', { ms: Math.min(ms, 6 * 3600_000) }, { notice: null }); } catch {}
      if (ms > (prev?.ms || 0)) toast(`Longest hold yet: ${fmtHold(ms)}`);
      paintBest();
    }
    api.onCleanup(() => clearTimeout(clockOff));
    async function bestHold() {
      const list = (await api.items.list('hold')).filter((h) => Number.isFinite(h.body?.ms) && h.body.ms > 0 && h.body.ms < 6 * 3600_000);
      return list.reduce((b, h) => (!b || h.body.ms > b.ms ? { ms: h.body.ms, ts: h.ts } : b), null);
    }
    async function paintBest() {
      const b = await bestHold();
      if (destroyed) return;
      touchBest.textContent = b ? `Longest together: ${fmtHold(b.ms)} · ${new Date(b.ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'The longer you both hold, the bigger it grows.';
    }
    api.items.on('hold', () => paintBest());

    // Voice: while both thumbs are down, each phone records its side and sends it when you let go.
    let stream = null, rec = null, chunks = [], recAt = 0, recCap = 0;
    function paintMic() {
      // Expanding button: with a Listen card beside it the toggle folds down to its icon.
      micBtn.replaceChildren(icon('mic', 'sm'), el('span.touch-mic-l', { text: micOn ? 'Voices on while holding' : 'Voices off' }));
      micBtn.classList.toggle('on', micOn);
      micBtn.setAttribute('aria-pressed', String(micOn));
      micBtn.setAttribute('aria-label', micOn ? 'Voices on while holding' : 'Voices off');
    }
    let asking = false;
    async function ensureStream() {
      if (!micOn || stream || asking || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
      asking = true;
      try {
        const got = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        // The permission prompt can outlast the hold, the tab or the setting: never keep a mic nobody asked for.
        if (destroyed || !micOn || !holding || mode !== 'touch' || stream) { for (const tr of got.getTracks()) tr.stop(); return; }
        stream = got;
        if (bothStart && !rec) startRec();
      }
      catch { micOn = false; paintMic(); toast('Microphone is off for Halfway. Turn it on in Settings to send voices.'); }
      finally { asking = false; }
    }
    function dropStream() { if (rec) stopRec(); if (stream) { for (const tr of stream.getTracks()) tr.stop(); stream = null; } }
    const pickMime = () => { for (const m of ['audio/mp4', 'audio/webm;codecs=opus']) if (MediaRecorder.isTypeSupported?.(m)) return m; return ''; };
    function startRec() {
      if (!micOn || !stream || rec) return;
      const mime = pickMime();
      try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 64000 } : undefined); } catch { rec = null; return; }
      chunks = []; recAt = Date.now();
      const parts = chunks;
      rec.ondataavailable = (e) => { if (e.data && e.data.size) parts.push(e.data); };
      const r = rec, at = recAt;
      rec.onstop = () => sendVoice(r, parts.slice(), (Date.now() - at) / 1000);
      rec.start(1000);
      touchView.classList.add('recording');
      recCap = setTimeout(() => stopRec(), 180_000);
    }
    function stopRec() {
      clearTimeout(recCap);
      touchView.classList.remove('recording');
      if (rec && rec.state !== 'inactive') { try { rec.stop(); } catch {} }
      rec = null;
    }
    async function sendVoice(r, parts, dur) {
      if (dur < 1.5 || !parts.length) return;
      const blob = new Blob(parts, { type: (r.mimeType || 'audio/mp4').split(';')[0] });
      if (blob.size > 8_000_000) return;
      try {
        const f = await api.files.put(blob, { kind: 'voice' });
        await api.items.put('voice', { f, dur: Math.round(dur * 10) / 10, mime: blob.type.slice(0, 60), hold: true }, { notice: `held your thumb and left you a ${Math.round(dur)} s voice note`, url: 'draw/touch' });
        if (!destroyed) toast('Your voice is on its way');
      } catch (e) { console.warn('voice', e); }
    }
    // Listen: the newest voice from them. It plays only when tapped (play, pause, then Play again).
    const heardKey = 'hw.heard';
    const heard = () => { try { return new Set(JSON.parse(localStorage.getItem(heardKey) || '[]')); } catch { return new Set(); } };
    let player = null, playingId = null;
    async function paintListen() {
      const v = (await api.items.list('voice')).filter((x) => x.person !== me && x.body?.hold && typeof x.body.f === 'string').sort((a, b) => b.ts - a.ts)[0];
      if (destroyed) return;
      if (!v) { listen.hidden = true; micBtn.classList.remove('folded'); return; }
      micBtn.classList.add('folded');
      const fresh = !heard().has(v.id);
      const playing = playingId === v.id && player && !player.paused;
      const midway = !playing && playingId === v.id && player && player.currentTime > 0 && !player.ended;
      const label = playing ? 'Pause' : midway ? 'Resume' : fresh ? 'Listen' : 'Play again';
      listen.hidden = false;
      const btn = el('button.btn.primary.sm.touch-play', { 'aria-label': label, onclick: async () => {
        if (playingId === v.id && player && !player.paused) { player.pause(); return; }
        if (playingId === v.id && player && player.currentTime > 0 && !player.ended) { player.play().catch(() => {}); return; }
        const url = await api.files.url(v.body.f);
        if (!url) { toast('Still arriving. Try again in a moment.'); return; }
        if (destroyed) return;
        player?.pause();
        const a = new Audio(url);
        player = a; playingId = v.id;
        const repaint = () => { if (player === a) paintListen(); };
        a.onplay = a.onpause = a.onended = repaint;
        a.play().catch(() => { toast('Could not play it', { error: true }); repaint(); });
        const h = heard(); h.add(v.id); try { localStorage.setItem(heardKey, JSON.stringify([...h].slice(-100))); } catch {}
      } }, el('span.touch-play-ic', {}, icon(playing ? 'pause' : 'play', 'sm')), el('span', { text: label }));
      listen.replaceChildren(
        el('div', {}, el('div.touch-listen-t', { text: fresh ? `${partnerName()} left you a voice` : `${partnerName()}'s last voice` }),
          el('div.meta', { text: `${Math.round(v.body.dur || 0)} s · ${new Date(v.ts).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` })),
        btn);
      listen.classList.toggle('fresh', fresh);
      listen.classList.toggle('playing', !!playing);
    }
    api.items.on('voice', () => paintListen());
    api.onCleanup(() => { if (player) { player.onplay = player.onpause = player.onended = null; player.pause(); } dropStream(); cancelAnimationFrame(growRaf); for (const p of pool) p.getAnimations?.().forEach((a) => a.cancel()); });
    paintMic(); paintBest(); paintListen();

    // ----- boot -----
    syncTools();
    setMode(sub === 'touch' ? 'touch' : 'draw');
    await initCanvasId();
    if (destroyed) return {};
    await loadCanvas();
    loadPhoto();
    layout();

    return {
      unmount() {
        destroyed = true;
        if (holding) sendTouch(false);
        holding = false;
        for (const t of timers) clearInterval(t);
        timers.clear();
        cancelAnimationFrame(raf);
      },
    };
  },
};
