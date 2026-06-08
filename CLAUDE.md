# CLAUDE.md

Brief for Claude Code working in this repo. Read this before making changes.

## What this is

A single-page static web app that tracks a 6-week push-up progression. No framework, no bundler, no build step. Open `index.html` and it runs. Progress persists in localStorage. It is PWA-ready (manifest plus service worker) so it can install to a phone home screen and work offline.

The owner is not a beginner with code, so keep changes clean, commented where non-obvious, and avoid introducing heavy tooling unless a task explicitly calls for it.

## How to run and verify

- Open `index.html` directly, or serve with `npx serve .` / `python3 -m http.server 8000`.
- The service worker only registers over http(s), never on `file://` (guarded in `app.js`). When you change cached assets, bump the `CACHE` constant in `sw.js`.
- There is no test suite yet. If you add build tooling, also add a way to run it that is documented in the README.

## Architecture

```
index.html   shell, loads styles + plan.js + storage.js + app.js (in that order)
plan.js      window.PLAN, the entire training program as data
storage.js   window.StorageAPI, the only thing that touches persistence
app.js       IIFE: builds the schedule from PLAN, renders, handles input
styles.css   design tokens as CSS variables, then component styles
sw.js        offline cache
manifest.webmanifest, icon.svg   install metadata
```

Data flow: `app.js` reads `window.PLAN` to build a flat `DAYS` array of 42 entries, loads saved state via `window.StorageAPI`, and re-renders the whole view on every change. Rendering is full innerHTML replacement of four regions (`#stats`, `#todayCard`, `#weeks`, `#chart`). It is small enough that this is fine; do not add a virtual DOM.

## Data model

State persisted under localStorage key `pushup_tracker_v1`:

```js
{
  done:   { "<dayId>": true, ... },   // dayId is 1..42
  max:    { "<weekNumber>": <reps>, ... }, // weekNumber is 1..6
  seeded: true   // guards the one-time Day 1 pre-check on first run
}
```

The program (`window.PLAN` in `plan.js`):

```js
{
  startDate: "YYYY-MM-DD",          // Day 1, must be a Saturday for the rotation to read right
  pattern: ["standard","incline","standard","special","incline","standard","test"], // Sat..Fri
  cues: { standard, incline, negatives, tempo, test },
  weeks: [ { n, maxNote, standard, incline, special:{name,target}, test }, ... x6 ]
}
```

`maxNote` is only a label and chart guide. The Friday `max` value the user enters is the real signal; the app derives "current max" from the largest entered value (floored at the baseline of 2).

`plan.js` exposes a global on purpose so the app runs from `file://`, where `fetch` of a local JSON file is blocked. If you introduce a dev server or bundler, you may migrate it to a real JSON import; if you do, keep `file://` working or update the README to drop that option.

## Design system

Do not restyle ad hoc. Reuse the tokens in `:root` at the top of `styles.css`.

- Theme: dark, warm-charcoal, athletic. Background `--bg: #100f0c`.
- Accents: lime `--lime: #cbf23a` for progress, completion, and primary actions. Ember `--ember: #ff7a45` used sparingly for the streak.
- Type: Bricolage Grotesque for display and big numbers, Space Mono for data and labels, Hanken Grotesk for body. Loaded from Google Fonts in `index.html`.
- Built mobile-first, container capped at 600px.
- Keep tap targets at least about 44px. New rows or buttons should match the existing radius, spacing, and motion.

## Conventions

- Do not use em dashes anywhere in code comments, UI copy, docs, or commit messages. Use commas, periods, parentheses, or the middle dot.
- Keep it dependency-light. Vanilla JS unless a task clearly justifies more.
- Persistence goes only through `window.StorageAPI`. Do not call localStorage from `app.js` directly. This seam is what lets sync get added later in one place.

## Roadmap

Rough priority order. Each is self-contained.

1. JSON export and import. DONE. The footer has Export backup (downloads `state` as JSON) and Import backup (replaces this device's state from a file, after a confirm). Import still writes through `StorageAPI.save`, so that stays the only persistence seam. Validation is lenient: it accepts any object with `done` / `max` objects and re-seeds the rest.
2. Per-day notes. A small expandable field on each day row to jot how the session felt (reps actually done, RPE, soreness). Store under `state.notes[dayId]`.
3. Edit-the-plan screen. A UI over `plan.js` so the user can adjust targets and the start date without editing code, persisted alongside state.
4. Cross-device sync. Behind the `StorageAPI` seam. Options to weigh and discuss before building: a tiny serverless key-value store with a private code, a user-owned cloud file (for example a single JSON in their own storage), or a sync service. Keep the local-first behavior; sync should be additive, not required.
5. Daily reminders. A local notification nudging that day's target. Requires the PWA to be installed and notification permission. Degrade gracefully where unsupported.
6. Auto-progression helper. When a Friday max is logged, suggest next week's working reps (about two below the test) and optionally rewrite the displayed targets.
7. Self-host the fonts so the app looks right fully offline, not just functions. Currently fonts come from the CDN and fall back to system fonts when offline.

When picking up an item, confirm scope with the owner if it touches data shape or adds dependencies, then implement, then update README and this file.
