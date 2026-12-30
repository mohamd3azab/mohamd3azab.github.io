/* The window of Octopus Flow, as it looks inside Octopus, on sample data: a flow that runs over the building, the picture
   of the connected computers, and Take control (control/, the page Octopus itself shows). It plays by itself, one view
   after the other, until the visitor touches it. Names, files and computers are samples. */
(function () {
  "use strict";
  var root = document.getElementById("oc-app");
  if (!root || !window.OC) return;
  var OC = window.OC, el = OC.el, svg = OC.svg, clamp = OC.clamp;

  /* ---------- the window ---------- */
  function icon(d, size, width) {
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (width || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function dot(x, y, r) { return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0"; }
  var I = {
    scene: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
    flows: "M7 6h10M6 8l5 8M18 8l-5 8" + dot(5, 6, 2) + dot(19, 6, 2) + dot(12, 18, 2),
    chat: "M4 5h16v11H9l-5 4zM8 9h8M8 12h5", work: "M9 5h11M9 12h11M9 19h11M3.5 5l1 1 2-2M3.5 12l1 1 2-2M3.5 19l1 1 2-2",
    team: "M3 20a6 6 0 0 1 12 0M16 14.2a5 5 0 0 1 5 4.8" + dot(9, 8, 3.5) + dot(16.5, 8.5, 2.5),
    brain: "M6.5 6.5l3.3 3.3M17.4 7.3l-3.1 2.6M6.5 17.5l3.3-3.3M17.4 16.8l-3.1-2.6" + dot(12, 12, 3) + dot(5, 5, 2) + dot(19, 6, 2) + dot(5, 19, 2) + dot(19, 18, 2),
    resources: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6", runs: "M3 12h4l3-8 4 16 3-8h4", computers: "M3 5h12v9H3zM6 18h6M9 14v4M18 9h3v9h-3z",
    apps: "M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3", settings: "M4 7h10M18 7h2M4 17h2M10 17h10" + dot(16, 7, 2) + dot(8, 17, 2),
    overview: "M4 20V9l8-5 8 5v11zM9 20v-6h6v6"
  };
  function rail(k, name, view) { return view ? '<button type="button" data-go="' + view + '" class="section">' + icon(I[k], 21) + "<span>" + name + "</span></button>" : '<div class="section" aria-hidden="true">' + icon(I[k], 21) + "<span>" + name + "</span></div>"; }
  root.innerHTML =
    '<div class="ow-views" role="group" aria-label="Views">' +
    '<button type="button" data-go="flow"><b>One job, three programs</b><span>Octopus Flow</span></button>' +
    '<button type="button" data-go="map"><b>One chat, many computers</b><span>Computers</span></button>' +
    '<button type="button" data-go="ctl"><b>Lead them all at once</b><span>Take control</span></button></div>' +
    '<p class="ow-says" aria-live="polite"></p><div class="ow-asks"></div><div class="ow-win"><div class="ow-app"><div class="top"><img src="octopus-mark.png" alt=""><span class="menus">File</span><span class="menus">Edit</span><span class="menus">View</span><span class="menus">Run</span><span class="menus">Help</span>' +
    '<span class="own on">Riverside Offices</span><i class="gap"></i><span class="find">Find <kbd>Ctrl+P</kbd></span><span class="wb">─</span><span class="wb">▢</span><span class="wb">✕</span></div>' +
    '<div class="middle"><div class="editor"><div class="strip"><span class="tab">' + icon(I.overview, 14) + 'Overview</span><span class="tab on"><i></i><b></b></span><i class="gap"></i><button type="button" class="ow-run"></button></div>' +
    '<div class="stage"><div class="ow-scene"><canvas aria-label="The building of the project. Drag to turn it."></canvas></div>' +
    '<div class="ow-flow"><div class="cards"></div></div><div class="ow-bar" role="status"></div>' +
    '<button type="button" class="ow-hide" aria-pressed="false">Hide flow</button><div class="ow-map" hidden></div></div></div>' +
    '<div class="rail"><em>Project</em>' + rail("scene", "Scene", "scene") + rail("flows", "Flows", "flow") + rail("chat", "Chat") + rail("work", "Work") + rail("team", "Team") + rail("brain", "Brain") +
    rail("resources", "Resources") + rail("runs", "Runs") + '<i class="gap"></i>' + rail("computers", "Computers", "map") + rail("apps", "Apps") + rail("settings", "Settings") + "</div></div>" +
    '<div class="bottom"><span class="g"><b>Revit</b> Riverside Offices.rvt</span><span class="g"><b>Rhino</b> connected</span><span class="g"><b>Grasshopper</b> inside Rhino</span><span class="g"><b>AutoCAD</b> Site plan.dwg</span><i class="gap"></i><span>Ask before acting</span></div></div>' +
    '<div class="ow-ctl" hidden></div></div>';
  function $(q) { return root.querySelector(q); }
  var win = $(".ow-win"), stage = $(".stage"), canvas = $("canvas"), cardBox = $(".cards"), flowBox = $(".ow-flow"), bar = $(".ow-bar"), runButton = $(".ow-run"), hide = $(".ow-hide");
  var mapBox = $(".ow-map"), ctl = $(".ow-ctl"), says = $(".ow-says"), asks = $(".ow-asks"), tab = $(".tab.on b"), tabIcon = $(".tab.on i");
  var touched = false, view = "", slim = false;

  function tell(t) { says.textContent = t; }
  function offer(labels) {
    asks.innerHTML = "";
    return labels.map(function (l) { var b = el("button", "", l); b.type = "button"; asks.appendChild(b); return b; });
  }

  /* ---------- the building behind the cards ---------- */
  var house = null, S = null, asked = 0, inView = false, held = null, last = 0;
  try { house = OC.Building && OC.Building(canvas); } catch (e) { if (window.console) console.error(e); }
  S = house ? house.S : { turn: 0 };
  var pieces = house ? house.pieces : 736;
  function ask() { if (!asked && inView && view !== "map") asked = requestAnimationFrame(frame); }
  function frame(now) {
    asked = 0;
    var dt = Math.min(50, now - (last || now));
    last = now;
    if (!held && !OC.calm) S.turn += dt * 0.00011;
    if (house) house.paint();
    if (!OC.calm) ask();
  }
  var run = OC.Runner(function () { if (OC.calm) ask(); });
  stage.addEventListener("pointerdown", function (e) { if (view !== "flow" || e.target.closest("button,.card")) return; held = [e.clientX, S.turn]; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener("pointermove", function (e) { if (held) { S.turn = held[1] - (e.clientX - held[0]) * 0.008; ask(); } });
  ["pointerup", "pointercancel"].forEach(function (n) { stage.addEventListener(n, function () { held = null; }); });

  /* ---------- the flow: cards as Octopus Flow draws them ---------- */
  var KIND = {
    trigger: ["Trigger", "#e0a43a", "M13 2 4 14h7l-1 8 9-12h-7l1-8z"], approval: ["Approval gate", "#e8854a", "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5"],
    output: ["Output", "#6cc08b", "M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"], revit: ["Revit", "#5b9be0", "M4 21V7l8-4 8 4v14M9 21v-6h6v6M3 21h18"],
    rhino: ["Rhino", "#c4c5ca", "M12 2l9 5v10l-9 5-9-5V7zM12 22V12M21 7l-9 5-9-5"], autocad: ["AutoCAD", "#e2574c", "M3 21l4-1L20 7l-3-3L4 17zM14 7l3 3M3 3h6M3 3v6"]
  };
  var CARDS = [ // id, kind, where, title, line, column, row, what comes before
    ["start", "trigger", "", "Manual button", "Run from Octopus", 0, 1, []],
    ["rhino", "rhino", "Render-PC", "Panel the facade", "Rhino script", 1, 0, ["start"]],
    ["read", "revit", "", "Read the floors", "Revit script", 1, 1, ["start"]],
    ["site", "autocad", "background", "Read the site plan", "Read layers", 1, 2, ["start"]],
    ["yes", "approval", "", "You approve", "Stops until Apply", 2, 1, ["rhino", "read", "site"]],
    ["build", "revit", "", "Build it in the model", "Create elements", 3, 0.5, ["yes"]],
    ["list", "output", "", "Panel list", "Export Excel", 3, 1.5, ["yes"]]
  ];
  var WORD = { "": "", add: "Added", run: "Running", done: "Done", wait: "Waiting" }, CW = 224, CH = 88, STEP = 280, ROW = 118;
  var card = {}, state = {}, wires = [], place = {}, zoom = 1, shift = [0, 0], follow = 0;
  var net = svg("svg", { "class": "wires", "aria-hidden": "true" }, cardBox);
  CARDS.forEach(function (c) {
    var k = KIND[c[1]], d = el("div", "card", '<div class="face"><span class="chip" style="color:' + k[1] + '">' + icon(k[2], 20, 1.8) + "</span><span class=\"words\"><small>" + k[0] + (c[2] ? " · " + c[2] : "") + "</small><b>" + c[3] + "</b><span>" + c[4] + '</span></span><em></em></div><i class="plus">+</i>');
    card[c[0]] = d;
    state[c[0]] = "off";
    place[c[0]] = [c[5] * STEP, c[6] * ROW];
    cardBox.appendChild(d);
    var from = null;
    d.addEventListener("pointerdown", function (e) { from = [e.clientX, e.clientY, place[c[0]][0], place[c[0]][1]]; d.setPointerCapture(e.pointerId); });
    d.addEventListener("pointermove", function (e) { if (from) { place[c[0]] = [from[2] + (e.clientX - from[0]) / zoom, from[3] + (e.clientY - from[1]) / zoom]; lay(); } });
    ["pointerup", "pointercancel"].forEach(function (n) { d.addEventListener(n, function () { from = null; }); });
    c[7].forEach(function (p) { wires.push([p, c[0], svg("path", { "class": "wire" }, net), svg("path", { "class": "tip", d: "M-8 -5L0 0L-8 5Z" }, net)]); });
  });
  function lay() {
    CARDS.forEach(function (c) { var p = place[c[0]]; card[c[0]].style.transform = "translate(" + p[0] + "px," + p[1] + "px)"; });
    wires.forEach(function (w) {
      var a = place[w[0]], b = place[w[1]], x1 = a[0] + CW + 34, y1 = a[1] + 44, x2 = b[0] - 4, y2 = b[1] + 44, m = Math.max(12, (x2 - x1) / 2);
      w[2].setAttribute("d", "M" + x1 + " " + y1 + " C" + (x1 + m) + " " + y1 + " " + (x2 - 8 - m) + " " + y2 + " " + (x2 - 8) + " " + y2);
      w[3].setAttribute("transform", "translate(" + x2 + " " + y2 + ")");
    });
  }
  function put(id, s, line) {
    state[id] = s;
    card[id].className = "card s-" + s;
    card[id].querySelector("em").textContent = WORD[s] || "";
    var own = CARDS.filter(function (c) { return c[0] === id; })[0];
    card[id].querySelector(".words>span").textContent = line || own[4];
    wires.forEach(function (w) {
      var a = state[w[0]], b = state[w[1]], on = a === "done" && /run|done|wait/.test(b);
      [w[2], w[3]].forEach(function (e) { e.classList.toggle("off", a === "off" || b === "off"); e.classList.toggle("lit", on); });
    });
    var at = CARDS.filter(function (c) { return state[c[0]] === "run"; }).length;
    runButton.innerHTML = at || state.yes === "wait" ? '<i class="stop"></i>Stop' + (at > 1 ? " · " + at + " at once" : "") : '<i class="play"></i>Run';
  }
  function fit() {
    slim = win.clientWidth < 700;
    root.classList.toggle("slim", slim);
    var w = stage.clientWidth, h = stage.clientHeight, all = 3 * STEP + CW + 34, tall = 2 * ROW + CH;
    if (!w) return;
    zoom = slim ? 0.86 : Math.min(1.25, (w - 64) / all, (h - 100) / tall);
    shift = slim ? [w / 2 - (follow * STEP + CW / 2) * zoom, (h - tall * zoom) / 2] : [(w - all * zoom) / 2, Math.max(84, (h + 62 - tall * zoom) / 2)];
    cardBox.style.transform = "translate(" + shift[0] + "px," + shift[1] + "px) scale(" + zoom + ")";
    layMap();
    ask();
  }
  function go(column) { if (follow !== column) { follow = column; if (slim) fit(); } } // on a phone the picture follows the step that runs
  function note(html) { bar.innerHTML = html; bar.classList.toggle("on", !!html); return bar.querySelectorAll("button"); }
  function flowShown(on) { flowBox.classList.toggle("gone", !on); hide.setAttribute("aria-pressed", on ? "false" : "true"); hide.textContent = on ? "Hide flow" : "Show flow"; canvas.classList.toggle("bright", !on); }
  hide.addEventListener("click", function () { flowShown(hide.getAttribute("aria-pressed") === "true"); });

  var FACADE = { fins: "fins", bands: "bands", screen: "a screen" }, said = "fins", built = false;
  async function lay_out() { // an agent builds the flow from one sentence
    CARDS.forEach(function (c) { put(c[0], "off"); });
    S.skin = S.real = S.site = S.read = 0;
    tell("Say the job once. Your AI lays it out as a flow.");
    var line = "Panel the facade in Rhino, read the site and the floors, ask me, then build it in Revit.";
    for (var i = 0; i < CARDS.length; i++) {
      go(CARDS[i][5]);
      note('<div class="who"><i></i>Agent is building this flow<span>' + (i + 1) + " / " + CARDS.length + '</span></div><q>' + line + "</q>");
      put(CARDS[i][0], "add");
      await run.wait(i ? 520 : 1100);
    }
    await run.wait(700);
    CARDS.forEach(function (c) { put(c[0], ""); });
    note("");
    go(0);
    built = true;
    await run.wait(700);
  }
  function counted(id, n, ms, part) { // "1 of 4 done", as a card says how far its list is
    var o = { k: 0 }, live = true;
    (async function () { for (var i = 0; i < n && live; i++) { put(id, "run", i + " of " + n + " done"); await run.wait(ms / n); } })().catch(function () { /* a press stopped the run */ });
    return part(o).then(function () { live = false; });
  }
  async function perform() {
    var first = S.skin === 0, bs;
    flowShown(true);
    CARDS.forEach(function (c) { put(c[0], ""); });
    put("start", "run");
    go(0);
    await run.wait(500);
    put("start", "done");
    go(1);
    tell("Rhino, Revit and AutoCAD work at the same time, on two computers.");
    if (!first) { S.from = S.to; S.to = said; S.mix = 0; S.real = 0; } else { S.from = S.to = said; S.mix = 1; }
    S.read = S.site = 0;
    await Promise.all([
      counted("rhino", 4, 4600, function () { return run.tween(S, first ? "skin" : "mix", 1, 4600, true); }).then(function () { put("rhino", "done", pieces + " panels"); }),
      (async function () { put("read", "run"); await run.tween(S, "read", 1, 2700, true); put("read", "done", "16 floors"); })(),
      (async function () { put("site", "run"); await run.tween(S, "site", 1, 3700, true); put("site", "done", "4 layers"); })()
    ]);
    go(2);
    put("yes", "wait");
    tell("It stops and asks you.");
    bs = note('<div class="ap"><b>Approval · waiting for Apply</b><span>You approve · nothing after this step runs until you press Apply.</span></div><button type="button" class="yes">Apply</button><button type="button">Cancel</button>');
    var pick = await run.press([bs[0], bs[1]], touched ? 0 : 3000, function () { return !touched; });
    note("");
    if (pick) {
      put("yes", "");
      tell("Cancelled. The model is as it was.");
      return again();
    }
    put("yes", "done");
    go(3);
    tell("Rhino’s panels become Revit elements, and Excel gets the list.");
    await Promise.all([
      (async function () { put("build", "run"); await run.tween(S, "real", 1, 3000, true); put("build", "done", pieces + " in the model"); })(),
      (async function () { put("list", "run"); await run.wait(1700); put("list", "done", "Panels.xlsx"); })()
    ]);
    await run.wait(900);
    flowShown(false);
    tell("One sentence, three programs, two computers. You said yes once.");
    return again();
  }
  async function again() {
    var keys = Object.keys(FACADE).filter(function (k) { return k !== said; }), bs = offer(keys.map(function (k) { return "Make it " + FACADE[k]; }).concat("Run it again"));
    if (!touched) return run.wait(4200);
    var p = await run.press(bs);
    if (p < keys.length) said = keys[p];
    offer([]);
    return perform();
  }
  async function flow() {
    offer([]);
    note("");
    flowShown(true);
    if (!built) await lay_out();
    await perform();
  }
  runButton.addEventListener("click", function () { if (view !== "flow") return; touched = true; if (state.start === "done" && /Stop/.test(runButton.textContent)) { run.stop(); note(""); CARDS.forEach(function (c) { put(c[0], ""); }); tell("Stopped."); run.go(again); return; } offer([]); run.go(async function () { if (!built) await lay_out(); await perform(); }); });

  /* ---------- the picture of the computers, as Octopus draws it ---------- */
  var TINT = { Revit: "#5b9be0", Rhino: "#c4c5ca", AutoCAD: "#e2574c", Grasshopper: "#7fbf6a" };
  var NODES = { // name, line, open there, jobs
    chat: ["Your chat in Claude", "On your phone or any computer"],
    me: ["Your computer", "This computer", [["Revit", "Riverside.rvt"], ["AutoCAD", "Site plan.dwg"]], ["Tags 14 rooms", "Numbers the parking"]],
    lina: ["Lina", "Lets you work in this project", [["Revit", "Tower.rvt"]], ["Checks the levels", "Finds the clashes"], "L"],
    sami: ["Sami", "Lets you work in this project", [["AutoCAD", "Plan.dwg"]], ["Cleans the layers", "Draws the stairs"], "S"],
    studio: ["Studio-PC", "Your other computer", [["Revit", "Offices.rvt"], ["Rhino", "Facade.3dm"]], ["Counts the doors", "Makes the sheets"]],
    render: ["Render-PC", "Your other computer", [["Rhino", "Lobby.3dm"], ["Grasshopper", "Ceiling.gh"]], ["Draws the lobby ceiling", "Tries 40 facades"]]
  };
  var WIDE = { size: [940, 436], chat: [335, 0, 270, 108, 0], me: [335, 158, 270, 222, 268], lina: [0, 14, 230, 186, 204], sami: [0, 246, 230, 186, 204], studio: [710, 14, 230, 186, 204], render: [710, 246, 230, 186, 204] };
  var SLIM = { size: [352, 540], chat: [51, 0, 250, 92, 0], me: [82, 122, 188, 148, 158], lina: [0, 420, 172, 120, 122], sami: [180, 420, 172, 120, 122], studio: [0, 290, 172, 120, 122], render: [180, 290, 172, 120, 122] };
  var at = null, thing = {}, lights = {}, mapNet, mapIn, jobs = {}, jobNext = {};
  function drawMap() {
    mapBox.innerHTML = '<div class="lm-head"><b>Your computers and colleagues</b><span></span></div><div class="lm-room"><div class="lm-drawn"></div></div>';
    mapIn = mapBox.querySelector(".lm-drawn");
    mapNet = svg("svg", { "class": "lm-wires", "aria-hidden": "true" }, mapIn);
    Object.keys(NODES).forEach(function (k) {
      var n = NODES[k], isChat = k === "chat", d = el(isChat ? "div" : "button", "lm-node on " + (isChat ? "source" : ""), "");
      if (!isChat) { d.type = "button"; d.setAttribute("aria-label", n[0] + ". Press to give it a job."); }
      d.innerHTML = isChat ? '<span class="lm-phone"><i></i><i></i><i></i></span>' : '<span class="lm-device"><span class="lm-screen"><span class="lm-glass"><span class="lm-windows n' + n[2].length + '">' +
        n[2].map(function (p) { return '<span class="lm-window" style="border-top-color:' + TINT[p[0]] + '"><b>' + p[0] + "</b><i>" + p[1] + "</i></span>"; }).join("") + "</span></span></span>" + (n[4] ? '<span class="lm-face">' + n[4] + "</span>" : "") + "</span>";
      d.innerHTML += '<span class="lm-words"><span class="lm-name"><i class="lm-dot"></i>' + n[0] + '</span><span class="lm-line">' + n[1] + "</span></span>";
      mapIn.appendChild(d);
      thing[k] = d;
      if (!isChat) d.addEventListener("click", function () { touched = true; if (k === "sami" && !joined) run.go(join); else if (!jobs[k]) job(k, 6000).catch(function () { /* the view changed */ }); });
    });
    layMap();
  }
  function edge(k) { // the screen or phone as it is drawn, so a line touches it
    var e = thing[k].querySelector(".lm-screen,.lm-phone"), x = 0, y = 0, o = e;
    while (o && o !== mapIn) { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; }
    return { x: x, y: y, w: e.offsetWidth, h: e.offsetHeight };
  }
  function way(from, to) {
    var a = edge(from), b = edge(to), left = b.x < a.x, ax = a.x + a.w / 2, bx = b.x + b.w / 2;
    if (from === "chat" && to === "me") return "M" + ax + " " + (a.y + a.h) + "L" + bx + " " + b.y;
    if (slim && (to === "lina" || to === "sami")) { // along the edge, beside the row above
      var ox = left ? a.x : a.x + a.w, oy = a.y + a.h * 0.75, e = left ? 5 : 347, ty = b.y + b.h / 2, tx = left ? b.x : b.x + b.w;
      return "M" + ox + " " + oy + "C" + e + " " + oy + " " + e + " " + oy + " " + e + " " + (oy + 50) + "L" + e + " " + (ty - 24) + "C" + e + " " + ty + " " + e + " " + ty + " " + tx + " " + ty;
    }
    if (slim) { var sx = left ? a.x : a.x + a.w, mx = left ? b.x + 26 : b.x + b.w - 26, sy = a.y + a.h * 0.35; return "M" + sx + " " + sy + "C" + mx + " " + sy + " " + mx + " " + sy + " " + mx + " " + b.y; }
    var x1 = left ? a.x : a.x + a.w, x2 = left ? b.x + b.w : b.x, y1 = a.y + a.h / 2, y2 = b.y + b.h * (from === "chat" ? 0.3 : 0.5), m = (x1 + x2) / 2;
    return "M" + x1 + " " + y1 + "C" + m + " " + y1 + " " + m + " " + y2 + " " + x2 + " " + y2;
  }
  var FROM = { me: "chat", lina: "me", sami: "me", studio: "chat", render: "me" };
  function layMap() {
    if (!mapIn || mapBox.hidden) return;
    at = slim ? SLIM : WIDE;
    var room = mapBox.querySelector(".lm-room"), k = Math.min(1.6, room.clientWidth / at.size[0], room.clientHeight / at.size[1]);
    mapIn.style.cssText = "width:" + at.size[0] + "px;height:" + at.size[1] + "px;transform:translate(" + (room.clientWidth - at.size[0] * k) / 2 + "px," + (room.clientHeight - at.size[1] * k) / 2 + "px) scale(" + k + ")";
    Object.keys(NODES).forEach(function (n) {
      var p = at[n], s = thing[n].querySelector(".lm-screen");
      thing[n].style.cssText = "left:" + p[0] + "px;top:" + p[1] + "px;width:" + p[2] + "px;height:" + p[3] + "px";
      if (s) s.style.width = Math.min(p[4], (p[3] - 62) * 1.6) + "px";
    });
    mapNet.innerHTML = "";
    lights = {};
    [["chat", "me"], ["me", "lina"], ["me", "sami"], ["me", "studio"], ["me", "render"], ["chat", "studio"]].forEach(function (w) {
      if (slim && w[0] === "chat" && w[1] === "studio") return;
      var d = way(w[0], w[1]), g = svg("g", { "class": "lm-wire" + (w[0] === "chat" && w[1] !== "me" ? " none" : w[1] === "sami" && !joined ? " faint" : "") }, mapNet), n = d.match(/-?[\d.]+/g);
      svg("path", { d: d }, g);
      svg("circle", { cx: n[0], cy: n[1], r: 3.5 }, g);
      svg("circle", { cx: n[n.length - 2], cy: n[n.length - 1], r: 3.5 }, g);
    });
    Object.keys(jobs).forEach(function (n) { if (jobs[n]) shine(n); });
  }
  function shine(k) {
    var from = slim && k !== "me" ? "me" : FROM[k], d = way(from, k), g = svg("g", { "class": "lm-go" }, mapNet);
    svg("path", { d: d, "class": "lm-flow" }, g);
    if (!OC.calm) [0, -0.8].forEach(function (b) { var c = svg("circle", { r: 4.5, "class": "lm-light" }, g); svg("animateMotion", { dur: "1.6s", begin: b + "s", repeatCount: "indefinite", path: d }, c); });
    lights[k] = g;
  }
  function count() {
    var n = Object.keys(jobs).filter(function (k) { return jobs[k]; }).length;
    mapBox.querySelector(".lm-head span").textContent = (joined ? 4 : 3) + " other computers are on. " + (n === 1 ? "1 job runs now." : n + " jobs run now.");
  }
  async function job(k, ms) {
    var n = NODES[k], line = thing[k].querySelector(".lm-line"), i = jobNext[k] = ((jobNext[k] == null ? -1 : jobNext[k]) + 1) % 2;
    jobs[k] = true;
    shine(k);
    thing[k].classList.add("works");
    line.textContent = n[3][i];
    count();
    try { await run.wait(OC.calm ? 1e7 : ms); } finally {
      jobs[k] = false;
      if (lights[k]) lights[k].remove();
      thing[k].classList.remove("works");
      line.textContent = n[1];
      count();
    }
  }
  /* A colleague on the same network: asked, connected, and the person says what they may do. */
  var joined = false;
  function sami(name, line) { thing.sami.classList.toggle("ghost", !joined); thing.sami.querySelector(".lm-name").lastChild.textContent = name; thing.sami.querySelector(".lm-line").textContent = line; }
  async function join() {
    sami("Sami", "Asked. Waiting for a yes");
    tell("Sami is on the same network. Octopus asks.");
    shine("sami");
    await run.wait(2300);
    joined = true;
    sami("Sami", NODES.sami[1]);
    layMap();
    count();
    if (!touched) { tell("Sami said yes, and can work with you from here."); return run.wait(1500); }
    var MAY = ["Nothing yet", "This project", "The whole computer"], bs = offer(MAY);
    tell("Sami said yes. What may Sami do on your computer?");
    for (;;) {
      var k = await run.press(bs);
      bs.forEach(function (b, i) { b.setAttribute("aria-pressed", i === k ? "true" : "false"); });
      tell(["Sami can do nothing on your computer.", "Sami can work in this project.", "Sami can work on all of it."][k] + " Now press a computer to give it a job.");
    }
  }
  async function map() {
    if (!mapIn) drawMap();
    if (!joined) sami("A colleague", "Press to connect");
    count();
    layMap();
    tell(touched ? "Press a computer to give it a job." : "One chat gives each computer its own job.");
    offer([]);
    var turn = ["studio", "render", "lina", "me"];
    for (var i = 0; touched ? i < 3 : i < 7; i++) {
      var k = turn[i % 4];
      if (!jobs[k]) job(k, 5200).catch(function () { /* the view changed */ });
      await run.wait(i < 3 ? 1100 : 1700);
      if (i === 3 && !touched && !joined) { await join(); turn[2] = "sami"; }
    }
    await run.wait(2600);
    if (touched) tell("Press a computer to give it a job.");
  }

  /* ---------- Take control: the page Octopus itself shows, over the window ---------- */
  var page = null, PCS = [["studio", "Studio-PC", "", ["Revit · Riverside Offices", "Rhino · Facade"], "Count the doors"], ["render", "Render-PC", "", ["Rhino · Lobby", "Grasshopper · Ceiling"], "Draw the lobby ceiling"], ["lina", "LINA-PC", "Lina", ["Revit · Tower"], "Check the levels"]];
  function rows(st) { return PCS.map(function (p, i) { return { id: p[0], name: p[1], of: p[2], good: true, works: st[i] === 1, ended: st[i] === 2, state: ["Ready", "Working: " + p[4], "Finished: " + p[4]][st[i]], programs: p[3] }; }); }
  function control() {
    return new Promise(function (ok, no) {
      if (page) { page.remove(); page = null; }
      var f = page = el("iframe");
      f.title = "Take control, as Octopus shows it";
      f.setAttribute("tabindex", "-1");
      f.onload = function () { if (f.contentWindow && f.contentWindow.octopusControl) ok(f.contentWindow); else no("stop"); };
      f.src = "control/index.html";
      ctl.appendChild(f);
      var k = slim ? 0.56 : Math.min(1, win.clientWidth / 1160);
      f.style.cssText = "width:" + win.clientWidth / k + "px;height:" + win.clientHeight / k + "px;transform:scale(" + k + ")";
    });
  }
  async function lead(w) {
    var d = w.document, st = [0, 0, 0], open = true, corner = { x: w.innerWidth - 150, y: w.innerHeight - 170, s: 176 };
    function say(o) { o.event = o.event || "now"; w.octopusControl.heard(o); }
    d.getElementById("smaller").addEventListener("click", function () { touched = true; open = false; tell("Octopus goes to the corner, and the work goes on."); });
    d.getElementById("off").addEventListener("click", function () { touched = true; tell("Their screens are clear again. The work goes on."); });
    d.getElementById("end").addEventListener("click", function () { touched = true; open = false; w.octopusControl.heard({ event: "leave", corner: null }); tell("Each computer is on its own again."); });
    say({ event: "open", role: "lead", word: "Leader", line: "3 computers, 5 files open", computers: rows(st), corner: corner });
    function now() { var n = st.filter(function (s) { return s === 1; }).length; say({ computers: rows(st), works: n > 0, line: n ? n + " of 3 computers work now" : "All 3 computers are done" }); }
    await run.wait(5200);
    for (var i = 0; i < 3 && open; i++) { st[i] = 1; now(); await run.wait(900); }
    await run.wait(3200);
    for (i = 0; i < 3 && open; i++) { st[i] = 2; now(); await run.wait(800); }
    await run.wait(1800);
  }
  async function led(w) {
    w.octopusControl.heard({ event: "open", role: "led", word: "OCTOPUS", line: "Omar Haddad leads this computer", programs: ["Revit · Riverside Offices", "AutoCAD · Site plan"], corner: { x: w.innerWidth - 150, y: w.innerHeight - 170, s: 150 } });
    await run.wait(8200);
  }
  async function take(which) {
    var pair = offer(["The computer that leads", "A computer that is led"]);
    function mark(k) { pair.forEach(function (b, i) { b.setAttribute("aria-pressed", i === k ? "true" : "false"); }); }
    pair.forEach(function (b, i) { b.addEventListener("click", function () { touched = true; run.go(function () { return take(i); }); }); });
    for (var k = which || 0; k < 2; k++) {
      mark(k);
      tell(k ? "The computer that is led sees who leads it, and what is open." : "Say “take control”. Every computer you may use works for you.");
      var w = await control();
      await (k ? led(w) : lead(w));
      if (touched) return;
    }
  }

  /* ---------- the three views ---------- */
  var VIEWS = { flow: [flow, "Facade and doors", I.flows], map: [map, "Computers", I.computers], ctl: [take, "Facade and doors", I.flows] }, ORDER = ["flow", "map", "ctl"];
  VIEWS.flow[1] = VIEWS.ctl[1] = "New facade";
  function show(v) {
    if (v === "scene") { if (view !== "flow") show("flow"); flowShown(false); return; }
    view = v;
    run.stop();
    note("");
    if (page && v !== "ctl") { page.remove(); page = null; }
    ctl.hidden = v !== "ctl";
    mapBox.hidden = v !== "map";
    root.dataset.view = v;
    [].forEach.call(root.querySelectorAll("[data-go]"), function (b) { var on = b.dataset.go === v; b.classList.toggle("on", on); if (b.closest(".ow-views")) b.setAttribute("aria-pressed", on ? "true" : "false"); });
    tab.textContent = VIEWS[v][1];
    tabIcon.innerHTML = icon(VIEWS[v][2], 14);
    if (v === "ctl") { CARDS.forEach(function (c) { put(c[0], ""); }); flowShown(false); }
    ask();
    run.go(async function () {
      await VIEWS[v][0]();
      while (!touched && !OC.calm) { await run.wait(1200); if (inView && !touched) { setTimeout(function () { if (!touched) show(ORDER[(ORDER.indexOf(v) + 1) % 3]); }, 0); return; } }
    });
  }
  root.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) { touched = true; show(b.dataset.go); } });
  root.addEventListener("pointerdown", function (e) { if (e.target.closest("button,.stage")) touched = true; }, true);
  root.addEventListener("keydown", function (e) { if (e.key !== "Tab") touched = true; });

  CARDS.forEach(function (c) { put(c[0], "off"); });
  lay();
  if ("ResizeObserver" in window) new ResizeObserver(fit).observe(win); else window.addEventListener("resize", fit);
  fit();
  tell("Say the job once. Your AI lays it out as a flow.");
  root.querySelector(".ow-views button").classList.add("on");
  var begun = false;
  OC.seen(win, 0.08, function (on) { inView = on; last = 0; ask(); });
  OC.seen(win, 0.35, function (on) { if (on && !begun) { begun = true; if (!view) show("flow"); } });
})();
