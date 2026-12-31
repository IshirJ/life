// Halfway app shell: boot, onboarding and pairing, safety code, lock screen, dock, settings.
import * as sync from './core/sync.js';
import * as db from './core/db.js';
import { makeApi, TZ, NICK } from './core/api.js';
import { el, clear, icon, toast, sheet, confirm, haptic, inviteCode, relTime } from './core/ui.js';
import { sfx, reveal, intro, soundOn, setSound, leave } from './core/fx.js';
import * as keep from './core/keep.js';

const FEATURES = [
  { id: 'us', title: 'Us', icon: 'us', load: () => import('./features/us.js') },
  { id: 'draw', title: 'Draw', icon: 'draw', load: () => import('./features/draw.js') },
  { id: 'photos', title: 'Photos', icon: 'photos', load: () => import('./features/photos.js') },
  { id: 'together', title: 'Together', icon: 'together', load: () => import('./features/together.js') },
  { id: 'letters', title: 'Letters', icon: 'letters', load: () => import('./features/letters.js') },
  { id: 'quiz', title: 'Quiz', icon: 'question', hidden: true, load: () => import('./features/quiz.js') },
  { id: 'about', title: 'About', icon: 'heart', hidden: true, load: () => import('./features/about.js') },
  { id: 'plans', title: 'Plans', icon: 'calendar', hidden: true, load: () => import('./features/plans.js') },
];

/** Hidden sections light up the dock tab they live under. */
const PARENT_TAB = { quiz: 'together', plans: 'together', about: 'us' };
const tabOf = (id) => PARENT_TAB[id] || id;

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
  if (busy) { pendingReload = true; showUpdateBar(); return; }
  location.reload();
}
let pendingReload = false;
/** A new version is waiting because you're in the middle of something: offer it, never force it. */
function showUpdateBar() {
  if (document.querySelector('.update-bar')) return;
  const bar = el('div.update-bar.gone', { role: 'status' }, el('span', { text: 'New version ready' }),
    el('button.btn.primary', { onclick: () => location.reload() }, 'Reload'));
  document.body.appendChild(bar);
  requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.remove('gone')));
}
document.addEventListener('visibilitychange', () => {
  document.documentElement.classList.toggle('away', document.visibilityState !== 'visible');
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
/** Replace the whole app with a full-screen step (onboarding, safety code, lock). Anything mounted is torn down
 *  first, so a tab can't keep running (or be re-rendered by a hash change) behind it. */
function frame(...kids) {
  teardown();
  clear(root);
  const s = el('div.screen.full', {}, ...kids);
  root.append(glaze(), s);
  window.scrollTo(0, 0);
  return s;
}
function teardown() {
  goGen++;
  if (current) { current.api._destroy(); try { current.handle?.unmount?.(); } catch {} current = null; }
  dock = null; statusEl = null;
  document.body.classList.remove('has-dock');
}
const glaze = () => el('div.bg-glaze', { 'aria-hidden': 'true' }, el('span.g1'), el('span.g2'), el('span.g3'));
const onEnter = (input, fn) => input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); fn(); } });
/** The name this phone uses for the other one of you (Guppy made the space, so before pairing it is Muffy). */
const other = () => NICK[sync.me()] || NICK.A;
const field = (label, control) => el('label.field', {}, el('span.cap', { text: label }), control);
const backBtn = (onclick) => el('button.icon-btn.onb-back', { onclick, 'aria-label': 'Back' }, icon('back'));

function welcome() {
  const faceBtn = el('button.btn.block.face-btn', { hidden: true, onclick: () => faceRestore(faceBtn) }, icon('lock', 'sm'), 'Sign back in with Face ID');
  frame(
    el('div.welcome', {},
      el('div.welcome-hero', {},
        el('span.welcome-mark', { 'aria-hidden': 'true' }),
        el('h1.welcome-name', { text: 'Halfway' }),
        el('p.welcome-tag', { text: 'A private space for two. Photos and drawings stay on your phones. Everything in between is end-to-end encrypted.' })),
      isIOS && !standalone ? el('div.card.welcome-tip', {},
        el('div.welcome-tip-h', {}, icon('share', 'sm'), el('span', { text: 'Add to your Home Screen first' })),
        el('p', { text: 'In Safari tap Share, then Add to Home Screen, then open Halfway from there. Pairing and notifications only work from the Home Screen, and its storage is separate from Safari\'s.' })) : null,
      el('div.stack', {},
        faceBtn,
        el('button.btn.primary.block', { onclick: () => profileForm('create') }, 'Create our space'),
        el('button.btn.block', { onclick: () => joinForm() }, 'I have a code'))));
  keep.supported().then((ok) => { faceBtn.hidden = !ok; });
}
/** Reinstalled? Face ID brings this phone back as the same device, with no code. */
async function faceRestore(btn) {
  btn.disabled = true;
  try {
    await keep.restore();
    toast(`Welcome back. Your history is on its way from ${other()}'s phone.`, { ms: 5000 });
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
  onEnter(name, () => city.focus()); onEnter(city, () => go.click());
  go.onclick = async () => {
    if (go.disabled) return;
    const prof = { name: name.value.trim().slice(0, 30), city: city.value.trim().slice(0, 40), tz: TZ, sleepFrom: Number(from.value), sleepTo: Number(to.value) };
    if (!prof.name) { toast('Add your name', { error: true }); name.focus(); return; }
    go.disabled = true;
    try {
      if (mode === 'create') { await sync.createSpace(); await sync.setField(`profile.${sync.me()}`, prof); inviteScreen('partner'); }
      else { await sync.setField(`profile.${sync.me()}`, prof); if (sync.needsVerify()) safetyScreen(); else shell(); }
    } catch (e) { toast(e.message, { error: true }); go.disabled = false; }
  };
  frame(el('div.onb', {},
    mode === 'create' ? backBtn(welcome) : mode === 'edit' ? backBtn(shell) : null,
    el('h1.screen-title', { text: mode === 'join' ? 'Almost there' : 'About you' }),
    el('p.onb-lede', { text: `Only ${other()} sees this. It is sent encrypted.` }),
    field('Name', name),
    field('City', city),
    el('div.grid2', {}, field('Usually asleep from', from), field('Until', to)),
    el('p.cap.onb-note', { text: `Time zone: ${TZ}, from this phone.` }),
    go));
}

const isDeviceLimit = (e) => /device limit/i.test(e?.message || '');
const DEVICE_LIMIT_MSG = 'Your space is full (8 devices). Remove old phones in Settings, Devices, then try again.';
async function inviteScreen(type) {
  let code = type === 'partner' ? await sync.currentInvite('partner') : null;
  try { code ||= await sync.createInvite(type); } catch (e) { toast(isDeviceLimit(e) ? DEVICE_LIMIT_MSG : (e.message || 'Could not make a code'), { error: true, ms: 7000 }); return; }
  const who = other();
  const lede = type === 'device' ? 'Open Halfway on your other device, tap "I have a code" and paste this. It works once, for 24 hours.'
    : type === 'restore' ? `Send this code to ${who}'s new phone. It works once, for 24 hours. ${who} opens Halfway from the Home Screen, taps "I have a code" and pastes it.`
      : `Send this code to ${who}. It works once, for 24 hours. ${who} opens Halfway from the Home Screen, taps "I have a code" and pastes it.`;
  const off = sync.on('paired', () => { off(); haptic(); sfx.done(); if (type === 'partner') safetyScreen(); else { toast(type === 'restore' ? `${who}'s phone is back in. Sending your history.` : 'Device added', { ms: 5000 }); shell(); } });
  const leaveTo = () => { off(); shell(); };
  const copied = (btn) => { btn.replaceChildren(icon('check', 'sm'), 'Copied'); btn.classList.add('done'); haptic(); clearTimeout(btn._t); btn._t = setTimeout(() => { btn.replaceChildren('Copy'); btn.classList.remove('done'); }, 1800); };
  const copyBtn = el('button.btn', { onclick: async () => {
    try { await navigator.clipboard.writeText(code); copied(copyBtn); } catch { toast('Couldn\'t copy. Press and hold the code to select it.', { error: true }); }
  } }, 'Copy');
  const shareText = `Our Halfway code: ${code}\nOpen Halfway from your home screen and tap "I have a code".`;
  frame(el('div.onb', {},
    type !== 'partner' ? backBtn(leaveTo) : null,
    el('h1.screen-title', { text: type === 'partner' ? `Invite ${who}` : type === 'restore' ? `${who}'s new phone` : 'Add a device' }),
    el('p.onb-lede', { text: lede }),
    el('div.card.raised.code-card', {}, inviteCode(code)),
    el('div.grid2', {},
      copyBtn,
      el('button.btn', { onclick: () => { if (navigator.share) navigator.share({ text: shareText }).catch(() => {}); else copyBtn.click(); } }, icon('share', 'sm'), 'Share')),
    el('div.onb-wait', { role: 'status' }, el('span.dot.on'), el('span', { text: type === 'device' ? 'Waiting for your other device…' : `Waiting for ${who} to enter it…` })),
    el('button.btn.block', { onclick: leaveTo }, type === 'partner' ? 'Start using Halfway' : 'Done'),
    type === 'partner' ? el('p.cap.onb-note', { text: `You can use the app now. When ${who} enters the code, your phones pair the next time Halfway is open, and everything you made so far is sent over.` }) : null));
}

/** Codes arrive pasted from Messages with stray spaces, lower case or lost dashes: put them back in shape. */
export function normalizeCode(raw) {
  const t = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.length === 22 && t.startsWith('HW')) return `HW-${t.slice(2, 8)}-${t.slice(8, 15)}-${t.slice(15)}`;
  return String(raw || '').trim().toUpperCase();
}
const CODE_RE = /^HW-[A-Z2-7]{6}-[A-Z2-7]{7}-[A-Z2-7]{7}$/;
function joinForm() {
  const input = el('input.input.code-input', { placeholder: 'HW-XXXXXX-XXXXXXX-XXXXXXX', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: false, enterkeyhint: 'go', 'aria-label': 'Code', 'aria-describedby': 'join-err' });
  const err = el('p.onb-err', { id: 'join-err', role: 'alert' });
  const go = el('button.btn.primary.block', {}, 'Join');
  const bad = (msg) => { err.textContent = msg; input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad'); input.setAttribute('aria-invalid', 'true'); };
  input.addEventListener('input', () => { if (err.textContent) { err.textContent = ''; input.classList.remove('bad'); input.removeAttribute('aria-invalid'); } });
  input.addEventListener('blur', () => { const n = normalizeCode(input.value); if (n !== input.value && CODE_RE.test(n)) input.value = n; });
  onEnter(input, () => go.click());
  go.onclick = async () => {
    if (go.disabled) return;
    const code = normalizeCode(input.value);
    if (!code) { bad('Paste the code first.'); input.focus(); return; }
    if (!CODE_RE.test(code)) { bad('That doesn\'t look like a Halfway code. It starts with HW- and has three groups.'); return; }
    input.value = code;
    go.disabled = true;
    try { await sync.joinWithCode(code); waitForApproval(); } catch (e) {
      bad(isDeviceLimit(e) ? 'This space is full (8 devices). Old phones need removing in Settings, Devices first.' : e.status === 404 ? 'That code isn\'t valid or has expired. Ask for a new one.' : e.status === 429 ? 'Too many tries. Wait an hour.' : !navigator.onLine ? 'You\'re offline. Connect and try again.' : (e.message || 'Could not join'));
      go.disabled = false;
    }
  };
  frame(el('div.onb', {},
    backBtn(welcome),
    el('h1.screen-title', { text: 'Enter your code' }),
    el('p.onb-lede', { text: 'Paste the code you were sent.' }),
    input, err, go));
}

let waitGen = 0;
async function waitForApproval() {
  const gen = ++waitGen;
  const note = el('p.welcome-tag', { role: 'status', text: 'The other phone is checking the code. Open Halfway there if this takes more than a minute.' });
  frame(el('div.onb-hero', {},
    el('span.welcome-mark.beating', { 'aria-hidden': 'true' }),
    el('h1.onb-hero-title', { text: 'Connecting you' }),
    note,
    el('button.btn.ghost', { onclick: async () => { waitGen++; await db.kvDel('joining'); joinForm(); } }, 'Use a different code')));
  for (;;) {
    if (gen !== waitGen) return;
    try {
      const r = await sync.pollJoin();
      if (gen !== waitGen) return;
      if (r.state === 'approved') {
        // A replacement phone gets its profile back with the history: give it a moment before asking again.
        let prof = await sync.field(`profile.${sync.me()}`);
        for (let i = 0; !prof && i < 20; i++) { await new Promise((ok) => setTimeout(ok, 750)); prof = await sync.field(`profile.${sync.me()}`); }
        if (!prof) return profileForm('join');
        return start();
      }
      if (gen !== waitGen) return;
      if (r.state === 'denied' || r.state === 'none') { toast('The code was refused. Ask for a new one.', { error: true }); return welcome(); }
      note.textContent = 'The other phone is checking the code. Open Halfway there if this takes more than a minute.';
    } catch (e) {
      if (gen !== waitGen) return;
      if (/verified|mismatch/.test(e.message)) { toast(e.message, { error: true }); await db.kvDel('joining'); return welcome(); }
      if (!navigator.onLine || e instanceof TypeError) note.textContent = 'You\'re offline. This carries on when you\'re back.';
    }
    await new Promise((r) => setTimeout(r, 3000));
  }
}

async function safetyScreen() {
  const partnerHere = Object.values(sync.S.session.members).some((m) => m.person !== sync.me());
  if (!partnerHere) return shell();
  const words = await sync.safetyWords();
  frame(el('div.onb', {},
    el('h1.screen-title', { text: 'Check your safety code' }),
    el('p.onb-lede', { text: `Get on a call with ${other()} and read these 8 words to each other. If they match on both phones, nobody got in between you.` }),
    el('div.card.raised', {}, el('div.words', {}, words.map((w, i) => el('div.word', {}, el('span.word-n', { text: String(i + 1) }), el('span.word-t', { text: w }))))),
    el('button.btn.primary.block', { onclick: async (e) => { e.currentTarget.disabled = true; await sync.markVerified(); haptic(); sfx.done(); shell(); } }, 'They match'),
    el('button.btn.block.danger', { onclick: () => sheet('The words don\'t match', (close) => el('div.stack',
      el('p.muted', { text: `Don't send anything private until you've sorted it out. Check you both have the newest version (close and reopen Halfway), then compare again. Nothing is deleted.` }),
      el('button.btn.block.ghost', { onclick: close }, 'Back'))) }, 'They don\'t match'),
    el('button.btn.ghost.block', { onclick: shell }, 'Later')));
}

// ---------- lock ----------
/** PIN pad. Wrong PINs shake and say so in place (a toast would cover the keys). After 5 wrong tries sync.js
 *  makes you wait (30 s, doubling, up to an hour): the pad greys out and counts down, and the wait survives a reload. */
async function lockScreen() {
  document.querySelectorAll('.sheet, .sheet-gone, .scrim, .toast, .update-bar').forEach((n) => n.remove());
  let pin = '', busy = false, waitTimer = null;
  const dots = el('div.lock-dots', { 'aria-hidden': 'true' });
  const msg = el('p.lock-msg', { role: 'status', 'aria-live': 'polite' });
  const draw = () => { clear(dots); for (let i = 0; i < 6; i++) dots.appendChild(el(`span.dot${i < pin.length ? '.on' : ''}`)); };
  const say = (t, err = false) => { msg.textContent = t; msg.classList.toggle('err', err); };
  const startWait = (until) => {
    clearInterval(waitTimer);
    pad.classList.add('wait');
    const tick = () => {
      const left = Math.ceil((until - Date.now()) / 1000);
      if (left <= 0 || !pad.isConnected) { clearInterval(waitTimer); pad.classList.remove('wait'); if (pad.isConnected) say(''); return; }
      say(`Too many tries. Try again in ${left >= 60 ? `${Math.ceil(left / 60)} min` : `${left} s`}.`, true);
    };
    tick(); waitTimer = setInterval(tick, 1000);
  };
  const press = async (d) => {
    if (busy || pad.classList.contains('wait')) return;
    if (d === 'del') pin = pin.slice(0, -1); else if (pin.length < 6) pin += d;
    if (msg.classList.contains('err')) say('');
    draw();
    if (pin.length < 6) return;
    busy = true; say('Checking…');
    try { await sync.unlock(pin); clearInterval(waitTimer); haptic(); start(); }
    catch (e) {
      pin = ''; draw(); busy = false;
      dots.classList.remove('shake'); void dots.offsetWidth; dots.classList.add('shake');
      if (e.wait) { startWait(Date.now() + e.wait); return; }
      const f = await db.kvGet('pinFails').catch(() => null);
      if (f?.until > Date.now()) startWait(f.until);
      else say(f?.n >= 3 ? `Wrong PIN. ${5 - f.n} ${5 - f.n === 1 ? 'try' : 'tries'} before a wait.` : 'Wrong PIN', true);
      if (!(f?.until > Date.now())) toast('Wrong PIN', { error: true, ms: 2500 }); // also below the keys (it never covers them: no dock here)
    }
  };
  const pad = el('div.lock-pad', {},
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((d) => d ? el(`button.icon-btn.lock-key${d === 'del' ? '.plain' : ''}`, { onclick: () => press(d), 'aria-label': d === 'del' ? 'Delete' : d }, d === 'del' ? icon('back') : d) : el('span')));
  draw();
  frame(el('div.onb-hero.lock', {}, el('span.welcome-mark.small', { 'aria-hidden': 'true' }), el('h1.onb-hero-title', { text: 'Enter your PIN' }), dots, msg, pad));
  const onKey = (e) => { if (!pad.isConnected) { removeEventListener('keydown', onKey); return; } if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); };
  addEventListener('keydown', onKey);
  const f = await db.kvGet('pinFails').catch(() => null);
  if (f?.until > Date.now()) startWait(f.until);
}
let hiddenAt = 0;
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'hidden') hiddenAt = Date.now();
  else if (hiddenAt && Date.now() - hiddenAt > 5 * 60_000 && !sync.isLocked() && (await db.kvGet('lock'))) { await sync.lockNow(); lockScreen(); }
});

/** Travelling: keep my shared time zone current so both clocks and the calendar stay right. */
async function syncZone() {
  const k = `profile.${sync.me()}`;
  const prof = await sync.field(k);
  if (prof && typeof prof === 'object' && prof.tz !== TZ) await sync.setField(k, { ...prof, tz: TZ });
}

// ---------- Face ID sign-in ----------
async function enableKeep() {
  try {
    await keep.enable(sync.me() === 'A' ? 'Guppy' : 'Muffy');
    toast('Face ID sign-in is on. Re-adding the app keeps you signed in.', { ms: 5000 });
    publishKeep().catch(() => {});
    haptic(); sfx.done();
    return true;
  } catch (e) {
    if (e?.name !== 'NotAllowedError' && e?.name !== 'AbortError') toast(e.message || 'Could not turn it on', { error: true, ms: 6000 });
    return false;
  }
}
/** Share whether this phone can come back without a code, so the other phone can see it (keep.A / keep.B). */
async function publishKeep() {
  if (!sync.isPaired?.()) return;
  const v = { on: await keep.enabled(), sup: await keep.supported() };
  const k = `keep.${sync.me()}`;
  const cur = await sync.field(k);
  if (!cur || cur.on !== v.on || cur.sup !== v.sup) await sync.setField(k, v);
}
/** Once paired, ask (at most once a day) until it's on. */
async function offerKeep() {
  if (!dock || !sync.isPaired?.() || !(await keep.supported()) || (await keep.enabled())) return;
  if (!dock || document.querySelector('.sheet')) return; // never stack on top of something you opened
  try { const t = localStorage.getItem('hw.keepAsk'); if (t && Date.now() - Number(t) < 86400_000) return; localStorage.setItem('hw.keepAsk', String(Date.now())); } catch {}
  sheet('Stay signed in', (close) => el('div.stack',
    el('p.keep-lede', { text: 'Turn on Face ID sign-in so deleting and re-adding Halfway never logs you out or needs a new code.' }),
    el('p.meta', { text: 'It uses a passkey saved in your iCloud Keychain. The copy of your keys on our relay is locked with it and useless without your face.' }),
    el('button.btn.primary.block', { onclick: async (e) => { const b = e.currentTarget; b.disabled = true; if (await enableKeep()) close(); else b.disabled = false; } }, 'Turn on Face ID sign-in'),
    el('button.btn.block.ghost', { onclick: () => close() }, 'Later')));
}

// ---------- shell ----------
let dock = null;
let statusEl = null;
async function shell() {
  teardown();
  clear(root);
  const main = el('main', { id: 'main' });
  statusEl = el('div.status-strip.gone', { role: 'status', 'aria-live': 'polite' });
  const tabs = FEATURES.filter((f) => !f.hidden);
  const ind = el('span.dock-ind', { 'aria-hidden': 'true' });
  dock = el('nav.dock.arrive', { 'aria-label': 'Sections' }, ind, tabs.map((f) => el('button', { dataset: { id: f.id }, onclick: () => { if (dockDragged) { dockDragged = false; return; } if (current?.id === f.id) { if (current.api?.sub) go(f.id); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; } go(f.id, undefined, dirTo(f.id)); }, 'aria-label': f.title }, icon(f.icon), el('span', { text: f.title }))));
  root.append(glaze(), statusEl, main, dock);
  document.body.classList.add('has-dock');
  setTimeout(() => dock?.classList.remove('arrive'), 700);
  const off = sync.on('status', showStatus);
  const strip = statusEl;
  const offWatch = setInterval(() => { if (!strip.isConnected) { off(); clearInterval(offWatch); } }, 5000);
  showStatus(sync.S.status, true);
  enableSwipe(main, tabs);
  enableDockDrag();
  const [tab, ...rest] = (location.hash.slice(1) || 'us').split('/');
  const sub = rest.join('/') || undefined;
  const p = FEATURES.some((f) => f.id === tab) ? go(tab, sub) : go('us');
  intro();
  await p;
  setTimeout(() => offerKeep().catch(() => {}), 2500);
  setTimeout(() => publishKeep().catch(() => {}), 4000);
  syncZone().catch(() => {});
}

/** Connection state as a small glass pill floating over the top of the page: it never moves the layout.
 *  Short blips (the first second of every open, a quick reconnect) don't show at all. */
let statusTimer = null, statusShown = false;
function showStatus(s, first = false) {
  const strip = statusEl;
  if (!strip) return;
  clearTimeout(statusTimer);
  if (navigator.onLine === false) s = 'offline'; // the socket can take a while to notice; the phone already knows
  if (s === 'online') {
    if (statusShown) {
      clear(strip).append(el('span.dot.on'), el('span', { text: 'Back online' }));
      statusTimer = setTimeout(() => { strip.classList.add('gone'); statusShown = false; }, 1400);
    } else strip.classList.add('gone');
    return;
  }
  statusTimer = setTimeout(() => {
    clear(strip).append(el(`span.dot${s === 'connecting' ? '.sleep' : ''}`), el('span', { text: s === 'connecting' ? 'Connecting…' : 'Offline. Changes send when you\'re back.' }));
    strip.classList.remove('gone'); statusShown = true;
  }, first || s === 'connecting' ? 2500 : 900);
}

// The phone dropping its connection shows the pill within a second, whatever the socket is doing.
window.addEventListener('offline', () => showStatus('offline'));
window.addEventListener('online', () => showStatus(sync.S.status === 'online' ? 'online' : 'connecting'));

/** Which way a tab switch slides: forward (to the right in the dock) enters from the right. */
function dirTo(id) {
  const tabs = FEATURES.filter((f) => !f.hidden).map((f) => f.id);
  const a = tabs.indexOf(tabOf(current?.id)), b = tabs.indexOf(id);
  return a < 0 || b < 0 || a === b ? undefined : b > a ? 'left' : 'right';
}

/** Drag a finger along the dock: the glass pill follows it 1:1, and letting go opens that tab. */
let dockDragged = false;
function enableDockDrag() {
  const d = dock;
  let sx = 0, on = false, moved = false, last = null, raf = 0, px = 0;
  const btns = () => [...d.querySelectorAll('button')];
  const under = (x) => btns().find((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right; });
  const paint = () => {
    raf = 0;
    const ind = d.querySelector('.dock-ind');
    const b = under(px) || last;
    if (!ind || !b) return;
    const dr = d.getBoundingClientRect(), w = b.offsetWidth;
    ind.style.width = `${w}px`;
    ind.style.transform = `translateX(${Math.max(6, Math.min(dr.width - w - 6, px - dr.left - w / 2))}px)`;
  };
  d.addEventListener('pointerdown', (e) => { on = true; moved = false; sx = e.clientX; last = null; }, { passive: true });
  d.addEventListener('pointermove', (e) => {
    if (!on) return;
    if (!moved && Math.abs(e.clientX - sx) < 8) return;
    moved = true;
    d.classList.add('dragging');
    px = e.clientX;
    raf ||= requestAnimationFrame(paint);
    const b = under(e.clientX);
    if (b && b !== last) { last = b; haptic(); sfx.tick(); for (const x of btns()) x.classList.toggle('on', x === b); }
  }, { passive: true });
  const end = () => {
    if (!on) return;
    on = false;
    d.classList.remove('dragging');
    if (moved && last) {
      dockDragged = true; setTimeout(() => { dockDragged = false; }, 400);
      if (last.dataset.id !== current?.id) go(last.dataset.id, undefined, dirTo(last.dataset.id));
      else moveIndicator(current.id);
    } else if (moved && current) moveIndicator(current.id);
  };
  d.addEventListener('pointerup', end);
  d.addEventListener('pointercancel', () => { on && moved && current && (d.classList.remove('dragging'), moveIndicator(current.id)); on = false; for (const x of btns()) x.classList.toggle('on', x.dataset.id === tabOf(current?.id)); });
}

/** Slide the dock's pill to the active tab (drag = -1..1 follows a swipe in progress). */
function moveIndicator(id, drag = 0) {
  if (!dock) return;
  id = id && tabOf(id);
  const btn = id && dock.querySelector(`button[data-id="${id}"]`);
  const ind = dock.querySelector('.dock-ind');
  if (!ind) return;
  if (!btn) { ind.style.opacity = '0'; return; }
  ind.style.opacity = '1';
  ind.style.width = `${btn.offsetWidth}px`;
  ind.style.transform = `translateX(${btn.offsetLeft + drag * btn.offsetWidth}px)`;
}
window.addEventListener('resize', () => current && moveIndicator(current.id));

/** Swipe left/right anywhere on a screen to move between tabs (not on canvases, inputs, sliders or sheets).
 *  The page follows the finger; letting go past a third of a swipe (or flicking) switches, else it springs back. */
function enableSwipe(main, tabs) {
  let sx = 0, sy = 0, active = false, locked = null, t0 = 0, lastDx = 0;
  const ignore = (t) => !!t.closest('canvas, input, textarea, select, .seg, .no-swipe, [data-noswipe], .sheet, .heart-btn, .ttt, .quiz-input');
  main.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || ignore(e.target)) return;
    sx = e.clientX; sy = e.clientY; active = true; locked = null; t0 = Date.now(); lastDx = 0;
  }, { passive: true });
  main.addEventListener('pointermove', (e) => {
    if (!active) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (locked === null && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) locked = Math.abs(dx) > Math.abs(dy) * 1.4 ? 'x' : 'y';
    if (locked !== 'x') return;
    lastDx = dx;
    const i = tabs.findIndex((f) => f.id === current?.id);
    const scr = main.firstChild;
    if (scr && i >= 0) {
      const edge = (dx > 0 && i === 0) || (dx < 0 && i === tabs.length - 1);
      scr.style.transition = 'none';
      scr.style.transform = `translateX(${edge ? dx * 0.2 : dx * 0.6}px)`;
      scr.style.opacity = String(1 - Math.min(0.4, Math.abs(dx) / 800));
      moveIndicator(current.id, edge ? 0 : Math.max(-1, Math.min(1, -dx / 320)));
    }
  }, { passive: true });
  const end = (e) => {
    if (!active) return;
    active = false;
    const scr = main.firstChild;
    const dx = e.type === 'pointercancel' ? lastDx : (e.clientX ?? sx) - sx;
    const i = tabs.findIndex((f) => f.id === current?.id);
    const fast = Math.abs(dx) > 40 && Date.now() - t0 < 300;
    if (locked === 'x' && i >= 0 && (Math.abs(dx) > 90 || fast)) {
      const j = dx < 0 ? i + 1 : i - 1;
      if (j >= 0 && j < tabs.length) { sfx.swish(); go(tabs[j].id, undefined, dx < 0 ? 'left' : 'right', Math.max(48, Math.min(160, Math.abs(dx) * 0.6))); return; }
    }
    if (scr && locked === 'x') { scr.style.transition = 'transform 320ms var(--spring), opacity 220ms'; scr.style.transform = ''; scr.style.opacity = ''; setTimeout(() => { if (scr.style.transform === '') scr.style.transition = ''; }, 340); }
    if (current) moveIndicator(current.id);
  };
  main.addEventListener('pointerup', end);
  main.addEventListener('pointercancel', end);
}

let goGen = 0;
async function go(id, sub, dir, from) {
  const f = FEATURES.find((x) => x.id === id);
  const mainEl = document.getElementById('main');
  if (!f || !dock || !mainEl) return;
  const gen = ++goGen;
  // Pushed screens (calendar, quiz, about) go back to whichever tab opened them.
  if (f.hidden && current && !FEATURES.find((x) => x.id === current.id)?.hidden) { try { sessionStorage.setItem('hw.from', current.id); } catch {} }
  if (current) { current.api._destroy(); try { current.handle?.unmount?.(); } catch {} current = null; }
  const tab = tabOf(id);
  for (const b of dock.querySelectorAll('button')) { b.classList.toggle('on', b.dataset.id === tab); if (b.dataset.id === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }
  moveIndicator(tab);
  history.replaceState(null, '', `#${id}${sub ? `/${sub}` : ''}`);
  const main = clear(mainEl);
  const screen = el(`div.screen${dir ? `.enter-${dir}` : ''}`);
  if (from) screen.style.setProperty('--enter-from', `${Math.round(from)}px`);
  main.appendChild(screen);
  window.scrollTo(0, 0);
  const api = makeApi((tab, s) => go(tab, s, dirTo(tab)));
  api.openSettings = openSettings;
  api.sub = sub;
  api.sfx = sfx;
  api.signin = { enable: async () => { const ok = await enableKeep(); return ok; }, supported: () => keep.supported(), enabled: () => keep.enabled() };
  await api._loadProfiles();
  if (gen !== goGen) { api._destroy(); return; }
  try {
    const mod = (await f.load()).default;
    if (gen !== goGen) { api._destroy(); return; }
    const handle = await mod.mount(screen, api);
    // A newer tab switch won while this one was loading: tear this one down instead of leaking it.
    if (gen !== goGen) { api._destroy(); try { handle?.unmount?.(); } catch {} return; }
    current = { id, api, handle };
  } catch (e) {
    console.error(e);
    if (gen !== goGen) { api._destroy(); return; }
    screen.appendChild(el('div.empty', {}, icon('sparkle'), el('p', { text: `${f.title} couldn't open. Close Halfway and open it again.` })));
    current = { id, api };
  }
  setTimeout(() => reveal(screen), 60);
  setTimeout(() => reveal(screen), 600); // content that paints after async reads
}

// ---------- settings ----------
/** Settings: grouped rows. Switches flip in place (the sheet stays open); anything that needs its own
 *  screen or sheet opens on top and updates the row when it's done. */
async function openSettings() {
  if (document.querySelector('.sheet[aria-label="Settings"]')) return;
  const me = sync.me();
  const prof = (await sync.field(`profile.${me}`)) || {};
  const est = await navigator.storage?.estimate?.().catch(() => null);
  const persisted = await navigator.storage?.persisted?.().catch(() => false);
  const lastBackup = await db.kvGet('lastBackup').catch(() => null);
  const keepSup = await keep.supported();
  let keepOn = await keep.enabled();
  let lock = !!(await db.kvGet('lock'));
  const chev = () => { const c = icon('back', 'sm'); c.classList.add('flip', 'set-chev'); return c; };
  const sw = (on) => el(`span.switch${on ? '.on' : ''}`, { 'aria-hidden': 'true' });
  const row = (ic, title, sub, onclick, tail = chev()) => {
    const cap = sub ? el('span.cap', { text: sub }) : null;
    const b = el('button.set-row', { onclick }, icon(ic), el('span.set-main', {}, el('span.set-t', { text: title }), cap), tail);
    b.setSub = (t) => { if (cap) cap.textContent = t; };
    return b;
  };
  const toggleRow = (ic, title, sub, on, onclick) => {
    const s = sw(on);
    const b = row(ic, title, sub, onclick, s);
    b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!on));
    b.setOn = (v) => { s.classList.toggle('on', !!v); b.setAttribute('aria-checked', String(!!v)); };
    return b;
  };
  const hh = (h) => `${String(h).padStart(2, '0')}:00`;
  const fmt = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

  // notifications
  const notifState = () => typeof Notification === 'undefined' ? 'none' : Notification.permission;
  const notifSub = (st) => st === 'none' ? 'Open Halfway from your Home Screen to turn these on' : st === 'granted' ? `On. You'll hear when ${other()} sends something.` : st === 'denied' ? 'Blocked. Allow them in iOS Settings, Notifications, Halfway.' : 'Off';
  const notif = toggleRow('bell', 'Notifications', notifSub(notifState()), notifState() === 'granted', async () => {
    const st = notifState();
    if (st === 'none' || st === 'denied') { toast(notifSub(st), { ms: 5000 }); return; }
    notif.disabled = true;
    try { await sync.enablePush(); notif.setOn(true); notif.setSub(notifSub('granted')); haptic(); if (st === 'granted') toast('Notifications are on'); }
    catch (e) { notif.setSub(notifSub(notifState())); toast(e.message || 'Could not turn them on', { error: true }); }
    finally { notif.disabled = false; }
  });
  const sound = toggleRow('play', 'Sounds', null, soundOn(), () => { setSound(!soundOn()); sound.setOn(soundOn()); haptic(); if (soundOn()) sfx.done(); });
  const keepRow = keepSup ? toggleRow('key', 'Face ID sign-in', keepOn ? 'On. Deleting and re-adding the app keeps you signed in.' : 'Off. Turn on so re-adding the app never needs a code.', keepOn, async () => {
    if (keepOn) { toast('Face ID sign-in is on for this phone'); return; }
    keepRow.disabled = true;
    if (await enableKeep()) { keepOn = true; keepRow.setOn(true); keepRow.setSub('On. Deleting and re-adding the app keeps you signed in.'); }
    keepRow.disabled = false;
  }) : null;
  const lockSub = (on) => on ? 'On. 6-digit PIN, locks after 5 minutes away.' : 'Off';
  const lockRow = toggleRow('lock', 'App lock', lockSub(lock), lock, () => {
    const done = (on) => { lock = on; lockRow.setOn(on); lockRow.setSub(lockSub(on)); closeSettings(); }; // the app changed how it opens: back to the page
    if (lock) clearPinSheet(() => done(false)); else setPinSheet(() => done(true));
  });

  const devGroup = el('div.set-group');
  /** "Added 3 Jan · seen 2 h ago": dead phones from past wipes stand out (14+ days unseen) so they can be removed. */
  const seenText = (id, m) => {
    const added = `Added ${fmt(m.added || Date.now())}`;
    if (id === sync.S.session.dev) return `${added} · in use now`;
    const t = sync.S.seen?.[id];
    if (!Number.isFinite(t)) return `${added} · not seen recently`;
    if (Date.now() - t > 14 * 86400_000) return `${added} · last seen ${fmt(t)} · Probably an old phone`;
    return `${added} · seen ${relTime(t)}`;
  };
  const renderDevices = () => {
    clear(devGroup);
    for (const [id, m] of Object.entries(sync.S.session.members)) {
      const r = el('div.card.row', { dataset: { key: id } }, icon('device'),
        el('span.set-main', {}, el('span.set-t', { text: `${m.person === me ? 'Yours' : `${other()}'s`}${id === sync.S.session.dev ? ' · this device' : ''}` }), el('span.cap', { text: seenText(id, m) })),
        id !== sync.S.session.dev ? el('button.btn.sm.danger', { 'aria-label': `Remove ${m.person === me ? 'your' : `${other()}'s`} device`, onclick: async (e) => {
          const b = e.currentTarget;
          if (!(await confirm('Remove this device?', 'It will stop receiving anything. Use this for a lost phone.', 'Remove', true))) return;
          b.disabled = true;
          const ok = await sync.removeDevice(id).catch((err) => { console.warn(err); return false; });
          toast(ok ? 'Removed. New keys sent to your other devices.' : 'You\'re offline. Try again when connected.', { error: !ok });
          if (ok) { await leave(r); r.remove(); closeSettings(); } else b.disabled = false;
        } }, 'Remove') : null);
      devGroup.appendChild(r);
    }
    devGroup.append(
      row('plus', 'Add another of my devices', 'Laptop or iPad', () => { closeAll(); inviteScreen('device'); }),
      row('refresh', `${other()} got a new phone`, 'Let it back in and re-send your shared history', () => { closeAll(); inviteScreen('restore'); }));
  };
  renderDevices();

  const used = est?.usage ? est.usage / 1048576 : null;
  const meter = est?.quota ? el('span.set-meter', { 'aria-hidden': 'true' }, el('span', { style: { transform: `scaleX(${Math.max(0.01, Math.min(1, est.usage / est.quota))})` } })) : null;
  let closeSettings = () => {};
  const closeAll = () => { document.querySelectorAll('.sheet').length && closeSettings(); };
  const s = sheet('Settings', (close) => { closeSettings = close; return el('div.stack.set', {},
    el('div.set-group', {},
      row('us', NICK[me === 'A' ? 'B' : 'A'], `${prof.city || 'No city yet'} · asleep ${hh(prof.sleepFrom ?? 23)} to ${hh(prof.sleepTo ?? 7)}`, () => { close(); profileSheet(prof); }),
      notif, sound, keepRow, lockRow,
      row('shield', 'Safety code', sync.needsVerify() ? 'Not checked yet' : 'Checked', () => { close(); safetyScreen(); })),
    el('h3.set-label', { text: 'Devices' }),
    devGroup,
    el('h3.set-label', { text: 'Storage and backup' }),
    el('div.set-group', {},
      el('div.set-info', {},
        el('span.set-t', { text: used != null ? `${used < 10 ? used.toFixed(1) : Math.round(used)} MB used on this phone` : 'Storage size unknown' }),
        meter,
        el('span.cap', { text: persisted ? 'Protected from automatic clean-up.' : 'Not yet protected from clean-up. Keep Halfway on your Home Screen and export backups.' }),
        el('span.cap', { text: 'Deleting the Home Screen icon deletes everything on this phone.' })),
      row('download', 'Export encrypted backup', lastBackup ? `Last one ${fmt(lastBackup)}` : 'No backup yet. A file locked with a passphrase you choose.', () => backupSheet(() => backupRowSub())),
      row('refresh', 'Import a backup', null, () => importSheet(close))),
    el('button.btn.block.ghost.danger', { onclick: async () => { if (await confirm('Reset this phone?', `Deletes everything Halfway stored on this phone. ${other()} keeps a copy.`, 'Reset', true)) resetDevice(); } }, 'Reset this phone'),
    el('p.cap.center', { text: 'End-to-end encrypted. The relay sees only scrambled data and deletes it once delivered.' })); });
  const backupRowSub = async () => { const t = await db.kvGet('lastBackup'); const r = [...s.root.querySelectorAll('.set-row')].find((n) => n.textContent.startsWith('Export')); r?.setSub?.(`Last one ${fmt(t)}`); };
}

function profileSheet(prof) { profileForm('edit', { tz: TZ, sleepFrom: 23, sleepTo: 7, ...prof }); }

function pinInput(placeholder) { return el('input.input', { type: 'password', inputmode: 'numeric', pattern: '[0-9]*', maxlength: 6, autocomplete: 'off', enterkeyhint: 'done', placeholder, 'aria-label': placeholder }); }
function setPinSheet(onDone) {
  const a = pinInput('6 digits'), b = pinInput('Same 6 digits again');
  const err = el('p.onb-err', { role: 'alert' });
  const go = el('button.btn.primary.block', {}, 'Turn on');
  for (const x of [a, b]) x.addEventListener('input', () => { x.value = x.value.replace(/\D/g, '').slice(0, 6); err.textContent = ''; });
  onEnter(a, () => b.focus()); onEnter(b, () => go.click());
  const { close } = sheet('Set a 6-digit PIN', el('div.stack', el('p.muted', { text: `Locks Halfway after 5 minutes away. If you forget it, the only fix is resetting this phone and restoring from ${other()}.` }), a, b, err, go));
  go.onclick = async () => {
    if (go.disabled) return;
    if (!/^\d{6}$/.test(a.value)) { err.textContent = 'Use exactly 6 digits.'; a.focus(); return; }
    if (a.value !== b.value) { err.textContent = 'The two PINs don\'t match.'; b.focus(); return; }
    go.disabled = true; go.textContent = 'Turning on…';
    try { await sync.setPin(a.value); close(); toast('App lock on'); haptic(); onDone?.(); }
    catch (e) { err.textContent = e.message || 'Could not set the PIN'; go.disabled = false; go.textContent = 'Turn on'; }
  };
}
function clearPinSheet(onDone) {
  sheet('Turn off app lock?', (close) => el('div.stack', el('p.muted', { text: 'Halfway will open without a PIN.' }),
    el('button.btn.block.danger', { onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await sync.clearPin(); close(); toast('App lock off'); onDone?.(); } catch (er) { toast(er.message || 'Could not turn it off', { error: true }); b.disabled = false; } } }, 'Turn off'),
    el('button.btn.block.ghost', { onclick: close }, 'Cancel')));
}
function backupSheet(onDone) {
  const p = el('input.input', { type: 'password', placeholder: 'Passphrase (12+ characters)', 'aria-label': 'Passphrase', autocomplete: 'new-password' });
  const p2 = el('input.input', { type: 'password', placeholder: 'Same passphrase again', 'aria-label': 'Same passphrase again', autocomplete: 'new-password' });
  const err = el('p.onb-err', { role: 'alert' });
  const go = el('button.btn.primary.block', {}, 'Export');
  for (const x of [p, p2]) x.addEventListener('input', () => { err.textContent = ''; });
  onEnter(p, () => p2.focus()); onEnter(p2, () => go.click());
  const { close } = sheet('Export backup', el('div.stack', el('p.muted', { text: 'Save the file to Files or a drive. Without the passphrase nobody can open it, including you.' }), p, p2, err, go));
  go.onclick = async () => {
    if (go.disabled) return;
    if (p.value.length < 12) { err.textContent = 'Use at least 12 characters.'; p.focus(); return; }
    if (p.value !== p2.value) { err.textContent = 'The two passphrases don\'t match.'; p2.focus(); return; }
    go.disabled = true; go.textContent = 'Locking it up…';
    try {
      const blob = await sync.exportBackup(p.value);
      const file = new File([blob], `halfway-${new Date().toISOString().slice(0, 10)}.halfway`, { type: 'application/octet-stream' });
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
      else { const u = URL.createObjectURL(file); const a = el('a', { href: u, download: file.name }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 10_000); }
      await db.kvSet('lastBackup', Date.now());
      close(); toast('Backup saved'); onDone?.();
    } catch (e) { err.textContent = e.message || 'Could not make the backup'; go.disabled = false; go.textContent = 'Export'; }
  };
}
function importSheet(closeSettings) {
  const f = el('input', { type: 'file', accept: '.halfway,application/octet-stream', 'aria-label': 'Backup file' });
  const p = el('input.input', { type: 'password', placeholder: 'Passphrase', 'aria-label': 'Passphrase', autocomplete: 'current-password' });
  const err = el('p.onb-err', { role: 'alert' });
  const go = el('button.btn.primary.block', {}, 'Import');
  f.addEventListener('change', () => { err.textContent = ''; });
  p.addEventListener('input', () => { err.textContent = ''; });
  onEnter(p, () => go.click());
  const { close } = sheet('Import a backup', el('div.stack', el('p.muted', { text: 'Choose your .halfway file and type its passphrase.' }), f, p, err, go));
  go.onclick = async () => {
    if (go.disabled) return;
    if (!f.files?.[0]) { err.textContent = 'Choose the backup file first.'; return; }
    if (!p.value) { err.textContent = 'Type the passphrase.'; p.focus(); return; }
    go.disabled = true; go.textContent = 'Opening…';
    try { const n = await sync.importBackup(f.files[0], p.value); close(); closeSettings?.(); toast(`Restored ${n} items`); go_(current?.id || 'us'); }
    catch { err.textContent = 'Wrong passphrase or not a Halfway backup.'; go.disabled = false; go.textContent = 'Import'; p.select(); }
  };
}
const go_ = (id) => go(id);
async function resetDevice() {
  sync.disconnect();
  await db.clearAll();
  try { for (const k of Object.keys(localStorage)) if (k.startsWith('hw.') && k !== 'hw.sound') localStorage.removeItem(k); sessionStorage.clear(); } catch {}
  location.replace('/');
}

window.addEventListener('hashchange', () => {
  if (!dock) return;
  const [tab, ...rest] = location.hash.slice(1).split('/');
  const sub = rest.join('/') || undefined;
  if (!FEATURES.some((f) => f.id === tab)) {
    // #nonsense (an old link, a typo): back to Us, with the address fixed so Back doesn't loop.
    history.replaceState(null, '', '#us');
    if (current?.id !== 'us' || current?.api?.sub) go('us', undefined, dirTo('us'));
    return;
  }
  if (tab !== current?.id || (sub || undefined) !== current?.api?.sub) {
    document.querySelectorAll('.sheet').length && document.querySelectorAll('.scrim').forEach((n) => n.click());
    go(tab, sub, dirTo(tab));
  }
});
sync.on('paired', (e) => { if (dock && e.type === 'partner') { haptic(); safetyScreen(); } });
sync.on('item', ({ item, local }) => {
  if (local || item.deleted) return;
  if (item.type === 'tap') sfx.beat();
  else if (['letter', 'photo', 'voice', 'drawing'].includes(item.type) || (item.type === 'field' && /^note\./.test(item.body?.k || ''))) sfx.arrive();
});
sync.on('field', ({ k, local }) => { if (!local && /^note\./.test(k)) sfx.arrive(); });
sync.on('removed', async () => { toast('This device was removed from your space.', { error: true, ms: 8000 }); });
sync.on('reload', () => current && dock && go(current.id, current.api?.sub));
sync.on('members', () => { if (sync.needsVerify() && dock) toast('Devices changed. Check your safety code again in Settings.', { ms: 6000 }); });

boot().catch((e) => { console.error(e); frame(el('div.empty', {}, el('p', { text: `Halfway couldn't start: ${e.message}` }))); });
