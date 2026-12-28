// Sunset at Vara, The Pavilion. The mantap is drawn in code; the sky, sun and pool are a shader.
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
