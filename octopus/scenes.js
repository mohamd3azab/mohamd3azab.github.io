/* "More than one request at a time": six things Octopus does, each a small scene to press. The person's own words on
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
  /* A computer: 0,0 is the middle of the screen's top edge. */
  function computer(p, x, y, w, name) {
    var g = group(p, "sc-pc", x, y), h = w * 0.62;
    svg("rect", { x: -w / 2, y: 0, width: w, height: h, rx: 7, "class": "sc-screen" }, g);
    svg("path", { d: "M" + (-w * 0.62) + " " + (h + 7) + "H" + w * 0.62, "class": "sc-base" }, g);
    g.art = group(g, "sc-art", 0, h / 2);
    g.name = text(g, 0, h + 30, name, "sc-name");
    g.note = text(g, 0, h + 52, "", "sc-note");
    return g;
  }
  var ART = {
    plan: function (g, s) { svg("path", { d: "M-30 -18H30V18H-30ZM-30 -2H30M-8 -18V-2M10 -2V18", transform: "scale(" + s + ")", "class": "sc-line" }, g); },
    cad: function (g, s) { svg("path", { d: "M-32 0H32M0 -22V22M-22 -14H14V12H-22Z M22 6a6 6 0 1 0 .1 0", transform: "scale(" + s + ")", "class": "sc-line thin" }, g); },
    facade: function (g, s) {
      var d = "";
      for (var j = 0; j < 4; j++) for (var i = 0; i < 7; i++) {
        var x = -30 + i * 10, y = -15 + j * 10;
        d += "M" + x + " " + (y - 5) + "l5 5l-5 5l-5 -5z";
      }
      svg("path", { d: d, transform: "scale(" + s + ")", "class": "sc-line thin" }, g);
    }
  };
  function mark(p, x, y, s) {
    return svg("image", { href: "octopus-mark.png", x: x - s / 2, y: y - s / 2, width: s, height: s, "class": "sc-mark" }, p);
  }
  function press(g, label, fn) { // a thing in the picture that can be pressed
    g.setAttribute("role", "button");
    g.setAttribute("tabindex", "0");
    g.setAttribute("aria-label", label);
    g.classList.add("sc-press");
    g.addEventListener("click", fn);
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); } });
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

  /* ---------- 2. one computer leads the others ---------- */
  async function lead() {
    var red = "#d0564d";
    var boss = computer(pic, 300, 22, 128, "Your computer");
    boss.classList.add("boss");
    ART.plan(boss.art, 1);
    var X = [105, 300, 495], N = ["Studio PC", "Workstation", "Laptop"], art = ["plan", "facade", "cad"];
    var work = ["Tagging 14 rooms", "Building the facade", "Drawing the plan"], T = [2600, 3600, 3000], lines = [];
    var pcs = X.map(function (x, i) {
      var p = computer(pic, x, 236, 122, N[i]);
      ART[art[i]](p.art, 0.95);
      var from = 300 + (i - 1) * 44;
      lines[i] = svg("path", { d: "M" + from + " 109 C" + from + " 178 " + x + " 160 " + x + " 236", "class": "sc-arm" }, pic);
      pic.insertBefore(lines[i], boss);
      return p;
    });
    boss.name.setAttribute("x", 88); // beside the lines, not on them
    boss.name.setAttribute("y", 44);
    boss.name.style.textAnchor = "start";
    await decide("Three more computers are connected.", ["Take control"], 1500);
    tell("Octopus appears on each screen.");
    boss.classList.add("led");
    await Promise.all(lines.map(function (l) { return light(l, 900, false, red); }));
    pcs.forEach(function (p) { p.classList.add("held"); mark(p, 0, 38, 46); });
    await run.wait(700);
    tell("Your AI works on all three at the same time.");
    await Promise.all(pcs.map(async function (p, i) {
      p.note.textContent = work[i];
      var bar = svg("rect", { x: -61, y: 73, width: 0, height: 3, "class": "sc-bar" }, p), S = { w: 0 };
      var step = function () { bar.setAttribute("width", S.w); };
      var old = onframe;
      onframe = function () { if (old) old(); step(); };
      await run.tween(S, "w", 122, T[i], true);
      p.classList.add("done");
      p.note.textContent = "Done";
      await light(lines[i], 600, true, red);
    }));
    await decide("All three are done.", ["End control"], 0);
    pcs.forEach(function (p) { p.classList.remove("held", "done"); p.querySelector(".sc-mark").remove(); p.querySelector(".sc-bar").remove(); p.note.textContent = ""; });
    boss.classList.remove("led");
    tell("Each computer is on its own again.");
  }

  /* ---------- 3. a colleague nearby ---------- */
  async function near() {
    [70, 120, 172].forEach(function (r, i) { svg("circle", { cx: 300, cy: 190, r: r, "class": "sc-wave", style: "animation-delay:" + i * 0.7 + "s" }, pic); });
    var WHO = [["Omar", 92, 70], ["Lina", 508, 92], ["Sami", 470, 282]];
    var arms = WHO.map(function (p) {
      var y = p[2] + 29, left = p[1] < 300;
      return svg("path", { d: "M" + (left ? 247 : 353) + " 190 C" + (left ? 190 : 410) + " 190 " + (p[1] + (left ? 90 : -90)) + " " + y + " " + (p[1] + (left ? 47 : -47)) + " " + y, "class": "sc-arm off" }, pic);
    });
    var me = computer(pic, 300, 157, 106, "You");
    ART.plan(me.art, 0.85);
    var chosen = null;
    var people = WHO.map(function (p, i) {
      var c = computer(pic, p[1], p[2], 94, p[0]);
      ART[["facade", "cad", "plan"][i]](c.art, 0.7);
      return c;
    });
    tell("People on the same network. Press one.");
    var who = await new Promise(function (ok, no) {
      people.forEach(function (c, i) { press(c, "Connect with " + WHO[i][0], function () { if (chosen === null) { chosen = i; ok(i); } }); });
      run.wait(OC.calm ? 1e9 : 2600).then(function () { if (!touched && chosen === null) { chosen = 0; ok(0); } }, no);
    });
    var c = people[who], name = WHO[who][0];
    people.forEach(function (p, i) { p.classList.toggle("dim", i !== who); });
    arms[who].classList.remove("off");
    arms[who].classList.add("asking");
    c.note.textContent = "Asked";
    tell("Asking " + name + ".");
    await light(arms[who], 900);
    await run.wait(1000);
    arms[who].classList.remove("asking");
    arms[who].classList.add("lit");
    c.classList.add("held");
    c.note.textContent = "Connected";
    await light(arms[who], 700, true);
    var MAY = ["Nothing yet", "This project", "The whole computer"];
    for (var k = 0; ;) {
      k = await decide(name + " said yes. What may " + name + " do on your computer?", MAY, 0, k);
      me.note.textContent = [name + " can do nothing here", name + " can work in this project", name + " can work on all of it"][k];
    }
  }

  /* ---------- 4. from the phone ---------- */
  async function phone() {
    var g = group(pic, "sc-phone", 40, 14);
    svg("rect", { x: 0, y: 0, width: 200, height: 372, rx: 26, "class": "sc-screen" }, g);
    svg("rect", { x: 74, y: 10, width: 52, height: 5, rx: 2.5, "class": "sc-slot" }, g);
    var pc = computer(pic, 452, 118, 220, "Your computer, at the office");
    var arm = svg("path", { d: "M240 186 C286 186 296 186 342 186", "class": "sc-arm" }, pic);
    function bubble(y, w, h, mine) { return svg("rect", { x: mine ? 186 - w : 14, y: y, width: w, height: h, rx: 13, "class": mine ? "sc-mine" : "sc-theirs" }, g); }
    async function ask(line, art, answer, note) {
      [].slice.call(g.querySelectorAll(".msg,.sc-mine,.sc-theirs,.sc-art")).forEach(function (e) { e.remove(); });
      pc.art.innerHTML = "";
      bubble(40, 164, 38, true);
      text(g, 104, 64, line, "msg dark");
      await run.wait(500);
      await light(arm, 700);
      pc.classList.add("held");
      pc.note.textContent = note;
      ART[art](pc.art, 2.2);
      await run.wait(1500);
      await light(arm, 700, true);
      pc.classList.remove("held");
      pc.note.textContent = "";
      bubble(94, 172, 152, false);
      ART[art](group(g, "sc-art", 100, 158), 2);
      text(g, 100, 232, answer, "msg");
    }
    var Q = [["Show me the facade", "facade", "28 panels", "Working in Rhino"], ["Doors on level 4?", "plan", "12 doors", "Reading Revit"]];
    var k = await decide("Ask from anywhere.", [Q[0][0], Q[1][0]], 1300);
    for (;;) {
      tell("Your computer does the work.");
      await ask.apply(null, Q[k]);
      k = await decide("The answer is on your phone. Ask again?", [Q[0][0], Q[1][0]], 0);
    }
  }

  /* ---------- nodes, for the last two ---------- */
  function node(x, y, title, sub, w) {
    var g = group(pic, "sc-node", x, y);
    svg("rect", { x: 0, y: 0, width: w || 146, height: 58, rx: 13 }, g);
    text(g, 14, 25, title, "sc-t");
    g.sub = text(g, 14, 45, sub, "sc-s");
    g.dot = svg("circle", { cx: (w || 146) - 15, cy: 41, r: 4 }, g);
    return g;
  }
  function link(d) { var l = svg("path", { d: d, "class": "sc-arm" }, pic); pic.insertBefore(l, pic.firstChild); return l; }
  function state(n, s, sub) { n.setAttribute("class", "sc-node " + s); if (sub) n.sub.textContent = sub; }

  /* ---------- 5. a flow ---------- */
  async function flow() {
    var a = node(10, 171, "Read the wall", "Revit"), b = node(227, 66, "Make the pattern", "Grasshopper"), c = node(227, 276, "Draw the plan", "AutoCAD");
    var d = node(444, 171, "You say yes", "Waits for you"), all = [a, b, c, d];
    var l = [link("M156 200 C194 200 190 95 227 95"), link("M156 200 C194 200 190 305 227 305"), link("M373 95 C410 95 406 200 444 200"), link("M373 305 C410 305 406 200 444 200")];
    var SUB = ["Revit", "Grasshopper", "AutoCAD", "Waits for you"], first = true;
    for (;;) {
      await decide(first ? "One job, drawn once." : "Saved. Run it on the next wall, or the next project.", [first ? "Run it" : "Run it again"], first ? 1400 : 0);
      first = false;
      all.forEach(function (n, i) { state(n, "", SUB[i]); });
      tell("Each step runs in its own program.");
      state(a, "run"); await run.wait(900); state(a, "done", "Read");
      await Promise.all([light(l[0], 600), light(l[1], 600)]);
      tell("Two programs work at the same time.");
      state(b, "run"); state(c, "run");
      await Promise.all([run.wait(2200).then(function () { state(b, "done", "Made"); return light(l[2], 600); }), run.wait(1500).then(function () { state(c, "done", "Drawn"); return light(l[3], 600); })]);
      state(d, "wait");
      var no = await decide("Both results are ready.", ["Yes, keep them", "No"], 2000);
      state(d, no ? "old" : "done", no ? "Not kept" : "Kept");
      await run.wait(900);
    }
  }

  /* ---------- 6. what is out of date ---------- */
  async function old() {
    var wall = node(10, 171, "Wall", "Revit", 122), def = node(166, 90, "Pattern script", "Grasshopper", 136), pat = node(336, 90, "Pattern", "Rhino", 104);
    var shape = node(474, 90, "Facade", "Revit", 116), plan = node(336, 252, "Plan drawing", "AutoCAD", 132);
    var l = [link("M132 200 C156 200 142 119 166 119"), link("M302 119H336"), link("M440 119H474"), link("M132 200 C200 200 240 281 336 281")];
    var kids = [def, pat, shape, plan], SUB = ["Grasshopper", "Rhino", "Revit", "AutoCAD"], first = true;
    for (;;) {
      await decide(first ? "Everything here was made from one wall." : "Everything is up to date.", [first ? "Move the wall" : "Move it again"], first ? 1500 : 0);
      first = false;
      state(wall, "run", "Moved 0.60 m");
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

  /* ---------- the list ---------- */
  var ITEMS = [
    ["What did I do today?", "Turn it on once. Octopus writes down your own steps beside your AI’s, and shows the day in the building.", day, 1],
    ["One computer leads the others", "Say “take control”, and your AI works on several of your computers at the same time.", lead, 1],
    ["Connect a colleague nearby", "Pick someone on the same network. They say yes, and each of you chooses what the other may do.", near, 1],
    ["Ask from your phone", "Write to Claude on the phone. The work is done on your computer, and the picture comes back.", phone],
    ["Draw a job once, run it again", "Octopus Flow runs each step in its program and waits for your yes.", flow],
    ["Know what is out of date", "When something changes, Octopus shows what was made from it, and what to do again first.", old]
  ];
  function start(i) {
    [].forEach.call(list.children, function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    onframe = null;
    return run.go(function () {
      pic.innerHTML = "";
      pic.setAttribute("aria-label", ITEMS[i][0]);
      return ITEMS[i][2]();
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
    if (on && !begun) { begun = true; start(0); }
  });
})();
