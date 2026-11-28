# Life: interface audit (Classic, v236)

Method: the built app was run in Chromium at 390x844 (iPhone 14), a 390x2600 tall capture of every tab and sub-tab,
and 1440x900, in dark and light, with a realistic data set (classes, 10 tasks, meetings, 6 job applications, 35 days of
food, 70 days of weight, workouts, expenses, trips, ideas, notes, reminders). Every settings panel, the + sheet, 15 form
types, search and JARVIS were opened. An automated contrast pass (text colour against its effective background,
4.5:1 normal / 3:1 large) and a horizontal-overflow pass ran on every view.

Ranked by impact. "Ridgeline" = what the new interface does about it.

## A. High impact

1. **No visual system: every screen has its own colour.** 17 sub-tabs each open with a differently coloured hero
   card (gold, slate blue, olive, plum, indigo, green, brown, mauve, purple, tan, ...) on top of a green botanical
   background with orange curves. Nothing tells you which colour means what. Ridgeline: one neutral surface scale, one
   accent (amber), three status colours used only for status.
2. **Four type families at once.** Newsreader serif headlines with italic coloured words, Geist UI, Space Mono caps
   labels, Doto dot-matrix numerals (hard to read: "1,130" renders as a broken dot pattern). Ridgeline: one family,
   one scale, tabular numerals.
3. **Light theme fails contrast widely.** 518 text/background pairs fall under WCAG AA in light (tab bar labels 3.3:1,
   mono caps labels 3.8-4.4:1, inactive segmented buttons 3.7:1, "Back" 3.75:1, link text 2.3:1, section titles such
   as "Habits" in mint on cream, the Recomp "Today" tile labels nearly invisible). Dark is better but caps labels on
   hero cards are also under 4.5:1.
4. **The same number is shown two or three times.** Today: "kcal left" is in the hero corner, inside the ring, and
   again as Calories x / y. Due-today count is in the header badge, the hero grid and the list below. Tasks hero: "9"
   big, "2 due today" in the sentence, "Due today 2" under it, and "9" again next to "Open". Deadlines appear on
   Today, on Week and again in Work > Projects. Ridgeline: each figure once; the hero keeps only what the list below
   does not already say.
5. **Today is a 14-section, ~6-screen scroll with no hierarchy.** Backup banner, hero, motivation line, Coming up,
   quick-add chips, reminders, deadlines, habits, progress, body rhythm, caffeine, insights, streak heatmap, weight,
   injuries, "right now" crowd list. The things that matter today (what is next, what is due) are below the fold.
   Ridgeline: Today opens with a new day-at-a-glance board (timeline of the day, what is next, due items, intake
   bars); everything else follows in the same order, restyled and quieter.
6. **Sub-tab row hides choices.** Work and Health and Ideas each have 6 sub-tabs in a horizontally scrolling pill row
   with icon tiles; only ~3 fit, the rest are off-screen with no hint (labels are cut mid-word: "ts", "otes").
   Ridgeline: compact text tabs, no icon tiles, a fade at the cut edge, and the active tab scrolls into view.
7. **Controls are hard to tell from content.** Cards, list rows, stat tiles, chips, buttons and inputs all share the
   same dark rounded surface with a hairline border. On hero cards the "glassy" secondary buttons are the hero colour
   with a faint edge. Ridgeline: surfaces are flat and borderless, controls sit one step lighter with a visible fill;
   primary actions are solid amber, secondary are tinted, destructive are red.
8. **Decoration that reads as generated.** 3D blob "sculptures" in each hero, giant ghosted pixel words
   ("Tasks", "Meet", "Grades"), a pixel flower on empty states, a serif italic motto with a sprig at the foot of every
   page, drifting leaves and glow layers behind everything. None of it carries information. Ridgeline: removed; the
   only imagery is one real photograph per tab, and graphics are data.

## B. Medium impact

9. **Heavy rendering.** Backdrop blur on the tab bar, the sticky header, the scrim behind every sheet and on many
   cards; a full-screen canvas plus three animated layers behind the page; large layered box-shadows. These are the
   usual causes of dropped frames on iPhone. Ridgeline: no backdrop-filter anywhere, background layers are not
   rendered, shadows are single and small, motion is transform/opacity only.
10. **Sheets blur and dim the whole page, and are inconsistent.** Forms are bottom sheets of varying height, Settings
    is a top-anchored card, Search drops from the top, JARVIS is a full-screen HUD in a different (red, monospace)
    style. Ridgeline: one sheet surface, one header layout (title left, close right), one scrim.
11. **Header wastes the top of every screen.** Date + page title + three 46px bordered buttons; on Today a 70px
    avatar with rings. The date repeats inside the Today hero. Ridgeline: the title sits on the photograph; three
    small plain icon buttons.
12. **Radius and spacing drift.** Cards 22px, tiles 16px, chips/pills 999px, inputs 14px, nested cards often have the
    same radius as their parent (hero stat tiles), section gaps vary between 14 and 28px. Ridgeline: 20 / 14 / 10
    scale with inner = outer - padding, one 16px page gutter, one 28px section gap.
13. **Week view:** the Day/Week/Month control, three filter chips, a "Plan this day" tray and the calendar stack up
    before any content; the all-classes list shows every class ever entered, including ones with no meeting time.
14. **Forms:** labels are 11px mono caps (low contrast in light); the Save button is cream on dark and identical in
    weight to Close; date/time inputs show raw browser placeholders (mm/dd/yyyy, --:-- --); the icon and colour
    picker shows 26 icons and 9 colours inline in every class/meeting/project form.
15. **Settings:** the Data panel shows 14 count tiles of equal weight; Look & feel mixes interface, colours, theme,
    animation and sound in one long list.
16. **Empty and waiting states are noisy.** "Body rhythm", "Caffeine" and "Insights" each occupy a titled card on
    Today to say they have no data yet.
17. **1440px:** the page is a stretched phone. Week's day calendar becomes one 880px-wide bar per event; hero cards
    stretch to 900px with the same text; the segmented controls become 880px wide; the side rail floats mid-screen.
    Ridgeline: content column capped at 1040px, photo banner capped, calendar unchanged in logic but contained.

## C. Lower impact / polish

18. Greeting changes at random on each launch ("Let's go", "Hey", "Nice to see you") and is a serif italic with an
    orange name; it costs a line and says nothing.
19. Tab bar: the active tab is a filled orange pill the same colour as the + button next to it, so the two compete.
20. Reminders use three different treatments for importance (coloured tile, caps label, coloured date).
21. The "No backup yet" banner on Today has a text block, a button and a close icon in one cramped row.
22. Mixed units of emphasis in lists: some metas are pills ("Today"), some plain text ("9:05 AM"), some coloured.

## Bugs found

Checked by script on the Classic build: 554 button taps across all 20 views (no page errors, no unexpected jump to the
top), every form type opened/filled/saved/re-opened (17 types), all settings panels, search, the passcode set / lock /
unlock cycle, a fuzz pass with malformed and HTML-laden entries (nothing executed, no errors), console and failed
network requests on boot.

1. **Fixed (ui4.js): the Today greeting could stay oversized and run under the header buttons.** The greeting is
   shrunk to fit one line, but the measurement could run before the headline web font arrived; `document.fonts.ready`
   resolves early when the font starts loading late, so nothing re-fitted it. Seen in an automated capture of the
   untouched v236 build. Now it is fitted again whenever fonts finish loading (`loadingdone`). No visual change when
   the font was already there.
2. **Fixed (more.js): the + button on a sub-tab opened a broken form.** On Work, Health and Ideas sub-tabs, + opens that
   type's form directly, and the quick-add bar (itself a `<form>`) was inserted inside the entry form. Browsers drop a
   nested form, so its bolt icon, text field and + button landed loose and stacked above the first field, and that +
   submitted the entry form instead of running the quick add. The bar is now added only to the "Add anything" sheet,
   where it works. This is the one place Classic looks different from v236 besides the new Interface button.
3. **Classic's background is not deterministic.** The canvas behind the page (`#bgFx`) is drawn at a moment that
   depends on timing: two loads of the same build give different backgrounds, and sometimes none. Not changed.
4. **Not fixed (would change Classic's pixels, which had to stay identical): light-theme contrast**, item A3 above.
5. **Not fixed (same reason): sub-tab labels clipped mid-word** at the right edge with no fade, item A6.
6. Not a bug, noted: "Hide N waiting to hear back" in Jobs shortens the page, so the view moves up by design.

## What Ridgeline changed, by audit item

A1 one palette. A2 one type family. A3 automated contrast pass is clean in dark and light (every view, settings
panel, form, the + sheet, search). A4 the header badge, hero kicker, duplicate stat rows (Tasks, Jobs) and section
counts are dropped; Today shows each figure once. A5 Today board. A6 text sub-tabs with an edge fade, active tab
scrolled into view. A7 flat surfaces, lighter controls, one solid amber action per screen. A8 decoration removed,
one photograph per tab. B9 no backdrop-filter, no background canvas, the scroll listeners that moved the header and
background are not run. B10 one sheet surface and header. B11 title on the photograph. B12 20/14/10 radius scale.
B17 1080px column, two-column Today board. Items B13-B16 and C20-C22 are restyled but keep Classic's structure.
