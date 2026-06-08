# The Climb · Push-up Builder

A 6-week push-up progression tracker. Tap each day as you finish it, log your weekly max test, and watch your progress bars and max-over-time chart fill in. Built as a single-page static web app with no framework and no build step. Progress saves locally in the browser.

The plan goes from a max of about 2 reps to a clean set of 25 over twelve weeks, mixing standard push-ups, incline volume, slow negatives, tempo work, and decline (feet up) push-ups, with a rest-and-test day every Friday.

## Run it

This is plain HTML, CSS, and JavaScript. Three ways to open it:

1. Quickest: double-click `index.html`. It opens in your browser and works fully. (Offline install via service worker is off in this mode, see below.)
2. Local server (recommended, enables install and offline):
   ```
   npx serve .
   ```
   or
   ```
   python3 -m http.server 8000
   ```
   then open the printed URL.
3. Deploy the folder as a static site (GitHub Pages, Netlify, Vercel, Cloudflare Pages). No configuration needed, it is all static files.

## Install on your phone

Once it is served over https (any of the deploy options above, or a tunnel to your local server):

- iPhone: open in Safari, tap Share, then Add to Home Screen.
- Android: open in Chrome, tap the menu, then Install app or Add to Home Screen.

It then runs full screen like a normal app and works offline thanks to `sw.js`.

## Edit the program

Open `plan.js`. Everything about the schedule lives there: the start date, the weekly targets, the day rotation, and the form cues. Change a number, save, reload. No other file needs touching.

## How your data is stored

Check-offs and max scores are kept in your browser's localStorage under the key `pushup_tracker_v1`. This means:

- It persists across reloads and restarts.
- It is per browser and per device, so your phone and laptop will not sync on their own.
- Clearing site data, or the Reset button in the app, wipes it.

### Backup and restore

Use **Export backup** in the footer to download your progress as a JSON file, and **Import backup** to load it back (on this device later, or on another device). This is the simplest way to move data between devices by hand, and your safety net if site data ever gets cleared.

### Cloud sync (optional)

For automatic cross-device sync, open the **Sync** section and connect a private code (use the same code on each device to link them). It is local-first and additive: the app keeps working offline and with sync off, using localStorage as the local source of truth. When connected, it merges rather than overwrites (your completed days are unioned and each week keeps its highest max), so a change on one device is never lost. Data lives in Supabase behind a code-gated function. Keep your code secret: anyone who has it can read your progress. Backend details are in `CLAUDE.md`.

## Files

```
index.html            page shell, loads everything
styles.css            all styling and the design tokens (CSS variables)
plan.js               the editable 12-week program (window.PLAN)
storage.js            persistence layer (localStorage today, swappable)
app.js                schedule build, rendering, and interactions
manifest.webmanifest  PWA metadata for installing to a home screen
sw.js                 offline cache (active only when served over http/https)
icon.svg              app icon and favicon
CALENDAR.md           the plain-text version of the 6-week plan
CLAUDE.md             brief and roadmap for extending this with Claude Code
```

## Taking it further

`CLAUDE.md` is written for Claude Code. Open this folder with Claude Code and ask it to pick up any item from the roadmap there (per-day notes, cross-device sync, daily reminders, an edit-the-plan screen, and more).
