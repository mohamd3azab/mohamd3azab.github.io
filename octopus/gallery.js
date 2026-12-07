/* "See it at work": three sets of real screenshots, one large stage, a thumbnail rail and a full-screen view. */
(function () {
  "use strict";
  var root = document.getElementById("oc-gal");
  if (!root) return;

  // [file, stage colour matching the picture's own edges, title, line, sample data]
  var SETS = [
    { name: "The tower", items: [
      ["hd-1-hero", "#fff", "A 43-storey tower, built entirely in Revit with Octopus Agent", "151 m to the roof: walls, floors, curtain walls and balconies, all real, editable Revit elements."],
      ["hd-2-aerial", "#fff", "The whole project from above", "Tower, podium, pool, lake, 148 parking spaces and 188 trees, in one Revit model built with Octopus."],
      ["hd-3-arrival", "#fff", "The arrival plaza at the foot of the tower", "Fountain, canopy and planting, from the same model."],
      ["hd-4-crown", "#fff", "The crown and the balconies", "3,636 curtain panels and 10,992 mullions in the model."],
      ["hd-5-plan-typical-floor-L4", "#fff", "Typical floor plan, Level 4", "Two apartments around the core, every room named and numbered in Revit."],
      ["hd-6-plan-site", "#fff", "Site plan", "The twisting tower over the podium, with the pool and the planting."],
      ["revit-4-3d", "#d9d9d9", "The 3D model inside Revit", "43 levels, 362 walls and 62 floors, and Octopus reads all of it."]
    ]},
    { name: "In Revit", items: [
      ["1-intelligence-doors-L4", "#d9d9d9", "It understands your project", "Asked about the doors on Level 4, it opened the plan and selected all 29 in Revit."],
      ["2a-preview-approval", "#000", "Nothing changes until you approve", "A preview before it acts: 29 tags to add, 0 modified, 0 deleted. You press Apply or Cancel."],
      ["2b-applied-tags", "#d9d9d9", "Done in a single undo step", "The tags are on the plan, and the chat records what really changed."],
      ["3a-my-skills", "#000", "It learns from you", "Work that succeeded is saved as a skill you can run again with one click, in any project."],
      ["3b-ribbon-tool", "#d9d9d9", "Your skill becomes a ribbon tool", "“Tag doors” on the Octopus tab, with an icon the agent drew."],
      ["5-parameters-in-excel", "#000", "Your parameters, in Excel and back", "381 doors and walls of the tower: edit in Excel, and only what you changed is written, after a preview, in one undo."],
      ["6-dynamo-to-skills", "#000", "Your Dynamo graphs become Octopus skills", "Octopus reads the graph, its inputs and nodes; your AI app writes the skill, and you review it before it is trusted."],
      ["4-external-agents-cli", "#000", "Works with Claude Code and Codex", "From the command line, external AI agents connect to Octopus and read the model open in Revit."]
    ]},
    { name: "Project brain", items: [
      ["octopus-project-brain", "#1c1e1f", "The project brain", "Every point is something Octopus knows about your project: floors, rooms, elements, notes and changes.", 1],
      ["octopus-project-brain-network", "#1c1e1f", "The knowledge network", "Rules, sources, rooms and floors, and every thread a link Octopus knows between them.", 1],
      ["octopus-project-brain-3d", "#1c1e1f", "The project brain in 3D", "The same knowledge in three dimensions; click any cell to see where it came from.", 1],
      ["project-brain-map-tower", "#000", "The brain of the tower project", "What Octopus already knows about this model, and what still waits to be filled."],
      ["project-brain-resources", "#000", "What Octopus reads, keeps and gives", "The model, chat, files, Excel and DWG go in; exact answers, rooms, sheets and your own skills come out."]
    ]}
  ];
  var BASE = "gallery/";

  var tabs = root.querySelector(".oc-gal-tabs");
  var stage = root.querySelector(".oc-gal-stage");
  var img = root.querySelector(".oc-gal-img");
  var title = root.querySelector(".oc-gal-title");
  var line = root.querySelector(".oc-gal-line");
  var count = root.querySelector(".oc-gal-count");
  var rail = root.querySelector(".oc-gal-rail");
  var lb = document.getElementById("oc-lb");
  var lbImg = lb.querySelector("img");
  var lbTitle = lb.querySelector(".oc-lb-title");
  var lbLine = lb.querySelector(".oc-lb-line");
  var lbCount = lb.querySelector(".oc-lb-count");
  var set = 0, idx = 0, token = 0;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function item() { return SETS[set].items[idx]; }
  function src(it) { return BASE + it[0] + ".webp"; }
  function captionHtml(it) {
    return it[2] + (it[4] ? ' <span class="oc-gal-sample">Sample data</span>' : "");
  }

  function buildTabs() {
    SETS.forEach(function (s, i) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab");
      b.innerHTML = s.name + " <small>" + s.items.length + "</small>";
      b.addEventListener("click", function () { if (i !== set) { set = i; idx = 0; buildRail(); show(); } });
      tabs.appendChild(b);
    });
  }

  function buildRail() {
    rail.innerHTML = "";
    SETS[set].items.forEach(function (it, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "oc-gal-thumb"; b.style.background = it[1];
      b.setAttribute("aria-label", it[2]);
      b.innerHTML = '<img src="' + BASE + it[0] + '-t.webp" alt="" loading="lazy" decoding="async">';
      b.addEventListener("click", function () { idx = i; show(); });
      rail.appendChild(b);
    });
    rail.scrollLeft = 0;
  }

  function preload(i) {
    var items = SETS[set].items, it = items[(i + items.length) % items.length];
    var p = new Image(); p.decoding = "async"; p.src = src(it);
  }

  function show() {
    var it = item(), n = SETS[set].items.length, my = ++token;
    [].forEach.call(tabs.children, function (b, i) { b.setAttribute("aria-selected", i === set ? "true" : "false"); });
    [].forEach.call(rail.children, function (b, i) {
      var on = i === idx; b.classList.toggle("on", on);
      if (on) {
        var l = b.offsetLeft - rail.offsetLeft, r = l + b.offsetWidth;
        if (l < rail.scrollLeft || r > rail.scrollLeft + rail.clientWidth)
          rail.scrollTo({ left: l - (rail.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
      }
    });
    stage.style.background = it[1];
    title.innerHTML = captionHtml(it);
    line.textContent = it[3];
    count.textContent = pad(idx + 1) + " / " + pad(n);
    img.classList.add("fade");
    var next = new Image();
    next.decoding = "async";
    next.onload = next.onerror = function () {
      if (my !== token) return;
      img.src = next.src; img.alt = it[2] + ". " + it[3];
      requestAnimationFrame(function () { img.classList.remove("fade"); });
    };
    next.src = src(it);
    preload(idx + 1); preload(idx - 1);
    if (lb.open) showLb();
  }

  function step(d) {
    var n = SETS[set].items.length;
    idx = (idx + d + n) % n; show();
  }

  function showLb() {
    var it = item();
    lbImg.style.background = it[1];
    lbImg.src = src(it); lbImg.alt = it[2] + ". " + it[3];
    lbTitle.innerHTML = captionHtml(it);
    lbLine.textContent = it[3];
    lbCount.textContent = pad(idx + 1) + " / " + pad(SETS[set].items.length);
  }

  function swipe(el) {
    var x0 = null, y0 = 0;
    el.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") { x0 = e.clientX; y0 = e.clientY; } });
    el.addEventListener("pointerup", function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { step(dx < 0 ? 1 : -1); el.dataset.swiped = "1"; }
    });
    el.addEventListener("pointercancel", function () { x0 = null; });
  }

  buildTabs(); buildRail(); show();

  root.querySelector(".oc-gal-prev").addEventListener("click", function () { step(-1); });
  root.querySelector(".oc-gal-next").addEventListener("click", function () { step(1); });
  root.querySelector(".oc-gal-open").addEventListener("click", function () {
    if (stage.dataset.swiped) { delete stage.dataset.swiped; return; }
    showLb();
    if (lb.showModal) lb.showModal(); else window.open(img.src, "_blank", "noopener");
  });
  root.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest('[role="tab"]')) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        set = (set + (e.key === "ArrowRight" ? 1 : SETS.length - 1)) % SETS.length; idx = 0;
        buildRail(); show(); tabs.children[set].focus(); e.preventDefault();
      }
      return;
    }
    if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
  });
  swipe(stage);

  lb.querySelector(".oc-lb-prev").addEventListener("click", function () { step(-1); });
  lb.querySelector(".oc-lb-next").addEventListener("click", function () { step(1); });
  lb.querySelector(".oc-lb-close").addEventListener("click", function () { lb.close(); });
  lb.addEventListener("click", function (e) {
    if (lb.dataset.swiped) { delete lb.dataset.swiped; return; }
    if (e.target === lb || e.target.classList.contains("oc-lb-frame")) lb.close();
  });
  lb.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { step(1); e.preventDefault(); }
    else if (e.key === "ArrowLeft") { step(-1); e.preventDefault(); }
  });
  swipe(lb);
})();
