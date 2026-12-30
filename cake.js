// The cake page. The cake is a set of very detailed pictures (one lit by the room, one with the party lights, one lit by the candles)
// that are mixed live, so the light flickers. The flames, smoke, confetti and the fire that takes the page are drawn on top.
// Everything is prepared before she can press the button, so nothing has to be built while the page burns.
window.makeCake = async function ({ canvas, calm = false, grown = false, places, came }) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL 2 is not available");
  const S = window.CAKE, TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rand = (a, b) => a + Math.random() * (b - a), ease = t => t * t * (3 - 2 * t), step = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));

  /* ---- shaders ---- */
  const FULL = `#version 300 es
    layout(location=0) in vec2 a; out vec2 v; void main(){ v=vec2(a.x*.5+.5,.5-a.y*.5); gl_Position=vec4(a,0.,1.); }`, HEAD = `#version 300 es
    precision highp float; precision highp sampler2D; out vec4 o; `;
  const SRC = {
    room: [FULL, HEAD + `in vec2 v; uniform sampler2D A,B,C,D,P,N; uniform vec4 rect,crop; uniform vec2 look; uniform float t,lamp,fire,turn;
      vec3 dec(vec3 c){ vec3 y=pow(c,vec3(2.4)); return y/(1.003-y); }
      vec3 cv(vec3 x){ return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); }
      vec3 film(vec3 x){ float p=max(x.r,max(x.g,x.b))+1e-5, f=(p*(2.51*p+.03))/(p*(2.43*p+.59)+.14); vec3 b=x/p*f; b+=(f-b)*clamp((p-.8)/5.,0.,.55); return clamp(cv(x)*.45+b*.55,0.,1.); }
      void main(){ vec2 uv=rect.xy+v*rect.zw, q=uv; for(int i=0;i<3;i++){ q=uv-look*(texture(D,q).r-.5); }
        vec3 a=dec(texture(A,q).rgb), b=dec(texture(B,q).rgb), c=dec(texture(C,q).rgb), glow=vec3(0.); vec2 k=(q-crop.xy)/crop.zw;
        if(turn>0.&&k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.){ vec2 e=min(k,1.-k); vec2 g=vec2(k.x,clamp(k.y,.004,.996)/3.); vec3 a2=dec(texture(P,g).rgb), b2=dec(texture(P,g+vec2(0.,1./3.)).rgb), c2=dec(texture(P,g+vec2(0.,2./3.)).rgb);
          float n=texture(N,k*vec2(.55,.42)).r*.75+(1.-k.y)*.25, m=turn*1.3-.15, w=smoothstep(n+.05,n-.05,1.-m)*smoothstep(0.,.06,e.x)*smoothstep(0.,.06,e.y); float ch=smoothstep(.01,.12,length(a-a2)+length(b-b2)*.5);
          glow=vec3(2.6,1.35,.35)*exp(-abs(n-1.+m)*26.)*ch*step(turn,.999); a=mix(a,a2,w); b=mix(b,b2,w); c=mix(c,c2,w); }
        float f2=texture(N,vec2(t*.33,.4)).b; vec3 w=.8+.34*sin(t*vec3(.83,1.07,.61)+vec3(0.,2.1,4.2))*sin(t*vec3(.31,.23,.41)+1.); b*=w*lamp; vec3 L=a+b.r*vec3(1.,.52,.17)+b.g*vec3(1.,.62,.27)+b.b*vec3(1.,.44,.14)+c*fire*(.82+.36*f2)+glow;
        vec2 z=v-.5; L*=1.-.55*dot(z,z); vec3 x=film(L); x=mix(x*12.92,1.055*pow(max(x,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,x));
        float h=fract(sin(dot(gl_FragCoord.xy+fract(t)*61.,vec2(12.9898,78.233)))*43758.5453); o=vec4(x+(h-.5)*.016,1.); }`],
    flame: [`#version 300 es
      layout(location=0) in vec2 a; layout(location=1) in vec4 i; layout(location=2) in vec4 j; uniform vec4 rect; uniform vec2 look; uniform float asp; out vec2 q; flat out vec4 w;
      void main(){ vec2 b=(i.xy+look*i.w-rect.xy)/rect.zw; float h=i.z/rect.w; q=vec2(a.x*1.2,a.y*1.2+.6); w=j; vec2 s=b+vec2(q.x*h/asp,-q.y*h); gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }`, HEAD + `in vec2 q; flat in vec4 w; uniform sampler2D N; uniform float t,puff,live,quit;
      void main(){ float on=live*(1.-quit*smoothstep(.42+.46*w.w,.52+.46*w.w,puff)); if(on<=.002) discard; float y=q.y,u=max(y,0.),s=w.z,lean=puff;
        float n1=texture(N,vec2(w.y*.37+t*.05,u*.1-t*.23)).r-.5, n2=texture(N,vec2(w.y*.71-t*.03,u*.22-t*.52)).g-.5; float x=q.x-(n1*.75+n2*.3)*u*(.25+u*.5)-lean*(.85*u+.55*u*u)*(1.+n2);
        float tip=(1.-lean*.4)*(.95+.3*n1)*mix(.4,1.,on),k=u/tip, W=.29*pow(k+.012,.44)*pow(max(0.,1.-k),.74)+.0001, e=abs(x)/W;
        float body=smoothstep(1.05+s,.3-s*.25,e)*smoothstep(-.02-s*.15,.05+s*.12,y)*smoothstep(1.,.84-s*.2,k); vec3 c=mix(vec3(1.4,.44,.05),vec3(2.5,1.9,1.1),smoothstep(.12,.95,body*(1.14-.5*k))); c=mix(c,vec3(.2,.34,1.05),smoothstep(.17,.0,y)*.8*(1.-s));
        c*=body*(1.-.55*exp(-(x*x*420.+(y-.09)*(y-.09)*160.))*(1.-s)); float d=length(vec2(x*1.1,(y-.4)*.78)); c+=vec3(1.,.46,.13)*(exp(-d*4.6)*.4+exp(-d*2.2)*.1)*smoothstep(1.2,.6,abs(q.x))*smoothstep(-.6,-.2,y)*smoothstep(1.8,1.2,y);
        o=vec4(1.-exp(-c*on*(1.+.3*n1)*1.1),0.); }`],
    smoke: [`#version 300 es
      layout(location=0) in vec2 a; uniform vec4 rect; uniform vec2 at; uniform float asp; out vec2 q; uniform float size; void main(){ vec2 b=(at-rect.xy)/rect.zw; q=vec2(a.x,a.y*.5+.5); vec2 s=b+vec2(q.x*.17/asp,-q.y*.5)*size; gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,0.,1.); }`, HEAD + `in vec2 q; uniform sampler2D N; uniform float age,seed,size;
      void main(){ float y=q.y, up=age*.34; vec2 z=texture(N,vec2(seed,y*.5-age*.13)).rg-.5, z2=texture(N,vec2(seed+.4,y*1.4-age*.27)).ba-.5; float c1=z.x*1.5*y+z2.x*.5*y+.12*y, c2=z.y*1.7*y+z2.y*.6*y+.1*y, w=.018+.05*y+.17*y*y;
        float d=exp(-pow((q.x-c1)/w,2.))+.7*exp(-pow((q.x-c2)/(w*1.4),2.)); d*=smoothstep(up,up-.3,y)*smoothstep(0.,.03,y)*pow(1.-y,1.3)*exp(-age*.5)*smoothstep(0.,.25,age); o=vec4(vec3(.5,.47,.52)*d*.5*size,0.); }`],
    dust: [`#version 300 es
      layout(location=0) in vec4 s; uniform vec4 rect,crop; uniform vec2 look; uniform float t,tau,dpr,H; out vec4 c;
      void main(){ vec2 p; float z,l; if(tau>=0.){ float k=clamp((tau-s.w*1.1)/(.7+s.z*1.3),0.,1.); vec2 b=crop.xy+crop.zw*(vec2(.52,.3)+s.xy*vec2(.44,.62)); p=b+vec2((s.x-.45)*.07*k+.008*sin(k*8.+s.z*30.),(-.17*(.35+s.z)*k+.07*k*k)); l=sin(3.1416*k)*(.55+.45*sin(tau*21.+s.w*40.)); z=(1.6+4.6*s.z*s.z)*(1.-.5*k); c=vec4(1.5,.95,.35,1.)*l; }
        else { float d=.3+s.z; p=fract(s.xy+vec2(.0035*t*(s.w-.4)+.012*sin(t*.23+s.w*40.),-.006*t*d)); p=rect.xy+rect.zw*(p*1.1-.05)+look*(s.z-.4)*.8; l=.5+.5*sin(t*(.5+s.w)+s.x*50.); z=2.+9.*pow(s.z,4.); c=vec4(1.,.62,.26,1.)*(.05+.2*l)*(1.1-s.z*.72); }
        vec2 q=(p-rect.xy)/rect.zw; gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.); gl_PointSize=z*dpr*H/760.; }`, HEAD + `in vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; o=vec4(c.rgb*smoothstep(1.,.15,d),0.); }`],
    paper: [`#version 300 es
      layout(location=0) in vec2 a; layout(location=1) in vec4 s; layout(location=2) in vec4 r; uniform float tau,asp; out vec2 q; flat out vec4 c;
      void main(){ float side=s.x<.5?-1.:1., t=max(0.,tau-s.y*s.y*.45), k=2.3, e=(1.-exp(-k*t))/k, g=mix(.62,1.4,s.z), v=mix(1.5,3.5,sqrt(s.w)), z=mix(.7,1.5,r.w*r.w);
        vec2 p=vec2(side*(asp*.5+.03),-.36)+vec2(-side*cos(g),sin(g))*v*e*vec2(min(1.25,asp*.62),1.)-vec2(0.,mix(.17,.33,r.x)*z*(t-e)); p.x+=.03*sin(t*mix(1.4,3.4,r.y)+r.z*6.28)*smoothstep(.4,1.4,t);
        float w1=t*mix(3.,9.,r.w)+r.x*9., w2=t*mix(1.5,6.,r.y)+s.y*20.; vec3 X=vec3(cos(w2),sin(w2)*cos(w1),sin(w2)*sin(w1)), Y=vec3(-sin(w2),cos(w2)*cos(w1),cos(w2)*sin(w1)), n=cross(X,Y); bool dot_=r.z>.72; float m=mix(.0052,.0088,r.z*1.3)*z; p+=(X.xy*a.x+Y.xy*a.y*(dot_?1.:.55))*m; q=dot_?a:a*.5;
        int i=int(r.z*31.)%6; vec3 b=i==0?vec3(1.,.66,.24):i==1?vec3(.86,.12,.27):i==2?vec3(1.,.68,.64):i==3?vec3(1.,.93,.8):i==4?vec3(1.,.78,.4):vec3(.62,.04,.17); float d=.3+.75*abs(dot(n,vec3(-.38,.62,.68))), h=pow(abs(dot(n,normalize(vec3(-.2,.5,1.)))),30.)*(i==0||i==4||i==1?1.5:.35); c=vec4(b*d+h*mix(b,vec3(1.),.4),step(.001,t)*smoothstep(8.5,7.,tau)); gl_Position=vec4(p.x*2./asp,p.y*2.,0.,1.); }`, HEAD + `in vec2 q; flat in vec4 c; void main(){ float l=length(q), w=fwidth(l)+1e-4; float k=c.a*smoothstep(1.,1.-w*1.5,l); o=vec4(min(c.rgb,vec3(1.))*k,k); }`],
    words: [`#version 300 es
      layout(location=0) in vec2 a; uniform vec4 at; uniform vec2 view; uniform float part; out vec2 q; out float r; void main(){ vec2 z=vec2(a.x*.5+.5,.5-a.y*.5); r=z.y; q=vec2(z.x,(z.y+part)*.5); vec2 p=(at.xy+z*at.zw)/view; gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.); }`, HEAD + `in vec2 q; in float r; uniform sampler2D T; uniform float show; void main(){ o=texture(T,q)*show; }`],
    burn: [FULL, HEAD + `uniform sampler2D page,N; uniform vec2 view,w0,w1; uniform float unit,r,t,heat,dpr; uniform int many;
      float reach(vec2 a){ float l=length(a)+1e-4; return l*(1.-.26*a.x/l-.1*a.y/l); }   /* her breath blows it to the right */
      float field(vec2 p){ float k=.1+smoothstep(0.,.6,r); return min(reach(p-w0)+.07,reach(p-w1))+((texture(N,p*.31).r-.5)*.62+(texture(N,p*1.1+.3).r-.5)*.2)*k+(texture(N,p*3.7).r-.5)*.045; }
      void main(){
        vec2 c=gl_FragCoord.xy/dpr, p=c/unit; float s=field(p)-r; vec2 g=vec2(dFdx(s),dFdy(s))*dpr*unit; g/=max(length(g),.35); float tall=heat*(.05+.13*smoothstep(.02,.5,r));
        vec3 col=vec3(0.); float a=0., flick=.82+.18*sin(t*13.+texture(N,p*.5+t*.2).r*9.);
        if(s>-.004){ vec2 q=c-g*unit*.03*exp(-max(s,0.)*22.); col=texture(page,q/view).rgb; a=smoothstep(-.0035,.0,s);
          if(s<.55){ float near=exp(-max(s,0.)*7.5)*heat*smoothstep(.55,.4,s); vec4 z=texture(N,p*vec2(9.,3.1)); float fibre=.55+.9*z.r*(texture(N,p*vec2(4.,13.)+.4).r), b=texture(N,p*7.+vec2(0.,t*.03)).r;
            col+=vec3(.62,.25,.07)*fibre*near*flick+col*near*1.1; col=mix(col,vec3(.13,.05,.02)*fibre,smoothstep(.13,.035,s)*.88); col=mix(col,vec3(.012,.008,.008)+.03*z.g,smoothstep(.055,.014,s));
            col+=vec3(1.,.22,.03)*smoothstep(.56,.7,b)*smoothstep(.05,.0,s)*1.1*flick; col+=vec3(2.6,.95,.22)*exp(-max(s,0.)/.0055)*(.65+.7*texture(N,p*6.+t*.35).r); } }
        float shade=(1.-a)*.55*exp(min(s,0.)/.035); vec3 fire=vec3(0.);
        if(abs(s)<tall*1.75+.05){ float f=0., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.99,78.23)))*43758.5); for(int i=0;i<many;i++){ float h=(float(i)+j)/float(many); vec2 e=vec2((texture(N,vec2(p.x*1.3+t*.13,p.y*1.1-t*.62)).r-.5)*.16*h+.03*h,h*tall);
            float d=field(p-e)-r; if(abs(d)<.026) f+=smoothstep(.026,.0,abs(d))*(1.-h)*smoothstep(.2+.42*h,.72,texture(N,vec2(p.x*2.6,p.y*1.5-t*.95)).r+.3*(1.-h)); } f=clamp(f*5./float(many),0.,1.25); fire=vec3(1.5*f,.8*f*f,.32*f*f*f*f); }
        fire+=vec3(1.,.36,.08)*exp(-abs(s)*13.)*.16*heat*flick; o=vec4(col*a+fire,max(max(a,shade),min(1.,max(fire.r,fire.g)*.6))); }`],
    copy: [FULL, HEAD + `in vec2 v; uniform sampler2D T; void main(){ o=texture(T,vec2(v.x,1.-v.y)); }`],
    spark: [`#version 300 es
      layout(location=0) in vec4 a; uniform vec2 view; uniform float dpr; out float l; void main(){ l=a.w; gl_Position=vec4(a.xy/view*2.-1.,0.,1.); gl_PointSize=a.z*dpr; }`, HEAD + `in float l; void main(){ float d=length(gl_PointCoord-.5)*2.,k=smoothstep(1.,.0,d); k*=k; o=vec4(vec3(1.6,.35+.6*l,.06+.3*l*l)*k*l,0.); }`]
  };
  const par = gl.getExtension("KHR_parallel_shader_compile"), prog = {};
  for (const [n, [vs, fs]] of Object.entries(SRC)) { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].map(([k, s]) => { const h = gl.createShader(k); gl.shaderSource(h, s.trim()); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); prog[n] = { p, hs, u: {} }; }
  const pause = () => new Promise(r => setTimeout(r, 16));

  /* ---- pictures ---- */
  let set = null; const sets = {}, noise = new Float32Array(256 * 256), N = 256;
  const tex = (min, wrap = gl.CLAMP_TO_EDGE) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  const early = window.SOON || {}, fetchPic = async (u, more = 3) => { try { const soon = early[u]; delete early[u]; const r = await (soon || fetch(u)); if (!r.ok) throw new Error(u + " " + r.status); return await createImageBitmap(await r.blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" }); } catch (e) { if (!more) throw e; await new Promise(r => setTimeout(r, 500)); return fetchPic(u, more - 1); } };      /* a picture that breaks off on its way is asked for again */
  const loadSet = name => sets[name] ??= (async () => {
    const d = S[name], pics = await Promise.all(["room", "bulbs", "flame", "depth", "turn"].map(k => fetchPic(`scenes/cake-${name}-${k}.avif?v=${S.v}`))), out = { ...d }; came?.();
    for (const [i, k] of ["A", "B", "C", "D", "P"].entries()) { await pause(); const mip = i < 3; out[k] = tex(mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pics[i]); if (mip) gl.generateMipmap(gl.TEXTURE_2D); pics[i].close(); }
    const f = d.flames, lo = Math.min(...f.map(q => q.x)), hi = Math.max(...f.map(q => q.x)); out.count = f.length; out.vao = gl.createVertexArray(); gl.bindVertexArray(out.vao); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f.flatMap((q, i) => [q.x, q.y, q.h, q.p, q.k, i * 1.37 + .3, 0, step(lo, hi, q.x)])), gl.STATIC_DRAW); for (const [l, n, o] of [[1, 4, 0], [2, 4, 16]]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
    out.wick = f; return out;
  })();

  /* the same soft noise is kept here too, so sparks can be born exactly on the burning edge */
  const px = new Uint8Array(N * N * 4), layer = (freqs, c) => { const v = c ? new Float32Array(N * N) : noise; for (const [f, amp] of freqs) { const g = Float32Array.from({ length: f * f }, Math.random); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * f, w = y / N * f, i = u | 0, j = w | 0, a = ease(u - i), b = ease(w - j), i1 = (i + 1) % f, j1 = (j + 1) % f; v[y * N + x] += amp * ((g[j * f + i] * (1 - a) + g[j * f + i1] * a) * (1 - b) + (g[j1 * f + i] * (1 - a) + g[j1 * f + i1] * a) * b); } } for (let i = 0; i < N * N; i++) px[i * 4 + c] = clamp(v[i] * 255, 0, 255); };
  for (let c = 0; c < 4; c++) { layer([[4, .5], [8, .27], [16, .14], [32, .09]], c); await pause(); }

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vao = (buf, n) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, n, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); return v; };
  const seeds = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, seeds); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: 4 * 340 }, Math.random), gl.STATIC_DRAW);
  const MAX = 460, dots = gl.createBuffer(), D = new Float32Array(MAX * 4); gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferData(gl.ARRAY_BUFFER, D.byteLength, gl.DYNAMIC_DRAW);
  const PIECES = 230, bits = gl.createBuffer(), VC = gl.createVertexArray(); gl.bindVertexArray(VC); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bits); gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: PIECES * 8 }, Math.random), gl.STATIC_DRAW); for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); } gl.bindVertexArray(null);
  const VQ = vao(quad, 2), VS = vao(seeds, 4), VD = vao(dots, 4), TN = tex(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
  const TW = tex(gl.LINEAR), TF = tex(gl.LINEAR), FB = gl.createFramebuffer(), TF2 = tex(gl.LINEAR), FB2 = gl.createFramebuffer(), ink = document.createElement("canvas"), ix = ink.getContext("2d", { willReadFrequently: true });

  let W = 0, H = 0, dpr = 1, best = Math.min(devicePixelRatio || 1, 1.5), low = 1, lowBest = best, bw = 1, bh = 1, /* the page burns at its own, softer size, so the still cake can stay sharp */ rect = [0, 0, 1, 1], word = [[0, 0, 1, 1], [0, 0, 1, 1]];
  const name = () => canvas.clientWidth / canvas.clientHeight < .85 ? "tall" : "wide";
  const [first] = await Promise.all([loadSet(name()), (async () => { for (const q of Object.values(prog)) while (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) await pause(); })()]); set = first;
  for (const [n, q] of Object.entries(prog)) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(n + ": " + q.hs.map(h => gl.getShaderInfoLog(h)).join("") + gl.getProgramInfoLog(q.p)); for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const u = gl.getActiveUniform(q.p, i).name; q.u[u] = gl.getUniformLocation(q.p, u); } await pause(); }

  /* ---- fitting the picture to her screen: the cake always stays whole, the words get the quiet side ---- */
  const fit = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(best, Math.sqrt(2.7e6 / (W * H))); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); low = Math.min(lowBest, dpr); bw = Math.round(W * low); bh = Math.round(H * low);
    const A = set.w / set.h, a = W / H, fx = Math.min(1, a / A), fy = Math.min(1, A / a); rect = [clamp(set.cx - set.at * fx, 0, 1 - fx), (1 - fy) * set.cy, fx, fy];
    for (const [x, f] of [[TF, FB], [TF2, FB2]]) { gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); } gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    wick = set.wick.map(q => { const x = (q.x - rect[0]) / rect[2] * W, y = (q.y - rect[1]) / rect[3] * H - q.h / rect[3] * H * .1; return [x, y]; }); U = Math.min(W, H); far = Math.hypot(Math.max(wick[0][0], W - wick[0][0]), Math.max(wick[0][1], H - wick[0][1])) / U * 1.18; foot = wick.map(([x, y]) => [x / U, (H - y) / U]);
  };
  let wick = [], U = 1, far = 1, foot = [];

  /* the words burn with the page, so they are painted into it. Both lines are drawn once, long before they are needed. */
  const letterpress = () => {
    const box = places(); if (!box) return; const L = Math.max(...box.map(b => b.w)) + 24, T = Math.max(...box.map(b => b.h)) + 24; ink.width = Math.ceil(L * dpr); ink.height = Math.ceil(T * dpr) * 2; const h2 = ink.height / 2;
    box.forEach((b, i) => { ix.setTransform(dpr, 0, 0, dpr, 0, h2 * i); for (const w of b.words) { ix.font = w.font; ix.fillStyle = w.color; if ("letterSpacing" in ix) ix.letterSpacing = w.spacing; const k = ix.measureText(w.text); ix.fillText(w.text, w.x - b.x + 12, w.y - b.y + 12 + (w.h + k.fontBoundingBoxAscent - k.fontBoundingBoxDescent) / 2); } word[i] = [b.x - 12, b.y - 12, ink.width / dpr, h2 / dpr]; });
    gl.bindTexture(gl.TEXTURE_2D, TW); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ink); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  };

  /* ---- drawing ---- */
  let cur = null; const use = n => { cur = prog[n]; gl.useProgram(cur.p); return cur.u; }, bind = (u, k, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[k], i); };
  const A = { puff: 0, quit: 0, pop: -1, live: 1, fire: 1, lamp: 1, turn: grown ? 1 : 0, tau: -1, age: -1, say: -1, sayAt: 0 }; let lx = 0, ly = 0, tx = 0, ty = 0;
  addEventListener("pointermove", e => { if (e.pointerType === "touch") return; tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  const look = () => [-lx * set.sway * rect[2], -ly * set.sway * .6 * rect[3]];
  const scene = (target, t) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, target ? bw : canvas.width, target ? bh : canvas.height); gl.disable(gl.BLEND); const l = calm ? [0, 0] : look(), asp = W / H; let u = use("room");
    bind(u, "A", set.A, 0); bind(u, "B", set.B, 1); bind(u, "C", set.C, 2); bind(u, "D", set.D, 3); bind(u, "P", set.P, 4); bind(u, "N", TN, 5); gl.uniform4f(u.rect, ...rect); gl.uniform4f(u.crop, ...set.crop); gl.uniform2f(u.look, ...l); gl.uniform1f(u.t, t); gl.uniform1f(u.lamp, A.lamp); gl.uniform1f(u.fire, A.fire * (1 - A.quit * step(.45, 1, A.puff))); gl.uniform1f(u.turn, A.turn); gl.bindVertexArray(VQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ZERO, gl.ONE);
    u = use("flame"); bind(u, "N", TN, 5); gl.uniform4f(u.rect, ...rect); gl.uniform2f(u.look, ...l); gl.uniform1f(u.asp, asp); gl.uniform1f(u.t, t); gl.uniform1f(u.puff, A.puff); gl.uniform1f(u.live, A.live); gl.uniform1f(u.quit, A.quit); gl.bindVertexArray(set.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
    if (A.age >= 0 && A.age < 7) { u = use("smoke"); bind(u, "N", TN, 5); gl.uniform4f(u.rect, ...rect); gl.uniform1f(u.asp, asp); gl.uniform1f(u.age, A.age); gl.bindVertexArray(VQ); set.wick.forEach((w, i) => { gl.uniform2f(u.at, w.x + l[0] * w.p, w.y); gl.uniform1f(u.size, i < 2 ? 1 : .62); gl.uniform1f(u.seed, .17 + i * .39); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }
    if (!calm) { u = use("dust"); gl.uniform4f(u.rect, ...rect); gl.uniform4f(u.crop, ...set.crop); gl.uniform2f(u.look, ...l); gl.uniform1f(u.t, t); gl.uniform1f(u.dpr, target ? low : dpr); gl.uniform1f(u.H, H); gl.uniform1f(u.tau, -1); gl.bindVertexArray(VS); gl.drawArrays(gl.POINTS, 0, 46); if (A.tau >= 0 && A.tau < 3.4) { gl.uniform1f(u.tau, A.tau); gl.drawArrays(gl.POINTS, 46, 290); } }
    if (A.pop >= 0 && A.pop < 8.5) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); u = use("paper"); gl.uniform1f(u.tau, A.pop); gl.uniform1f(u.asp, asp); gl.bindVertexArray(VC); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, PIECES); }
    if (A.say >= 0) { u = use("words"); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); bind(u, "T", TW, 0); const k = ease(clamp(A.sayAt / .5, 0, 1)), b = word[A.say]; gl.uniform2f(u.view, W, H); gl.uniform4f(u.at, b[0], b[1] + (1 - k) * 14, b[2], b[3]); gl.uniform1f(u.part, A.say); gl.uniform1f(u.show, k); gl.bindVertexArray(VQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  };

  const read = (u, v) => noise[(((v * N | 0) % N + N) % N) * N + ((u * N | 0) % N + N) % N], reach = (a, b) => { const l = Math.hypot(a, b) + 1e-4; return l * (1 - .26 * a / l - .1 * b / l); };
  const field = (a, b, r) => { const k = .1 + step(0, .6, r); return Math.min(reach(a - foot[0][0], b - foot[0][1]) + .07, reach(a - foot[1][0], b - foot[1][1])) + ((read(a * .31, b * .31) - .5) * .62 + (read(a * 1.1 + .3, b * 1.1 + .3) - .5) * .2) * k; };
  const live = [], born = (a, b, fast) => { if (live.length < MAX) live.push({ x: a, y: b, vx: rand(20, 90) * (fast ? 4.2 : 1), vy: rand(30, 170) * (fast ? 1.6 : 1), s: rand(3, fast ? 8 : 10), l: 1, d: rand(.5, 1.3), p: rand(0, 6) }); };
  const HOLD = 3.5, SPREAD = 3.3; let fire = null, many = 8;
  const flames = (target, r, t, heat) => { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, target ? bw : canvas.width, target ? bh : canvas.height); gl.disable(gl.BLEND); const u = use("burn"); bind(u, "page", TF, 0); bind(u, "N", TN, 5); gl.uniform2f(u.view, W, H); gl.uniform2f(u.w0, ...foot[0]); gl.uniform2f(u.w1, ...foot[1]); gl.uniform1f(u.unit, U); gl.uniform1f(u.r, r); gl.uniform1f(u.t, t); gl.uniform1f(u.heat, heat); gl.uniform1f(u.dpr, target ? low : dpr); gl.uniform1i(u.many, many); gl.bindVertexArray(VQ); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const show = (r, t, heat) => { if (low >= dpr) return flames(null, r, t, heat); flames(FB2, r, t, heat); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); const u = use("copy"); bind(u, "T", TF2, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  const embers = (dt, t) => { let n = 0; for (let i = live.length; i--;) { const q = live[i]; q.l -= dt * q.d; if (q.l <= 0) { live[i] = live[live.length - 1]; live.pop(); continue; } q.vx += Math.sin(q.p + t * 5) * 240 * dt; q.vx *= 1 - 1.1 * dt; q.vy += 70 * dt; q.x += q.vx * dt; q.y += q.vy * dt; D[n++] = q.x; D[n++] = q.y; D[n++] = q.s * (.5 + .5 * q.l); D[n++] = q.l; }
    if (!n) return; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); const u = use("spark"); gl.uniform2f(u.view, W, H); gl.uniform1f(u.dpr, dpr); gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n); gl.bindVertexArray(VD); gl.drawArrays(gl.POINTS, 0, n / 4); };

  const frame = (dt, t) => {
    const k = 1 - Math.exp(-dt * 3.2); lx += (tx - lx) * k; ly += (ty - ly) * k; if (A.tau >= 0) A.tau += dt; if (A.age >= 0) A.age += dt; if (A.pop >= 0) A.pop += dt; A.sayAt += dt;
    if (!fire) { scene(null, t); return; }
    const f = fire; f.t += dt; const go = clamp((f.t - HOLD) / SPREAD, 0, 1), r = -.09 + .12 * clamp((f.t - 2.2) / (HOLD - 2.2), 0, 1) + far * go ** 1.9, heat = clamp((f.t - 2.25) / .6, 0, 1) * (.55 + .45 * clamp((f.t - HOLD + .5) / .8, 0, 1));
    if (A.pop < 0 && f.t > .34) A.pop = 0;
    if (f.turning) { if (f.t < .4) A.turn = 0; else { if (A.tau < 0) A.tau = 0; A.turn = clamp((f.t - .4) / 1.05, 0, 1); } } if (f.turning && f.t > 1.15 && A.say !== 1) { A.say = 1; A.sayAt = 0; f.said?.(); }
    if (go < .985) scene(FB, t); show(r, f.t, heat);
    if (live.length < MAX - 12 && go < .97) for (let i = 0; i < (go ? 8 : f.t > 2.4 ? 2 : 0); i++) { const w = foot[i % 2], a = rand(0, TAU), cx = Math.cos(a), sy = Math.sin(a); for (let d = .01; d < far; d += .035) { const X = w[0] + cx * d, Y = w[1] + sy * d; if (X < 0 || Y < 0 || X * U > W || Y * U > H) break; if (field(X, Y, r) > r) { born(X * U, Y * U); break; } } }
    embers(dt, f.t); if (go > .3) f.open?.(), f.open = null; if (go >= 1 && !live.length || f.t > HOLD + SPREAD + .5) { fire = null; live.length = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); f.done(); }
  };

  /* draw every kind of frame once now, and pick a sharpness this computer can keep up with */
  fit(); if (places) letterpress(); const dot = new Uint8Array(4);
  const finish = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot), least = async fn => { let m = 1e9; for (let i = 0; i < 5; i++) { const s = performance.now(); fn(); finish(); m = Math.min(m, performance.now() - s); if (i && m > 45) break; await pause(); } return m; }, refit = () => { fit(); if (places) letterpress(); };
  const keep = { ...A }; Object.assign(A, { age: .5, tau: .5, turn: .5, say: 0, pop: 1 }); scene(FB, 1); show(.3, 1, 1); for (let i = 0; i < 9; i++) born(5, 5, true); embers(.01, 1); live.length = 0; finish(); await pause();
  let cost = 0, still = 0; for (let k = 0; k < 5; k++) { cost = await least(() => { scene(FB, 1); show(far * .42, 3, 1); }); if (cost < 9 || lowBest <= .55 || lowBest <= .7 && cost < 13) break; if (lowBest <= .7) lowBest = .55; else if (cost > 30) { many = 6; lowBest = .7; } else if (many > 6) many = 6; else lowBest = Math.max(.7, low * .82); refit(); }
  Object.assign(A, keep); for (let k = 0; k < 4; k++) { still = await least(() => scene(null, 1)); if (still < 7 || best <= .75) break; best = still > 22 ? .75 : Math.max(.75, dpr * .82); refit(); }
  scene(null, 0);

  const api = {
    cost: () => ({ still: +still.toFixed(1), sharp: +dpr.toFixed(2), burn: +cost.toFixed(1), low: +low.toFixed(2), many }), frame, A, wicks: () => wick,
    get busy() { return !!fire; },
    /* the candles are out: light the page. Resolves when nothing is left of it. */
    burn: ({ turning, open, said }) => new Promise(done => { Object.assign(A, { live: 0, fire: 0, age: 0, say: 0, sayAt: 0, pop: -1 }); wick.forEach(([a, b], n) => { for (let i = 0; i < (n < 2 ? 30 : 12); i++) born(a, H - b, true); }); fire = { t: 0, turning, open, said, done }; if (!turning) { A.turn = 1; A.say = 1; } }),
    relight: () => { Object.assign(A, { live: 1, fire: 1, quit: 0, age: -1, tau: -1, pop: -1, turn: 1, puff: 0, say: -1 }); },
    words: () => { if (!fire && places) letterpress(); },
    resize: async () => { if (fire) return; const n = name(); if (S[n] && n !== set.name) set = await loadSet(n); fit(); if (places) letterpress(); scene(null, 0); }
  };
  canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); api.lost = true; fire?.done(); fire = null; });
  return api;
};

/* one loudspeaker for the whole evening; it sleeps when nothing has been heard for a while */
window.speaker = (() => {
  let ac = null, rest = 0; const get = () => ac ??= new (window.AudioContext || window.webkitAudioContext)();
  return { get, wake: () => { const a = get(); clearTimeout(rest); rest = setTimeout(() => a.suspend(), 30000); return a.state === "running" ? null : a.resume(); } };
})();

/* a breath, a party popper, then paper catching: made from noise, no sound files. The sound is mixed in advance, a little at a time. */
window.burnSound = (hold = 3.5, spread = 3.3, breath = .62) => {
  let ac = null, buf = null; const sr = 32000, len = breath + hold + spread + .8, n = Math.floor(sr * len), d = new Float32Array(n); let i = 0, low = 0, pop = 0, tone = 0;
  const some = () => {
    const end = Math.min(n, i + 9000); for (; i < end; i++) { const t = i / sr, w = Math.random() * 2 - 1, b = Math.exp(-(((t - breath * .62) / .24) ** 2)) * .34, k = Math.min(1, Math.max(0, (t - breath - hold * .55) / 2)), f = k * Math.min(1, Math.max(0, (len - t) / 1.2)); low += (w - low) * .05; if (Math.random() < (4 * (t > breath) + 34 * f) / sr) { pop = .25 + Math.random() * .75; tone = .975 + Math.random() * .018; } pop *= tone; const z = t - breath - .33, bang = z > 0 && z < .5 ? (w * .5 + low * 5) * Math.exp(-z * 26) * .8 + w * .05 * Math.exp(-z * 7) : 0; d[i] = bang + low * b * 3 + low * f * .85 + w * pop * (.05 + .3 * f); }
    if (i < n) setTimeout(some, 12); else try { ac = window.speaker.get(); buf = ac.createBuffer(1, n, sr); buf.copyToChannel(d, 0); } catch {}
  }; some();
  return () => { if (!buf) return; try { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; g.gain.value = .5 * (window.BDAY?.sound ?? 1); s.connect(g).connect(ac.destination); window.speaker.wake()?.catch(() => {}); s.start(); } catch {} };
};

/* things that touch each other: a fork and china, a leaf bowl and wood, a stamp and paper. Each sound is a short knock, the tones it wakes in the material and a little of the room; made here, no sound files.
   For each: how long the knock lasts (ms) | when it touches and how hard (ms, strength) | the tones (Hz, strength, seconds until silent) | loudness | rustle (strength, seconds) */
window.touch = (() => {
  const CHINA = [[620, .5, .12], [1510, .9, .15], [2690, 1, .12], [4160, .85, .09], [5930, .55, .06], [7900, .3, .04]], WOOD = [[165, .5, .08], [268, .55, .07], [412, .6, .065]], THINGS = {
    plate: [1.0, [[0, .6], [31, 1], [54, .3]], [...WOOD, ...CHINA.slice(0, 5)], .21],
    glass: [.8, [[0, .6], [29, 1], [47, .4]], [...WOOD, ...CHINA.slice(0, 4), [2380, .8, .2], [4310, .8, .15], [6900, .5, .1]], .18],
    leaf: [1.9, [[0, .7], [26, 1]], [[142, .5, .08], [231, .7, .07], [373, .8, .055], [640, .6, .04], [980, .25, .03]], .2, [.10, .07]],
    tray: [.6, [[0, .7], [24, 1], [43, .35]], [...WOOD, [483, .5, .42], [872, .6, .5], [1356, .6, .46], [1984, .55, .4], [2710, .5, .32], [3630, .4, .25], [4720, .3, .18]], .072],
    bowl: [.5, [[0, 1], [22, .4]], [[240, .8, .06], [390, .7, .05], [1480, .7, .26], [3950, .8, .18], [7200, .4, .1]], .09],
    jug: [.7, [[0, 1], [27, .45]], [[190, 1, .07], [331, .9, .06], [1120, .7, .2], [2680, .7, .16], [4700, .45, .1]], .10],
    fork: [.18, [[0, 1], [6, .55], [15, .4]], CHINA, .027],
    spoon: [.16, [[0, 1], [28, .35]], [[1750, .7, .2], [4100, 1, .15], [7100, .6, .1], [10400, .3, .06]], .037],
    nut: [.25, [[0, 1]], [[2690, .8, .05], [4160, 1, .045], [5930, .8, .035], [7900, .5, .03]], .035],
    stamp: [1.3, [[0, 1], [15, .3]], [[131, .5, .09], [214, .6, .08], [345, 1, .07], [561, 1, .055], [985, .7, .04], [1750, .4, .025]], .19, [.05, .03]]
  }, still = matchMedia("(prefers-reduced-motion: reduce)").matches, all = window.BDAY?.sound ?? 1, made = {}, making = {};
  /* mixed before it is needed and in small steps, so that no picture comes late because of it */
  const mix = k => making[k] ??= (async () => {
    const ac = window.speaker.get(); let t = performance.now(); const pause = async () => { if (performance.now() - t > 3) { await new Promise(r => setTimeout(r, 12)); t = performance.now(); } };
    const [ms, hits, tones, , hiss] = THINGS[k], sr = ac.sampleRate, n = sr * .7 | 0, e = new Float32Array(n), d = new Float32Array(n), L = Math.max(3, sr * ms / 1000 | 0);
    for (const [t, v] of hits) for (let i = 0, o = sr * t / 1000 | 0; i < L; i++) e[o + i] += v * Math.sin(Math.PI * (i + .5) / L) ** 2 * (.6 + Math.random() * .8) * 2 / L;
    /* nothing real is perfectly round: each tone comes as two that lie close together, with a weaker neighbour */
    for (const [f, v, s] of tones.flatMap(([f, v, s]) => [[f, v * .62, s], [f * (1.005 + Math.random() * .009), v * .5, s * .8], [f * (1.27 + Math.random() * .09), v * .3, s * .6]])) { const w = 2 * Math.PI * f / sr, r = Math.exp(-6.9 / (s * sr)), c = 2 * r * Math.cos(w), q = r * r, g = v * Math.sin(w); let a = 0, b = 0; for (let i = 0; i < n; i++) { const y = c * a - q * b + e[i] * g; b = a; a = y; d[i] += y; } await pause(); }
    if (hiss) { let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l += (w - l) * .3; d[i] += (w - l) * hiss[0] * Math.exp(-i / sr / hiss[1] * 3) * (.4 + .6 * Math.random()); } }
    const wall = new Float32Array(n); let l = 0; for (let i = 0; i < n; i++) { l += (d[i] - l) * .35; wall[i] = l; } await pause(); for (const [s, v] of [[.0073, .22], [.0131, .18], [.0197, .14], [.0311, .10], [.0473, .06]]) for (let i = n - 1, o = s * sr | 0; i >= o; i--) d[i] += wall[i - o] * v;
    for (let i = 0, m = sr * .05 | 0; i < m; i++) d[n - 1 - i] *= i / m;
    const b = ac.createBuffer(1, n, sr); b.copyToChannel(d, 0); made[k] = b;
  })().catch(() => {});
  const touch = (k, v = 1) => { if (still || !all) return; if (!made[k]) { mix(k); return; } try { const ac = window.speaker.get(), go = () => { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = made[k]; s.playbackRate.value = .97 + Math.random() * .06; g.gain.value = all * THINGS[k][3] * v * (.85 + Math.random() * .3); s.connect(g).connect(ac.destination); s.start(); }, t = performance.now(), late = window.speaker.wake(); late ? late.then(() => { if (performance.now() - t < 150) go(); }).catch(() => {}) : go(); } catch {} };
  touch.ready = async (...l) => { if (still || !all) return; try { window.speaker.wake()?.catch(() => {}); } catch { return; } for (const k of l) if (!made[k]) await mix(k); };
  return Object.assign(touch, { things: THINGS });
})();
