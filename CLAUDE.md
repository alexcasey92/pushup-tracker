# CLAUDE.md

Brief for Claude Code working in this repo. Read this before making changes.

## What this is

A single-page static web app that tracks a 12-week push-up progression, from a max of 2 to a clean set of 25. No framework, no bundler, no build step. Open `index.html` and it runs. Progress persists in localStorage. It is PWA-ready (manifest plus service worker) so it can install to a phone home screen and work offline.

The look is the "Ascent" design system (see Design system below). The owner is not a beginner with code, so keep changes clean, commented where non-obvious, and avoid introducing heavy tooling unless a task explicitly calls for it.

## How to run and verify

- Open `index.html` directly, or serve it. Node is not assumed on this machine; python3 works: `python3 -m http.server 8000`, then open the printed URL. (`npx serve .` is fine if you do have Node.)
- The service worker only registers over http(s), never on `file://` (guarded in `app.js`). When you change cached assets, bump the `CACHE` constant in `sw.js`.
- No test suite. For a quick automated smoke test without Node, headless Chrome can dump the rendered DOM:
  `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --dump-dom --virtual-time-budget=5000 http://localhost:8000/ | grep -c 'class="day'`
  (expect one match per program day, that is `weeks * 7`).
- Live build: pushing to `main` on GitHub auto-deploys via GitHub Pages at https://alexcasey92.github.io/pushup-tracker/ .

## Architecture

```
index.html   shell, loads styles + plan.js + storage.js + app.js (in that order)
plan.js      window.PLAN: the whole program as data (start date, baseline, goal, rotation, cues, weeks)
storage.js   window.StorageAPI, the only thing that touches persistence
app.js       IIFE: builds the schedule from PLAN, renders, handles input
styles.css   the Ascent design system (tokens first, then components, then motion)
sw.js        offline cache
manifest.webmanifest, icon.svg   install metadata
```

Data flow: `app.js` reads `window.PLAN` to build a flat `DAYS` array (7 entries per week), loads saved state via `window.StorageAPI`, and re-renders the whole view on every change. Rendering is full innerHTML replacement of four regions (`#stats`, `#todayCard`, `#weeks`, `#chart`); plan-derived copy is set once at boot (`#kicker`, `#sub`, `#overallLabel`, `#goalNote`). It is small enough that this is fine; do not add a virtual DOM.

Notable interactions in `app.js`: tap a day row or the Today button to toggle done (fires a confetti burst), a plus/minus stepper plus inline inputs to log a Friday max, keyboard toggle on rows (Enter or Space), colored set counts via `splitTarget`, a chart goal line at `PLAN.goal`, and JSON export / import backup.

## Data model

State persisted under localStorage key `pushup_tracker_v1` (kept the same across the redesign, so existing progress carries over):

```js
{
  done:   { "<dayId>": true, ... },        // dayId is 1..(weeks*7)
  max:    { "<weekNumber>": <reps>, ... }, // weekNumber is 1..weeks
  seeded: true                             // guards the one-time Day 1 pre-check on first run
}
```

The program (`window.PLAN` in `plan.js`):

```js
{
  startDate: "YYYY-MM-DD",          // Day 1, must be a Saturday for the rotation to read right
  baseline: 2, goal: 25,            // drive the headline copy and the chart goal line
  pattern: ["standard","incline","standard","special","incline","standard","test"], // Sat..Fri
  cues: { standard, incline, negatives, tempo, decline },
  weeks: [ { n, maxNote, standard, incline, special:{name,target,cue?}, test }, ... ]
}
```

`maxNote` is only a label and chart guide. The Friday `max` value the user enters is the real signal; the app derives "current max" from the largest entered value (floored at `baseline`). A special day's cue comes from `special.cue` if present, otherwise it is chosen by reading the name (tempo / decline / negatives).

`plan.js` exposes a global on purpose so the app runs from `file://`, where `fetch` of a local JSON file is blocked. To lengthen or reshape the program, just edit the `weeks` array (and `goal`); the day count, the overall track ticks, and the chart columns all follow from `PLAN.weeks.length`. If you later add a dev server or bundler, you may migrate this to a real JSON import; if you do, keep `file://` working or update the README.

## Cloud sync (Supabase)

Optional, local-first, additive. localStorage stays the local source of truth; sync turns on only when a private code is set, and the app is fully functional offline and with sync off.

- Project `oyawlbgqatejasikumes` (org "My Org"). The state for a given code lives in one row of `public.tracker_state(sync_code text pk, state jsonb, updated_at)`.
- The table is locked: RLS is enabled with no policies, so the anon and authenticated roles cannot touch it directly. Access is only through two `SECURITY DEFINER` functions, `sync_pull(code)` and `sync_push(code, state)`, which gate by the secret code.
- The `sync` edge function (deployed with verify_jwt off, since the code is the auth) is the single public entry point. It calls those RPCs with the anon key and adds CORS. Client contract: `POST /functions/v1/sync` with body `{ op: "pull" | "push", code, state? }`.
- Client (`app.js`): the code is stored device-local via `StorageAPI.loadCode/saveCode/clearCode` (key `pushup_sync_code_v1`), never inside the synced blob. On load and on tab focus it pulls and merges; on change it pushes (debounced ~1s). `mergeState` unions `done` and keeps the higher `max` per week, so concurrent edits do not clobber. The endpoint URL is the only Supabase reference shipped in the client; no secret keys.
- Note: the auto-injected `SUPABASE_SERVICE_ROLE_KEY` returned "permission denied" in this fresh project, so the function uses the anon key plus the `SECURITY DEFINER` RPCs (a cleaner least-privilege pattern anyway). To change the backend, edit the edge function and the RPC migrations.
- Accepted advisory: the RPCs are intentionally anon-executable (the edge function calls them with the anon key), which Supabase flags as a WARN. Access is gated by the high-entropy secret code, inputs are validated, and `sync_push` caps payload size at ~200KB, so direct calls are bounded. This is the "private code" model the owner chose; revisit if the data ever becomes sensitive.

## Design system ("Ascent")

Do not restyle ad hoc. Reuse the tokens in `:root` at the top of `styles.css`.

- Theme: light, editorial, risograph-bright. Page is warm paper `--paper:#f4efe6`; raised surfaces are `--card` / `--card-2`.
- Palette as a SYSTEM, not one accent on gray: `--cobalt` (structure, today, primary action, the standard session), `--coral` (streak, the Friday rest plus max test), `--grape` (the special session), and `--lime` / `--lime-700` reserved as the single "logged / done" signal (done rows, the progress fill, logged chart bars). Session types stay color-coded consistently from the legend to the dots to the chart.
- Type: Space Grotesk (`--display`) for headlines and big numerals, Inter (`--text`) for body, Space Mono (`--mono`) for all data (dates, counts, percentages). Loaded from Google Fonts in `index.html`.
- Space and shape: a 4pt spacing scale (`--s1`..`--s10`), a five-step radius ramp (`--r-sm`..`--r-pill`), and a soft, slightly warm elevation set (`--e1`, `--e2`, `--e-pop`).
- Motion: a staggered `.rise` entrance, animated bars and track, a confetti burst on completion, all collapsing under `prefers-reduced-motion`. Keep tap targets at least 44px (day rows are 60px, the primary button 52px).
- Built mobile-first, container capped at 600px and centered on wide screens.
- Two other directions were explored (`apple`, `athletic`) and live in `design-concepts/` (gitignored, local only) for reference.

## Conventions

- Do not use em dashes anywhere in code comments, UI copy, docs, or commit messages. Use commas, periods, parentheses, or the middle dot.
- Keep it dependency-light. Vanilla JS unless a task clearly justifies more.
- Persistence goes only through `window.StorageAPI`. Do not call localStorage from `app.js` directly. This seam is what lets sync get added later in one place.

## Roadmap

Rough priority order. Each is self-contained.

1. JSON export and import. DONE. Footer has Export backup (downloads `state` as JSON) and Import backup (replaces this device's state from a file, after a confirm), both behind `StorageAPI`.
2. Per-day notes. A small expandable field on each day row to jot how the session felt (reps actually done, RPE, soreness). Store under `state.notes[dayId]`.
3. Edit-the-plan screen. A UI over `plan.js` so the user can adjust targets, the goal, and the start date without editing code, persisted alongside state.
4. Cross-device sync. DONE. Private-code sync on Supabase (see "Cloud sync" below), behind the `StorageAPI` seam, local-first and additive.
5. Daily reminders. A local notification nudging that day's target. Requires the PWA to be installed and notification permission. Degrade gracefully where unsupported.
6. Auto-progression helper. When a Friday max is logged, suggest next week's working reps (about two below the test) and optionally rewrite the displayed targets.
7. Self-host the fonts so the app looks right fully offline, not just functions. Currently fonts come from the CDN and fall back to system fonts when offline.

When picking up an item, confirm scope with the owner if it touches data shape or adds dependencies, then implement, then update README and this file.
