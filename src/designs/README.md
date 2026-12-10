# Designs

A design is one file `src/designs/<id>.js`. It registers itself and injects its own CSS. Nothing else is edited.
Designs sit on top of the Signal skin (`src/skin.css`, written with `@S` = `html:root[data-skin="signal"]`, and `src/skin.js`,
`src/dec8.js`, `src/nov30.js`). Read those to learn the markup and the variables before styling.

```js
/* design: <id> */
DESIGNS.<id>={
  name:'Shown in the picker', note:'One short line', chrome:'#101010' /* browser bar colour */,
  sw:['<page bg>','<surface>','<accent>','<ink>'],            // swatch in the picker
  scene(k){ return dzScene(k, '<your backdrop html>') },        // optional. k = today|plan|work|health|mind. Omit to keep the ridgeline.
  intro(el,api){ /* draw the opening into el (fixed, full screen, above everything); return its length in ms (300..4000) */
     // api.W, api.H, api.A(node,keyframes,options) = safe element.animate, api.reveal(delayMs) = bring the page in underneath
     return 1600 }
};
(document.body||document.head).insertAdjacentHTML('beforeend',`<style id="dz-<id>">
${dzSel('<id>')}{ --bg:...; --surface:...; ... }
${dzSel('<id>')} .sgt{ ... }
</style>`);
```

Rules
- Scope every selector with `${dzSel('<id>')}` (= `html:root[data-skin="signal"][data-design="<id>"]`). Prefix your own class names and keyframes with the id.
- The design must look the same whether the phone is in light or dark mode and whatever `data-theme` says: set every colour variable yourself.
- `dzScene(k, inner)` gives the frame the app expects (`.sgscene.dz` + `.sghd` headline + `.sgcap`). Keep the scene heights Signal uses.
- Transform and opacity only in animations. Respect `html[data-motion="off"]` and `prefers-reduced-motion`.
- No emoji, no blur/translucent glass under text, no external images. Fonts: system fonts, or Google Fonts via `@import` at the top of your
  style (the CSP allows fonts.googleapis.com/gstatic) with a system fallback that still looks right offline.
- `build.py` snaps every `border-radius` in px to 8/12/16/22/28 (use `%` or `999px` for circles and pills).
- Text contrast at least 4.5:1 (3:1 for 24px+). Every tappable thing stays at least 44px.
- Do not change behaviour, markup that handlers depend on, data, or any file outside your own.

## Layout-level designs (v247)

A design is expected to have its own layout, navigation, sheets and motion, not only its own colours. Everything lives in the one file.
Optional members of `DESIGNS.<id>`:

- `enter()` / `leave()`: called when the design becomes active / stops being active (also at boot). Use them to rearrange app chrome
  (the tab bar `nav.tabs`, the + button `#fab`, the top bar) or attach listeners. `leave()` must undo everything `enter()` did so the next
  design starts from the stock DOM.
- `pane(k, el)`: called after a tab's pane is built. Rearrange, wrap or add nodes to give the tab its own layout. Move existing nodes
  rather than re-creating them, and keep every `data-*` attribute: all behaviour is delegated on those attributes, so any element carrying
  the right attribute works wherever it sits.
- `sheet(el)`: called after any bottom sheet opens. Restructure or restyle it (for example the + sheet, forms, the caffeine sheet).
- `arrive(el, from, delay, light)`: your own tab-arrival motion; return true if you handled it.
- `scene(k)`, `intro(el, api)`: as above.
- `dzIs('<id>')` is true only while your design is the active one. Gate every listener and every function wrap you add with it, and fall
  through to the original otherwise, so other designs and the Classic skin are untouched.

Hard limits: no data or storage changes, no feature removed or made unreachable, every existing action still works, nothing outside your file.
