/* "It keeps track for you": what Octopus does by itself, each a small scene to press. The person's own words on
   the left, the scene on the right. People, times, counts and files are samples. */
(function () {
  "use strict";
  var root = document.getElementById("oc-scenes");
  if (!root || !window.OC) return;
  var OC = window.OC, el = OC.el, svg = OC.svg;
  var BLUE = "#5cc8ff", W = 600, H = 400;

  root.innerHTML = '<div class="sc-list"></div><div class="sc-main"><svg class="sc-pic" viewBox="0 0 ' + W + " " + H + '" role="group"></svg>' +
    '<div class="sc-do" aria-live="polite"><span></span><div></div></div></div>';
  var list = root.querySelector(".sc-list"), pic = root.querySelector(".sc-pic");
  var doing = root.querySelector(".sc-do span"), acts = root.querySelector(".sc-do div");
  var onframe = null, touched = false;
  var run = OC.Runner(function () { if (onframe) onframe(); });

  /* ---------- pieces ---------- */
  function text(p, x, y, t, cls) {
    var e = svg("text", { x: x, y: y, "class": cls || "" }, p);
    e.textContent = t;
    return e;
  }
  function group(p, cls, x, y) { return svg("g", { "class": cls || "", transform: "translate(" + (x || 0) + " " + (y || 0) + ")" }, p); }
  function tell(t) { doing.textContent = t; acts.innerHTML = ""; }
  function offer(labels, main) {
    return labels.map(function (l, i) {
      var b = el("button", i === (main || 0) ? "yes" : "", l);
      b.type = "button";
      acts.appendChild(b);
      return b;
    });
  }
  function decide(t, labels, autoMs, main) {
    tell(t);
    if (!autoMs) onward(3800);
    return run.press(offer(labels, main), touched ? 0 : autoMs, function () { return !touched; });
  }
  /* A line of light along a path that is already drawn. */
  function light(path, ms, back, color) {
    var n = path.getTotalLength(), l = svg("path", { d: path.getAttribute("d"), "class": "sc-light" }, path.parentNode);
    if (color) l.style.stroke = color;
    l.style.strokeDasharray = "34 " + (n + 40);
    if (l.animate && !OC.calm) l.animate([{ strokeDashoffset: back ? -n : 34 }, { strokeDashoffset: back ? 34 : -n }], { duration: ms, easing: "ease-in-out" });
    return run.wait(ms).then(function () { l.remove(); }, function (e) { l.remove(); throw e; });
  }
  /* ---------- 1. a day in the building ---------- */
  async function day() {
    var E = [[8.7, 2, 0, "You moved 3 doors", "Revit"], [9.5, 4, 1, "Claude tagged 14 rooms", "Revit"], [10.8, 0, 0, "You shaped the canopy", "Rhino"],
      [11.6, 3, 1, "Claude drew this floor", "AutoCAD"], [13.2, 5, 0, "You changed 6 walls", "Revit"], [14.7, 6, 1, "Claude made 112 panels", "Grasshopper"],
      [16.3, 1, 0, "You edited 9 blocks", "AutoCAD"], [17.2, 5, 1, "Claude placed 24 lights", "Revit"]];
    var S = { t: 8 }, A = 132, B = 96, F = 34, parts = [];
    function P(x, y, z) { return (190 + (x - y) * 0.86).toFixed(1) + "," + (262 + (x + y) * 0.42 - z).toFixed(1); }
    var g = group(pic, "sc-build");
    for (var i = 0; i < 7; i++) {
      var z = i * F, zz = z + F - 5;
      svg("polygon", { points: [P(0, B, z), P(A, B, z), P(A, B, zz), P(0, B, zz)].join(" "), "class": "fa" }, g);
      svg("polygon", { points: [P(A, B, z), P(A, 0, z), P(A, 0, zz), P(A, B, zz)].join(" "), "class": "fb" }, g);
      svg("polygon", { points: [P(0, 0, zz), P(A, 0, zz), P(A, B, zz), P(0, B, zz)].join(" "), "class": "fc" }, g);
      E.forEach(function (e, k) {
        if (e[1] !== i) return;
        var a = k === 7 ? 66 : 10, b = a + 56;
        parts[k] = svg("polygon", { points: [P(a, B, z), P(b, B, z), P(b, B, zz), P(a, B, zz)].join(" "), "class": "hit " + (e[2] ? "ai" : "me") }, g);
        parts[k].spot = [190 + (b - 4 - B) * 0.86, 262 + (b - 4 + B) * 0.42 - z - F / 2 + 2];
      });
    }
    var wire = svg("path", { "class": "sc-wire" }, pic);
    var clock = text(pic, 362, 150, "", "sc-clock"), what = text(pic, 362, 190, "", "sc-big"), where = text(pic, 362, 216, "", "sc-soft");
    tell("");
    var bar = el("label", "sc-day", '<span>8:00</span><input type="range" min="8" max="18" step="0.05" value="8" aria-label="Time of day"><span>18:00</span>');
    acts.appendChild(bar);
    var input = bar.querySelector("input");
    onframe = function () {
      input.value = S.t;
      var last = -1;
      E.forEach(function (e, k) {
        parts[k].classList.toggle("on", e[0] <= S.t);
        if (e[0] <= S.t) last = k;
      });
      parts.forEach(function (p, k) { p.classList.toggle("now", k === last); });
      var m = Math.floor(S.t * 60 + 0.01);
      clock.textContent = Math.floor(m / 60) + ":" + (m % 60 < 10 ? "0" : "") + m % 60;
      what.textContent = last < 0 ? "The day begins" : E[last][3];
      where.textContent = last < 0 ? "" : E[last][4];
      wire.setAttribute("d", last < 0 ? "" : "M" + parts[last].spot.join(" ") + " L340 184 H354");
    };
    input.addEventListener("input", function () { touched = true; run.hold(S); S.t = +input.value; onframe(); });
    onframe();
    await run.wait(300);
    await run.tween(S, "t", 18, 11000, true);
  }

  /* ---------- cards, for the next one ---------- */
  function node(x, y, title, sub, w) {
    var g = group(pic, "sc-node", x, y);
    svg("rect", { x: 0, y: 0, width: w || 146, height: 58, rx: 7 }, g);
    text(g, 14, 25, title, "sc-t");
    g.sub = text(g, 14, 45, sub, "sc-s");
    g.dot = svg("circle", { cx: (w || 146) - 15, cy: 41, r: 4 }, g);
    return g;
  }
  function link(d) { var l = svg("path", { d: d, "class": "sc-arm" }, pic); pic.insertBefore(l, pic.firstChild); return l; }
  function state(n, s, sub) { n.setAttribute("class", "sc-node " + s); if (sub) n.sub.textContent = sub; }

  /* ---------- 2. what is out of date ---------- */
  async function old() {
    var wall = node(6, 171, "Wall", "Revit", 126), def = node(166, 90, "Script", "Grasshopper", 136), pat = node(332, 90, "Pattern", "Rhino", 122);
    var shape = node(474, 90, "Facade", "Revit", 116), plan = node(336, 252, "Plan drawing", "AutoCAD", 132);
    var l = [link("M132 200 C156 200 142 119 166 119"), link("M302 119H332"), link("M454 119H474"), link("M132 200 C200 200 240 281 336 281")];
    var kids = [def, pat, shape, plan], SUB = ["Grasshopper", "Rhino", "Revit", "AutoCAD"], first = true;
    for (;;) {
      await decide(first ? "Everything here was made from one wall." : "Everything is up to date.", [first ? "Move the wall" : "Move it again"], first ? 1500 : 0);
      first = false;
      state(wall, "run", "Moved 0.6 m");
      tell("Octopus follows what was made from it.");
      await Promise.all([light(l[0], 600).then(function () { state(def, "old", "Out of date"); return light(l[1], 400); }).then(function () { state(pat, "old", "Out of date"); return light(l[2], 400); }).then(function () { state(shape, "old", "Out of date"); }),
        light(l[3], 900).then(function () { state(plan, "old", "Out of date"); })]);
      await run.wait(500);
      kids.forEach(function (n, i) { n.sub.textContent = "Do again: " + (i + 1); });
      await decide("4 things are out of date. This is the order.", ["Do them again"], 2400);
      tell("One after the other, in the right order.");
      for (var i = 0; i < 4; i++) { state(kids[i], "run"); await run.wait(800); state(kids[i], "done", SUB[i]); }
      state(wall, "", "Revit");
      await run.wait(500);
      kids.forEach(function (n) { state(n, ""); });
    }
  }

  /* ---------- 3. ask what your AI did: every dot is one call, and an answer sorts them ---------- */
  var CALLS = 120, STEP = 17, FLOOR = 346;
  /* The same mixed order each time, so a dot keeps its story. */
  function mixed(seed) {
    var a = [], s = seed;
    for (var i = 0; i < CALLS; i++) a.push(i);
    for (var k = CALLS - 1; k > 0; k--) {
      s = (s * 16807) % 2147483647;
      var j = s % (k + 1), t = a[k];
      a[k] = a[j];
      a[j] = t;
    }
    return a;
  }
  /* A group: its name, how many dots, where it stands, how wide, and how it looks. */
  var QUESTIONS = [
    { q: "What went wrong this week?", seed: 11, say: "6 of 120 calls failed. 4 of the 6 were scripts in Rhino.",
      groups: [["Worked", 114, 110, 11, ""], ["Failed", 6, 420, 3, "bad"]] },
    { q: "Where does it work most?", seed: 29, say: "In Revit: 62 of 120 calls.",
      groups: [["Revit", 62, 34, 6, "hit"], ["Rhino", 31, 180, 6, ""], ["AutoCAD", 18, 326, 6, ""], ["Grasshopper", 9, 472, 6, ""]] },
    { q: "What do I always correct?", seed: 47, say: "The tags on corridor doors. You moved them 11 of 12 times, so your AI is told next time.",
      groups: [["Other work", 108, 34, 11, "dim"], ["You moved them", 11, 278, 4, "hit"], ["You left them", 1, 468, 4, ""]] }
  ];
  async function ask() {
    var dots = [], names = group(pic, "sc-names");
    for (var i = 0; i < CALLS; i++) dots.push(svg("circle", { r: 5.6, "class": "sc-call" }, pic));
    function put(d, x, y, cls, late) {
      d.setAttribute("class", "sc-call " + cls);
      d.style.transitionDelay = late + "ms";
      d.style.transform = "translate(" + x + "px," + y + "px)";
    }
    function week() {
      names.innerHTML = "";
      ["Sun", "Mon", "Tue", "Wed", "Thu"].forEach(function (day, k) { text(names, 62 + k * 106, 372, day, "sc-soft"); });
      dots.forEach(function (d, k) { put(d, 48 + (k % 5) * 106 + (Math.floor(k / 5) % 4) * STEP, 340 - Math.floor(k / 20) * STEP, "", 0); });
    }
    function sort(question) {
      var order = mixed(question.seed), n = 0;
      names.innerHTML = "";
      question.groups.forEach(function (g) {
        for (var k = 0; k < g[1]; k++) put(dots[order[n++]], g[2] + (k % g[3]) * STEP, FLOOR - 40 - Math.floor(k / g[3]) * STEP, g[4], k * 3);
        text(names, g[2] - 6, FLOOR - 8, g[1], "sc-big");
        text(names, g[2] - 6, FLOOR + 16, g[0], "sc-soft");
      });
    }
    week();
    var next = 0, shown = 0, asked = 0, labels = QUESTIONS.map(function (q) { return q.q; });
    tell("120 calls in one week, each written down on your computer.");
    for (;;) {
      var buttons = offer(labels, shown), turned = buttons.slice(next).concat(buttons.slice(0, next));
      var alone = !touched && asked < labels.length;
      if (!alone) onward(3800);
      var k = await run.press(turned, alone ? (asked ? 3600 : 1800) : 0, function () { return !touched; });
      shown = (next + k) % labels.length;
      tell(QUESTIONS[shown].say);
      sort(QUESTIONS[shown]);
      next = (shown + 1) % labels.length;
      asked++;
    }
  }

  /* ---------- 4. a very large model: what is not read yet is said ---------- */
  async function reading() {
    var FLOORS = 14, F = 21, A = 120, B = 90, DOORS = 2860, S = { read: 0 }, cells = [];
    function P(x, y, z) { return (180 + (x - y) * 0.86).toFixed(1) + "," + (302 + (x + y) * 0.42 - z).toFixed(1); }
    var g = group(pic, "sc-read");
    for (var i = 0; i < FLOORS; i++) {
      var z = i * F, zz = z + F - 3;
      for (var a = 0; a < 6; a++) cells.push(svg("polygon", { points: [P(a * 20, B, z), P(a * 20 + 18, B, z), P(a * 20 + 18, B, zz), P(a * 20, B, zz)].join(" "), "class": "fa" }, g));
      for (var b = 0; b < 5; b++) cells.push(svg("polygon", { points: [P(A, b * 18, z), P(A, b * 18 + 16, z), P(A, b * 18 + 16, zz), P(A, b * 18, zz)].join(" "), "class": "fb" }, g));
    }
    svg("polygon", { points: [P(0, 0, FLOORS * F), P(A, 0, FLOORS * F), P(A, B, FLOORS * F), P(0, B, FLOORS * F)].join(" "), "class": "fc" }, g);
    var turn = cells.map(function (c, k) { return { c: c, at: ((k * 61 + 17) % cells.length) / cells.length }; });
    var share = text(pic, 362, 170, "", "sc-clock");
    var said = group(pic, "sc-names");
    text(said, 362, 200, "of 980,000 elements", "sc-soft");
    text(said, 362, 226, "are read", "sc-soft");
    onframe = function () {
      turn.forEach(function (t) { t.c.classList.toggle("on", t.at < S.read); });
      share.textContent = Math.floor(S.read * 100) + "%";
    };
    onframe();
    function answer() {
      return S.read < 1 ? OC.commas(DOORS * S.read) + " doors so far. " + (100 - Math.floor(S.read * 100)) + "% of the model is not read yet." : OC.commas(DOORS) + " doors. The whole model is read.";
    }
    var Q = "How many doors are there?", first = true, all = run.tween(S, "read", 1, 15000, true), full = false;
    all.then(function () { full = true; }, function () { });
    tell("You keep working while Octopus reads the model.");
    for (;;) {
      var wasFull = full, by = await Promise.race([run.press(offer([Q]), touched ? 0 : first ? 5200 : 0, function () { return !touched; }), wasFull ? new Promise(function () { }) : all.then(function () { return "read"; })]);
      first = false;
      if (by === "read" && !touched) await run.wait(500);
      tell(answer());
      if (full) onward(3800);
    }
  }

  /* ---------- the list: the scenes play one after the other until the visitor touches something ---------- */
  var current = 0, inView = false, begun = false, later = 0;
  function onward(ms) {
    clearTimeout(later);
    if (touched || OC.calm) return;
    later = setTimeout(function () {
      if (touched) return;
      if (inView) start((current + 1) % ITEMS.length); else onward(1500);
    }, ms);
  }
  var ITEMS = [
    ["What did I do today?", "Turn it on once. Octopus writes down your own steps beside your AI’s, and shows the day in the building.", day],
    ["Ask what your AI did", "Every call, change and result is written down on your computer. Ask, and code counts the answer.", ask, 1],
    ["It says what it has not read", "Octopus reads a very large model a little at a time. An answer that is not complete says so.", reading, 1],
    ["Know what is out of date", "When something changes, Octopus shows what was made from it, and what to do again first.", old]
  ];
  function start(i) {
    clearTimeout(later);
    current = i;
    [].forEach.call(list.children, function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    onframe = null;
    return run.go(function () {
      pic.innerHTML = "";
      pic.setAttribute("aria-label", ITEMS[i][0]);
      return ITEMS[i][2]().then(function () { onward(3000); });
    });
  }
  ITEMS.forEach(function (it, i) {
    var b = el("button", "", "<b>" + it[0] + (it[3] ? " <i>New</i>" : "") + "</b><span>" + it[1] + "</span>");
    b.type = "button";
    b.addEventListener("click", function () { touched = begun = true; start(i); });
    list.appendChild(b);
  });
  root.addEventListener("pointerdown", function (e) { if (e.target.closest("button,input,.sc-press")) touched = true; });
  root.addEventListener("keydown", function () { touched = true; });
  list.children[0].setAttribute("aria-pressed", "true");
  OC.seen(root, 0.3, function (on) {
    inView = on;
    if (on && !begun) { begun = true; start(0); }
  });
})();
