/* The building in the drawn Octopus window: a tower on a podium in 3D, with a facade that comes piece by piece.
   Drawn with WebGL 2, without a library. OC.Building(canvas) gives { S, paint }; the page changes S and paints. */
(function () {
  "use strict";
  if (!window.OC) return;
  var OC = window.OC, clamp = OC.clamp, smooth = OC.smooth;

  /* ---------- small matrix helpers, column by column ---------- */
  function mul(a, b) {
    var o = new Float32Array(16);
    for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) for (var k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
    return o;
  }
  function lens(fov, asp, n, f) {
    var t = 1 / Math.tan(fov / 2);
    return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
  }
  function ortho(s, n, f) { return new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]); }
  function unit(v) { var l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function look(e, t) {
    var z = unit([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = unit(cross([0, 1, 0], z)), y = cross(z, x);
    return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
  }

  /* ---------- the building ---------- */
  var FLOORS = 16, FH = 1.3, BASE = 5.2, TW = 7.6, TD = 5, TX = -1.5, TZ = -1; // half sizes and place of the tower
  var SIDES = [[0, 1, TW, TD, 14], [1, 0, TD, TW, 9], [0, -1, TW, TD, 14], [-1, 0, TD, TW, 9]]; // outward x and z, half length, how far out, pieces
  var panels = [];
  SIDES.forEach(function (s, side) {
    for (var i = 0; i < FLOORS; i++) for (var k = 0; k < s[4]; k++) {
      panels.push({ side: side, i: i, k: k, along: -s[2] + (k + 0.5) * 2 * s[2] / s[4], w: 2 * s[2] / s[4], seed: Math.abs(Math.sin(i * 91.7 + k * 37.3 + side * 11) * 43758.5) % 1 });
    }
  });
  // Each facade says of a piece: width, height, depth.
  var FACADES = {
    fins: function (p) { var s = 0.5 + 0.5 * Math.sin(p.k * 0.62 + p.i * 0.34 + p.side); return [0.2, 1, 0.3 + 1.25 * s]; },
    bands: function (p) { var s = 0.5 + 0.5 * Math.sin(p.k * 0.45 - p.i * 0.5 + p.side * 2); return [1, 0.16 + 0.2 * s, 0.35 + 1.05 * s]; },
    screen: function (p) { var s = 0.5 + 0.5 * Math.sin(p.k * 0.9 + p.side) * Math.cos(p.i * 0.55); return [0.34 + 0.6 * s, 0.9, 0.24]; }
  };

  OC.Building = function (canvas) {
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) return null;
    var HEAD = "#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n";
    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var o = gl.createShader(s[0]);
        gl.shaderSource(o, HEAD + s[1]);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      });
      gl.linkProgram(p);
      var u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (var i = 0; i < k; i++) { var name = gl.getActiveUniform(p, i).name; u[name] = gl.getUniformLocation(p, name); }
      return { p: p, u: u };
    }
    var PLACE = "layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 A;layout(location=3) in vec4 B;layout(location=4) in vec4 C;" +
      "vec3 turn(vec3 v){float a=cos(A.w),b=sin(A.w);return vec3(a*v.x+b*v.z,v.y,-b*v.x+a*v.z);}";
    var SHADE = "uniform sampler2DShadow uShade;float shade(vec4 s){vec3 q=s.xyz*.5+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return 1.;float r=0.;" +
      "for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)r+=texture(uShade,vec3(q.xy+vec2(i,j)/1100.,q.z-.003));return r/9.;}";
    // Flat colours with a dark line on every edge, as the scene in Octopus draws a model.
    var solid = program(PLACE + "uniform mat4 uV,uL;out vec3 m,q,h;out vec4 c,s;out float e;void main(){vec3 w=turn(p*B.xyz)+A.xyz;m=turn(n);q=p*B.xyz;h=B.xyz*.5;c=C;e=B.w;s=uL*vec4(w,1);gl_Position=uV*vec4(w,1);}",
      SHADE + "in vec3 m,q,h;in vec4 c,s;in float e;out vec4 o;void main(){vec3 N=normalize(m);float d=max(dot(N,normalize(vec3(.62,.66,.5))),0.);" +
      "vec3 k=c.rgb*(.5+.2*N.y+.1*N.x+.5*d*shade(s));vec3 a=(h-abs(q))/max(fwidth(q),vec3(1e-5));a=mix(a,vec3(9.),step(vec3(.9),abs(N)));" +
      "float l=1.-smoothstep(.2,1.5,min(a.x,min(a.y,a.z)));k=mix(k,k*.24,l*e);k+=c.rgb*c.a;o=vec4(k,1);}");
    var dark = program(PLACE + "uniform mat4 uL;void main(){gl_Position=uL*vec4(turn(p*B.xyz)+A.xyz,1);}", "void main(){}");
    var ground = program("layout(location=0) in vec3 p;uniform mat4 uV,uL;out vec3 w;out vec4 s;void main(){w=vec3(p.x*90.,-.02,p.z*90.);s=uL*vec4(w,1);gl_Position=uV*vec4(w,1);}",
      SHADE + "in vec3 w;in vec4 s;out vec4 o;void main(){float r=length(w.xz),f=1.-smoothstep(16.,44.,r);float a=(1.-shade(s))*.55*f+.1*f;vec3 k=vec3(.2,.21,.23)*.1*f;o=vec4(k,a*.8);}");

    var CUBE = [];
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (f) {
      var u = Math.abs(f[1]) ? [1, 0, 0] : [0, 1, 0], v = cross(f, u);
      [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (k) {
        for (var i = 0; i < 3; i++) CUBE.push((f[i] + u[i] * k[0] + v[i] * k[1]) / 2);
        CUBE.push(f[0], f[1], f[2]);
      });
    });
    var MAX = 2200, data = new Float32Array(MAX * 12), count = 0, vao = gl.createVertexArray(), buf = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CUBE), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (var i = 0; i < 3; i++) { gl.enableVertexAttribArray(2 + i); gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(2 + i, 1); }
    var flat = gl.createVertexArray();
    gl.bindVertexArray(flat);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, -1, 1, 0, 1, 1, 0, -1, -1, 0, -1, -1, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    function box(x, y, z, w, h, d, color, glow, edge, yaw) {
      if (count >= MAX) return;
      data.set([x, y, z, yaw || 0, w, h, d, edge == null ? 1 : edge, color[0], color[1], color[2], glow || 0], count++ * 12);
    }

    var SH = 1536, shadeTex = gl.createTexture(), shadeFb = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, shadeTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SH, SH, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadeTex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    /* turn: where the eye stands. read: Revit reads the floors. skin: the pieces come from Rhino. real: they are Revit's.
       site: lines of the drawing. from and to: two facades, with mix between them. */
    var S = { turn: 0.72, read: 0, skin: 0, real: 0, site: 0, from: "fins", to: "fins", mix: 1 };
    var GLASS = [0.36, 0.53, 0.8], SLAB = [0.2, 0.25, 0.33], RHINO = [0.9, 0.92, 0.95], REVIT = [0.5, 0.71, 0.97];
    function blend(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }

    function compose() {
      count = 0;
      var t, k;
      [[[0.42, 0.46, 0.58], 0], [[0.25, 0.5, 0.6], 1], [[0.42, 0.5, 0.66], 2], [[0.42, 0.5, 0.66], 3]].forEach(function (q) { // the podium, with a gap for the way in
        var y = q[1] * FH + FH / 2;
        box(-5.6, y, 2, 13.2, FH - 0.08, 15.6, q[0]);
        box(9, y, 2, 9.6, FH - 0.08, 15.6, q[0]);
        if (q[1] > 1) box(2.6, y, 2, 3.2, FH - 0.08, 15.6, [0.5, 0.58, 0.74]);
      });
      box(2.6, 1.5, 10.6, 5, 0.22, 3.2, [0.35, 0.38, 0.44]);
      for (var i = 0; i < FLOORS; i++) {
        var y0 = BASE + i * FH, wave = S.read > 0 && S.read < 1 ? clamp(1 - Math.abs(S.read * (FLOORS + 6) - 3 - i) / 2.4, 0, 1) : 0;
        box(TX, y0 + FH / 2 + 0.06, TZ, TW * 2, FH - 0.2, TD * 2, blend(GLASS, [0.75, 0.88, 1], wave), wave * 0.7);
        box(TX, y0 + 0.05, TZ, TW * 2 + 0.16, 0.2, TD * 2 + 0.16, SLAB, 0, 0);
      }
      box(TX, BASE + FLOORS * FH + 0.12, TZ, TW * 2 + 0.2, 0.26, TD * 2 + 0.2, [0.55, 0.7, 0.92]);
      box(TX - 1, BASE + FLOORS * FH + 0.6, TZ, 5, 0.8, 3, [0.4, 0.45, 0.54]);
      box(TX + 4.6, BASE + FLOORS * FH + 0.5, TZ + 1, 1.6, 0.6, 1.6, [0.4, 0.45, 0.54]);
      if (S.skin > 0) panels.forEach(function (p) {
        var s = SIDES[p.side];
        t = clamp((S.skin * 1.35 - p.i / FLOORS * 0.8 - p.seed * 0.2) / 0.34, 0, 1);
        if (t <= 0) return;
        t = 1 - Math.pow(1 - t, 3);
        var change = smooth(S.mix * 1.8 - p.i / FLOORS * 0.8), a = FACADES[S.from](p), b = FACADES[S.to](p), v = [0, 1, 2].map(function (n) { return a[n] + (b[n] - a[n]) * change; });
        var built = smooth(S.real * (FLOORS + 5) / 5 - p.i / 5), hot = Math.max(4 * built * (1 - built), S.mix < 1 ? 4 * change * (1 - change) * 0.7 : 0, 1 - t);
        var away = (1 - t) * (13 + p.seed * 9), far = s[3] + 0.1 + v[2] / 2 + away, w = p.w * v[0], d = v[2];
        box(TX + s[0] * far + s[1] * p.along, BASE + p.i * FH + FH / 2 + 0.05 + (1 - t) * (5 + p.seed * 5), TZ + s[1] * far - s[0] * p.along,
          s[0] ? d : w, FH * v[1], s[0] ? w : d, blend(RHINO, REVIT, built), hot * 0.55, 0.75, (1 - t) * 5);
      });
      line(-16, -10, 17, -10, 0.09, 1); line(17, -10, 17, 14, 0.09, 1); line(17, 14, -16, 14, 0.09, 1); line(-16, 14, -16, -10, 0.09, 1); // the plot
      if (S.site > 0) site.forEach(function (l, n) {
        k = clamp((S.site * 1.4 - n / site.length) / 0.4, 0, 1);
        if (k > 0) line(l[0], l[1], l[0] + (l[2] - l[0]) * k, l[1] + (l[3] - l[1]) * k, l[4], 1, true);
      });
      if (S.site > 0) TREES.forEach(function (q, n) {
        k = smooth(clamp(S.site * 1.7 - 0.5 - n / TREES.length * 0.6, 0, 1) * 2);
        if (k > 0) { box(q[0], 0.5 * k, q[1], 0.16, k, 0.16, [0.4, 0.45, 0.5], 0, 0); box(q[0], 1.4 * k, q[1], 1 * k, 1.5 * k, 1 * k, [0.34, 0.45, 0.45], 0.05, 0.6, 0.6); }
      });
    }
    function line(x1, z1, x2, z2, w, bright, blue) {
      var l = Math.hypot(x2 - x1, z2 - z1);
      if (l > 0.01) box((x1 + x2) / 2, 0.02, (z1 + z2) / 2, l + w, 0.04, w, blue ? [0.55, 0.8, 0.95] : [0.8, 0.83, 0.88], bright * 0.5, 0, -Math.atan2(z2 - z1, x2 - x1));
    }
    var site = [[-26, 17, 27, 17, 0.1], [-26, 22, 27, 22, 0.1], [20, -20, 20, 17, 0.1], [25, -20, 25, 17, 0.1]], TREES = [];
    for (i = 0; i < 11; i++) { site.push([-14 + i * 2.6, 17, -14 + i * 2.6, 19.4, 0.07]); TREES.push([-14.5 + i * 3, 15.5]); }
    for (i = 0; i < 7; i++) { site.push([20, -8 + i * 2.8, 22.2, -8 + i * 2.8, 0.07]); TREES.push([18.5, -8.6 + i * 3.2]); }

    var LVP = mul(ortho(34, 1, 130), look([44, 48, 36], [0, 8, 0]));
    function paint() {
      var w = canvas.clientWidth, h = canvas.clientHeight, d = Math.min(window.devicePixelRatio || 1, 1.75);
      if (!w || !h) return;
      if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); }
      compose();
      var asp = w / h, aim = [0, 10.6, 1], far = Math.max(62, 58 / Math.min(1, asp * 0.95));
      var eye = [aim[0] + Math.sin(S.turn) * far * 0.93, aim[1] + far * 0.36, aim[2] + Math.cos(S.turn) * far * 0.93], VP = mul(lens(0.56, asp, 8, 220), look(eye, aim));
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, count * 12);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadeFb);
      gl.viewport(0, 0, SH, SH);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.useProgram(dark.p);
      gl.uniformMatrix4fv(dark.u.uL, false, LVP);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(ground.p);
      gl.uniformMatrix4fv(ground.u.uV, false, VP);
      gl.uniformMatrix4fv(ground.u.uL, false, LVP);
      gl.bindVertexArray(flat);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.useProgram(solid.p);
      gl.uniformMatrix4fv(solid.u.uV, false, VP);
      gl.uniformMatrix4fv(solid.u.uL, false, LVP);
      gl.bindVertexArray(vao);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, count);
    }
    return { S: S, paint: paint, pieces: panels.length };
  };
})();
