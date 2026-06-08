// storage.js
// Persistence layer. Currently backed by localStorage (per browser, per device,
// works offline, no server). The rest of the app only talks to this interface,
// so swapping in IndexedDB or a sync backend later means changing only this file.
//
// State shape:
//   { done: { "<dayId>": true, ... }, max: { "<weekNumber>": <reps>, ... }, seeded: boolean }

window.StorageAPI = {
  KEY: "pushup_tracker_v1",

  load() {
    try {
      const raw = localStorage.getItem(this.KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      console.warn("load failed", e);
      return null;
    }
  },

  save(state) {
    try {
      localStorage.setItem(this.KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("save failed", e);
    }
  },

  clear() {
    try {
      localStorage.removeItem(this.KEY);
    } catch (e) {
      console.warn("clear failed", e);
    }
  }
};
