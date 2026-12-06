# Life: redesign plan ("Dayline")

Status: implemented as a second shell at `/next/` (source in `next/src`, built by `next/src/build.py`). The classic app at the
repo root is untouched. Both read and write the same document (`localStorage['ishiros.life.v1']`), so either can be opened at
any time. Section 9 lists exactly what is native in the new shell and what still hands off to the classic app.

## 1. What was wrong (found by reading the code and driving the classic app)

Information architecture
1. **Grouping follows the order features were built, not how a day works.** Money sits under Work, Reminders under Ideas,
   Trips under Ideas, Grades under Work, Injuries under Health next to Food. Finding something means remembering where it
   was filed (recall), not seeing it (recognition). Nielsen #6.
2. **Three tabs hide six sub-tabs each in a horizontally scrolling row.** Only about three fit; the rest are off-screen.
   Eighteen destinations behind a control that shows three is a Hick's-law and discoverability failure.
3. **Today is a 14-section scroll with no ranking.** The next class and what is due share weight with a streak heatmap and
   a campus crowd list. Nothing answers "what do I do now?" in the first screen.
4. **The same fact appears in several places** (kcal left three times on Today; due counts in the header badge, hero and
   list). More ink, no more information; it also makes every number look less trustworthy.

Interaction
5. **Time-blocking and planning depend on drag-and-hold**, which fights scrolling on a phone and has no visible affordance.
6. **Logging food is search, expand, add to cart, review cart, commit.** Five steps for the most frequent action in the app.
7. **Sheets differ by feature** (bottom sheet, top card, drop-down, full-screen HUD), each with its own close position.
   Jakob's law: the user should learn one sheet.
8. **Feedback is inconsistent.** Some deletes arm a second tap, some delete at once, some offer Undo, some do not.
9. **Many targets were under 44 px** until a recent patch forced `min-height` by selector list; the layout was never
   designed around the thumb.

Visual
10. **No system.** Seventeen hero colours, four type families (one a dot-matrix face used for numerals), per-section tints,
    two complete alternate skins layered on top with `!important`. Colour carries no meaning because everything is coloured.
11. **Controls and content look the same**: every card, tile, chip, button and input is a dark rounded rectangle with a
    hairline. Light theme fails AA widely (the last audit counted 518 failing pairs).
12. **Decoration costs frames**: canvas backgrounds, layered blurs and shadows, intro animation. None of it is data.

Code (why the fixes kept not sticking)
13. The interface is built by later files overriding earlier functions (`const _x=fn; fn=function(){…}`), sixteen files deep,
    with CSS injected from JavaScript. Any visual change has to win a specificity fight with every earlier layer.

## 2. Principles used, and where each one shows up

| Principle | Decision |
|---|---|
| Hick's law | Four destinations + one action in the bar. Today shows **one** next action with its button, then at most two more. Capture shows 8 types first, the other 11 behind "All types". |
| Fitts's law / thumb zone | Primary actions live in the bottom third: the capture button (58 px) in the centre of the bar, form Save in a sticky sheet footer, hero buttons under the hero text. Top-right corner holds only low-frequency tools (search, settings). |
| Miller / chunking | The Life hub is 6 labelled groups of 2 to 4 rows. Macros are three gauges. The week is seven bars. Phone-style 3×4 keypad for the passcode. |
| Jakob's law | iOS conventions kept on purpose: bottom tab bar with labels, back button top-left on pushed pages, bottom sheets with a grabber and a close button top-right, segmented controls, switches. |
| Goal-gradient | Rings and meters that fill toward a target (habits, calories, protein, weight goal with ETA, project steps, packing, exam countdown rings). Progress is always drawn *toward* something. |
| Peak-end | "Close the day" card after 8 pm: what got done, protein, habits, and one tap to move the leftovers to tomorrow. The week review ends on a scorecard and a ready-made list for next week. |
| Von Restorff | Exactly one saturated block per screen: the hero. Blue for normal, marigold only when something is urgent or a goal is hit. Everything else is neutral. |
| Nielsen 1 (status) | Sync state is a dot on the settings button; focus timer is a pill above the bar; every write answers with a toast inside one frame. |
| Nielsen 3 + 5 (control, error prevention) | **Undo instead of confirm, everywhere**: complete, delete, snooze, carry-over, log food, log caffeine, restore a backup, discard a workout. No "are you sure?" dialogs. |
| Nielsen 6 (recognition) | Capture offers tappable example sentences; empty states say what belongs there and offer the button; one-time hints explain the non-obvious (dismissed forever on tap). |
| Nielsen 8 (minimalist) | Each number appears once per screen. No greeting, no motto, no decoration that is not data. |
| Doherty threshold (under 400 ms) | No framework, no network on the interaction path, 120 to 220 ms transitions, food search in a Web Worker so typing never blocks (measured: under 1 ms main-thread stall while searching 283k foods). |
| WCAG 2.2 AA | Tokens chosen for 4.5:1 body and 3:1 large text in both themes, checked by script on every screen; 44 px minimum targets checked the same way; visible focus ring; `prefers-reduced-motion` respected; switches and checkboxes carry roles and labels. |

## 3. Information architecture

Organised by the question being asked, not by entry type.

```
Today   "What now?"        next up · the Dayline · to do · habits · fuel · bus · coming up · close the day
Plan    "When?"            Day (week strip + hour grid) · Agenda (14 days) · Month · To-do (overdue / today / week / later)
  (+)   "Catch this"       one field: add in plain words, search everything, jump anywhere; 19 typed forms behind it
Body    "How am I doing?"  Food · Train · Weight · Rhythm (caffeine, sleep, body clock, readiness)
Life    "Everything else"  School: classes, grades, flashcards, focus · Work: projects, jobs · Money and travel: spending, trips
                           Notes: ideas / notes / scrap, notebooks · Look back: week review, insights, campus, timeline · App
```

- Reminders and tasks are one list (To-do), because the user's question is "what do I owe", not "which type did I pick".
- Anything with a time is in Plan. Anything about the body is in Body. Money moved out of Work; trips out of Ideas.
- Detail pages (project, trip, job, class grades, injury) push onto the tab's stack with a Back button. Editing is a sheet.
- Search and Settings are on every root screen, top right. Every screen is also reachable by typing its name into capture.

## 4. Visual direction

An instrument panel on drafting paper. The day is drawn as a single strip (the Dayline); numbers are set large and
condensed like gauge read-outs; surfaces are quiet so the one coloured block on each screen means "look here".

**Colour**. Indigo ink on cool grey-blue paper (not cream, not near-black). One working colour, one reward colour.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#ECEEF6` | `#0B0F1F` | page |
| `--surface` / `--sunk` | `#FFFFFF` / `#F3F4FA` | `#141A31` / `#0F1428` | panels, lists / insets |
| `--ink` / `--ink2` / `--ink3` | `#0E1530` / `#424A6C` / `#5E6687` | `#EEF1FF` / `#BAC1DE` / `#939BBF` | text, three steps, all AA on their surfaces |
| `--blue` | `#2A3BDB` | `#4658EE` (text: `#9DACFF`) | the working colour: primary buttons, selection, links |
| `--sun` | `#FFB81C` | `#FFC23D` | reward and urgency fill only, always with dark text on it |
| `--red` `--amber` `--green` | `#C2261F` `#8A5300` `#0A7548` | `#FF8F86` `#FFC66B` `#5FD6A0` | status only: late, soon, done |
| data hues | plan blue, body green, mind violet, money ochre, caffeine vermilion | lighter set | chart marks and 40 px glyph tiles, never large fills |

**Type**. One variable family, Archivo (self-hosted, 90 KB, works offline), using its *width* axis instead of a second
typeface: titles and numerals at 66 to 78% width and weight 800 (dense, gauge-like); body at 100%; small caps labels at
112% width with tracking. Tabular numerals everywhere a number can change.
Scale: 12 · 13 · 15 · 17 · 20 · 26 · 34 · 46 px. Inputs are 16 px so iOS never zooms.

**Space, radius, elevation, motion**. 4-pt spacing (4 8 12 16 20 24 32 48); 16 px page gutter; 32 px between sections.
Radius 6 / 10 / 16 / 24 / pill, inner always smaller than outer. Elevation has three levels and only floating things get a
shadow: flat (page), hairline (panels and lists), shadow (tab-bar button, sheets, toasts). No blur, no translucency under
text. Motion: 120 ms press, 220 ms sheets and page changes, 380 ms meters; one easing; transform and opacity only.

**Shape language** (so the screen is not a stack of identical cards):
- *Ruled lists* (`.rows`) for things you act on: full-width, hairline dividers, 60 px rows, checkbox or 40 px glyph in front.
- *Panels* for instruments: the Dayline, intake gauges, charts.
- *The hero*: the only filled colour block, with a ring motif.
- *Tiles* for three-up statistics; *chips* for filters and quick choices.

**Icons**. 85 icons drawn for this app on a 24 grid, 1.8 px stroke, round joins, no fills, no emoji anywhere (category
emoji in the classic data are never rendered).

## 5. Components

Shell: tab bar with centre capture button · page header (eyebrow, title, tools) · back button · section header with one
optional action · segmented control · chips. Content: hero (blue / marigold / calm) · ruled row (lead, two lines, meta)
· checkbox (square for tasks, round for reminders, border colour = urgency) · glyph tile · tag · stat · tile · ring · meter ·
gauge · bar chart · line chart · Dayline · hour grid · week strip · month grid · timeline · pixel calendar. Input: field,
select, textarea, day picker, switch, stepper, search field, quick-add row. Overlays: sheet (grabber, title, close, body,
sticky footer) · toast with Undo · focus pill · lock screen with keypad. States: empty state with action · one-time hint ·
notice.

## 6. New features (few, each complete)

1. **Command bar on the capture button.** One field does three jobs. *Add*: the classic plain-sentence parser, extended
   with caffeine ("coffee", "monster", "caf 200") and events ("meeting advisor tue 3pm"). *Find*: searches every entry,
   habit, flashcard and grade item. *Jump*: 34 commands ("grades", "start workout", "dark", "sync"). Return runs the top
   row, which is labelled. Why: capture was split across a + sheet, a quick bar and a separate search; one entry point
   removes the choice.
2. **Next up.** A ranked engine picks the single most relevant thing right now (running focus session, event starting
   within 90 minutes, urgent reminder, overdue pile, due today, protein gap in the evening, caffeine pushing sleep back,
   morning weigh-in, habits before bed, cards due, later today, tomorrow's first event) and puts its action on the hero.
   Why: answers "what now?" without scanning.
3. **The Dayline and Timeline.** A 24-hour strip on Today: scheduled blocks on top, logged events (food, caffeine,
   workouts, focus, weigh-ins) as dots, the caffeine curve underneath, a now marker. Tapping it opens the Timeline page:
   any day, everything in order, with previous/next day. Why: plans and logs were in separate tabs; together they show
   how the day actually went.
4. **Carry over and snooze.** Overdue items move to today in one tap (from the hero, Agenda or To-do); any open item can
   go to tomorrow or next week from its sheet; "Close the day" moves today's leftovers to tomorrow; the week review moves
   the week's leftovers to Monday. All undoable. Why: overdue lists otherwise only grow, and a list nobody trusts gets ignored.
5. **Week review, rebuilt.** Scorecard of six targets, eight tiles, calories by day, what was finished, what is still
   open, what is dated for next week, with week-by-week navigation.
6. **Tap-to-block planning.** "Give a task a time" suggests free 50-minute slots around classes and meetings and writes
   the same `block` field the classic drag feature used. Why: same outcome, no drag.
7. **One-step food logging.** Search, tap a result, tap "Add to lunch". No cart. The 283k-food search runs in a worker.
8. **Workout in progress survives a reload**, and every set shows last time's numbers.
9. **Empty states and first-run hint** on every list; a welcome hint that points a fresh install at "connect your server".

## 7. Data compatibility

- Same storage key, same document shape. Entries are created with the same fields the classic forms write (the form
  definitions are read from the classic `TYPES` table at build time).
- `save()`, `load()`, the passcode lock (`LOCK`, PBKDF2 310k + AES-GCM), sync (`stampSync`, `mergeDocs`, `syncNow`,
  tombstones, per-field stamps), end-to-end encryption (`secure.js`), notification schedule, calendars, health import,
  coach, caffeine, rhythm, recovery, grades, quick-capture parser, food database access: **lifted verbatim from `src/`
  by `next/src/build.py`**, not re-typed. `next/src/legacy.py` cuts the classic files into top-level chunks; `build.py`
  lists which to keep. A fix made in `src/` reaches the new shell on the next build.
- Additive only. New device-local keys: `lifeNext.theme`, `lifeNext.seg`, `lifeNext.hints`, `lifeNext.wk`. Nothing is
  added to the synced document, no existing field changes meaning.
- A `storage` listener adopts the document when the other version writes it, so the two never overwrite each other with
  a stale copy.

## 8. Build and test

```
cd next/src && python3 build.py     # writes next/index.html app.js app.css core.js foodworker.js sw.js manifest
python3 next/src/tests/run.py      # Playwright, iPhone 14, light + dark: 47 screens and sheets per theme, 48 flow checks, audits
python3 next/src/tests/sw.py       # own service worker, offline reload, hand-over from the classic worker
python3 next/src/tests/sync.py     # push, pull-merge and tombstones against a same-origin mock of /sync
```
Service worker: `/next/` registers its own worker (narrower scope wins). Its cache name starts with `life-fdb` because
the classic worker deletes every other cache on update; the food database cache (`life-fdb-2`) is shared so it is
downloaded once. `next/app1.js` exists only to hand over if the classic worker serves its own page at `/next/` on a
first visit.

## 9. Coverage: what is native, what hands off

Native in the new shell: Today, calendar/plan, classes, tasks, meetings (repeats), reminders with four urgency levels,
external calendar events (read), habits, food log (search, recents, saved foods, quick add, barcode by camera or typed
code with the offline index then Open Food Facts, portions, micronutrients), coach, daily targets, workouts (templates,
live logging, exercise library, history and bests), recovery, injuries with daily log, weight trend and goal, waist, cut
scorecard, caffeine with sleep prediction, wake log and body-clock windows, readiness, money (quick log, budgets, CSV
import), trips (packing, itinerary), grades and GPA (categories, weights, final-exam need, study plan), flashcards
(SM-2), projects (steps, linked tasks), job pipeline (stages, contacts, follow-ups), ideas / notes / scrap / folders,
focus timer (Pomodoro and single block), week review, insights, bus times and stop picker, leave-by alert settings,
campus crowds, global search, deep links (`#q=`), server connect / sync / live socket, server backup, file export and
restore, daily snapshots, notifications on/off and per-kind switches, passcode lock, Siri/share-sheet inbox.

Hands off to the classic app (linked from Settings and noted in place): connecting calendars, mail and Fitbit/health
(OAuth screens); the mail digest; first-time setup or reset of end-to-end encryption (entering an existing passphrase is
native); notebook page sync (notebooks open in the new shell using the classic module and its own look); JARVIS voice,
spoken briefing and HUD (typed commands are native); photo-based food recognition; the Shortcuts setup guide; the home
screen widget settings; job-board import; icon and colour pickers on classes/meetings/projects (existing choices are kept,
just not shown).
