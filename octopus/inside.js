/* "Try it here": Revit with the Octopus Agent docked, drawn in HTML. Everything in the window can be clicked: rooms,
   chat suggestions, the message box, the Octopus ribbon tab, the preview's Apply and Cancel, and the Octopus window.
   The plan and its numbers are a sample; the steps and the words follow Octopus's own (see the note under it). */
(function () {
  "use strict";
  var root = document.getElementById("oc-inside");
  if (!root) return;

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function ico(d) { return '<svg viewBox="0 0 24 24"><path d="' + d + '"/></svg>'; }
  function $(s, r) { return (r || win).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || win).querySelectorAll(s)); }

  var I = {
    wall: "M3 8h18v8H3zM3 12h18", door: "M6 21V3h10v18M6 21h12M13 12h1", win: "M4 4h16v16H4zM12 4v16M4 12h16",
    comp: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5", col: "M8 3h8v18H8zM6 3h12M6 21h12",
    roof: "M2 15L12 5l10 10M5 13v6h14v-6", ceil: "M3 7h18M5 7v3M9 7v3M13 7v3M17 7v3M3 17h18", floor: "M3 15l5-6h13l-5 6zM3 15v3h13l5-6v-3",
    chat: "M4 5h16v11H9l-5 4z", star: "M12 3l2.2 6.3L21 12l-6.8 2.7L12 21l-2.2-6.3L3 12l6.8-2.7z",
    link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
    watch: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6", xls: "M4 3h16v18H4zM4 9h16M4 15h16M10 3v18",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4", bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
    cube: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5", msg: "M4 5h16v11H9l-5 4z",
    file: "M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6", grid: "M4 4h16v16H4zM4 10h16M4 16h16M10 4v16", dwg: "M5 19L19 5M5 5v14h14",
    book: "M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z", sync: "M20 12a8 8 0 0 1-14 5M4 12a8 8 0 0 1 14-5M18 3v4h-4M6 21v-4h4",
    hash: "M5 9h14M5 15h14M10 4L8 20M16 4l-2 16", rooms: "M4 4h16v16H4zM4 12h8M12 4v16", sheets: "M7 3h11v14H7zM4 7v14h11",
    pin: "M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4", copy: "M8 8h12v12H8zM4 4h12v4M4 4v12h4",
    dyn: "M5 5h4v4H5zM15 5h4v4h-4zM10 15h4v4h-4zM9 7h6M7 9l5 6M17 9l-5 6"
  };

  /* ---------- the sample floor ---------- */
  // name, boundary, label x/y, furniture, plumbing fixtures
  var ROOMS = [
    ["401 Living", "60,60 200,60 200,200 60,200", 130, 140, 5],
    ["401 Bedroom", "200,60 340,60 340,200 200,200", 270, 140, 3],
    ["402 Living", "460,60 600,60 600,200 460,200", 530, 140, 5],
    ["402 Bedroom", "600,60 740,60 740,200 600,200", 670, 140, 3],
    ["Corridor", "60,200 740,200 740,250 60,250", 600, 229, 0],
    ["403 Living", "60,250 290,250 290,460 200,460 200,360 60,360", 175, 300, 6],
    ["403 Bath", "60,360 200,360 200,460 60,460", 130, 418, 0, 3],
    ["404 Living", "290,250 510,250 510,460 420,460 420,360 290,360", 400, 300, 6],
    ["404 Bedroom", "290,360 420,360 420,460 290,460", 355, 418, 3],
    ["405 Living", "510,250 740,250 740,360 600,360 600,460 510,460", 625, 300, 6],
    ["405 Bedroom", "600,360 740,360 740,460 600,460", 670, 418, 3]
  ];
  // hinge x, y, wall angle, the room it is assigned to
  var DOORS = [[130, 200, 0, "401 Living"], [480, 200, 0, "402 Living"], [360, 200, 0, "Corridor"], [228, 250, 180, "403 Living"],
    [458, 250, 180, "404 Living"], [688, 250, 180, "405 Living"], [200, 100, 90, "401 Bedroom"], [600, 100, 90, "402 Bedroom"],
    [118, 360, 0, "403 Bath"], [338, 360, 0, "404 Bedroom"], [420, 376, 90, "404 Bedroom"], [648, 360, 0, "405 Bedroom"]];
  var FIX = [[115, 270], [235, 270], [115, 330], [235, 330], [345, 270], [465, 270], [345, 330], [465, 330], [565, 270], [685, 270], [565, 330], [685, 330]];
  var OFF = [[9, -6], [-7, 8], [6, 7], [-8, -5], [7, 6], [-9, -4], [5, -8], [-6, 7], [8, 5], [-7, -7], [9, 4], [-5, 8]];

  function inside(x, y, pts) {
    var p = pts.split(" ").map(function (s) { return s.split(",").map(Number); }), c = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++)
      if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  function doorName(i) { return "D" + (i < 9 ? "0" : "") + (i + 1); }
  function contents(name) {
    var room = ROOMS.filter(function (r) { return r[0] === name; })[0];
    var doors = []; DOORS.forEach(function (d, i) { if (d[3] === name) doors.push(i); });
    var fx = FIX.filter(function (f) { return inside(f[0], f[1], room[1]); }).length;
    return { room: room, doors: doors, fixtures: fx };
  }

  /* ---------- the window ---------- */
  var win = el("div", "ins-win",
    '<div class="ins-title"><b>R</b><span>Octopus Demo — Floor Plan: Level 4</span><em>– □ ×</em></div>' +
    '<div class="ins-tabs"><span class="file">File</span><button type="button" class="tab-arch on">Architecture</button><span>Structure</span><span>Systems</span><span>Insert</span><span>Annotate</span><span>View</span><span>Manage</span><button type="button" class="tab-oct">Octopus</button></div>' +
    '<div class="ins-ribbon"><div class="ins-rp rp-arch"></div><div class="ins-rp rp-oct" hidden></div></div>' +
    '<div class="ins-body"><aside class="ins-props"></aside><div class="ins-view"><div class="ins-vt"><button type="button" class="vt-plan on">Level 4</button><button type="button" class="vt-rcp">Level 4 · Ceiling</button></div><span class="ins-hint">Click a room</span></div>' +
    '<aside class="ins-agent"><div class="ins-ah">Octopus Agent</div><div class="ins-aid"><span class="ins-av">O</span><div><strong>Octopus Agent</strong><small>Octopus Demo · Level 4</small></div></div>' +
    '<div class="ins-log" aria-live="polite"></div><div class="ins-sugs"></div>' +
    '<form class="ins-in"><div class="ins-box"><input type="text" aria-label="Message to Octopus" placeholder="Type a message · English or العربية" autocomplete="off"><button type="submit" aria-label="Send">↑</button></div><div class="ins-mode"><span>Ask before acting ▾</span><span>Enter sends</span></div></form></aside></div>' +
    '<div class="ins-sb"><span class="sb-text">Ready</span><span>Main Model</span><span>Exclude Options</span></div>');
  win.setAttribute("aria-label", "Octopus inside Revit, a demonstration you can click");
  root.appendChild(win);

  function group(name, btns) {
    return '<div class="ins-grp"><div>' + btns.map(function (b) {
      var face = (b[1].charAt(0) === "<" ? b[1] : ico(b[1])) + b[0];
      return b[2] ? '<button type="button" class="ins-btn" data-do="' + b[2] + '">' + face + "</button>" : '<span class="ins-btn">' + face + "</span>";
    }).join("") + "</div><small>" + name + "</small></div>";
  }
  $(".rp-arch").innerHTML =
    group("Select", [["Modify", "M6 3l12 9-5 1 3 6-2 1-3-6-4 3z"]]) +
    group("Build", [["Wall", I.wall], ["Door", I.door], ["Window", I.win], ["Component", I.comp], ["Column", I.col], ["Roof", I.roof], ["Ceiling", I.ceil], ["Floor", I.floor]]);
  $(".rp-oct").innerHTML =
    group("Octopus", [["Home", '<img src="octopus-mark.png" alt="">', "home"], ["Octopus Agent", I.chat, "agent"], ["My skills", I.star, "skills"], ["Connect AI", I.link, "connect"]]) +
    group("Knowledge", [["Brain Watch", I.watch, "watch"]]) +
    group("Documentation", [["Parameters in Excel", I.xls, "excel"]]) +
    group("Modeling", [["Center fixtures", I.bulb, "ceiling"]]);

  $(".ins-props").innerHTML =
    '<div class="ins-ph">Properties</div><div class="ins-pt"><i></i><div class="pt-kind"></div></div><div class="ins-pg">Graphics</div>' +
    [["View Scale", "1 : 100"], ["Detail Level", "Coarse"], ["Discipline", "Architectural"], ["Color Scheme", "&lt;none&gt;"]]
      .map(function (r) { return '<div class="ins-pr"><span>' + r[0] + "</span><span>" + r[1] + "</span></div>"; }).join("") +
    '<div class="ins-pg">Identity Data</div><div class="pr-room"></div>';
  function props(room) {
    $(".pt-kind").innerHTML = room ? "Room<br>" + room[0] : "Floor Plan<br>Working Plan";
    $(".pr-room").innerHTML = (room ? [["Name", room[0]], ["Level", "Level 4"], ["Phase", "New Construction"], ["Octopus", "Assigned · approved"]]
      : [["View Name", "Level 4"], ["Associated Level", "Level 4"], ["Scope Box", "None"]])
      .map(function (r) { return '<div class="ins-pr"><span>' + r[0] + "</span><span>" + r[1] + "</span></div>"; }).join("");
  }
  props(null);

  /* ---------- the plan ---------- */
  var view = $(".ins-view");
  var plan = svg("svg", { "class": "ins-plan", viewBox: "0 0 800 500", preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "Sample floor plan of Level 4" }, view);
  var roomEls = ROOMS.map(function (r) { var p = svg("polygon", { "class": "room", points: r[1] }, plan); p.dataset.room = r[0]; svg("title", {}, p).textContent = r[0]; return p; });
  [[60, "1"], [290, "2"], [510, "3"], [740, "4"]].forEach(function (g) {
    svg("line", { "class": "g", x1: g[0], y1: 42, x2: g[0], y2: 478 }, plan);
    svg("circle", { "class": "gb", cx: g[0], cy: 26, r: 14 }, plan); svg("text", { "class": "gt", x: g[0], y: 26 }, plan).textContent = g[1];
  });
  [[60, "A"], [250, "B"], [460, "C"]].forEach(function (g) {
    svg("line", { "class": "g", x1: 42, y1: g[0], x2: 778, y2: g[0] }, plan);
    svg("circle", { "class": "gb", cx: 26, cy: g[0], r: 14 }, plan); svg("text", { "class": "gt", x: 26, y: g[0] }, plan).textContent = g[1];
  });
  var rcp = svg("g", { "class": "rcp" }, plan); // ceiling grid, seen in the ceiling plan
  [[60, 290, 70], [290, 510, 300], [510, 740, 520]].forEach(function (b) {
    for (var x = b[2]; x < b[1]; x += 30) svg("line", { x1: x, y1: 250, x2: x, y2: 360 }, rcp);
    for (var y = 255; y < 360; y += 30) svg("line", { x1: b[0], y1: y, x2: b[1], y2: y }, rcp);
  });
  svg("rect", { "class": "core", x: 350, y: 70, width: 44, height: 120 }, plan);
  for (var s = 0; s < 10; s++) svg("line", { "class": "core", x1: 350, y1: 76 + s * 11.5, x2: 394, y2: 76 + s * 11.5 }, plan);
  svg("rect", { "class": "core", x: 404, y: 90, width: 48, height: 48 }, plan);
  svg("path", { "class": "core", d: "M404 90l48 48M452 90l-48 48" }, plan);
  [[60, 60, 740, 60], [740, 60, 740, 460], [740, 460, 60, 460], [60, 460, 60, 60]].forEach(function (w) { svg("line", { "class": "w", x1: w[0], y1: w[1], x2: w[2], y2: w[3] }, plan); });
  [[60, 200, 740, 200], [60, 250, 740, 250], [340, 60, 340, 200], [460, 60, 460, 200], [290, 250, 290, 460], [510, 250, 510, 460],
   [200, 60, 200, 200], [600, 60, 600, 200], [60, 360, 200, 360], [290, 360, 420, 360], [420, 360, 420, 460], [600, 360, 740, 360], [600, 360, 600, 460], [200, 360, 200, 460]
  ].forEach(function (w) { svg("line", { "class": "wi", x1: w[0], y1: w[1], x2: w[2], y2: w[3] }, plan); });
  svg("line", { "class": "ghost-wall", x1: 660, y1: 250, x2: 660, y2: 318 }, plan);
  ROOMS.forEach(function (r) { svg("text", { "class": "rt", x: r[2], y: r[3] }, plan).textContent = r[0]; });
  var doorEls = [];
  DOORS.forEach(function (d, i) {
    var outer = svg("g", { "class": "dw" }, plan);
    var g = svg("g", { transform: "translate(" + d[0] + " " + d[1] + ") rotate(" + d[2] + ")" }, outer);
    svg("rect", { "class": "gap", x: 1, y: -3, width: 30, height: 6 }, g);
    svg("path", { "class": "dl", d: "M0 0V-31" }, g);
    svg("path", { "class": "da", d: "M0 -31A31 31 0 0 1 31 0" }, g);
    var rad = d[2] * Math.PI / 180, cx = d[0] + Math.cos(rad) * 16 - Math.sin(rad) * 20, cy = d[1] + Math.sin(rad) * 16 + Math.cos(rad) * 20;
    var t = svg("g", { "class": "tag" }, outer);
    svg("rect", { x: cx - 15, y: cy - 7.5, width: 30, height: 15, rx: 3 }, t);
    svg("text", { x: cx, y: cy + .5 }, t).textContent = doorName(i);
    doorEls.push(outer);
  });
  var ghostDoor = svg("g", { "class": "ghost-door", transform: "translate(458 250) rotate(180)" }, plan);
  svg("path", { d: "M0 0V-31M0 -31A31 31 0 0 1 31 0" }, ghostDoor);
  var fixEls = FIX.map(function () {
    var g = svg("g", { "class": "fx" }, plan);
    svg("circle", { r: 6.5 }, g); svg("path", { d: "M-4.6 -4.6L4.6 4.6M4.6 -4.6L-4.6 4.6" }, g);
    return g;
  });
  function fixtures(centered) {
    fixEls.forEach(function (g, i) {
      var x = FIX[i][0] + (centered ? 0 : OFF[i][0]), y = FIX[i][1] + (centered ? 0 : OFF[i][1]);
      g.style.transform = "translate(" + x + "px," + y + "px)";
    });
  }
  fixtures(false);

  var pv = el("div", "ins-pv"); // the preview window
  win.appendChild(pv);

  /* ---------- the Octopus window ---------- */
  var CARDS_IN = [["cube", "Revit model", "The live model and its links", ["Octopus Demo.rvt", "Octopus Demo MEP.rvt · linked"]],
    ["msg", "Chat", "Arabic or English: Octopus Agent, Claude, Codex"],
    ["file", "Files and folders", "PDF specs, standards and attached files", ["Fire strategy.pdf", "Office door standard.pdf"]],
    ["grid", "Excel and CSV", "Sheet lists and schedules", ["Sheet list.xlsx"]], ["dwg", "Consultant DWG", "Drawings and their blocks", ["Lighting layout L4.dwg"]],
    ["book", "Team knowledge", "Project memory and the team’s rules"], ["sync", "Changes after a sync", "Sync Guard and Brain Watch"]];
  var CARDS_OUT = [["hash", "Exact answers", "Counts and quantities from code"], ["rooms", "Rooms and floors", "What is in each room, with evidence"],
    ["sheets", "Views, sheets, schedules", "Made, copied, printed and exported"], ["bulb", "Ceilings and fixtures", "Centring, shadow gap, bulkheads"],
    ["pin", "Families and DWG", "Built, flexed, placed from blocks"], ["star", "Your skills and buttons", "Teach a job once, run it again"], ["shield", "Rule checks and reports", "Pass, fail, unknown or exempt"]];
  var SKILLS = [["bulb", "Center fixtures in ceiling tiles", "Moves each light fixture to the centre of its ceiling tile, then checks every one.", "Verified", "ceiling"],
    ["shield", "Check doors against office rules", "Clear width and fire rating; pass, fail, unknown or exempt for every door.", "Local", "rules"],
    ["copy", "Copy a finished sheet to a similar room", "Views, tags and dimensions placed again for the new room.", "Local", "sheet"],
    ["dyn", "Room finishes, from a Dynamo graph", "Brought in from your .dyn file; reviewed before its first run.", "Unverified", "dynamo"]];
  function cards(list) {
    return list.map(function (c, i) {
      return '<button type="button" class="ins-card" data-i="' + i + '"' + (c[3] ? "" : " disabled") + "><i>" + ico(I[c[0]]) + "</i><b>" + c[1] + "</b><small>" + c[2] + "</small>" + (c[3] ? "<u>Show files ›</u>" : "") + "</button>";
    }).join("");
  }
  var brain = el("div", "ins-brain",
    '<div class="ins-bt"><span>Octopus — Octopus Demo</span><button type="button" class="ins-close" aria-label="Close the Octopus window">×</button></div>' +
    '<nav class="ins-bn"><div class="ins-bl"><img src="octopus-mark.png" alt=""><strong>OCTOPUS</strong><small>Engineering Intelligence &amp; Execution Layer</small></div>' +
    '<h5>WORKSPACE</h5><button type="button" data-p="brain">Project brain</button><button type="button" data-p="skills">Skills &amp; tools</button>' +
    '<h5>REVIEW</h5><button type="button" data-p="rooms">What is in each room</button><h5>PROJECT SETUP</h5><button type="button" data-p="floors">Floors</button></nav>' +
    '<div class="ins-bm">' +
    '<section data-p="brain"><div class="ins-bh"><h4>Project brain</h4><div class="ins-seg"><button type="button" class="on" data-s="res">Resources</button><button type="button" data-s="map">Map</button></div></div>' +
    '<div class="seg-res"><p>What Octopus reads, what it keeps, and what you get from it. Click a part with files.</p>' +
    '<div class="ins-row r-in">' + cards(CARDS_IN) + '</div><div class="ins-bus"></div>' +
    '<div class="ins-core"><img src="octopus-mark.png" alt=""><div><strong>Octopus<small>Engineering Intelligence &amp; Execution Layer</small></strong><p>Reads the project, keeps what is verified and acts through tested skills.</p>' +
    "<span>1 Reads the project</span><span>2 Checks with the team’s rules</span><span>3 Acts with preview and one undo</span></div></div>" +
    '<div class="ins-bus"></div><div class="ins-row r-out">' + cards(CARDS_OUT) + '</div><div class="ins-shelf"></div></div>' +
    '<div class="seg-map" hidden><p>Level 4, its rooms, and a dot for each element Octopus linked to a room. Point at a room.</p><svg class="ins-map" viewBox="0 0 640 300"></svg></div></section>' +
    '<section data-p="skills" hidden><h4>Skills &amp; tools</h4><p>Work that succeeded, saved to run again in any project.</p><div class="ins-skills">' +
    SKILLS.map(function (k, i) { return '<div class="ins-skill"><i>' + ico(I[k[0]]) + "</i><div><b>" + k[1] + "</b><small>" + k[2] + '</small></div><span class="trust ' + k[3].toLowerCase() + '">' + k[3] + '</span><button type="button" data-k="' + i + '">Run</button></div>'; }).join("") +
    "</div></section>" +
    '<section data-p="rooms" hidden><h4>What is in each room</h4><p>Counted by code from the saved assignments. Click a room to ask about it.</p><div class="ins-tab-rooms"></div></section>' +
    '<section data-p="floors" hidden><h4>Floors</h4><p>Revit levels grouped into the project’s physical floors.</p><div class="ins-floors">' +
    [["3", "+9.30", "+12.00", "+9.15"], ["4", "+12.60", "+15.30", "+12.45"], ["5", "+15.90", "+18.60", "+15.75"]]
      .map(function (f) { return "<div><b>Floor " + f[0] + "</b><span>FFL Level " + f[0] + " <em>" + f[1] + "</em></span><span>CL Level " + f[0] + " Ceiling <em>" + f[2] + "</em></span><span>SSL Level " + f[0] + " Slab <em>" + f[3] + "</em></span><small>Approved</small></div>"; }).join("") +
    "</div></section></div>");
  win.appendChild(brain);

  (function map() { // Level 4 in the middle, its rooms around it, a dot for each element linked to a room
    var m = $(".ins-map", brain), n = ROOMS.length;
    ROOMS.forEach(function (r, i) {
      var a = -Math.PI / 2 + i * 2 * Math.PI / n, x = 320 + Math.cos(a) * 205, y = 150 + Math.sin(a) * 112;
      var g = svg("g", { "class": "m-room" }, m);
      svg("line", { x1: 320, y1: 150, x2: x, y2: y }, g);
      var k = contents(r[0]), dots = k.doors.length + k.fixtures + r[4] + (r[5] || 0);
      for (var j = 0; j < dots; j++) { // a fan of dots on the outer side of the room
        var b = a + ((j % 5) - 2) * .34, rr = 18 + Math.floor(j / 5) * 7;
        svg("circle", { "class": "m-dot", cx: x + Math.cos(b) * rr, cy: y + Math.sin(b) * rr, r: 2.2 }, g);
      }
      svg("circle", { "class": "m-node", cx: x, cy: y, r: 9 }, g);
      svg("text", { "class": "m-l", x: x - Math.cos(a) * 54, y: y - Math.sin(a) * 25 + 4 }, g).textContent = r[0];
      svg("title", {}, g).textContent = r[0] + ": " + dots + " elements linked";
    });
    svg("circle", { "class": "m-core", cx: 320, cy: 150, r: 28 }, m);
    svg("text", { "class": "m-t", x: 320, y: 150 }, m).textContent = "Level 4";
  })();

  /* ---------- steps: a newer click stops an older one ---------- */
  var pend = [];
  function stopAll() { var p = pend; pend = []; p.forEach(function (f) { f(); }); }
  function wait(ms) { return new Promise(function (ok, no) { var t = setTimeout(ok, ms); pend.push(function () { clearTimeout(t); no("stop"); }); }); }
  function clickOf(els) {
    return new Promise(function (ok, no) {
      function h(e) { off(); ok(e.currentTarget); }
      function off() { els.forEach(function (x) { x.removeEventListener("click", h); }); }
      els.forEach(function (x) { x.addEventListener("click", h); });
      pend.push(function () { off(); no("stop"); });
    });
  }
  var touched = false;
  function act(fn) {
    touched = true; hint(false); stopAll(); pv.classList.remove("show"); status();
    return fn().catch(function (e) { if (e !== "stop" && window.console) console.warn("inside.js", e); });
  }

  /* ---------- the chat ---------- */
  var log = $(".ins-log"), input = $(".ins-in input");
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function msg(cls, html, rtl) {
    var m = el("div", "ins-m " + cls, html); if (rtl) m.dir = "rtl";
    log.appendChild(m);
    while (log.children.length > 30) log.removeChild(log.firstChild);
    void m.offsetWidth; setTimeout(function () { m.classList.add("in"); log.scrollTop = log.scrollHeight; }, 30);
    log.scrollTop = log.scrollHeight;
    return m;
  }
  async function user(text, rtl) {
    input.dir = rtl ? "rtl" : "";
    for (var i = 1; i <= text.length; i++) { input.value = text.slice(0, i); await wait(14 + Math.random() * 20); }
    await wait(240); input.value = ""; input.dir = "";
    msg("u", esc(text), rtl); await wait(350);
  }
  async function think(ms) {
    var d = msg("t", '<span class="ins-dots"><i></i><i></i><i></i></span>');
    try { await wait(ms); } finally { d.remove(); }
  }
  async function agent(html, rtl) {
    var m = msg("a", "", rtl), parts = html.split(/(<[^>]+>)/), out = "";
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].charAt(0) === "<") { out += parts[i]; continue; }
      var words = parts[i].split(" ");
      for (var w = 0; w < words.length; w++) { out += (w ? " " : "") + words[w]; if (w % 2) { m.innerHTML = out; await wait(20); } }
    }
    m.innerHTML = html;
    var wrong = el("button", "ins-wrong", rtl ? "هذا خطأ" : "This is wrong"); wrong.type = "button";
    wrong.addEventListener("click", function () {
      wrong.disabled = true;
      wrong.textContent = rtl ? "حُفظ على جهازك حتى يُصلحه اختبار." : "Saved on your computer until a test fixes it.";
    });
    m.appendChild(wrong);
    log.scrollTop = log.scrollHeight;
    await wait(200);
    return m;
  }

  /* ---------- the drawing ---------- */
  var moved = false;
  function clearMarks() {
    roomEls.forEach(function (r) { r.classList.remove("on"); });
    doorEls.forEach(function (d) { d.classList.remove("sel", "fail", "unk", "exm"); });
    props(null);
  }
  function showView(which) {
    win.classList.toggle("rcp-on", which === "rcp");
    $(".vt-plan").classList.toggle("on", which !== "rcp"); $(".vt-rcp").classList.toggle("on", which === "rcp");
    $(".ins-title span").textContent = "Octopus Demo — " + (which === "rcp" ? "Ceiling Plan: Level 4" : "Floor Plan: Level 4");
  }
  function ribbon(oct) {
    $(".rp-arch").hidden = oct; $(".rp-oct").hidden = !oct;
    $(".tab-oct").classList.toggle("on", oct); $(".tab-arch").classList.toggle("on", !oct);
  }
  function status(t) { $(".sb-text").textContent = t || "Ready"; }

  /* ---------- what Octopus does ---------- */
  async function askRoom(name, typed) {
    var k = contents(name);
    closeBrain(); showView("plan"); clearMarks();
    roomEls.forEach(function (r) { r.classList.toggle("on", r.dataset.room === name); });
    props(k.room);
    await user(typed || "What is in " + name + "?");
    await think(700);
    msg("e", "Read the project brain: <b>" + name + "</b> · saved assignments · read only");
    k.doors.forEach(function (i) { doorEls[i].classList.add("sel"); });
    await wait(300);
    var rows = [["Doors", k.doors.length, k.doors.map(doorName).join(", ")], ["Light fixtures", k.fixtures, ""], ["Furniture", k.room[4], ""], ["Plumbing fixtures", k.room[5] || 0, ""]]
      .filter(function (r) { return r[1] > 0; });
    var table = rows.length ? '<span class="ins-kv">' + rows.map(function (r) { return "<span>" + r[0] + (r[2] ? " <small>" + r[2] + "</small>" : "") + "</span><b>" + r[1] + "</b>"; }).join("") + "</span>" : "";
    await agent("<b>" + name + "</b>, Level 4." + table + "Counted by code from the saved room assignments. The evidence for each element: its location point is inside this room’s boundary.");
  }

  async function changes() {
    closeBrain(); showView("plan"); clearMarks(); ribbon(true);
    await user("What changed since the last Sync?");
    await think(800);
    msg("e", "Sync Guard · last Sync today 14:20 · saved last by Sara");
    await wait(400);
    win.classList.add("chg");
    if (!moved) { moved = true; doorEls[4].style.transform = "translate(-20px,0)"; }
    doorEls[4].classList.add("sel");
    await wait(500);
    await agent('Two direct edits, and one change that followed them:<span class="ins-kv"><span>Door D05 moved 600 mm <small>404 Living</small></span><b class="c-mod">Modified</b>' +
      '<span>Wall in 405 Living</span><b class="c-del">Deleted</b><span>Tag D05 moved with its door <small>reported apart</small></span><b>Followed</b></span>' +
      "The moved door is still in 404 Living, so the room counts stay the same.");
  }

  async function ceiling() {
    closeBrain(); clearMarks(); showView("rcp"); fixtures(false); ribbon(true);
    await user("Center the light fixtures in the ceiling tiles");
    await think(900);
    msg("e", "Skill <b>Center fixtures in ceiling tiles</b> · tested · same result on every run");
    var rows = "";
    for (var i = 0; i < 5; i++) rows += "<div><span>Modified</span><span>Light Fixtures</span><span>Downlight " + (i + 1) + " · moved " + Math.round(Math.hypot(OFF[i][0], OFF[i][1]) * 10) + " mm</span><span>" + (3318840 + i) + "</span></div>";
    pv.innerHTML = '<div class="ins-pvt">Octopus · Center fixtures in ceiling tiles</div><div class="ins-pvb"><span class="ins-chip">PREVIEW</span>' +
      "<h4>Center fixtures in ceiling tiles</h4><small>Level 4 · 3 rooms · 12 light fixtures</small>" +
      '<div class="ins-fig"><div><b>0</b><small>Added</small></div><div><b>12</b><small>Modified</small></div><div><b>0</b><small>Deleted</small></div></div>' +
      '<div class="ins-tbl"><div><span>Change</span><span>Category</span><span>Element</span><span>Id</span></div>' + rows + "</div></div>" +
      '<div class="ins-pvf"><p><b>Nothing has changed yet.</b> Apply moves them in one step; Undo in Revit puts them back.</p><button type="button" class="cn">Cancel</button><button type="button" class="ap">Apply</button></div>';
    pv.classList.add("show"); status("Octopus preview: press Apply or Cancel");
    var hit = await clickOf([$(".ap", pv), $(".cn", pv)]);
    pv.classList.remove("show"); status();
    if (hit.classList.contains("cn")) { msg("e", "Cancelled · nothing changed in the model"); return; }
    await wait(250); fixtures(true); await wait(1100);
    msg("e ok", "Checked after the run: <b>12 of 12 light fixtures centered.</b>");
    await agent("Done in one undo step. Octopus read the model again after the run; a fixture more than 1 mm from its tile centre would have rolled the change back.");
  }

  async function rules() {
    closeBrain(); clearMarks(); showView("plan");
    await user("Check the doors against our office rules");
    await think(900);
    msg("e", "Team rule <b>Doors: clear width at least 850 mm; corridor doors carry a fire rating</b>");
    await wait(300);
    var m = await agent('12 doors checked. Click a result to see its doors.<span class="ins-res"><button type="button" data-r="pass"><b>9</b>Pass</button><button type="button" data-r="fail"><b>1</b>Fail</button>' +
      '<button type="button" data-r="unk"><b>1</b>Unknown</button><button type="button" data-r="exm"><b>1</b>Exempt</button></span><span class="ins-why"></span>');
    var why = $(".ins-why", m), sets = { pass: [0, 1, 3, 5, 6, 7, 8, 9, 11], fail: [10], unk: [4], exm: [2] };
    var words = { pass: "Nine doors meet both parts of the rule.", fail: "D11 in 404 Bedroom: clear width 750 mm; the rule asks for 850 mm.",
      unk: "D05 opens to the corridor and has no Fire Rating value. Missing data is reported as unknown, never as a pass.",
      exm: "D03, the stair door, is exempt. Reason: existing stair core. Approved by the project lead, until 30 June 2027." };
    $$(".ins-res button", m).forEach(function (b) {
      b.addEventListener("click", function () {
        var r = b.dataset.r; touched = true;
        $$(".ins-res button", m).forEach(function (x) { x.classList.toggle("on", x === b); });
        doorEls.forEach(function (d, i) { d.classList.remove("sel", "fail", "unk", "exm"); if (sets[r].indexOf(i) >= 0) d.classList.add(r === "pass" ? "sel" : r); });
        why.textContent = words[r];
      });
    });
    $('.ins-res [data-r="fail"]', m).click();
  }

  var AR_Q = "كم بابًا في الطابق الرابع؟";
  async function arabic(typed) {
    closeBrain(); clearMarks(); showView("plan");
    await user(typed || AR_Q, true);
    await think(800);
    msg("e", "Read the model: <b>Level 4 · Doors</b> · read only");
    doorEls.forEach(function (d) { d.classList.add("sel"); });
    await wait(300);
    await agent("في الطابق الرابع <b>١٢</b> بابًا: ٦ على الممر، و٦ داخل الشقق. حدّدتُها لك في Revit، والعدّ من الكود لا من التقدير.", true);
  }

  async function say(typed, html) {
    closeBrain();
    await user(typed); await think(600); await agent(html);
  }

  function route(text) {
    var t = text.toLowerCase();
    if (/[؀-ۿ]/.test(text)) return arabic(text);
    for (var i = 0; i < ROOMS.length; i++) if (t.indexOf(ROOMS[i][0].toLowerCase()) >= 0) return askRoom(ROOMS[i][0], text);
    if (/chang|sync|moved|delet/.test(t)) return changes();
    if (/ceil|fixture|light|center|centre/.test(t)) return ceiling();
    if (/rule|check|standard|width|fire/.test(t)) return rules();
    if (/room/.test(t)) return say(text, "Which room? Click it in the plan, or name it, for example “404 Living”.");
    return say(text, "This page answers a few questions about this sample floor. In Revit, Octopus answers about your own model, in English or Arabic.");
  }

  /* ---------- the Octopus window ---------- */
  function openBrain(page) {
    win.classList.add("brain");
    $$(".ins-bn button", brain).forEach(function (b) { b.classList.toggle("on", b.dataset.p === page); });
    $$(".ins-bm>section", brain).forEach(function (s) { s.hidden = s.dataset.p !== page; });
    if (page === "brain") {
      $$(".ins-card,.ins-core", brain).forEach(function (c, i) { c.classList.remove("in"); setTimeout(function () { c.classList.add("in"); }, 40 + i * 45); });
    }
    if (page === "rooms") {
      $(".ins-tab-rooms", brain).innerHTML = '<div class="h"><span>Room</span><span>Doors</span><span>Light fixtures</span><span>Furniture</span></div>' +
        ROOMS.map(function (r) { var k = contents(r[0]); return '<button type="button" data-room="' + r[0] + '"><span>' + r[0] + "</span><span>" + k.doors.length + "</span><span>" + k.fixtures + "</span><span>" + r[4] + "</span></button>"; }).join("");
      $$(".ins-tab-rooms button", brain).forEach(function (b) { b.addEventListener("click", function () { act(function () { return askRoom(b.dataset.room); }); }); });
    }
  }
  function closeBrain() { win.classList.remove("brain"); }
  $(".ins-close", brain).addEventListener("click", function () { touched = true; closeBrain(); });
  $$(".ins-bn button", brain).forEach(function (b) { b.addEventListener("click", function () { touched = true; openBrain(b.dataset.p); }); });
  $$(".ins-seg button", brain).forEach(function (b) {
    b.addEventListener("click", function () {
      $$(".ins-seg button", brain).forEach(function (x) { x.classList.toggle("on", x === b); });
      $(".seg-res", brain).hidden = b.dataset.s !== "res"; $(".seg-map", brain).hidden = b.dataset.s !== "map";
    });
  });
  var shelf = $(".ins-shelf", brain);
  $$(".r-in .ins-card", brain).forEach(function (c) {
    c.addEventListener("click", function () {
      var k = CARDS_IN[+c.dataset.i], open = !c.classList.contains("hot");
      $$(".ins-card", brain).forEach(function (x) { x.classList.remove("hot"); });
      shelf.classList.toggle("show", open);
      if (!open) return;
      c.classList.add("hot");
      shelf.innerHTML = "<b>" + k[1] + " · " + k[3].length + (k[3].length > 1 ? " files" : " file") + '</b><button type="button" class="x" aria-label="Hide">×</button>' +
        k[3].map(function (f) { return "<div><span>" + f + "</span><small>\\\\server\\projects\\Octopus Demo\\" + f.replace(" · linked", "") + "</small><em>Ready</em></div>"; }).join("");
      $(".x", shelf).addEventListener("click", function () { shelf.classList.remove("show"); c.classList.remove("hot"); });
    });
  });
  $$(".ins-skill button", brain).forEach(function (b) {
    b.addEventListener("click", function () {
      var k = SKILLS[+b.dataset.k];
      act(function () {
        if (k[4] === "ceiling") return ceiling();
        if (k[4] === "rules") return rules();
        if (k[4] === "dynamo") return say("Run “" + k[1] + "”", "This skill came from a Dynamo graph and is not verified yet, so Octopus shows its code and asks you to review it before the first run.");
        return say("Run “" + k[1] + "”", "It needs a finished sheet to copy from. In your project you pick the sheet and the new room, and Octopus shows a preview before it places anything.");
      });
    });
  });

  /* ---------- wiring ---------- */
  roomEls.forEach(function (r) { r.addEventListener("click", function () { act(function () { return askRoom(r.dataset.room); }); }); });
  $(".tab-arch").addEventListener("click", function () { touched = true; ribbon(false); });
  $(".tab-oct").addEventListener("click", function () { touched = true; ribbon(true); });
  $(".vt-plan").addEventListener("click", function () { touched = true; showView("plan"); });
  $(".vt-rcp").addEventListener("click", function () { touched = true; showView("rcp"); });
  $$(".rp-oct [data-do]").forEach(function (b) {
    b.addEventListener("click", function () {
      var d = b.dataset.do;
      if (d === "home") { touched = true; openBrain("brain"); return; }
      if (d === "skills") { touched = true; openBrain("skills"); return; }
      if (d === "agent") { touched = true; closeBrain(); input.focus(); return; }
      act(function () {
        if (d === "watch") return changes();
        if (d === "ceiling") return ceiling();
        if (d === "connect") return say("Connect my AI apps", "Connect AI finds Claude Code and Codex on this computer and connects them in one click. They reach the same tools, skills and checks as this chat.");
        return say("Open Parameters in Excel", "Choose categories and parameters, edit them in Excel, and bring them back. Only the cells you changed are written, after a preview, in one undo step.");
      });
    });
  });
  var SUGS = [["What is in a room…", function () { return say("What is in a room…", "Click any room in the plan, or open What is in each room in the Octopus window."); }],
    ["What changed?", changes], ["Center the light fixtures", ceiling], ["Check doors against our rules", rules], [AR_Q, function () { return arabic(); }]];
  SUGS.forEach(function (s, i) {
    var b = el("button", "", s[0]); b.type = "button"; if (i === 4) b.dir = "rtl";
    b.addEventListener("click", function () { act(s[1]); });
    $(".ins-sugs").appendChild(b);
  });
  $(".ins-in").addEventListener("submit", function (e) {
    e.preventDefault();
    var t = input.value.trim(); if (!t) return;
    input.value = ""; act(function () { return route(t); });
  });
  win.addEventListener("pointerdown", function () { touched = true; }, { passive: true });
  win.addEventListener("keydown", function () { touched = true; });

  var hintEl = $(".ins-hint");
  function hint(on) { hintEl.classList.toggle("show", on); }

  // a greeting; then one example if the visitor has not clicked anything
  msg("a", "I’m working on <b>Octopus Demo</b>, Level 4. Click a room, pick a suggestion, or open the <b>Octopus</b> tab.");
  var shown = false;
  function first() {
    if (shown) return; shown = true; hint(true);
    setTimeout(function () { if (!touched) act(function () { return askRoom("404 Living"); }).then(function () { hint(true); }); }, 2600);
  }
  if ("IntersectionObserver" in window)
    new IntersectionObserver(function (es) { if (es[0].isIntersecting) first(); }, { threshold: 0.35 }).observe(win);
  else first();
})();
