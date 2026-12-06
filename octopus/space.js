// Octopus page: a monochrome deep-space scene drawn on one canvas.
// Stars and octopuses live in 3D (x, y, z) and are projected with a simple perspective camera.
// The pointer turns the camera a little, and scrolling flies it forward.
(function () {
  "use strict";
  var canvas = document.getElementById("oc-space");
  // octopus3d.js draws the scene when WebGL works; this 2D scene is only the fallback.
  if (!canvas || !canvas.getContext || document.documentElement.classList.contains("oc-gl")) return;
  var ctx = canvas.getContext("2d");
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var W = 0, H = 0, DPR = 1, FOCAL = 600;
  var stars = [], octos = [], nebula = null;
  var camX = 0, camY = 0, aimX = 0, aimY = 0;
  var lastScroll = window.scrollY, warp = 0, travel = 0;
  var DEPTH = 2400;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    FOCAL = Math.max(W, H) * 0.62;
    var count = Math.round(Math.min(900, (W * H) / 2200));
    stars = [];
    for (var i = 0; i < count; i++) stars.push(newStar(rand(1, DEPTH)));
    nebula = paintNebula();
  }

  function newStar(z) {
    return { x: rand(-1.6, 1.6) * W, y: rand(-1.6, 1.6) * H, z: z, r: Math.random() < 0.06 ? rand(1.2, 2) : rand(0.35, 1.05), tw: rand(0, 6.28), ts: rand(0.6, 2.2) };
  }

  // Soft grey clouds, painted once per size on an off-screen canvas.
  function paintNebula() {
    var c = document.createElement("canvas");
    c.width = Math.round(W * 1.3); c.height = Math.round(H * 1.3);
    var g = c.getContext("2d");
    var blobs = [[0.78, 0.22, 0.55, 0.09], [0.18, 0.7, 0.5, 0.06], [0.55, 0.55, 0.32, 0.05], [0.9, 0.85, 0.4, 0.045], [0.3, 0.15, 0.3, 0.04]];
    blobs.forEach(function (b) {
      var x = b[0] * c.width, y = b[1] * c.height, r = b[2] * Math.max(c.width, c.height);
      var grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, "rgba(220,222,230," + b[3] + ")");
      grad.addColorStop(0.45, "rgba(160,162,175," + b[3] * 0.45 + ")");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    });
    return c;
  }

  // ---------- Octopus ----------
  function Octopus(z, size) {
    this.size = size;
    this.reset(z, true);
  }
  Octopus.prototype.reset = function (z, anywhere) {
    this.z = z;
    var spread = (z + FOCAL) / FOCAL;
    this.x = rand(-0.85, 0.85) * W * spread * 0.6;
    this.y = anywhere ? rand(-0.7, 0.9) * H * spread * 0.6 : H * spread * 0.75;
    this.phase = rand(0, 6.28);
    this.pulse = rand(0.55, 0.85);
    this.yaw = rand(-0.6, 0.6);
    this.spin = rand(-0.08, 0.08);
    this.tilt = rand(-0.25, 0.25);
    this.speed = rand(14, 26);
  };
  Octopus.prototype.update = function (t, dt) {
    var beat = Math.max(0, Math.sin(t * this.pulse + this.phase));
    // Jet propulsion: it rises fastest just as the tentacles close.
    var v = this.speed * (0.35 + beat * beat * 1.6);
    this.x += Math.sin(this.tilt) * v * dt;
    this.y -= Math.cos(this.tilt) * v * dt;
    this.yaw += this.spin * dt;
    this.tilt += Math.sin(t * 0.13 + this.phase) * 0.02 * dt;
    var spread = (this.z + FOCAL) / FOCAL;
    if (this.y < -H * spread * 0.75 - this.size * 3) this.reset(this.z, false);
  };
  Octopus.prototype.draw = function (t) {
    var s = FOCAL / (FOCAL + this.z);
    var px = W / 2 + (this.x - camX) * s;
    var py = H / 2 + (this.y - camY) * s;
    var R = this.size * s;
    if (px < -R * 6 || px > W + R * 6 || py < -R * 6 || py > H + R * 8) return;

    var fog = Math.min(1, Math.max(0.12, 1.15 - this.z / DEPTH));
    var open = Math.sin(t * this.pulse + this.phase); // -1 closed, 1 open
    var squash = 1 + open * 0.06;
    var turn = Math.cos(this.yaw); // pseudo 3D turn around the vertical axis

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.tilt);
    ctx.globalAlpha = fog;

    // halo
    var halo = ctx.createRadialGradient(0, R * 0.4, 0, 0, R * 0.4, R * 4.2);
    halo.addColorStop(0, "rgba(230,232,240,0.16)");
    halo.addColorStop(1, "rgba(230,232,240,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(0, R * 0.4, R * 4.2, 0, 6.2832); ctx.fill();

    // tentacles: the back four first, darker
    for (var pass = 0; pass < 2; pass++) {
      for (var i = 0; i < 8; i++) {
        if ((i % 2) !== pass) continue;
        this.tentacle(i, R, t, open, turn, pass === 0);
      }
      if (pass === 0) this.mantle(R, squash, turn);
    }
    ctx.restore();
  };
  Octopus.prototype.mantle = function (R, squash, turn) {
    var rx = R * 0.78 * (0.75 + 0.25 * Math.abs(turn)), ry = R * 1.08 * squash;
    var cy = -R * 0.85;
    var g = ctx.createRadialGradient(-rx * 0.35, cy - ry * 0.45, R * 0.05, 0, cy, ry * 1.15);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.28, "#d8d9df");
    g.addColorStop(0.7, "#6c6d76");
    g.addColorStop(1, "#1b1b20");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.62, cy + ry * 0.78);
    ctx.bezierCurveTo(-rx * 1.12, cy + ry * 0.2, -rx * 1.0, cy - ry * 1.05, 0, cy - ry * 1.02);
    ctx.bezierCurveTo(rx * 1.0, cy - ry * 1.05, rx * 1.12, cy + ry * 0.2, rx * 0.62, cy + ry * 0.78);
    ctx.quadraticCurveTo(0, cy + ry * 1.02, -rx * 0.62, cy + ry * 0.78);
    ctx.fill();
    // rim light
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = Math.max(0.6, R * 0.03);
    ctx.beginPath();
    ctx.ellipse(0, cy - ry * 0.1, rx * 0.86, ry * 0.86, 0, Math.PI * 1.08, Math.PI * 1.55);
    ctx.stroke();
  };
  Octopus.prototype.tentacle = function (i, R, t, open, turn, back) {
    // Base positions along the bottom of the mantle, spread to the sides.
    var side = i < 4 ? -1 : 1;
    var k = i < 4 ? 3 - i : i - 4; // 0 inner .. 3 outer
    var baseX = side * (0.12 + k * 0.11) * R * turn;
    var baseY = -R * 0.05;
    var len = R * (2.1 + (k === 3 ? 0.55 : k === 2 ? 0.35 : 0.1) + (back ? -0.15 : 0));
    var spreadA = side * (0.16 + k * 0.32) * (0.65 + 0.35 * (open + 1) / 2);
    var curl = side * (k >= 2 ? 2.4 : 1.2) * (0.6 + 0.4 * (1 - (open + 1) / 2));
    var N = 22, step = len / N;
    var x = baseX, y = baseY, a = spreadA, w0 = R * (0.2 - k * 0.012);
    var L = [], Rt = [];
    for (var j = 0; j <= N; j++) {
      var s = j / N;
      var w = w0 * Math.pow(1 - s, 1.25) + R * 0.008;
      var nx = Math.cos(a), ny = -Math.sin(a); // normal of the direction (sin a, cos a)
      L.push([x + nx * w * turn, y + ny * w]);
      Rt.push([x - nx * w * turn, y - ny * w]);
      var wave = Math.sin(t * 1.7 - s * 5.2 + i * 0.9 + this.phase) * 0.09;
      a += (curl * s * s * 0.16 + wave) ;
      x += Math.sin(a) * step * turn;
      y += Math.cos(a) * step;
    }
    var g = ctx.createLinearGradient(0, baseY, 0, baseY + len);
    if (back) { g.addColorStop(0, "#56575f"); g.addColorStop(1, "#1a1a1f"); }
    else { g.addColorStop(0, "#c9cad1"); g.addColorStop(0.55, "#7a7b84"); g.addColorStop(1, "#2a2a30"); }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (var m = 1; m < L.length; m++) ctx.lineTo(L[m][0], L[m][1]);
    for (var n = Rt.length - 1; n >= 0; n--) ctx.lineTo(Rt[n][0], Rt[n][1]);
    ctx.closePath();
    ctx.fill();
  };

  function makeOctos() {
    octos = [];
    var small = W < 700;
    var plan = small
      ? [[1700, 60], [900, 46], [300, 40]]
      : [[2000, 70], [1500, 60], [1100, 52], [700, 48], [380, 44], [120, 40]];
    plan.forEach(function (p) { octos.push(new Octopus(p[0], p[1])); });
    octos.sort(function (a, b) { return b.z - a.z; });
  }

  // ---------- frame ----------
  function frame(t, dt) {
    ctx.fillStyle = "#030304";
    ctx.fillRect(0, 0, W, H);
    camX += (aimX - camX) * 0.04; camY += (aimY - camY) * 0.04;

    if (nebula) ctx.drawImage(nebula, -W * 0.15 - camX * 0.05, -H * 0.15 - camY * 0.05 - travel * 0.02 % (H * 0.15));

    // stars fly toward the camera; scrolling adds a short warp
    var forward = (still ? 0 : 18 + warp * 60) * dt;
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var z0 = st.z;
      st.z -= forward;
      if (st.z < 1) { stars[i] = st = newStar(DEPTH); z0 = st.z; }
      var s = FOCAL / (FOCAL + st.z);
      var x = W / 2 + (st.x - camX) * s, y = H / 2 + (st.y - camY) * s;
      if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
      var near = 1 - st.z / DEPTH;
      var tw = still ? 1 : 0.7 + 0.3 * Math.sin(t * st.ts + st.tw);
      var a = Math.min(1, near * 1.25) * tw;
      var r = st.r * (0.5 + near * 1.4);
      if (warp > 0.05) {
        var s0 = FOCAL / (FOCAL + z0 + warp * 140);
        var x0 = W / 2 + (st.x - camX) * s0, y0 = H / 2 + (st.y - camY) * s0;
        ctx.strokeStyle = "rgba(235,237,245," + a + ")";
        ctx.lineWidth = r;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x, y); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(235,237,245," + a + ")";
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
        if (st.r > 1.15 && near > 0.55) {
          ctx.fillStyle = "rgba(235,237,245," + a * 0.25 + ")";
          ctx.fillRect(x - r * 2.5, y - 0.3, r * 5, 0.6);
          ctx.fillRect(x - 0.3, y - r * 2.5, 0.6, r * 5);
        }
      }
    }

    for (var o = 0; o < octos.length; o++) {
      if (!still) octos[o].update(t, dt);
      octos[o].draw(t);
    }

    // vignette
    var v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.78);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(0,0,0,0.7)");
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }

  var running = true, last = 0;
  function loop(now) {
    if (!running) return;
    var t = now / 1000, dt = Math.min(0.05, last ? t - last : 0.016);
    last = t;
    var sy = window.scrollY, dy = Math.abs(sy - lastScroll);
    lastScroll = sy;
    travel = sy;
    warp += (Math.min(1.2, dy / 40) - warp) * 0.12;
    frame(t, dt);
    requestAnimationFrame(loop);
  }

  window.addEventListener("resize", function () { resize(); makeOctos(); if (still) frame(0, 0); });
  window.addEventListener("pointermove", function (e) {
    aimX = (e.clientX / W - 0.5) * 160;
    aimY = (e.clientY / H - 0.5) * 110;
  }, { passive: true });
  document.addEventListener("visibilitychange", function () {
    if (still) return;
    running = !document.hidden;
    if (running) { last = 0; requestAnimationFrame(loop); }
  });

  resize(); makeOctos();
  if (still) { frame(2, 0); }
  else requestAnimationFrame(loop);
})();

// Glass cards lean toward the pointer and catch its light; sections rise into view.
(function () {
  "use strict";
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = window.matchMedia && window.matchMedia("(pointer: fine)").matches;
  if (fine && !still) {
    document.querySelectorAll("[data-tilt]").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", (x * 100) + "%");
        el.style.setProperty("--my", (y * 100) + "%");
        el.style.transform = "perspective(900px) rotateX(" + ((0.5 - y) * 9) + "deg) rotateY(" + ((x - 0.5) * 11) + "deg) translateZ(0)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
    var stage = document.querySelector(".oc-stage");
    if (stage) window.addEventListener("pointermove", function (e) {
      var x = e.clientX / window.innerWidth - 0.5, y = e.clientY / window.innerHeight - 0.5;
      stage.style.transform = "rotateX(" + (-y * 14) + "deg) rotateY(" + (x * 18) + "deg)";
    }, { passive: true });
  }
  var items = document.querySelectorAll(".oc-rise");
  if (!("IntersectionObserver" in window) || still) { items.forEach(function (el) { el.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.15 });
  items.forEach(function (el) { io.observe(el); });
})();
