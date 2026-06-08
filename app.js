// app.js
// Builds the schedule from window.PLAN, renders the "Ascent" UI, and persists
// progress through window.StorageAPI. No framework, no build step.
//
// The look (paper surfaces, cobalt primary, coral accent, one chartreuse "done"
// signal) lives in styles.css. This file owns the data: build, state, render,
// and the interactions (toggle a day, log a max, export / import, reset).

(function () {
  "use strict";

  var PLAN = window.PLAN;
  var DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]; // index by Date.getDay()
  var MON = ["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
  var BASELINE = (PLAN.baseline != null) ? PLAN.baseline : 2;
  var GOAL = (PLAN.goal != null) ? PLAN.goal : 25;

  // ---------- build schedule ----------
  function parseStart(s) {
    var p = s.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }
  function addDays(date, n) {
    var x = new Date(date);
    x.setDate(x.getDate() + n);
    return x;
  }
  // Pick the cue for a "special" day: an explicit cue on the week wins, else we
  // read the movement name (tempo / decline / negatives).
  function specialCue(sp) {
    if (sp.cue) return sp.cue;
    var nm = sp.name.toLowerCase();
    if (nm.indexOf("tempo") > -1) return PLAN.cues.tempo;
    if (nm.indexOf("decline") > -1 || nm.indexOf("feet") > -1) return PLAN.cues.decline || PLAN.cues.negatives;
    return PLAN.cues.negatives;
  }

  var START = parseStart(PLAN.startDate);
  var DAYS = [];
  for (var w = 0; w < PLAN.weeks.length; w++) {
    var cfg = PLAN.weeks[w];
    for (var i = 0; i < 7; i++) {
      var id = w * 7 + i + 1;
      var type = PLAN.pattern[i];
      var name, target, cue;
      if (type === "standard") { name = "Standard practice"; target = cfg.standard; cue = PLAN.cues.standard; }
      else if (type === "incline") { name = "Incline volume"; target = cfg.incline; cue = PLAN.cues.incline; }
      else if (type === "special") { name = cfg.special.name; target = cfg.special.target; cue = specialCue(cfg.special); }
      else { name = "Rest + max test"; target = cfg.test; cue = PLAN.cues.test || "One all-out set. Record the number."; }
      DAYS.push({ id: id, week: w + 1, type: type, name: name, target: target, cue: cue, date: addDays(START, id - 1) });
    }
  }

  // ---------- state ----------
  var state = { done: {}, max: {}, seeded: false };
  var saveTimer = null;

  function loadState() {
    var p = window.StorageAPI.load();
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
  function dow(d) { return DOW[d.getDay()]; }
  function todayDate() { var t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
  function doneCount() { var n = 0; for (var k in state.done) { if (state.done[k]) n++; } return n; }
  function weekDone(wn) { return DAYS.filter(function (d) { return d.week === wn && state.done[d.id]; }).length; }
  function enteredMaxes() {
    var a = []; for (var k in state.max) { var v = state.max[k]; if (v != null && v !== "") a.push(Number(v)); } return a;
  }
  function curMax() { var e = enteredMaxes(); return e.length ? Math.max.apply(null, e.concat([BASELINE])) : BASELINE; }
  function currentStreak() {
    var ids = DAYS.map(function (d) { return d.id; }).filter(function (id) { return state.done[id]; }).sort(function (a, b) { return a - b; });
    if (!ids.length) return 0;
    var s = 0, k = ids[ids.length - 1];
    while (state.done[k]) { s++; k--; }
    return s;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  // split a target like "5 × 3" so the set count and the cross can be colored
  function splitTarget(t) {
    var m = /^(\d+)\s*(×|x)\s*(.+)$/.exec(t);
    if (m) { return '<span class="num">' + m[1] + '</span><span class="x">×</span> ' + esc(m[3]); }
    return esc(t);
  }
  var CHK = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // What the Today card focuses on: the real calendar day if the program is
  // running, the first day if we are before the start, or "done" if it is over.
  function resolveFocus(now) {
    var d = DAYS.find(function (x) { return sameDate(x.date, now); });
    if (d) return { day: d, mode: "today" };
    if (now < DAYS[0].date) return { day: DAYS[0], mode: "first" };
    return { day: null, mode: "done" };
  }

  // ---------- render: stats + overall ----------
  function stat(cls, lab, val, extra, delay) {
    return '<div class="stat ' + cls + ' rise" style="animation-delay:' + delay + 's">' +
      '<div class="lab">' + lab + '</div><div class="val">' + val + '</div>' + (extra || "") + '</div>';
  }
  function renderStats() {
    var done = doneCount(), streak = currentStreak(), max = curMax();
    var spark = "";
    for (var i = 6; i >= 0; i--) { spark += '<i class="' + (i < streak ? "on" : "") + '"></i>'; }
    document.getElementById("stats").innerHTML =
      stat("s-days", "Days done", done + '<small>/' + DAYS.length + '</small>', "", .08) +
      stat("s-streak", "Streak", streak + '<small> ' + (streak === 1 ? "day" : "days") + '</small>', '<div class="spark">' + spark + '</div>', .11) +
      stat("s-max", "Current max", String(max), "", .14);
    var pct = Math.round(done / DAYS.length * 100);
    document.getElementById("pct").textContent = pct + "%";
    document.getElementById("overallbar").style.width = pct + "%";
    var ticks = "";
    for (var t = 0; t < PLAN.weeks.length; t++) { ticks += "<span></span>"; }
    document.getElementById("ticks").innerHTML = ticks;
  }

  // ---------- render: today hero ----------
  function renderToday(now) {
    var el = document.getElementById("todayCard");
    var f = resolveFocus(now);
    var icon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

    if (f.mode === "done") {
      var max = curMax();
      el.innerHTML =
        '<section class="today">' +
          '<div class="toprow"><span class="badge">Program complete</span></div>' +
          '<div class="type">Final recorded max</div>' +
          '<div class="target"><span class="num">' + max + '</span> <span class="unit">push-ups</span></div>' +
          '<div class="cue">' + icon + '<span>Keep the rotation going and make them harder: feet elevated, slow tempo, then decline reps.</span></div>' +
        '</section>';
      return;
    }

    var d = f.day;
    var isDone = !!state.done[d.id];
    var rest = (d.type === "test");
    var preface = (f.mode === "first") ? "First up" : "Today";

    var testInput = "";
    if (rest) {
      var v = (state.max[d.week] != null) ? state.max[d.week] : "";
      testInput =
        '<div class="testin">' +
          '<div class="field">' +
            '<button type="button" id="maxMinus" aria-label="decrease">–</button>' +
            '<input id="todayMax" type="number" inputmode="numeric" min="0" placeholder="0" value="' + v + '" aria-label="push-ups in one all-out set">' +
            '<button type="button" id="maxPlus" aria-label="increase">+</button>' +
          '</div>' +
          '<label>push-ups in one all-out set</label>' +
        '</div>';
    }

    var target = rest ? ('<span class="num">' + esc(d.target) + '</span>') : splitTarget(d.target);

    el.innerHTML =
      '<section class="today' + (rest ? " rest" : "") + '">' +
        '<div class="toprow">' +
          '<span class="badge">' + preface + ' · ' + dow(d.date) + ' ' + MON[d.date.getMonth()] + ' ' + d.date.getDate() + '</span>' +
          '<span class="chiptype">Week ' + d.week + '</span>' +
        '</div>' +
        '<div class="type">' + esc(d.name) + '</div>' +
        '<div class="target">' + target + '</div>' +
        '<div class="cue">' + icon + '<span>' + esc(d.cue) + '</span></div>' +
        testInput +
        '<button class="btn ' + (isDone ? "done" : "todo") + '" id="todayBtn" type="button" data-day="' + d.id + '">' +
          (isDone ? (CHK + ' Done · tap to undo') : 'Mark today done') +
        '</button>' +
      '</section>';

    if (rest) {
      var ti = document.getElementById("todayMax");
      ti.addEventListener("input", function (e) { setMax(d.week, e.target.value); });
      document.getElementById("maxPlus").addEventListener("click", function () { ti.value = (parseInt(ti.value || "0", 10) + 1); setMax(d.week, ti.value); });
      document.getElementById("maxMinus").addEventListener("click", function () { ti.value = Math.max(0, (parseInt(ti.value || "0", 10) - 1)); setMax(d.week, ti.value); });
    }
  }

  // ---------- render: weeks ----------
  function renderWeeks(now) {
    var host = document.getElementById("weeks");
    var f = resolveFocus(now);
    var activeWeek = f.day ? f.day.week : -1;
    host.innerHTML = PLAN.weeks.map(function (cfg, wi) {
      var wn = wi + 1;
      var dc = weekDone(wn);
      var complete = dc === 7;
      var active = (wn === activeWeek);
      var rows = DAYS.filter(function (x) { return x.week === wn; }).map(function (x) { return buildRow(x, now, f); }).join("");
      var cls = "week rise" + (active ? " active" : "") + (complete ? " complete" : "");
      return '<div class="' + cls + '" style="animation-delay:' + (0.04 + wi * 0.03) + 's">' +
        '<div class="week-head">' +
          '<div class="wn">' + String(wn).padStart(2, "0") + '</div>' +
          '<div class="meta">' +
            '<div class="ttl">Week ' + wn + ' · target max ~' + cfg.maxNote + '</div>' +
            '<div class="mini"><i style="width:' + (dc / 7 * 100) + '%"></i></div>' +
          '</div>' +
          '<div class="cnt"><b>' + dc + '</b>/7</div>' +
        '</div>' + rows + '</div>';
    }).join("");
  }

  function buildRow(d, now, f) {
    var isDone = !!state.done[d.id];
    var isToday = (f.mode === "today" && f.day && d.id === f.day.id);
    var isPast = (d.date < now) && !sameDate(d.date, now) && !isToday;
    var extra = "";
    if (d.type === "test") {
      var v = (state.max[d.week] != null) ? state.max[d.week] : "";
      extra = ' <input class="minput" data-max="' + d.week + '" type="number" inputmode="numeric" min="0" placeholder="reps" value="' + v + '" aria-label="week ' + d.week + ' max" onclick="event.stopPropagation()">';
    }
    var cls = "day" + (isDone ? " done" : "") + (isToday ? " today-row" : "") + ((isPast && !isDone) ? " past" : "");
    return '<div class="' + cls + '" data-day="' + d.id + '" data-type="' + d.type + '" tabindex="0" role="button" aria-pressed="' + isDone + '">' +
      '<span class="dot" aria-hidden="true"></span>' +
      '<div class="date"><b>' + dow(d.date) + '</b>' + MON[d.date.getMonth()] + ' ' + d.date.getDate() + '</div>' +
      '<div class="info"><div class="nm">' + esc(d.name) + '</div><div class="tg">' + splitTarget(d.target) + extra + '</div></div>' +
      '<div class="check">' + CHK + '</div>' +
    '</div>';
  }

  // ---------- render: chart ----------
  function renderChart() {
    var host = document.getElementById("chart");
    var pts = [{ lb: "Start", v: BASELINE, start: true }];
    for (var w = 1; w <= PLAN.weeks.length; w++) {
      var v = state.max[w];
      pts.push({ lb: "W" + w, v: (v != null && v !== "") ? Number(v) : null });
    }
    var vals = pts.map(function (p) { return p.v; }).filter(function (v) { return v != null; });
    var top = Math.max.apply(null, [GOAL].concat(vals));
    var goalPct = 100 - (GOAL / top * 100);
    host.innerHTML =
      '<div class="goal-line" style="top:' + Math.max(0, goalPct) + '%"><span>goal ' + GOAL + '</span></div>' +
      pts.map(function (p) {
        var empty = (p.v == null);
        var h = empty ? 6 : Math.max(6, p.v / top * 100);
        return '<div class="col ' + (p.start ? "start" : "") + (empty ? " empty" : "") + '">' +
          '<div class="v ' + (empty ? "empty" : "") + '">' + (empty ? "·" : p.v) + '</div>' +
          '<div class="br" data-h="' + h + '"></div>' +
          '<div class="lb">' + p.lb + '</div></div>';
      }).join("");
    document.getElementById("chartNow").textContent = "now " + curMax();
    // animate bar heights after paint
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        host.querySelectorAll(".br").forEach(function (b) { b.style.height = b.getAttribute("data-h") + "%"; });
      });
    });
  }

  function renderAll() {
    var now = todayDate();
    renderStats();
    renderToday(now);
    renderWeeks(now);
    renderChart();
  }

  // ---------- actions ----------
  function toggleDay(id, originEl) {
    var wasDone = !!state.done[id];
    if (wasDone) delete state.done[id]; else state.done[id] = true;
    saveSoon();
    if (!wasDone) celebrate(originEl);
    renderAll();
  }
  function setMax(wn, val) {
    if (val === "" || val == null) delete state.max[wn];
    else state.max[wn] = Math.max(0, parseInt(val, 10) || 0);
    saveSoon();
    renderStats();
    renderChart();
  }

  // confetti burst at the toggled element (delightful completion feedback)
  function celebrate(el) {
    if (!el) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var rect = el.getBoundingClientRect();
    var host = document.createElement("div");
    host.className = "burst";
    host.style.position = "fixed";
    host.style.left = "0"; host.style.right = "0";
    host.style.top = (rect.top + rect.height / 2) + "px";
    var colors = ["var(--lime)", "var(--cobalt)", "var(--coral)", "var(--grape)", "var(--lime-700)"];
    for (var i = 0; i < 11; i++) {
      var c = document.createElement("i");
      c.style.background = colors[i % colors.length];
      c.style.animationDelay = (i * 0.012) + "s";
      c.style.transform = "translateX(" + ((i - 5) * 12) + "px)";
      host.appendChild(c);
    }
    document.body.appendChild(host);
    setTimeout(function () { host.remove(); }, 1000);
  }

  // ---------- data backup: export / import (roadmap #1) ----------
  // Local-first backup. Export writes the current state to a JSON file you can
  // keep or carry to another device. Import replaces this device's state from a
  // file. Writes still go through StorageAPI.save, so that stays the only seam.
  function exportState() {
    var payload = JSON.stringify(state, null, 2);
    var blob = new Blob([payload], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var d = new Date();
    var stamp = d.getFullYear() + "-" +
      String(d.getMonth() + 1).padStart(2, "0") + "-" +
      String(d.getDate()).padStart(2, "0");
    var a = document.createElement("a");
    a.href = url;
    a.download = "the-climb-backup-" + stamp + ".json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  function importStateFromText(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (e) { return false; }
    if (!parsed || typeof parsed !== "object") return false;
    var done = (parsed.done && typeof parsed.done === "object") ? parsed.done : {};
    var max = (parsed.max && typeof parsed.max === "object") ? parsed.max : {};
    state = { done: done, max: max, seeded: true };
    save();
    renderAll();
    return true;
  }

  // ---------- events (delegated, like the original app) ----------
  document.addEventListener("click", function (e) {
    var btn = e.target.closest("#todayBtn");
    if (btn) { toggleDay(parseInt(btn.dataset.day, 10), btn); return; }
    var row = e.target.closest(".day");
    if (row && !e.target.closest("input")) { toggleDay(parseInt(row.dataset.day, 10), row.querySelector(".check")); return; }
  });
  document.addEventListener("keydown", function (e) {
    if ((e.key === " " || e.key === "Enter") && e.target.classList && e.target.classList.contains("day")) {
      e.preventDefault();
      toggleDay(parseInt(e.target.dataset.day, 10), e.target.querySelector(".check"));
    }
  });
  document.addEventListener("input", function (e) {
    var mi = e.target.closest(".minput");
    if (mi) setMax(parseInt(mi.dataset.max, 10), e.target.value);
  });
  document.getElementById("reset").addEventListener("click", function () {
    if (confirm("Reset every check-off and recorded max? This cannot be undone.")) {
      state = { done: {}, max: {}, seeded: true };
      window.StorageAPI.clear();
      save();
      renderAll();
    }
  });
  document.getElementById("export").addEventListener("click", exportState);
  var importInput = document.getElementById("importFile");
  document.getElementById("import").addEventListener("click", function () { importInput.click(); });
  importInput.addEventListener("change", function () {
    var file = importInput.files && importInput.files[0];
    if (!file) return;
    if (!confirm("Load this backup? It replaces the progress currently on this device.")) {
      importInput.value = "";
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var ok = importStateFromText(String(reader.result));
      alert(ok ? "Backup loaded." : "That file could not be read as a valid backup.");
      importInput.value = "";
    };
    reader.readAsText(file);
  });

  // ---------- offline / installable (only when served over http(s)) ----------
  function registerSW() {
    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    }
  }

  // ---------- static copy derived from the plan ----------
  function setText(id, text) { var el = document.getElementById(id); if (el) el.textContent = text; }
  function applyPlanCopy() {
    var kicker = document.getElementById("kicker");
    if (kicker) kicker.innerHTML = '<span class="tick"></span>Push-up builder · ' + PLAN.weeks.length + ' weeks';
    setText("sub", "From a max of " + BASELINE + " to a clean set of " + GOAL + ". Tap each day as you finish it, log your Friday max test, and watch the curve rise.");
    setText("overallLabel", "Total progress · " + DAYS.length + " days");
    setText("goalNote", "Baseline " + BASELINE + " · goal " + GOAL + "+ · log each Friday test");
  }

  // ---------- boot ----------
  applyPlanCopy();
  loadState();
  renderAll();
  registerSW();
})();
