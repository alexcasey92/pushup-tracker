// plan.js
// The whole 12-week program lives here. Edit this file to change the schedule,
// targets, goal, or cues without touching the app logic.
//
// Exposed as a global (window.PLAN) on purpose: that lets index.html run by
// double-clicking it from disk (file://), where fetch() of a local JSON file is
// blocked by the browser. If you later add a bundler or a dev server, this can
// become a JSON file loaded with import/fetch. See CLAUDE.md.

window.PLAN = {
  // Day 1 of the program. Format YYYY-MM-DD. Local time.
  // Must be a Saturday for the Sat..Fri rotation below to read right.
  startDate: "2026-06-06",

  // The journey: start at a max of `baseline`, finish at a clean set of `goal`.
  // These drive the headline copy, the chart goal line, and the goal note.
  baseline: 2,
  goal: 25,

  // The 7-day rotation, indexed Sat..Fri (program starts on a Saturday).
  // "special" pulls its name/target (and optional cue) from each week's
  // `special` field below.
  pattern: ["standard", "incline", "standard", "special", "incline", "standard", "test"],

  // Short form reminder shown on the Today card, keyed by movement. A week's
  // `special` may also carry its own `cue`; if it does not, the app picks one
  // from here by reading the special's name (tempo / decline / negatives).
  cues: {
    standard:  "Stop one rep before failure. Full lockout at the top.",
    incline:   "Hands on a counter or table. Higher surface is easier.",
    negatives: "Lower as slowly as you can, then reset from your knees.",
    tempo:     "Slow and controlled, full range every rep.",
    decline:   "Feet up on a step or chair. Lower under control, press to a full lockout."
  },

  // One entry per week. `maxNote` is the rough expected max used for the week
  // label and the chart guide. The Friday test is what actually drives reps:
  // set next week's working reps off your real number, not the estimate.
  //
  // Weeks 1 to 6 build from a max of 2 to about 10. Weeks 7 to 12 push on from
  // 10 toward a clean set of 25, swapping in tempo work and decline (feet up)
  // push-ups once flat reps are easy.
  weeks: [
    { n: 1,  maxNote: 2,  standard: "5 × 1-2",   incline: "4 × 6",     special: { name: "Negatives",        target: "4 × 3 · 4s down" }, test: "Max test" },
    { n: 2,  maxNote: 3,  standard: "5 × 2",     incline: "4 × 8",     special: { name: "Negatives",        target: "4 × 4 · 5s down" }, test: "Max test" },
    { n: 3,  maxNote: 4,  standard: "5 × 3",     incline: "4 × 10",    special: { name: "Negatives",        target: "3 × 5 · 5s down" }, test: "Max test" },
    { n: 4,  maxNote: 6,  standard: "5 × 4",     incline: "3 × 12",    special: { name: "Negatives",        target: "3 × 5 · 6s down" }, test: "Max test" },
    { n: 5,  maxNote: 8,  standard: "5 × 5",     incline: "4 × 8 low", special: { name: "Tempo reps",       target: "4 × 5 slow" },      test: "Max test" },
    { n: 6,  maxNote: 10, standard: "4 × 6-8",   incline: "4 × 10",    special: { name: "Tempo reps",       target: "4 × 6 slow" },      test: "Max test" },
    { n: 7,  maxNote: 12, standard: "5 × 7",     incline: "4 × 12",    special: { name: "Tempo reps",       target: "4 × 7 slow" },      test: "Max test" },
    { n: 8,  maxNote: 14, standard: "5 × 8",     incline: "4 × 12",    special: { name: "Decline negatives", target: "3 × 5 · 5s down" }, test: "Max test" },
    { n: 9,  maxNote: 17, standard: "5 × 10",    incline: "4 × 14",    special: { name: "Tempo reps",       target: "4 × 8 slow" },      test: "Max test" },
    { n: 10, maxNote: 20, standard: "5 × 12",    incline: "4 × 15",    special: { name: "Decline push-ups",  target: "4 × 6" },           test: "Max test" },
    { n: 11, maxNote: 22, standard: "4 × 13",    incline: "4 × 16",    special: { name: "Tempo reps",       target: "4 × 10 slow" },     test: "Max test" },
    { n: 12, maxNote: 25, standard: "4 × 15-17", incline: "4 × 18",    special: { name: "Decline push-ups",  target: "4 × 8" },           test: "Aim for 25+" }
  ]
};
