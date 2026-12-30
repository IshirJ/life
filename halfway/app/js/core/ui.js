// DOM helpers. Rule for every module: build elements with el(); put user/partner text in with
// textContent only (el() does this for strings). Never use innerHTML or setAttribute('style').
import { icon } from './icons.js';
export { icon };

/** el('div.card.raised', {onclick, attrs...}, child | 'text' | [children]) */
export function el(spec, props = {}, ...children) {
  // el('div', child, ...) also works: a Node, string, number or array in the props slot is a child.
  if (props == null || props instanceof Node || Array.isArray(props) || typeof props !== 'object') { if (props != null) children.unshift(props); props = {}; }
  const [tag, ...classes] = spec.split('.');
  const node = document.createElement(tag || 'div');
  if (classes.length) node.className = classes.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (k === 'class') node.className += ` ${v}`;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k === 'dataset') Object.assign(node.dataset, v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : String(v));
  }
  append(node, children);
  return node;
}
function append(node, kids) {
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    node.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}
export const clear = (node) => { while (node.firstChild) node.removeChild(node.firstChild); return node; };

let toastTimer = null;
/** Toast with optional action, e.g. toast('Sent', {action: 'Undo', onAction}) */
export function toast(text, { action, onAction, error = false, ms = 3500 } = {}) {
  document.querySelector('.toast')?.remove();
  clearTimeout(toastTimer);
  const t = el(`div.toast${error ? '.err' : ''}${overlayOpen() ? '.top' : ''}`, { role: error ? 'alert' : 'status' }, el('span', { text }));
  t.addEventListener('click', (e) => { if (!e.target.closest('button')) t.remove(); });
  if (action) t.appendChild(el('button.btn.ghost', { onclick: () => { t.remove(); onAction?.(); } }, action));
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), ms);
  return t;
}

/** A full-screen viewer is up (photo viewer, an open letter): toasts go to the top so they never cover
 *  its caption, reactions or reply bar. Features can opt in with body.has-overlay. */
export function overlayOpen() {
  const b = document.body, h = document.documentElement;
  return b.classList.contains('has-overlay') || b.classList.contains('pv-open') || h.classList.contains('lt-open') || !!document.querySelector('.pv, .lt-view');
}

/** Undo pattern: shows a 5 s toast; commit() runs only if not undone. */
export function withUndo(text, commit, revert) {
  let undone = false;
  toast(text, { action: 'Undo', ms: 5000, onAction: () => { undone = true; revert?.(); } });
  setTimeout(() => { if (!undone) commit(); }, 5000);
}

/** Bottom sheet (floating glass). Returns { root, close }. content is a Node or (close) => Node.
 *  Closes on scrim tap, Escape, or a downward drag from its top; slides out instead of vanishing.
 *  While closing it is renamed .sheet-gone (inert, aria-hidden) so it never counts as an open sheet.
 *  Only one sheet is ever on screen (glass never sits on glass):
 *  - a sheet still sliding out is removed at once when a new one opens;
 *  - a sheet opened while another is open replaces it on screen. By default (nested) the parent is tucked
 *    away (.under: hidden, inert) and comes back when the child closes; { replace: true } closes the parent
 *    for good instead. Opening a sheet with the same title as the open one always replaces it. */
const live = []; // open sheets, oldest first: { box, scrim, close, kill }
export function sheet(title, content, { onClose, replace = false } = {}) {
  document.querySelector('.toast')?.remove();
  for (const n of document.querySelectorAll('.sheet-gone')) n.remove();
  for (const n of document.querySelectorAll('.scrim.leaving')) n.remove();
  const label = title || 'Sheet';
  let parent = live[live.length - 1] || null;
  if (parent && (replace || parent.box.getAttribute('aria-label') === label)) {
    // Replace: the old sheet goes away now (no slide), so the two never show together.
    for (const e of [...live]) if (replace || e === parent) e.kill();
    parent = live[live.length - 1] || null;
  }
  const back = document.activeElement;
  const scrim = el('div.scrim');
  const box = el('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': label }, el('div.grab', { 'aria-hidden': 'true' }));
  if (title) box.appendChild(el('h2.sheet-title', { text: title }));
  let closed = false;
  const entry = { box, scrim };
  const unlist = () => { const i = live.indexOf(entry); if (i >= 0) live.splice(i, 1); };
  const tuck = (p) => {
    // The parent steps back: hidden and inert, its scrim handed over to this sheet (no double dimming).
    p.box.classList.add('under'); p.box.inert = true; p.box.setAttribute('aria-hidden', 'true');
    p.scrim.classList.add('under');
    scrim.classList.add('instant');
  };
  const untuck = (p) => {
    if (!p || p.closed || !p.box.isConnected) return;
    p.box.classList.remove('under'); p.box.inert = false; p.box.removeAttribute('aria-hidden');
    p.scrim.classList.remove('under');
    if (!reducedMotion()) { p.box.classList.add('back-in'); setTimeout(() => p.box.classList.remove('back-in'), 400); }
  };
  const finish = () => {
    if (closed) return false;
    closed = true; entry.closed = true;
    unlist();
    document.removeEventListener('keydown', onKey, true);
    return true;
  };
  const close = () => {
    if (!finish()) return;
    box.classList.replace('sheet', 'sheet-gone');
    box.classList.remove('under');
    box.inert = true; box.setAttribute('aria-hidden', 'true');
    scrim.classList.add('leaving');
    const t = box.style.transform; if (t) box.style.setProperty('--drag', t.replace(/[^0-9.-]/g, '') + 'px');
    box.style.transform = '';
    box.classList.remove('dragging');
    const gone = () => { scrim.remove(); box.remove(); };
    if (reducedMotion()) gone(); else setTimeout(gone, 230);
    // The tucked-away parent comes back (unless it was closed in the same tap, e.g. "done, back to the page").
    if (parent) { const p = parent; setTimeout(() => untuck(p), 0); }
    if (back && back.isConnected && typeof back.focus === 'function' && !document.querySelector('.sheet:not(.under)') && !parent) { try { back.focus({ preventScroll: true }); } catch {} }
    onClose?.();
  };
  /** Gone at once, no slide (it is being replaced). onClose still runs so promises (confirm) settle. */
  const kill = () => {
    if (!finish()) return;
    scrim.remove(); box.remove();
    onClose?.();
  };
  entry.close = close; entry.kill = kill;
  const onKey = (e) => { if (e.key === 'Escape' && entry === live[live.length - 1]) { e.stopPropagation(); close(); } };
  document.addEventListener('keydown', onKey, true);
  scrim.addEventListener('click', close);
  box.appendChild(typeof content === 'function' ? content(close) : content);
  dragToClose(box, close);
  if (parent) tuck(parent);
  live.push(entry);
  document.body.append(scrim, box);
  syncKeyboard();
  return { root: box, close };
}
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Pull a sheet down from its top (grab bar or title, or anywhere while it is scrolled to the top) to close it. */
function dragToClose(box, close) {
  let y0 = 0, t0 = 0, dy = 0, on = false, moved = false;
  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || e.target.closest('input, textarea, select, canvas, [contenteditable], .no-swipe')) return;
    const fromTop = e.clientY - box.getBoundingClientRect().top < 64;
    if (!fromTop && box.scrollTop > 0) return;
    on = true; moved = false; y0 = e.clientY; t0 = performance.now(); dy = 0;
  }, { passive: true });
  box.addEventListener('pointermove', (e) => {
    if (!on) return;
    dy = e.clientY - y0;
    if (!moved && dy > 8 && box.scrollTop <= 0) { moved = true; box.classList.add('dragging'); }
    if (!moved) { if (dy < -8) on = false; return; }
    box.style.transform = `translateY(${Math.max(0, dy)}px)`;
  }, { passive: true });
  const end = () => {
    if (!on) return;
    on = false;
    if (!moved) return;
    const fast = dy > 48 && performance.now() - t0 < 260;
    if (dy > Math.min(140, box.offsetHeight * 0.3) || fast) close();
    else { box.classList.remove('dragging'); box.style.transition = 'transform 320ms cubic-bezier(.2,.9,.25,1.05)'; box.style.transform = ''; setTimeout(() => { box.style.transition = ''; }, 340); }
  };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  // A drag that began must not also tap the button under the finger.
  box.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}

/** iOS keyboard: lift sheets and toasts above it (--kb) and keep the focused field in view. */
function syncKeyboard() {
  const vv = window.visualViewport;
  if (!vv) return;
  const kb = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  const open = kb > 80 && !!document.querySelector('.sheet');
  document.documentElement.style.setProperty('--kb', open ? `${kb}px` : '0px');
  for (const s of document.querySelectorAll('.sheet')) s.classList.toggle('kb', open);
  const a = document.activeElement;
  if (open && a && a.closest?.('.sheet') && a.matches('input, textarea, select')) setTimeout(() => a.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
}
if (typeof window !== 'undefined' && window.visualViewport) {
  window.visualViewport.addEventListener('resize', syncKeyboard);
  window.visualViewport.addEventListener('scroll', syncKeyboard);
  document.addEventListener('focusin', (e) => { if (e.target.closest?.('.sheet')) setTimeout(syncKeyboard, 300); });
}

export function confirm(title, body, okText = 'OK', danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (!done) { done = true; resolve(v); } };
    sheet(title, (close) => el('div.stack',
      body ? el('p.muted', { text: body }) : null,
      el(`button.btn.block${danger ? '.danger' : '.primary'}`, { onclick: () => { finish(true); close(); } }, okText),
      el('button.btn.block.ghost', { onclick: () => { finish(false); close(); } }, 'Cancel')), { onClose: () => finish(false) });
  });
}

/** iOS 17.5+ haptic tick through a hidden switch (only fires inside a user tap). Silent elsewhere. */
let hapticEl = null;
export function haptic() {
  try {
    if (!hapticEl) {
      const label = el('label', { style: { position: 'fixed', opacity: '0', pointerEvents: 'none', left: '-100px' } });
      hapticEl = el('input', { type: 'checkbox', switch: true });
      label.appendChild(hapticEl);
      document.body.appendChild(label);
      hapticEl._label = label;
    }
    hapticEl._label.click();
  } catch { /* not supported */ }
}

export function relTime(ts) {
  const d = Date.now() - ts;
  if (d < 60_000) return 'just now';
  if (d < 3600_000) return `${Math.floor(d / 60_000)} min ago`;
  if (d < 86400_000) return `${Math.floor(d / 3600_000)} h ago`;
  const days = Math.floor(d / 86400_000);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}
export function fmtDate(ts, opts = { month: 'short', day: 'numeric' }) { return new Date(ts).toLocaleDateString(undefined, opts); }

/** Resize an image File/Blob to maxEdge px JPEG and strip metadata (canvas re-encode drops EXIF/GPS). */
export async function resizeImage(file, maxEdge = 2048, quality = 0.82) {
  const bmp = await createImageBitmap(file).catch(async () => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.src = url;
    await img.decode();
    URL.revokeObjectURL(url);
    return img;
  });
  const w0 = bmp.width, h0 = bmp.height;
  const s = Math.min(1, maxEdge / Math.max(w0, h0));
  const w = Math.round(w0 * s), h = Math.round(h0 * s);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', quality));
  return { blob, w, h };
}

/** An invite code broken into groups that wrap at the dashes, never mid-group. */
export function inviteCode(code) {
  return el('div.invite-code', { 'aria-label': code }, code.split('-').map((g, i, a) => el('span', { text: i < a.length - 1 ? `${g}-` : g })));
}
