// The Octopus of mohamdazab.com/octopus (octopus3d.js), for the desktop: the same ray-marched body, tentacles and light, drawn by one
// WebGL shader. Here it has no space around it: it floats over the person's own programs, and it has two moves more: working
// (light goes out along the tentacles while they press) and finished (a turn, a ring, and the pose of the Octopus mark).
// window.OctopusBody(canvas) gives {draw(look), tips(look), size()}, or null without WebGL.
(function () {
  "use strict";
  // Fewer steps for a small picture that stays on the screen: it must cost the engineering programs nothing they notice.
  var DETAIL = {
    large: "#define MARCH 110\n#define MARCH_LO 56.\n#define MARCH_VAR 54.\n",
    small: "#define MARCH 48\n#define MARCH_LO 48.\n#define MARCH_VAR 0.\n"
  };
  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "precision highp float;",
    "uniform vec2 uRes;uniform float uTime;uniform vec3 uOcto;uniform vec3 uRot;uniform float uOpen;",
    "uniform float uFade;uniform float uDim;uniform float uLogo;uniform float uQ;",
    // over the desktop: work going out along the tentacles, and the ring of a finished job
    "uniform float uWork;uniform float uFlow;uniform float uRing;uniform float uGlow;",
    "mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}",
    "float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}",
    "float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}",
    // the page's colours: white, black and one luminous blue (never violet, pink, gold or yellow)
    "const vec3 BLUE=vec3(.22,.66,1.);uniform float uRed;",
    // On the computer that leads the same light is a deep, quiet red (owner, 2026-12-28): where the blue is, exactly as much of it, and the silver
    // stays silver. The red takes the place of the silver there: added to it, as the blue is, it would be pink.
    "const vec3 RUBY=vec3(.62,.035,.06);",
    "vec3 toRed(vec3 c){float k=smoothstep(.12,.9,(c.b-c.r)/max(c.b,.001));return mix(c,vec3(c.g*.62)*(1.-k)*(1.-k)+RUBY*min(c.b,1.4)*k,uRed);}",
    "vec3 iri(float h){return mix(vec3(.93,.96,1.),BLUE,.5+.5*sin(h*6.2832));}",
    // tentacles: 8 curves of 16 round segments each; the points come from tentacles() in JS every frame
    "uniform vec4 uP[137];uniform vec4 uB[8];uniform float uFine;uniform float uEyes;float gId;float gW;float gE;",
    "float tentacles(vec3 p){float d=1e3;",
    " for(int i=0;i<8;i++){vec4 b=uB[i];float bd=length(p-b.xyz)-b.w;",
    "  if(bd>.35){d=min(d,bd);continue;}",
    // every second piece is enough for a small octopus that moves; the pose of the mark needs them all
    "  for(int j=0;j<16;j++){if(uFine<.5&&(j==1||j==3||j==5||j==7||j==9||j==11||j==13||j==15))continue;vec4 A=uP[i*17+j];vec4 B=uP[i*17+j+1];if(uFine<.5)B=uP[i*17+j+2];float step=uFine<.5?2.:1.;",
    "   vec3 pa=p-A.xyz,ba=B.xyz-A.xyz;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);",
    "   float dd=length(pa-ba*h)-mix(A.w,B.w,h);",
    "   if(dd<d){d=dd;gId=(float(j)+h*step)/16.;}}}",
    " return d;}",
    "float mapO(vec3 p,out float mat){",
    " p-=uOcto;p.xz=rot(uRot.x)*p.xz;p.yz=rot(uRot.y)*p.yz;p.xy=rot(uRot.z)*p.xy;",
    " float t=uTime;float pulse=1.+.045*sin(t*1.6)+.03*uWork*sin(uFlow*.9);",
    " vec3 m=p-vec3(0.,mix(1.08,.96,uLogo),-.18*(1.-uLogo));m.yz=rot(-.35*(1.-uLogo))*m.yz;",
    " float d=sdEll(m,mix(vec3(.78,1.02*pulse,.86),vec3(.56,.92,.6),uLogo));",
    " d=smin(d,length(p-vec3(0.,.12,0.))-mix(.6,.4,uLogo),.35);",
    " gId=0.;float tt=tentacles(p);gW=clamp((d-tt)/.2+.5,0.,1.);",
    " float body=smin(d,tt,.32);",
    " vec3 e=vec3(abs(p.x),p.y,p.z)-vec3(.42,.36,.43);",
    " gE=length(e);float eye=gE-.13*(1.-uLogo)+uLogo*.6;",
    " mat=eye<body?1.:0.;",
    " return min(body,eye);}",
    "float map(vec3 p){float m;return mapO(p,m);}",
    "vec3 normalAt(vec3 p){vec2 k=vec2(1,-1)*.0015;",
    " return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}",
    "void main(){",
    " vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y;",
    " vec3 col=vec3(0.);float cover=0.;",
    " vec3 ro=vec3(0.);vec3 rd=normalize(vec3(uv,-1.6));",
    " vec3 oc=ro-(uOcto+vec3(0.,.3,0.));float R=3.45;",
    " float b=dot(oc,rd);float c=dot(oc,oc)-R*R;float h=b*b-c;",
    " vec3 glow=vec3(0.);",
    " if(h>0.&&uDim>.001){",
    "  float t0=max(-b-sqrt(h),0.),t1=-b+sqrt(h);float t=t0;float hit=0.;float g=0.;float close=9.;float mat=0.;",
    "  float d=1.;for(int i=0;i<MARCH;i++){if(float(i)>MARCH_LO+MARCH_VAR*uQ)break;vec3 p=ro+rd*t;d=mapO(p,mat);close=min(close,d*uRes.y*1.6/t);g+=.014/(1.+d*d*90.);",
    "   if(d<.0015*t){hit=1.;break;}t+=d;if(t>t1)break;}",
    // a grazing ray can run out of steps right at the skin: count it as a hit, not as glow
    "  if(hit<.5&&d<.04&&t<t1)hit=1.;",
    "  glow=BLUE*g*(.5+.15*sin(uTime*.4)+uLogo*.25);",
    "  if(hit>.5){vec3 p=ro+rd*t;float mm;mapO(p,mm);float tp=gId*gW;float near=gE;vec3 n=normalAt(p);vec3 v=-rd;",
    "   float ndv=max(dot(n,v),0.);float fre=pow(1.-ndv,4.5);",
    "   vec3 L1=normalize(vec3(-.6,.8,.65)),L2=normalize(vec3(.8,.2,-.7)),L3=normalize(vec3(.1,-1.,.3));",
    "   vec3 ir=iri(ndv*.55+tp*.6+p.y*.08+uTime*.025);",
    "   vec3 oc2;",
    "   if(mm>.5){float sp=pow(max(dot(reflect(-L1,n),v),0.),90.);",
    "    oc2=vec3(.01,.012,.016)+BLUE*.3*fre+BLUE*uWork*.55*ndv*(1.-uEyes)+vec3(1.)*sp*1.6;",
    // the eyes light up when control is taken and while work runs: an ember in the dark eye, and a soft breath of light on the skin
    "    oc2+=BLUE*(.12+.75*ndv*ndv)*uEyes;}",
    "   else{float dif=max(dot(n,L1),0.);float sp=pow(max(dot(reflect(-L1,n),v),0.),40.);",
    "    float sss=pow(clamp(1.+dot(n,-L1),0.,1.),2.)*.18;",
    "    vec3 base=mix(vec3(.34,.36,.4),vec3(.95,.97,1.),uLogo)*mix(vec3(1.),ir,.25);",
    "    oc2=base*(.12+dif*.95)+sp*vec3(1.)*.9;",
    "    oc2+=BLUE*fre*(1.6+uLogo*.6)*(1.-uRed);",
    "    oc2+=BLUE*pow(max(dot(n,L2),0.),2.)*.5*(1.-uLogo*.8);",
    "    oc2+=vec3(.55,.75,1.)*max(dot(n,L3),0.)*.25;",
    "    oc2+=vec3(.8,.9,1.)*sss;",
    "    oc2+=BLUE*smoothstep(.72,1.,tp)*(.7+.3*sin(uTime*3.+tp*20.))*1.1;",
    "    float go=fract(tp*2.2-uFlow*.16);float band=pow(go,5.)*smoothstep(1.,mix(.93,.72,uRed),go)*mix(1.,1.15,uRed)*smoothstep(.04,.3,tp);oc2+=(BLUE*2.1+.5*(1.-uRed))*band*uWork;}",
    // red is a harder colour than blue: at the edges and round the eyes it fades far into the silver, with no line where it ends
    "   float edge=1.-ndv;vec3 skin=mix(toRed(oc2),RUBY*1.05,uRed*(1.-mm)*clamp(.1*edge+.5*edge*edge+.34*exp(-near*near*12.)*uEyes*(1.-uLogo),0.,.75));",
    "   col=mix(col,1.-exp(-skin*1.35),uDim);cover=uDim;}",
    // the pixels just beside the skin take part of its edge, so the outline is soft and has no steps
    "  if(hit<.5){float rim=uDim*smoothstep(1.7,.1,close);vec3 side=1.-exp(-mix(vec3(.3,.62,.9),RUBY*.6,uRed)*1.35);col=mix(col,side,rim);cover=max(cover,rim);}",
    "  vec3 halo=1.-exp(-toRed(glow)*1.35*uDim*uGlow);col+=halo*(1.-col);cover=max(cover,max(halo.r,max(halo.g,halo.b))*.9);}",
    " if(uRing>.001&&uRing<1.){vec4 at=vec4(uOcto.xy*1.6/-uOcto.z,0.,0.);float rr=length(uv-at.xy)*(-uOcto.z)/1.6;",
    "  float w=.05+.22*uRing;float ring=smoothstep(w,0.,abs(rr-(.6+3.*uRing)))*(1.-uRing)*(1.-uRing);",
    "  vec3 lit=mix(toRed(BLUE),vec3(1.),.35-.25*uRed)*ring;col+=lit*(1.-col);cover=max(cover,ring);}",
    " col=pow(clamp(col,0.,1.),vec3(.92));float a=clamp(cover,0.,1.);",
    " gl_FragColor=vec4(min(col,vec3(a))*uFade,a*uFade);}"
  ].join("\n");


  var NAMES = ["uRes", "uTime", "uOcto", "uRot", "uOpen", "uFade", "uDim", "uLogo", "uQ", "uWork", "uFlow", "uRing", "uGlow", "uFine", "uRed", "uEyes"];

  window.OctopusBody = function (canvas, detail) {
    var gl = null;
    try {
      gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, depth: false, powerPreference: "low-power" });
    } catch (e) {
      gl = null;
    }
    if (!gl) return null;
    function shader(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (gl.getShaderParameter(s, gl.COMPILE_STATUS)) return s;
      console.warn("[octopus]", gl.getShaderInfoLog(s));
      return null;
    }
    var vs = shader(gl.VERTEX_SHADER, VS), fs = shader(gl.FRAGMENT_SHADER, DETAIL[detail] + FS);
    if (!vs || !fs) return null;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    NAMES.forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
    var UP = gl.getUniformLocation(prog, "uP"), UB = gl.getUniformLocation(prog, "uB");
    var P = new Float32Array(137 * 4), B = new Float32Array(8 * 4);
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
    function tentacles(t, open, logo, work, beat) {
      for (var i = 0; i < 8; i++) {
        var a = i * Math.PI / 4 + Math.PI / 8, ph = i * 1.37;
        var ox = Math.cos(a), oz = Math.sin(a), sx = -oz, sz = ox;
        // while it works, the tentacles nearest the viewer take turns to press, as fingers on keys
        var press = work * (oz > -0.2 ? 1 : 0.35) * Math.max(0, Math.sin(beat * 1.15 + i * 2.4));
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
          pitch += (0.05 + curl * s * 0.95) * 0.5 + 0.11 * Math.sin(t * 1.8 - j * 0.375 + ph) * (0.3 + s) + press * (0.16 - 0.34 * s) * 0.9;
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

    var W = 1, H = 1, place = { x: 0, y: 0, D: 1, rot: [0, 0, 0] };

    /** The canvas in page pixels, drawn at `scale` pixels for each. */
    function size(w, h, scale) {
      W = w;
      H = h;
      canvas.width = Math.max(2, Math.round(w * scale));
      canvas.height = Math.max(2, Math.round(h * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    /** look: x, y (its middle, page pixels), s (its size), t, open, logo, spin, fade, dim, work, flow, ring, glow, quality, red, eyes */
    function draw(look) {
      // screen position and size -> world position (the camera looks down -z, focal 1.6)
      var D = (2.7 * 1.6 * H) / (look.s * 0.5), live = 1 - look.logo, t = look.t;
      place = {
        x: ((look.x - W / 2) / H) * D / 1.6, y: ((H / 2 - look.y) / H) * D / 1.6 - 0.3, D: D,
        rot: [Math.sin(t * 0.23) * 0.45 * live + look.spin, 0.18 * live, Math.sin(t * 0.31) * 0.08 * live]
      };
      gl.uniform2f(U.uRes, canvas.width, canvas.height);
      gl.uniform1f(U.uTime, t);
      gl.uniform3f(U.uOcto, place.x, place.y, -D);
      gl.uniform3f(U.uRot, place.rot[0], place.rot[1], place.rot[2]);
      gl.uniform1f(U.uOpen, look.open);
      gl.uniform1f(U.uLogo, look.logo);
      gl.uniform1f(U.uQ, look.quality);
      tentacles(t, look.open, look.logo, look.work, look.flow);
      gl.uniform1f(U.uFade, look.fade);
      gl.uniform1f(U.uDim, look.dim);
      gl.uniform1f(U.uWork, look.work);
      gl.uniform1f(U.uFlow, look.flow);
      gl.uniform1f(U.uRing, look.ring);
      gl.uniform1f(U.uGlow, look.glow);
      gl.uniform1f(U.uRed, look.red ? 1 : 0);
      gl.uniform1f(U.uEyes, look.eyes || 0);
      gl.uniform1f(U.uFine, detail === "large" || look.logo > 0.01 ? 1 : 0);
      gl.clearColor(0, 0, 0, 0);
      gl.disable(gl.SCISSOR_TEST);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!(look.ring > 0.001 && look.ring < 1)) { // only where it and its light can be; the ring goes further
        var half = look.s * 0.66 * canvas.height / H, midX = look.x * canvas.width / W, midY = (H - look.y) * canvas.height / H;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(Math.floor(midX - half), Math.floor(midY - half), Math.ceil(half * 2), Math.ceil(half * 2));
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function turned(a, b, by) { // the shader's rot(), undone: from the octopus's own space to the world
      var c = Math.cos(by), s = Math.sin(by);
      return [c * a - s * b, s * a + c * b];
    }

    /** Where the eight tentacle tips are on the page, as drawn last. */
    function tips() {
      var out = [];
      for (var i = 0; i < 8; i++) {
        var k = (i * (N + 1) + N) * 4, x = P[k], y = P[k + 1], z = P[k + 2], q;
        q = turned(x, y, place.rot[2]); x = q[0]; y = q[1];
        q = turned(y, z, place.rot[1]); y = q[0]; z = q[1];
        q = turned(x, z, place.rot[0]); x = q[0]; z = q[1];
        var far = place.D - z;
        out.push({ x: W / 2 + (x + place.x) * 1.6 / far * H, y: H / 2 - (y + place.y) * 1.6 / far * H });
      }
      return out;
    }

    return { draw: draw, tips: tips, size: size, lost: function (then) { canvas.addEventListener("webglcontextlost", function (e) { e.preventDefault(); then(); }); } };
  };
})();
