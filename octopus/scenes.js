/* "What else it does": two things Octopus does, each a small scene to press. The person's own words on
   the left, the scene on the right. People, times and files are samples. */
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

  /* ---------- the list: the scenes play one after the other until the visitor touches something ---------- */
  var current = 0, inView = false, later = 0;
  function onward(ms) {
    clearTimeout(later);
    if (touched || OC.calm) return;
    later = setTimeout(function () {
      if (touched) return;
      if (inView) start((current + 1) % ITEMS.length); else onward(1500);
    }, ms);
  }
  var ITEMS = [
    ["What did I do today?", "Turn it on once. Octopus writes down your own steps beside your AI’s, and shows the day in the building.", day, 1],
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
    b.addEventListener("click", function () { touched = true; start(i); });
    list.appendChild(b);
  });
  root.addEventListener("pointerdown", function (e) { if (e.target.closest("button,input,.sc-press")) touched = true; });
  root.addEventListener("keydown", function () { touched = true; });
  list.children[0].setAttribute("aria-pressed", "true");
  var begun = false;
  OC.seen(root, 0.3, function (on) {
    inView = on;
    if (on && !begun) { begun = true; start(0); }
  });
})();
