// Octopus page: a ray-marched 3D octopus in a coloured nebula, drawn by one WebGL fragment shader.
// It opens with a short intro (a jump through the stars, the octopus arriving, the word assembling),
// then the octopus settles into the hero (#oc-orbit) and drifts aside as the page scrolls.
// If WebGL is missing, this file does nothing and space.js draws the 2D scene instead.
(function () {
  "use strict";
  var canvas = document.getElementById("oc-gl");
  var root = document.documentElement;
  function noGL() { root.classList.remove("oc-intro-on"); var i = document.getElementById("oc-intro"); if (i) i.remove(); }
  if (!canvas) return noGL();
  var gl = null;
  try { gl = canvas.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "high-performance" }); } catch (e) { gl = null; }
  if (!gl) return noGL();

  // Phones and tablets get a lighter scene: fewer march steps, fewer nebula and star layers and 30 frames a second.
  // The full scene made phones hang. The octopus keeps all its segments and its sharpness (owner, 2026-12-11).
  var lite = !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || Math.min(window.innerWidth, window.innerHeight) < 600;
  var DEFS = lite
    ? "#define MARCH 72\n#define MARCH_LO 48.\n#define MARCH_VAR 24.\n#define SEG 16\n#define STRIDE 1\n#define OCT 3\n#define OCT_LO 2.\n#define OCT_VAR 1.\n#define STARL 2\n"
    : "#define MARCH 110\n#define MARCH_LO 56.\n#define MARCH_VAR 54.\n#define SEG 16\n#define STRIDE 1\n#define OCT 5\n#define OCT_LO 3.\n#define OCT_VAR 2.\n#define STARL 3\n";

  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = DEFS + [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec3 uOcto;uniform vec3 uRot;uniform float uOpen;",
    "uniform float uWarp;uniform float uFade;uniform vec2 uCam;uniform float uDim;uniform float uScroll;uniform float uLogo;uniform float uQ;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<OCT;i++){if(float(i)>=OCT_LO+OCT_VAR*uQ)break;v+=a*noise(p);p=rot(.6)*p*2.03+3.1;a*=.5;}return v;}",
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
    "float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}",
    // the page's colours: white, black and one luminous blue (never violet, pink, gold or yellow)
    "const vec3 BLUE=vec3(.22,.66,1.);",
    "vec3 iri(float h){return mix(vec3(.93,.96,1.),BLUE,.5+.5*sin(h*6.2832));}",
    // tentacles: 8 curves of 16 round segments each; the points come from tentacles() in JS every frame
    "uniform vec4 uP[136];uniform vec4 uB[8];float gId;float gW;",
    "float tentacles(vec3 p){float d=1e3;",
    " for(int i=0;i<8;i++){vec4 b=uB[i];float bd=length(p-b.xyz)-b.w;",
    "  if(bd>.35){d=min(d,bd);continue;}",
    "  for(int j=0;j<SEG;j++){vec4 A=uP[i*17+j*STRIDE];vec4 B=uP[i*17+j*STRIDE+STRIDE];",
    "   vec3 pa=p-A.xyz,ba=B.xyz-A.xyz;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);",
    "   float dd=length(pa-ba*h)-mix(A.w,B.w,h);",
    "   if(dd<d){d=dd;gId=(float(j)+h)/float(SEG);}}}",
    " return d;}",
    "float mapO(vec3 p,out float mat){",
    " p-=uOcto;p.xz=rot(uRot.x)*p.xz;p.yz=rot(uRot.y)*p.yz;p.xy=rot(uRot.z)*p.xy;",
    " float t=uTime;float pulse=1.+.045*sin(t*1.6);",
    " vec3 m=p-vec3(0.,mix(1.08,.96,uLogo),-.18*(1.-uLogo));m.yz=rot(-.35*(1.-uLogo))*m.yz;",
    " float d=sdEll(m,mix(vec3(.78,1.02*pulse,.86),vec3(.56,.92,.6),uLogo));",
    " d=smin(d,length(p-vec3(0.,.12,0.))-mix(.6,.4,uLogo),.35);",
    " gId=0.;float tt=tentacles(p);gW=clamp((d-tt)/.2+.5,0.,1.);",
    " float body=smin(d,tt,.32);",
    " vec3 e=vec3(abs(p.x),p.y,p.z)-vec3(.42,.36,.43);",
    " float eye=length(e)-.13*(1.-uLogo)+uLogo*.6;",
    " mat=eye<body?1.:0.;",
    " return min(body,eye);}",
    "float map(vec3 p){float m;return mapO(p,m);}",
    "vec3 normalAt(vec3 p){vec2 k=vec2(1,-1)*.0015;",
    " return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}",
    "vec3 stars(vec2 uv){vec3 c=vec3(0.);",
    " for(int k=0;k<STARL;k++){float fk=float(k);",
    "  vec2 g=uv*(7.+fk*6.)+uCam*(.015*(fk+1.))+vec2(0.,uScroll*(.15+fk*.12));",
    "  vec2 id=floor(g);vec2 f=fract(g)-.5;float h=hash(id+fk*17.);",
    "  if(h>.82){vec2 o=(vec2(hash(id+3.1),hash(id+7.7))-.5)*.7;float d=length(f-o);",
    "   float tw=.65+.35*sin(uTime*(1.+h*2.)+h*40.);",
    "   vec3 tint=h>.94?vec3(.62,.82,1.):vec3(1.);",
    "   c+=tint*tw*(smoothstep(.06+.02*fk,0.,d)*1.2+.004/(d*d+.002)*.02)*(.5+.25*fk);}}",
    " return c;}",
    "vec3 warp(vec2 uv){float r=length(uv);if(uWarp<.01)return vec3(0.);",
    " vec2 g=vec2(atan(uv.y,uv.x)*26./6.2832,log(r+.001)*5.-uTime*9.);",
    " vec2 id=floor(g);vec2 f=fract(g);float h=hash(id);",
    " float s=step(.72,h)*smoothstep(.12,0.,abs(f.x-.5))*smoothstep(0.,.6,f.y)*smoothstep(1.,.75,f.y);",
    " return mix(vec3(.45,.78,1.),vec3(1.),hash(id+1.))*s*uWarp*smoothstep(.05,.6,r)*1.6;}",
    "vec3 nebula(vec2 uv){vec2 p=uv*1.25+uCam*.0006+vec2(uTime*.006,uScroll*.08);",
    " float n1=fbm(p);float n2=fbm(p*1.9+vec2(5.2,1.3)+n1*1.6);float n3=fbm(p*1.4-vec2(2.,4.)+n2);",
    " vec3 col=vec3(.006,.008,.014);",
    " col+=vec3(.075,.08,.095)*smoothstep(.35,.85,n1);",
    " col+=vec3(.02,.13,.3)*smoothstep(.55,.95,n2)*.85;",
    " col+=vec3(.09,.1,.12)*smoothstep(.58,.98,n3)*.7;",
    " col+=vec3(.75,.88,1.)*pow(smoothstep(.62,1.,n2*n1*1.6),3.)*.3;",
    " return col;}",
    "void main(){",
    " vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;",
    " vec3 col=nebula(uv)+stars(uv)+warp(uv);",
    " vec3 ro=vec3(uCam*.0012,0.);vec3 rd=normalize(vec3(uv,-1.6));",
    " vec3 oc=ro-(uOcto+vec3(0.,.3,0.));float R=3.45;",
    " float b=dot(oc,rd);float c=dot(oc,oc)-R*R;float h=b*b-c;",
    " vec3 glow=vec3(0.);",
    " if(h>0.&&uDim>.001){",
    "  float t0=max(-b-sqrt(h),0.),t1=-b+sqrt(h);float t=t0;float hit=0.;float g=0.;float mat=0.;",
    "  float d=1.;for(int i=0;i<MARCH;i++){if(float(i)>MARCH_LO+MARCH_VAR*uQ)break;vec3 p=ro+rd*t;d=mapO(p,mat);g+=.014/(1.+d*d*90.);",
    "   if(d<.0015*t){hit=1.;break;}t+=d;if(t>t1)break;}",
    // a grazing ray can run out of steps right at the skin: count it as a hit, not as glow
    "  if(hit<.5&&d<.04&&t<t1)hit=1.;",
    "  glow=BLUE*g*(.5+.15*sin(uTime*.4)+uLogo*.25);",
    "  if(hit>.5){vec3 p=ro+rd*t;float mm;mapO(p,mm);float tp=gId*gW;vec3 n=normalAt(p);vec3 v=-rd;",
    "   float ndv=max(dot(n,v),0.);float fre=pow(1.-ndv,4.5);",
    "   vec3 L1=normalize(vec3(-.6,.8,.65)),L2=normalize(vec3(.8,.2,-.7)),L3=normalize(vec3(.1,-1.,.3));",
    "   vec3 ir=iri(ndv*.55+tp*.6+p.y*.08+uTime*.025);",
    "   vec3 oc2;",
    "   if(mm>.5){float sp=pow(max(dot(reflect(-L1,n),v),0.),90.);",
    "    oc2=vec3(.01,.012,.016)+BLUE*.3*fre+vec3(1.)*sp*1.6;}",
    "   else{float dif=max(dot(n,L1),0.);float sp=pow(max(dot(reflect(-L1,n),v),0.),40.);",
    "    float sss=pow(clamp(1.+dot(n,-L1),0.,1.),2.)*.18;",
    "    vec3 base=mix(vec3(.34,.36,.4),vec3(.95,.97,1.),uLogo)*mix(vec3(1.),ir,.25);",
    "    oc2=base*(.12+dif*.95)+sp*vec3(1.)*.9;",
    "    oc2+=BLUE*fre*(1.6+uLogo*.6);",
    "    oc2+=BLUE*pow(max(dot(n,L2),0.),2.)*.5*(1.-uLogo*.8);",
    "    oc2+=vec3(.55,.75,1.)*max(dot(n,L3),0.)*.25;",
    "    oc2+=vec3(.8,.9,1.)*sss;",
    "    oc2+=BLUE*smoothstep(.72,1.,tp)*(.7+.3*sin(uTime*3.+tp*20.))*1.1;}",
    "   col=mix(col,oc2,uDim);}",
    "  col+=glow*uDim;}",
    " col*=uFade;",
    " col*=1.-.55*dot(uv*.8,uv*.8);",
    " col=1.-exp(-col*1.35);col=pow(col,vec3(.92));",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn("[octopus3d]", gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return noGL();
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return noGL();
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "a"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  var UP = gl.getUniformLocation(prog, "uP"), UB = gl.getUniformLocation(prog, "uB");
  var P = new Float32Array(136 * 4), B = new Float32Array(8 * 4);
  // The tentacles' centre lines in the octopus's own space (y up, +z toward the viewer), 16 segments each:
  // each leaves the body outward and down, then curls up toward its tip, with a travelling wave.
  // logo (0..1) blends them into the pose of the Octopus mark, measured from octopus-mark.png: seen from the front,
  // the outer pair reaches out almost level and curls into a hook only near its end, the other six fan downward,
  // thin, with pointed tips turned slightly out.
  var N = 16;
  var LOGO = { 0: [1, 3], 7: [1, 2], 6: [1, 1], 1: [1, 0], 3: [-1, 3], 4: [-1, 2], 5: [-1, 1], 2: [-1, 0] };
  var LOGO_ANGLE = [0.12, 0.52, 1.0, 1.42];   // start, from straight down toward the outside
  var LOGO_CURL = [0.8, 0.85, 1.05, 4.5];    // total turn toward the tip
  var LOGO_POW = [2.4, 2.2, 2, 2.6];          // how late the turn comes (the hook is at the end)
  var LOGO_LEN = [2.35, 2.5, 2.65, 3.6], LOGO_Z = [0.16, -0.1, 0.08, -0.03], LOGO_W = [0.15, 0.15, 0.15, 0.13];
  // segments get shorter toward the tip, where the curve is tightest, so the hook stays round
  function arc(x) { return x * (1.6 - 0.6 * x); }
  function tentacles(t, open, logo) {
    for (var i = 0; i < 8; i++) {
      var a = i * Math.PI / 4 + Math.PI / 8, ph = i * 1.37;
      var ox = Math.cos(a), oz = Math.sin(a), sx = -oz, sz = ox;
      var x = ox * 0.3, y = -0.05, z = oz * 0.3;
      var pitch = -0.75 + 0.12 * Math.sin(t * 0.9 + ph), yaw = 0;
      var L = 2.75 + 0.25 * Math.sin(ph * 2.1), l = L / N;
      var curl = (0.62 - 0.36 * open) + 0.05 * Math.sin(t * 0.7 + ph);
      var sg = LOGO[i][0], kk = LOGO[i][1];
      var gx = sg * (0.07 + 0.06 * kk), gy = -0.12, gz = LOGO_Z[kk], ga = LOGO_ANGLE[kk], gseg = LOGO_LEN[kk] / N;
      for (var j = 0; j <= N; j++) {
        var s = j / N, k = (i * (N + 1) + j) * 4, w = logo;
        P[k] = x + (gx - x) * w; P[k + 1] = y + (gy - y) * w; P[k + 2] = z + (gz - z) * w;
        var u0 = arc(s), u1 = arc(Math.min(1, (j + 1) / N));
        var rLive = 0.27 * Math.pow(1 - s, 0.85) + 0.022, rLogo = LOGO_W[kk] * Math.pow(1 - u0, 1.1) + 0.01;
        P[k + 3] = rLive + (rLogo - rLive) * w;
        pitch += (0.05 + curl * s * 0.95) * 0.5 + 0.11 * Math.sin(t * 1.8 - j * 0.375 + ph) * (0.3 + s);
        yaw += 0.08 * Math.sin(t * 1.1 + ph - j * 0.25) * s;
        var cp = Math.cos(pitch), dxh = Math.cos(yaw), dsh = Math.sin(yaw);
        x += (ox * dxh + sx * dsh) * cp * l; z += (oz * dxh + sz * dsh) * cp * l; y += Math.sin(pitch) * l;
        // the mark's pose, drawn in the front plane; it still breathes a little
        var um = (u0 + u1) / 2, th = ga + LOGO_CURL[kk] * Math.pow(um, LOGO_POW[kk]) + 0.05 * Math.sin(t * 1.4 - um * 5 + ph) * um;
        gx += sg * Math.sin(th) * gseg * N * (u1 - u0); gy -= Math.cos(th) * gseg * N * (u1 - u0);
      }
      var cx = 0, cy = 0, cz = 0, m, q;
      for (m = 0; m <= N; m++) { q = (i * (N + 1) + m) * 4; cx += P[q]; cy += P[q + 1]; cz += P[q + 2]; }
      cx /= N + 1; cy /= N + 1; cz /= N + 1;
      var r = 0;
      for (m = 0; m <= N; m++) {
        q = (i * (N + 1) + m) * 4; var dx = P[q] - cx, dy = P[q + 1] - cy, dz = P[q + 2] - cz;
        r = Math.max(r, Math.sqrt(dx * dx + dy * dy + dz * dz) + P[q + 3]);
      }
      B[i * 4] = cx; B[i * 4 + 1] = cy; B[i * 4 + 2] = cz; B[i * 4 + 3] = r;
    }
    gl.uniform4fv(UP, P); gl.uniform4fv(UB, B);
  }
  ["uRes", "uTime", "uOcto", "uRot", "uOpen", "uWarp", "uFade", "uCam", "uDim", "uScroll", "uLogo", "uQ"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

  // WebGL works: hide the 2D fallback and the CSS mark; the shader draws the octopus where the mark was.
  root.classList.add("oc-gl");

  // Reduced motion: no intro, no star jump, no camera sway; the octopus still moves, slowly.
  // ?intro in the address plays the full intro anyway (to preview it on a machine with reduced motion).
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (/[?&]intro(=|&|$)/.test(location.search)) still = false;
  var orbit = document.querySelector(".oc-orbit");
  var full = [].slice.call(document.querySelectorAll("#oc-studio,#oc-app,#oc-scenes,#oc-net,#oc-lib,.oc-steps")); // it goes out while these need the whole width
  var perches = []; // its places between the programs (studio.js) and the computers (env.js), taken while they are in view
  var intro = document.getElementById("oc-intro");
  // Drawing size per CSS pixel: follows the screen's pixel density (up to 2), never below one CSS pixel, so phones
  // stay sharp. A slow device first loses scene detail (uQ: march steps, nebula layers), and only then sharpness.
  // Never below one drawn pixel per CSS pixel, on phones too, or the octopus looks blurred.
  var PR = Math.min(window.devicePixelRatio || 1, 2), FLOOR = 1;
  var W = window.innerWidth, H = window.innerHeight;
  var scale = Math.max(FLOOR, PR * 0.75);
  var TOP = lite ? scale : PR, quality = 1;
  var FRAME = lite ? 1000 / 30 : 1000 / 60; // the frame interval aimed at
  var mx = 0, my = 0, camX = 0, camY = 0;
  var lastScroll = window.scrollY, scrollWarp = 0;
  var pos = null; // smoothed screen target {x, y, s, dim}

  function resize(force) {
    // On a phone the address bar shows and hides while scrolling, changing only the height a little:
    // keep the canvas then, instead of reallocating it on every scroll.
    if (force !== true && lite && canvas.width > 2 && window.innerWidth === W && Math.abs(window.innerHeight - H) < 160) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.max(2, Math.round(W * scale)); canvas.height = Math.max(2, Math.round(H * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", function (e) { if (still) return; mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; }, { passive: true });

  function ease(x) { x = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - x, 3); }
  function smooth(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  // Where the octopus belongs when no intro is playing. Scrolling the first half screen turns it into the Octopus
  // mark while it stays in view on the right; scrolling on moves the mark to the right edge, small and dim,
  // so it never sits on what people read.
  function restingTarget() {
    var sc = window.scrollY / H;
    var logo = smooth(0.04, 0.5, sc), f = smooth(0.62, 1.35, sc);
    var hx = W * 0.72, hy = H * 0.45, hs = Math.min(W, H) * 0.55;
    if (orbit) { var r = orbit.getBoundingClientRect(); hx = r.left + r.width / 2; hy = r.top + r.height / 2; hs = r.width * 1.05; }
    hy = Math.max(hy, H * 0.42);
    var narrow = W < 1000;
    var px = W * (narrow ? 0.98 : 0.97), py = H * (0.55 + 0.06 * Math.sin(performance.now() / 4000)), ps = Math.min(W, H) * (narrow ? 0.4 : 0.36);
    var rest = { x: hx + (px - hx) * f, y: hy + (py - hy) * f, s: hs + (ps - hs) * f, dim: 1 - 0.72 * f, logo: logo, held: 0 };
    if (perches.length < 2) perches = [].slice.call(document.querySelectorAll(".st-mark")); // those files may start after this one
    var b = null, near = 1e9;
    perches.forEach(function (e) {
      if (!e.offsetParent) return;
      var r = e.getBoundingClientRect(), far = Math.abs(r.top + r.height / 2 - H * 0.42);
      if (far < near) { near = far; b = r; }
    });
    full.forEach(function (e) {
      var s = e.getBoundingClientRect();
      if (s.top < H && s.bottom > 0) rest.dim *= 1 - (1 - smooth(H * 0.7, H, s.top)) * smooth(0, H * 0.3, s.bottom);
    });
    if (!b) return rest;
    var by = b.top + b.height / 2, p = (1 - smooth(H * 0.82, H, by)) * smooth(40, 130, by);
    return { x: rest.x + (b.left + b.width / 2 - rest.x) * p, y: rest.y + (by - rest.y) * p, s: rest.s + (b.width * 1.12 - rest.s) * p,
      dim: rest.dim + (1 - rest.dim) * p, logo: Math.max(rest.logo, p), held: p };
  }

  // ---------- intro ----------
  // The script at the top of the page decides whether the intro plays (not for search engines).
  var INTRO_END = 5.4, introStart = -1, introSkip = false, introDone = !intro || still || !root.classList.contains("oc-intro-on");
  if (!introDone) {
    var skip = function () { if (!introDone) introSkip = true; };
    var skipBtn = document.getElementById("oc-intro-skip");
    if (skipBtn) skipBtn.addEventListener("click", skip);
    window.addEventListener("wheel", skip, { passive: true, once: true });
    window.addEventListener("touchstart", skip, { passive: true, once: true });
    window.addEventListener("keydown", skip, { once: true });
  } else { root.classList.remove("oc-intro-on"); if (intro) intro.remove(); }

  function finishIntro() {
    introDone = true;
    root.classList.remove("oc-intro-on");
    if (intro) { intro.classList.add("out"); setTimeout(function () { intro.remove(); }, 1200); }
  }

  var startTime = performance.now(), frames = 0, acc = 0, lastNow = 0, running = true;
  function draw(now) {
    if (!running) return;
    // A fast screen (90 or 120 Hz) asks for frames more often than the scene needs: skip those.
    if (lastNow && now - lastNow < FRAME - 4) { requestAnimationFrame(draw); return; }
    var dtm = lastNow ? now - lastNow : FRAME; lastNow = now;
    var t = (now - startTime) / 1000;
    // adapt detail, then resolution, to keep the frame rate smooth on weaker graphics
    acc += dtm; frames++;
    if (frames === (lite ? 12 : 40)) {
      var avg = acc / frames; frames = 0; acc = 0;
      var old = scale;
      if (avg > FRAME * 1.45) { if (quality > 0) quality = Math.max(0, quality - 0.5); else if (scale > FLOOR) scale = Math.max(FLOOR, scale * 0.85); }
      else if (avg < FRAME * 0.9) { if (scale < TOP) scale = Math.min(TOP, scale * 1.1); else if (quality < 1) quality = Math.min(1, quality + 0.5); }
      if (old !== scale) resize(true);
    }
    camX += (mx * 160 - camX) * 0.04; camY += (my * 110 - camY) * 0.04;
    var sy = window.scrollY, dy = Math.abs(sy - lastScroll); lastScroll = sy;
    if (!still) scrollWarp += (Math.min(1, dy / 60) - scrollWarp) * 0.1;

    var target, open = 1, warpI = scrollWarp * 0.6, fade = 1, spin = 0;
    if (!introDone) {
      if (introStart < 0) introStart = t;
      var T = t - introStart;
      if (introSkip && T < INTRO_END) { introStart -= (INTRO_END - T); T = INTRO_END; }
      fade = smooth(0, 1.1, T);
      warpI = smooth(0.1, 0.7, T) * (1 - smooth(1.5, 2.7, T));
      var e = ease((T - 0.8) / 2.9);
      var bigS = Math.min(W, H) * (W < 700 ? 0.95 : 0.72);
      target = { x: W / 2, y: H * 0.42, s: Math.max(6, bigS * e), dim: smooth(0.8, 1.6, T), logo: 0 };
      open = smooth(1.3, 3.9, T);
      spin = (1 - e) * 5.5;
      if (intro && T > 2.7) intro.classList.add("show");
      if (T >= INTRO_END) finishIntro();
      pos = target;
    } else {
      target = restingTarget();
      if (!pos) pos = target;
      var k = 0.06 + 0.16 * (target.held || 0);
      pos = { x: pos.x + (target.x - pos.x) * k, y: pos.y + (target.y - pos.y) * k, s: pos.s + (target.s - pos.s) * k, dim: pos.dim + (target.dim - pos.dim) * k, logo: pos.logo + (target.logo - pos.logo) * 0.08 };
    }

    // screen position and size -> world position (camera looks down -z, focal 1.6)
    var D = (2.7 * 1.6 * H) / (pos.s * 0.5);
    var wx = ((pos.x - W / 2) / H) * D / 1.6, wy = ((H / 2 - pos.y) / H) * D / 1.6 - 0.3;
    var tt = still ? t * 0.35 : t;
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, tt);
    gl.uniform3f(U.uOcto, wx, wy, -D);
    var live = 1 - pos.logo; // the mark faces the viewer squarely
    gl.uniform3f(U.uRot, (Math.sin(tt * 0.23) * 0.45 + mx * 0.9) * live + spin, (0.18 + my * 0.35) * live, Math.sin(tt * 0.31) * 0.08 * live);
    gl.uniform1f(U.uOpen, open);
    gl.uniform1f(U.uLogo, pos.logo);
    gl.uniform1f(U.uQ, quality);
    tentacles(tt, open, pos.logo);
    gl.uniform1f(U.uWarp, warpI);
    gl.uniform1f(U.uFade, fade);
    gl.uniform2f(U.uCam, camX, camY);
    gl.uniform1f(U.uDim, pos.dim);
    gl.uniform1f(U.uScroll, sy / H);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(draw);
  }

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running) { lastNow = 0; requestAnimationFrame(draw); }
  });
  canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); running = false; root.classList.remove("oc-gl"); finishIntro(); });

  resize(true);
  requestAnimationFrame(draw);
})();
