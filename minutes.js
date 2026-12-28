/* The minutes of the meeting. Every aye is written down with a pen, and the first one is stamped: nothing appears on the paper by itself.
   Her hand is two small pictures with two shadows each (one for when it touches the paper, one for when it is above it). making/pack-desk.py makes them. */
"use strict";
window.makeMinutes = ({ paper, calm, votes, v }) => {
  const PICS = {write: {w: 1273, h: 1582, at: [9.8, 84.3], u: 299.9, s: [{h: 428, at: [65.5, 80.7], u: 64.63, y: 0}, {h: 428, at: [65.5, 80.7], u: 64.63, y: 428}]}, stamp: {w: 1061, h: 1320, at: [195.2, 173.2], u: 300.0, s: [{h: 427, at: [112.8, 106.8], u: 76.1, y: 856}, {h: 427, at: [112.8, 106.8], u: 76.1, y: 1283}]}};
  const FOOT = 1.26, LEAN = -.157, MAX = 40, NS = "http://www.w3.org/2000/svg";      /* FOOT: how wide the foot of the stamp is, in units of 9 cm; LEAN: how crooked she stamps */
  const $ = s => paper.querySelector(s), btn = $("#aye"), ticks = $("#ticks"), tally = $("#tally"), verdict = $("#verdict"), print = $(".stamp");
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, rand = (a, b) => mix(a, b, Math.random()), ease = t => t * t * t * (10 + t * (6 * t - 15)), sleep = ms => new Promise(r => setTimeout(r, ms));      /* ease: how an arm moves from one place to another */
  const frame = () => new Promise(requestAnimationFrame), during = (ms, fn) => new Promise(done => { let t0 = 0; const tick = t => { t0 ||= t; const p = clamp((t - t0) / ms, 0, 1); fn(p); p < 1 ? requestAnimationFrame(tick) : done(); }; requestAnimationFrame(tick); });

  /* ---- her hand ---- */
  const unit = () => (print.offsetWidth + 8) / FOOT, arrive = async (i, src) => { for (let n = 0; ; n++) { i.src = src; try { return await i.decode(); } catch (e) { if (n > 2) throw e; await sleep(700 * (n + 1)); } } };
  const build = async name => {
    const P = PICS[name], box = document.createElement("div"), img = new Image(), url = `scenes/desk-shade.avif?v=${v}`, shade = P.s.map(s => { const e = document.createElement("i"); e.style.cssText = `width:368px;height:${s.h}px;background:url(${url}) 0 ${-s.y}px no-repeat`; return e; });
    box.className = "arm"; box.hidden = true; img.alt = ""; img.width = P.w; img.height = P.h; await Promise.all([arrive(img, `scenes/desk-${name}.avif?v=${v}`), arrive(new Image(), url)]); box.append(...shade, img); paper.append(box); return { P, box, img, shade };
  };
  /* its tool at x, y on the paper, h above it (1 is about 9 cm) */
  const put = (H, x, y, h, turn = 0) => {
    const u = unit(), a = clamp(h * 1.7, 0, 1), far = a * a * (3 - 2 * a), off = u * .8, at = (x, y, k, p) => `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) rotate(${turn.toFixed(4)}rad) scale(${k.toFixed(4)}) translate(${-p[0]}px,${-p[1]}px)`, [s0, s1] = H.P.s;
    H.img.style.transform = at(x, y, u / H.P.u * (1 + .09 * h), H.P.at); H.shade[0].style.transform = at(x + off * h, y + off * h, u / s0.u, s0.at); H.shade[1].style.transform = at(x + off * (h - 1), y + off * (h - 1), u / s1.u, s1.at); H.shade[0].style.opacity = (1 - far).toFixed(3); H.shade[1].style.opacity = far.toFixed(3); H.now = [x, y, h, turn];
  };
  /* where the hand is out of sight: along her own arm, past the edge of the window */
  const outside = (H, x, y) => { const r = paper.getBoundingClientRect(), u = unit(), d = H.P === PICS.write ? [.622, .783] : [.592, .806], l = Math.max(1.3 * u, Math.min((innerWidth - r.left - x + .8 * u) / d[0], (innerHeight - r.top - y + .6 * u) / d[1])); return [x + d[0] * l, y + d[1] * l, l]; };
  const come = async (H, x, y, h, turn) => { await H.img.decode().catch(() => {}); const [X, Y, l] = outside(H, x, y); put(H, X, Y, .9, turn + .17); H.box.hidden = false; await during(400 + l * .16, p => { const e = ease(p); put(H, mix(X, x, e), mix(Y, y, e), mix(.9, h, ease(clamp((p - .3) / .7, 0, 1))), turn + .17 * (1 - e)); }); };
  const go = async H => { const [x, y, h, turn] = H.now, [X, Y, l] = outside(H, x, y); await during(380 + l * .15, p => { const e = ease(p); put(H, mix(x, X, e), mix(y, Y, e), mix(h, .9, ease(clamp(p * 1.6, 0, 1))), turn + .15 * e); }); H.box.hidden = true; };

  /* ---- writing ---- */
  const todo = []; let ayes = 0, busy = false, hands = null, ready = null;
  const load = () => ready ||= Promise.all([build("write"), build("stamp")]).then(([write, stamp]) => hands = { write, stamp }).catch(e => { console.warn("The minutes without her hand:", e); });
  const stroke = i => { const x = Math.floor(i / 5) * 34 + 4, k = i % 5; if (k > 3) return { i, a: [x - 5, 22 + rand(-1, 1)], b: [x + 24, 8 + rand(-1.5, 1.5)] }; const X = x + k * 6 + rand(-.6, .6), Y = 4 + rand(-1.6, 1.2); return { i, a: [X, Y], b: [X + rand(-1.7, 1.2), Y + 21.5 + rand(-1, 1)] }; };
  const place = ([x, y]) => { const k = ticks.offsetWidth / 276; return [ticks.offsetLeft + x * k, ticks.offsetTop + y * k]; };
  const line = s => { const p = document.createElementNS(NS, "path"), [ax, ay] = s.a, [bx, by] = s.b, m = rand(-.5, .5); p.setAttribute("d", `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${(mix(ax, bx, .5) + m).toFixed(1)} ${mix(ay, by, .5).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`); p.setAttribute("pathLength", "1"); return p; };
  const noted = i => { tally.setAttribute("aria-label", i ? `${i + 1} ayes` : "1 aye"); if (i) verdict.textContent = votes[Math.min(i, votes.length - 1)]; };
  const write = async () => {
    const H = hands.write; let s = todo.shift(), [x, y] = place(s.a); await come(H, x, y, .10, 0);
    for (;;) {
      const p = line(s), [X, Y] = place(s.b), quick = todo.length > 1; p.style.strokeDasharray = "1 2"; p.style.strokeDashoffset = "1"; await during(quick ? 34 : 60, q => put(H, x, y, .10 * (1 - q))); tally.append(p);
      await during((s.i % 5 > 3 ? 210 : 150) * (quick ? .6 : 1), q => { const e = q * q * (3 - 2 * q); p.style.strokeDashoffset = (1 - e).toFixed(3); put(H, mix(x, X, e), mix(y, Y, e), 0); }); p.style.strokeDasharray = p.style.strokeDashoffset = ""; noted(s.i);
      await during(quick ? 34 : 60, q => put(H, X, Y, .10 * q)); if (!s.i) break;
      /* she waits a moment: perhaps there is another one */
      for (const t = performance.now(); !todo.length && performance.now() - t < 620;) await frame(); if (!todo.length) break; s = todo.shift(); const [x0, y0] = [X, Y]; [x, y] = place(s.a); await during(todo.length > 1 ? 60 : 120, q => { const e = ease(q); put(H, mix(x0, x, e), mix(y0, y, e), .10); });
    }
    await go(H);
  };

  /* ---- the stamp ---- */
  const thud = A => { if (!A) return; try { const t = A.currentTime + .004, n = A.sampleRate * .16 | 0, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) { const s = i / A.sampleRate; d[i] = (Math.random() * 2 - 1) * Math.exp(-s * 70) * .5 + Math.sin(TAU * (92 - 180 * s) * s) * Math.exp(-s * 34) * .7; } const s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.value = 620; g.gain.value = .32; s.connect(f).connect(g).connect(A.destination); s.start(t); s.onended = () => A.close(); } catch {} }, TAU = Math.PI * 2;
  const stamp = async sound => {
    const H = hands.stamp, where = () => [print.offsetLeft + print.offsetWidth / 2, print.offsetTop + print.offsetHeight / 2], [x, y] = where(); await come(H, x + 7, y + 6, .5, LEAN); await during(110, p => put(H, mix(x + 7, x, ease(p)), mix(y + 6, y, ease(p)), .5, LEAN));
    await during(150, p => put(H, x, y, .5 * (1 - p * p), LEAN)); paper.classList.add("carried"); verdict.textContent = votes[0]; thud(sound); await during(190, p => put(H, x, y, -.05 * Math.sin(Math.PI * p), LEAN)); await during(230, p => put(H, x + 2 * p, y + p, .55 * p * p * (3 - 2 * p), LEAN)); await go(H);
  };
  const work = async sound => {
    if (busy) return; busy = true; await Promise.race([load(), sleep(1200)]);
    while (todo.length) {
      if (calm || !hands) { for (const s of todo.splice(0)) { tally.append(line(s)); noted(s.i); if (!s.i) { paper.classList.add("carried"); verdict.textContent = votes[0]; } } sound?.close(); break; }
      const first = !todo[0].i; await write(); if (first) await stamp(sound);
    }
    busy = false; if (todo.length) work();
  };
  btn.onclick = () => { const i = ayes++; if (i >= MAX) { verdict.textContent = votes[votes.length - 1]; return; } todo.push(stroke(i)); let A = null; if (!i && !calm) try { A = new (window.AudioContext || window.webkitAudioContext)(); } catch {} work(A); };
  return { load, state: () => ({ ayes, busy, waiting: todo.length, hands: !!hands }) };
};
