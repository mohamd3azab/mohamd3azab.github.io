/* "Go inside each program": one window at a time. Rhino with Grasshopper and AutoCAD are drawn here, Revit in
   inside.js. The tower and the drawing are samples; every number shown is computed from them in this file. */
(function () {
  "use strict";
  var host = document.getElementById("oc-windows"), revit = document.getElementById("oc-inside");
  if (!host || !window.OC) return;
  var OC = window.OC, el = OC.el, clamp = OC.clamp, commas = OC.commas;

  /* ---------- the switch ---------- */
  var tabs = el("div", "pw-tabs");
  tabs.setAttribute("role", "tablist");
  var rhinoBox = el("div", "ins"), acadBox = el("div", "ins");
  host.appendChild(tabs); host.appendChild(rhinoBox); host.appendChild(acadBox); host.appendChild(revit);
  var ALL = [["Rhino + Grasshopper", rhinoBox], ["AutoCAD", acadBox], ["Revit", revit]];
  function open(i) {
    ALL.forEach(function (a, k) {
      a[1].hidden = k !== i;
      tabs.children[k].setAttribute("aria-selected", k === i ? "true" : "false");
      tabs.children[k].tabIndex = k === i ? 0 : -1;
    });
  }
  ALL.forEach(function (a, i) {
    var b = el("button", "", a[0]);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.addEventListener("click", function () { open(i); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? ALL.length - 1 : 0;
      if (d) { open((i + d) % ALL.length); tabs.children[(i + d) % ALL.length].focus(); }
    });
    tabs.appendChild(b);
  });
  open(0);

  function frame(box, letter, file, menu, body, label) {
    var w = el("div", "ins-win pw-win", '<div class="ins-title"><b>' + letter + "</b><span>" + file + "</span><em>– □ ×</em></div>" +
      '<div class="ins-tabs">' + menu.map(function (m) { return "<span>" + m + "</span>"; }).join("") + '<span class="pw-own">Octopus</span></div>' +
      '<div class="pw-body">' + body + OC.chatHtml(file, "Type a message") + "</div>" +
      '<div class="ins-sb"><span class="sb-text">Ready</span><span class="sb-more"></span></div>');
    w.setAttribute("aria-label", label);
    box.appendChild(w);
    return w;
  }
  function suggestions(win, list, act) {
    var s = win.querySelector(".ins-sugs");
    list.forEach(function (x) {
      var b = el("button", "", x[0]);
      b.type = "button";
      b.addEventListener("click", function () { act(x[1]); });
      s.appendChild(b);
    });
  }
  function onSend(win, chat, act, route) {
    win.querySelector(".ins-in").addEventListener("submit", function (e) {
      e.preventDefault();
      var t = chat.input.value.trim();
      if (!t) return;
      chat.input.value = "";
      act(function () { return route(t); });
    });
  }
  function kv(rows) {
    return '<span class="ins-kv">' + rows.map(function (r) { return "<span>" + r[0] + "</span><b>" + r[1] + "</b>"; }).join("") + "</span>";
  }

  /* ================= Rhino with Grasshopper: a tower the visitor shapes ================= */
  (function () {
    var T = { floors: 30, twist: 3, taper: 20, yaw: 0.6, tilt: 0.32, baked: 0 };
    var FLOOR_H = 3.6, HALF = 17, N = 32;
    var RING = [];
    for (var i = 0; i < N; i++) {
      var a = i / N * Math.PI * 2, r = HALF / Math.pow(Math.pow(Math.abs(Math.cos(a)), 4) + Math.pow(Math.abs(Math.sin(a)), 4), 0.25);
      RING.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    var BASE = 0;
    RING.forEach(function (p, i) { var q = RING[(i + 1) % N]; BASE += (p[0] * q[1] - q[0] * p[1]) / 2; });
    function size(i, n, taper) { return 1 - taper / 100 * (n > 1 ? i / (n - 1) : 0); }
    function area(n, taper) {
      var sum = 0;
      for (var i = 0; i < n; i++) { var s = size(i, n, taper); sum += BASE * s * s; }
      return sum;
    }
    function facts() {
      var n = Math.round(T.floors);
      return { n: n, high: n * FLOOR_H, area: area(n, T.taper) };
    }

    var SL = [["floors", "Floors", 8, 60, 1, ""], ["twist", "Twist per floor", 0, 6, 0.1, "°"], ["taper", "Taper", 0, 60, 1, "%"]];
    var win = frame(rhinoBox, "Rh", "Tower.3dm", ["File", "Edit", "View", "Curve", "Surface", "Solid", "Render"],
      '<div class="pw-view rh"><canvas aria-label="A sample tower. Drag to turn it."></canvas><b class="pw-vp">Perspective</b><span class="ins-hint show">Drag to turn it</span>' +
      '<div class="pw-facts"></div><div class="pw-gh"><i>Grasshopper</i>' + SL.map(function (s) {
        return "<label><span>" + s[1] + '</span><output></output><input type="range" min="' + s[2] + '" max="' + s[3] + '" step="' + s[4] + '" aria-label="' + s[1] + '"></label>';
      }).join("") + "</div></div>", "Rhino with Grasshopper, a demonstration you can use");
    var canvas = win.querySelector("canvas"), gh = win.querySelectorAll(".pw-gh label"), factsBox = win.querySelector(".pw-facts");

    function draw(c, w, h) {
      var n = Math.round(T.floors), top = h - 104, high = n * FLOOR_H, ct = Math.cos(T.tilt), st = Math.sin(T.tilt);
      var k = Math.min((top - 76) / (Math.max(high, 100) * ct + HALF * 2.6 * st), w / 78), ox = w / 2, oy = top - 22 - HALF * 1.2 * st * k;
      function P(x, y, z, turn) {
        var a = T.yaw + turn, X = x * Math.cos(a) - y * Math.sin(a), Y = x * Math.sin(a) + y * Math.cos(a), f = 1 + Y / 900;
        return [ox + X * k * f, oy + (Y * st - z * ct) * k * f];
      }
      c.lineWidth = 1;
      for (var g = -60; g <= 60; g += 12) {
        c.strokeStyle = "rgba(255,255,255,.055)";
        c.beginPath();
        var a1 = P(g, -60, 0, 0), a2 = P(g, 60, 0, 0), b1 = P(-60, g, 0, 0), b2 = P(60, g, 0, 0);
        c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.moveTo(b1[0], b1[1]); c.lineTo(b2[0], b2[1]);
        c.stroke();
      }
      var rad = Math.PI / 180, rings = [];
      for (var i = 0; i <= n; i++) {
        var s = size(Math.min(i, n - 1), n, T.taper), z = i * FLOOR_H, turn = Math.min(i, n - 1) * T.twist * rad;
        rings.push(RING.map(function (p) { return P(p[0] * s, p[1] * s, z, turn); }));
      }
      for (i = 0; i < n; i++) {
        var lo = rings[i], hi = rings[i + 1], tw = T.yaw + i * T.twist * rad;
        for (var j = 0; j < N; j++) {
          var m = (j + 1) % N, A = lo[j], B = lo[m], C = hi[m], D = hi[j];
          if ((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) < 0) continue; // faces away
          var dx = RING[m][1] - RING[j][1], dy = RING[j][0] - RING[m][0], l = Math.hypot(dx, dy), ang = Math.atan2(dy / l, dx / l) + tw;
          var light = 0.2 + 0.8 * Math.max(0, Math.cos(ang - 2.2)), v = Math.round(44 + light * 150);
          c.fillStyle = "rgb(" + (v - 8) + "," + v + "," + Math.min(255, v + 10) + ")";
          c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(D[0], D[1]); c.closePath(); c.fill();
          c.strokeStyle = T.baked > 0.5 ? "rgba(92,200,255,.55)" : "rgba(12,14,18,.6)"; c.lineWidth = Math.min(1, k * 0.5);
          c.beginPath(); c.moveTo(D[0], D[1]); c.lineTo(C[0], C[1]); c.stroke();
        }
      }
      c.fillStyle = "#d9dee5"; c.strokeStyle = "#fff"; c.lineWidth = 1;
      c.beginPath();
      rings[n].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
      c.closePath(); c.fill(); c.stroke();
    }
    var stage = OC.Stage(canvas, draw);
    function show() {
      var f = facts();
      stage.ask();
      SL.forEach(function (s, i) {
        gh[i].querySelector("input").value = T[s[0]];
        gh[i].querySelector("output").textContent = (s[4] < 1 ? T[s[0]].toFixed(1) : Math.round(T[s[0]])) + s[5];
      });
      factsBox.innerHTML = "<b>" + commas(f.area) + " m²</b><span>" + f.n + " floors · " + commas(f.high) + " m high</span>";
    }
    var run = OC.Runner(show), chat = OC.Chat(win, run), hint = win.querySelector(".ins-hint");
    SL.forEach(function (s, i) {
      gh[i].querySelector("input").addEventListener("input", function (e) { run.hold(T); T[s[0]] = +e.target.value; T.baked = 0; show(); });
    });
    var grab = null;
    canvas.addEventListener("pointerdown", function (e) {
      grab = [e.clientX, e.clientY, T.yaw, T.tilt];
      canvas.setPointerCapture(e.pointerId);
      hint.classList.remove("show");
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!grab) return;
      T.yaw = grab[2] - (e.clientX - grab[0]) / 130;
      if (e.pointerType === "mouse") T.tilt = clamp(grab[3] + (e.clientY - grab[1]) / 240, 0.08, 1.15);
      show();
    });
    canvas.addEventListener("pointerup", function () { grab = null; });
    canvas.addEventListener("pointercancel", function () { grab = null; });

    function act(fn) { return run.go(fn); }
    function to(floors, twist, taper) {
      T.baked = 0;
      return Promise.all([run.tween(T, "floors", floors, 1300), run.tween(T, "twist", twist, 1300), run.tween(T, "taper", taper, 1300)]);
    }
    async function floors(n, typed) {
      await chat.user(typed || "Make it " + n + " floors");
      await chat.think(500);
      chat.msg("e", "Moves the slider <b>Floors</b> and reads the result back");
      await to(n, T.twist, T.taper);
      var f = facts();
      chat.msg("a", "Done: " + kv([["Floors", f.n], ["Height", commas(f.high) + " m"], ["Floor area", commas(f.area) + " m²"]]));
    }
    async function keepUnder(limit, typed) {
      await chat.user(typed || "Keep the total under " + commas(limit) + " m²");
      await chat.think(700);
      var n = 60;
      while (n > 8 && area(n, T.taper) > limit) n--;
      if (area(n, T.taper) > limit) { chat.msg("a", "Not with this base: 8 floors already have " + commas(area(8, T.taper)) + " m². A smaller base or more taper would do it."); return; }
      chat.msg("e", "Tries the floors one by one and measures each");
      await to(n, T.twist, T.taper);
      chat.msg("a", "<b>" + n + " floors</b> have " + commas(area(n, T.taper)) + " m²." + (n < 60 ? " One more would make " + commas(area(n + 1, T.taper)) + " m²." : ""));
    }
    async function options() {
      await chat.user("Show me three versions");
      await chat.think(700);
      var V = [["Calm", 24, 0.8, 5], ["Twisted", 38, 3.4, 25], ["Slender", 54, 1.6, 48]];
      for (var i = 0; i < 3; i++) { chat.msg("e", "Looks at <b>" + V[i][0] + "</b>"); await to(V[i][1], V[i][2], V[i][3]); await run.wait(350); }
      for (;;) {
        var k = await chat.ask("Which one should I go on with?", V.map(function (v) { return v[0]; }));
        await to(V[k][1], V[k][2], V[k][3]);
        chat.msg("a", "<b>" + V[k][0] + "</b>: " + V[k][1] + " floors, " + commas(area(V[k][1], V[k][3])) + " m². The sliders are yours.");
        return;
      }
    }
    async function bake() {
      await chat.user("Bake it into Rhino");
      await chat.think(500);
      if (await chat.ask("Bake " + facts().n + " floors into your open Rhino document?", ["Bake", "Cancel"])) { chat.msg("e", "Cancelled. Nothing changed."); return; }
      await run.tween(T, "baked", 1, 300);
      if (await chat.ask("The tower is in your document now. One Undo takes it back.", ["Undo"]) === 0) { T.baked = 0; show(); chat.msg("e", "Taken back."); }
    }
    suggestions(win, [["Make it 45 floors", function () { return floors(45); }], ["Keep it under 20,000 m²", function () { return keepUnder(20000); }],
      ["Show me three versions", options], ["Bake it into Rhino", bake]], act);
    onSend(win, chat, act, async function (t) {
      var m = t.replace(/,/g, "").match(/\d+(\.\d+)?/), n = m ? +m[0] : 0;
      if (/floor|stor(e)?y|level/i.test(t) && n) return floors(clamp(Math.round(n), 8, 60), t);
      if (/m2|m²|area|under|total/i.test(t) && n) return keepUnder(n, t);
      if (/twist|turn|rotat/i.test(t)) { await chat.user(t); await chat.think(400); await to(T.floors, clamp(n || 5, 0, 6), T.taper); chat.msg("a", "Each floor now turns " + T.twist.toFixed(1) + "° more than the one below."); return; }
      if (/bake/i.test(t)) return bake();
      if (/version|option/i.test(t)) return options();
      await chat.user(t); await chat.think(400);
      chat.msg("a", "On this page I know a few things: floors, twist, a largest area, versions and bake. With Octopus your AI app builds what you describe.");
    });
    chat.msg("a", "I built this tower as a Grasshopper definition. Move a slider, or tell me what you want.");
    show();
  })();

  /* ================= AutoCAD: a site drawing ================= */
  (function () {
    var SITE = { w: 62, h: 40 };
    var BUILD = [[8, 26], [40, 26], [40, 31], [50, 31], [50, 38], [8, 38]];
    var SPACES = [], TREES = [[3.5, 30, 1.7], [3.5, 36, 1.5], [45, 27, 1.6], [54.5, 28, 1.8], [54.5, 35, 1.5], [58.5, 31.5, 1.7], [54, 6.5, 1.8], [58, 11, 1.5], [54, 17, 1.7]];
    (function () {
      [[3, 5], [14.5, 1]].forEach(function (row, r) {
        var x = 6;
        for (var i = 0; i < 16; i++) {
          var w = r === 0 && (i === 5 || i === 6) || r === 1 && i === 11 ? 2.3 : 2.5;
          SPACES.push({ x: x, y: row[0], w: w, h: 5 });
          x += w;
        }
      });
    })();
    var L = [
      { id: "A-WALL", ink: "#f0f2f5", on: 1, count: function () { return BUILD.length; } },
      { id: "A-PARKING", ink: "#5cc8ff", on: 1, count: function () { return SPACES.length; } },
      { id: "C-ROAD", ink: "#8d939b", on: 1, count: function () { return 4; } },
      { id: "0", ink: "#aeb4bd", on: 1, count: function () { return A.trees ? 0 : TREES.length; } }
    ];
    var A = { num: 0, trees: 0, mark: null, pick: -1 }, undo = [];
    function layer(id) { return L.filter(function (l) { return l.id === id; })[0]; }
    function on(id) { var l = layer(id); return l && l.on; }

    var win = frame(acadBox, "A", "Site plan.dwg", ["Home", "Insert", "Annotate", "View", "Manage", "Output"],
      '<div class="pw-lay"><div class="ins-ph">Layers</div><div class="pw-list"></div></div>' +
      '<div class="pw-view ac"><canvas aria-label="A sample site plan. Press a parking space or a tree."></canvas><span class="ins-hint show">Press a parking space</span>' +
      '<form class="pw-cmd"><label>Command: <input type="text" autocomplete="off" spellcheck="false" aria-label="AutoCAD command" placeholder="U takes the last change back"></label></form></div>',
      "AutoCAD, a demonstration you can use");
    var canvas = win.querySelector("canvas"), list = win.querySelector(".pw-list"), hint = win.querySelector(".ins-hint"), coords = win.querySelector(".sb-more");
    var view = null, cross = null;

    function draw(c, w, h) {
      var s = Math.min((w - 40) / SITE.w, (h - 76) / SITE.h), ox = (w - SITE.w * s) / 2, oy = h - 44 - (h - 44 - 20 - SITE.h * s) / 2 - 6;
      view = { s: s, ox: ox, oy: oy };
      function p(x, y) { return [ox + x * s, oy - y * s]; }
      function line(pts, shut) {
        c.beginPath();
        pts.forEach(function (q, i) { var a = p(q[0], q[1]); if (i) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); });
        if (shut) c.closePath();
        c.stroke();
      }
      if (on("C-ROAD")) {
        c.strokeStyle = layer("C-ROAD").ink; c.lineWidth = 1;
        line([[0, 1.6], [62, 1.6]]); line([[0, 21.4], [50, 21.4]]); line([[50, 21.4], [50, 1.6]]);
        c.setLineDash([10, 7]); line([[0, 11.2], [50, 11.2]]); c.setLineDash([]);
      }
      if (on("A-WALL")) {
        c.strokeStyle = layer("A-WALL").ink; c.lineWidth = 2.2; line(BUILD, true);
        c.lineWidth = 0.8; line(BUILD.map(function (q) { return [q[0] + (q[0] < 20 ? 0.5 : -0.5), q[1] + (q[1] < 32 ? 0.5 : -0.5)]; }), true);
      }
      if (on("A-PARKING")) SPACES.forEach(function (q, i) {
        var hit = A.mark && A.mark.indexOf(i) >= 0;
        c.strokeStyle = hit ? "#ff7b72" : layer("A-PARKING").ink; c.lineWidth = hit || A.pick === i ? 2.4 : 1;
        if (hit || A.pick === i) {
          var a = p(q.x, q.y + q.h);
          c.fillStyle = hit ? "rgba(255,123,114,.22)" : "rgba(92,200,255,.25)";
          c.fillRect(a[0], a[1], q.w * s, q.h * s);
        }
        line([[q.x, q.y], [q.x + q.w, q.y], [q.x + q.w, q.y + q.h], [q.x, q.y + q.h]], true);
      });
      if (A.num > 0 && on("A-PARKING-NO")) {
        c.fillStyle = "#fff"; c.font = "600 " + Math.max(8, s * 1.25) + "px Consolas,monospace"; c.textAlign = "center"; c.textBaseline = "middle";
        SPACES.forEach(function (q, i) {
          if (i >= A.num) return;
          var a = p(q.x + q.w / 2, q.y + q.h / 2);
          c.fillText((i < 9 ? "0" : "") + (i + 1), a[0], a[1]);
        });
        c.textBaseline = "alphabetic";
      }
      if (on(A.trees ? "L-TREES" : "0")) TREES.forEach(function (t, i) {
        var a = p(t[0], t[1]);
        c.strokeStyle = layer(A.trees ? "L-TREES" : "0").ink; c.lineWidth = A.pick === 100 + i ? 2.4 : 1.1;
        c.beginPath(); c.arc(a[0], a[1], t[2] * s, 0, 7); c.stroke();
        for (var k = 0; k < 6; k++) {
          var g = k * Math.PI / 3 + i;
          c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[0] + Math.cos(g) * t[2] * s * 0.8, a[1] + Math.sin(g) * t[2] * s * 0.8); c.stroke();
        }
      });
      if (cross) {
        c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(0, cross[1]); c.lineTo(w, cross[1]); c.moveTo(cross[0], 0); c.lineTo(cross[0], h); c.stroke();
        c.strokeRect(cross[0] - 5, cross[1] - 5, 10, 10);
      }
    }
    var stage = OC.Stage(canvas, draw);
    function show() {
      stage.ask();
      list.innerHTML = L.map(function (l, i) {
        return '<button type="button" data-i="' + i + '" aria-pressed="' + (l.on ? "true" : "false") + '"><i style="background:' + l.ink + '"></i><span>' + l.id + "</span><b>" + l.count() + "</b></button>";
      }).join("");
    }
    list.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      L[+b.dataset.i].on ^= 1;
      show();
    });
    var run = OC.Runner(show), chat = OC.Chat(win, run);
    function act(fn) { return run.go(fn); }
    function drop(id) { L = L.filter(function (l) { return l.id !== id; }); }
    function takeBack() {
      var f = undo.pop();
      if (!f) { chat.msg("e", "Nothing to take back."); return; }
      f(); show();
      chat.msg("e", "U: the last change was taken back.");
    }

    canvas.addEventListener("pointermove", function (e) {
      var r = canvas.getBoundingClientRect();
      cross = [e.clientX - r.left, e.clientY - r.top];
      if (view) coords.textContent = ((cross[0] - view.ox) / view.s).toFixed(2) + ", " + ((view.oy - cross[1]) / view.s).toFixed(2) + " m";
      stage.ask();
    });
    canvas.addEventListener("pointerleave", function () { cross = null; stage.ask(); });
    canvas.addEventListener("click", function (e) {
      var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left - view.ox) / view.s, y = (view.oy - e.clientY + r.top) / view.s;
      hint.classList.remove("show");
      A.pick = -1; A.mark = null;
      SPACES.forEach(function (q, i) { if (on("A-PARKING") && x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h) A.pick = i; });
      TREES.forEach(function (t, i) { if (on(A.trees ? "L-TREES" : "0") && Math.hypot(x - t[0], y - t[1]) < t[2]) A.pick = 100 + i; });
      show();
      if (A.pick < 0) return;
      var q = SPACES[A.pick], t = TREES[A.pick - 100];
      act(async function () {
        await chat.user("What is this?");
        await chat.think(350);
        chat.msg("a", q ? "A parking space on layer A-PARKING." + kv([["Width", q.w.toFixed(2) + " m"], ["Length", q.h.toFixed(2) + " m"]])
          : "A tree block on layer " + (A.trees ? "L-TREES" : "0") + "." + kv([["Diameter", (t[2] * 2).toFixed(2) + " m"]]));
      });
    });

    async function what(typed) {
      await chat.user(typed || "What is in this drawing?");
      await chat.think(600);
      chat.msg("a", "A site plan with " + L.length + " layers:" + kv(L.map(function (l) { return [l.id, l.count()]; })) + "Press a layer on the left to turn it off.");
    }
    async function number() {
      await chat.user("Number the parking spaces");
      await chat.think(700);
      if (A.num) { chat.msg("a", "They are numbered already, 01 to " + SPACES.length + "."); return; }
      if (await chat.ask("Write " + SPACES.length + " numbers on a new layer, A-PARKING-NO?", ["Run it", "Cancel"])) { chat.msg("e", "Cancelled. Nothing changed."); return; }
      L.push({ id: "A-PARKING-NO", ink: "#ffffff", on: 1, count: function () { return Math.min(SPACES.length, Math.ceil(A.num)); } });
      undo.push(function () { A.num = 0; drop("A-PARKING-NO"); });
      layer("A-PARKING").on = 1;
      await run.tween(A, "num", SPACES.length, 1500, true);
      if (await chat.ask("Done, 01 to " + SPACES.length + ". One U takes them back.", ["U"]) === 0) takeBack();
    }
    async function narrow() {
      await chat.user("Which spaces are narrower than 2.4 m?");
      await chat.think(700);
      A.pick = -1; A.mark = [];
      SPACES.forEach(function (q, i) { if (q.w < 2.4) A.mark.push(i); });
      layer("A-PARKING").on = 1; show();
      chat.msg("a", "<b>" + A.mark.length + "</b> of " + SPACES.length + ", marked in red:" + kv(A.mark.map(function (i) { return ["Space " + (i < 9 ? "0" : "") + (i + 1), SPACES[i].w.toFixed(2) + " m"]; })));
    }
    async function trees() {
      await chat.user("Put the trees on their own layer");
      await chat.think(700);
      if (A.trees) { chat.msg("a", "They are on L-TREES already."); return; }
      if (await chat.ask("Move " + TREES.length + " tree blocks from layer 0 to a new layer, L-TREES?", ["Run it", "Cancel"])) { chat.msg("e", "Cancelled. Nothing changed."); return; }
      A.trees = 1;
      L.push({ id: "L-TREES", ink: "#7ee2a8", on: 1, count: function () { return TREES.length; } });
      undo.push(function () { A.trees = 0; drop("L-TREES"); });
      show();
      if (await chat.ask("Done. Layer 0 is empty now.", ["U"]) === 0) takeBack();
    }
    suggestions(win, [["What is in this drawing?", what], ["Number the parking spaces", number], ["Spaces narrower than 2.4 m", narrow], ["Trees on their own layer", trees]].map(function (s) {
      return [s[0], function () { return s[1](); }];
    }), act);
    onSend(win, chat, act, async function (t) {
      if (/number/i.test(t)) return number();
      if (/tree|layer/i.test(t)) return trees();
      if (/narrow|wide|width|small/i.test(t)) return narrow();
      if (/what|how many|list|count|drawing/i.test(t)) return what(t);
      await chat.user(t); await chat.think(400);
      chat.msg("a", "On this page I know this one drawing: what is in it, numbering, narrow spaces and layers. With Octopus your AI app works in the drawing you have open.");
    });
    win.querySelector(".pw-cmd").addEventListener("submit", function (e) {
      e.preventDefault();
      var box = e.target.querySelector("input"), v = box.value.trim().toUpperCase();
      box.value = "";
      if (v === "U" || v === "UNDO") { run.stop(); takeBack(); } else if (v) chat.msg("e", "On this page the command line knows <b>U</b>.");
    });
    chat.msg("a", "I can read this drawing and draw in it. Press a parking space, or pick a request.");
    show();
  })();
})();
