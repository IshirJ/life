// Halfway app shell: boot, onboarding and pairing, safety code, lock screen, dock, settings.
import * as sync from './core/sync.js';
import * as db from './core/db.js';
import { makeApi, TZ } from './core/api.js';
import { el, clear, icon, toast, sheet, confirm, haptic, inviteCode } from './core/ui.js';
import { sfx, reveal, intro, soundOn, setSound } from './core/fx.js';
import * as keep from './core/keep.js';

const FEATURES = [
  { id: 'us', title: 'Us', icon: 'us', load: () => import('./features/us.js') },
  { id: 'draw', title: 'Draw', icon: 'draw', load: () => import('./features/draw.js') },
  { id: 'photos', title: 'Photos', icon: 'photos', load: () => import('./features/photos.js') },
  { id: 'together', title: 'Together', icon: 'together', load: () => import('./features/together.js') },
  { id: 'letters', title: 'Letters', icon: 'letters', load: () => import('./features/letters.js') },
  { id: 'quiz', title: 'Quiz', icon: 'question', hidden: true, load: () => import('./features/quiz.js') },
  { id: 'plans', title: 'Plans', icon: 'calendar', hidden: true, load: () => import('./features/plans.js') },
];

const root = document.getElementById('app');
let current = null; // { id, api, mod }
const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// ---------- updates ----------
// Every deploy writes a new version.json. When the app opens or comes back from the background,
// it checks; if the version changed it reloads once (deferred while a sheet or recording is open).
let loadedVersion = null;
async function fetchVersion() {
  try { return (await (await fetch('/version.json', { cache: 'no-store' })).json()).v; } catch { return null; }
}
let lastCheck = 0;
async function checkForUpdate() {
  if (Date.now() - lastCheck < 5000) return;
  lastCheck = Date.now();
  navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {});
  const v = await fetchVersion();
  if (!v || !loadedVersion || v === loadedVersion) return;
  const busy = document.querySelector('.sheet') || document.querySelector('.vr-btn.rec') || document.activeElement?.matches?.('input, textarea');
  if (busy) { pendingReload = true; return; }
  location.reload();
}
let pendingReload = false;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') checkForUpdate();
  else if (pendingReload) location.reload(); // apply quietly while you're away
});
window.addEventListener('focus', checkForUpdate);
setInterval(() => { if (document.visibilityState === 'visible') checkForUpdate(); }, 30 * 60_000);

// ---------- boot ----------
async function boot() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
    // A tapped notification sends its section here; the hash router takes it from there.
    navigator.serviceWorker.addEventListener('message', (e) => { const r = e.data && e.data.nav; if (typeof r === 'string' && /^[a-z]+(\/[A-Za-z0-9:_-]+)?$/.test(r)) location.hash = r; });
  }
  loadedVersion = await fetchVersion();
  navigator.storage?.persist?.().catch(() => {});
  const s = await sync.load();
  if (!s) {
    if (await db.kvGet('joining')) return waitForApproval();
    return welcome();
  }
  if (sync.isLocked()) return lockScreen();
  start();
}

function start() {
  sync.connect();
  if (sync.needsVerify()) return safetyScreen();
  shell();
}

// ---------- onboarding ----------
function frame(...kids) { clear(root); const s = el('div.screen.full', {}, ...kids); root.appendChild(s); return s; }

function welcome() {
  const faceBtn = el('button.btn.block.face-btn', { hidden: true, onclick: () => faceRestore(faceBtn) }, icon('lock', 'sm'), 'Sign back in with Face ID');
  frame(
    el('div.stack', { style: { minHeight: '80vh', justifyContent: 'center' } },
      el('div.center', {}, el('div.big', { text: 'Halfway' }), el('p.muted', { text: 'A private space for two. Photos and drawings stay on your phones; everything in between is end-to-end encrypted.' })),
      isIOS && !standalone ? el('div.card.stack', {},
        el('div.row', {}, icon('share'), el('div.h2', { text: 'Add to your Home Screen first' })),
        el('p.muted', { text: 'In Safari tap Share, then Add to Home Screen, then open Halfway from your home screen. Pairing and notifications only work there, and its storage is separate from Safari\'s.' })) : null,
      faceBtn,
      el('button.btn.primary.block', { onclick: () => profileForm('create') }, 'Create our space'),
      el('button.btn.block', { onclick: () => joinForm() }, 'I have a code')));
  keep.supported().then((ok) => { faceBtn.hidden = !ok; });
}
/** Reinstalled? Face ID brings this phone back as the same device, with no code. */
async function faceRestore(btn) {
  btn.disabled = true;
  try {
    await keep.restore();
    toast('Welcome back. Your history is on its way from your partner\'s phone.', { ms: 5000 });
    haptic();
    start();
  } catch (e) {
    if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') toast(e.message || 'Could not sign in', { error: true, ms: 5000 });
  } finally { btn.disabled = false; }
}

function sleepSelect(value) {
  const s = el('select.select');
  for (let h = 0; h < 24; h++) s.appendChild(el('option', { value: h, text: `${String(h).padStart(2, '0')}:00`, selected: h === value }));
  return s;
}

function profileForm(mode, existing) {
  const p = existing || { name: '', city: '', tz: TZ, sleepFrom: 23, sleepTo: 7 };
  const name = el('input.input', { placeholder: 'Your first name', value: p.name, maxlength: 30, autocomplete: 'given-name' });
  const city = el('input.input', { placeholder: 'City you\'re in now', value: p.city, maxlength: 40 });
  const from = sleepSelect(p.sleepFrom), to = sleepSelect(p.sleepTo);
  const go = el('button.btn.primary.block', {}, mode === 'create' ? 'Create space' : 'Save');
  go.onclick = async () => {
    const prof = { name: name.value.trim().slice(0, 30), city: city.value.trim().slice(0, 40), tz: TZ, sleepFrom: Number(from.value), sleepTo: Number(to.value) };
    if (!prof.name) { toast('Add your name', { error: true }); return; }
    go.disabled = true;
    try {
      if (mode === 'create') { await sync.createSpace(); await sync.setField(`profile.${sync.me()}`, prof); inviteScreen('partner'); }
      else { await sync.setField(`profile.${sync.me()}`, prof); if (sync.needsVerify()) safetyScreen(); else shell(); }
    } catch (e) { toast(e.message, { error: true }); go.disabled = false; }
  };
  frame(el('div.stack', {},
    el('h1.screen-title', { text: mode === 'create' ? 'About you' : 'Almost there' }),
    el('p.muted', { text: 'Shared only with your partner, encrypted.' }),
    el('label.cap.label', { text: 'Name' }), name,
    el('label.cap.label', { text: 'City' }), city,
    el('div.cap', { text: `Time zone: ${TZ} (from this phone)` }),
    el('div.grid2', {}, el('div', {}, el('label.cap.label', { text: 'Usually asleep from' }), from), el('div', {}, el('label.cap.label', { text: 'Until' }), to)),
    go));
}

async function inviteScreen(type) {
  let code = type === 'partner' ? await sync.currentInvite('partner') : null;
  try { code ||= await sync.createInvite(type); } catch (e) { toast(e.message, { error: true }); return; }
  const who = type === 'device' ? 'your other device' : type === 'restore' ? 'their new phone' : 'her';
  const off = sync.on('paired', () => { off(); haptic(); if (type === 'partner') safetyScreen(); else { toast('Device added'); shell(); } });
  frame(el('div.stack', {},
    el('h1.screen-title', { text: type === 'partner' ? 'Invite your person' : 'Add a device' }),
    el('p.muted', { text: `Send this code to ${who}. It works once, for 24 hours. They open Halfway from the home screen, tap "I have a code" and paste it.` }),
    el('div.card.raised.center', { style: { padding: '22px 16px' } }, inviteCode(code)),
    el('div.grid2', {},
      el('button.btn', { onclick: async () => { await navigator.clipboard?.writeText(code); toast('Copied'); } }, icon('note', 'sm'), 'Copy'),
      el('button.btn', { onclick: () => navigator.share?.({ text: `Our Halfway code: ${code}\nOpen Halfway from your home screen and tap "I have a code".` }).catch(() => {}) }, icon('share', 'sm'), 'Share')),
    el('div.row.center', { style: { justifyContent: 'center' } }, el('span.dot.on'), el('span.muted', { text: 'Waiting for them to enter it…' })),
    el('button.btn.ghost.block', { onclick: () => { off(); shell(); } }, type === 'partner' ? 'Start using Halfway' : 'Done'),
    type === 'partner' ? el('p.cap.center', { text: 'You can use the app now. When she enters the code, your phone pairs automatically the next time Halfway is open, and everything you made so far is sent to her.' }) : null));
}

function joinForm() {
  const input = el('input.input', { placeholder: 'HW-XXXXXX-XXXXXXX-XXXXXXX', autocapitalize: 'characters', autocomplete: 'off', spellcheck: false });
  const go = el('button.btn.primary.block', {}, 'Join');
  go.onclick = async () => {
    go.disabled = true;
    try { await sync.joinWithCode(input.value); waitForApproval(); } catch (e) { toast(e.status === 404 ? 'That code isn\'t valid or has expired.' : e.status === 429 ? 'Too many tries. Wait an hour.' : e.message, { error: true }); go.disabled = false; }
  };
  frame(el('div.stack', {},
    el('button.icon-btn.plain', { onclick: welcome, 'aria-label': 'Back' }, icon('back')),
    el('h1.screen-title', { text: 'Enter your code' }),
    el('p.muted', { text: 'Paste the code you were sent.' }),
    input, go));
}

async function waitForApproval() {
  frame(el('div.stack.center', { style: { minHeight: '70vh', justifyContent: 'center' } },
    el('div.big-sm', { text: 'Connecting you' }),
    el('p.muted', { text: 'Their phone is checking the code. Ask them to open Halfway if this takes more than a minute.' })));
  for (;;) {
    try {
      const r = await sync.pollJoin();
      if (r.state === 'approved') { const prof = await sync.field(`profile.${sync.me()}`); if (!prof) return profileForm('join'); return start(); }
      if (r.state === 'denied' || r.state === 'none') { toast('The code was refused. Ask for a new one.', { error: true }); return welcome(); }
    } catch (e) { if (/verified|mismatch/.test(e.message)) { toast(e.message, { error: true }); await db.kvDel('joining'); return welcome(); } }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

async function safetyScreen() {
  const partnerHere = Object.values(sync.S.session.members).some((m) => m.person !== sync.me());
  if (!partnerHere) return shell();
  const words = await sync.safetyWords();
  frame(el('div.stack', {},
    el('div.row', {}, icon('shield', 'lg'), el('h1.screen-title', { text: 'Check your safety code' })),
    el('p.muted', { text: 'Get on a call and read these 8 words to each other. If they match on both phones, nobody intercepted your pairing.' }),
    el('div.card.raised', {}, el('div.grid2', {}, words.map((w, i) => el('div.row', {}, el('span.cap', { text: String(i + 1) }), el('span', { text: w, style: { fontSize: '19px', fontWeight: '600' } }))))),
    el('button.btn.primary.block', { onclick: async () => { await sync.markVerified(); haptic(); shell(); } }, 'They match'),
    el('button.btn.block.danger', { onclick: () => sheet('Codes don\'t match', (close) => el('div.stack',
      el('p.muted', { text: 'Don\'t use this space. Someone may have tampered with the pairing. Reset this phone and pair again with a new code, ideally on a different network.' }),
      el('button.btn.block.danger', { onclick: resetDevice }, 'Reset this phone'),
      el('button.btn.block.ghost', { onclick: close }, 'Back'))) }, 'They don\'t match'),
    el('button.btn.ghost.block', { onclick: shell }, 'Later')));
}

// ---------- lock ----------
function lockScreen() {
  document.querySelectorAll('.sheet, .scrim, .toast').forEach((n) => n.remove());
  if (current) { current.api._destroy(); try { current.handle?.unmount?.(); } catch {} current = null; }
  dock = null;
  let pin = '';
  const dots = el('div.row', { style: { justifyContent: 'center', gap: '14px', margin: '24px 0' } });
  const draw = () => { clear(dots); for (let i = 0; i < 6; i++) dots.appendChild(el(`span.dot${i < pin.length ? '.on' : ''}`, { style: { width: '14px', height: '14px' } })); };
  const press = async (d) => {
    if (d === 'del') pin = pin.slice(0, -1); else if (pin.length < 6) pin += d;
    draw();
    if (pin.length === 6) {
      try { await sync.unlock(pin); start(); } catch (e) { pin = ''; draw(); toast(e.wait ? `Too many tries. Wait ${Math.ceil(e.wait / 1000)} s.` : 'Wrong PIN', { error: true }); }
    }
  };
  const pad = el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 72px)', gap: '16px', justifyContent: 'center' } },
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((d) => d ? el('button.icon-btn', { style: { width: '72px', height: '72px', fontSize: '24px' }, onclick: () => press(d), 'aria-label': d === 'del' ? 'Delete' : d }, d === 'del' ? icon('back') : d) : el('span')));
  draw();
  frame(el('div.stack.center', { style: { minHeight: '80vh', justifyContent: 'center' } }, icon('lock', 'lg'), el('div.h2', { text: 'Enter your PIN' }), dots, pad));
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000 && (await db.kvGet('lock'))) { await sync.lockNow(); lockScreen(); }
});

// ---------- Face ID sign-in ----------
async function enableKeep() {
  try {
    await keep.enable(sync.me() === 'A' ? 'Guppy' : 'Muffy');
    toast('Face ID sign-in is on. Re-adding the app keeps you signed in.', { ms: 5000 });
    haptic(); sfx.done();
    return true;
  } catch (e) {
    if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') toast(e.message || 'Could not turn it on', { error: true, ms: 6000 });
    return false;
  }
}
/** Once paired, ask (at most once a day) until it's on. */
async function offerKeep() {
  if (!sync.isPaired?.() || !(await keep.supported()) || (await keep.enabled())) return;
  try { const t = localStorage.getItem('hw.keepAsk'); if (t && Date.now() - Number(t) < 86400_000) return; localStorage.setItem('hw.keepAsk', String(Date.now())); } catch {}
  sheet('Stay signed in', (close) => el('div.stack',
    el('p', { text: 'Turn on Face ID sign-in so deleting and re-adding Halfway never logs you out or needs a new code.' }),
    el('p.meta', { text: 'It uses a passkey saved in your iCloud Keychain. The copy of your keys on our relay is locked with it and useless without your face.' }),
    el('button.btn.primary.block', { onclick: async () => { if (await enableKeep()) close(); } }, 'Turn on Face ID sign-in'),
    el('button.btn.block.ghost', { onclick: () => close() }, 'Later')));
}

// ---------- shell ----------
let dock = null;
let statusEl = null;
async function shell() {
  clear(root);
  const main = el('main', { id: 'main' });
  statusEl = el('div.status-strip', { hidden: true });
  const tabs = FEATURES.filter((f) => !f.hidden);
  const ind = el('span.dock-ind', { 'aria-hidden': 'true' });
  dock = el('nav.dock', { 'aria-label': 'Sections' }, ind, tabs.map((f) => el('button', { dataset: { id: f.id }, onclick: () => { if (dockDragged) { dockDragged = false; return; } go(f.id); }, 'aria-label': f.title }, icon(f.icon), el('span', { text: f.title }))));
  const bg = el('div.bg-glaze', { 'aria-hidden': 'true' }, el('span.g1'), el('span.g2'), el('span.g3'));
  root.append(bg, statusEl, main, dock);
  const showStatus = (s) => { statusEl.hidden = s === 'online'; clear(statusEl).append(el(`span.dot${s === 'connecting' ? '.sleep' : ''}`), el('span', { text: s === 'connecting' ? 'Connecting…' : 'Offline. Changes send when you\'re back.' })); };
  sync.on('status', showStatus);
  showStatus(sync.S.status);
  enableSwipe(main, tabs);
  enableDockDrag();
  intro();
  const [tab, ...rest] = (location.hash.slice(1) || 'us').split('/');
  const sub = rest.join('/') || undefined;
  if (FEATURES.some((f) => f.id === tab)) go(tab, sub); else go('us');
  setTimeout(() => offerKeep().catch(() => {}), 2500);
}

/** Drag a finger along the dock: the glass pill follows it, and letting go opens that tab. */
let dockDragged = false;
function enableDockDrag() {
  let sx = 0, on = false, moved = false, last = null;
  const under = (x) => [...dock.querySelectorAll('button')].find((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right; });
  dock.addEventListener('pointerdown', (e) => { on = true; moved = false; sx = e.clientX; last = null; }, { passive: true });
  dock.addEventListener('pointermove', (e) => {
    if (!on) return;
    if (!moved && Math.abs(e.clientX - sx) < 8) return;
    moved = true;
    dock.classList.add('dragging');
    const b = under(e.clientX);
    const ind = dock.querySelector('.dock-ind');
    const dr = dock.getBoundingClientRect();
    if (ind && b) { const w = b.offsetWidth; ind.style.transform = `translateX(${Math.max(6, Math.min(dr.width - w - 6, e.clientX - dr.left - w / 2))}px)`; }
    if (b && b !== last) { last = b; haptic(); sfx.tick(); }
  }, { passive: true });
  const end = () => {
    if (!on) return;
    on = false;
    dock.classList.remove('dragging');
    if (moved && last) { dockDragged = true; setTimeout(() => { dockDragged = false; }, 400); go(last.dataset.id); }
    else if (moved && current) moveIndicator(current.id);
  };
  dock.addEventListener('pointerup', end);
  dock.addEventListener('pointercancel', end);
}

/** Slide the dock's pill to the active tab. */
function moveIndicator(id, drag = 0) {
  if (!dock) return;
  const btn = dock.querySelector(`button[data-id="${id}"]`);
  const ind = dock.querySelector('.dock-ind');
  if (!ind) return;
  if (!btn) { ind.style.opacity = '0'; return; }
  ind.style.opacity = '1';
  ind.style.width = `${btn.offsetWidth}px`;
  ind.style.transform = `translateX(${btn.offsetLeft + drag * btn.offsetWidth}px)`;
}
window.addEventListener('resize', () => current && moveIndicator(current.id));

/** Swipe left/right anywhere on a screen to move between tabs (not on canvases, inputs, sliders or sheets). */
function enableSwipe(main, tabs) {
  let sx = 0, sy = 0, active = false, locked = null, t0 = 0;
  const ignore = (t) => !!t.closest('canvas, input, textarea, select, .seg, .no-swipe, [data-noswipe], .sheet, .heart-btn, .ttt, .quiz-input');
  main.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || ignore(e.target)) return;
    sx = e.clientX; sy = e.clientY; active = true; locked = null; t0 = Date.now();
  }, { passive: true });
  main.addEventListener('pointermove', (e) => {
    if (!active) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (locked === null && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) locked = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
    if (locked !== 'x') return;
    const i = tabs.findIndex((f) => f.id === current?.id);
    const scr = main.firstChild;
    if (scr && i >= 0) { const edge = (dx > 0 && i === 0) || (dx < 0 && i === tabs.length - 1); scr.style.transform = `translateX(${edge ? dx * 0.2 : dx * 0.6}px)`; scr.style.opacity = String(1 - Math.min(0.4, Math.abs(dx) / 800)); moveIndicator(current.id, Math.max(-1, Math.min(1, -dx / 320))); }
  }, { passive: true });
  const end = (e) => {
    if (!active) return;
    active = false;
    const scr = main.firstChild;
    const dx = (e.clientX ?? sx) - sx;
    const i = tabs.findIndex((f) => f.id === current?.id);
    const fast = Math.abs(dx) > 40 && Date.now() - t0 < 300;
    if (locked === 'x' && i >= 0 && (Math.abs(dx) > 90 || fast)) {
      const j = dx < 0 ? i + 1 : i - 1;
      if (j >= 0 && j < tabs.length) { sfx.swish(); go(tabs[j].id, undefined, dx < 0 ? 'left' : 'right'); return; }
    }
    if (scr) { scr.style.transition = 'transform 220ms var(--ease), opacity 220ms'; scr.style.transform = ''; scr.style.opacity = ''; setTimeout(() => { scr.style.transition = ''; }, 240); }
    if (current) moveIndicator(current.id);
  };
  main.addEventListener('pointerup', end);
  main.addEventListener('pointercancel', end);
}

async function go(id, sub, dir) {
  const f = FEATURES.find((x) => x.id === id);
  if (!f) return;
  if (current) { current.api._destroy(); try { current.handle?.unmount?.(); } catch {} current = null; }
  for (const b of dock.querySelectorAll('button')) b.classList.toggle('on', b.dataset.id === id);
  moveIndicator(f.hidden ? null : id);
  history.replaceState(null, '', `#${id}${sub ? `/${sub}` : ''}`);
  const main = clear(document.getElementById('main'));
  const screen = el(`div.screen${dir ? `.enter-${dir}` : ''}`);
  main.appendChild(screen);
  const api = makeApi((tab, s) => go(tab, s));
  api.openSettings = openSettings;
  api.sub = sub;
  api.sfx = sfx;
  await api._loadProfiles();
  try {
    const mod = (await f.load()).default;
    current = { id, api, handle: await mod.mount(screen, api) };
  } catch (e) {
    console.error(e);
    screen.appendChild(el('div.empty', {}, icon('sparkle'), el('p', { text: `${f.title} is coming soon.` })));
    current = { id, api };
  }
  window.scrollTo(0, 0);
  setTimeout(() => reveal(screen), 60);
  setTimeout(() => reveal(screen), 600); // content that paints after async reads
}

// ---------- settings ----------
async function openSettings() {
  const me = sync.me();
  const prof = (await sync.field(`profile.${me}`)) || {};
  const lock = await db.kvGet('lock');
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const members = Object.entries(sync.S.session.members);
  const keepSup = await keep.supported();
  const keepOn = await keep.enabled();
  const row = (ic, title, sub, onclick, right) => el('button.card.tap.row', { onclick, style: { width: '100%', textAlign: 'left' } }, icon(ic), el('div.spacer', {}, el('div', { text: title, style: { fontWeight: '600' } }), sub ? el('div.cap', { text: sub }) : null), right || icon('back', 'sm'));

  sheet('Settings', (close) => el('div.stack',
    row('us', prof.name || 'Your profile', `${prof.city || 'No city'} · asleep ${prof.sleepFrom ?? 23}:00–${prof.sleepTo ?? 7}:00`, () => { close(); profileSheet(prof); }),
    row('bell', 'Notifications', typeof Notification === 'undefined' ? 'Open Halfway from your home screen to enable' : Notification.permission === 'granted' ? 'On' : 'Off', async () => { try { await sync.enablePush(); toast('Notifications on'); close(); } catch (e) { toast(e.message, { error: true }); } }),
    row('bell', 'Sounds', soundOn() ? 'On' : 'Off', () => { setSound(!soundOn()); close(); toast(soundOn() ? 'Sounds on' : 'Sounds off'); if (soundOn()) sfx.done(); }),
    keepSup ? row('shield', 'Face ID sign-in', keepOn ? 'On. Deleting and re-adding the app keeps you signed in.' : 'Off. Turn on so re-adding the app never needs a code.', async () => { if (keepOn) return toast('Already on'); close(); await enableKeep(); }) : null,
    row('lock', 'App lock', lock ? 'On: 6-digit PIN, locks after 5 minutes away' : 'Off', () => { close(); lock ? clearPinSheet() : setPinSheet(); }),
    row('shield', 'Safety code', sync.needsVerify() ? 'Not checked yet' : 'Checked', () => { close(); safetyScreen(); }),
    el('div.cap', { text: 'Devices', style: { marginTop: '8px' } }),
    ...members.map(([id, m]) => el('div.card.row', {}, icon('device'), el('div.spacer', {}, el('div', { text: `${m.person === me ? 'Yours' : 'Partner\'s'}${id === sync.S.session.dev ? ' · this device' : ''}`, style: { fontWeight: '600' } }), el('div.cap', { text: `Added ${new Date(m.added || Date.now()).toLocaleDateString()}` })),
      id !== sync.S.session.dev ? el('button.btn.sm.ghost.danger', { onclick: async () => { if (await confirm('Remove this device?', 'It will stop receiving anything. Use this for a lost phone.', 'Remove', true)) { const ok = await sync.removeDevice(id).catch((e) => { console.warn(e); return false; }); toast(ok ? 'Removed. New keys sent to your other devices.' : 'You\'re offline. Try again when connected.', { error: !ok }); if (ok) close(); } } }, 'Remove') : null)),
    row('device', 'Add another of my devices', 'Laptop or iPad', () => { close(); inviteScreen('device'); }),
    row('refresh', 'Partner got a new phone', 'Let it back in and re-send your shared history to it', () => { close(); inviteScreen('restore'); }),
    el('div.cap', { text: 'Storage and backup', style: { marginTop: '8px' } }),
    el('div.card', {}, el('div', { text: est ? `${(est.usage / 1048576).toFixed(1)} MB used on this device` : 'Storage size unknown' }), el('div.cap', { text: persisted ? 'Protected from automatic clean-up' : 'Not yet protected from clean-up. Keep Halfway on your home screen and export backups.' }), el('div.cap', { text: 'Deleting the home-screen icon deletes everything on this phone.' })),
    row('download', 'Export encrypted backup', 'A file protected by a passphrase you choose', () => { close(); backupSheet(); }),
    row('refresh', 'Import a backup', null, () => { close(); importSheet(); }),
    el('button.btn.block.ghost.danger', { onclick: async () => { if (await confirm('Reset this phone?', 'Deletes everything Halfway stored on this phone. Your partner keeps their copy.', 'Reset', true)) resetDevice(); } }, 'Reset this phone'),
    el('p.cap.center', { text: 'End-to-end encrypted. The relay sees only scrambled data and deletes it once delivered.' })));
}

function profileSheet(prof) { profileForm('edit', { tz: TZ, sleepFrom: 23, sleepTo: 7, ...prof }); }

function pinInput() { return el('input.input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 6, autocomplete: 'off' }); }
function setPinSheet() {
  const a = pinInput(), b = pinInput();
  sheet('Set a 6-digit PIN', (close) => el('div.stack', el('p.muted', { text: 'Locks Halfway after 5 minutes away. If you forget it, the only fix is resetting this phone and restoring from your partner.' }), a, b,
    el('button.btn.primary.block', { onclick: async () => { if (!/^\d{6}$/.test(a.value) || a.value !== b.value) { toast('Enter the same 6 digits twice', { error: true }); return; } await sync.setPin(a.value); close(); toast('App lock on'); } }, 'Turn on')));
}
function clearPinSheet() {
  sheet('Turn off app lock?', (close) => el('div.stack', el('button.btn.block.danger', { onclick: async () => { await sync.clearPin(); close(); toast('App lock off'); } }, 'Turn off'), el('button.btn.block.ghost', { onclick: close }, 'Cancel')));
}
function backupSheet() {
  const p = el('input.input', { type: 'password', placeholder: 'Passphrase (12+ characters)' });
  sheet('Export backup', (close) => el('div.stack', el('p.muted', { text: 'Save the file to Files or a drive. Without the passphrase nobody can open it, including you.' }), p,
    el('button.btn.primary.block', { onclick: async (ev) => {
      if (p.value.length < 12) { toast('Use at least 12 characters', { error: true }); return; }
      ev.target.disabled = true;
      const blob = await sync.exportBackup(p.value);
      const file = new File([blob], `halfway-${new Date().toISOString().slice(0, 10)}.halfway`, { type: 'application/octet-stream' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const a = el('a', { href: URL.createObjectURL(file), download: file.name }); a.click(); }
      await db.kvSet('lastBackup', Date.now());
      close();
    } }, 'Export')));
}
function importSheet() {
  const f = el('input', { type: 'file', accept: '.halfway,application/octet-stream' });
  const p = el('input.input', { type: 'password', placeholder: 'Passphrase' });
  sheet('Import backup', (close) => el('div.stack', f, p, el('button.btn.primary.block', { onclick: async () => {
    try { const n = await sync.importBackup(f.files[0], p.value); toast(`Restored ${n} items`); close(); go('us'); } catch { toast('Wrong passphrase or not a Halfway backup', { error: true }); }
  } }, 'Import')));
}
async function resetDevice() { sync.disconnect(); await db.clearAll(); location.reload(); }

window.addEventListener('hashchange', () => {
  if (!dock) return;
  const [tab, ...rest] = location.hash.slice(1).split('/');
  const sub = rest.join('/') || undefined;
  if (FEATURES.some((f) => f.id === tab) && (tab !== current?.id || (sub || undefined) !== current?.api?.sub)) go(tab, sub);
});
sync.on('paired', (e) => { if (dock && e.type === 'partner') { haptic(); safetyScreen(); } });
sync.on('item', ({ item, local }) => {
  if (local || item.deleted) return;
  if (item.type === 'tap') sfx.beat();
  else if (['letter', 'photo', 'voice', 'drawing'].includes(item.type) || (item.type === 'field' && /^note\./.test(item.body?.k || ''))) sfx.arrive();
});
sync.on('field', ({ k, local }) => { if (!local && /^note\./.test(k)) sfx.arrive(); });
sync.on('removed', async () => { toast('This device was removed from your space.', { error: true }); });
sync.on('reload', () => current && go(current.id));
sync.on('members', () => { if (sync.needsVerify() && dock) toast('Devices changed. Check your safety code again in Settings.', { ms: 6000 }); });

boot().catch((e) => { console.error(e); frame(el('div.empty', {}, el('p', { text: `Halfway couldn't start: ${e.message}` }))); });
