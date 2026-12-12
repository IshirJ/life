# Halfway feature module contract

Halfway is a private, end-to-end encrypted web app for one couple (two iPhones, home-screen PWA). Core (crypto, relay, sync, pairing, shell) is done and tested. Each dock tab is one ES module in `app/js/features/<id>.js`.

## Module shape

```js
export default {
  async mount(root, api) {   // root = an empty <div class="screen"> inside <main>
    // build UI into root; subscribe with api.* (auto-unsubscribed on unmount)
    return { unmount() {} };  // optional extra cleanup (timers, rAF, media streams)
  },
};
```

Import helpers only from `../core/ui.js` (or use `api.ui`) and `../core/api.js` (`zoned`, `isAsleep`, `TZ`). Never import `sync.js`/`db.js`/`crypto.js` directly.

## api

| Member | What |
| --- | --- |
| `api.me` / `api.partner` | `{ person: 'A'|'B', name, city, tz, sleepFrom, sleepTo }` |
| `api.nameOf(person)` | display name |
| `api.items.list(type)` | Promise of items `[{ id, type, ts, person, dev, body, ref? }]`, oldest first, deleted ones removed |
| `api.items.put(type, body, { id?, ref?, notice? })` | encrypt + store locally + send to partner. Returns the item. `notice` = short text for the partner's push notification after their name ("sent a photo"); `null` = no push |
| `api.items.remove(id)` | tombstone (you can only delete your own items, except type `bucket`) |
| `api.items.on(type \| '*', cb)` | `cb({ item, local, deleted })` for new items from either side (also fires for your own puts with `local: true`) |
| `api.fields.get(k)` / `.set(k, v)` / `.prefix(p)` / `.on(k or 'prefix*', cb)` | shared last-writer-wins values (JSON). `cb({ k, v, local })` |
| `api.live.send(channel, data)` / `api.live.on(channel, cb)` | ephemeral, encrypted, NOT stored; only reaches the partner if they have the app open. `cb({ data, person, t })`. Keep under ~30 msgs/s and 60 KB each |
| `api.presence.partnerOnline()` / `.on(cb(bool))` | partner has the app open right now |
| `api.files.put(blob, meta)` | Promise of file id `f`. Sends the blob in encrypted chunks. Reference `f` from your own item body. Resize images first |
| `api.files.url(f)` / `.blob(f)` / `.on(cb({ f }))` | object URL / Blob once it has fully arrived (null before). `on` fires when any file arrives |
| `api.timelock.put(id, shareB64u, atMs)` / `.get(id)` / `.base()` | relay-held key share released only after `atMs` (time-locked letters). `.put` resolves `true` only after the relay confirms storage. `.get` resolves `{ share }`, `{ locked, at }`, `{ offline }`, `{ timeout }` or `{ error: 'missing' }` |
| `api.ui` | `el, clear, icon, toast, sheet, confirm, withUndo, haptic, relTime, fmtDate, resizeImage` (see `app/js/core/ui.js`) |
| `api.nav(tab, sub?)` | switch tab; `api.sub` is the sub-route you were opened with |
| `api.openSettings()` | open the settings sheet |
| `api.onCleanup(fn)` | run on unmount |

Item types already used by core: `field, del, ctl, chunk, file, member, rekey`. Pick your own clear type names (e.g. `stroke`, `drawing`, `photo`, `answer`).

## Hard rules (security + design)

1. **No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`, inline event attributes, or `setAttribute('style', ...)`.** CSP forbids inline script/style. Use `el()` (strings become text nodes) and `node.style.prop = ...`.
2. Partner content is untrusted: render with `textContent` / `el()` only. Validate shapes from `item.body` before using (types, lengths, array sizes, numbers finite).
3. No network calls, no third-party scripts, fonts, images or APIs. Everything offline and local.
4. Design: dark, warm, quiet. Use the classes in `app/css/app.css` (`.card`, `.card.raised`, `.btn`, `.btn.primary`, `.icon-btn`, `.seg`, `.chip`, `.pill`, `.cap`, `.big`, `.h2`, `.stack`, `.row`, `.grid2`, `.empty`, `.screen-head`, `.screen-title`, `.input`, `.textarea`, `.switch`). Colours via CSS variables only: `--accent` (partner, primary), `--me` (my things), `--muted`, `--card`, `--raised`, `--line`. Add module CSS by creating `app/css/<id>.css` and linking it from your module (`el('link', {rel:'stylesheet', href:'/css/<id>.css'})` appended to root) — no `<style>` tags.
5. No emoji anywhere. Icons via `api.ui.icon(name)` (see `app/js/core/icons.js`; add new path entries there only if truly needed and keep the 24px, stroke-1.6 style).
6. Every tap target ≥ 44 px. Every destructive action has undo (`withUndo`) or a confirm. Animate only `transform`/`opacity`. No backdrop-filter blur.
7. Copy: short, specific, human. No exclamation marks, no "Oops", no filler.
8. Works at 390×844 (iPhone 14) portrait, also landscape and desktop width.

## Testing

`npx wrangler dev --port 8787 --ip 127.0.0.1` in `halfway/worker` serves app + relay locally (already running in this workspace; check with `curl -s 127.0.0.1:8787/ | head -3`, start it in the background if not). `halfway/tests/harness.py` gives two paired iPhone pages:

```python
import sys; sys.path.insert(0, '/home/claude/life/halfway/tests')
from harness import paired, URL
with paired() as (pa, pb, errors):
    pa.goto(URL + '#draw'); pb.goto(URL + '#draw'); ...
    assert not errors, errors
```
Write your test as `halfway/tests/test_<id>.py`. It must prove the feature syncs between the two pages (and for durable items, that a page opened later still gets them), produce screenshots of each state to `/tmp/<id>_*.png` and look at them, and end with zero console errors.

## Design v2 (Dec 12) — read before touching any UI

Owner's brief: very cute couple app, three colours only, no AI-slop look. Her favourite colour is a deep red with a hint of magenta; she loves ceramics.

- **Three colours, 60-30-10:** main = porcelain cream `--c-main` (backgrounds, 60%), secondary = wine ink `--c-ink` (text, icons, lines, 30%), highlight = her red-magenta `--c-hi` (10%: the primary action, the partner's presence/strokes/marks, the heart). Everything else is a tint/opacity of these via the existing variables (`--bg --card --raised --line --line-2 --text --muted --faint --accent --accent-soft --accent-ink --me --me-soft`). Never hard-code another hue. Dark mode swaps main/ink automatically (prefers-color-scheme) — always use variables so both work; test both with `page.emulate_media(color_scheme='dark')`.
- **Type:** Fraunces (soft, handmade serif; use `font-variation-settings: 'SOFT' 100` and optionally `'WONK' 1`) for screen titles, names and big numbers; DM Sans for everything else. Helpers: `.screen-title` (34px serif), `.title-serif`, `.num`, `.kicker` (small caps label), `.big`.
- **Fewer boxes:** do not wrap every block in a `.card`. Sections are separated by whitespace and `.section` hairlines. Use a surface (`.paper` or `.card`) only for real objects (a photo, a letter, an envelope, a game board, the canvas) or a single primary panel.
- **Banned AI-slop patterns:** repeated "icon in a tinted circle + bold title + grey subtitle" rows; gradient fills; glass/blur; drop shadows on everything; centred hero text with a subtitle; emoji; sparkles; filler sentences explaining the UI. Keep the existing short strings (the owner will rewrite all copy) but cut explanatory paragraphs to one short line or remove them.
- **Cute, handmade touches allowed:** soft irregular blob shapes, slightly rotated polaroid/envelope objects (±1.5°), hand-drawn-feeling SVG strokes with round caps, a little ceramic vase/cup motif for empty states (simple line SVG, ink colour). Corners are soft (20–28px) and buttons are pills.
- Highlight is precious: one highlighted thing per screen region at most.
- The partner's display name is now the nickname the viewer gave them (`api.partner.name`, e.g. "Muffy"); `api.partner.realName` is their own name.
