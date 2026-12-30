/* Three clickable parts of the Octopus page: "How it connects" (sources, Octopus, results, joined by curves drawn here),
   what the setup does with the programs you have, and the skill library (pressing a skill shows its card). Words follow docs/FEATURES.md. */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  /* ---------- How it connects ---------- */
  var net = document.getElementById("oc-net");
  if (net) {
    var curves = net.querySelector(".net-curves"), core = net.querySelector(".net-core"), detail = net.querySelector(".net-detail");
    var nodes = [].slice.call(net.querySelectorAll(".net-node")), paths = [];
    function draw() {
      curves.innerHTML = ""; paths = [];
      if (getComputedStyle(curves).display === "none") return;
      var box = net.getBoundingClientRect(), c = core.getBoundingClientRect();
      curves.setAttribute("viewBox", "0 0 " + box.width + " " + box.height);
      nodes.forEach(function (n, i) {
        var r = n.getBoundingClientRect(), out = n.parentNode.classList.contains("net-out");
        var x1 = out ? c.right - box.left : r.right - box.left, y1 = out ? c.top - box.top + c.height / 2 : r.top - box.top + r.height / 2;
        var x2 = out ? r.left - box.left : c.left - box.left, y2 = out ? r.top - box.top + r.height / 2 : c.top - box.top + c.height / 2;
        var mx = (x1 + x2) / 2, d = "M" + x1 + " " + y1 + " C" + mx + " " + y1 + " " + mx + " " + y2 + " " + x2 + " " + y2;
        var g = document.createElementNS(NS, "g");
        var base = document.createElementNS(NS, "path"); base.setAttribute("d", d); base.setAttribute("class", "nc-base");
        var pulse = document.createElementNS(NS, "path"); pulse.setAttribute("d", d); pulse.setAttribute("class", "nc-pulse");
        pulse.style.animationDelay = (-(i * 0.37) % 3) + "s";
        g.appendChild(base); g.appendChild(pulse); curves.appendChild(g);
        if (n.classList.contains("on")) g.classList.add("on");
        paths[i] = g;
      });
    }
    function pick(i) {
      nodes.forEach(function (n, k) { n.classList.toggle("on", k === i); if (paths[k]) paths[k].classList.toggle("on", k === i); });
      var n = nodes[i];
      detail.innerHTML = "<b>" + n.querySelector("b").textContent + "</b>" + n.getAttribute("data-more");
      detail.classList.remove("pop"); void detail.offsetWidth; detail.classList.add("pop");
    }
    nodes.forEach(function (n, i) {
      n.addEventListener("click", function () { pick(i); });
      n.addEventListener("mouseenter", function () { if (paths[i]) paths[i].classList.add("hover"); });
      n.addEventListener("mouseleave", function () { if (paths[i]) paths[i].classList.remove("hover"); });
    });
    var t; window.addEventListener("resize", function () { clearTimeout(t); t = setTimeout(draw, 120); });
    if ("ResizeObserver" in window) new ResizeObserver(function () { clearTimeout(t); t = setTimeout(draw, 60); }).observe(net);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
    draw();
  }

  /* ---------- the programs you have, over the four steps ---------- */
  var have = document.getElementById("oc-have");
  if (have) {
    var programs = [].slice.call(have.querySelectorAll("button")), says = have.querySelector("p"), inRevit = document.getElementById("oc-in-revit");
    function named(list) {
      var n = list.map(function (b) { return b.textContent; });
      return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n[n.length - 1] : n[0];
    }
    function tellSetup() {
      var on = programs.filter(function (b) { return b.getAttribute("aria-pressed") === "true"; });
      says.textContent = on.length === programs.length ? "The setup adds Octopus to " + named(on) + "."
        : on.length ? "The setup adds Octopus to " + named(on) + ". Install another one later, and run the setup again."
        : "The setup finishes too, and Octopus Flow is ready. Install a program later, and run the setup again.";
      inRevit.hidden = programs[0].getAttribute("aria-pressed") !== "true";
    }
    programs.forEach(function (b) {
      b.addEventListener("click", function () {
        b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") === "true" ? "false" : "true");
        tellSetup();
      });
    });
  }

  /* ---------- the skill library ---------- */
  var lib = document.getElementById("oc-lib");
  if (lib) {
    var card = lib.querySelector(".lib-card");
    [].forEach.call(lib.querySelectorAll(".lib-track"), function (track) {
      track.innerHTML += track.innerHTML; // the second copy makes the loop seamless
      track.querySelectorAll(".lib-chip").forEach(function (c, i) { if (i >= track.children.length / 2) { c.tabIndex = -1; c.setAttribute("aria-hidden", "true"); } });
    });
    lib.addEventListener("click", function (e) {
      var c = e.target.closest(".lib-chip"); if (!c) return;
      [].forEach.call(lib.querySelectorAll(".lib-chip.on"), function (x) { x.classList.remove("on"); });
      [].forEach.call(lib.querySelectorAll('.lib-chip[data-n="' + c.dataset.n + '"]'), function (x) { x.classList.add("on"); });
      var lane = c.closest(".lib-lane").dataset.lane, trust = c.dataset.t;
      card.innerHTML = '<span class="lib-k">' + c.querySelector("i").textContent + "</span><b>" + c.dataset.n + '</b><span class="trust ' + trust.toLowerCase() + '">' + trust + "</span><p>" + c.dataset.d + "</p><small>" + lane + "</small>";
      card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
    });
  }
})();
