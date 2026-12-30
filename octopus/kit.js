/* Shared by the parts of the Octopus page that can be used: small helpers, a runner whose newest press stops the
   older one, and the chat beside a drawn program window. No library, nothing sent anywhere. */
window.OC = (function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var calm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function svg(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function esc(t) {
    return t.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; });
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function commas(n) { return Math.round(n).toLocaleString("en-US"); }

  /* A canvas that follows its size and draws only when something changed. */
  function Stage(canvas, draw) {
    var ctx = canvas.getContext("2d"), w = 0, h = 0, asked = 0;
    function paint() {
      asked = 0;
      if (!w || !h) return;
      var k = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) {
        canvas.width = Math.round(w * k);
        canvas.height = Math.round(h * k);
      }
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.clearRect(0, 0, w, h);
      draw(ctx, w, h);
    }
    function ask() { if (!asked) asked = requestAnimationFrame(paint); }
    function size() { w = canvas.clientWidth; h = canvas.clientHeight; ask(); }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(canvas); else window.addEventListener("resize", size);
    size();
    return { ask: ask };
  }

  /* Steps in order. stop() ends every waiting step; go() starts a new run after stopping the last one. */
  function Runner(changed) {
    var pend = [], tweens = [], raf = 0;
    function stop() {
      var p = pend;
      pend = []; tweens = [];
      p.forEach(function (f) { f(); });
    }
    function wait(ms) {
      return new Promise(function (ok, no) {
        var t = setTimeout(ok, calm ? Math.min(ms, 60) : ms);
        pend.push(function () { clearTimeout(t); no("stop"); });
      });
    }
    function frame(now) {
      raf = 0;
      tweens = tweens.filter(function (t) {
        if (t.from == null) { t.from = t.o[t.k]; t.at = now; }
        var x = clamp((now - t.at) / t.ms, 0, 1);
        t.o[t.k] = t.from + (t.to - t.from) * (t.even ? x : smooth(x));
        if (x === 1) t.ok();
        return x < 1;
      });
      if (changed) changed();
      if (tweens.length) raf = requestAnimationFrame(frame);
    }
    function tween(o, k, to, ms, even) {
      if (calm) { o[k] = to; if (changed) changed(); return Promise.resolve(); }
      return new Promise(function (ok, no) {
        tweens = tweens.filter(function (t) { return t.o !== o || t.k !== k; });
        tweens.push({ o: o, k: k, to: to, ms: ms, even: even, ok: ok });
        pend.push(function () { no("stop"); });
        if (!raf) raf = requestAnimationFrame(frame);
      });
    }
    /* Resolves with the pressed button's place; with autoMs it presses the first one itself, while the visitor has touched nothing. */
    function press(buttons, autoMs, stillAlone) {
      return new Promise(function (ok, no) {
        var t = autoMs ? setTimeout(function () { if (!stillAlone || stillAlone()) { off(); ok(0); } }, autoMs) : 0;
        var hs = buttons.map(function (b, i) { return function () { off(); ok(i); }; });
        function off() { clearTimeout(t); buttons.forEach(function (b, i) { b.removeEventListener("click", hs[i]); }); }
        buttons.forEach(function (b, i) { b.addEventListener("click", hs[i]); });
        pend.push(function () { off(); no("stop"); });
      });
    }
    /* The person took a slider: nothing else may move that object any more. */
    function hold(o) { tweens = tweens.filter(function (t) { return t.o !== o; }); }
    function go(fn) {
      stop();
      return Promise.resolve().then(fn).catch(function (e) { if (e !== "stop" && window.console) console.error(e); });
    }
    return { stop: stop, wait: wait, tween: tween, press: press, hold: hold, go: go };
  }

  /* fn(true) when the element comes into view, fn(false) when it leaves. */
  function seen(e, share, fn) {
    if (!("IntersectionObserver" in window)) { fn(true); return; }
    var was = false;
    new IntersectionObserver(function (es) {
      var on = es[es.length - 1].isIntersecting;
      if (on !== was) { was = on; fn(on); }
    }, { threshold: share }).observe(e);
  }

  /* The chat at the side of a drawn program window. */
  function Chat(pane, run) {
    var log = pane.querySelector(".ins-log"), input = pane.querySelector(".ins-in input");
    function msg(cls, html) {
      var m = el("div", "ins-m " + cls, html);
      log.appendChild(m);
      while (log.children.length > 30) log.removeChild(log.firstChild);
      setTimeout(function () { m.classList.add("in"); log.scrollTop = log.scrollHeight; }, 30);
      return m;
    }
    async function user(text) {
      if (!calm) for (var i = 1; i <= text.length; i++) { input.value = text.slice(0, i); await run.wait(16); }
      await run.wait(200);
      input.value = "";
      msg("u", esc(text));
      await run.wait(300);
    }
    async function think(ms) {
      var d = msg("t", '<span class="ins-dots"><i></i><i></i><i></i></span>');
      try { await run.wait(ms); } finally { d.remove(); }
    }
    /* An answer with buttons under it; resolves with the pressed one. */
    async function ask(html, labels) {
      var m = msg("a", html + '<span class="pw-ask">' + labels.map(function (l, i) {
        return '<button type="button"' + (i ? "" : ' class="yes"') + ">" + l + "</button>";
      }).join("") + "</span>");
      var bs = [].slice.call(m.querySelectorAll(".pw-ask button"));
      try {
        var k = await run.press(bs);
        bs.forEach(function (b, i) { b.className = i === k ? "yes" : ""; });
        return k;
      } finally { bs.forEach(function (b) { b.disabled = true; }); }
    }
    return { msg: msg, user: user, think: think, ask: ask, input: input };
  }
  function chatHtml(file, hint) {
    return '<aside class="ins-agent"><div class="ins-ah">Your AI app</div><div class="ins-aid"><span class="ins-av"><img src="octopus-mark.png" alt=""></span>' +
      "<div><strong>Works through Octopus</strong><small>" + file + '</small></div></div><div class="ins-log" aria-live="polite"></div><div class="ins-sugs"></div>' +
      '<form class="ins-in"><div class="ins-box"><input type="text" aria-label="Message" placeholder="' + hint + '" autocomplete="off">' +
      '<button type="submit" aria-label="Send">↑</button></div><div class="ins-mode"><span>Ask before acting</span><span>Enter sends</span></div></form></aside>';
  }

  return { el: el, svg: svg, esc: esc, clamp: clamp, smooth: smooth, commas: commas, calm: calm, Stage: Stage, Runner: Runner, seen: seen, Chat: Chat, chatHtml: chatHtml };
})();
