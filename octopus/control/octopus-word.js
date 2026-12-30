// Words made of what the octopus is made of (docs/TAKE_CONTROL.md): first a thread of light writes them, then the thread swells into
// round, shining letters, and light runs through them. Nothing is behind them, so they carry their own light and dark on any screen.
// window.OctopusWord(canvas) gives {say(text, size, spread), draw(t, grown, gone, red), spots(count)}, or null without WebGL.
(function () {
  "use strict";
  var VS = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;varying vec2 v;uniform sampler2D uMap;uniform float uT,uGrown,uGone,uWide;",
    "const vec3 BLUE=vec3(.22,.66,1.);uniform float uRed;",
    "vec3 iri(float h){return mix(vec3(.93,.96,1.),BLUE,.5+.5*sin(h*6.2832));}",
    // red on the computer that leads, as in octopus-body.js
    "vec3 toRed(vec3 c){float k=smoothstep(.17,.5,(c.b-c.r)/max(c.b,.001));return mix(c,mix(vec3(c.g),vec3(c.b*1.35,vec2(c.r*.22)),k),uRed);}",
    "void main(){vec4 m=texture2D(uMap,v);vec2 g=m.xy*2.-1.;float deep=m.z,out_=m.w;",
    // the front goes from the first letter to the last; behind it the thread swells
    " float at=uGrown*1.9-v.x*1.05;float line=smoothstep(0.,.03,at);float k=smoothstep(.12,.72,at)*(1.-uGone);k=k*k*(3.-2.*k)*(1.+.05*sin(uT*1.6+v.x*7.));",
    " float edge=clamp(1.-k,.0,.84);float soft=.07;",
    " float cover=smoothstep(max(edge-soft,0.),edge+soft,deep)*line*(1.-smoothstep(.75,1.,uGone));",
    " float s=clamp(1.-(deep-edge)/max(1.-edge,.05),0.,1.);s=s*s*(1.6-.6*s);",
    " vec3 n=normalize(vec3(g.x*s,-g.y*s,sqrt(max(1.-s*s,.02))));",
    " float ndv=n.z,fre=pow(1.-ndv,2.6);",
    " vec3 L1=normalize(vec3(-.6,.8,.65)),L2=normalize(vec3(.8,.2,.1)),L3=normalize(vec3(.1,-1.,.3));",
    " float dif=max(dot(n,L1),0.),sp=pow(max(reflect(-L1,n).z,0.),26.);",
    " vec3 base=vec3(.92,.95,1.)*mix(vec3(1.),iri(ndv*.55+v.x*1.4+uT*.05),.28);",
    " vec3 c=base*(.62+dif*1.15)+sp*vec3(1.05)+BLUE*fre*1.5+BLUE*pow(max(dot(n,L2),0.),2.)*.35+vec3(.55,.75,1.)*max(dot(n,L3),0.)*.3;",
    // the thread of light itself, and later one light after the other that runs through the word
    " float hot=(1.-smoothstep(.1,.8,k));float run=fract(uT*.21)*1.7-.35-(v.y-.5)*.12;float lit=smoothstep(.13,0.,abs(v.x-run))*smoothstep(.9,1.,uGrown);",
    " c=mix(c,vec3(.55,.83,1.)+deep*deep*.6,hot);c+=(BLUE*1.5+.45)*lit*(.35+.65*ndv);",
    " c=1.-exp(-toRed(c)*1.35);c*=.86+.14*smoothstep(.0,.6,ndv);",
    // light in the air around the letters, stronger where the front passes
    " float front=smoothstep(.34,0.,abs(at-.17));float air=out_*out_*line*(1.-uGone)*(.34+.5*front+.4*lit);",
    " vec3 light=toRed(mix(BLUE,vec3(1.),.12))*air;float a=max(cover,air);",
    " gl_FragColor=vec4(c*cover+light*(1.-cover),a);}"
  ].join("\n");

  /** Distance to the nearest place where `far` is not set, squared, for every pixel (Felzenszwalb and Huttenlocher). */
  function distances(far, w, h) {
    var n = Math.max(w, h), f = new Float32Array(n), d = new Float32Array(n), at = new Int32Array(n), z = new Float32Array(n + 1), out = new Float32Array(w * h), BIG = 1e9;
    function line(count) {
      var k = 0;
      at[0] = 0;
      z[0] = -BIG;
      z[1] = BIG;
      for (var q = 1; q < count; q++) {
        var s = (f[q] + q * q - f[at[k]] - at[k] * at[k]) / (2 * q - 2 * at[k]);
        while (s <= z[k]) {
          k--;
          s = (f[q] + q * q - f[at[k]] - at[k] * at[k]) / (2 * q - 2 * at[k]);
        }
        k++;
        at[k] = q;
        z[k] = s;
        z[k + 1] = BIG;
      }
      k = 0;
      for (var p = 0; p < count; p++) {
        while (z[k + 1] < p) k++;
        d[p] = (p - at[k]) * (p - at[k]) + f[at[k]];
      }
    }
    for (var x = 0; x < w; x++) {
      for (var y = 0; y < h; y++) f[y] = far[y * w + x] ? 1e7 : 0;
      line(h);
      for (y = 0; y < h; y++) out[y * w + x] = d[y];
    }
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) f[x] = out[y * w + x];
      line(w);
      for (x = 0; x < w; x++) out[y * w + x] = d[x];
    }
    return out;
  }

  /** The middle of three by three, twice: it takes the steps of the pixels away. */
  function smooth(a, w, h) {
    for (var turn = 0; turn < 2; turn++) {
      var b = new Float32Array(a);
      for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) {
        var i = y * w + x;
        a[i] = (b[i] * 4 + (b[i - 1] + b[i + 1] + b[i - w] + b[i + w]) * 2 + b[i - w - 1] + b[i - w + 1] + b[i + w - 1] + b[i + w + 1]) / 16;
      }
    }
    return a;
  }

  window.OctopusWord = function (canvas) {
    var gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, depth: false });
    if (!gl) return null;
    var prog = gl.createProgram(), good = true;
    [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (part) {
      var s = gl.createShader(part[0]);
      gl.shaderSource(s, part[1]);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { good = false; console.warn("[word]", gl.getShaderInfoLog(s)); }
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!good || !gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(gl.getAttribLocation(prog, "a"));
    gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (p) { gl.texParameteri(gl.TEXTURE_2D, p[0], p[1]); });
    var U = {}, inside = [], wide = 1, tall = 1;
    ["uT", "uGrown", "uGone", "uRed"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    /** @param size the height of the letters' type in page pixels; @param spread the space between letters, in parts of it */
    function say(text, size, spread) {
      var dense = Math.min(2, Math.max(1.25, window.devicePixelRatio || 1)), page = document.createElement("canvas"), g = page.getContext("2d", { willReadFrequently: true });
      var font = '600 ' + size * dense + 'px "Segoe UI Variable Display", "Segoe UI", sans-serif', space = size * spread * dense, room = size * 0.55 * dense;
      g.font = font;
      var letters = text.split(""), steps = letters.map(function (l, i) { return g.measureText(text.slice(0, i + 1)).width - g.measureText(text.slice(0, i)).width; });
      var w = page.width = Math.ceil(steps.reduce(function (a, b) { return a + b; }, 0) + space * (letters.length - 1) + room * 2), h = page.height = Math.ceil(size * 1.05 * dense + room * 1.3);
      g.font = font;
      g.textBaseline = "alphabetic";
      g.lineJoin = g.lineCap = "round";
      g.lineWidth = size * 0.045 * dense; // round ends, as a tentacle has
      var x = room;
      letters.forEach(function (l, i) {
        g.strokeText(l, x, room * 0.65 + size * 0.86 * dense);
        g.fillText(l, x, room * 0.65 + size * 0.86 * dense);
        x += steps[i] + space;
      });
      var ink = g.getImageData(0, 0, w, h).data, count = w * h, on = new Uint8Array(count), off = new Uint8Array(count), i;
      for (i = 0; i < count; i++) off[i] = (on[i] = ink[i * 4 + 3] > 127 ? 1 : 0) ? 0 : 1;
      var deep = distances(on, w, h), out = distances(off, w, h), most = 0, map = new Uint8Array(count * 4);
      for (i = 0; i < count; i++) {
        deep[i] = Math.sqrt(deep[i]);
        if (deep[i] > most) most = deep[i];
      }
      smooth(deep, w, h);
      inside = [];
      var half = most * 0.86, reach = size * 0.3 * dense;
      for (var y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
        i = y * w + x;
        var gx = deep[i - 1] - deep[i + 1], gy = deep[i - w] - deep[i + w], long = Math.hypot(gx, gy) || 1, k = i * 4;
        map[k] = 127.5 + 127.5 * gx / long;
        map[k + 1] = 127.5 + 127.5 * gy / long;
        map[k + 2] = 255 * Math.min(1, deep[i] / half);
        map[k + 3] = 255 * Math.max(0, 1 - Math.sqrt(out[i]) / reach);
        if (deep[i] > half * 0.8 && Math.random() < 0.02) inside.push([x / w, y / h]);
      }
      wide = w / dense;
      tall = h / dense;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = wide + "px";
      canvas.style.height = tall + "px";
      gl.viewport(0, 0, w, h);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, map);
    }

    /** @param grown 0 nothing is written, 1 all of it stands; @param gone 0 to 1 it dissolves again */
    function draw(t, grown, gone, red) {
      gl.uniform1f(U.uT, t);
      gl.uniform1f(U.uGrown, grown);
      gl.uniform1f(U.uGone, gone);
      gl.uniform1f(U.uRed, red ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /** Places inside the letters, on the page: where light goes to write them, and comes from when they dissolve. */
    function spots(count) {
      var at = canvas.getBoundingClientRect(), found = [];
      for (var i = 0; i < count && inside.length; i++) {
        var p = inside[Math.floor(Math.random() * inside.length)];
        found.push({ x: at.left + p[0] * at.width, y: at.top + p[1] * at.height, along: p[0] });
      }
      return found;
    }

    return { say: say, draw: draw, spots: spots };
  };
})();
