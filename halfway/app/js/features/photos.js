// Photos tab: send still photos, shared gallery (grid + memory timeline), full-screen viewer with reactions.
import { ICONS } from '../core/icons.js';

ICONS.fwd = 'M9 5l7 7-7 7';
// a little line-drawn ceramic vase with a glaze band, for the empty album
ICONS.vase = 'M9.6 3.2h4.8|M10.2 3.2c0 1.7-.7 2.4-1.7 3.4C7.1 8 6.2 9.9 6.2 12.8c0 4.3 2.6 7.9 5.8 7.9s5.8-3.6 5.8-7.9c0-2.9-.9-4.8-2.3-6.2-1-1-1.7-1.7-1.7-3.4|M6.6 11.4c1.7.9 3.5 1.3 5.4 1.3s3.7-.4 5.4-1.3|M7.2 15.6c1.5.6 3.1.9 4.8.9s3.3-.3 4.8-.9|M10.4 20.2c1 .3 2.2.3 3.2 0';

const REACTIONS = [
  { r: 'love', label: 'love' },
  { r: 'laugh', label: 'laugh' },
  { r: 'wow', label: 'wow' },
  { r: 'miss', label: 'miss you' },
  { r: 'beautiful', label: 'beautiful' },
];
const R_LABEL = Object.fromEntries(REACTIONS.map((x) => [x.r, x.label]));
const MAX_CAPTION = 300;
const MAX_BATCH = 10;
const THUMB_W = 24;
const THUMB_MAX = 1500;

// ---------- validation (partner content is untrusted) ----------
const isId = (s) => typeof s === 'string' && s.length > 0 && s.length <= 40;
const isDim = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= 20000;
function clean(item) {
  if (!item || (item.type !== 'photo' && item.type !== 'drawing')) return null;
  const b = item.body;
  if (!b || typeof b !== 'object' || !isId(b.f) || !isDim(b.w) || !isDim(b.h)) return null;
  if (typeof item.ts !== 'number' || !Number.isFinite(item.ts) || !isId(item.id)) return null;
  const out = { id: item.id, type: item.type, ts: item.ts, person: item.person, f: b.f, w: b.w, h: b.h, caption: '', thumb: null };
  if (item.type === 'photo') {
    if (typeof b.caption === 'string' && b.caption.length <= MAX_CAPTION) out.caption = b.caption.trim();
    if (typeof b.thumb === 'string' && b.thumb.length <= 4000 && b.thumb.startsWith('data:image/jpeg;base64,')) out.thumb = b.thumb;
  } else {
    if (Number.isFinite(b.from) && Number.isFinite(b.to) && b.from <= b.to) { out.from = b.from; out.to = b.to; }
    if (typeof b.cid === 'string' && b.cid.length <= 80) out.cid = b.cid;
    out.auto = b.auto === true;
  }
  return out;
}
const stamp = (t) => new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const hm = (t) => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
/** "Our canvas · Sat 12 Dec, 9:40 PM to 11:02 PM" for drawings, with the time span of their lines. */
function drewWhen(it) {
  if (!it.from) return `drew this · ${stamp(it.ts)}`;
  const same = new Date(it.from).toDateString() === new Date(it.to).toDateString();
  return `${it.auto ? 'Our canvas' : 'drew this'} · ${stamp(it.from)}${it.to - it.from > 60000 ? ` to ${same ? hm(it.to) : stamp(it.to)}` : ''}`;
}
/** Drawings that are the same canvas over the same span of lines are one drawing (two phones archiving at
 *  once, or a manual save followed by the automatic one). Photos are never merged. */
const dupKey = (it) => (it.type === 'drawing' && it.cid ? (it.auto ? `a|${it.cid}` : it.from ? `s|${it.cid}|${it.from}|${it.to}` : null) : null);
function cleanReaction(item) {
  const b = item?.body;
  if (!b || !isId(b.target)) return null;
  if (b.r !== null && !(typeof b.r === 'string' && R_LABEL[b.r])) return null;
  return { target: b.target, r: b.r, ts: item.ts, person: item.person };
}

// ---------- image helpers ----------
async function makeThumb(blob, w, h) {
  const tw = THUMB_W;
  const th = Math.max(8, Math.min(48, Math.round((THUMB_W * h) / w)));
  const bmp = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  c.width = tw; c.height = th;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, tw, th);
  bmp.close?.();
  let q = 0.7, url = c.toDataURL('image/jpeg', q);
  while (url.length > THUMB_MAX && q > 0.2) { q -= 0.15; url = c.toDataURL('image/jpeg', q); }
  return url.length <= 4000 ? url : null;
}

const monthKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}`; };
const monthLabel = (ts) => new Date(ts).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
function countLabel(list) {
  const p = list.filter((x) => x.type === 'photo').length, d = list.length - p;
  const parts = [];
  if (p) parts.push(`${p} photo${p === 1 ? '' : 's'}`);
  if (d) parts.push(`${d} drawing${d === 1 ? '' : 's'}`);
  return parts.join(' · ');
}

export default {
  async mount(root, api) {
    const { el, clear, icon, toast, sheet, haptic, relTime, fmtDate, withUndo, resizeImage } = api.ui;
    const me = api.me.person;

    // Load module CSS before first paint so tiles never flash unstyled.
    const css = el('link', { rel: 'stylesheet', href: '/css/photos.css' });
    await new Promise((res) => { css.onload = res; css.onerror = res; root.appendChild(css); setTimeout(res, 1500); });

    // ---------- state ----------
    const items = new Map();     // id -> clean item
    const hidden = new Set();    // ids hidden while an undo is pending
    const reactions = new Map(); // target -> { A: {r, ts}, B: {r, ts} }
    const urls = new Map();      // f -> object URL (owned by core, never revoked here)
    const resolving = new Map(); // f -> Promise
    const arrivingF = new Set(); // files we asked for that have not fully arrived yet
    let view = 'grid';
    let viewer = null;
    let alive = true;

    const visible = () => [...items.values()].filter((x) => !hidden.has(x.id)).sort((a, b) => b.ts - a.ts);
    const whoName = (person) => (person === me ? 'You' : api.nameOf(person));

    function addReaction(rx) {
      if (!rx) return;
      const m = reactions.get(rx.target) || {};
      const cur = m[rx.person];
      if (!cur || rx.ts >= cur.ts) m[rx.person] = { r: rx.r, ts: rx.ts };
      reactions.set(rx.target, m);
    }

    // ---------- file urls ----------
    function resolve(f) {
      if (urls.has(f)) return Promise.resolve(urls.get(f));
      if (resolving.has(f)) return resolving.get(f);
      const p = api.files.url(f).then((u) => {
        resolving.delete(f);
        if (u && alive) { arrivingF.delete(f); urls.set(f, u); swapIn(f, u); }
        else if (!u && alive && !arrivingF.has(f)) {
          arrivingF.add(f);
          for (const t of root.querySelectorAll(`.ph-tile[data-f="${CSS.escape(f)}"]`)) if (!t.querySelector('.ph-arriving')) t.appendChild(el('span.ph-arriving', { text: 'Arriving' }));
        }
        return u;
      }).catch(() => { resolving.delete(f); return null; });
      resolving.set(f, p);
      return p;
    }
    function swapIn(f, u) {
      for (const t of root.querySelectorAll(`[data-f="${CSS.escape(f)}"]`)) setTileImage(t, u);
      if (viewer && viewer.item()?.f === f) viewer.refresh();
    }
    function setTileImage(tile, u, instant = false) {
      if (tile.dataset.ready === '1') return;
      tile.dataset.ready = '1';
      const img = el('img.ph-img', { alt: '', decoding: 'async', loading: 'lazy', draggable: false });
      if (instant) {
        // Already stored locally: no placeholder, no fade (avoids a flash on every re-render).
        img.classList.add('in');
        tile.querySelector('.ph-ph')?.remove();
        img.src = u;
        tile.insertBefore(img, tile.querySelector('.ph-mark'));
        return;
      }
      img.onload = () => { img.classList.add('in'); setTimeout(() => { tile.querySelector('.ph-ph')?.remove(); tile.querySelector('.ph-arriving')?.remove(); }, 260); };
      img.src = u;
      tile.insertBefore(img, tile.querySelector('.ph-mark'));
    }

    // Big albums: decrypting every photo up front is slow, so tiles fetch their image when they near the screen.
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); resolve(e.target.dataset.f); }
    }, { rootMargin: '600px 0px' }) : null;
    const lazy = (t, f) => { if (io) io.observe(t); else resolve(f); };

    // ---------- tiles ----------
    function tile(it, cls = '') {
      const mine = it.person === me;
      const t = el(`button.ph-tile${cls}`, {
        type: 'button',
        dataset: { f: it.f, id: it.id, key: it.id },
        'aria-label': `${it.type === 'drawing' ? 'Drawing' : 'Photo'} from ${whoName(it.person)}, ${fmtDate(it.ts)}`,
        onclick: () => openViewer(it.id),
      });
      const u = urls.get(it.f);
      if (!u) t.appendChild(it.thumb ? el('img.ph-ph', { src: it.thumb, alt: '', draggable: false }) : el('div.ph-ph.blank'));
      t.appendChild(el(`span.ph-mark.${it.type === 'drawing' && it.auto ? 'both' : mine ? 'me' : 'them'}`));
      if (it.type === 'drawing') t.appendChild(el('span.ph-kind', {}, icon('draw', 'sm')));
      if (u) setTileImage(t, u, true);
      else {
        if (arrivingF.has(it.f)) t.appendChild(el('span.ph-arriving', { text: 'Arriving' }));
        lazy(t, it.f);
      }
      return t;
    }

    // ---------- layout ----------
    const camInput = el('input', { type: 'file', accept: 'image/*', capture: 'environment', hidden: true, 'aria-hidden': 'true', tabindex: '-1' });
    const libInput = el('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, 'aria-hidden': 'true', tabindex: '-1' });
    const addMain = el('button.icon-btn.ph-add-main', { type: 'button', 'aria-label': 'Library', onclick: () => libInput.click() }, icon('plus'));
    const head = el('div.screen-head', {},
      el('h1.screen-title', { text: 'Photos' }),
      el('div.row.ph-add', {},
        el('button.icon-btn', { type: 'button', 'aria-label': 'Camera', onclick: () => camInput.click() }, icon('camera')),
        addMain));
    const segGrid = el('button', { type: 'button', role: 'tab', 'aria-label': 'Grid' }, 'Grid');
    const segTime = el('button', { type: 'button', role: 'tab', 'aria-label': 'Timeline' }, 'Timeline');
    segGrid.addEventListener('click', () => setView('grid'));
    segTime.addEventListener('click', () => setView('timeline'));
    const seg = el('div.seg.ph-seg', { role: 'tablist' }, segGrid, segTime);
    const bar = el('div.ph-bar', {}, seg);
    const body = el('div.ph-body');
    root.append(head, camInput, libInput, bar, body);

    camInput.addEventListener('change', () => { const fs = [...camInput.files]; camInput.value = ''; if (fs.length) compose(fs); });
    libInput.addEventListener('change', () => { const fs = [...libInput.files]; libInput.value = ''; if (fs.length) compose(fs); });

    function setView(v) { view = v; render(); }

    // A small, stable tilt per item so polaroids look hand-placed (and stay put across renders).
    function tilt(id, max = 1.6) {
      let h = 0;
      for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
      const mag = 0.7 + (Math.abs(h) % 7) / 6 * (max - 0.7);
      return (h & 1 ? -1 : 1) * Math.round(mag * 10) / 10;
    }
    const polAspect = (it) => Math.min(1.5, Math.max(0.8, it.w / it.h));

    function render() {
      segGrid.classList.toggle('on', view === 'grid');
      segTime.classList.toggle('on', view === 'timeline');
      segGrid.setAttribute('aria-selected', String(view === 'grid'));
      segTime.setAttribute('aria-selected', String(view === 'timeline'));
      const list = visible();
      bar.hidden = !list.length;
      addMain.classList.toggle('plain', !list.length);
      io?.disconnect(); // old tiles are about to go; the new ones observe themselves
      clear(body);
      if (!list.length) {
        body.appendChild(el('div.ph-empty', {}, icon('vase', 'ph-vase'),
          el('p', { text: `Photos you and ${api.partner.name || api.nameOf(api.partner.person)} send live here` }),
          el('button.btn.primary', { type: 'button', onclick: () => libInput.click() }, icon('plus', 'sm'), 'Choose photos')));
        return;
      }
      const months = [];
      for (const it of list) {
        const k = monthKey(it.ts);
        if (!months.length || months[months.length - 1].k !== k) months.push({ k, label: monthLabel(it.ts), items: [] });
        months[months.length - 1].items.push(it);
      }
      if (view === 'grid') {
        for (const m of months) {
          body.appendChild(el('section.ph-month', {},
            el('div.ph-month-head', {}, el('h2.ph-month-title', { text: m.label }), el('span.kicker', { text: countLabel(m.items) })),
            el('div.ph-grid', {}, m.items.map((it) => tile(it)))));
        }
      } else {
        // Album: each month is a page with one polaroid (its first captioned photo) and the rest tucked beside it.
        const tl = el('div.ph-tl');
        for (const m of months) {
          const feature = [...m.items].reverse().find((x) => x.caption) || m.items[0];
          const rest = m.items.filter((x) => x !== feature);
          const big = tile(feature, '.ph-pol-img');
          big.style.aspectRatio = String(polAspect(feature));
          const pol = el('figure.ph-polaroid', {}, big,
            el('figcaption.ph-pol-cap', {},
              feature.caption ? el('p.ph-pol-text', { text: feature.caption }) : null,
              el('span.ph-pol-meta', {}, el(`span.ph-dot.${feature.person === me ? 'me' : 'them'}`), el('span', { text: `${whoName(feature.person)} · ${fmtDate(feature.ts, { month: 'long', day: 'numeric' })}` }))));
          pol.style.transform = `rotate(${tilt(feature.id, 1.5)}deg)`;
          tl.appendChild(el('section.ph-tl-entry', {},
            el('div.ph-tl-head', {}, el('h2.ph-month-title', { text: m.label }), el('span.kicker', { text: countLabel(m.items) })),
            pol,
            rest.length ? el('div.ph-strip', {}, rest.map((it) => tile(it, '.small'))) : null));
        }
        body.appendChild(tl);
      }
    }

    // ---------- compose + send ----------
    async function compose(files) {
      let picked = files.filter((f) => !f.type || f.type.startsWith('image/'));
      if (!picked.length) { toast('That file isn\'t a photo', { error: true }); return; }
      if (picked.length > MAX_BATCH) { toast(`Up to ${MAX_BATCH} at a time. Using the first ${MAX_BATCH}.`); picked = picked.slice(0, MAX_BATCH); }

      document.querySelector('.toast')?.remove(); // an earlier "Photo sent" toast would sit over the Send button
      const ownUrls = [];
      const strip = el('div.ph-compose-strip');
      const status = el('div.cap.ph-compose-status', { role: 'status', text: picked.length > 1 ? `Preparing ${picked.length} photos…` : 'Preparing photo…' });
      const caption = el('textarea.ph-compose-caption', { placeholder: 'Add a caption', 'aria-label': 'Caption', maxlength: MAX_CAPTION, rows: 2 });
      const counter = el('span.cap.ph-compose-count', { text: '', 'aria-live': 'polite' });
      caption.addEventListener('input', () => { const n = caption.value.length; counter.textContent = n > MAX_CAPTION - 60 ? `${MAX_CAPTION - n} left` : ''; });
      const pol = el('div.ph-compose-pol', {}, strip, caption, counter);
      pol.style.transform = `rotate(${picked.length > 1 ? 1 : -1.4}deg)`;
      const send = el('button.btn.primary.block', { type: 'button', disabled: true }, icon('send', 'sm'), 'Send');
      let prepared = [];
      let sending = false;
      const s = sheet(picked.length > 1 ? `Send ${picked.length} photos` : 'Send a photo', (close) => el('div.stack.ph-compose',
        pol, status,
        send,
        el('button.btn.block.ghost', { type: 'button', onclick: () => { if (!sending) close(); } }, 'Cancel')),
      { onClose: () => { for (const u of ownUrls) URL.revokeObjectURL(u); } });
      if (picked.length === 1) strip.classList.add('single');

      try {
        for (const file of picked) {
          const { blob, w, h } = await resizeImage(file, 2048, 0.82);
          if (!blob) throw new Error('encode');
          const thumb = await makeThumb(blob, w, h).catch(() => null);
          const u = URL.createObjectURL(blob);
          ownUrls.push(u);
          const img = el('img', { src: u, alt: 'Preview', draggable: false });
          if (picked.length === 1) img.style.aspectRatio = `${w} / ${h}`;
          strip.appendChild(el('div.ph-compose-item', {}, img));
          prepared.push({ blob, w, h, thumb });
        }
      } catch (e) {
        console.warn('photo prepare failed', e);
        s.close();
        toast('Couldn\'t read that photo. Try another one.', { error: true });
        return;
      }
      status.textContent = '';
      status.hidden = true;
      send.disabled = false;

      send.addEventListener('click', async () => {
        if (sending) return;
        sending = true;
        send.disabled = true;
        caption.disabled = true;
        status.hidden = false;
        const text = caption.value.trim().slice(0, MAX_CAPTION);
        try {
          for (let i = 0; i < prepared.length; i++) {
            status.textContent = prepared.length > 1 ? `Sending ${i + 1} of ${prepared.length}…` : 'Sending…';
            const p = prepared[i];
            const f = await api.files.put(p.blob, { kind: 'photo' });
            const bodyObj = { f, w: p.w, h: p.h, caption: i === 0 ? text : '' };
            if (p.thumb) bodyObj.thumb = p.thumb;
            await api.items.put('photo', bodyObj, { notice: bodyObj.caption ? `sent a photo: “${bodyObj.caption.slice(0, 80)}”` : 'sent a photo' });
          }
          haptic();
          s.close();
          const offline = !navigator.onLine || (api.presence.status?.() && api.presence.status() !== 'online');
          toast(offline ? 'Saved. It sends when you\'re back online.' : prepared.length > 1 ? `${prepared.length} photos sent` : 'Photo sent');
        } catch (e) {
          console.warn('photo send failed', e);
          sending = false;
          send.disabled = false;
          caption.disabled = false;
          status.textContent = 'Couldn\'t send. Try again.';
        }
      });
    }

    // ---------- viewer: a full-bleed hero. The photo opens out of its tile, edge to edge on a graded
    // ambient copy of itself; controls and words sit on scrims. ----------
    const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tileFor = (id) => body.querySelector(`.ph-tile[data-id="${CSS.escape(id)}"]`);
    function onScreen(n) {
      if (!n) return null;
      const r = n.getBoundingClientRect();
      return r.width && r.bottom > 0 && r.top < innerHeight ? r : null;
    }
    function openViewer(id) {
      if (viewer) viewer.close(true);
      let list = visible();
      let idx = Math.max(0, list.findIndex((x) => x.id === id));
      if (!list.length) return;

      const amb = el('img.pv-amb', { alt: '', draggable: false });
      const img = el('img.pv-img', { alt: '', draggable: false });
      const ph = el('img.pv-ph', { alt: '', draggable: false });
      const arriving = el('span.ph-arriving.pv-arriving', { text: 'Arriving' });
      const photo = el('div.pv-photo', {}, ph, img, arriving);
      const frame = el('div.pv-frame', {}, photo);
      const prev = el('button.icon-btn.pv-nav.prev', { type: 'button', 'aria-label': 'Previous', onclick: () => step(-1) }, icon('back'));
      const next = el('button.icon-btn.pv-nav.next', { type: 'button', 'aria-label': 'Next', onclick: () => step(1) }, icon('fwd'));
      const stage = el('div.pv-stage', {}, frame, prev, next);
      const counter = el('span.pv-count');
      const closeBtn = el('button.icon-btn.pv-close', { type: 'button', 'aria-label': 'Close', onclick: () => close() }, icon('close'));
      const top = el('div.pv-top', {}, closeBtn, counter, el('span.pv-top-spacer'));
      const caption = el('p.ph-caption.pv-caption', { onclick: () => caption.classList.toggle('full') });
      const meta = el('div.row.pv-meta');
      const rxSummary = el('div.pv-rx');
      const rxButtons = el('div.chips.pv-react', { role: 'group', 'aria-label': 'React' });
      const acts = el('div.pv-actions');
      const info = el('div.pv-info', {}, meta, caption, rxSummary, rxButtons, acts);
      const shade = el('div.pv-shade', {}, amb, el('div.pv-grade'));
      const overlay = el('div.pv', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo' }, shade, stage, top, info);
      document.body.appendChild(overlay);
      document.body.classList.add('pv-open', 'has-overlay');
      // Give the viewer its own history entry, so the phone's back gesture just closes it.
      // pushState doesn't fire hashchange, so the shell doesn't re-mount the tab.
      let pushed = false;
      try {
        if (history.state && history.state.pv) history.replaceState({ pv: id }, '', `#photos/view:${id}`);
        else history.pushState({ pv: id }, '', `#photos/view:${id}`);
        pushed = true;
      } catch {}

      const cur = () => list[idx];

      // The photo fills the stage width (edge to edge) and as much height as the info leaves.
      function sizePhoto() {
        const it = cur();
        if (!it) return;
        const sw = stage.clientWidth, sh = stage.clientHeight;
        const k = Math.min(sw / it.w, sh / it.h);
        const w = Math.floor(it.w * k), h = Math.floor(it.h * k);
        photo.style.width = `${w}px`;
        photo.style.height = `${h}px`;
        photo.classList.toggle('inset', w < sw - 2);
        // Short photos sit centred below the floating controls instead of hugging the top of the screen.
        const tb = top.offsetHeight;
        frame.style.paddingTop = sh - h >= tb * 2 ? `${tb}px` : '';
      }
      const onResize = () => sizePhoto();
      window.addEventListener('resize', onResize);

      function fill() {
        const it = cur();
        if (!it) { close(); return; }
        counter.textContent = list.length > 1 ? `${idx + 1} of ${list.length}` : '';
        counter.hidden = list.length < 2;
        prev.hidden = idx <= 0;
        next.hidden = idx >= list.length - 1;
        overlay.setAttribute('aria-label', it.type === 'drawing' ? 'Drawing' : 'Photo');
        const u = urls.get(it.f);
        if (u) {
          if (img.dataset.f !== it.f) { img.classList.add('in'); img.src = u; img.dataset.f = it.f; }
          if (amb.dataset.f !== it.f) { amb.src = u; amb.dataset.f = it.f; }
          ph.hidden = true; arriving.hidden = true; img.hidden = false;
        } else {
          img.hidden = true; img.removeAttribute('src'); img.dataset.f = '';
          ph.hidden = !it.thumb; if (it.thumb) { ph.src = it.thumb; amb.src = it.thumb; amb.dataset.f = ''; }
          arriving.hidden = false;
          resolve(it.f);
        }
        caption.textContent = it.caption;
        caption.hidden = !it.caption;
        caption.classList.remove('full');
        sizePhoto();
        const both = it.type === 'drawing' && it.auto;
        clear(meta).append(
          both ? el('span.ph-dot.both') : el(`span.ph-dot.${it.person === me ? 'me' : 'them'}`),
          el('span.pv-who', { text: both ? `You and ${api.partner.name || api.nameOf(api.partner.person)}` : whoName(it.person) }),
          el('span.pv-when', { text: it.type === 'drawing' ? drewWhen(it) : `sent this ${relTime(it.ts)}`, title: new Date(it.ts).toLocaleString() }));
        fillReactions();
        clear(acts);
        acts.append(el('button.btn.sm.ghost', { type: 'button', onclick: () => share(it) }, icon('share', 'sm'), 'Save'));
        if (it.type === 'photo') acts.append(el('button.btn.sm.ghost', { type: 'button', onclick: () => { close(true); api.nav('draw', `photo:${it.f}`); } }, icon('draw', 'sm'), 'Draw on this'));
        if (it.person === me) acts.append(el('button.btn.sm.ghost.danger', { type: 'button', onclick: () => del(it) }, icon('trash', 'sm'), 'Delete'));
      }
      function fillReactions() {
        const it = cur();
        if (!it) return;
        const m = reactions.get(it.id) || {};
        clear(rxSummary);
        for (const p of [me, api.partner.person]) {
          const x = m[p];
          if (x && x.r) rxSummary.appendChild(el(`span.pill.pv-rx-chip.${p === me ? 'me' : 'them'}`, {}, el(`span.ph-dot.${p === me ? 'me' : 'them'}`), el('span', { text: `${whoName(p)} · ${R_LABEL[x.r]}` })));
        }
        rxSummary.hidden = !rxSummary.firstChild;
        clear(rxButtons);
        const mine = m[me]?.r || null;
        for (const { r, label } of REACTIONS) {
          rxButtons.appendChild(el(`button.chip${mine === r ? '.on' : ''}`, {
            type: 'button', 'aria-pressed': String(mine === r), dataset: { r },
            onclick: () => react(it, mine === r ? null : r),
          }, label));
        }
      }
      async function react(it, r) {
        haptic();
        try {
          const item = await api.items.put('reaction', { target: it.id, r }, { notice: null });
          addReaction(cleanReaction(item));
        } catch { toast('Could not save that', { error: true }); }
        if (viewer === handle && cur()?.id === it.id) fillReactions();
      }

      // ----- motion: every animation is interruptible; a new input finishes the running one -----
      const settle = () => { for (const a of frame.getAnimations()) a.finish(); };
      function step(d, fromSwipe = false) {
        const n = idx + d;
        if (n < 0 || n >= list.length) { bounce(d); return; }
        settle();
        // State changes at once (keys, buttons and swipes all agree); only the picture slides in.
        const w = stage.clientWidth || innerWidth;
        const fromX = fromSwipe ? (parseFloat(frame.dataset.dx) || 0) + d * w * 0.5 : d * w * 0.35;
        idx = n; fill();
        frame.style.transform = '';
        frame.dataset.dx = '0';
        if (!still()) frame.animate([{ transform: `translateX(${fromX}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      function bounce(d) {
        settle();
        frame.style.transform = '';
        frame.animate([{ transform: 'none' }, { transform: `translateX(${-d * 18}px)` }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
      }

      // swipe sideways to move, swipe down to close
      let sx = null, sy = 0, dx = 0, dy = 0, pid = null, axis = null;
      stage.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        settle();
        sx = e.clientX; sy = e.clientY; dx = 0; dy = 0; pid = e.pointerId; axis = null;
      });
      stage.addEventListener('pointermove', (e) => {
        if (sx == null || e.pointerId !== pid) return;
        dx = e.clientX - sx; dy = e.clientY - sy;
        if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        if (axis === 'x') {
          const edge = (dx > 0 && idx === 0) || (dx < 0 && idx === list.length - 1);
          const x = edge ? dx * 0.3 : dx;
          frame.style.transform = `translateX(${x}px)`;
          frame.dataset.dx = String(x);
        } else if (axis === 'y' && dy > 0) {
          frame.style.transform = `translateY(${dy}px) scale(${1 - Math.min(0.2, dy / 1600)})`;
          overlay.style.setProperty('--pv-fade', String(Math.max(0.3, 1 - dy / 400)));
        }
      });
      const endSwipe = (e) => {
        if (sx == null || (e && e.pointerId !== pid)) return;
        sx = null;
        if (axis === 'x' && Math.abs(dx) > 60 && ((dx < 0 && idx < list.length - 1) || (dx > 0 && idx > 0))) { step(dx < 0 ? 1 : -1, true); }
        else if (axis === 'y' && dy > 110) { close(); }
        else if (axis) {
          const from = frame.style.transform;
          frame.style.transform = '';
          overlay.style.removeProperty('--pv-fade');
          if (from && !still()) frame.animate([{ transform: from }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
        }
        dx = dy = 0; axis = null;
      };
      stage.addEventListener('pointerup', endSwipe);
      stage.addEventListener('pointercancel', endSwipe);

      const onKey = (e) => {
        if (document.querySelector('.sheet')) return;
        if (e.key === 'Escape') close();
        else if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
      };
      document.addEventListener('keydown', onKey);

      // Open: the photo grows out of the tile that was tapped (FLIP), the room darkens around it.
      function morph(fromRect, reverse) {
        const to = photo.getBoundingClientRect();
        if (!fromRect || !to.width || still()) return null;
        // scale so the photo covers the tile, and clip it to the tile's square while it travels
        const s = Math.max(fromRect.width / to.width, fromRect.height / to.height);
        const cx = fromRect.left + fromRect.width / 2 - (to.left + to.width / 2);
        const cy = fromRect.top + fromRect.height / 2 - (to.top + to.height / 2);
        const ix = Math.max(0, (to.width - fromRect.width / s) / 2), iy = Math.max(0, (to.height - fromRect.height / s) / 2);
        const a = { transform: `translate(${cx}px, ${cy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px round ${12 / s}px)` };
        const b = { transform: 'none', clipPath: 'inset(0px 0px round 0px)' };
        return photo.animate(reverse ? [b, a] : [a, b], { duration: reverse ? 260 : 340, easing: reverse ? 'cubic-bezier(.4,0,.2,1)' : 'cubic-bezier(.2,.9,.25,1)', fill: reverse ? 'forwards' : 'none' });
      }
      let closing = false;
      function close(instant = false, fromPop = false) {
        if (closing) return;
        closing = true;
        document.removeEventListener('keydown', onKey);
        window.removeEventListener('resize', onResize);
        if (viewer === handle) viewer = null;
        if (!viewer) document.body.classList.remove('has-overlay');
        // Closed by a button, Escape or swipe: drop the viewer's history entry too (popstate then finds nothing open).
        if (pushed && !fromPop && !instant && history.state && history.state.pv === id) { try { history.back(); } catch {} }
        const done = () => { overlay.remove(); if (!viewer) document.body.classList.remove('pv-open'); };
        if (instant || still()) { done(); return; }
        settle();
        const r = onScreen(tileFor(cur()?.id || ''));
        overlay.classList.add('closing');
        const m = r && !frame.style.transform ? morph(r, true) : null;
        overlay.animate([{ opacity: 1 }, { opacity: 0 }], { duration: m ? 260 : 200, easing: 'ease', fill: 'forwards', delay: m ? 60 : 0 }).onfinish = done;
        if (!m) frame.animate([{ transform: frame.style.transform || 'none' }, { transform: 'translateY(24px) scale(.96)' }], { duration: 200, fill: 'forwards' });
      }
      const handle = {
        id,
        item: cur,
        refresh: fill,
        reactions: () => fillReactions(),
        close,
        // Re-sync the list after items change (new arrivals, deletes) while open.
        relist() {
          const curId = cur()?.id;
          list = visible();
          if (!list.length) { close(); return; }
          const i = list.findIndex((x) => x.id === curId);
          idx = i >= 0 ? i : Math.min(idx, list.length - 1);
          fill();
        },
      };
      viewer = handle;
      fill();
      if (!still()) {
        const from = onScreen(tileFor(id));
        for (const n of [shade, top, info]) n.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease' });
        if (!morph(from, false)) frame.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      closeBtn.focus({ preventScroll: true });
    }

    async function share(it) {
      const blob = await api.files.blob(it.f);
      if (!blob) { toast('Still arriving. Try again in a moment.'); return; }
      const type = blob.type || 'image/jpeg';
      const name = type === 'image/png' ? 'halfway.png' : 'halfway.jpg';
      const file = new File([blob], name, { type });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; }
      }
      const u = urls.get(it.f) || (await api.files.url(it.f));
      if (!u) return;
      const a = el('a', { href: u, download: name, hidden: true });
      document.body.appendChild(a);
      a.click();
      a.remove();
    }

    // Delete: the tile shrinks away and its neighbours slide into place; undo brings it back the same way.
    function snapTiles() { return new Map([...body.querySelectorAll('.ph-tile[data-id]')].map((t) => [t.dataset.id, t.getBoundingClientRect()])); }
    function playTiles(before, arrived) {
      if (still()) return;
      for (const t of body.querySelectorAll('.ph-tile[data-id]')) {
        const f = before.get(t.dataset.id), l = t.getBoundingClientRect();
        if (t.dataset.id === arrived || !f) {
          if (t.dataset.id === arrived) t.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
          continue;
        }
        const ddx = f.left - l.left, ddy = f.top - l.top;
        if (ddx || ddy) t.animate([{ transform: `translate(${ddx}px, ${ddy}px)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
    }
    async function del(it) {
      haptic();
      hidden.add(it.id);
      if (viewer) viewer.relist();
      const t = tileFor(it.id);
      if (t && !still()) await t.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 220, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
      if (!alive) return;
      const before = snapTiles();
      render();
      playTiles(before);
      withUndo(it.type === 'drawing' ? 'Drawing deleted' : 'Photo deleted',
        () => { api.items.remove(it.id).catch((e) => console.warn('delete failed', e)); },
        () => {
          hidden.delete(it.id);
          if (!alive) return;
          const b4 = snapTiles();
          render();
          playTiles(b4, it.id);
          viewer?.relist();
        });
    }

    // ---------- data ----------
    const [photos, drawings, rx] = await Promise.all([api.items.list('photo'), api.items.list('drawing'), api.items.list('reaction')]);
    const seen = new Map(); // dupKey -> id of the copy we show (the first one)
    const admit = (c) => {
      const k = dupKey(c);
      if (k) { const had = seen.get(k); if (had && had !== c.id && items.has(had)) return false; seen.set(k, c.id); }
      items.set(c.id, c);
      return true;
    };
    for (const raw of [...photos, ...drawings].sort((a, b) => a.ts - b.ts)) { const c = clean(raw); if (c) admit(c); }
    for (const raw of rx) addReaction(cleanReaction(raw));
    // Prime URLs for blobs already stored so the first paint shows real images.
    // Only the first screenful: the rest load as they scroll near.
    await Promise.all(visible().slice(0, 24).map((it) => api.files.url(it.f).then((u) => { if (u) urls.set(it.f, u); }).catch(() => {})));

    let renderQueued = false;
    const queueRender = () => {
      if (renderQueued) return;
      renderQueued = true;
      requestAnimationFrame(() => { renderQueued = false; if (alive) { render(); viewer?.relist(); } });
    };
    const onItem = ({ item, deleted }) => {
      if (deleted) {
        if (items.delete(item.id)) { hidden.delete(item.id); queueRender(); }
        return;
      }
      const c = clean(item);
      if (!c || items.has(c.id)) return;
      if (admit(c)) queueRender();
    };
    api.items.on('photo', onItem);
    api.items.on('drawing', onItem);
    api.items.on('reaction', ({ item, deleted }) => {
      if (deleted) return;
      addReaction(cleanReaction(item));
      if (viewer && viewer.item()?.id === item.body?.target) viewer.reactions();
    });
    api.files.on(({ f }) => { if (typeof f === 'string' && [...items.values()].some((x) => x.f === f)) resolve(f); });

    render();

    // Back (gesture or button) while the viewer is open closes it and stays on Photos.
    const onPop = () => {
      if (viewer && !(history.state && history.state.pv === viewer.id)) viewer.close(false, true);
    };
    window.addEventListener('popstate', onPop);

    if (typeof api.sub === 'string' && api.sub.startsWith('view:')) {
      const id = api.sub.slice(5);
      // A deep link: sit the grid underneath, so back from the viewer lands on Photos rather than leaving.
      try { history.replaceState(null, '', '#photos'); api.sub = undefined; } catch {}
      if (items.has(id)) openViewer(id);
    }

    return {
      unmount() {
        alive = false;
        window.removeEventListener('popstate', onPop);
        io?.disconnect();
        viewer?.close(true);
      },
    };
  },
};
