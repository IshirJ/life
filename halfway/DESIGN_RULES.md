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
