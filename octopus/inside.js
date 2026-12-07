/* "Watch it work": Revit with the Octopus Agent docked, drawn in HTML, plays four scenes in turn.
   The plan is a sample; the words, steps and windows follow Octopus's own (see the note under it). */
(function () {
  "use strict";
  var root = document.getElementById("oc-inside");
  if (!root) return;

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function icon(d) { return '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; }

  var I = {
    wall: "M3 8h18v8H3zM3 12h18", door: "M6 21V3h10v18M6 21h12M13 12h1", win: "M4 4h16v16H4zM12 4v16M4 12h16",
    comp: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5", col: "M8 3h8v18H8zM6 3h12M6 21h12",
    roof: "M2 15L12 5l10 10M5 13v6h14v-6", ceil: "M3 7h18M5 7v3M9 7v3M13 7v3M17 7v3M3 17h18", floor: "M3 15l5-6h13l-5 6zM3 15v3h13l5-6v-3",
    chat: "M4 5h16v11H9l-5 4z", brain: "M12 4a4 4 0 0 0-7 3 4 4 0 0 0 0 6 4 4 0 0 0 7 4zm0 0a4 4 0 0 1 7 3 4 4 0 0 1 0 6 4 4 0 0 1-7 4z",
    star: "M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z", link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6", xls: "M4 3h16v18H4zM4 9h16M4 15h16M10 3v18",
    tag: "M3 12V4h8l10 10-8 8zM7.5 8.5h.01", cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5",
    msg: "M4 5h16v11H9l-5 4z", file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6", grid: "M4 4h16v16H4zM4 10h16M4 16h16M10 4v16",
    dwg: "M5 19L19 5M5 5v14h14", book: "M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z", sync: "M20 12a8 8 0 0 1-14 5M4 12a8 8 0 0 1 14-5M18 3v4h-4M6 21v-4h4",
    hash: "M5 9h14M5 15h14M10 4L8 20M16 4l-2 16", rooms: "M4 4h16v16H4zM4 12h8M12 4v16", sheets: "M7 3h11v14H7zM4 7v14h11", pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4", fam: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"
  };

  /* ---------- the window ---------- */
  var html =
    '<div class="ins-title"><b>R</b><span>Octopus Demo — Floor Plan: Level 4</span><em>– □ ×</em></div>' +
    '<div class="ins-tabs"><span class="file">File</span><span class="arch on">Architecture</span><span>Structure</span><span>Systems</span><span>Insert</span><span>Annotate</span><span>Analyze</span><span>View</span><span>Manage</span><span>Add-Ins</span><span class="oct">Octopus</span></div>' +
    '<div class="ins-ribbon"><div class="ins-rp rp-arch"></div><div class="ins-rp rp-oct" hidden></div></div>' +
    '<div class="ins-body"><aside class="ins-props"></aside><div class="ins-view"><div class="ins-vt"><span>Level 4</span><span>Sheet A-104</span></div></div>' +
    '<aside class="ins-agent"><div class="ins-ah">Octopus Agent</div><div class="ins-aid"><span class="ins-av">O</span><div><strong>Octopus Agent</strong><small>Octopus Demo · Level 4</small></div></div>' +
    '<div class="ins-log" aria-live="polite"></div><div class="ins-in"><div class="ins-box"><span></span><b>↑</b></div><div class="ins-mode"><span>Ask before acting ▾</span><span>Enter sends</span></div></div></aside></div>' +
    '<div class="ins-sb"><span>Ready</span><span>Main Model</span><span>Exclude Options</span></div>';
  var win = el("div", "ins-win", html);
  win.setAttribute("aria-label", "Octopus inside Revit, an animated demonstration");
  root.appendChild(win);

  function group(name, btns) {
    return '<div class="ins-grp"><div>' + btns.map(function (b) {
      return '<span class="ins-btn' + (b[2] || "") + '">' + (b[1].charAt(0) === "<" ? b[1] : icon(b[1])) + b[0] + "</span>";
    }).join("") + "</div><small>" + name + "</small></div>";
  }
  win.querySelector(".rp-arch").innerHTML =
    group("Select", [["Modify", "M6 3l12 9-5 1 3 6-2 1-3-6-4 3z"]]) +
    group("Build", [["Wall", I.wall], ["Door", I.door], ["Window", I.win], ["Component", I.comp], ["Column", I.col], ["Roof", I.roof], ["Ceiling", I.ceil], ["Floor", I.floor]]);
  win.querySelector(".rp-oct").innerHTML =
    group("Octopus", [["Home", '<img src="octopus-mark.png" alt="">'], ["Octopus Agent", I.chat], ["My skills", I.star], ["Connect AI", I.link]]) +
    group("Knowledge", [["Focus", I.eye], ["Brain Watch", I.brain]]) +
    group("Documentation", [["Parameters in Excel", I.xls]]) +
    group("My tools", [["Tag doors", I.tag, " new"]]);
  var newBtn = win.querySelector(".ins-btn.new");

  win.querySelector(".ins-props").innerHTML =
    '<div class="ins-ph">Properties</div><div class="ins-pt"><i></i><div>Floor Plan<br>Working Plan</div></div>' +
    '<div class="ins-pg">Graphics</div>' +
    [["View Scale", "1 : 100"], ["Display Model", "Normal"], ["Detail Level", "Coarse"], ["Parts Visibility", "Show Original"], ["Discipline", "Architectural"], ["Color Scheme", "<none>"], ["Sun Path", "☐"]]
      .map(function (r) { return '<div class="ins-pr"><span>' + r[0] + "</span><span>" + r[1].replace("<", "&lt;").replace(">", "&gt;") + "</span></div>"; }).join("") +
    '<div class="ins-pg">Extents</div>' +
    [["Crop View", "☑"], ["Crop Region Visible", "☐"], ["Associated Level", "Level 4"], ["Scope Box", "None"], ["Depth Clipping", "No clip"]]
      .map(function (r) { return '<div class="ins-pr"><span>' + r[0] + "</span><span>" + r[1] + "</span></div>"; }).join("");

  /* ---------- the plan: a sample floor, 12 doors ---------- */
  var view = win.querySelector(".ins-view");
  var plan = svg("svg", { "class": "ins-plan", viewBox: "0 0 800 500", preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "A sample floor plan of Level 4" }, view);
  [[60, "1"], [290, "2"], [510, "3"], [740, "4"]].forEach(function (g) {
    svg("line", { "class": "g", x1: g[0], y1: 42, x2: g[0], y2: 478 }, plan);
    svg("circle", { "class": "gb", cx: g[0], cy: 26, r: 14 }, plan); svg("text", { "class": "gt", x: g[0], y: 26 }, plan).textContent = g[1];
  });
  [[60, "A"], [250, "B"], [460, "C"]].forEach(function (g) {
    svg("line", { "class": "g", x1: 42, y1: g[0], x2: 778, y2: g[0] }, plan);
    svg("circle", { "class": "gb", cx: 26, cy: g[0], r: 14 }, plan); svg("text", { "class": "gt", x: 26, y: g[0] }, plan).textContent = g[1];
  });
  [[60, 60, 280, 140], [460, 60, 280, 140], [60, 250, 230, 210], [290, 250, 220, 210], [510, 250, 230, 210]].forEach(function (r) {
    svg("rect", { "class": "rm", x: r[0], y: r[1], width: r[2], height: r[3] }, plan);
  });
  // core: stair and lift
  svg("rect", { "class": "core", x: 350, y: 70, width: 44, height: 120 }, plan);
  for (var s = 0; s < 10; s++) svg("line", { "class": "core", x1: 350, y1: 76 + s * 11.5, x2: 394, y2: 76 + s * 11.5 }, plan);
  svg("rect", { "class": "core", x: 404, y: 90, width: 48, height: 48 }, plan);
  svg("path", { "class": "core", d: "M404 90l48 48M452 90l-48 48" }, plan);
  [[60, 60, 740, 60], [740, 60, 740, 460], [740, 460, 60, 460], [60, 460, 60, 60]].forEach(function (w) { svg("line", { "class": "w", x1: w[0], y1: w[1], x2: w[2], y2: w[3] }, plan); });
  [[60, 200, 740, 200], [60, 250, 740, 250], [340, 60, 340, 200], [460, 60, 460, 200], [290, 250, 290, 460], [510, 250, 510, 460],
   [200, 60, 200, 200], [600, 60, 600, 200], [60, 360, 200, 360], [290, 360, 420, 360], [420, 360, 420, 460], [600, 360, 740, 360], [600, 360, 600, 460], [200, 360, 200, 460]
  ].forEach(function (w) { svg("line", { "class": "wi", x1: w[0], y1: w[1], x2: w[2], y2: w[3] }, plan); });
  [["Apartment 401", 130, 140], ["401 Bed", 270, 140], ["Stair", 372, 216], ["Apartment 402", 530, 140], ["402 Bed", 670, 140],
   ["Apartment 403", 175, 315], ["Bath", 130, 415], ["Apartment 404", 400, 315], ["Bed", 355, 415], ["Apartment 405", 625, 315], ["Bed", 670, 415]
  ].forEach(function (t) { svg("text", { "class": "rt", x: t[1], y: t[2] }, plan).textContent = t[0]; });
  // door: hinge x,y, wall direction angle, side
  var DOORS = [[250, 200, 0], [480, 200, 0], [360, 200, 0], [228, 250, 180], [458, 250, 180], [688, 250, 180],
               [200, 100, 90], [600, 100, 90], [118, 360, 0], [338, 360, 0], [420, 376, 90], [648, 360, 0]];
  var doorEls = [], tagEls = [];
  DOORS.forEach(function (d, i) {
    var g = svg("g", { transform: "translate(" + d[0] + " " + d[1] + ") rotate(" + d[2] + ")" }, plan);
    svg("rect", { "class": "gap", x: 1, y: -3, width: 30, height: 6 }, g);
    svg("path", { "class": "dl", d: "M0 0V-31" }, g);
    svg("path", { "class": "da", d: "M0 -31A31 31 0 0 1 31 0" }, g);
    doorEls.push(g);
    // tag beside the door, upright whatever the door's angle
    var rad = d[2] * Math.PI / 180, cx = d[0] + Math.cos(rad) * 16 - Math.sin(rad) * 20, cy = d[1] + Math.sin(rad) * 16 + Math.cos(rad) * 20;
    var t = svg("g", { "class": "tag" }, plan);
    t.style.transformOrigin = cx + "px " + cy + "px";
    svg("rect", { x: cx - 15, y: cy - 7.5, width: 30, height: 15, rx: 3 }, t);
    svg("text", { x: cx, y: cy + .5 }, t).textContent = "D" + (i + 1 < 10 ? "0" : "") + (i + 1);
    tagEls.push(t);
  });

  /* ---------- preview window, pointer, Octopus window ---------- */
  var rows = "";
  for (var r = 0; r < 5; r++) rows += "<div><span>Added</span><span>Door Tags</span><span>Door Tag D" + (r < 9 ? "0" : "") + (r + 1) + "</span><span>" + (2652458 + r) + "</span></div>";
  var pv = el("div", "ins-pv",
    '<div class="ins-pvt">Octopus · Script: Tag the untagged doors in this view</div><div class="ins-pvb"><span class="ins-chip">PREVIEW</span>' +
    "<h4>Script: Tag the untagged doors in this view</h4><small>Octopus Demo · written by an AI model, checked before it runs</small>" +
    '<div class="ins-fig"><div><b>12</b><small>Added</small></div><div><b>0</b><small>Modified</small></div><div><b>0</b><small>Deleted</small></div></div>' +
    '<div class="ins-tbl"><div><span>Change</span><span>Category</span><span>Name</span><span>Element id</span></div>' + rows + "</div></div>" +
    '<div class="ins-pvf"><p><b>Nothing has changed yet.</b> Apply makes the change in one step; Undo in Revit reverts it all.</p><span>Cancel</span><span class="ap">Apply</span></div>');
  win.appendChild(pv);
  var applyBtn = pv.querySelector(".ap");

  var cur = el("div", "ins-cur", '<svg viewBox="0 0 20 20" width="20" height="20"><path d="M2 1l14 9-6.5 1.2L13 18l-2.6 1.2-3.4-6.8L2 16z" fill="#fff" stroke="#111" stroke-width="1.2" stroke-linejoin="round"/></svg>');
  win.appendChild(cur);

  var CARDS_IN = [["cube", "Revit model", "The live model and its links", 1], ["msg", "Chat", "Arabic or English: Octopus Agent, Claude, Codex"],
    ["file", "Files and folders", "PDF specs, standards and attached files", 1], ["grid", "Excel and CSV", "Sheet lists and schedules", 1],
    ["dwg", "Consultant DWG", "Drawings and their blocks", 1], ["book", "Team knowledge", "Project memory and the team’s rules"], ["sync", "Changes after a sync", "Sync guard and Brain Watch"]];
  var CARDS_OUT = [["hash", "Exact answers", "Counts and quantities from code"], ["rooms", "Rooms and floors", "What is in each room, with evidence"],
    ["sheets", "Views, sheets, schedules", "Made, copied, printed and exported"], ["grid", "Ceilings and fixtures", "Centring, shadow gap, bulkheads"],
    ["pin", "Families and DWG", "Built, flexed, placed from blocks"], ["star", "Your skills and buttons", "Teach a job once, run it again"], ["shield", "Rule checks and reports", "What breaks a rule, what changed"]];
  function cards(list) {
    return list.map(function (c) {
      return '<div class="ins-card"><i>' + '<svg viewBox="0 0 24 24"><path d="' + I[c[0]] + '"/></svg></i><b>' + c[1] + "</b><small>" + c[2] + "</small>" + (c[3] ? "<u>Show files ›</u>" : "") + "</div>";
    }).join("");
  }
  var brain = el("div", "ins-brain",
    '<div class="ins-bt"><span>Octopus — Octopus Demo</span><em>– □ ×</em></div>' +
    '<nav class="ins-bn"><div class="ins-bl"><img src="octopus-mark.png" alt=""><strong>OCTOPUS</strong><small>The Model Brain for Revit</small></div>' +
    "<h5>WORKSPACE</h5><span>Home</span><span class=\"on\">Project brain</span><span>Skills &amp; tools</span><span>Project rules</span>" +
    "<h5>REVIEW</h5><span>What is in each room</span><span>Views &amp; schedules</span><h5>PROJECT SETUP</h5><span>Floors</span><span>Rooms</span></nav>" +
    '<div class="ins-bm"><h4>Project brain</h4><p>Everything Octopus knows about this project and how it connects.</p>' +
    '<div class="ins-bh"><h4>Project brain</h4><div class="ins-seg"><span>Map</span><span class="on">Resources</span></div></div>' +
    "<p>What Octopus reads, what it keeps, and what you get from it.</p>" +
    '<div class="ins-row r-in">' + cards(CARDS_IN) + '</div><div class="ins-bus"></div>' +
    '<div class="ins-core"><img src="octopus-mark.png" alt=""><div><strong>Octopus<small>The Model Brain for Revit</small></strong><p>Reads the project, keeps what is verified and acts through tested skills.</p>' +
    "<span>1 Reads the project</span><span>2 Checks with the team’s rules</span><span>3 Acts with preview and one undo</span></div></div>" +
    '<div class="ins-bus b2"></div><div class="ins-row r-out">' + cards(CARDS_OUT) + "</div>" +
    '<div class="ins-shelf"><b>Files and folders · 2 files</b><div><span>Fire strategy.pdf</span><small>\\\\server\\projects\\Demo\\Specs\\Fire strategy.pdf</small><em>Ready</em></div>' +
    "<div><span>Door hardware schedule.xlsx</span><small>\\\\server\\projects\\Demo\\Specs\\Door hardware schedule.xlsx</small><em>Ready</em></div></div></div>");
  win.appendChild(brain);

  /* ---------- helpers ---------- */
  var log = win.querySelector(".ins-log"), box = win.querySelector(".ins-box span"), send = win.querySelector(".ins-box b");
  var octTab = win.querySelector(".ins-tabs .oct"), archTab = win.querySelector(".ins-tabs .arch");
  var rpArch = win.querySelector(".rp-arch"), rpOct = win.querySelector(".rp-oct");
  var run = 0, visible = false, started = false;

  function wait(ms, my) {
    return new Promise(function (ok, no) { setTimeout(function () { my === run ? ok() : no("stop"); }, ms); });
  }
  function msg(cls, text) {
    var m = el("div", "ins-m " + cls, text); log.appendChild(m);
    while (log.children.length > 9) log.removeChild(log.firstChild);
    void m.offsetWidth; setTimeout(function () { m.classList.add("in"); }, 30);
    return m;
  }
  async function user(text, my) {
    box.textContent = "";
    for (var i = 1; i <= text.length; i++) { box.textContent = text.slice(0, i); await wait(24 + Math.random() * 30, my); }
    await wait(350, my); send.classList.add("go"); await wait(150, my); send.classList.remove("go");
    box.textContent = ""; msg("u", text); await wait(450, my);
  }
  async function think(ms, my) {
    var d = msg("", '<span class="ins-dots"><i></i><i></i><i></i></span>'); d.style.alignSelf = "flex-start";
    await wait(ms, my); d.remove();
  }
  async function agent(text, my) {
    var m = msg("a", ""), words = text.split(" ");
    for (var i = 1; i <= words.length; i++) { m.textContent = words.slice(0, i).join(" "); await wait(38, my); }
    await wait(300, my);
  }
  function select(on) { doorEls.forEach(function (d) { d.classList.toggle("sel", on); }); }
  function tags(on) { tagEls.forEach(function (t) { t.classList.toggle("show", on); }); }
  function ribbon(oct) {
    rpArch.hidden = oct; rpOct.hidden = !oct;
    octTab.classList.toggle("on", oct); archTab.classList.toggle("on", !oct);
  }
  async function point(target, my, click) {
    var w = win.getBoundingClientRect(), r = target.getBoundingClientRect();
    cur.classList.add("show");
    cur.style.transform = "translate(" + (r.left - w.left + r.width * .55) + "px," + (r.top - w.top + r.height * .6) + "px)";
    await wait(950, my);
    if (click) { cur.classList.remove("click"); void cur.offsetWidth; cur.classList.add("click"); await wait(250, my); }
  }
  function reset(state) {
    log.innerHTML = ""; box.textContent = ""; pv.classList.remove("show"); cur.classList.remove("show", "click");
    win.classList.remove("brain"); select(!!state.sel); tags(!!state.tags); ribbon(!!state.oct);
    newBtn.classList.toggle("show", !!state.btn);
    brain.querySelectorAll(".ins-card,.ins-core").forEach(function (c) { c.classList.remove("in", "hot"); });
    brain.querySelectorAll(".ins-bus").forEach(function (b) { b.classList.remove("flow"); });
    brain.querySelector(".ins-shelf").classList.remove("show");
  }

  /* ---------- the scenes ---------- */
  var SCENES = [
    { name: "Ask about the model", time: 12, play: async function (my) {
      reset({});
      await wait(700, my);
      await user("Which doors on Level 4 have no tag?", my);
      await think(1100, my);
      msg("e", "Read the model: <b>Level 4 · Doors</b> · read only");
      await wait(700, my); select(true); await wait(600, my);
      await agent("Level 4 has 12 doors and none of them is tagged yet. I selected all 12 in Revit so you can see them.", my);
    }},
    { name: "Preview, then Apply", time: 16, play: async function (my) {
      reset({ sel: true });
      await wait(700, my);
      await user("Tag the untagged doors in this view", my);
      await think(1200, my);
      msg("e", "Octopus wrote a script and checked it before running");
      await wait(900, my); pv.classList.add("show"); await wait(1800, my);
      await point(applyBtn, my, true); applyBtn.classList.add("hit"); await wait(220, my); applyBtn.classList.remove("hit");
      pv.classList.remove("show"); cur.classList.remove("show"); select(false); await wait(300, my);
      for (var i = 0; i < tagEls.length; i++) { tagEls[i].classList.add("show"); await wait(90, my); }
      msg("e ok", "Applied · 12 added, 0 modified, 0 deleted · one undo step");
      await wait(500, my);
      await agent("Done. Scope Guard compared the change with what you asked: only door tags were added, nothing else was touched.", my);
    }},
    { name: "Teach it a skill", time: 14, play: async function (my) {
      reset({ tags: true });
      await wait(700, my);
      await user("Save this as a skill and put it on the ribbon", my);
      await think(1100, my);
      msg("e", "Saved Local skill <b>tag-untagged-doors@1.0.0</b>");
      await wait(600, my); ribbon(true); await wait(500, my); newBtn.classList.add("show"); await wait(500, my);
      await agent("Saved. “Tag doors” is on the Octopus tab now, with its own icon. Run it in any project with one click.", my);
    }},
    { name: "Project brain", time: 13, play: async function (my) {
      reset({ tags: true, oct: true, btn: true });
      await wait(400, my); win.classList.add("brain"); await wait(500, my);
      var ins = brain.querySelectorAll(".r-in .ins-card"), outs = brain.querySelectorAll(".r-out .ins-card");
      for (var i = 0; i < ins.length; i++) { ins[i].classList.add("in"); await wait(110, my); }
      brain.querySelector(".ins-bus").classList.add("flow"); await wait(400, my);
      brain.querySelector(".ins-core").classList.add("in"); await wait(500, my);
      brain.querySelector(".b2").classList.add("flow"); await wait(300, my);
      for (i = 0; i < outs.length; i++) { outs[i].classList.add("in"); await wait(110, my); }
      await wait(900, my);
      var files = ins[2];
      await point(files.querySelector("u"), my, true); files.classList.add("hot");
      brain.querySelector(".ins-shelf").classList.add("show"); await wait(400, my); cur.classList.remove("show");
    }}
  ];

  /* ---------- chips and the loop ---------- */
  var chips = el("div", "ins-chips"); chips.setAttribute("role", "tablist"); chips.setAttribute("aria-label", "Scenes");
  SCENES.forEach(function (s, i) {
    var b = el("button", "", s.name + "<i></i>"); b.type = "button"; b.setAttribute("role", "tab");
    b.addEventListener("click", function () { play(i); });
    chips.appendChild(b);
  });
  root.insertBefore(chips, win);

  async function play(i) {
    var my = ++run, s = SCENES[i]; started = true;
    [].forEach.call(chips.children, function (b, k) {
      b.setAttribute("aria-selected", k === i ? "true" : "false");
      var bar = b.querySelector("i"); bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = "";
      b.style.setProperty("--d", s.time + "s");
    });
    try {
      await s.play(my);
      await wait(3800, my); // hold the end state a moment
      while (!visible) await wait(500, my);
      play((i + 1) % SCENES.length);
    } catch (e) { if (e !== "stop" && window.console) console.warn("inside.js", e); /* "stop": a newer scene took over */ }
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (es) {
      visible = es[0].isIntersecting;
      if (visible && !started) play(0);
    }, { threshold: 0.3 }).observe(win);
  } else { visible = true; play(0); }
})();
