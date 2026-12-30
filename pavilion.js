// An evening at Vara, The Pavilion. The scroll bar is the camera: over the water, under the garlands, inside for the sunset,
// up to two garlands waiting on a tray, and then the whole place after dark with every light on.
// The pictures were made beforehand (scenes/vara-*). Each one also knows how far away everything in it is, so the two
// nearest ones can be bent to exactly where the camera stands now. That is what makes it feel like walking.
window.makePavilion = async function (section, canvas, lines, whileVisible, calm, plain) {
  /* the drawing surface gets its real size at once: every change of size costs a slow computer a moment */
  const surface = ratio => { const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, k = Math.min(ratio, Math.sqrt(1.8e6 / (w * h))), a = Math.round(w * k) || 1, b = Math.round(h * k) || 1; if (canvas.width !== a) canvas.width = a; if (canvas.height !== b) canvas.height = b; return [a, b]; }; surface(Math.min(devicePixelRatio || 1, 1.5));
  const F = window.VARA, gl = F && canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" }); if (!gl) throw new Error("no film here");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, [GW, GH] = F.grid, RAD = Math.PI / 180, ASP = F.w / F.h, POOL = 14;

  /* ---- shaders ---- */
  const TOP = `#version 300 es
    precision highp float; precision highp int; precision highp sampler2D; `;
  const BEND = [TOP + `layout(location=0) in vec2 g; uniform sampler2D Z; uniform ivec2 cell; uniform mat3 R; uniform vec3 T; uniform vec2 F0,F1,C; uniform float near; out vec2 v; out float wet,glow;
    void main(){ vec3 d=floor(texelFetch(Z,cell+ivec2(g),0).rgb*255.+.5); float q=(d.r*16.+floor(d.g/16.))/4095., w=q*q*near; wet=step(127.5,d.b); glow=(1.-wet)*d.b/127.; v=g/vec2(${GW - 1}.,${GH - 1}.);
      vec3 P=R*vec3((v*2.-1.)*vec2(1.,-1.)*F0,-1.)+T*w; float z=-P.z; gl_Position=vec4((P.xy-C*z)/F1,z*.9999-2.*w/(near*1.6),z); }`,
    TOP + `in vec2 v; in float wet,glow; uniform sampler2D P,Q,S; uniform vec4 tile; uniform vec2 full,F1,C,view; uniform mat3 cam; uniform vec3 eye; uniform float big,on,t,alive; uniform int night; out vec4 o;
    float h1(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec2 dx=dFdx(v),dy=dFdy(v); float area=abs(dx.x*dy.y-dx.y*dy.x)*full.x*full.y; vec2 uv=v;
      if(wet>.01){ vec3 r=cam*vec3((gl_FragCoord.xy/view*2.-1.)*F1+C,-1.); float far=eye.y/max(-r.y,.004); vec2 p=eye.xz+r.xz*far; float k=alive*wet*smoothstep(0.,.35,wet)/(1.+far*.10);
        float a=sin(dot(p,vec2(1.7,2.9))+t*1.15)+.7*sin(dot(p,vec2(-2.6,4.3))+t*1.6)+.45*sin(dot(p,vec2(5.1,7.9))+t*2.3)+.3*sin(dot(p,vec2(-8.3,11.7))-t*2.9), b=sin(dot(p,vec2(2.9,-1.3))-t*1.05)+.6*sin(dot(p,vec2(4.7,3.1))+t*1.9); uv+=vec2(b*.0011,a*.0021)*k; }
      vec2 e=vec2(.5)/vec2(${F.tiny[0]}.,${F.tiny[1]}.); vec3 c=texture(S,tile.xy+clamp(uv,e,1.-e)*tile.zw).rgb;
      if(big>0.){ vec3 f=texture(P,uv).rgb; if(night==1){ float d=length((uv-vec2(.5,.5))*vec2(1.15,.8)); f=mix(f,texture(Q,uv).rgb,smoothstep(0.,1.,on*1.75-d*1.15)); } c=mix(c,f,big); }
      if(glow>.02){ float s=smoothstep(.62,.95,min(c.r,c.g))*glow, ph=dot(sin(uv*vec2(107.,61.)+vec2(0.,1.7)),vec2(3.1,2.3)), w=.5+.5*sin(t*2.6+ph)*sin(t*1.7+ph*1.9+1.); c*=mix(vec3(1.),vec3(.97,.74,.44),alive*s*.7*w); }
      o=vec4(c,.02+.98*smoothstep(.12,.7,area)); }`];
  const FULL = TOP + `layout(location=0) in vec2 a; out vec2 v; void main(){ v=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;
  const JOIN = [FULL, TOP + `in vec2 v; uniform sampler2D A,B; uniform float k,all,veil,t,enter; uniform vec3 dark; out vec4 o; void main(){ vec4 a=texture(A,v), b=texture(B,v); float x=(1.-k)*a.a+1e-4, y=k*b.a; vec3 c=(a.rgb*x+b.rgb*y)/(x+y);
      vec2 e=v-.5; c*=1.-.42*dot(e,e); c=mix(dark,c,veil*smoothstep(0.,.75*enter+.001,1.-v.y)); float h=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453); o=vec4(c+(h-.5)/170.,all); }`];
  const PETAL = [TOP + `layout(location=0) in vec2 a; uniform float t,asp,go; out vec2 q; out float lit,al; flat out float kind; void main(){ float i=float(gl_InstanceID); vec4 r=fract(sin(vec4(i*12.9898,i*78.233,i*37.719,i*93.989)+1.7)*43758.5453); float z=mix(.4,1.,r.x*r.x), s=t*mix(.026,.05,r.y)+go*z*.9+r.z, life=fract(s); kind=fract(r.w*7.3);
      vec2 p=vec2(fract(r.w+floor(s)*.37+life*.22)*1.24-.12+sin(t*(.5+r.x)+r.y*6.3)*.022,1.12-life*1.3); float w=t*(.7+1.5*r.z)+r.w*6.3, c=cos(w), n=sin(w), f=cos(t*(1.1+1.6*r.y)+r.x*9.); q=a; vec2 b=a*vec2(1.,.74*mix(.22,1.,abs(f)))*mix(.0058,.0155,z); b=vec2(b.x*c-b.y*n,b.x*n+b.y*c); p+=b*vec2(1./asp,1.)*1.7; lit=.74+.26*abs(f)*(f>0.?1.:.55); al=smoothstep(0.,.08,life)*smoothstep(1.,.9,life)*mix(.75,1.,z); gl_Position=vec4(p*2.-1.,0.,1.); }`,
    TOP + `in vec2 q; in float lit,al; flat in float kind; uniform float veil,dim; out vec4 o; void main(){ float w=1.-.42*q.x*q.x*(q.x>0.?1.7:.5), d=length(vec2(q.x,q.y/max(w,.2))); float a=smoothstep(1.,.86,d); if(a<.01) discard; vec3 c=kind<.55?vec3(.95,.46,.05):kind<.8?vec3(.98,.66,.12):vec3(.62,.06,.12); c*=lit*mix(1.,.72,smoothstep(.2,1.,q.x))*(1.-.14*smoothstep(.0,.12,abs(fract(q.y*3.+.5)-.5))); a*=al*veil; o=vec4(c*dim,a); }`];
  /* the graphics chip gets its instructions and learns them on its own; the page does not stand still meanwhile */
  const par = gl.getExtension("KHR_parallel_shader_compile"), pause = () => new Promise(r => setTimeout(r, 12));
  const make = async ([v, f]) => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].map(([k, s]) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(p, q); return q; }); gl.linkProgram(p); await pause(); while (par && !gl.isContextLost() && !gl.getProgramParameter(p, par.COMPLETION_STATUS_KHR)) await pause(); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(hs.map(q => gl.getShaderInfoLog(q)).join(" ") + gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); } return { p, u }; };
  const bend = await make(BEND), join = await make(JOIN), petal = await make(PETAL);
  const quad = gl.createVertexArray(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const net = gl.createVertexArray(), idx = new Uint16Array((GW - 1) * (GH - 1) * 6); { const xy = new Float32Array(GW * GH * 2); let n = 0; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { xy[n++] = x; xy[n++] = y; } n = 0; for (let y = 0; y < GH - 1; y++) for (let x = 0; x < GW - 1; x++) { const a = y * GW + x, b = a + GW; idx.set((x + y) % 2 ? [a, b, a + 1, a + 1, b, b + 1] : [a, b, b + 1, a, b + 1, a + 1], n); n += 6; }
    gl.bindVertexArray(net); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, xy, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); }
  const texture = (f = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }, bind = (t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };

  /* ---- pictures: small copies of all of them first, then every fourth, then the rest ---- */
  const get = async n => { for (let k = 0; ; k++) try { const r = await fetch(`${F.at || "scenes/"}${n}?v=${F.v}`); if (!r.ok) throw new Error(n + " " + r.status); return await r.blob(); } catch (e) { if (k > 2) throw e; await new Promise(r => setTimeout(r, 600 * (k + 1))); } }, open = b => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
  const shots = [F.walk, F.night].map((s, k) => s.map(([t, x, y, z, yaw, pitch, fov], i) => ({ t, at: [x, y, z], yaw, pitch, fov, n: (k ? F.walk.length : 0) + i, big: (k ? ["a", "b"] : [""]).map(c => ({ blob: null, tex: null, used: 0, wait: false, fade: 0 })) })));
  /* on a slow line the walk starts as soon as the small copies are there: still a little flat, until the file that says how far away everything is has come too */
  let FAR = texture(gl.NEAREST); const SMALL = texture();
  /* every picture goes to the graphics chip in strips, the next one only when the last has arrived. A slow chip gets thinner ones, so the walk never stops for them */
  let rows = 150, mark = null, sent = 0; const through = () => { if (!mark) return true; const took = performance.now() - sent; if (took < 500 && gl.clientWaitSync(mark, 0, 0) === gl.TIMEOUT_EXPIRED) return false; gl.deleteSync(mark); mark = null; rows = took > 34 ? Math.max(60, rows * .6 | 0) : Math.min(150, rows + 15); return true; },
    lay = (b, y, w, h) => { const n = Math.min(rows, h - y); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, y); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, w, n, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0); return y + n; }, off = () => { mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); sent = performance.now(); gl.flush(); },
    whole = async (t, b) => { const w = b.width, h = b.height; bind(t, 0); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (let y = 0; y < h;) { do await pause(); while (!through()); bind(t, 0); y = lay(b, y, w, h); off(); } b.close(); return t; };
  { const b = await get("vara-small.avif").then(open); shots.sheet = [b.width, b.height]; bind(FAR, 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); await whole(SMALL, b); await Promise.race([get("vara-far.webp").then(open).then(b => whole(texture(gl.NEAREST), b)).then(t => { gl.deleteTexture(FAR); FAR = t; }).catch(e => console.warn("Vara stays flat:", e)), new Promise(r => setTimeout(r, 1200))]); }
  /* the full pictures travel in one file, the most useful ones first; each can be used the moment it has arrived */
  const all = shots.flatMap(s => s.flatMap(f => f.big)); let dead = false; (async () => {
    for (let k = 0; k < 4 && !dead; k++) try {
      const r = await fetch(`${F.at || "scenes/"}vara-film.bin?v=${F.v}`); if (!r.ok) throw new Error("film " + r.status); const rd = r.body.getReader(); let i = 0, rest = new Uint8Array(0);
      for (;;) { const { done, value } = await rd.read(); if (done) break; if (rest.length) { const j = new Uint8Array(rest.length + value.length); j.set(rest); j.set(value, rest.length); rest = j; } else rest = value; while (i < F.pack.length && rest.length >= F.pack[i][1]) { const [n, size] = F.pack[i++]; all[n].blob ||= new Blob([rest.subarray(0, size)], { type: "image/avif" }); rest = rest.subarray(size); } }
      if (i === F.pack.length) return; throw new Error("film cut short"); } catch (e) { if (k === 3) console.warn("Vara stays soft:", e); await new Promise(r => setTimeout(r, 700 * (k + 1))); } })();
  const pool = [], fresh = []; let clock = 0;
  const need = p => { p.used = clock; if (p.tex || p.wait || !p.blob || p.lost) return; p.wait = true; open(p.blob).then(b => fresh.push([p, b]), () => { p.lost = true; p.wait = false; }); };
  /* the full pictures come one after another, a strip per picture on the screen; three when she is already standing in it */
  let job = null; const settle = dt => { for (const q of pool) if (q.p.tex) q.p.fade = Math.min(1, q.p.fade + dt * 5);
    if (!job && fresh.length) { fresh.sort((a, b) => b[0].used - a[0].used); const [p, b] = fresh.shift(); if (p.used < clock - 40) { p.wait = false; b.close(); } else { let s = pool.length < POOL ? null : pool.reduce((m, q) => q.p.used < m.p.used ? q : m); if (s && s.p.used > clock - 3) { p.wait = false; b.close(); } else { if (!s) { s = { tex: texture(), p }; gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, F.w, F.h); pool.push(s); } else { s.p.tex = null; s.p.fade = 0; s.p = p; } job = { p, b, s, y: 0 }; } } }
    if (job && through()) { for (let i = job.p.now === clock - 1 && rows > 149 ? 3 : 1; i-- && job.y < F.h;) { bind(job.s.tex, 0); job.y = lay(job.b, job.y, F.w, F.h); } off(); }
    if (job && job.y >= F.h) { job.b.close(); job.p.tex = job.s.tex; job.p.fade = 0; job.p.wait = false; job = null; } };

  /* ---- the way through: scroll position -> place on the walk ---- */
  const N = F.walk.length - 1, M = F.night.length - 1, place = t => { let i = 0; while (i < N - 1 && F.walk[i + 1][0] < t) i++; return i + clamp((t - F.walk[i][0]) / (F.walk[i + 1][0] - F.walk[i][0])); };
  const track = pts => { const n = pts.length, h = [], d = [], m = []; for (let i = 0; i < n - 1; i++) { h[i] = pts[i + 1][0] - pts[i][0]; d[i] = (pts[i + 1][1] - pts[i][1]) / h[i]; } m[0] = d[0] * .7; m[n - 1] = 0; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]); return x => { let i = 0; while (i < n - 2 && x > pts[i + 1][0]) i++; const u = clamp((x - pts[i][0]) / h[i]), u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * pts[i][1] + (u3 - 2 * u2 + u) * h[i] * m[i] + (-2 * u3 + 3 * u2) * pts[i + 1][1] + (u3 - u2) * h[i] * m[i + 1]; }; };
  const walk = track([[0, 0], [.2, place(.27)], [.39, place(.57)], [.57, place(.87)], [.72, N], [1, N]]), dusk = track([[0, 0], [.76, 0], [1, M]]), SAY = [[-1, .175], [.205, .37], [.4, .56], [.59, .745], [.80, .965]];
  const cat = (a, b, c, d, u) => .5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u), stand = (s, x) => { const n = s.length - 1, i = clamp(Math.floor(x), 0, n - 1), u = clamp(x - i), k = [s[Math.max(0, i - 1)], s[i], s[i + 1], s[Math.min(n, i + 2)]], g = f => cat(...k.map(f), u); return { i, u, at: [0, 1, 2].map(j => g(q => q.at[j])), yaw: g(q => q.yaw), pitch: g(q => q.pitch), fov: g(q => q.fov) }; };
  const turn = (yaw, pitch) => { const a = pitch * RAD, b = -yaw * RAD, c = Math.cos(a), s = Math.sin(a), C = Math.cos(b), S = Math.sin(b); return [C, 0, -S, s * S, c, s * C, c * S, -s, c * C]; };      // columns: right, up, back
  const mulT = (A, B) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push(A[r * 3] * B[c * 3] + A[r * 3 + 1] * B[c * 3 + 1] + A[r * 3 + 2] * B[c * 3 + 2]); return o; }, mulV = (A, v) => [0, 1, 2].map(r => A[r * 3] * v[0] + A[r * 3 + 1] * v[1] + A[r * 3 + 2] * v[2]);

  /* ---- drawing ---- */
  /* asleep: before she arrives and after she has left, Vara is completely dark. Then nothing is drawn, only the pictures go on loading; otherwise the graphics chip works on something nobody sees, and the page above it has to wait */
  let asleep = false, dark = false, W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 1.5), soft = 0, on = 0, still = 0, calmDown = 0, mx = 0, my = 0, px = 0, py = 0, slow = 0, enter = 0, gone = [0, 0], dirty = false, seenSharp = [0, 0], bad = 0, good = 0, drops = 0; const best = ratio, took = []; const FB = [0, 1].map(() => ({ f: gl.createFramebuffer(), t: null, d: gl.createRenderbuffer() }));
  const size = () => { dark = false; [W, H] = surface(ratio); for (const b of FB) { if (b.t) gl.deleteTexture(b.t); b.t = texture(); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); gl.bindRenderbuffer(gl.RENDERBUFFER, b.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, b.d); } gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  const shoot = (k, x, alpha, veil, t, dt) => { const s = shots[k], c = stand(s, x), near = c.i + (c.u > .5 ? 1 : 0), dir = x >= gone[k] ? 1 : -1; gone[k] = mix(gone[k], x, .2);
    for (const j of k ? [near + 2 * dir, near + dir, near] : [near - 2 * dir, near - dir, near + 3 * dir, near + 2 * dir, near + dir, near]) s[j]?.big.forEach(need); [s[c.i], s[c.i + 1]].forEach(f => f.big.forEach(p => { need(p); p.now = clock; })); if (asleep) return;
    const cam = turn(c.yaw, c.pitch), sway = calm ? [0, 0] : [Math.sin(t * .31) * .022 + mx * .13, Math.sin(t * .43 + 1) * .012 - my * .05], eye = c.at.map((v, j) => v + cam[j] * sway[0] + cam[3 + j] * sway[1]), a = W / H, part = ease(.12, .88, c.u), FY = Math.tan(c.fov * RAD / 2) / 1.045, F1 = a > ASP ? [FY * ASP, FY * ASP / a] : [FY * a, FY], C = [0, a > ASP ? (FY - F1[1]) * .55 : 0], u = bend.u;
    gl.bindVertexArray(net); gl.useProgram(bend.p); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.viewport(0, 0, W, H); gl.uniform1i(u.Z, 0); gl.uniform1i(u.S, 1); gl.uniform1i(u.P, 2); gl.uniform1i(u.Q, 3); bind(FAR, 0); bind(SMALL, 1); gl.uniform1f(u.near, F.near); gl.uniform2fv(u.F1, F1); gl.uniform2fv(u.C, C); gl.uniform2f(u.view, W, H); gl.uniformMatrix3fv(u.cam, false, cam); gl.uniform3fv(u.eye, eye); gl.uniform1f(u.t, t); gl.uniform1f(u.alive, calm ? 0 : 1); gl.uniform1i(u.night, k); gl.uniform1f(u.on, on); gl.clearColor(0, 0, 0, 0);
    [s[c.i], s[c.i + 1]].forEach((f, j) => { if (j ? !part : part === 1) return; const K = turn(f.yaw, f.pitch), fy = Math.tan(f.fov * RAD / 2), F0 = [fy * ASP, fy], X = f.n % F.cols, Y = f.n / F.cols | 0, [sw, sh] = shots.sheet, [tw, th] = F.tiny, ready = f.big.every(p => p.tex) ? Math.min(...f.big.map(p => p.fade)) : 0; seenSharp[j] = +ready.toFixed(2); gl.bindFramebuffer(gl.FRAMEBUFFER, FB[j].f); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform2i(u.cell, X * GW, Y * GH); gl.uniform4f(u.tile, X * tw / sw, Y * th / sh, tw / sw, th / sh); gl.uniformMatrix3fv(u.R, false, mulT(cam, K)); gl.uniform3fv(u.T, mulV(cam, f.at.map((v, q) => v - eye[q]))); gl.uniform2fv(u.F0, F0); gl.uniform2f(u.full, W * F0[0] / F1[0], H * F0[1] / F1[1]); gl.uniform1f(u.big, ready); bind(ready ? f.big[0].tex : SMALL, 2); bind(ready ? f.big[k].tex : SMALL, 3); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); if (alpha < 1) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); } gl.bindVertexArray(quad); gl.useProgram(join.p); gl.uniform1i(join.u.A, 0); gl.uniform1i(join.u.B, 1); bind(FB[0].t, 0); bind(FB[1].t, 1); gl.uniform1f(join.u.k, part); gl.uniform1f(join.u.all, alpha); gl.uniform1f(join.u.veil, veil); gl.uniform1f(join.u.t, t); gl.uniform1f(join.u.enter, enter); gl.uniform3f(join.u.dark, 18 / 255, 6 / 255, 10 / 255); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const frame = (dt, t) => { if (dirty) { dirty = false; size(); } clock++; settle(dt); const b = section.getBoundingClientRect(); enter = clamp(b.top / innerHeight); const p = clamp(-b.top / Math.max(1, b.height - innerHeight)), was = soft; soft += (p - soft) * (1 - Math.exp(-dt * 5.5)); if (Math.abs(p - soft) < 2e-5) soft = p; still = Math.abs(soft - was) < dt * .004 ? still + dt : 0; calmDown += ((still > .25 ? 1 : 0) - calmDown) * (1 - Math.exp(-dt * (still ? 1.6 : 9)));
    px += (mx - px) * (1 - Math.exp(-dt * 2.6)); py += (my - py) * (1 - Math.exp(-dt * 2.6)); const rest = x => mix(x, Math.round(x), calmDown), veil = ease(.7, 0, b.top / innerHeight) * (1 - ease(.955, 1, soft)), turned = ease(.755, .835, soft), late = mix(turned, Math.round(turned), calmDown); on = clamp(on + (late > .75 ? dt / 2.8 : -dt / 1.2)); if (calm) on = late; asleep = dark && !veil; dark = !veil;
    lines.forEach(([e], i) => e.classList.toggle("on", soft >= SAY[i][0] && soft < SAY[i][1] && b.top < innerHeight * .35)); { const X = mx, Y = my; mx = px; my = py; if (late < 1) shoot(0, rest(walk(soft)), 1, veil, t, dt); if (late > 0) shoot(1, rest(dusk(soft)), late, veil, t, dt); else if (soft > .6) shots[1][0].big.forEach(need); mx = X; my = Y; }
    if (asleep) return; if (!calm) { const u = petal.u; gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(quad); gl.useProgram(petal.p); gl.uniform1f(u.t, t); gl.uniform1f(u.asp, W / H); gl.uniform1f(u.go, soft * 2.4); gl.uniform1f(u.veil, veil * .92); gl.uniform1f(u.dim, mix(1., .62, ease(.62, .85, soft))); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 20); }
    if (took.push(dt) > 80) { slow = took.splice(0).sort((a, b) => a - b)[48]; if (slow > .0225 && ratio > .72) { good = 0; if (++bad > 1) { bad = 0; drops++; ratio = Math.max(.7, ratio * .84); dirty = true; } } else { bad = 0; if (slow < .0178 && ratio < best && drops < 3 && ++good > 4) { good = 0; ratio = Math.min(best, ratio / .84); dirty = true; } } } };
  addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true }); new ResizeObserver(() => { dirty = true; }).observe(canvas); size(); canvas.addEventListener("webglcontextlost", () => { dead = true; });
  if (!canvas.isConnected) throw new Error("too late");
  section.classList.add("film"); frame(.016, 0); whileVisible(section, (dt, t) => dead ? false : frame(dt, t), () => { dead = true; plain?.(); });
  return { state: () => ({ soft, on, ratio, asleep, ready: all.filter(p => p.blob).length, of: all.length, pool: pool.length, sharp: seenSharp, ms: +(slow * 1000).toFixed(1) }) };
};

// The same evening as a simple drawing, for computers without 3D graphics. The mantap is drawn in code; the sky, sun and pool are a shader.
window.makeVara = function (section, canvas, lines, whileVisible, calm) {
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)); let seed = 23; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, R = (a, b) => a + rnd() * (b - a);
  const TW = 2048, TH = 820, K = 787, X = u => TW / 2 + u * K, Y = v => 700 - v * K; // one unit is the width of the mantap; v = 0 is the waterline
  const plate = () => { const c = document.createElement("canvas"); c.width = TW; c.height = TH; return [c, c.getContext("2d")]; };
  const [art, g] = plate(), [glow, e] = plate();
  const poly = (c, pts, fill) => { c.fillStyle = fill; c.beginPath(); pts.forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](X(a), Y(b))); c.closePath(); c.fill(); };
  const box = (c, u0, v0, u1, v1, fill) => { c.fillStyle = fill; c.fillRect(X(u0), Y(v1), X(u1) - X(u0), Y(v0) - Y(v1)); };
  const dot = (c, u, v, r, fill) => { c.fillStyle = fill; c.beginPath(); c.arc(X(u), Y(v), r, 0, TAU); c.fill(); };

  /* trees behind, low in the middle so the sun has somewhere to go */
  const tree = (u, h, w) => { for (let i = 0; i < 170; i++) { const a = R(0, TAU), q = Math.sqrt(rnd()), px = u + Math.cos(a) * q * w, py = h * .6 + Math.sin(a) * q * h * .48, up = (py / h); dot(g, px, py, R(3, 12), `hsl(${R(88, 128)} ${R(26, 42)}% ${10 + up * 17 + R(-3, 4)}%)`); } box(g, u - .004, 0, u + .004, h * .5, "#2a2018"); };
  for (let u = -1.32; u < 1.34; u += .07) { const edge = Math.abs(u) > .56; tree(u + R(-.02, .02), edge ? R(.13, .25) : R(.045, .06), edge ? R(.06, .09) : .06); }
  const palm = (u, h) => { g.strokeStyle = "#33281d"; g.lineWidth = 7; g.beginPath(); g.moveTo(X(u), Y(0)); g.quadraticCurveTo(X(u + .02), Y(h * .5), X(u + .008), Y(h)); g.stroke(); for (let i = 0; i < 13; i++) { const a = -.5 + i / 12 * 4.1, L = R(.085, .115), ex = Math.cos(a) * L, ey = Math.sin(a) * L * .7 - .03; for (let k = 0; k <= 1; k += .045) { const px = u + .008 + ex * k, py = h + (Math.sin(a) * L * .9) * k - .075 * k * k; g.strokeStyle = `hsl(100 32% ${15 + k * 9}%)`; g.lineWidth = 2; g.beginPath(); g.moveTo(X(px), Y(py)); g.lineTo(X(px + ex * .12), Y(py - .032 * (1 - k * .5))); g.stroke(); } } };
  palm(-.78, .36); palm(-.97, .29); palm(1.12, .33);

  /* stone edge of the pool */
  box(g, -1.31, -.002, 1.31, .014, "#8b8378"); box(g, -1.31, .011, 1.31, .016, "#c9bfae");

  const wood = "#2b1a19", tile = (v0, h0, v1, h1, rows) => {
    const top = Y(v1), bot = Y(v0), q = g.createLinearGradient(0, top, 0, bot); q.addColorStop(0, "#a34a30"); q.addColorStop(.6, "#bb5b3b"); q.addColorStop(1, "#cc7048"); poly(g, [[-h0, v0], [-h1, v1], [h1, v1], [h0, v0]], q);
    for (let r = 0; r < rows; r++) { const a = r / rows, b = (r + 1) / rows, va = v0 + (v1 - v0) * a, vb = v0 + (v1 - v0) * b, h = h0 + (h1 - h0) * a, n = Math.round(h * 2 * 74);
      for (let i = 0; i < n; i++) { const u = -h + (i + .5) / n * h * 2, s = 1 + ((h0 + (h1 - h0) * b) / h - 1), u2 = u * s; g.strokeStyle = `rgba(${rnd() < .5 ? "70,20,12" : "240,150,100"},${R(.1, .34)})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(X(u), Y(va)); g.lineTo(X(u2), Y(vb)); g.stroke(); }
      g.strokeStyle = "rgba(60,16,10,.42)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(-h), Y(va)); g.lineTo(X(h), Y(va)); g.stroke(); }
    g.lineCap = "round"; g.lineWidth = 7; g.strokeStyle = "#8e3b28"; g.beginPath(); g.moveTo(X(-h0), Y(v0)); g.lineTo(X(-h1), Y(v1)); g.lineTo(X(h1), Y(v1)); g.lineTo(X(h0), Y(v0)); g.stroke(); g.lineWidth = 2; g.strokeStyle = "#dd8a62"; g.stroke();
  };
  const fascia = (h, v0, v1, off = 0) => { box(g, off - h, v0, off + h, v1, "#8c3f45"); box(g, off - h, v1 - .005, off + h, v1, "#b9666a"); box(g, off - h, v0, off + h, v0 + .004, "#5a2228"); };
  /* garlands: strings of marigold with a bunch of flowers where they are tied */
  const garland = (u, v, w, len, n) => {
    for (let i = 0; i < n; i++) { const px = u + (i / (n - 1) - .5) * w, L = len * (i % 2 ? 1 : .84) * R(.95, 1.05), hue = [28, 40, 8, 34][i % 4]; for (let k = 0; k < L; k += .0052) dot(g, px + R(-.0006, .0006), v - k, 2.7, `hsl(${hue + R(-4, 4)} 94% ${R(44, 58)}%)`); dot(g, px, v - L - .004, 4.2, "#c21f2c"); }
    for (let i = 0; i < 34; i++) dot(g, u + R(-.6, .6) * w, v + R(-.008, .02), R(3, 6.5), ["#c4182c", "#e04848", "#f2e3d0", "#2f6b34", "#e88a2a", "#3f7d3a"][rnd() * 6 | 0]);
  };
  const rail = (u0, u1, v0, v1) => { g.strokeStyle = "#231616"; g.lineWidth = 3; for (const v of [v0, v1]) { g.beginPath(); g.moveTo(X(u0), Y(v)); g.lineTo(X(u1), Y(v)); g.stroke(); } g.lineWidth = 1.6; for (let u = u0; u <= u1; u += .0095) { g.beginPath(); g.moveTo(X(u), Y(v0)); g.lineTo(X(u), Y(v1)); g.stroke(); } };

  /* covered bridge to the shore */
  box(g, .48, .006, 1.0, .03, "#6d625a"); box(g, .48, .027, 1.0, .033, "#b8492c"); rail(.5, .98, .034, .068);
  for (const u of [.6, .73, .86, .98]) box(g, u - .006, .03, u + .006, .19, wood);
  fascia(.265, .186, .212, .735); for (const u of [.565, .665, .795, .92]) garland(u, .186, .055, .075, 6);
  /* the platform, its back columns, then the front ones */
  box(g, -.47, -.002, .47, .024, "#7c7168"); box(g, -.47, .02, .47, .034, "#b8492c"); box(g, -.47, .031, .47, .034, "#e0714a");
  for (const u of [-.33, -.15, .15, .33]) box(g, u - .006, .034, u + .006, .215, "#3a2423");
  rail(-.45, -.1, .036, .07); rail(.1, .45, .036, .07);
  for (let i = 0; i < 60; i++) { const s = i % 2 ? 1 : -1; dot(g, s * R(.11, .44), .036 + R(0, .014), R(2.5, 5.5), ["#2f6b34", "#3f7d3a", "#e88a2a", "#c4182c", "#f2c53a"][rnd() * 5 | 0]); }
  for (const u of [-.43, -.235, .235, .43]) { box(g, u - .012, .032, u + .012, .218, wood); box(g, u - .012, .032, u - .007, .218, "#5a3a34"); box(g, u - .017, .03, u + .017, .042, "#4a322c"); box(g, u - .02, .203, u + .02, .214, "#4a322c"); }
  for (const u of [-.38, -.29, -.18, .18, .29, .38]) garland(u, .212, .06, .088, 7); for (const u of [-.09, .09]) garland(u, .212, .04, .034, 5);
  fascia(.515, .21, .24); tile(.24, .525, .327, .3, 9);
  box(g, -.27, .322, .27, .352, "#24110f"); for (let u = -.26; u < .27; u += .02) box(g, u, .326, u + .004, .35, "#5a302a");
  fascia(.315, .35, .364); tile(.364, .322, .455, .1, 9); box(g, -.105, .451, .105, .461, "#7d3424"); for (const u of [-.103, 0, .103]) { dot(g, u, .465, 6, "#c98b4a"); poly(g, [[u - .004, .466], [u, .485], [u + .004, .466]], "#c98b4a"); }

  /* the stone elephants, garlanded */
  const elephant = (u, s, flip) => {
    g.save(); g.translate(X(u), Y(.024)); g.scale(flip ? -s : s, s); const stone = g.createLinearGradient(0, -78, 0, 0); stone.addColorStop(0, "#b9bcc2"); stone.addColorStop(1, "#6f737c");
    g.fillStyle = "#8d8a88"; g.fillRect(-50, -4, 104, 12); g.fillStyle = "#b3b0ac"; g.fillRect(-54, -7, 112, 5); g.fillStyle = "#63666e"; g.fillRect(-14, -34, 13, 28); g.fillRect(30, -34, 13, 28);
    g.fillStyle = stone; g.beginPath(); g.moveTo(-26, -58); g.bezierCurveTo(-14, -76, 26, -76, 41, -58); g.bezierCurveTo(50, -46, 49, -20, 46, -6); g.lineTo(31, -6); g.lineTo(28, -25); g.quadraticCurveTo(8, -20, -9, -25); g.lineTo(-12, -6); g.lineTo(-27, -6); g.bezierCurveTo(-29, -24, -34, -40, -26, -58); g.fill();
    g.beginPath(); g.ellipse(-31, -58, 17, 19, .2, 0, TAU); g.fill(); g.strokeStyle = "#a3a7ae"; g.lineCap = "round"; g.lineWidth = 9; g.beginPath(); g.moveTo(-43, -54); g.bezierCurveTo(-54, -38, -48, -24, -52, -15); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(-51, -20); g.quadraticCurveTo(-54, -9, -62, -14); g.stroke();
    g.strokeStyle = "#ece6da"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-41, -44); g.quadraticCurveTo(-48, -36, -57, -40); g.stroke(); g.fillStyle = "#8b8f98"; g.beginPath(); g.moveTo(-26, -70); g.bezierCurveTo(-8, -76, -5, -52, -17, -39); g.bezierCurveTo(-26, -44, -30, -56, -26, -70); g.fill(); g.fillStyle = "#2b2c30"; g.beginPath(); g.arc(-38, -61, 1.9, 0, TAU); g.fill();
    g.fillStyle = "#8a2030"; g.beginPath(); g.moveTo(-2, -70); g.quadraticCurveTo(12, -74, 25, -69); g.lineTo(27, -42); g.quadraticCurveTo(12, -37, -3, -42); g.fill(); g.strokeStyle = "#e6a83a"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#d1262f"; for (let k = 0; k < 15; k++) { const a = k / 14; g.beginPath(); g.arc(-15 - 12 * Math.sin(a * 3.1), -72 + a * 46, 3.1, 0, TAU); g.fill(); } g.restore();
  };
  elephant(.67, .86, false); elephant(-.6, .86, true);

  /* everything that lights up after dark */
  e.fillStyle = "#000"; e.fillRect(0, 0, TW, TH); e.globalCompositeOperation = "lighter";
  const lamp = (u, v, r, c = "255,170,80", k = 1) => { const q = e.createRadialGradient(X(u), Y(v), 0, X(u), Y(v), r); q.addColorStop(0, `rgba(${c},${k})`); q.addColorStop(.25, `rgba(${c},${k * .32})`); q.addColorStop(1, `rgba(${c},0)`); e.fillStyle = q; e.fillRect(X(u) - r, Y(v) - r, r * 2, r * 2); };
  const bulb = (u, v) => { lamp(u, v, 13, "255,176,90", .75); lamp(u, v, 3.4, "255,240,205", 1); };
  for (let u = -.51; u <= .512; u += .0232) bulb(u, .206); for (let u = -.31; u <= .312; u += .0232) bulb(u, .347); for (let u = .49; u < 1; u += .0232) bulb(u, .182);
  for (const s of [-1, 1]) { for (let k = 0; k <= 1; k += .085) { bulb(s * (.525 - .225 * k), .243 + .084 * k); bulb(s * (.322 - .222 * k), .367 + .088 * k); } }
  for (const u of [-.43, -.235, .235, .43, .6, .73, .86]) lamp(u, .05, 105, "255,140,60", .5); for (const u of [-.35, -.18, .18, .35]) lamp(u, .16, 190, "255,130,50", .42); lamp(0, .185, 230, "255,160,70", .5);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; bulb(Math.cos(a) * .036, .182 + Math.sin(a) * .008 - (i % 3) * .008); } for (const u of [-.6, .67]) lamp(u, .05, 80, "255,190,120", .4);
  for (let i = 0; i < 40; i++) { const u = (i % 2 ? 1 : -1) * R(.62, 1.28); lamp(u, R(.03, .17), R(6, 11), "255,190,110", .75); }

  /* lily pads and a branch, close to the viewer */
  const near = document.createElement("canvas"), n = near.getContext("2d");
  const foreground = (w, h) => {
    seed = 77; near.width = w; near.height = h; const s = clamp(Math.min(w, h * 1.4) / 900, .45, 1.2);
    const pad = (px, py, r, a) => { n.save(); n.translate(px, py); n.scale(1, .34); const q = n.createRadialGradient(0, 0, 2, 0, 0, r); q.addColorStop(0, "#8fb56a"); q.addColorStop(.85, "#4f8a4c"); q.addColorStop(1, "#7a5a42"); n.fillStyle = q; n.beginPath(); n.moveTo(0, 0); n.arc(0, 0, r, a, a + TAU - .42); n.fill(); n.strokeStyle = "rgba(220,240,190,.25)"; n.lineWidth = 1.6; for (let i = 1; i < 11; i++) { const b = a + i * .54; n.beginPath(); n.moveTo(0, 0); n.lineTo(Math.cos(b) * r * .9, Math.sin(b) * r * .9); n.stroke(); } n.restore(); };
    const lotus = (px, py, r) => { for (const [k, c, m] of [[1, "#d8638c", 7], [.78, "#f092b0", 6], [.52, "#fbd0dc", 5]]) for (let i = 0; i < m; i++) { const a = (i / (m - 1) - .5) * 2.5 * (k + .1); n.save(); n.translate(px, py); n.rotate(a); n.fillStyle = c; n.beginPath(); n.moveTo(0, 0); n.quadraticCurveTo(-r * .34, -r * .5 * k, 0, -r * k); n.quadraticCurveTo(r * .34, -r * .5 * k, 0, 0); n.fill(); n.restore(); } };
    for (const side of [0, 1]) for (let i = 0; i < 15; i++) { const d = rnd() ** 1.3 * w * (w < 760 ? .3 : .27), px = side ? w - d : d, py = h - R(8, 130) * s * (1 - d / w * 1.6), r = R(34, 74) * s; pad(px, py, r, R(0, 6)); if (i % 5 === 2) lotus(px, py + 4, r * .62); }
  };

  const gl = canvas.getContext("webgl", { antialias: false, alpha: false }); if (!gl) throw new Error("no webgl");
  const make = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; };
  const prog = gl.createProgram(); gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 a; void main(){gl_Position=vec4(a,0.,1.);}")); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `precision highp float;
    uniform vec2 res; uniform float t, p, unit, hz; uniform sampler2D art, lit, fg;
    float h1(vec2 q){ q=fract(q*vec2(123.34,456.21)); q+=dot(q,q+45.32); return fract(q.x*q.y); }
    float ns(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 q){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*ns(q); q=q*2.03+7.1; a*=.5; } return s; }
    vec3 key(vec3 a, vec3 b, vec3 c, vec3 d){ return p<.36?mix(a,b,smoothstep(0.,.36,p)):p<.62?mix(b,c,smoothstep(.36,.62,p)):mix(c,d,smoothstep(.62,.9,p)); }
    void main(){
      vec2 q=(gl_FragCoord.xy-vec2(.5*res.x,hz*res.y))/unit; float up=(1.-hz)*res.y/unit, water=step(q.y,0.), deep=max(-q.y,0.);
      float night=smoothstep(.62,.88,p); vec2 s=vec2(q.x,abs(q.y));
      if(water>.5){ float z=1./(deep+.05), k=smoothstep(0.,.12,deep); vec2 w=vec2(q.x*z*.9,z*1.7);
        float a=ns(w*vec2(1.1,3.)+vec2(t*.25,t*.9))-.5, b=ns(w*vec2(3.1,7.)+vec2(-t*.4,t*1.6))-.5;
        s.x+=(a*.05+b*.024)*(.25+k); s.y+=(a*.09+b*.05)*(.12+k)*(.4+deep*2.2); s.y=abs(s.y); }
      float v=clamp(s.y/up,0.,1.);
      vec3 top=key(vec3(.36,.55,.69),vec3(.31,.33,.56),vec3(.12,.09,.27),vec3(.016,.018,.06)), mid=key(vec3(.95,.78,.56),vec3(.92,.5,.36),vec3(.55,.19,.33),vec3(.05,.04,.13)), low=key(vec3(1.,.74,.38),vec3(1.,.6,.24),vec3(.98,.38,.16),vec3(.17,.08,.17));
      vec3 c=mix(low,mid,smoothstep(0.,.42,v)); c=mix(c,top,smoothstep(.34,1.,v));
      float sy=mix(.6,-.075,smoothstep(0.,.66,p)), d=length(s-vec2(0.,sy)), day=1.-smoothstep(.6,.76,p);      /* the sun comes down through the open mantap */
      float cl=fbm(vec2(s.x*1.5+t*.012,s.y*6.5+3.)); cl=smoothstep(.46,.82,cl)*smoothstep(.02,.2,s.y)*(1.-.5*v);
      vec3 lit1=mix(low*1.12,vec3(1.,.55,.45)*(1.-.75*night),.35); c=mix(c,mix(top*.8,lit1,exp(-d*1.5)*.85+.12),cl*(.75-.45*night));
      c+=vec3(1.,.55,.2)*(exp(-d*3.2)*.5+exp(-d*11.)*.5)*day; c=mix(c,vec3(1.,.93,.72)*1.25,smoothstep(.0555,.051,d)*day);
      if(night>0.){ vec2 g=floor(s*62.), f=fract(s*62.)-.5; float r=h1(g); if(r>.955) c+=vec3(1.,.93,.85)*night*smoothstep(.16,.0,length(f+(vec2(h1(g+3.),h1(g+9.))-.5)*.6))*(.45+.55*sin(t*(1.+r*2.)+r*90.))*smoothstep(.2,.6,v)*(1.-cl); }
      vec2 uv=vec2(.5+s.x*${(K / TW).toFixed(5)},${(1 - 700 / TH).toFixed(5)}+s.y*${(K / TH).toFixed(5)});
      if(uv.x>0.&&uv.x<1.&&uv.y<1.){ vec4 a=texture2D(art,uv); vec3 amb=key(vec3(1.02,.92,.8),vec3(.74,.52,.44),vec3(.3,.19,.27),vec3(.2,.15,.23)); float wrap=exp(-d*4.5)*day*.3;
        c=mix(c,a.rgb/max(a.a,.01)*(amb+vec3(1.,.45,.15)*wrap),a.a); float on=smoothstep(.56,.8,p+.03*sin(s.x*40.)); c+=texture2D(lit,uv).rgb*1.6*on*(.94+.06*sin(t*3.+s.x*9.)); }
      if(water>.5){ vec3 pool=key(vec3(.13,.47,.5),vec3(.12,.3,.38),vec3(.08,.08,.2),vec3(.012,.018,.05)); float f=.2+.42*smoothstep(0.,.55,deep); c=mix(c*vec3(.86,.9,.9),pool,f*(1.-.45*night)); c*=1.-.25*smoothstep(.004,.0,deep); }
      vec4 fr=texture2D(fg,gl_FragCoord.xy/res+vec2(0.,.0018*sin(t*.8+gl_FragCoord.x/res.x*7.))); vec3 fa=key(vec3(.82,.76,.66),vec3(.52,.38,.36),vec3(.2,.14,.22),vec3(.09,.075,.13)); c=mix(c,fr.rgb/max(fr.a,.01)*fa,fr.a);
      c+=(h1(gl_FragCoord.xy+fract(t))-.5)*.016; gl_FragColor=vec4(c,1.);
    }`)); gl.linkProgram(prog); gl.useProgram(prog);
  const U = k => gl.getUniformLocation(prog, k), u = Object.fromEntries(["res", "t", "p", "unit", "hz", "art", "lit", "fg"].map(k => [k, U(k)]));
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(gl.getAttribLocation(prog, "a")); gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const load = (i, c, fresh = true) => { gl.activeTexture(gl.TEXTURE0 + i); if (fresh) { gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  load(0, art); load(1, glow); gl.uniform1i(u.art, 0); gl.uniform1i(u.lit, 1); gl.uniform1i(u.fg, 2);

  let W, H, ratio = Math.min(devicePixelRatio || 1, 1.5), first = true, slow = 0, soft = -1;
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return; canvas.width = W * ratio; canvas.height = H * ratio; gl.viewport(0, 0, canvas.width, canvas.height);
    foreground(canvas.width, canvas.height); load(2, near, first); first = false;
    gl.uniform2f(u.res, canvas.width, canvas.height); gl.uniform1f(u.unit, Math.max(W * .39, Math.min(W * .94, H * .72)) * ratio); gl.uniform1f(u.hz, W < H ? .34 : .3);
  };
  size(); new ResizeObserver(size).observe(canvas);
  const place = () => clamp(-section.getBoundingClientRect().top / (section.offsetHeight - innerHeight), 0, 1);
  whileVisible(section, (dt, t) => {
    const want = place(); soft = soft < 0 || calm ? want : soft + (want - soft) * Math.min(1, dt * 7);
    lines.forEach(([node, a, b]) => node.classList.toggle("on", soft >= a && soft < b)); section.classList.toggle("dusk", soft > .4); section.style.setProperty("--dark", Math.max(clamp((soft - .94) / .06, 0, 1), clamp(section.getBoundingClientRect().top / innerHeight / .6, 0, 1)).toFixed(3));
    gl.uniform1f(u.t, calm ? 4 : t % 1000); gl.uniform1f(u.p, soft); gl.drawArrays(gl.TRIANGLES, 0, 3);
    slow = slow * .95 + dt * .05; if (slow > .03 && ratio > .7) { ratio = Math.max(.7, ratio * .8); slow = 0; size(); }
  });
};
