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
  const t = el(`div.toast${error ? '.err' : ''}`, { role: 'status' }, el('span', { text }));
  if (action) t.appendChild(el('button.btn.ghost', { onclick: () => { t.remove(); onAction?.(); } }, action));
  document.body.appendChild(t);
  toastTimer = setTimeout(() => t.remove(), ms);
  return t;
}

/** Undo pattern: shows a 5 s toast; commit() runs only if not undone. */
export function withUndo(text, commit, revert) {
  let undone = false;
  toast(text, { action: 'Undo', ms: 5000, onAction: () => { undone = true; revert?.(); } });
  setTimeout(() => { if (!undone) commit(); }, 5000);
}

/** Bottom sheet. Returns { root, close }. content is a Node or (close) => Node. */
export function sheet(title, content, { onClose } = {}) {
  document.querySelector('.toast')?.remove();
  const scrim = el('div.scrim');
  const box = el('div.sheet', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div.grab'));
  if (title) box.appendChild(el('h2.sheet-title', { text: title }));
  const close = () => { scrim.remove(); box.remove(); onClose?.(); };
  scrim.addEventListener('click', close);
  box.appendChild(typeof content === 'function' ? content(close) : content);
  document.body.append(scrim, box);
  return { root: box, close };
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
