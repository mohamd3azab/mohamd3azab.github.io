/* "One request": three programs side by side with Octopus above them. A request is typed, the work moves from one
   program to the next through Octopus, and the visitor moves the sliders and says yes. Sample wall, floor and drawing. */
(function () {
  "use strict";
  var root = document.getElementById("oc-studio");
  if (!root || !window.OC) return;
  var OC = window.OC, el = OC.el, clamp = OC.clamp, smooth = OC.smooth;

  var BLUE = "#5cc8ff", DEEP = "#0a86cf", INK = "#e8ebf0", GREY = "#7a828d"; // DEEP: the same blue on a white view
  var WALL = { w: 12, h: 6.4, d: 7 };

  /* ---------- the sample floor, in metres ---------- */
  var FLOOR = { w: 13, h: 8.4 };
  var WALLS = [[0, 0, 13, 0, 1], [13, 0, 13, 8.4, 1], [13, 8.4, 0, 8.4, 1], [0, 8.4, 0, 0, 1],
    [0, 3.4, 13, 3.4], [0, 4.9, 13, 4.9], [4.4, 0, 4.4, 3.4], [8.6, 0, 8.6, 3.4], [6.4, 4.9, 6.4, 8.4]];
  // hinge x, y, direction along the wall, side it opens to
  var DOORS = [[1.2, 3.4, 1, -1], [5.4, 3.4, 1, -1], [9.6, 3.4, 1, -1], [4.6, 4.9, 1, 1], [8.0, 4.9, 1, 1]];
  var ROOMS = [["Office 1", 2.2, 1.0], ["Office 2", 6.5, 1.0], ["Office 3", 10.8, 1.0], ["Corridor", 10.8, 4.15], ["Studio", 2.2, 7.7], ["Meeting", 10.8, 7.7]];
  var LIGHTS = [[1.4, 1.9], [3.0, 1.9], [5.6, 1.9], [7.4, 1.9], [9.9, 1.9], [11.7, 1.9], [1.6, 6.5], [3.2, 6.5], [4.8, 6.5], [7.9, 6.5], [9.7, 6.5], [11.5, 6.5]];

  var S = { revit: null, rhino: null, acad: null, size: 1.6, fade: 0.55 };
  function reset() {
    S.revit = { plan: 0, sel: 0, pat: 0, sure: 0, lights: 0, lit: 0, scan: 0 };
    S.rhino = { wall: 0, pat: 0 };
    S.acad = { ink: 1, found: 0, walls: 1, doors: 1, rooms: 1, lights: 0, line: "" };
  }
  reset();

  /* ---------- the page part ---------- */
  root.innerHTML =
    '<h2 class="st-h">Pick a request</h2><div class="st-asks"></div>' +
    '<div class="st-top"><img class="st-mark" src="octopus-mark.png" alt="" width="120" height="120"><p class="st-say" aria-live="polite"></p>' +
    '<div class="st-do" aria-live="polite"><span></span><div></div></div></div>' +
    '<svg class="st-lines" aria-hidden="true"></svg>' +
    '<div class="st-panes">' + [["revit", "Revit"], ["rhino", "Rhino + Grasshopper"], ["acad", "AutoCAD"]].map(function (p) {
      return '<div class="st-pane" data-p="' + p[0] + '"><canvas aria-hidden="true"></canvas><b>' + p[1] + "</b></div>";
    }).join("") + "</div>";
  var asks = root.querySelector(".st-asks"), say = root.querySelector(".st-say");
  var doing = root.querySelector(".st-do span"), acts = root.querySelector(".st-do div"), lines = root.querySelector(".st-lines");
  var panes = {}, stages = [];
  [].forEach.call(root.querySelectorAll(".st-pane"), function (p) { panes[p.dataset.p] = p; });

  var gh = el("div", "st-gh",
    '<label><span>Tile size</span><input type="range" min="0.9" max="2.4" step="0.05" value="1.6" aria-label="Tile size"><output></output></label>' +
    '<label><span>Openness</span><input type="range" min="0" max="1" step="0.02" value="0.55" aria-label="Openness"><output></output></label>');
  panes.rhino.appendChild(gh);
  var layers = el("div", "st-layers", ["walls", "doors", "rooms"].map(function (l) {
    return '<button type="button" data-l="' + l + '" aria-pressed="true">' + l + "</button>";
  }).join(""));
  panes.acad.appendChild(layers);
  var inputs = gh.querySelectorAll("input"), outs = gh.querySelectorAll("output");

  function redraw() {
    stages.forEach(function (s) { s.ask(); });
    inputs[0].value = S.size;
    inputs[1].value = S.fade;
    outs[0].textContent = S.size.toFixed(2) + " m";
    outs[1].textContent = Math.round(S.fade * 100) + "%";
  }
  var run = OC.Runner(redraw);

  /* ---------- drawing ---------- */
  function tiles() {
    var h = S.size / 2, list = [], i, j;
    var nx = Math.floor(WALL.w / h), ny = Math.floor(WALL.h / h);
    var ox = (WALL.w - nx * h) / 2, oy = (WALL.h - ny * h) / 2;
    for (j = 1; j < ny; j++) for (i = 1; i < nx; i++) {
      if ((i + j) % 2) continue;
      var x = ox + i * h, y = oy + j * h, far = Math.hypot(x - 3.4, y - 4.2) / 9;
      list.push([x, y, h, clamp(0.12 + S.fade * 0.95 - far * S.fade * 0.8, 0.08, 0.86)]);
    }
    return list;
  }
  function poly(c, pts, fill, stroke, width) {
    c.beginPath();
    pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width || 1; c.stroke(); }
  }
  // the tiles on a wall: at(u, v) gives the place in the picture; each tile is four faces round an opening
  function pattern(c, at, shown, sure) {
    var tone = ["#f2f5f9", "#c3cad4", "#7f8894", "#a7b0bc"], hole = "#0d1014";
    tiles().forEach(function (t) {
      var k = smooth(shown * 1.9 - t[0] / WALL.w * 0.9);
      if (k <= 0) return;
      var r = t[2] * 0.97 * k, q = r * t[3];
      var o = [at(t[0], t[1] + r), at(t[0] + r, t[1]), at(t[0], t[1] - r), at(t[0] - r, t[1])];
      var n = [at(t[0], t[1] + q), at(t[0] + q, t[1]), at(t[0], t[1] - q), at(t[0] - q, t[1])];
      c.globalAlpha = k * (sure ? 1 : 0.5);
      for (var f = 0; f < 4; f++) poly(c, [o[f], o[(f + 1) % 4], n[(f + 1) % 4], n[f]], sure ? tone[f] : BLUE);
      poly(c, n, hole);
      c.globalAlpha = 1;
      if (!sure) poly(c, o, null, DEEP, 0.8);
    });
  }
  function camera(turn, tilt, scale, ox, oy) {
    var a = Math.cos(turn), b = Math.sin(turn), e = Math.sin(tilt), f = Math.cos(tilt);
    return function (x, y, z) { return [ox + (x * a - y * b) * scale, oy + (x * b + y * a) * e * scale - z * f * scale]; };
  }

  function house(c, w, h) {
    var s = Math.min(w / 17.5, h / 13), W = WALL.w, D = WALL.d, H = WALL.h;
    var P = camera(0.42, 0.5, s, w * 0.5 - 4.0 * s, h * 0.5 + 0.1 * s);
    poly(c, [P(-2, D + 2, 0), P(W + 2, D + 2, 0), P(W + 2, -2, 0), P(-2, -2, 0)], "rgba(20,26,34,.04)", "rgba(20,26,34,.12)");
    poly(c, [P(W, D, 0), P(W, 0, 0), P(W, 0, H), P(W, D, H)], "#b9c0c9", GREY);
    for (var i = 0; i < 3; i++) for (var j = 0; j < 2; j++) {
      var y = 0.8 + i * 2, z = 0.7 + j * 3.1;
      poly(c, [P(W, y + 1.3, z), P(W, y, z), P(W, y, z + 1.9), P(W, y + 1.3, z + 1.9)], "#5b6572", "#48505b", 0.8);
    }
    poly(c, [P(0, D, H), P(W, D, H), P(W, 0, H), P(0, 0, H)], "#ffffff", GREY);
    var front = function (u, v) { return P(u, D, v); };
    poly(c, [front(0, 0), front(W, 0), front(W, H), front(0, H)], "#dde2e8", GREY);
    if (S.revit.pat > 0) pattern(c, front, S.revit.pat, S.revit.sure);
    if (S.revit.sel > 0) {
      c.globalAlpha = S.revit.sel;
      c.shadowColor = BLUE; c.shadowBlur = 16;
      poly(c, [front(0, 0), front(W, 0), front(W, H), front(0, H)], S.revit.pat > 0 ? null : "rgba(92,200,255,.38)", DEEP, 2.4);
      c.shadowBlur = 0; c.globalAlpha = 1;
    }
  }

  function fit(w, h, low) {
    var s = Math.min((w - 36) / FLOOR.w, (h - 64 - low) / FLOOR.h), ox = (w - FLOOR.w * s) / 2, oy = 42 + (h - 42 - low - FLOOR.h * s) / 2;
    var at = function (x, y) { return [ox + x * s, oy + y * s]; };
    at.s = s;
    return at;
  }
  function seg(c, a, b, k) {
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); c.stroke();
  }
  function door(c, at, d) {
    var a = at(d[0], d[1]), r = 0.95 * at.s;
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0], a[1] + r * d[3]); c.stroke();
    c.beginPath(); c.arc(a[0], a[1], r, d[3] < 0 ? -Math.PI / 2 : 0, d[3] < 0 ? 0 : Math.PI / 2); c.stroke();
  }
  function lamp(c, p, r) {
    c.beginPath(); c.arc(p[0], p[1], r, 0, 7); c.stroke();
    c.beginPath(); c.moveTo(p[0] - r, p[1]); c.lineTo(p[0] + r, p[1]); c.moveTo(p[0], p[1] - r); c.lineTo(p[0], p[1] + r); c.stroke();
  }

  function revitPlan(c, w, h) {
    var at = fit(w, h, 14), R = S.revit;
    if (R.lit > 0) { c.fillStyle = "rgba(60,78,98," + 0.3 * R.lit + ")"; c.fillRect(at(0, 0)[0], at(0, 0)[1], FLOOR.w * at.s, FLOOR.h * at.s); }
    if (R.lit > 0) LIGHTS.forEach(function (l) {
      var p = at(l[0], l[1]), g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 1.9 * at.s);
      g.addColorStop(0, "rgba(255,255,255," + 0.95 * R.lit + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      c.fillStyle = g; c.fillRect(p[0] - 2 * at.s, p[1] - 2 * at.s, 4 * at.s, 4 * at.s);
    });
    c.strokeStyle = "#1f242b"; c.lineCap = "square";
    WALLS.forEach(function (l) { c.lineWidth = l[4] ? 5 : 3; seg(c, at(l[0], l[1]), at(l[2], l[3]), 1); });
    DOORS.forEach(function (d) {
      c.strokeStyle = "#f3f5f8"; c.lineWidth = 6; seg(c, at(d[0] + 0.1, d[1]), at(d[0] + 0.85, d[1]), 1);
      c.strokeStyle = "#59626d"; c.lineWidth = 1.2; door(c, at, d);
    });
    c.fillStyle = "#454d57"; c.font = '12px "Segoe UI",sans-serif'; c.textAlign = "center";
    ROOMS.forEach(function (r) { var p = at(r[1], r[2]); c.fillText(r[0], p[0], p[1]); });
    LIGHTS.forEach(function (l, i) {
      var k = smooth(R.lights * 12 - i);
      if (k <= 0) return;
      c.globalAlpha = k; c.strokeStyle = DEEP; c.lineWidth = 2;
      lamp(c, at(l[0], l[1]), 6 + (1 - k) * 12);
      c.globalAlpha = 1;
    });
    if (R.scan > 0 && R.scan < 1) {
      var a = at(-0.4 + R.scan * 13.8, -0.3), b = at(-0.4 + R.scan * 13.8, 8.7), g2 = c.createLinearGradient(a[0] - 60, 0, a[0], 0);
      g2.addColorStop(0, "rgba(92,200,255,0)"); g2.addColorStop(1, "rgba(92,200,255,.55)");
      c.fillStyle = g2; c.fillRect(a[0] - 60, a[1], 60, b[1] - a[1]);
    }
  }

  function drawRevit(c, w, h) {
    c.save();
    if (S.revit.plan) revitPlan(c, w, h); else house(c, w, h);
    c.restore();
  }

  function drawRhino(c, w, h) {
    var s = Math.min(w / 14.5, (h - 96) / 9), P = camera(0.24, 0.3, s, w * 0.5 - 5.4 * s, (h - 96) * 0.5 + 4.1 * s), i;
    c.lineWidth = 1;
    for (i = -4; i <= 16; i += 2) { c.strokeStyle = "rgba(20,26,34,.13)"; seg(c, P(i, -4, 0), P(i, 6, 0), 1); }
    for (i = -4; i <= 6; i += 2) { c.strokeStyle = "rgba(20,26,34,.13)"; seg(c, P(-4, i, 0), P(16, i, 0), 1); }
    c.strokeStyle = "rgba(190,50,42,.75)"; seg(c, P(0, 0, 0), P(16, 0, 0), 1);
    c.strokeStyle = "rgba(30,130,74,.75)"; seg(c, P(0, 0, 0), P(0, -4, 0), 1);
    if (S.rhino.wall <= 0) return;
    var at = function (u, v) { return P(u, 0, v); };
    c.globalAlpha = S.rhino.wall;
    poly(c, [at(0, 0), at(WALL.w, 0), at(WALL.w, WALL.h), at(0, WALL.h)], "rgba(255,255,255,.3)", "#262c34", 1.2);
    c.globalAlpha = 1;
    if (S.rhino.pat > 0) pattern(c, at, S.rhino.pat, true);
    if (S.rhino.pat >= 1) {
      c.fillStyle = "#1f242b"; c.font = '600 12.5px "Segoe UI",sans-serif'; c.textAlign = "right";
      c.fillText(tiles().length + " tiles", w - 14, 27);
    }
  }

  var cross = null;
  function drawAcad(c, w, h) {
    var at = fit(w, h, 40), A = S.acad, k = A.ink * 3;
    if (k > 0) {
      c.lineCap = "butt"; c.lineWidth = 1.3;
      if (A.walls) { c.strokeStyle = INK; WALLS.forEach(function (l, i) { seg(c, at(l[0], l[1]), at(l[2], l[3]), smooth(k * 1.6 - i * 0.1)); }); }
      if (A.doors) DOORS.forEach(function (d, i) { if (k > 1.1 + i * 0.15) { c.strokeStyle = BLUE; c.lineWidth = 1; door(c, at, d); } });
      c.fillStyle = "#d5dbe3"; c.font = '12px Consolas,monospace'; c.textAlign = "center";
      if (A.rooms) ROOMS.forEach(function (r, i) { if (k > 2 + i * 0.15) { var p = at(r[1], r[2]); c.fillText(r[0].toUpperCase(), p[0], p[1]); } });
    }
    if (A.lights) LIGHTS.forEach(function (l, i) {
      var on = smooth(A.found * 12 - i);
      c.strokeStyle = on > 0 ? BLUE : "#7ee2a8"; c.lineWidth = 1 + on * 0.8;
      if (on > 0) { c.shadowColor = BLUE; c.shadowBlur = 10 * on; }
      lamp(c, at(l[0], l[1]), 6 + Math.sin(on * Math.PI) * 5);
      c.shadowBlur = 0;
    });
    var x = cross ? cross[0] : w * 0.72, y = cross ? cross[1] : h * 0.46;
    c.strokeStyle = "rgba(255,255,255,.22)"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.moveTo(x, 0); c.lineTo(x, h - 30); c.stroke();
    c.strokeRect(x - 4, y - 4, 8, 8);
    c.fillStyle = "rgba(255,255,255,.05)"; c.fillRect(0, h - 28, w, 28);
    c.fillStyle = "#e3e8ee"; c.font = "12px Consolas,monospace"; c.textAlign = "left";
    c.fillText("Command: " + A.line, 12, h - 10);
  }
  panes.acad.addEventListener("pointermove", function (e) {
    var r = panes.acad.getBoundingClientRect();
    cross = [e.clientX - r.left, Math.min(e.clientY - r.top, r.height - 30)];
    stages[2].ask();
  });
  stages = [
    OC.Stage(panes.revit.querySelector("canvas"), drawRevit),
    OC.Stage(panes.rhino.querySelector("canvas"), drawRhino),
    OC.Stage(panes.acad.querySelector("canvas"), drawAcad)
  ];

  /* ---------- Octopus's arms: from the mark to the top edge of each program ---------- */
  var arms = {};
  function layout() {
    var box = root.getBoundingClientRect(), m = root.querySelector(".st-top").getBoundingClientRect();
    lines.innerHTML = ""; arms = {};
    lines.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
    ["revit", "rhino", "acad"].forEach(function (p, i) {
      var r = panes[p].getBoundingClientRect(), x1 = m.left + m.width / 2 - box.left + (i - 1) * 34, y1 = m.bottom - box.top;
      var x2 = r.left + r.width / 2 - box.left, y2 = r.top - box.top, my = (y2 - y1) * 0.85;
      var d = "M" + x1 + " " + y1 + " C" + x1 + " " + (y1 + my) + " " + x2 + " " + (y2 - my) + " " + x2 + " " + y2;
      arms[p] = { base: OC.svg("path", { d: d, "class": "st-arm" }, lines), light: OC.svg("path", { d: d, "class": "st-light" }, lines) };
      OC.svg("circle", { cx: x2, cy: y2, r: 3.5, "class": "st-tip", "data-p": p }, lines);
    });
  }
  function pulse(p, up, ms) {
    var l = arms[p].light;
    if (!l.animate || !lines.clientHeight) return run.wait(200);
    var n = l.getTotalLength();
    l.style.strokeDasharray = "46 " + (n + 60);
    l.animate([{ strokeDashoffset: up ? -n : 46, opacity: 1 }, { strokeDashoffset: up ? 46 : -n, opacity: 1 }], { duration: ms, easing: "ease-in-out" });
    return run.wait(ms);
  }
  function active(p) {
    for (var k in panes) panes[k].classList.toggle("on", k === p);
    [].forEach.call(lines.querySelectorAll(".st-tip"), function (t) { t.classList.toggle("on", t.dataset.p === p); });
  }
  async function carry(from, to) {
    await pulse(from, true, 620);
    active(to);
    await pulse(to, false, 620);
  }

  /* ---------- what is said and asked ---------- */
  var touched = false;
  function tell(text) { doing.textContent = text; acts.innerHTML = ""; }
  async function decide(text, labels, autoMs) {
    tell(text);
    var bs = labels.map(function (l, i) {
      var b = el("button", i ? "" : "yes", l);
      b.type = "button";
      acts.appendChild(b);
      return b;
    });
    return run.press(bs, touched ? 0 : autoMs, function () { return !touched; });
  }
  /* The end of a request: Undo is offered; while nobody has touched anything the next request plays. */
  async function finish(text, next) {
    tell(text);
    var b = el("button", "", "Undo");
    b.type = "button";
    acts.appendChild(b);
    if (!touched && next && !OC.calm) setTimeout(function () { if (!touched && acts.contains(b)) start(next); }, 4500);
    await run.press([b]);
  }
  async function type(text) {
    say.textContent = "";
    tell("");
    if (!OC.calm) for (var i = 1; i <= text.length; i++) { say.textContent = text.slice(0, i); await run.wait(22); }
    say.textContent = text;
    await run.wait(350);
  }

  /* ---------- the three requests ---------- */
  async function wallJob() {
    root.dataset.job = "wall";
    reset(); redraw(); active("revit");
    await type("Put a diamond pattern on this wall.");
    tell("Takes the wall from Revit, in its real place.");
    await run.tween(S.revit, "sel", 1, 500);
    await run.wait(400);
    await carry("revit", "rhino");
    await run.tween(S.rhino, "wall", 1, 400);
    root.classList.add("st-tune");
    tell("Builds the pattern in Grasshopper.");
    await run.tween(S.rhino, "pat", 1, 1300, true);
    if (!touched) (async function () { // shows that the sliders move, until somebody takes them
      await run.tween(S, "size", 1.05, 1500); await run.tween(S, "fade", 0.95, 1100); await run.tween(S, "size", 1.4, 1000);
    })().catch(function () { /* a press stopped the run */ });
    await decide("Move the sliders until you like it.", ["Bring it to Revit"], 5200);
    await carry("rhino", "revit");
    await run.tween(S.revit, "pat", 1, 1100, true);
    var no = await decide("A preview in Revit. Nothing has changed yet.", ["Apply", "Cancel"], 2600);
    if (no) { S.revit.pat = 0; S.revit.sel = 0; redraw(); tell("Cancelled. The model is as it was."); return; }
    S.revit.sure = 1; S.revit.sel = 0; redraw();
    await finish("Done. The pattern is on the wall in Revit.", 1);
    S.revit.pat = 0; S.revit.sure = 0; redraw();
    tell("One Undo took it back.");
  }

  async function lightJob() {
    root.dataset.job = "lights";
    reset(); S.revit.plan = 1; S.acad.lights = 1; S.rhino.wall = S.rhino.pat = 1; redraw(); active("acad");
    await type("Place our lights where the consultant drew them.");
    tell("Finds the light blocks in the AutoCAD drawing.");
    S.acad.line = "reading blocks";
    await run.tween(S.acad, "found", 1, 1700, true);
    S.acad.line = LIGHTS.length + " light blocks found"; redraw();
    await run.wait(500);
    await carry("acad", "revit");
    await run.tween(S.revit, "lights", 1, 1500, true);
    var no = await decide("Preview: " + LIGHTS.length + " of your own light families, in the same places.", ["Apply", "Cancel"], 2800);
    if (no) { S.revit.lights = 0; redraw(); tell("Cancelled. The model is as it was."); return; }
    await run.tween(S.revit, "lit", 1, 900);
    await finish("Done. " + LIGHTS.length + " lights are in the Revit model.", 2);
    S.revit.lights = 0; S.revit.lit = 0; redraw();
    tell("One Undo took them back.");
  }

  async function drawJob() {
    root.dataset.job = "draw";
    reset(); S.revit.plan = 1; S.acad.ink = 0; S.rhino.wall = S.rhino.pat = 1; redraw(); active("revit");
    await type("Draw this floor in AutoCAD.");
    tell("Reads the walls, doors and rooms in Revit.");
    await run.tween(S.revit, "scan", 1, 1500, true);
    await carry("revit", "acad");
    var no = await decide("Ready to draw 3 layers in your open drawing.", ["Draw it", "Cancel"], 2400);
    if (no) { tell("Cancelled. The drawing is as it was."); return; }
    S.acad.line = "drawing";
    tell("Draws it in place, a layer for each category.");
    await run.tween(S.acad, "ink", 1, 2600, true);
    S.acad.line = ""; redraw();
    root.classList.add("st-layered");
    await finish("Done. Press a layer to turn it off.");
    S.acad.ink = 0; S.acad.line = "U"; redraw();
    root.classList.remove("st-layered");
    tell("One U took it back.");
  }

  var JOBS = [["A pattern on a wall", wallJob], ["Lights from a drawing", lightJob], ["A floor in AutoCAD", drawJob]];
  function start(i) {
    [].forEach.call(asks.children, function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    root.classList.remove("st-tune", "st-layered");
    [].forEach.call(layers.children, function (b) { b.setAttribute("aria-pressed", "true"); });
    return run.go(JOBS[i][1]);
  }
  JOBS.forEach(function (j, i) {
    var b = el("button", "", j[0]);
    b.type = "button";
    b.addEventListener("click", function () { touched = true; start(i); });
    asks.appendChild(b);
  });
  root.addEventListener("pointerdown", function (e) { if (e.target.closest("button,input")) touched = true; });
  root.addEventListener("keydown", function () { touched = true; });
  [].forEach.call(inputs, function (inp, i) {
    inp.addEventListener("input", function () {
      touched = true;
      run.hold(S);
      S[i ? "fade" : "size"] = +inp.value;
      redraw();
    });
  });
  layers.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    S.acad[b.dataset.l] = S.acad[b.dataset.l] ? 0 : 1;
    b.setAttribute("aria-pressed", S.acad[b.dataset.l] ? "true" : "false");
    redraw();
  });

  var wide = 0;
  function relayout() { if (Math.abs(root.clientWidth - wide) > 1 || !arms.revit) { wide = root.clientWidth; layout(); } }
  if ("ResizeObserver" in window) new ResizeObserver(relayout).observe(root); else window.addEventListener("resize", relayout);
  layout(); redraw();
  asks.children[0].setAttribute("aria-pressed", "true");
  say.textContent = "Put a diamond pattern on this wall.";
  var begun = false;
  OC.seen(root, 0.35, function (on) {
    if (!on || begun) return;
    begun = true;
    start(0);
  });
})();
