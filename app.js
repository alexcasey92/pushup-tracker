// app.js
// Builds the 42-day schedule from window.PLAN, renders the UI, and persists
// progress through window.StorageAPI. No framework, no build step.

(function () {
  const PLAN = window.PLAN;
  const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]; // index by Date.getDay()
  const MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];

  // ---------- build schedule ----------
  function parseStart(s) {
    const [y, m, d] = s.split("-").map(Number);
    return new Date(y, m - 1, d);
  }
  function addDays(date, n) {
    const x = new Date(date);
    x.setDate(x.getDate() + n);
    return x;
  }

  const START = parseStart(PLAN.startDate);
  const DAYS = [];
  for (let w = 0; w < PLAN.weeks.length; w++) {
    const cfg = PLAN.weeks[w];
    for (let i = 0; i < 7; i++) {
      const id = w * 7 + i + 1;
      const type = PLAN.pattern[i];
      let name, target, cue;
      if (type === "standard") { name = "Standard practice"; target = cfg.standard; cue = PLAN.cues.standard; }
      else if (type === "incline") { name = "Incline volume"; target = cfg.incline; cue = PLAN.cues.incline; }
      else if (type === "special") {
        name = cfg.special.name; target = cfg.special.target;
        cue = cfg.special.name.toLowerCase().includes("tempo") ? PLAN.cues.tempo : PLAN.cues.negatives;
      } else { name = "Rest + max test"; target = cfg.test; cue = PLAN.cues.test; }
      DAYS.push({ id, week: w + 1, type, name, target, cue, date: addDays(START, id - 1) });
    }
  }

  // ---------- state ----------
  let state = { done: {}, max: {}, seeded: false };
  let saveTimer = null;

  function loadState() {
    const p = window.StorageAPI.load();
    if (p) state = { done: p.done || {}, max: p.max || {}, seeded: !!p.seeded };
    // First ever run: Day 1 is already complete (it was done by hand).
    if (!state.seeded) { state.done["1"] = true; state.seeded = true; save(); }
  }
  function save() { window.StorageAPI.save(state); }
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 350); }

  // ---------- helpers ----------
  function sameDate(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }
  function dowLabel(d) { return DOW[d.getDay()]; }
  function todayDate() { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function doneCount() { return Object.values(state.done).filter(Boolean).length; }
  function weekDoneCount(w) { return DAYS.filter(d => d.week === w && state.done[d.id]).length; }
  function enteredMaxes() {
    return Object.values(state.max).filter(v => v != null && v !== "").map(Number);
  }
  function currentStreak() {
    const ids = DAYS.map(d => d.id).filter(id => state.done[id]).sort((a, b) => a - b);
    if (!ids.length) return 0;
    let s = 0, k = ids[ids.length - 1];
    while (state.done[k]) { s++; k--; }
    return s;
  }

  // ---------- render ----------
  function renderStats() {
    const done = doneCount();
    const streak = currentStreak();
    const ent = enteredMaxes();
    const curMax = ent.length ? Math.max(...ent, 2) : 2;
    document.getElementById("stats").innerHTML =
      '<div class="stat"><div class="lab">Days done</div><div class="val">' + done + '<small>/42</small></div></div>' +
      '<div class="stat streak"><div class="lab">Streak</div><div class="val">' + streak + '<small> ' + (streak === 1 ? "day" : "days") + '</small></div></div>' +
      '<div class="stat maxv"><div class="lab">Current max</div><div class="val">' + curMax + '</div></div>';
    const pct = Math.round(done / DAYS.length * 100);
    document.getElementById("pct").textContent = pct + "%";
    document.getElementById("overallbar").style.width = pct + "%";
  }

  function buildDayRow(d, now) {
    const isDone = !!state.done[d.id];
    const isToday = sameDate(d.date, now);
    const isPast = d.date < now && !isToday;
    let extra = "";
    if (d.type === "test") {
      const v = state.max[d.week] != null ? state.max[d.week] : "";
      extra = '<input class="minput" data-max="' + d.week + '" type="number" inputmode="numeric" min="0" placeholder="reps" value="' + v + '" onclick="event.stopPropagation()">';
    }
    return '<div class="day' + (isDone ? " done" : "") + (isToday ? " today-row" : "") + (isPast && !isDone ? " past" : "") +
      '" data-day="' + d.id + '" data-type="' + d.type + '">' +
      '<span class="dot"></span>' +
      '<div class="date"><b>' + dowLabel(d.date) + '</b>' + MON[d.date.getMonth()] + ' ' + d.date.getDate() + '</div>' +
      '<div class="info"><div class="nm">' + d.name + '</div><div class="tg">' + d.target + extra + '</div></div>' +
      '<div class="check"><svg viewBox="0 0 24 24" fill="none"><path d="M4 12.5l5 5L20 6.5" stroke="#10120c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '</div>';
  }

  function renderToday(now) {
    const el = document.getElementById("todayCard");
    const first = DAYS[0].date;
    let d = DAYS.find(x => sameDate(x.date, now));
    let preface = "Today";
    if (!d) {
      if (now < first) { d = DAYS[0]; preface = "First up"; }
      else {
        const ent = enteredMaxes();
        const curMax = ent.length ? Math.max(...ent, 2) : 2;
        el.innerHTML = '<div class="today"><span class="badge">Program complete</span>' +
          '<div class="type" style="margin-top:16px">Final recorded max</div>' +
          '<div class="target">' + curMax + ' <span style="font-size:18px;color:var(--muted)">push-ups</span></div>' +
          '<div class="cue">Keep the rotation going and make them harder: feet elevated, slow tempo, then decline reps.</div></div>';
        return;
      }
    }
    const isDone = !!state.done[d.id];
    const rest = d.type === "test";
    let testInput = "";
    if (rest) {
      const v = state.max[d.week] != null ? state.max[d.week] : "";
      testInput = '<div class="testin"><input id="todayMax" type="number" inputmode="numeric" min="0" placeholder="0" value="' + v + '"><label>push-ups in one all-out set</label></div>';
    }
    el.innerHTML = '<div class="today' + (rest ? " rest" : "") + '">' +
      '<span class="badge">' + preface + ' · ' + dowLabel(d.date) + ' ' + MON[d.date.getMonth()] + ' ' + d.date.getDate() + '</span>' +
      '<div class="type">Week ' + d.week + ' · ' + d.name + '</div>' +
      '<div class="target">' + d.target + '</div>' +
      '<div class="cue">' + d.cue + '</div>' +
      testInput +
      '<button class="btn ' + (isDone ? "done" : "todo") + '" id="todayBtn" data-day="' + d.id + '">' +
      (isDone ? "Done ✓ · tap to undo" : "Mark today done") + '</button>' +
      '</div>';
    const ti = document.getElementById("todayMax");
    if (ti) ti.addEventListener("input", e => setMax(d.week, e.target.value));
  }

  function renderWeeks(now) {
    const host = document.getElementById("weeks");
    host.innerHTML = PLAN.weeks.map((cfg, wi) => {
      const w = wi + 1;
      const dc = weekDoneCount(w);
      const rows = DAYS.filter(x => x.week === w).map(x => buildDayRow(x, now)).join("");
      return '<div class="week rise" style="animation-delay:' + (0.05 + wi * 0.05) + 's">' +
        '<div class="week-head">' +
        '<div class="wn">' + String(w).padStart(2, "0") + '</div>' +
        '<div class="meta"><div class="ttl">Week ' + w + ' · target max ~' + cfg.maxNote + '</div>' +
        '<div class="mini"><i style="width:' + (dc / 7 * 100) + '%"></i></div></div>' +
        '<div class="cnt">' + dc + '/7</div>' +
        '</div>' + rows + '</div>';
    }).join("");
  }

  function renderChart() {
    const host = document.getElementById("chart");
    const pts = [{ lb: "Start", v: 2, start: true }];
    for (let w = 1; w <= PLAN.weeks.length; w++) {
      const v = state.max[w];
      pts.push({ lb: "W" + w, v: (v != null && v !== "") ? Number(v) : null });
    }
    const vals = pts.map(p => p.v).filter(v => v != null);
    const top = Math.max(12, ...vals);
    host.innerHTML = pts.map(p => {
      const empty = p.v == null;
      const h = empty ? 6 : Math.max(6, p.v / top * 100);
      return '<div class="col ' + (p.start ? "start" : "") + (empty ? " empty" : "") + '">' +
        '<div class="v ' + (empty ? "empty" : "") + '">' + (empty ? "·" : p.v) + '</div>' +
        '<div class="br" style="height:' + h + '%"></div>' +
        '<div class="lb">' + p.lb + '</div></div>';
    }).join("");
  }

  function renderAll() {
    const now = todayDate();
    renderStats();
    renderToday(now);
    renderWeeks(now);
    renderChart();
  }

  // ---------- actions ----------
  function toggleDay(id) {
    if (state.done[id]) delete state.done[id]; else state.done[id] = true;
    saveSoon();
    renderAll();
  }
  function setMax(w, val) {
    if (val === "" || val == null) delete state.max[w];
    else state.max[w] = Math.max(0, parseInt(val, 10) || 0);
    saveSoon();
    renderStats();
    renderChart();
  }

  // ---------- events ----------
  document.addEventListener("click", e => {
    const btn = e.target.closest("#todayBtn");
    if (btn) { toggleDay(parseInt(btn.dataset.day, 10)); return; }
    const row = e.target.closest(".day");
    if (row) { toggleDay(parseInt(row.dataset.day, 10)); return; }
  });
  document.addEventListener("input", e => {
    const mi = e.target.closest(".minput");
    if (mi) setMax(parseInt(mi.dataset.max, 10), e.target.value);
  });
  document.getElementById("reset").addEventListener("click", () => {
    if (confirm("Reset every check-off and recorded max? This cannot be undone.")) {
      state = { done: {}, max: {}, seeded: true };
      window.StorageAPI.clear();
      save();
      renderAll();
    }
  });

  // ---------- data backup: export / import (roadmap #1) ----------
  // Local-first backup. Export writes the current state to a JSON file you can
  // keep or carry to another device. Import replaces this device's state from a
  // file. Writes still go through StorageAPI.save, so that stays the only seam.
  function exportState() {
    const payload = JSON.stringify(state, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const d = new Date();
    const stamp = d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
    const a = document.createElement("a");
    a.href = url;
    a.download = "the-climb-backup-" + stamp + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function importStateFromText(text) {
    let parsed;
    try { parsed = JSON.parse(text); } catch (e) { return false; }
    if (!parsed || typeof parsed !== "object") return false;
    const done = (parsed.done && typeof parsed.done === "object") ? parsed.done : {};
    const max = (parsed.max && typeof parsed.max === "object") ? parsed.max : {};
    state = { done: done, max: max, seeded: true };
    save();
    renderAll();
    return true;
  }

  document.getElementById("export").addEventListener("click", exportState);
  const importInput = document.getElementById("importFile");
  document.getElementById("import").addEventListener("click", () => importInput.click());
  importInput.addEventListener("change", () => {
    const file = importInput.files && importInput.files[0];
    if (!file) return;
    if (!confirm("Load this backup? It replaces the progress currently on this device.")) {
      importInput.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importStateFromText(String(reader.result));
      alert(ok ? "Backup loaded." : "That file could not be read as a valid backup.");
      importInput.value = "";
    };
    reader.readAsText(file);
  });

  // ---------- offline / installable (only when served over http(s)) ----------
  function registerSW() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
  }

  // ---------- boot ----------
  loadState();
  renderAll();
  registerSW();
})();
