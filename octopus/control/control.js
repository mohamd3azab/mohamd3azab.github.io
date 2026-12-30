// What the Hub shows when somebody leads the connected computers (docs/TAKE_CONTROL.md). One page for three places:
//   lead    the leader's own screen: the octopus in the middle, each computer beside it with what is open there
//   led     a computer that is led: the octopus arrives, says who leads, and goes to the corner
// The person's own screen stays behind it, a little darker: only the octopus, its light and the words are drawn.
//   corner  the small octopus that stays: it rests, works while work runs here, and shows that a piece of work ended
// The Hub (HubControl) says what is true; this page only draws it.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var host = window.chrome && window.chrome.webview;
  var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ARRIVE = 6, LEAVE = 1.25, FINISH = 4.4;
  var body, role = "", W = 1, H = 1, scale = 1, quality = 1;
  var began = -1, leaving = -1, ended = -99, corner = null, quick = false, settled = false, wordShown = false;
  var work = 0, works = false, flow = 0, last = 0, clock = 0, frames = 0, spent = 0;
  var red = false; // on the computer that leads, everything that is blue on the led ones is a deep, quiet red (owner, 2026-12-28)
  var cards = [], stay = 0, touched = false, moved = 0;

  function tell(message) { if (host) host.postMessage(message); }
  function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function ease(x) { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function put(node, text) { if (node.textContent !== text) node.textContent = text; }
  function make(kind, name, text) {
    var node = document.createElement(kind);
    if (name) node.className = name;
    if (text) node.textContent = text;
    return node;
  }

  function size() {
    W = innerWidth;
    H = innerHeight;
    if (body) body.size(W, H, scale);
    var lines = $("lines"), dense = Math.min(devicePixelRatio || 1, 2);
    lines.width = W * dense;
    lines.height = H * dense;
    lines.getContext("2d").setTransform(dense, 0, 0, dense, 0, 0);
    lay();
  }

  // ---- how the octopus looks at this moment ----

  function middle() { // where it stands on a large screen
    var small = Math.min(W, H);
    return role === "lead" ? { x: W / 2, y: H * 0.5, s: small * 0.56 } : { x: W / 2, y: H * 0.4, s: small * 0.66 };
  }

  function resting() { return { x: W / 2, y: 100, s: 176 }; }

  /** The moves of a finished piece of work: it gathers, opens with a turn and a ring, and stands for a moment as the Octopus mark. */
  function finish(look, at) {
    if (at < 0 || at > FINISH) return look;
    var gather = smooth(0, 0.4, at) * (1 - smooth(0.42, 0.9, at));
    look.open = 1 - gather;
    look.s *= 1 - 0.12 * gather + 0.1 * smooth(0.45, 0.8, at) * (1 - smooth(0.8, 1.6, at));
    if (!still) look.spin = 6.2832 * ease((at - 0.45) / 1.2);
    look.ring = Math.min(1, Math.max(0, (at - 0.45) / 1.35));
    look.logo = smooth(0.95, 1.7, at) * (1 - smooth(3.3, 4.2, at));
    look.glow = 1 + 0.5 * smooth(0.45, 0.7, at) * (1 - smooth(0.9, 2.4, at));
    return look;
  }

  function lookAt(now) {
    var look = { t: clock, open: 1, logo: 0, spin: 0, fade: 1, dim: 1, work: work, flow: flow, ring: 0, glow: 0.62, quality: quality };
    if (role === "corner") return finish(Object.assign(look, resting()), now - ended);
    var at = middle(), T = now - began;
    var e = quick || still ? 1 : ease((T - 0.8) / 2.9);
    look.dim = quick || still ? smooth(0, 0.5, T) : smooth(0.8, 1.6, T);
    look.open = quick || still ? 1 : smooth(1.3, 3.9, T);
    look.spin = (1 - e) * 5.5;
    look.glow = 1;
    look.x = at.x;
    look.y = at.y;
    look.s = Math.max(6, at.s * e);
    look = finish(look, now - ended);
    if (leaving >= 0) {
      var k = smooth(0, LEAVE, now - leaving);
      look.glow = mix(look.glow, 0.62, k);
      if (corner) {
        look.x = mix(look.x, corner.x, k);
        look.y = mix(look.y, corner.y, k * k);
        look.s = mix(look.s, corner.s, Math.sqrt(k));
      } else look.fade = 1 - k;
    }
    return look;
  }

  // ---- each frame ----

  /** A weak graphics card first gets less detail, then fewer pixels; large pictures only, the small one is light as it is. */
  function adapt(spentNow, aim) {
    spent += spentNow;
    if (++frames < 24) return;
    var each = spent / frames;
    frames = spent = 0;
    if (each > aim * 1.45) {
      if (quality > 0) quality = Math.max(0, quality - 0.5);
      else if (scale > 0.4) { scale = Math.max(0.4, scale * 0.8); size(); }
    }
  }

  // ---- light in the air: what makes the arrival, with the person's own screen behind it ----

  var motes = [], mote = null, threads = [];

  function makeMotes() {
    mote = document.createElement("canvas");
    mote.width = mote.height = 32;
    var g = mote.getContext("2d"), light = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    light.addColorStop(0, red ? "rgba(255,226,222,.9)" : "rgba(255,255,255,1)");
    light.addColorStop(0.22, red ? "rgba(176,44,54,.7)" : "rgba(130,200,255,.85)");
    light.addColorStop(1, red ? "rgba(110,8,20,0)" : "rgba(40,140,255,0)");
    g.fillStyle = light;
    g.fillRect(0, 0, 32, 32);
    for (var i = 0; i < 96; i++) {
      motes.push({ turn: Math.random() * 6.2832, far: 0.52 + 0.5 * Math.random(), tilt: 0.25 + 0.75 * Math.random(), pace: 0.12 + 0.3 * Math.random(), size: 2 + 5 * Math.random() * Math.random(), late: Math.random(), x: null, y: 0 });
    }
  }

  /** They stream in from the whole screen, go round the octopus, and follow it to the corner. */
  function air(g, now, look, passed) {
    if (still) return;
    if (!mote) makeMotes();
    var T = now - began, away = leaving >= 0 ? smooth(0, LEAVE, now - leaving) : 0, size = middle().s, wide = Math.hypot(W, H) * 0.5;
    motes.forEach(function (m) {
      var come = quick ? 1 : ease((T - 0.1 - m.late * 1.1) / 1.9), out = mix(wide * (0.7 + 0.5 * m.far), size * m.far, come) * (1 - 0.75 * away);
      var turn = m.turn + clock * m.pace + (1 - come) * 2.4;
      var x = look.x + Math.cos(turn) * out, y = look.y + Math.sin(turn) * out * mix(1, m.tilt, come);
      var follow = leaving >= 0 ? Math.min(1, passed / (60 + 260 * m.late)) : 1;
      if (m.x === null) { m.x = x; m.y = y; }
      m.x = mix(m.x, x, follow);
      m.y = mix(m.y, y, follow);
      var shine = smooth(0, 0.5, T - 0.1 - m.late * 0.5) * (0.45 + 0.4 * Math.sin(clock * (1.4 + m.pace * 4) + m.turn * 7)) * (1 - away * away);
      if (red) shine *= 0.6 * smooth(0.25, 0.6, m.late); // fewer and quieter on the screen somebody works at
      if (shine <= 0.02) return;
      var d = m.size * (1.6 + 1.6 * (1 - come));
      g.globalAlpha = Math.min(1, shine);
      g.drawImage(mote, m.x - d, m.y - d, 2 * d, 2 * d);
    });
    write(g, now, look);
    g.globalAlpha = 1;
    if (quick) return;
    // two waves of light go over the screen from where it comes out
    for (var i = 0; i < 2; i++) {
      var k = (T - 0.25 - i * 0.42) / 1.7;
      if (k <= 0 || k >= 1) continue;
      var r = ease(k) * wide * 1.1, thick = 30 + 130 * k, from = Math.max(0, r - thick);
      var wave = g.createRadialGradient(look.x, look.y, from, look.x, look.y, r + 6), lit = (1 - k) * (1 - k) * (i ? 0.45 : 0.75);
      wave.addColorStop(0, red ? "rgba(130,14,26,0)" : "rgba(56,168,255,0)");
      wave.addColorStop(0.82, (red ? "rgba(150,24,36," : "rgba(90,185,255,") + lit * (red ? 0.3 : 0.55) + ")");
      wave.addColorStop(0.95, (red ? "rgba(226,170,170," : "rgba(235,247,255,") + lit * (red ? 0.45 : 1) + ")");
      wave.addColorStop(1, red ? "rgba(150,40,48,0)" : "rgba(120,200,255,0)");
      g.fillStyle = wave;
      g.beginPath();
      g.arc(look.x, look.y, r + 6, 0, 6.2832);
      g.arc(look.x, look.y, from, 0, 6.2832, true);
      g.fill();
    }
  }

  var WRITE = 2.2; // how long the word takes to stand

  /** Light leaves the tentacles and writes the word; when the octopus goes, the word is light again and goes with it. */
  function write(g, now, look) {
    if (!word || !body) return;
    if (!threads.length) threads = word.spots(170).map(function (s) { s.tip = Math.floor(Math.random() * 8); s.late = Math.random(); s.bend = Math.random() - 0.5; return s; });
    var tips = body.tips(), T = now - began - wordAt(), away = leaving >= 0 ? now - leaving : -1;
    threads.forEach(function (s) {
      var from = tips[s.tip], to = s, k, shine;
      if (away >= 0) {
        k = 1 - ease((away - s.late * 0.25) / 0.85);
        from = look;
        shine = smooth(0, 0.12, away) * smooth(0, 0.25, k);
      } else {
        k = (T - s.along * WRITE * 0.52 - s.late * 0.18 + 0.62) / 0.62;
        shine = smooth(0, 0.2, k) * (1 - smooth(1, 1.35, k));
        k = smooth(0, 1, k);
      }
      if (shine <= 0.02) return;
      var arc = Math.sin(k * Math.PI) * s.bend * 160, d = 3 + 5 * s.late;
      g.globalAlpha = shine;
      g.drawImage(mote, mix(from.x, to.x, k) + arc - d, mix(from.y, to.y, k) - Math.abs(arc) * 0.4 - d, 2 * d, 2 * d);
    });
  }

  function wordAt() { return quick || still ? 0.1 : 1.7; }

  function frame(stamp) {
    requestAnimationFrame(frame);
    if (!role) return;
    var aim = role !== "corner" ? 1000 / 60 : works || stamp / 1000 - ended < FINISH ? 1000 / 30 : 1000 / 15;
    if (last && stamp - last < aim - 4) return;
    var passed = last ? Math.min(stamp - last, 200) : 16, now = stamp / 1000;
    if (last && role !== "corner") adapt(stamp - last, aim);
    last = stamp;
    if (began < 0) began = now;
    work += ((works ? 1 : 0) - work) * Math.min(1, passed / 260);
    clock += passed / 1000 * (still ? 0.4 : 1 + 0.75 * work); // it moves faster while it works, with no jump when that begins
    flow += passed / 1000 * (2 + 6 * work) * (still ? 0.4 : 1);
    var look = lookAt(now);
    look.red = red;
    look.eyes = red ? eyesAt(now) : 0;
    if (body) body.draw(look);
    if (role === "corner") return;
    if (word) word.draw(clock, still ? 1 : Math.min(1, Math.max(0, (now - began - wordAt()) / (quick ? 0.9 : WRITE))), leaving >= 0 ? smooth(0, 0.5, now - leaving) : 0, red);
    if (!wordShown && now - began > (quick || still ? 0.3 : 2.9)) named();
    var g = $("lines").getContext("2d");
    g.clearRect(0, 0, W, H);
    air(g, now, look, passed);
    if (role === "lead") wires(g, now);
    if (role === "led" && leaving < 0 && now - began > ARRIVE + 1.6) leave();
    if (role === "lead" && stay && !touched && leaving < 0 && now - began > stay) leave(); // nobody is at it, so the screen is theirs again
    if (leaving >= 0 && now - leaving > LEAVE && !settled) {
      settled = true;
      tell({ type: "settled" });
    }
  }

  /** On the computer that leads the eyes light up in the moment control is taken, with one flash, and stay lit while work runs. */
  function eyesAt(now) {
    if (role === "corner") return work * (0.85 + 0.15 * Math.sin(clock * 2.6));
    var at = now - began - (quick || still ? 0.3 : 2.9);
    return smooth(0, 0.35, at) * (0.85 + 0.6 * (1 - smooth(0.35, 1.3, at))) * (leaving >= 0 ? 1 - (1 - work) * smooth(0.3, LEAVE, now - leaving) : 1);
  }

  function named() {
    wordShown = true;
    document.body.classList.add("named");
    programsIn();
  }

  function programsIn() {
    $("programs").querySelectorAll("li").forEach(function (li, i) { setTimeout(function () { li.classList.add("on"); }, 500 + i * 220); });
  }

  function leave() {
    if (leaving >= 0 || role === "corner") return;
    leaving = last / 1000;
    document.body.classList.add("leaving");
    tell({ type: "leaving" });
  }

  // ---- the leader's screen: a line of light from a tentacle to each computer ----

  function lay() {
    if (role !== "lead" || !cards.length) return;
    var left = Math.floor(cards.length / 2), wide = Math.min(310, W * 0.24), most = Math.max(cards.length - left, left);
    document.body.classList.toggle("many", most > 4);
    $("cards").style.setProperty("--wide", wide + "px");
    [cards.slice(0, left), cards.slice(left)].forEach(function (side, right) {
      var gap = Math.min(26, H * 0.03), tall = side.reduce(function (sum, c) { return sum + c.node.offsetHeight + gap; }, -gap);
      var y = H * 0.52 - tall / 2;
      side.forEach(function (c, i) {
        var h = c.node.offsetHeight, off = Math.abs(i - (side.length - 1) / 2) / Math.max(1, side.length), out = Math.min(W * 0.27, H * 0.56) - off * W * 0.03;
        var x = right ? W / 2 + out : W / 2 - out - wide;
        c.node.style.left = Math.min(W - wide - 16, Math.max(16, x)) + "px";
        c.node.style.top = y + "px";
        c.end = { x: right ? Math.min(W - wide - 16, x) : Math.max(16, x) + wide, y: y + h / 2, side: right ? -1 : 1 };
        c.tip = -1;
        y += h + gap;
      });
    });
  }

  /** Each computer keeps the tentacle that was nearest when it came. */
  function tipOf(card, tips) {
    if (card.tip >= 0) return tips[card.tip];
    var taken = cards.map(function (c) { return c.tip; }), best = -1, near = 1e9;
    tips.forEach(function (t, i) {
      var far = Math.hypot(t.x - card.end.x, t.y - card.end.y) + (cards.length <= 8 && taken.indexOf(i) >= 0 ? 1e6 : 0) + ((t.x - W / 2) * card.end.side > 0 ? 1e4 : 0);
      if (far < near) { near = far; best = i; }
    });
    card.tip = best;
    return tips[best];
  }

  function wires(g, now) {
    if (now - began < (quick || still ? 0.4 : 3.4)) return;
    var tips = body ? body.tips() : [{ x: W / 2, y: H / 2 }], fade = leaving >= 0 ? 1 - smooth(0, 0.5, now - leaving) : 1;
    cards.forEach(function (card, i) {
      if (!card.end) return;
      if (card.since === undefined) card.since = now + i * 0.28;
      var grown = ease((now - card.since) / 0.7);
      if (grown <= 0) return;
      var a = tipOf(card, tips), b = card.end, reach = Math.abs(b.x - a.x) * 0.5;
      var at = function (k) {
        var m = 1 - k, x1 = a.x - b.side * reach, x2 = b.x + b.side * reach * 0.9;
        return { x: m * m * m * a.x + 3 * m * m * k * x1 + 3 * m * k * k * x2 + k * k * k * b.x, y: m * m * (m + 3 * k) * a.y + k * k * (k + 3 * m) * b.y };
      };
      g.strokeStyle = card.good ? (red ? "rgba(188,82,88," : "rgba(120,190,255,") + 0.55 * fade + ")" : "rgba(160,168,180," + 0.25 * fade + ")";
      g.lineWidth = 2;
      g.beginPath();
      for (var s = 0; s <= 40; s++) { var p = at(grown * s / 40); if (s) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }
      g.stroke();
      if (grown >= 1 && !card.node.classList.contains("here")) card.node.classList.add("here");
      if (grown < 1 || !card.good) return;
      // light goes to a computer that works, without a pause; to one that rests, now and then
      var pace = card.works ? 1.1 : 0.45, count = card.works ? 3 : 1;
      for (var d = 0; d < count; d++) {
        var k = (now * pace + d / count + i * 0.37) % (card.works ? 1 : 2.2);
        if (k > 1) continue;
        var q = at(k), r = card.works ? 9 : 6, glow = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        glow.addColorStop(0, "rgba(255,255,255," + 0.95 * fade + ")");
        glow.addColorStop(0.3, (red ? "rgba(188,48,58," : "rgba(110,190,255,") + 0.6 * fade + ")");
        glow.addColorStop(1, red ? "rgba(130,14,26,0)" : "rgba(56,168,255,0)");
        g.fillStyle = glow;
        g.fillRect(q.x - r, q.y - r, 2 * r, 2 * r);
      }
    });
  }

  /** @param rows [{id, name, of, good, works, ended, state, programs: [text], hide}] */
  function show(rows) {
    var fresh = rows.length !== cards.length || rows.some(function (r, i) { return r.id !== cards[i].id; });
    if (fresh) {
      var before = cards;
      $("cards").replaceChildren();
      cards = rows.map(function (r) {
        var was = before.find(function (c) { return c.id === r.id; }) || {}, node = make("section", "card");
        if (was.node && was.node.classList.contains("here")) node.classList.add("here");
        $("cards").append(node);
        return { id: r.id, node: node, since: was.since, tip: -1 };
      });
    }
    var tall = false;
    rows.forEach(function (r, i) {
      var c = cards[i], key = JSON.stringify(r);
      if (c.key === key) return;
      c.key = key;
      c.good = r.good;
      c.works = r.works;
      c.node.classList.toggle("good", !!r.good);
      c.node.classList.toggle("works", !!r.works);
      c.node.classList.toggle("ended", !!r.ended);
      var head = make("div");
      head.append(make("i", "dot"), make("b", "", r.name), make("small", "of", r.of));
      c.node.replaceChildren(head);
      r.programs.slice(0, 4).forEach(function (p) { c.node.append(make("p", "program", p)); });
      c.node.append(make("p", "state", r.state));
      if (r.hide) {
        var off = make("button", "", r.hide);
        off.onclick = function (e) { e.stopPropagation(); tell({ type: "hide", id: r.id }); };
        c.node.append(off);
      }
      tall = true;
    });
    if (tall || fresh) lay();
  }

  // ---- what the Hub says ----

  var word, written = "";

  function words(text) {
    if (written === text) return;
    written = text;
    put($("title"), text);
    if (role === "lead") return; // plain, quiet type for who works at it (control.css); the letters of light are for the led screens
    word = word || window.OctopusWord && window.OctopusWord($("word"));
    if (!word) { // the words are still read, as the line under them is
      $("word").replaceWith(make("p", "", text));
      return;
    }
    word.say(text, Math.min(170, Math.min(W * 0.62, H * 1.25) / (text.length * 0.86)), 0.17);
    threads = [];
  }

  function open(said) {
    role = said.role;
    if (red !== (role === "lead" || !!said.leads)) {
      red = !red;
      motes = []; // they are drawn once, in the colour of that time
      mote = null;
    }
    quick = !!said.quick;
    corner = said.corner || null;
    began = leaving = -1;
    ended = -99;
    settled = wordShown = touched = false;
    stay = said.stay || 0;
    moved = 0;
    motes.forEach(function (m) { m.x = null; });
    document.body.className = red ? role + " red" : role;
    $("stage").hidden = role === "corner";
    $("corner").hidden = role !== "corner";
    written = "";
    scale = role === "corner" ? Math.min(1.5, Math.max(1.25, devicePixelRatio || 1)) : Math.min(devicePixelRatio || 1, Math.sqrt(2600000 / (W * H)));
    body = body || window.OctopusBody($("body"), role === "corner" ? "small" : "large");
    // Without graphics there is no octopus, and the words still say who leads.
    if (body) body.lost(function () { body = null; });
    size();
    $("programs").replaceChildren();
    now(said);
    void $("dim").offsetWidth; // it darkens softly, also the first time
    document.body.classList.add("open");
    tell({ type: "open" });
  }

  function now(said) {
    if (said.word) words(said.word);
    if (said.line !== undefined) put($("line"), said.line);
    if (said.computers) show(said.computers);
    if (said.off) put($("off"), said.off);
    if (said.programs) {
      $("programs").replaceChildren.apply($("programs"), said.programs.slice(0, 4).map(function (p) { return make("li", "", p); }));
      if (wordShown) programsIn();
    }
    works = !!said.works;
    document.body.classList.toggle("working", works);
    if (said.head !== undefined) put($("head"), said.head);
    if (said.what !== undefined) put($("what"), said.what);
    if (said.buttons) {
      $("more").replaceChildren.apply($("more"), said.buttons.map(function (b) {
        var button = make("button", "", b.text);
        button.onclick = function () { tell({ type: b.does }); };
        return button;
      }));
    }
    if (said.finished) ended = performance.now() / 1000;
  }

  function heard(said) {
    if (said.event === "open") open(said);
    else if (said.event === "now") now(said);
    else if (said.event === "leave") { if (said.corner !== undefined) corner = said.corner; leave(); }
    else if (said.event === "gone") document.body.classList.add("gone");
  }

  // ---- what the person does ----

  $("smaller").onclick = leave;
  $("end").onclick = function () { tell({ type: "end" }); };
  $("off").onclick = function () { tell({ type: "off" }); };
  addEventListener("pointermove", function (e) { if (role === "lead" && (moved += Math.abs(e.movementX) + Math.abs(e.movementY)) > 60) touched = true; });
  // The small window is only where it is drawn, so its buttons are part of it only while the pointer is there.
  document.documentElement.addEventListener("pointerenter", function () { if (role === "corner") tell({ type: "over", on: true }); });
  document.documentElement.addEventListener("pointerleave", function () { if (role === "corner") tell({ type: "over", on: false }); });
  $("stage").onclick = function () { if (role === "led") leave(); };
  addEventListener("keydown", function (e) { if (e.key === "Escape") leave(); });
  var from = null;
  $("grab").onpointerdown = function (e) { from = { x: e.screenX, y: e.screenY }; };
  $("grab").onpointermove = function (e) {
    if (!from || Math.hypot(e.screenX - from.x, e.screenY - from.y) < 5) return;
    from = null;
    tell({ type: "drag" }); // Windows moves the window from here on
  };
  $("grab").onclick = function () { if (from) tell({ type: "press" }); from = null; };
  addEventListener("resize", function () { if (role) size(); });
  if (host) host.addEventListener("message", function (e) { heard(e.data); });
  window.octopusControl = { heard: heard };
  requestAnimationFrame(frame);
  tell({ type: "ready" });
})();
