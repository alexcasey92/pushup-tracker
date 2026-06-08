// plan.js
// The whole 6-week program lives here. Edit this file to change the schedule,
// targets, or cues without touching the app logic.
//
// Exposed as a global (window.PLAN) on purpose: that lets index.html run by
// double-clicking it from disk (file://), where fetch() of a local JSON file is
// blocked by the browser. If you later add a bundler or a dev server, this can
// become a JSON file loaded with import/fetch. See CLAUDE.md.

window.PLAN = {
  // Day 1 of the program. Format YYYY-MM-DD. Local time.
  startDate: "2026-06-06",

  // The 7-day rotation, indexed Sat..Fri (program starts on a Saturday).
  // "special" pulls its name/target from each week's `special` field below.
  pattern: ["standard", "incline", "standard", "special", "incline", "standard", "test"],

  // Short form reminder shown on the Today card, keyed by movement.
  cues: {
    standard:  "Stop one rep before failure. Full lockout at the top.",
    incline:   "Hands on a counter or table. Higher surface is easier.",
    negatives: "Lower as slowly as you can, then reset from your knees.",
    tempo:     "Slow and controlled, full range every rep.",
    test:      "One all-out set of standard push-ups. Record the number."
  },

  // One entry per week. `maxNote` is the rough expected max used for the week
  // label and the chart guide. The Friday test is what actually drives reps.
  weeks: [
    { n: 1, maxNote: 2,  standard: "5 × 1-2", incline: "4 × 6",   special: { name: "Negatives",  target: "4 × 3 · 4s down" }, test: "Max test" },
    { n: 2, maxNote: 3,  standard: "5 × 2",   incline: "4 × 8",   special: { name: "Negatives",  target: "4 × 4 · 5s down" }, test: "Max test" },
    { n: 3, maxNote: 4,  standard: "5 × 3",   incline: "4 × 10",  special: { name: "Negatives",  target: "3 × 5 · 5s down" }, test: "Max test" },
    { n: 4, maxNote: 6,  standard: "5 × 4",   incline: "3 × 12",  special: { name: "Negatives",  target: "3 × 5 · 6s down" }, test: "Max test" },
    { n: 5, maxNote: 8,  standard: "5 × 5",   incline: "4 × 8 low", special: { name: "Tempo reps", target: "4 × 5 slow" },   test: "Max test" },
    { n: 6, maxNote: 10, standard: "4 × 6-8", incline: "4 × 10",  special: { name: "Tempo reps", target: "4 × 6 slow" },     test: "Aim for 10+" }
  ]
};
