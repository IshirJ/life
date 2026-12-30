# Halfway design rules (v3, Dec 13) — every screen must pass these

Sources: Apple HIG design tips (44pt hit targets, align to show relation), 4-point spacing system, Gestalt proximity, 60-30-10 colour.

1. Spacing only from the 4-pt scale: 4, 8, 12, 16, 24, 32, 48. Tight (4-8) inside a group, 16 between groups in a card, 32 between sections. Section heading: 32 above, 12 below.
2. One left edge per screen: all text, cards and controls start on the same 16px page gutter. Inside cards, 16px padding. Never mix centred and left-aligned blocks in one screen, except a hero (Us name, Touch pad, empty states), which is fully centred.
3. Hit targets at least 44x44px. Icon buttons 44px. Rows at least 52px tall.
4. Type: system font (var(--sans)) everywhere. Sizes only 12, 13, 15, 17, 20, 26, 34. Body 17/1.45, meta 13-14 muted, section title 20/650. Calligraphy (var(--script)) ONLY for: screen titles (.screen-title), partner name hero, letter signatures, a few emotional moments. Never for body, buttons or labels. Script lines need line-height >= 1.25 and padding so ascenders/descenders are not clipped.
5. Sentence case everywhere. No ALL CAPS labels, no letter-spaced eyebrows.
6. Three colours: --bg (cream / dark wine), --text ink, --accent red-magenta for the ~10%: primary button, hearts, her things. Tints only via color-mix of these. "Mine" = ink, "theirs" = accent, consistently.
7. Radius: 12 small controls, 18 cards, 24 sheets/large, 999 pills. Borders 1px var(--line). One shadow token var(--shadow).
8. Bottom of every scroll view must clear the floating dock: content padding-bottom >= dock height + 32px. Nothing may sit under the dock or under the iPhone notch/home bar (use env(safe-area-inset-*)).
9. Text never overflows or clips: long words wrap (overflow-wrap:anywhere), single-line labels ellipsize, buttons don't wrap to two lines at 390px width.
10. Dark mode and light mode both checked. Contrast >= 4.5:1 for text.
11. Motion: 160-360ms, ease or spring tokens; respect prefers-reduced-motion.
12. Strict CSP: no inline style attributes or inline scripts. Use classes or el.style.setProperty in JS.
13. Names are fixed: "Muffy" and "Guppy" via api.partner.name / api.nameOf. Never "them", "your partner", or real names.
14. Tone: warm, short, lovey-dovey but not cheesy. Sentence fragments fine. No em dashes.

---
# v4 additions (Dec 30) — from the owner's references

## Look
15. 8-point grid. Spacing tokens 8, 16, 24, 32, 48, 64 (4 allowed only inside a tight group: icon+label, label+field). Kill 12/20 where 8/16/24 fits.
16. Visual hierarchy per screen: exactly ONE thing is biggest (the hero), one primary action, everything else visibly quieter (size, weight, colour). Squint test: blur the screenshot; the order you see things must match importance.
17. Full-bleed hero: the top of Us (and Photos viewer, letter open, Touch) runs edge to edge, under the status bar, using a real shared photo when there is one; text sits on a scrim, never on a busy photo directly.
18. Layered glass: at most 3 depth layers: page (ambient), cards (raised, 1px hairline), floating glass (dock, sheets, toasts) with backdrop-filter blur 20-28px + saturate, a 1px inner highlight on top edge, and a soft long shadow. Never glass on glass on glass.
19. Ambient light: a slow soft radial glow (accent tint, 6-10% opacity) behind the hero that drifts; cards catch a faint top highlight. No neon, no glowing buttons.

## Anti-slop checklist (fail any = fix before shipping)
- No purple-blue gradients, no Inter-for-everything, no emoji as icons, no glowing buttons.
- No same-3-card grid, no cards inside cards, no icon tile above every heading.
- No grey-on-grey low-contrast text (body >= 4.5:1, meta >= 4.5:1).
- No copy that says nothing ("Welcome to your space!"). Every line is specific to Muffy and Guppy or it goes.
- One accent colour. One or two typefaces. Real photos or none.
- Every number shown is real (from data), never placeholder.
- Readable and unbroken at 375px wide; checked on a phone-size viewport.
- One clear next step per screen.

## Motion (the 13 micro-interactions; all 160-360ms, interruptible, reduced-motion aware)
1. Button press: scale to 0.96 on press, spring back on release.
2. Tab indicator: the dock pill slides to the new tab (exists; keep smooth, follows drag).
3. Number counter: numbers count up to their new value (jar count, days together, timers, score).
4. Expanding cards: a card opens from where it sits (FLIP / view transition), not a jump cut.
5. Magnetic buttons: on touch devices, skip (hover-only effect). Do NOT add.
6. Spotlight: skip on touch (hover-only). Do NOT add.
7. Icon morphing: play/pause, heart outline -> filled, check animate between states.
8. Expanding buttons: labels appear only when needed (e.g. record button grows a label while recording).
9. Slide direction: forward slides in from the right, back from the left (tabs and pushed screens).
10. Animated sorting: list reorders animate rows into place (FLIP).
11. Drag and drop: others move out of the way while dragging (bucket list reorder if present).
12. Interruptible: any animation can be reversed mid-way by a new input; never block input while animating.
13. Animated undo: deleted rows leave (collapse + fade) and come back (expand) on undo.

## Rendering craft (from the graphics reference, web-applicable subset)
- Procedural, not shipped assets: grain via small tiled noise, audio via WebAudio synthesis (exists), particles pooled (reuse DOM nodes, cap count).
- Soft shadows only (large blur, low alpha, tinted with ink, never pure black).
- Subtle bloom on the heart while holding (filter drop-shadow in accent), nowhere else.
- Colour grading: photos used as backgrounds get a slight warm grade + scrim so text stays legible.
- Performance: animate only transform/opacity; no layout thrash; requestAnimationFrame; pause offscreen/hidden animations; 60fps on an iPhone.
