(() => {
"use strict";
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = window.BDAY, AGE = C.year - C.born, PHOTOS = window.PHOTOS || [];
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* two short sentences: a line may end between them, but not in the middle of the second one */
const spoken = window.spoken = (e, s) => { e.textContent = ""; for (const p of s.match(/[^.!?]+[.!?]*/g) || []) { const w = document.createElement("span"); w.className = "said"; w.textContent = p.trim(); if (e.firstChild) e.append(" "); e.append(w); } };
const DPR = Math.min(devicePixelRatio || 1, 2);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };

/* run fn(dt, t) every frame, only while the element is on screen, until it returns false. One bad frame never stops the evening; if a whole second goes wrong, the simple version takes over.
   The two pixels: a page that only touches the edge of the window from outside also counts as "on the screen". The buttons lead exactly there, and the page left behind would go on being painted, unseen, until the graphics chip is buried in work.
   A single late picture is not made up for (that would be a jump). On a computer that is always late, everything moves in larger steps, at its real speed, never in slow motion. */
function whileVisible(node, fn, giveUp) {
  let on = false, last = 0, bad = 0; const took = [.016, .016, .016, .016, .016];
  const watch = new IntersectionObserver(l => { const e = l[l.length - 1]; if (e.isIntersecting && !on) { on = true; last = performance.now(); requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false; }, { rootMargin: "-2px 0px" }), stop = () => { on = false; watch.disconnect(); };
  const tick = t => { if (!on) return; const real = clamp((t - last) / 1000, .001, .25); last = t; took.shift(); took.push(real); const usual = (took.reduce((a, b) => a + b) - Math.max(...took)) / 4, dt = Math.min(real, Math.max(.034, usual)); try { if (fn(dt, t / 1000) === false) return stop(); bad = 0; } catch (e) { if (!bad++) console.warn(e); if (bad > 60) { stop(); giveUp?.(e); return; } } requestAnimationFrame(tick); };
  watch.observe(node);
}
/* a laptop can take the graphics away for a moment (after sleep, or when its driver restarts). As soon as they are back, the scene is built again; if they stay away, plain() takes over */
function revive(canvas, again, plain = () => {}) {
  let n = 0, timer = 0; const here = fn => () => { if (canvas.isConnected) fn(); }; canvas.addEventListener("webglcontextlost", e => { e.preventDefault(); canvas.style.opacity = 0; clearTimeout(timer); timer = setTimeout(here(plain), 6000); });
  canvas.addEventListener("webglcontextrestored", here(() => { canvas.style.opacity = ""; clearTimeout(timer); n++ < 4 ? again() : plain(); }));
}

/* a grain finer than the eye can see: with it the dark backgrounds fade evenly, without it they fade in rings */
{ const n = 128, c = el("canvas"); c.width = c.height = n; const x = c.getContext("2d"), d = x.createImageData(n, n); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = Math.random() * 3 | 0; } x.putImageData(d, 0, 0); const s = document.documentElement.style; s.setProperty("--grain", `url(${c.toDataURL()})`); s.setProperty("--grains", n / (devicePixelRatio || 1) + "px"); }

/* ---------- words ---------- */
const longDate = (y, d) => new Date(y, C.month - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
$$(".js-date").forEach(e => e.textContent = longDate(C.year, C.day));
$$(".js-n").forEach(e => e.textContent = AGE); $$(".js-prev").forEach(e => e.textContent = AGE - 1); $$(".js-name").forEach(e => e.textContent = C.name);
spoken($("#closing"), C.closing); if (C.from) $("#from").textContent = `Love, ${C.from}`; else $("#from").remove();

/* ---------- photos ---------- */
/* first the cake, with the whole line to itself; every other picture comes after it, in the order in which she will see them */
let came; const cakeIn = new Promise(r => { came = r; }); cakeIn.then(() => document.body.classList.remove("early"));
const again = (img, src) => { let n = 0; img.addEventListener("error", () => { if (n++ < 3) setTimeout(() => { img.src = `${src}?again=${n}`; }, 800 * n); }); };      /* a photo that breaks off on its way is asked for again */
const later = [], photo = (img, n, alt) => { const p = PHOTOS[n - 1]; if (!p) { img.remove(); return; } let asked = false; img.get = () => { if (!asked) { asked = true; img.src = p.src; } }; later.push(img.get); new IntersectionObserver(([e], o) => { if (e.isIntersecting && !document.body.classList.contains("gate")) { o.disconnect(); img.get(); } }, { rootMargin: "150%" }).observe(img); again(img, p.src); img.width = p.w; img.height = p.h; img.loading = "lazy"; img.decoding = "async"; img.alt = alt; };
photo($("#podium"), 4, `${C.name} in a black sari and medal, speaking at a podium`); photo($("#treePhoto"), 5, `${C.name} in a pink cap, planting a tree`); photo($("#cafe"), 3, `${C.name} smiling with eyes closed, cheek in hand, across a café table`);

/* papers and photos are pushed onto the desk from outside the window, when the place where they will lie comes into view; friction stops them. A photo waits until it is there, so that no empty frame slides in */
{ const wait = new Set($$(".drop")), top = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; }, here = e => { const l = e.tagName === "IMG" ? [e] : e.matches(".card-wrap") ? [$("#cafe"), $("#licPhoto")] : []; return Promise.race([Promise.all(l.filter(Boolean).map(i => (i.get?.(), i.loading = "eager", i.decode()))), sleep(6000)]).catch(() => {}); };
  const look = () => { if (document.body.classList.contains("gate")) return; for (const e of wait) if (scrollY + innerHeight > top(e) + Math.min(e.offsetHeight, innerHeight) * .3) { wait.delete(e); here(e).then(() => e.classList.add("on")); } if (!wait.size) { removeEventListener("scroll", look); removeEventListener("resize", look); } }; addEventListener("scroll", look, { passive: true }); addEventListener("resize", look); }

/* ---------- minutes of the meeting ---------- */
{
  for (const [k, v] of C.minutes) $("#items").append(el("dt", k), el("dd", v));
  const m = window.minutes = window.makeMinutes?.({ paper: $("#paper"), calm: CALM, votes: C.votes, v: 71 }); if (!m) $("#aye").onclick = () => { $("#paper").classList.add("carried"); $("#verdict").textContent = C.votes[0]; }; else if (!CALM) new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); calmly(m.load); }, { rootMargin: "120% 0px" }).observe($("#minutes"));
}

/* ---------- the serious part: words light up as she scrolls ---------- */
{
  const box = $("#heartBody");
  for (const line of C.heart) {
    const p = document.createElement("p");
    line.split("*").forEach((bit, k) => bit.split(/(\s+)/).forEach(w => {
      if (!w.trim()) { p.append(w); return; }
      const s = document.createElement("span"); s.textContent = w; if (k % 2) s.className = "hot"; p.append(s);
    }));
    box.append(p);
  }
  const words = $$("span", box);
  const light = () => { const y = innerHeight * .72; for (const w of words) { const b = w.getBoundingClientRect(); w.classList.toggle("on", CALM || b.top + b.left / innerWidth * b.height < y); } };
  let q = false; const ask = () => { if (!q) { q = true; requestAnimationFrame(() => { q = false; light(); }); } };
  addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); light();
}


const seen = e => new Promise(r => new IntersectionObserver(([x], o) => { if (x.isIntersecting && !document.body.classList.contains("gate")) { o.disconnect(); r(); } }, { threshold: [0, .02, .1, .3] }).observe(e));      /* she has come this far */

/* ---------- sunset at Vara ---------- */
{
  const box = $("#skyLines"), S = $("#vara"), n = C.sunset.length, lines = C.sunset.map(([a, b], i) => { const p = el("p"); p.append(el("b", a)); if (b) p.append(el("span", b)); box.append(p); return [p, i ? .02 + i / n * .96 : -1, i === n - 1 ? 2 : .02 + (i + 1) / n * .96 - .025]; });
  let made = false; new IntersectionObserver(([e], o) => { if (!e.isIntersecting || made) return; made = true; o.disconnect(); calmly(build); }, { rootMargin: "300% 0px" }).observe(S);
  const drawn = () => { S.classList.remove("film", "wait"); const cv = $("#sky"), fresh = cv.cloneNode(); fresh.removeAttribute("style"); cv.replaceWith(fresh); try { window.makeVara(S, fresh, lines, whileVisible, CALM); } catch (err) { console.warn("Plain sunset:", err); S.classList.add("plain"); lines.forEach(l => l[0].classList.add("on")); } };
  const build = async () => {
    if (window.VARA && innerWidth > innerHeight * 1.05) try { const film = async () => { S.classList.add("film", "wait"); window.vara = await Promise.race([window.makePavilion(S, $("#sky"), lines, whileVisible, CALM, drawn), seen(S).then(() => sleep(20000)).then(() => { throw new Error("it takes too long"); })]); S.classList.remove("wait"); }; revive($("#sky"), () => calmly(() => film().catch(drawn)), drawn); await film(); return; } catch (err) { console.warn("Vara without the film:", err); if (/too long/.test(err.message)) return drawn(); S.classList.remove("film"); $("#sky").replaceWith($("#sky").cloneNode()); }
    try { await window.makeVara3D(S, $("#sky"), lines, whileVisible, CALM, drawn); S.classList.remove("wait"); } catch (err) { console.warn("Using the drawn Vara:", err); drawn(); } };
}

/* ---------- the licence ---------- */
{
  if (PHOTOS[0]) photo($("#licPhoto"), 1, `Licence photo of ${C.name}, laughing`);
  for (const [k, v] of [["Name", C.name], ...C.licence]) $("#licRows").append(el("dt", k), el("dd", v));
  $("#licValid").textContent = `Valid ${longDate(C.year, C.day)} to ${longDate(C.year + 1, C.day - 1)}`;
  const spiro = (cx, cy, R, r, d, turns) => { let s = ""; for (let i = 0; i <= 900; i++) { const a = i / 900 * TAU * turns, k = (R - r) / r; s += (i ? "L" : "M") + (cx + (R - r) * Math.cos(a) + d * Math.cos(k * a)).toFixed(1) + " " + (cy + (R - r) * Math.sin(a) - d * Math.sin(k * a)).toFixed(1); } return `<path d="${s}"/>`; };
  let g = ""; for (let i = 0; i < 6; i++) g += spiro(470, 200, 210 - i * 7, 63 - i * 2.1, 92 - i * 9, 3); for (let i = 0; i < 16; i++) { let s = "M0 "; for (let q = 0; q <= 600; q += 12) s += (q ? "L" + q + " " : "") + (300 + i * 5 + Math.sin(q * .02 + i * .22) * 24).toFixed(1); g += `<path d="${s}"/>`; } $("#guilloche").innerHTML = g;
  let b = "", q = 0; while (q < 148) { const w = [1, 1, 2, 3][Math.random() * 4 | 0]; b += `<rect x="${q}" width="${w}" height="34"/>`; q += w + [1, 2, 2][Math.random() * 3 | 0]; } $("#bars").innerHTML = b;
  $("#seal").innerHTML = spiro(0, 0, 92, 7.1, 10, 71 / 10).replace("<path", '<path stroke-width=".9"') + `<circle r="68" stroke-width="2"/><g stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M-13-36q-7-14 4-14 5 0 6 6 2-12 10-9 6 3 4 12 8-3 8 5"/><path d="M0-34c20 0 24 16 26 32 1 8 14 7 17 2 4 26-12 42-43 42S-44 26-38 2c4 5 10 2 11-6 2-16 7-30 27-30z"/><path d="M-8-9H8L0 0z"/><path d="M-27 8q27 13 54 0M10 14l3 22M-10 42v10M10 42v10"/></g><circle cx="-10" cy="-18" r="2.6" fill="currentColor"/><circle cx="10" cy="-18" r="2.6" fill="currentColor"/>`;
  const card = $("#card"); $("#back").addEventListener("pointermove", e => { const r = card.getBoundingClientRect(), a = clamp((e.clientX - r.left) / r.width - .5, -1, 1), c = clamp((e.clientY - r.top) / r.height - .5, -1, 1); card.style.setProperty("--sx", 50 + a * 60 + c * 34 + "%"); });      /* it lies flat on the desk; only the light on it moves with her */
}

/* ---------- object click momentum: knock the card, or pick it up and throw it. It slides over the desk, friction stops it, and there it stays ---------- */
if (!CALM) {
  const w = $(".card-wrap"), card = $("#card"), back = $("#back"), p = { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 }, SLOW = 8200; let g = null, lift = 0, tx = 0, ty = 0, shown = "", held = "";      /* SLOW: what friction takes from its speed, px/s2; angles in radians */
  /* how far its middle may go: at least a good part of it stays on the desk, where she can take it again */
  let edge = { l: -1e9, r: 1e9, t: -1e9, b: 1e9 }; const free = () => { const r = w.getBoundingClientRect(), b = back.getBoundingClientRect(), x = r.left + r.width / 2 - p.x, y = r.top + r.height / 2 - p.y, m = w.offsetWidth * .16, n = w.offsetHeight * .2; edge = { l: b.left + m - x, r: b.right - m - x, t: b.top + n - y, b: b.bottom - n - y }; };
  /* never so fast that it would slide off the desk */
  const tame = () => { free(); const v = Math.hypot(p.vx, p.vy), k = (x, vx, a, b) => { const need = Math.abs(vx) * v / 2 / SLOW, there = Math.max(0, vx > 0 ? b - x : x - a); return need > there ? Math.sqrt(there / need) : 1; }; const kx = k(p.x, p.vx, edge.l, edge.r), ky = k(p.y, p.vy, edge.t, edge.b); p.vx *= kx; p.vy *= ky; };
  w.addEventListener("pointerdown", e => { if (e.button) return; try { w.setPointerCapture(e.pointerId); } catch {} free(); const r = w.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), c = Math.cos(-p.a), s = Math.sin(-p.a); g = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, ox: p.x + dx, oy: p.y + dy, u: dx * c - dy * s, v: dx * s + dy * c, moved: false }; });
  w.addEventListener("pointermove", e => { if (!g) return; g.x = e.clientX; g.y = e.clientY; if (Math.hypot(g.x - g.x0, g.y - g.y0) > 8) g.moved = true; });
  w.addEventListener("pointercancel", () => { g = null; });
  w.addEventListener("pointerup", () => {
    if (!g) return; const { u, v, moved } = g; g = null; if (moved) return tame();
    const k = 1 / Math.max(60, Math.hypot(u, v)), hit = 1050; p.vx = -u * k * hit; p.vy = -v * k * hit; p.va = (u >= 0 ? -1 : 1) * (v >= 0 ? -1 : 1) * Math.min(5, Math.abs(u * v) * k * k * 9); tame();      /* a flick with a finger: away from where she touched it */
  });
  addEventListener("resize", () => { Object.assign(p, { x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0 }); });
  whileVisible(back, dt => {
    const n = Math.max(6, Math.ceil(dt / .0083)), h = dt / n, W = w.offsetWidth, H = w.offsetHeight, I = (W * W + H * H) / 12, R = Math.hypot(W, H) * .33, up = g?.moved ? 1 : 0;
    for (let i = 0; i < n; i++) {
      if (up) { /* the finger pulls at the spot where it touched the card; the rest of the card trails behind */
        const c = Math.cos(p.a), s = Math.sin(p.a), rx = g.u * c - g.v * s, ry = g.u * s + g.v * c, ex = g.ox + g.x - g.x0 - (p.x + rx), ey = g.oy + g.y - g.y0 - (p.y + ry), qx = p.vx - p.va * ry, qy = p.vy + p.va * rx, fx = clamp(ex * 900 - qx * 52, -2.6e5, 2.6e5), fy = clamp(ey * 900 - qy * 52, -2.6e5, 2.6e5);
        p.vx += fx * h; p.vy += fy * h; p.va += (rx * fy - ry * fx) / I * h; p.vx *= 1 - 5 * h; p.vy *= 1 - 5 * h; p.va = clamp(p.va * (1 - 9 * h), -14, 14); }
      else { const v = Math.hypot(p.vx, p.vy, p.va * R); if (v <= SLOW * h * 1.2) p.vx = p.vy = p.va = 0; else { const k = SLOW * h / v; p.vx -= p.vx * k; p.vy -= p.vy * k; p.va -= p.va * k * R * R / I; } }
      p.x += p.vx * h; p.y += p.vy * h; p.a += p.va * h; if (p.x < edge.l || p.x > edge.r) { p.x = clamp(p.x, edge.l, edge.r); p.vx = 0; } if (p.y < edge.t || p.y > edge.b) { p.y = clamp(p.y, edge.t, edge.b); p.vy = 0; }
    }
    const e = 1 - Math.exp(-dt * 16); lift += (up - lift) * e; tx += ((up ? clamp(p.vy * .004, -9, 9) : 0) - tx) * e; ty += ((up ? clamp(p.vx * -.004, -9, 9) : 0) - ty) * e;
    const now = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${p.a.toFixed(4)}rad)`, hold = `${tx.toFixed(2)}|${ty.toFixed(2)}|${lift.toFixed(3)}`; if (now !== shown) w.style.transform = shown = now; if (hold !== held) { held = hold; card.style.setProperty("--rx", tx.toFixed(2) + "deg"); card.style.setProperty("--ry", ty.toFixed(2) + "deg"); card.style.setProperty("--up", lift.toFixed(3)); w.style.setProperty("--lift", lift.toFixed(3)); }
  });
}

/* ---------- heavy things wait until nothing is burning or being built. Only the table is laid in very small steps: it may begin as soon as the fire is out, so that it is ready when she says yes (on a computer with two cores it waits, too) ---------- */
const waiting = []; let quiet = false, working = false, opened = false;
const calmly = (fn, soon) => { if (soon) waiting.unshift(Object.assign(fn, { soon })); else waiting.push(fn); next(); };
const next = () => { if (working || !waiting.length || !(quiet || opened && waiting[0].soon)) return; working = true; const go = async () => { try { await waiting.shift()(); } catch (e) { console.warn(e); } working = false; next(); }; window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 200); };

/* ---------- the birthday page ---------- */
const hello = window.makeHello({ root: $("#hello"), calm: CALM, whileVisible, photo: PHOTOS[1] && { src: PHOTOS[1].src, when: cakeIn, again, alt: `${C.name}, laughing, in a red silk sari` }, done: () => { quiet = true; next(); } });
/* she may scroll on before the page has finished building itself: the rest must not wait for it then */
new IntersectionObserver(([e]) => { const c = document.body.classList; if (e.intersectionRatio < .5 && !c.contains("gate") && !c.contains("burning")) { quiet = true; next(); } }, { threshold: .5 }).observe($("#hello"));
const goTo = s => $(s).scrollIntoView({ behavior: CALM ? "auto" : "smooth" });
$("#toDinner").onclick = () => goTo("#menu"); $("#onward").onclick = () => goTo("#minutes");

/* the scroll bar is hidden, so a small sign says when there is more below: not while she still has something to answer or to eat */
{ const cue = $("#cue"); let last = performance.now(); const busy = () => { last = performance.now(); cue.classList.remove("on"); }; for (const e of ["scroll", "pointerdown", "keydown", "wheel"]) addEventListener(e, busy, { passive: true });
  setInterval(() => { const y = scrollY + innerHeight * .5, at = id => { const s = $(id); return y >= s.offsetTop && y < s.offsetTop + s.offsetHeight; }, here = !document.body.classList.contains("gate") && !document.body.classList.contains("burning") && scrollY + innerHeight < document.documentElement.scrollHeight - 60 && !at("#hello") && !(at("#menu") && !$("#menu").matches(".paid,.still")); cue.classList.toggle("on", here && performance.now() - last > (at("#vara") ? 3600 : 2600)); }, 400); }

/* ---------- "No" is only for show: it slips away before anyone can press it ---------- */
{ const no = $("#noPlans"), yes = $("#toDinner"), page = $("#hello"); let x = 0, y = 0, tries = 0, last = -1e9;
  const near = (r, a, b) => Math.hypot(Math.max(r.left - a, 0, a - r.right), Math.max(r.top - b, 0, b - r.bottom)), over = (l, t, w, h, r, m) => l < r.right + m && l + w > r.left - m && t < r.bottom + m && t + h > r.top - m;
  const flee = (px, py) => {
    const now = performance.now(); if (now - last < 90) return; last = now; tries++; const r = no.getBoundingClientRect(), P = page.getBoundingClientRect(), w = no.offsetWidth, h = no.offsetHeight, cx = r.left + r.width / 2, cy = r.top + r.height / 2, keep = [yes, $("#ask")].map(e => e.getBoundingClientRect()), q = $("#her").getBoundingClientRect(), face = { left: q.left + q.width * .33, right: q.left + q.width * .8, top: q.top + q.height * .14, bottom: q.top + q.height * .64 }, words = $("#plan .pts")?.closest("svg") ? { left: parseFloat(getComputedStyle(page).getPropertyValue("--col")) || 0, right: P.right - 40, top: P.top + P.height * (P.width > P.height ? .14 : .47), bottom: $("#ask").getBoundingClientRect().top } : null, x0 = Math.max(P.left, 0) + 18, x1 = Math.min(P.right, innerWidth) - 18 - w, y0 = Math.max(P.top, 0) + 18, y1 = Math.min(P.bottom, innerHeight) - 18 - h; let best = null, top = -1e9;
    for (let i = 0; i < 120; i++) { if (i >= 90 && best) break; const l = x0 + Math.random() * Math.max(1, x1 - x0), t = y0 + Math.random() * Math.max(1, y1 - y0); if (keep.some(k => over(l, t, w, h, k, 22)) || i < 90 && over(l, t, w, h, face, 6)) continue; const far = Math.hypot(l + w / 2 - px, t + h / 2 - py), hop = Math.hypot(l + w / 2 - cx, t + h / 2 - cy), score = Math.min(far, 420) * 1.5 - Math.abs(hop - 330) * .6 - (words && over(l, t, w, h, words, 0) ? 240 : 0); if (score > top) { top = score; best = [l, t]; } }
    if (!best) return; const s = Math.max(.74, 1 - tries * .035); x += best[0] + w / 2 - (home().x + x); y += best[1] + h / 2 - (home().y + y); no.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; no.style.rotate = (Math.random() * 16 - 8).toFixed(1) + "deg"; no.style.scale = s; yes.style.setProperty("--more", Math.min(.16, tries * .02)); yes.classList.add("sure"); };
  const home = () => { let l = 0, t = 0; for (let e = no; e; e = e.offsetParent) { l += e.offsetLeft; t += e.offsetTop; } return { x: l - scrollX + no.offsetWidth / 2, y: t - scrollY + no.offsetHeight / 2 }; };
  addEventListener("pointermove", e => { if (e.pointerType === "touch" || !page.classList.contains("asked")) return; const r = no.getBoundingClientRect(); if (near(r, e.clientX, e.clientY) < 58) flee(e.clientX, e.clientY); }, { passive: true });
  for (const k of ["pointerdown", "touchstart", "mousedown", "click"]) no.addEventListener(k, e => { e.preventDefault(); e.stopPropagation(); const q = e.touches?.[0] || e; flee(q.clientX || home().x + x, q.clientY || home().y + y); }, { passive: false });
  no.addEventListener("focus", () => yes.focus()); addEventListener("resize", () => { x = y = 0; no.style.translate = no.style.rotate = ""; }); }

/* ---------- the cake: candles go out exactly once ---------- */
const KEY = "hitha-is-" + AGE;
const store = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: () => { try { localStorage.setItem(KEY, "1"); } catch {} } };
if (new URLSearchParams(location.search).has("reset")) { try { localStorage.removeItem(KEY); } catch {} }
let tryAgain = () => {};
/* the birthday page, the minutes and the licence card are painted once, unseen, while the cake is still being prepared; otherwise the page stutters the first time they appear */
const unseen = async () => {
  await cakeIn; await Promise.race([Promise.all([fontsReady, ...["desk.avif", "desk-ink.webp"].map(n => { const i = new Image(); i.src = `scenes/${n}?v=71`; return i.decode(); })]), sleep(1500)]).catch(() => {}); const w = document.createElement("div"); w.className = "unseen"; w.inert = true; for (const s of ["#minutes", "#back"]) { const c = $(s).cloneNode(true); c.querySelectorAll(".drop").forEach(e => e.classList.add("on")); c.querySelectorAll("img").forEach(e => e.removeAttribute("src")); w.append(c); }
  try { w.append(hello.sample()); } catch (e) { console.warn(e); } $("main").append(w); await sleep(320); w.remove();
};
async function party() {
  const box = $("#cake"), title = $("#cakeTitle"), sub = $("#cakeSub"), btn = $("#blow"), open = $("#open"), page = document.body.classList, sound = !CALM && C.sound !== 0 && window.burnSound?.() || (() => {}), GONE = [`There goes ${AGE - 1}`, ""], NEW = [`Hello, ${AGE}`, "Wish received. No take-backs."];
  let grown = !!store.get(), busy = false, puffing = false, puff = 0, tries = 0, cake = null;
  const say = (a, b = "") => { title.textContent = a; sub.textContent = b; title.classList.remove("swap"); void title.offsetWidth; title.classList.add("swap"); };
  const older = () => { btn.className = "link"; btn.textContent = "Blow again"; open.hidden = false; };
  /* where the two sentences she sees during the fire will sit, so they can be painted onto the page that burns */
  const places = () => { const was = [title.textContent, sub.textContent], swap = title.className, r0 = box.getBoundingClientRect(); title.className = ""; const all = [GONE, NEW].map(([a, b]) => { title.textContent = a; sub.textContent = b; const words = []; for (const n of [title, sub]) { const node = n.firstChild; if (!node) continue; const cs = getComputedStyle(n); for (const m of node.data.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(node, m.index); g.setEnd(node, m.index + m[0].length); const r = g.getBoundingClientRect(); words.push({ text: m[0], x: r.left - r0.left, y: r.top - r0.top, w: r.width, h: r.height, font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, color: cs.color, spacing: cs.letterSpacing === "normal" ? "0px" : cs.letterSpacing }); } } const x = Math.min(...words.map(w => w.x)), y = Math.min(...words.map(w => w.y)); return { x, y, w: Math.max(...words.map(w => w.x + w.w)) - x, h: Math.max(...words.map(w => w.y + w.h)) - y, words }; }); [title.textContent, sub.textContent] = was; title.className = swap; return all; };
  /* the flames leave the candles and catch the page: same moment, same spot */
  const burnAway = async turning => {
    busy = true; grown = true; store.set();
    if (cake && !CALM && !cake.lost) { page.replace("gate", "burning"); await cake.burn({ turning, open: () => hello.begin() }); }
    else { say(...(turning ? GONE : NEW)); const A = cake?.A || {}; A.live = A.fire = 0; if (!cake) plainly(); await sleep(CALM ? 900 : 700); $("#flat").textContent = AGE; A.turn = 1; if (turning) { say(...NEW); await sleep(1100); } box.classList.add("fade"); await sleep(CALM ? 0 : 1000); }
    page.remove("burning", "gate"); box.classList.remove("blowing", "fade"); scrollTo(0, $("#hello").offsetTop); hello.begin(); [title.textContent, sub.textContent] = NEW; if (cake && !cake.lost) { cake.relight(); cake.frame(.016, performance.now() / 1000); } older(); open.textContent = "Keep going"; puff = 0; busy = false; opened = true; next();
  };
  const oops = () => { say(C.oops[Math.min(tries, C.oops.length - 1)], tries ? "" : "The candles were only being polite."); tries++; };
  const start = () => { if (busy || puffing || !page.contains("gate") && scrollY > innerHeight * .5) return; if (!box.classList.contains("ready")) return; puffing = true; if (!grown) { box.classList.add("blowing"); sound(); } };
  tryAgain = start; btn.onclick = start; $("#scene").onclick = start;
  open.onclick = () => { if (busy) return; if (!page.contains("gate")) return $("#hello").scrollIntoView({ behavior: CALM ? "auto" : "smooth" }); box.classList.add("blowing"); sound(); puff = .5; setTimeout(() => burnAway(false), CALM ? 0 : 420); };
  if (grown) { tries = 1; say(C.oops[0], "Refreshing doesn’t help."); older(); open.textContent = "Burn this page"; } else say(`Make a wish,\n${C.name}`, `Last few seconds of being ${AGE - 1}.`);
  $("#flat").textContent = grown ? AGE : AGE - 1;
  whileVisible(box, (dt, t) => { if (puffing) { puff += dt * 1.6; if (puff >= 1) { puffing = false; grown ? oops() : burnAway(true); } } else if (grown && !busy) puff = Math.max(0, puff - dt * 3.2); if (cake && !cake.lost) { cake.A.puff = puff; cake.A.quit = +(!grown && puffing); cake.frame(dt, t); } });
  /* the cake comes as soon as it is ready. If that takes too long (a very slow line, a laptop that is busy with something else), she gets the simple one and can go on; the real one still follows when it can */
  const ready = Promise.race([unseen().catch(() => {}), cakeIn.then(() => sleep(1100))]), make = () => window.makeCake({ canvas: $("#scene"), calm: CALM, grown, places, came }), plainly = () => { box.classList.add("noscene"); const i = $("#stillCake"); i.previousElementSibling?.remove(); i.src = `scenes/cake-${grown ? "dark" : "lit"}.webp?v=71`; }, put = c => { if (c.lost) throw new Error("graphics lost"); if (grown) c.relight(); cake = window.cakePage = c; box.classList.remove("noscene"); box.classList.add("lit"); };
  const first = fontsFirst.then(make), limit = Promise.race([sleep(25000), cakeIn.then(() => sleep(8000))]).then(() => { throw new Error("it takes too long"); });
  try { const c = await Promise.race([first, limit]); await ready; put(c); } catch (e) { console.warn("Showing the simple cake:", e); came(); plainly(); first.then(async c => { while (busy || puffing) await sleep(300); put(c); }).catch(() => {}); }
  $("#scene").addEventListener("webglcontextlost", () => { cake = null; plainly(); }); revive($("#scene"), async () => { try { put(await make()); } catch (e) { console.warn("Showing the simple cake:", e); } });
  box.classList.add("ready"); let w = innerWidth, h = innerHeight; addEventListener("resize", () => { if (innerWidth === w && Math.abs(innerHeight - h) < 120) return; w = innerWidth; h = innerHeight; cake?.resize(); hello.resize(); });
}
$("#again").onclick = () => { scrollTo({ top: 0, behavior: CALM ? "auto" : "smooth" }); setTimeout(() => tryAgain(), CALM ? 100 : 1500); };

/* ---------- start ---------- */
const fonts = l => Promise.race([Promise.all(l.map(f => document.fonts.load(f))), sleep(4000)]).catch(() => {}), fontsFirst = fonts(["500 60px 'Bodoni Moda'", "450 18px 'Instrument Sans'", "600 18px 'Instrument Sans'"]), fontsReady = fontsFirst.then(() => fonts(["italic 500 60px 'Bodoni Moda'"]));
if ("scrollRestoration" in history) history.scrollRestoration = "manual"; scrollTo(0, 0);
/* while she is with the cake, the rest of the evening is fetched quietly, one small file at a time and in the order of the evening. In sips, because a large file handed over in one piece holds everything up for a moment; the film waits while the page burns and while the birthday page draws itself */
async function ahead() {
  const sip = async u => { const wait = async () => { while (/film/.test(u) && !quiet && !document.body.classList.contains("gate")) await sleep(250); }; await wait(); const r = (await fetch(u, { priority: "low" })).body.getReader(); while (!(await r.read()).done) await wait(); };
  if (navigator.connection?.saveData) return; await sleep(1800); const D = window.DINNER, V = window.VARA, film = V && innerWidth > innerHeight * 1.05 ? ["small.avif", "far.webp", "film.bin"] : [];
  const turn = f => ["room", "candle", "depth", "tools", "hand", "chicken", "biryani", "dessert", "bill"].findIndex(k => f.includes(k)), PICTURES = "photos";
  for (const u of [...[...(D?.files || [])].sort((a, b) => turn(a) - turn(b)).map(f => `scenes/${f}?v=${D.v}`), PICTURES, "scenes/desk.avif?v=71", ...["write.avif", "stamp.avif", "shade.avif", "ink.webp"].map(n => `scenes/desk-${n}?v=71`), ...film.map(f => `scenes/vara-${f}?v=${V.v}`)]) { if (u === PICTURES) { later.forEach(f => f()); continue; } try { await sip(u); } catch {} }
}
party().then(ahead); calmly(async () => { const root = $("#menu"), words = () => { root.classList.add("still"); ["course", "dish"].forEach((id, i) => $("#" + id).textContent = C.bill[i]); spoken($("#dishLine"), C.bill[2]); }, cook = async (first = 0) => { try { window.dinner = await window.makeDinner({ root, C, calm: CALM, whileVisible, first }); } catch (e) { console.warn("Dinner without the table:", e); words(); } };
  seen(root).then(() => sleep(20000)).then(() => { if (!root.classList.contains("set") && !root.classList.contains("still")) { console.warn("Dinner is late"); words(); } });      /* if the food never comes she can still go on; it is served as soon as it is there */
  revive($("#table"), () => calmly(() => cook(window.dinner?.state().n || 0)), words); await cook(); }, (navigator.hardwareConcurrency || 4) > 3);
})();
