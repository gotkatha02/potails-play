// SKFX: effects for the 11 clubs that are not in the game yet (cards 41-48, 57-130 of docs/CLASS_SKILL_CARDS_TH.md).
// Times follow each card's "จังหวะ" row (t = 0 = button press). Ranges follow its "รูปร่าง" row (1 m = 51.2 px).
// Objects (rugby ball, posts, books, drums, speakers, knives, dumbbells, plates, forge, guns, turret, sandbags, spears, pole, flasks, clock, costume, megaphone, ticket, summons) are left empty: H.obj marks them in the editor.
(function () {
  const S = window.SKFX, H = S.H, K = S.K2, PI = Math.PI, M = 51.2;
  const { J, CUT, cam0, camHit, fwd, pal, burst, slam, streak, tracer, trail, aura, zone, shout, gather, thread, cut, ringCut } = K;
  const boomFx = K.boomFx;
  const X = (a, b) => Object.assign({}, a, b);
  const live = (t, T, fi, fo) => Math.min(1, t / (fi || 0.25), (T - t) / (fo || 0.5));   // fade in / out of a lasting effect

  // ---------- extra building blocks ----------
  // light wedge (cone) spreading forward from (x, y): half-angle half, length len; kind 'sound' = arcs, 'spray' = droplets, 'flame' = licks
  function cone(g, t, x, y, len, half, s, c, P, seed, t0, t1, kind) {
    const u = H.cl((t - t0) / (t1 - t0)), fo = H.cl((t - t1) / 0.25); if (t < t0 || fo >= 1) return 0; const L = len * H.ease(Math.min(1, u * 1.3)), a = 1 - fo;
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.scale(1, 0.7);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, L)); gr.addColorStop(0, H.rgba(P[1], 0.55 * a)); gr.addColorStop(0.5, H.rgba(P[0], 0.32 * a)); gr.addColorStop(1, H.rgba(P[0], 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, Math.max(1, L), -half, half); g.closePath(); g.fill();
    if (kind === 'sound') for (let i = 0; i < 5; i++) { const q = ((t - t0) * 3 + i / 5) % 1, r = len * q; if (t > t1 + 0.1 && q > H.cl((t - t1) * 4)) continue;
      g.strokeStyle = H.rgba(i % 2 ? P[0] : P[1], 0.9 * (1 - q) * a); g.lineWidth = (7 - 4 * q) * s; g.beginPath(); g.arc(0, 0, r, -half * 0.92, half * 0.92); g.stroke(); }
    g.restore();
    H.parts(g, seed, t - t0, { n: c.sparks, x, y, dir: 0, spread: half, speed: len * 2.6, drag: 3, grav: kind === 'spray' ? 500 * s : 0, life: 0.45, size: (kind === 'spray' ? 3.4 : 2.2) * s, kind: kind === 'spray' ? 'ember' : 'line', c1: P[0], c2: P[1], stretch: 1.4, stagger: t1 - t0, sy: 0.7 });
    return a * (1 - u * 0.3);
  }
  // straight beam from (x0, y) forward len, between t0 and t1
  function beam(g, t, x0, y, len, w, s, c, P, seed, t0, t1) {
    if (t < t0 - 0.02 || t > t1 + 0.3) return 0; const on = H.cl((t - t0) / 0.05), off = H.cl((t - t1) / 0.25), a = on * (1 - off), fl = 0.85 + 0.15 * Math.sin(t * 90), ww = w * (1 - off * 0.8) * (0.6 + 0.4 * on) * fl;
    g.save(); g.globalCompositeOperation = 'lighter';
    [[3.2, P[0], 0.16], [2, P[0], 0.32], [1, P[0], 0.85], [0.42, P[1], 1]].forEach(([k, col, al]) => { const gr = g.createLinearGradient(x0, 0, x0 + len, 0); gr.addColorStop(0, H.rgba(col, al * a)); gr.addColorStop(0.85, H.rgba(col, al * a)); gr.addColorStop(1, H.rgba(col, 0));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x0, y - ww * k / 2); g.lineTo(x0 + len, y - ww * k * 0.3); g.lineTo(x0 + len, y + ww * k * 0.3); g.lineTo(x0, y + ww * k / 2); g.fill(); });
    g.restore();
    for (let i = 0; i < 3; i++) H.ring(g, x0 + len * (0.25 + 0.3 * i), y, (t - t0 + i * 0.07) % 0.25 / 0.25 * (a > 0.1), { r0: ww * 0.4, r1: ww * 1.6, w: 2.5 * s, life: 1, c1: P[0], c2: P[1], sy: 1.8 });
    H.glow(g, x0, y, ww * 3 * c.glow, P[0], a); H.star(g, x0, y, ww * 2.6, P[1], a, t * 3);
    H.parts(g, seed, t - t0, { n: c.sparks, x: x0 + len * 0.5, y, dir: 0, spread: PI, speed: 300 * s, drag: 3, life: 0.4, size: 2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: t1 - t0 });
    return a;
  }
  // jagged lightning between two points (re-drawn 30 times a second)
  function bolt(g, x0, y0, x1, y1, w, P, a, seed, t) { if (a <= 0) return; const n = 9, fr = Math.floor(t * 30), pts = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (let i = 1; i < n; i++) { const o = (H.rnd(seed + fr, i) - 0.5) * L * 0.22; pts.push([x0 + dx * i / n + nx * o, y0 + dy * i / n + ny * o]); } pts.push([x1, y1]);
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
    [[4, P[0], 0.25], [2, P[0], 0.7], [0.8, P[1], 1]].forEach(([k, col, al]) => { g.strokeStyle = col; g.globalAlpha = al * a; g.lineWidth = w * k; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); });
    g.restore(); }
  // position on an arc throw from (x0, y0) to (x1, y1) with height h at u 0..1
  const lob = (u, x0, y0, x1, y1, h) => { u = H.cl(u); const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u - Math.sin(u * PI) * h, dx = x1 - x0, dy = (y1 - y0) - Math.cos(u * PI) * PI * h; return [x, y, Math.atan2(dy, dx)]; };
  // something thrown along a lob: trail + object spot; returns the landing time progress
  function lobFx(g, t, t0, T, x0, y0, x1, y1, h, s, c, P, seed, o, label, r) { const u = (t - t0) / T; if (u < 0 || u > 1) return; const [x, y, a] = lob(u, x0, y0, x1, y1, h);
    trail(g, t, x, y, a, 110 * s, 9 * s, s, c, P, seed); H.glow(g, x1, y1, 50 * s * u, P[0], 0.5 * u, 0.62); H.ring(g, x1, y1, (u * 2) % 1, { r0: 50 * s, r1: 15 * s, w: 2 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 }); H.obj(g, o, x, y, (r || 12) * s, label); }
  // something falling from the sky onto (x, y): growing shadow + warning ring, lands at tl
  function fall(g, t, tl, x, y, r, s, c, P, seed, o, label) { if (t < tl) { const q = H.cl(t / tl); g.save(); g.fillStyle = 'rgba(0,0,0,' + (0.15 + 0.35 * q) + ')'; g.beginPath(); g.ellipse(x, y, r * (0.3 + 0.7 * q), r * 0.62 * (0.3 + 0.7 * q), 0, 0, PI * 2); g.fill(); g.restore();
      H.ring(g, x, y, (t * 3) % 1, { r0: r, r1: r * 0.3, w: 3 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 }); const hy = y - 420 * s * (1 - H.easeIn(q)); H.parts(g, seed + 50, t, { n: 10, x, y: hy, dir: -PI / 2, spread: 0.3, speed: 200 * s, drag: 2, life: 0.25, size: 2 * s, kind: 'line', c1: P[1], stretch: 2, stagger: tl });
      H.obj(g, o, x, hy, r * 0.6, label); return 0; }
    return slam(g, t - tl, x, y, r, s, c, P, seed, o); }
  // orbs flowing from (x0, y0) to (x1, y1) (drain / steal)
  function flow(g, t, x0, y0, x1, y1, n, dur, s, P, seed, a) { if (a <= 0) return; for (let i = 0; i < n; i++) { const q = ((t / dur) + i / n) % 1, wob = Math.sin(q * PI) * (H.rnd(seed, i) - 0.5) * 120 * s, x = x0 + (x1 - x0) * H.easeIn(q), y = y0 + (y1 - y0) * q - Math.sin(q * PI) * 50 * s + wob * 0.3;
      H.glow(g, x, y, 16 * s, P[0], a * (1 - q * 0.4)); H.glow(g, x, y, 6 * s, P[1], a); } }
  // music notes rising (drawn as code glyphs)
  function notes(g, seed, t, x, y, n, s, P, a, spread) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const ph = (t * 0.7 + H.rnd(seed, i)) % 1, nx = x + (H.rnd(seed, i + 9) - 0.5) * (spread || 120) * s + Math.sin(ph * 6 + i) * 12 * s, ny = y - ph * 110 * s, al = Math.sin(ph * PI) * a;
      g.fillStyle = H.rgba(i % 2 ? P[0] : P[1], al); g.strokeStyle = g.fillStyle; g.lineWidth = 2 * s; g.save(); g.translate(nx, ny); g.rotate(-0.3); g.beginPath(); g.ellipse(0, 0, 6 * s, 4.5 * s, 0, 0, PI * 2); g.fill(); g.restore();
      g.beginPath(); g.moveTo(nx + 5 * s, ny - 2 * s); g.lineTo(nx + 5 * s, ny - 20 * s); if (i % 3 === 0) g.lineTo(nx + 13 * s, ny - 15 * s); g.stroke(); } g.restore(); }
  // three parallel claw slashes at (x, y)
  function claws(g, t, x, y, len, ang, s, c, P, seed) { if (t < 0 || t > 0.35) return; const q = H.cl(t / 0.06), fa = H.cl((t - 0.08) / 0.25);
    for (let i = -1; i <= 1; i++) { const ox = Math.cos(ang + PI / 2) * i * 14 * s, oy = Math.sin(ang + PI / 2) * i * 14 * s, hx = Math.cos(ang) * len / 2, hy = Math.sin(ang) * len / 2;
      tracer(g, t + 0.02, x + ox - hx, y + oy - hy, x + ox + hx * (0.6 + 0.4 * q), y + oy + hy * (0.6 + 0.4 * q), 5 * s * (1 - fa), s, X(c, { sparks: 0 }), P, seed + i, 0.06); } }
  // spinning column of wind
  function tornado(g, t, x, y, r, h, s, c, P, seed, a) { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const q = i / 8, rr = r * (0.35 + 0.75 * q), yy = y - h * q, ph = t * 9 + i * 0.7;
      for (const back of [1, 0]) { g.strokeStyle = H.rgba(back ? P[0] : P[1], (back ? 0.25 : 0.75) * a * (1 - q * 0.3)); g.lineWidth = (2.5 + 2 * (1 - q)) * s; g.beginPath(); g.ellipse(x + Math.sin(t * 3 + q * 2) * 10 * s, yy, rr, rr * 0.3, 0, back ? ph + PI : ph, back ? ph + PI * 1.8 : ph + PI * 0.8); g.stroke(); } }
    g.restore(); H.glow(g, x, y, r * 1.2 * c.glow, P[0], 0.4 * a, 0.62);
    H.parts(g, seed, t % 0.8, { n: c.embers, x, y: y - h * 0.3, dir: -PI / 2, spread: 0.7, speed: 260 * s, drag: 1, grav: -80 * s, life: 0.8, size: 2.6 * s, kind: 'shard', c1: P[0], c2: P[1], stagger: 0.8 }); }
  // dark storm cloud above (x, y)
  function cloud(g, t, x, y, r, s, a, seed, col) { if (a <= 0) return; g.save(); for (let i = 0; i < 9; i++) { const u = H.rnd(seed, i), cx = x + (u - 0.5) * r * 1.6, cy = y + (H.rnd(seed, i + 9) - 0.5) * r * 0.3 + Math.sin(t * 1.5 + i) * 4 * s, R = r * (0.35 + 0.25 * H.rnd(seed, i + 19));
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R); gr.addColorStop(0, H.rgba(col || '#3a4258', 0.75 * a)); gr.addColorStop(1, H.rgba(col || '#3a4258', 0)); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, PI * 2); g.fill(); } g.restore(); }
  // a big puff of coloured smoke
  function puff(g, t, x, y, r, s, c, col, seed, alpha) { H.smoke(g, seed, t, { n: c.smoke * 2, x, y, dir: 0, spread: PI, speed: r, rise: 30 * s, size: r * 0.55, life: 1.2, col, alpha: alpha || 0.6, stagger: 0.08 }); }
  // a lasting ring of light round an object on the ground
  function plinth(g, t, x, y, r, s, P, a) { H.glow(g, x, y, r * 1.4, P[0], 0.45 * a, 0.62); H.rim(g, x, y, r, P[0], a, 0.62, r * 0.35); }
  // fan of tracers
  function fan(g, t, t0, n, half, len, w, s, c, P, seed, dur, y0) { for (let i = 0; i < n; i++) { const a = n > 1 ? -half + 2 * half * i / (n - 1) : 0; tracer(g, t - t0 - i * 0.01, 25 * s, (y0 || -45) * s, 25 * s + Math.cos(a) * len, (y0 || -45) * s + Math.sin(a) * len * 0.7, w, s, X(c, { sparks: c.sparks / n }), P, seed + i, dur); } }
  const D = { x: 190, y: 0 };
  const tx = (o, s) => (o.tx != null ? o.tx : D.x) * s, ty = (o, s) => (o.ty != null ? o.ty : D.y) * s;
  const add = (id, club, name, life, defs, draw) => S.add(id, { name: club + ' · ' + name, life, defaults: J(defs || {}), draw });

  // ================= RUGBY (41-48) =================
  add('c41', 'รักบี้', 'แทคเกิลพุ่งชน', 1.4, { len: [307, 100, 500, 'ระยะพุ่ง 6 ม.'], shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'] }, (g, x, y, f, t, P, k, o, c) => {
    const s = k * c.size, L = c.len * s, E = pal(P, 'earth', o), cam = cam0(E); fwd(g, x, y, f);
    gather(g, t, 10 * s, -30 * s, 0.15, s, X(c, { embers: c.embers * 0.6 }), E, 4100);
    H.smoke(g, 4101, t - 0.15, { n: c.smoke * 2, x: L * 0.5, y: 0, dir: PI, spread: 0.4, speed: 200 * s, rise: 25 * s, size: 34 * s, life: 0.9, col: '#b58a5a', alpha: 0.45, stagger: 0.3 });
    streak(g, t - 0.15, 0, L, -38 * s, 50 * s, s, c, E, 4102, 0.3);
    H.parts(g, 4103, t - 0.15, { n: c.shards, x: L * 0.5, y: 0, dir: -PI / 2, spread: 1.2, speed: 280 * s, drag: 2, grav: 800 * s, life: 0.6, size: 4 * s, kind: 'shard', c1: '#7aa050', c2: '#b58a5a', add: false, stagger: 0.3 });   // grass bits kicked up
    camHit(cam, c, burst(g, t - 0.45, L + 20 * s, -40 * s, 0, s, c, E, 4104, 1.7, o, 0), 1.6, 1);
    [-1, 1].forEach((sd, i) => H.parts(g, 4105 + i, t - 0.3, { n: c.sparks * 0.4, x: L * 0.6, y: -30 * s, dir: sd * PI / 2, spread: 0.5, speed: 500 * s, drag: 3, life: 0.4, size: 2.4 * s, kind: 'spark', c1: E[0], c2: E[1] }));
    return cam; });
  add('c42', 'รักบี้', 'สครัมดัน', 1.2, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o); fwd(g, x, y, f);
    gather(g, t, 20 * s, -35 * s, 0.2, s, c, E, 4200); const a = cone(g, t, 20 * s, -30 * s, 154 * s, PI / 3, s, c, E, 4201, 0.2, 0.6, 'push');
    for (let i = 0; i < 1; i++) H.ring(g, 30 * s, 0, t - 0.2 - i * 0.12, { r0: 30 * s, r1: 160 * s, w: 6 * s, life: 0.35, c1: E[0], c2: E[1], sy: 0.62 });
    H.smoke(g, 4202, t - 0.2, { n: c.smoke * 1.5, x: 120 * s, y: 0, dir: 0, spread: 0.9, speed: 150 * s, rise: 20 * s, size: 30 * s, life: 0.8, col: '#b58a5a', alpha: 0.4, stagger: 0.4 });
    const ar = H.cl((t - 0.2) / 0.2) * H.cl((1.2 - t) / 0.3); plinth(g, t, 0, 0, 55 * s, s, S.PAL.steel, ar); H.glow(g, 0, -40 * s, 60 * s, S.PAL.steel[0], 0.3 * ar);
    return { shake: c.shake * 0.5 * a, zoom: 0, flash: 0 }; });
  add('c43', 'รักบี้', 'รถถังมนุษย์', 3, { T: [3, 1, 6, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), T = o.T || c.T, a = live(t, T, 0.15, 0.3); fwd(g, x, y, f);
    aura(g, t, T, 77 * s, s, c, E, 4300, 28); H.glow(g, 30 * s, -40 * s, 70 * s * c.glow, E[0], 0.4 * a);
    H.parts(g, 4301, t % 0.3, { n: c.lines, x: 60 * s, y: -40 * s, dir: PI, spread: 0.3, speed: 700 * s, drag: 3, life: 0.25, size: 2 * s, kind: 'line', c1: E[1], stretch: 2, stagger: 0.3 });
    const tk = (t % 0.3) / 0.3; H.ring(g, 0, 0, tk, { r0: 30 * s, r1: 80 * s, w: 4 * s, life: 1, c1: E[0], c2: E[1], sy: 0.62 }); return { shake: c.shake * 0.2 * a * (1 - tk), zoom: 0, flash: 0 }; });
  add('c44', 'รักบี้', 'ตั้งรับสครัม', 4, { T: [3, 1, 6, 'เวลาตั้งรับ (วิ)'], shake: [16, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, St = S.PAL.steel, E = pal(P, 'earth', o), T = c.T, a = t < T ? live(t, T + 0.01, 0.2, 0.01) : 0, cam = cam0(E); fwd(g, x, y, f);
    if (a > 0) { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const ang = i / 6 * PI * 2 + t * 0.6; g.strokeStyle = H.rgba(St[1], 0.6 * a); g.lineWidth = 2 * s; g.beginPath(); g.ellipse(0, -40 * s, 60 * s, 70 * s, 0, ang, ang + 0.8); g.stroke(); } g.restore();
      H.glow(g, 0, -40 * s, 80 * s * c.glow, St[0], 0.35 * a * (1 + 0.6 * (t / T))); plinth(g, t, 0, 0, 60 * s, s, St, a);
      H.parts(g, 4400, t % 0.7, { n: c.embers, x: 0, y: -40 * s, dir: 0, spread: PI, speed: -120 * s, drag: 0, life: 0.7, size: 2.6 * s, kind: 'ember', c1: E[0], c2: E[1], stagger: 0.7 }); }
    camHit(cam, c, slam(g, t - T, 0, 0, 154 * s, s, c, E, 4401, o), 1.6, 1); burst(g, t - T, 0, -45 * s, 0, s, X(c, { smoke: 0 }), E, 4402, 1.4, o); return cam; });
  add('c45', 'รักบี้', 'แทคเกิลบ้าคลั่ง', 1.3, { shake: [16, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), X1 = tx(o, s) + 40 * s, cam = cam0(R); fwd(g, x, y, f);
    gather(g, t, 0, -20 * s, 0.1, s, X(c, { embers: c.embers * 0.5 }), R, 4500);
    if (t > 0.1 && t < 0.4) { const [hx, hy, a] = lob((t - 0.1) / 0.3, 0, -40 * s, X1, -40 * s, 110 * s); trail(g, t, hx, hy, a, 150 * s, 22 * s, s, c, R, 4501); }
    camHit(cam, c, slam(g, t - 0.4, X1, 0, 128 * s, s, c, R, 4502, o), 1.6, 1);
    H.parts(g, 4503, t - 0.4, { n: 6, x: 0, y: -110 * s, dir: -PI / 2, spread: 0.4, speed: 80 * s, drag: 1, life: 0.7, size: 5 * s, kind: 'ember', c1: R[0], c2: R[1] }); return cam; });   // three rage sparks = +3
  add('c46', 'รักบี้', 'ระเบิดโทสะ', 1.3, { rage: [5, 0, 10, 'โทสะที่ใช้ (ตัวอย่าง)'], shake: [18, 0, 25, 'จอสั่น (px)'], flash: [0.3, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size * (0.8 + 0.06 * c.rage), R = pal(P, 'blood', o), cam = cam0(R); fwd(g, x, y, f);
    if (t < 0.3) { const q = t / 0.25; for (let i = 0; i < 14; i++) { const u = H.rnd(4600, i) * PI * 2, d = (1 - H.easeIn(q)) * 160 * s; H.smoke(g, 4601 + i, 0.1, { n: 1, x: Math.cos(u) * d, y: -40 * s + Math.sin(u) * d * 0.6, dir: 0, spread: 0, speed: 0, rise: 0, size: 26 * s, life: 1, col: '#a01020', alpha: 0.55 * q }); }
      H.glow(g, 0, -45 * s, 70 * s * q, R[0], q); }
    camHit(cam, c, slam(g, t - 0.3, 0, 0, 205 * s, s, c, R, 4602, o), 1.8, 1); shout(g, t - 0.3, 260 * s, s, X(c, { distort: c.distort * 1.5 }), R, 4603, o);
    H.parts(g, 4604, t - 0.35, { n: 18, x: 0, y: -20 * s, dir: -PI / 2, spread: 0.5, speed: 120 * s, drag: 1, grav: -40 * s, life: 0.9, size: 5 * s, kind: 'ember', c1: '#ff6a7a', c2: '#ffe0e0' }); return cam; });   // healing motes
  add('c47', 'รักบี้', 'เตะลูกไฟ', 1.4, { dist: [460, 200, 600, 'ระยะเตะ 9 ม.'], shake: [14, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, F = pal(P, 'fire', o), X1 = (o.tx != null ? o.tx : c.dist) * s, cam = cam0(F); fwd(g, x, y, f);
    burst(g, t - 0.18, 30 * s, -10 * s, 0, s, X(c, { smoke: c.smoke * 0.4, sparks: c.sparks * 0.5 }), F, 4700, 0.6, o, -0.6);
    lobFx(g, t, 0.2, 0.55, 30 * s, -20 * s, X1, 0, 200 * s, s, X(c, { embers: c.embers * 1.5 }), F, 4701, o, 'ลูกรักบี้', 14);
    camHit(cam, c, boomFx(g, t - 0.75, X1, 0, 128 * s, s, X(c, { smokeCol: '#3a2a28' }), F, 4702, o), 1.4, 1); return cam; });
  add('c48', 'รักบี้', 'ปักเสาประตูไฟ', 8, { T: [8, 2, 15, 'เวลา (วิ)'], range: [358, 150, 500, 'ระยะยิง 7 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, F = pal(P, 'fire', o), T = o.T || c.T, a = live(t, T, 0.3, 0.6), px = 60 * s; fwd(g, x, y, f);
    slam(g, t - 0.3, px, 0, 90 * s, s, X(c, { smoke: c.smoke * 0.6 }), F, 4800, o);
    g.save(); g.globalAlpha = a; zone(g, t, T, px, 0, c.range * s, s, X(c, { embers: c.embers * 0.4 }), F, 4801);
    H.parts(g, 4802, t % 1, { n: c.embers * 1.4, x: px, y: -120 * s, dir: -PI / 2, spread: 0.6, speed: 90 * s, drag: 0.8, grav: -50 * s, life: 1, size: 3.4 * s, kind: 'ember', c1: F[0], c2: F[1], stagger: 1 }); H.glow(g, px, -110 * s, 70 * s * c.glow, F[0], 0.6); g.restore(); if (t > 0.3 && t < T) { g.save(); g.globalAlpha = a; H.obj(g, o, px, -30 * s, 30 * s, 'เสาประตูไฟ'); g.restore(); }
    H.obj(g, o, px, -80 * s, 26 * s, 'เสาประตู');
    const sh = t % 1, n = Math.floor(t); if (t >= 1 && t < T) { const tg = [[190, 0], [250, 60], [235, -60]][n % 3]; tracer(g, sh, px, -120 * s, tg[0] * s, (tg[1] - 40) * s, 9 * s, s, X(c, { sparks: 6 }), F, 4803 + n, 0.12); burst(g, sh - 0.12, tg[0] * s, (tg[1] - 40) * s, tg[1] * s, s, X(c, { smoke: 2, sparks: 10, shards: 3 }), F, 4810 + n, 0.6, o); }
    return null; });

  // ================= LIBRARY (57-64) =================
  function page(g, x, y, a, s, P, al) { g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = al; g.globalCompositeOperation = 'lighter'; H.glow(g, 0, 0, 22 * s, P[0], 0.7); g.fillStyle = H.rgba(P[1], 0.9); g.fillRect(-9 * s, -6 * s, 18 * s, 12 * s);
    g.strokeStyle = H.rgba(P[0], 0.8); g.lineWidth = 1 * s; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(-6 * s, i * 3 * s); g.lineTo(6 * s, i * 3 * s); g.stroke(); } g.restore(); }   // a glowing page = a light shape, not an object picture
  add('c57', 'ห้องสมุด', 'หน้ากระดาษบินว่อน', 1.2, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'paper', o); fwd(g, x, y, f); H.obj(g, o, 25 * s, -45 * s, 14 * s, 'หนังสือ');
    gather(g, t, 25 * s, -50 * s, 0.15, s, X(c, { embers: 8 }), Pp, 5700);
    const T = [[190, 0], [250, 60], [235, -60]]; T.forEach((q, i) => { const t0 = 0.15 + i * 0.08, d = Math.hypot(q[0] - 25, q[1] + 5), dur = d / (14 * M), u = (t - t0) / dur; if (u < 0) return;
      if (u < 1) { const bend = Math.sin(u * PI) * (i - 1) * 70 * s, px = 25 * s + (q[0] * s - 25 * s) * u, py = -50 * s + ((q[1] - 40) * s + 50 * s) * u + bend; trail(g, t, px, py, Math.atan2((q[1] - 40) * s + 50 * s, q[0] * s) + (i - 1) * Math.cos(u * PI) * 0.6, 70 * s, 6 * s, s, X(c, { embers: 4 }), Pp, 5701 + i); page(g, px, py, t * 14 + i, s, Pp, 1); }
      else burst(g, t - t0 - dur, q[0] * s, (q[1] - 40) * s, q[1] * s, s, X(c, { smoke: 2, sparks: 14, shards: 6 }), Pp, 5710 + i, 0.6, o); }); return null; });
  add('c58', 'ห้องสมุด', 'หนังสือทับ', 1.4, { shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'paper', o), cam = cam0(Pp); fwd(g, x, y, f);
    camHit(cam, c, fall(g, t, 0.5, tx(o, s) + 40 * s, 0, 128 * s, s, c, Pp, 5800, o, 'หนังสือยักษ์'), 1.6, 1);
    for (let i = 0; i < 10; i++) { const tt = t - 0.5 - i * 0.03; if (tt < 0 || tt > 1) continue; const u = H.rnd(5801, i) * PI * 2, d = 40 + 160 * tt; page(g, tx(o, s) + 40 * s + Math.cos(u) * d * s, -30 * s + Math.sin(u) * d * 0.5 * s - 90 * s * tt + 200 * s * tt * tt, tt * 8 + i, s, Pp, 1 - tt); } return cam; });
  add('c59', 'ห้องสมุด', 'เปิดเรื่องอัศวิน', 1.4, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'paper', o); fwd(g, x, y, f); H.obj(g, o, 20 * s, -40 * s, 14 * s, 'หนังสือ');
    gather(g, t, 20 * s, -45 * s, 0.4, s, c, Pp, 5900); [[-70, 40], [90, 40]].forEach((q, i) => { const tt = t - 0.4; if (tt < 0) return; const up = H.ease(tt / 0.4);
      tracer(g, tt, 20 * s, -45 * s, q[0] * s, -30 * s, 5 * s, s, X(c, { sparks: 4 }), Pp, 5901 + i, 0.15); H.glow(g, q[0] * s, q[1] * s, 60 * s, Pp[0], 0.6 * (1 - H.cl((tt - 0.6) / 0.5)), 0.62);
      for (let j = 0; j < 8; j++) page(g, q[0] * s + (H.rnd(5902, j + i * 9) - 0.5) * 50 * s, q[1] * s - up * 70 * s * H.rnd(5903, j + i * 9), j * 0.7 + tt * 3, s * 0.8, Pp, (1 - up) * 0.9);
      slam(g, tt - 0.35, q[0] * s, q[1] * s, 60 * s, s, X(c, { sparks: 10 }), Pp, 5904 + i, o); H.obj(g, o, q[0] * s, q[1] * s - 40 * s, 22 * s, 'อัศวินกระดาษ'); }); return null; });
  add('c60', 'ห้องสมุด', 'มังกรกระดาษ', 10, { T: [10, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'paper', o), F = S.PAL.fire, T = o.T || c.T, a = live(t, T, 0.5, 0.6); fwd(g, x, y, f);
    const dx = Math.cos(t * 1.6) * 70 * s, dy = -150 * s + Math.sin(t * 3.2) * 14 * s; g.save(); g.globalAlpha = a; trail(g, t, dx, dy, t * 1.6 + PI / 2 * (Math.sin(t * 1.6) > 0 ? 1 : -1), 70 * s, 7 * s, s, X(c, { embers: 6 }), Pp, 6000); g.restore();
    H.obj(g, o, dx, dy, 22 * s, 'มังกรกระดาษ'); if (t < 0.5) gather(g, t, 0, -150 * s, 0.5, s, c, Pp, 6001);
    const n = Math.floor(t / 1.5), ft = t - n * 1.5; if (n >= 1 && t < T) { const tg = [[190, 0], [250, 60], [235, -60]][n % 3]; const ang = Math.atan2((tg[1] - 40) * s - dy, tg[0] * s - dx);
      g.save(); g.translate(dx, dy); g.rotate(ang); cone(g, ft, 0, 0, 154 * s, 0.32, s, X(c, { sparks: c.sparks * 0.5 }), F, 6002 + n, 0, 0.35, 'flame'); g.restore(); burst(g, ft - 0.2, tg[0] * s, (tg[1] - 40) * s, tg[1] * s, s, X(c, { smoke: 3, sparks: 10, shards: 3 }), F, 6010 + n, 0.6, o); }
    return null; });
  add('c61', 'ห้องสมุด', 'หน้าตำราธาตุ', 1.4, { el: [0, 0, 2, 'ธาตุ 0 ไฟ · 1 น้ำแข็ง · 2 สายฟ้า'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, el = Math.round(o.el != null ? o.el : c.el), E = [S.PAL.fire, S.PAL.ice, S.PAL.bolt][el], cam = cam0(E); fwd(g, x, y, f); H.obj(g, o, 20 * s, -45 * s, 14 * s, 'ตำรา');
    gather(g, t, 20 * s, -50 * s, 0.2, s, X(c, { embers: 10 }), E, 6100); page(g, 20 * s, -60 * s - 30 * s * H.ease(t / 0.15), t * 20, s, E, H.cl(1 - t / 0.25));
    if (el === 0) { const X1 = tx(o, s); if (t > 0.2 && t < 0.45) { const u = (t - 0.2) / 0.25; trail(g, t, 20 * s + (X1 - 20 * s) * u, -50 * s + 10 * s * u, 0.05, 110 * s, 16 * s, s, c, E, 6101); }
      camHit(cam, c, boomFx(g, t - 0.45, X1, 0, 102 * s, s, X(c, { smokeCol: '#3a2a28' }), E, 6102, o), 1.2, 1); }
    else if (el === 1) { beam(g, t, 20 * s, -40 * s, 410 * s, 20 * s, s, c, E, 6103, 0.2, 0.35); for (let i = 0; i < 6; i++) H.parts(g, 6104 + i, t - 0.22 - i * 0.02, { n: 4, x: (60 + i * 60) * s, y: -40 * s, dir: -PI / 2, spread: 1.2, speed: 200 * s, drag: 2, grav: 400 * s, life: 0.5, size: 4 * s, kind: 'shard', c1: E[1], c2: E[0] }); cam.shake = c.shake * H.cl(1 - (t - 0.2) / 0.3) * (t > 0.2); }
    else { const pts = [[20, -50], [190, -40], [250, 20], [235, -100]]; for (let i = 0; i < 3; i++) { const tt = t - 0.2 - i * 0.07; bolt(g, pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s, 4 * s, E, H.cl(1 - tt / 0.25) * (tt > 0), 6105 + i, t); burst(g, tt, pts[i + 1][0] * s, pts[i + 1][1] * s, (pts[i + 1][1] + 40) * s, s, X(c, { smoke: 2, sparks: 14 }), E, 6110 + i, 0.6, o); }
      cam.shake = c.shake * 0.8 * H.cl(1 - (t - 0.2) / 0.3) * (t > 0.2); }
    return cam; });
  add('c62', 'ห้องสมุด', 'บทผสมธาตุ', 1.3, { shake: [15, 0, 25, 'จอสั่น (px)'], flash: [0.28, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, cam = cam0(P); fwd(g, x, y, f); const Ls = [S.PAL.fire, S.PAL.ice, S.PAL.bolt];
    if (t < 0.35) Ls.forEach((E, i) => { const a = t * 12 + i * 2.1; page(g, 20 * s + Math.cos(a) * 30 * s, -50 * s + Math.sin(a) * 14 * s, a, s, E, H.cl(t / 0.1)); });
    const X1 = tx(o, s), Y1 = ty(o, s) - 40 * s; Ls.forEach((E, i) => { const tt = t - 0.35 - i * 0.04; burst(g, tt, X1 + (i - 1) * 30 * s, Y1 + (i % 2) * 15 * s, ty(o, s), s, X(c, { smoke: 3, sparks: c.sparks * 0.5 }), E, 6200 + i, 0.9, o); });
    camHit(cam, c, slam(g, t - 0.4, X1, ty(o, s), 128 * s, s, c, S.PAL.gold, 6203, o), 1.5, 1); return cam; });
  add('c63', 'ห้องสมุด', 'ตราห้ามยืม', 8.4, { T: [8, 2, 15, 'เวลาสาป (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, V = pal(P, 'shadow', o), X1 = tx(o, s), R = 154 * s, T = (o.T || c.T) + 0.3, cam = cam0(V); fwd(g, x, y, f);
    camHit(cam, c, fall(g, t, 0.3, X1, 0, R * 0.6, s, X(c, { sparks: c.sparks * 0.5 }), V, 6300, o, 'ตราประทับ'));
    if (t > 0.3) { g.save(); g.globalAlpha = live(t - 0.3, T - 0.3, 0.2, 0.6); zone(g, t, T, X1, 0, R, s, X(c, { embers: c.embers * 0.5 }), V, 6301);
      for (let i = 0; i < 6; i++) { const ph = (t * 0.5 + i / 6) % 1, u = H.rnd(6302, i) * PI * 2, d = R * 0.6 * H.rnd(6303, i); H.parts(g, 6304 + i, ph, { n: 3, x: X1 + Math.cos(u) * d, y: Math.sin(u) * d * 0.62, dir: PI / 2, spread: 0.2, speed: 40 * s, drag: 0, life: 1, size: 3 * s, kind: 'ember', c1: V[0], c2: V[2], add: false }); } g.restore(); }
    return cam; });
  add('c64', 'ห้องสมุด', 'หนังสือต้องห้าม', 4.3, { T: [4, 1, 8, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, V = pal(P, 'shadow', o), R = pal(P, 'blood', o), T = (o.T || c.T) + 0.25, X1 = tx(o, s), Y1 = ty(o, s) - 45 * s, a = t > 0.25 ? live(t - 0.25, T - 0.25, 0.2, 0.4) : 0; fwd(g, x, y, f);
    H.obj(g, o, 20 * s, -45 * s, 14 * s, 'หนังสือดำ'); gather(g, t, 20 * s, -50 * s, 0.25, s, X(c, { embers: 10 }), V, 6400);
    if (a > 0) { for (let i = 0; i < 6; i++) { const u = t * 2.4 + i * PI / 3; g.save(); g.globalAlpha = a; page(g, X1 + Math.cos(u) * 50 * s, Y1 + Math.sin(u) * 20 * s, u, s, V, 1); g.restore(); }
      H.glow(g, X1, Y1, 70 * s * c.glow, V[0], 0.4 * a); flow(g, t, X1, Y1, 0, -45 * s, 5, 0.5, s, R, 6401, a); thread(g, 20 * s, -50 * s, X1, Y1, 2 * s, V, 0.6 * a, 10 * s, t);
      const tk = ((t - 0.25) % 0.5) / 0.5; H.ring(g, X1, Y1, tk, { r0: 50 * s, r1: 8 * s, w: 3 * s, life: 1, c1: V[0], c2: V[1] }); H.glow(g, 0, -45 * s, 50 * s, R[0], 0.4 * a * (1 - tk)); }
    return null; });

  // ================= MUSIC (65-72) =================
  add('c65', 'ดนตรี', 'คลื่นเสียงแตร', 0.9, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o); fwd(g, x, y, f); H.obj(g, o, 30 * s, -50 * s, 16 * s, 'แตร');
    gather(g, t, 30 * s, -50 * s, 0.15, s, X(c, { embers: 8 }), Gd, 6500); const a = cone(g, t, 30 * s, -45 * s, 256 * s, PI / 4, s, c, Gd, 6501, 0.2, 0.45, 'sound');
    notes(g, 6502, t, 140 * s, -60 * s, 8, s, Gd, H.cl((t - 0.2) / 0.1) * H.cl((0.9 - t) / 0.3), 200); if (t > 0.2 && t < 0.5) H.distort(g, o.src, 150 * s, -45 * s, 140 * s, 80 * s, c.distort, t); return { shake: c.shake * 0.5 * a, zoom: 0, flash: 0 }; });
  add('c66', 'ดนตรี', 'กลองกระแทก', 1.2, { shake: [15, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), cam = cam0(Gd); fwd(g, x, y, f); H.obj(g, o, 30 * s, -25 * s, 24 * s, 'กลองใหญ่');
    gather(g, t, 30 * s, -70 * s, 0.25, s, X(c, { embers: 8 }), Gd, 6600); camHit(cam, c, slam(g, t - 0.25, 30 * s, 0, 154 * s, s, c, Gd, 6601, o), 1.5, 1);
    for (let i = 0; i < 1; i++) H.ring(g, 30 * s, -25 * s, t - 0.25 - i * 0.05, { r0: 20 * s, r1: 140 * s, w: 5 * s, life: 0.35, c1: Gd[0], c2: Gd[1], sy: 1 }); notes(g, 6602, t - 0.25, 30 * s, -60 * s, 6, s, Gd, H.cl(1 - (t - 0.25) / 0.8) * (t > 0.25)); return cam; });
  add('c67', 'ดนตรี', 'เวทีศักดิ์สิทธิ์', 6.3, { T: [6, 2, 12, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), T = (o.T || c.T) + 0.3, R = 179 * s; fwd(g, x, y, f);
    slam(g, t, 0, 0, R, s, X(c, { sparks: c.sparks * 0.5, smoke: c.smoke * 0.4 }), Gd, 6700, o); zone(g, t, T, 0, 0, R, s, c, Gd, 6701);
    const a = live(t, T, 0.3, 0.6); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const u = i * PI / 2 + t * 0.4; const lx = Math.cos(u) * R * 0.85, ly = Math.sin(u) * R * 0.52; const gr = g.createLinearGradient(lx, ly - 220 * s, lx, ly); gr.addColorStop(0, H.rgba(Gd[0], 0)); gr.addColorStop(1, H.rgba(Gd[0], 0.35)); g.fillStyle = gr; g.beginPath(); g.moveTo(lx - 8 * s, ly - 220 * s); g.lineTo(lx + 8 * s, ly - 220 * s); g.lineTo(lx + 30 * s, ly); g.lineTo(lx - 30 * s, ly); g.fill(); } g.restore();   // spotlights
    notes(g, 6702, t, 0, -10 * s, 10, s, Gd, a, R * 1.6 / s); const tk = (t % 0.5) / 0.5; H.ring(g, 0, 0, tk, { r0: R * 0.2, r1: R, w: 3 * s, life: 1, c1: Gd[0], c2: Gd[1], sy: 0.62 });
    H.parts(g, 6703, t % 1, { n: 6, x: 0, y: -40 * s, dir: -PI / 2, spread: 0.4, speed: 80 * s, drag: 1, grav: -40 * s, life: 1, size: 4 * s, kind: 'ember', c1: '#7aff9a', c2: '#e8fff0', stagger: 1 }); return null; });   // green heal motes
  add('c68', 'ดนตรี', 'ไฮโน้ตทะลุ', 1.2, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pk = pal(P, 'pink', o); fwd(g, x, y, f);
    gather(g, t, 25 * s, -60 * s, 0.3, s, c, Pk, 6800); const a = beam(g, t, 25 * s, -60 * s, 410 * s, 46 * s, s, c, Pk, 6801, 0.35, 0.6); notes(g, 6802, t - 0.35, 220 * s, -70 * s, 10, s, Pk, a, 380);
    if (a > 0) H.distort(g, o.src, 230 * s, -60 * s, 210 * s, 45 * s, c.distort * a, t); return { shake: c.shake * 0.6 * a, zoom: c.zoom * 0.5 * a, flash: 0 }; });
  add('c69', 'ดนตรี', 'ตั้งลำโพง', 10, { T: [10, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), T = o.T || c.T, px = 70 * s, a = live(t, T, 0.25, 0.6); fwd(g, x, y, f);
    slam(g, t - 0.25, px, 0, 60 * s, s, X(c, { sparks: 8, smoke: 4 }), Gd, 6900, o); g.save(); g.globalAlpha = a; plinth(g, t, px, 0, 34 * s, s, Gd, 1);
    const bt = (t - 0.25) % 1; H.ring(g, px, -20 * s, bt, { r0: 20 * s, r1: 154 * s, w: 5 * s, life: 0.5, c1: Gd[0], c2: Gd[1], sy: 0.62 }); H.ring(g, px, -35 * s, bt, { r0: 10 * s, r1: 70 * s, w: 3 * s, life: 0.35, c1: Gd[0], c2: Gd[1] });
    notes(g, 6901, t, px, -50 * s, 2, s, Gd, 1, 40); H.glow(g, px, -35 * s, 40 * s * c.glow, Gd[0], 0.5 * (1 - bt)); g.restore(); H.obj(g, o, px, -30 * s, 22 * s, 'ลำโพง'); return { shake: c.shake * 0.1 * (1 - bt) * a, zoom: 0, flash: 0 }; });
  add('c70', 'ดนตรี', 'กลองชุดจังหวะ', 10, { T: [10, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), T = o.T || c.T, px = -60 * s, R = 256 * s; fwd(g, x, y, f);
    slam(g, t - 0.3, px, 0, 60 * s, s, X(c, { sparks: 8, smoke: 4 }), Gd, 7000, o); zone(g, t, T, px, 0, R, s, X(c, { embers: c.embers * 0.4 }), Gd, 7001); H.obj(g, o, px, -25 * s, 26 * s, 'กลองชุด');
    const beat = (t * 2.5) % 1; H.ring(g, px, 0, beat, { r0: 30 * s, r1: 90 * s, w: 3 * s, life: 0.5, c1: Gd[0], c2: Gd[1], sy: 0.62 }); notes(g, 7002, t, px, -40 * s, 4, s, Gd, live(t, T), 80);
    const n = Math.floor(t / 3); let f2 = 0; if (n >= 1) f2 = shout(g, t - n * 3, R, s, X(c, { lines: 6, distort: 0 }), Gd, 7003 + n, o); return { shake: c.shake * 0.5 * f2, zoom: 0, flash: 0 }; });
  add('c71', 'ดนตรี', 'เพลงปลุกใจ', 12, { T: [12, 2, 20, 'เวลา (วิ)'], r: [307, 100, 500, 'รัศมี 6 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), T = o.T || c.T, a = live(t, T, 0.3, 0.6); fwd(g, x, y, f);
    shout(g, t - 0.3, c.r * s, s, X(c, { lines: 8 }), R, 7100, o); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(R[0], 0.35); g.lineWidth = 3 * s; g.setLineDash([12 * s, 10 * s]); g.lineDashOffset = -t * 40 * s; g.beginPath(); g.ellipse(0, 0, c.r * s, c.r * s * 0.62, 0, 0, PI * 2); g.stroke(); g.setLineDash([]); g.restore();
    aura(g, t, T, 60 * s, s, X(c, { embers: c.embers * 0.6 }), R, 7101, 30); notes(g, 7102, t, 0, -80 * s, 4, s, R, a, 70);
    H.parts(g, 7103, t % 0.8, { n: 6, x: 0, y: -30 * s, dir: -PI / 2, spread: 0.3, speed: 260 * s, drag: 2, life: 0.6, size: 3 * s, kind: 'line', c1: R[1], c2: R[0], stretch: 2, stagger: 0.8 }); return null; });
  add('c72', 'ดนตรี', 'เพลงกล่อมขวัญ', 5.3, { T: [5, 2, 10, 'เวลา (วิ)'], r: [307, 100, 500, 'รัศมี 6 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gn = ['#7affb0', '#f0fff6', '#0f5a3a'], T = (o.T || c.T) + 0.3, a = live(t, T, 0.4, 0.8); fwd(g, x, y, f);
    g.save(); g.globalAlpha = a; zone(g, t, T, 0, 0, c.r * s, s, X(c, { embers: c.embers * 0.6 }), Gn, 7200); g.restore(); notes(g, 7201, t, 0, -40 * s, 12, s, Gn, a, c.r * 1.4);
    const tk = ((t - 0.3) % 1 + 1) % 1; H.ring(g, 0, 0, tk, { r0: 20 * s, r1: c.r * s, w: 4 * s, life: 0.8, c1: Gn[0], c2: Gn[1], sy: 0.62 });
    H.parts(g, 7202, tk, { n: 10, x: 0, y: -10 * s, dir: -PI / 2, spread: 1.4, speed: 120 * s, drag: 1, grav: -40 * s, life: 1, size: 4 * s, kind: 'ember', c1: Gn[0], c2: Gn[1] }); return null; });

  // ================= DRAMA (73-80) =================
  add('c73', 'ละคร', 'มีดประกอบฉาก', 0.8, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size; fwd(g, x, y, f); burst(g, t - 0.1, 25 * s, -45 * s, 0, s, X(c, { smoke: 0, sparks: 10, shards: 3, embers: 4 }), P, 7300, 0.5, o, 0);
    fan(g, t, 0.12, 3, PI / 8, 358 * s, 5 * s, s, c, P, 7301, 0.12); for (let i = 0; i < 3; i++) { const a = -PI / 8 + PI / 8 * i, u = H.cl((t - 0.12) / 0.12); if (u > 0 && u < 1) H.obj(g, o, 25 * s + Math.cos(a) * 358 * s * u, -45 * s + Math.sin(a) * 250 * s * u, 7 * s, 'มีด'); } return null; });
  add('c74', 'ละคร', 'ม่านหายตัว', 2.0, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, V = pal(P, 'shadow', o), R = pal(P, 'blood', o); fwd(g, x, y, f);
    puff(g, t, 0, -10 * s, 90 * s, s, c, '#4a2a6a', 7400, 0.7); H.glow(g, 0, -45 * s, 80 * s * c.glow, V[0], H.cl(1 - t / 0.25));
    for (let i = 0; i < 2; i++) { const sd = i ? 1 : -1, cl = t < 0.15 ? t / 0.15 : t > 1.65 ? H.cl(1 - (t - 1.65) / 0.15) : 1; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = H.rgba(R[0], 0.35 * cl); g.beginPath(); g.moveTo(sd * 70 * s * (1 - cl * 0.9), -130 * s); g.quadraticCurveTo(sd * 40 * s, -60 * s, sd * 60 * s * (1 - cl * 0.6), 0); g.lineTo(sd * 80 * s, 0); g.lineTo(sd * 80 * s, -130 * s); g.fill(); g.restore(); }   // stage curtains closing
    streak(g, t - 0.15, 0, -154 * s, -30 * s, 26 * s, s, X(c, { lines: 6 }), V, 7401, 0.15); puff(g, t - 1.65, -154 * s, -10 * s, 70 * s, s, c, '#4a2a6a', 7402, 0.6);
    const e = t - 1.65; if (e > 0) { H.star(g, -154 * s, -50 * s, 60 * s, R[1], H.cl(1 - e / 0.3), 0.3); H.glow(g, -154 * s, -50 * s, 60 * s, R[0], H.cl(1 - e / 0.35)); } return null; });
  add('c75', 'ละคร', 'แทงจุดตาย', 0.9, { shake: [14, 0, 25, 'จอสั่น (px)'], flash: [0.25, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), cam = cam0(R); fwd(g, x, y, f);
    gather(g, t, 20 * s, -45 * s, 0.1, s, X(c, { embers: 8 }), R, 7500); tracer(g, t - 0.1, 10 * s, -45 * s, 112 * s, -45 * s, 14 * s, s, X(c, { sparks: 8 }), R, 7501, 0.05);
    camHit(cam, c, burst(g, t - 0.15, 105 * s, -45 * s, 0, s, X(c, { smoke: 3 }), R, 7502, 1.3, o, 0), 1.5, 1); H.star(g, 105 * s, -45 * s, 120 * s * H.cl(1 - (t - 0.15) / 0.25) * (t > 0.15), R[1], 1, PI / 4);
    H.parts(g, 7503, t - 0.15, { n: 18, x: 105 * s, y: -45 * s, dir: 0, spread: 0.6, speed: 380 * s, drag: 1.4, grav: 1200 * s, life: 0.7, size: 3.5 * s, kind: 'ember', c1: '#c0182c', c2: '#ff5a6a', add: false }); return cam; });
  add('c76', 'ละคร', 'พิษหลังม่าน', 8, { T: [8, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'poison', o), T = o.T || c.T, a = live(t, T, 0.3, 0.6); fwd(g, x, y, f);
    gather(g, t, 30 * s, -40 * s, 0.3, s, X(c, { embers: 10 }), Pp, 7600); g.save(); g.globalAlpha = a; H.glow(g, 35 * s, -40 * s, 40 * s * c.glow, Pp[0], 0.55 + 0.15 * Math.sin(t * 5));
    H.parts(g, 7601, t % 0.8, { n: 10, x: 35 * s, y: -40 * s, dir: PI / 2, spread: 0.5, speed: 40 * s, drag: 0.5, grav: 300 * s, life: 0.8, size: 3.5 * s, kind: 'ember', c1: Pp[0], c2: Pp[1], stagger: 0.8 });   // dripping poison
    H.smoke(g, 7602, t % 1.2, { n: 5, x: 35 * s, y: -40 * s, dir: -PI / 2, spread: 0.6, speed: 40 * s, rise: 40 * s, size: 18 * s, life: 1.2, col: '#7fb04a', alpha: 0.35, stagger: 1.2 }); g.restore(); return null; });
  add('c77', 'ละคร', 'กับดักฉากถล่ม', 2.0, { trig: [0.9, 0.5, 3, 'มอนเหยียบตอน (ตัวอย่าง)'], shake: [16, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), px = tx(o, s), cam = cam0(E); fwd(g, x, y, f);
    if (t < c.trig) { const rd = H.cl((t - 0.2) / 0.5); plinth(g, t, px, 0, 30 * s, s, E, 0.4 + 0.6 * rd); H.glow(g, px, 0, 40 * s, E[0], rd * (0.5 + 0.5 * Math.sin(t * 10)), 0.62); H.obj(g, o, px, -6 * s, 14 * s, 'กับดัก'); }
    camHit(cam, c, fall(g, t - c.trig, 0.25, px, 0, 128 * s, s, c, E, 7700, o, 'ถุงทราย'), 1.6, 1); return cam; });
  add('c78', 'ละคร', 'ระเบิดควันสี', 4.8, { T: [4, 1, 8, 'ควันอยู่ (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, X1 = (o.tx != null ? o.tx : 250) * s, R = 154 * s, T = (o.T || c.T) + 0.65; fwd(g, x, y, f);
    lobFx(g, t, 0.15, 0.35, 20 * s, -50 * s, X1, 0, 120 * s, s, X(c, { embers: 6 }), S.PAL.pink, 7800, o, 'ระเบิดควัน', 10);
    if (t > 0.5) { const a = live(t - 0.5, T - 0.5, 0.15, 0.8), cols = ['#ff7ad0', '#7ad7ff', '#ffd34a', '#9a7aff', '#7affb0']; burst(g, t - 0.5, X1, -20 * s, 0, s, X(c, { smoke: 0, sparks: 20 }), S.PAL.pink, 7801, 1, o);
      g.save(); g.globalAlpha = a; cols.forEach((col, i) => { const u = i / 5 * PI * 2 + t * 0.3; H.smoke(g, 7802 + i, 0.6, { n: 6, x: X1 + Math.cos(u) * R * 0.4, y: Math.sin(u) * R * 0.25, dir: u, spread: 1, speed: R * 0.5, rise: 20 * s, size: R * 0.5, life: 1.2, col, alpha: 0.5 }); }); g.restore(); }
    return null; });
  add('c79', 'ละคร', 'ตัวแสดงแทน', 4.8, { T: [4, 1, 8, 'เวลา (วิ)'], shake: [14, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pk = pal(P, 'pink', o), T = o.T || c.T, cam = cam0(Pk); fwd(g, x, y, f);
    puff(g, t, 0, -10 * s, 60 * s, s, X(c, { smoke: c.smoke * 0.6 }), '#e0c0e8', 7900, 0.5); streak(g, t, 0, -102 * s, -30 * s, 22 * s, s, X(c, { lines: 5 }), Pk, 7901, 0.15);
    if (t < T) { const a = live(t, T, 0.15, 0.2), w = t > T - 0.8 ? Math.sin(t * 40) * 0.5 + 0.5 : 0; H.glow(g, 0, -40 * s, 60 * s * c.glow, Pk[0], (0.3 + 0.5 * w) * a); plinth(g, t, 0, 0, 34 * s, s, Pk, a); H.obj(g, o, 0, -40 * s, 24 * s, 'ร่างแทน'); }
    camHit(cam, c, boomFx(g, t - T, 0, 0, 128 * s, s, c, Pk, 7902, o), 1.5, 1);
    ['#ff5a7a', '#ffd34a', '#5ad7ff', '#8aff7a'].forEach((col, i) => H.parts(g, 7903 + i, t - T, { n: 12, x: 0, y: -40 * s, dir: -PI / 2, spread: 1.6, speed: 600 * s, drag: 2, grav: 500 * s, life: 1.2, size: 4 * s, kind: 'shard', c1: col, add: false, shrink: false })); return cam; });
  add('c80', 'ละคร', 'ขโมยบท', 1.0, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), cam = cam0(Gd); fwd(g, x, y, f);
    camHit(cam, c, burst(g, t - 0.12, 100 * s, -45 * s, 0, s, X(c, { smoke: 3, sparks: c.sparks * 0.6 }), Gd, 8000, 0.9, o, 0)); claws(g, t - 0.1, 100 * s, -45 * s, 70 * s, -0.4, s, c, Gd, 8001);
    const a = H.cl((t - 0.2) / 0.05) * H.cl((0.55 - t) / 0.1); flow(g, t - 0.2, 100 * s, -45 * s, 0, -45 * s, 4, 0.3, s, S.PAL.steel, 8002, a);
    if (t > 0.5) { aura(g, t - 0.5, 0.5, 55 * s, s, X(c, { embers: 10 }), Gd, 8003, 26); H.glow(g, 0, -45 * s, 60 * s, S.PAL.steel[0], H.cl(1 - (t - 0.5) / 0.4)); } return cam; });

  // ================= WEIGHTLIFTING / SMITH (81-88) =================
  add('c81', 'ยกน้ำหนัก', 'ทุ่มดัมเบล', 1.4, { shake: [10, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), X1 = (o.tx != null ? o.tx : 300) * s, cam = cam0(E); fwd(g, x, y, f);
    gather(g, t, -10 * s, -70 * s, 0.2, s, X(c, { embers: 8 }), E, 8100); lobFx(g, t, 0.2, 0.4, 0, -70 * s, X1, 0, 150 * s, s, c, E, 8101, o, 'ดัมเบล', 14);
    camHit(cam, c, slam(g, t - 0.6, X1, 0, 102 * s, s, c, E, 8102, o)); return cam; });
  add('c82', 'ยกน้ำหนัก', 'ยกบาร์ทุ่มพื้น', 1.7, { shake: [20, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.28, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), cam = cam0(E); fwd(g, x, y, f);
    if (t < 0.6) { const q = t / 0.55; H.obj(g, o, 0, -40 * s - 70 * s * H.ease(q), 30 * s, 'บาร์เบล'); H.glow(g, 0, -70 * s - 50 * s * q, (30 + 60 * q) * s * c.glow, E[0], q * (0.7 + 0.3 * Math.sin(t * 50))); H.parts(g, 8200, t, { n: c.embers, x: 0, y: -30 * s, dir: -PI / 2, spread: 1.2, speed: 90 * s, drag: 1, grav: -60 * s, life: 0.6, size: 2.6 * s, kind: 'ember', c1: E[0], c2: E[1], stagger: 0.55 }); }
    for (let i = 0; i < 5; i++) camHit(cam, c, slam(g, t - 0.6 - i * 0.05, (40 + i * 42) * s, 0, (70 + i * 6) * s, s, X(c, { smoke: c.smoke * 0.5, sparks: c.sparks * 0.5 }), E, 8201 + i * 7, o), 1.6, i === 0);
    return cam; });
  add('c83', 'ยกน้ำหนัก', 'ทิ้งแผ่นน้ำหนักยักษ์', 1.5, { shake: [20, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.3, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, St = S.PAL.steel, E = pal(P, 'earth', o), X1 = (o.tx != null ? o.tx : 230) * s, cam = cam0(E); fwd(g, x, y, f);
    if (t < 0.3) H.obj(g, o, 0, -60 * s - 200 * s * H.easeIn(t / 0.3), 26 * s, 'แผ่นน้ำหนัก'); gather(g, t, 0, -80 * s, 0.3, s, X(c, { embers: 8 }), E, 8300);
    camHit(cam, c, fall(g, t - 0.3, 0.5, X1, 0, 154 * s, s, c, St, 8301, o, 'แผ่นน้ำหนัก'), 1.7, 1); slam(g, t - 0.82, X1, 0, 200 * s, s, X(c, { sparks: 0, shards: 0 }), E, 8302, o); return cam; });
  add('c84', 'ยกน้ำหนัก', 'ร่างยักษ์', 8, { T: [8, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), T = o.T || c.T, a = live(t, T, 0.4, 0.6), cam = cam0(R); fwd(g, x, y, f);
    gather(g, t, 0, -45 * s, 0.4, s, c, R, 8400); camHit(cam, c, shout(g, t - 0.4, 154 * s, s, X(c, { lines: 8 }), R, 8401, o));
    aura(g, t, T, 80 * s, s, X(c, { embers: c.embers * 0.8 }), R, 8402, 40); g.save(); g.globalAlpha = a; H.glow(g, 0, -55 * s, 100 * s * c.glow, R[0], 0.25 + 0.1 * Math.sin(t * 3)); g.restore(); return cam; });
  add('c85', 'ยกน้ำหนัก', 'ตะโกนเชียร์', 3, { T: [3, 1, 10, 'ตัวอย่างบัฟ (วิ)'], r: [256, 100, 400, 'รัศมี 5 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), T = o.T || c.T, cam = cam0(Gd); fwd(g, x, y, f);
    camHit(cam, c, shout(g, t - 0.25, c.r * s, s, c, Gd, 8500, o)); const a = t > 0.25 ? live(t - 0.25, T - 0.25, 0.2, 0.4) : 0;
    for (let i = 0; i < 3; i++) { const u = t * 2 + i * 2.1; H.glow(g, Math.cos(u) * 34 * s, -90 * s + Math.sin(u) * 10 * s, 14 * s, Gd[0], a); H.star(g, Math.cos(u) * 34 * s, -90 * s + Math.sin(u) * 10 * s, 14 * s, Gd[1], a, u); }   // 3 charged hits
    return cam; });
  add('c86', 'ยกน้ำหนัก', 'วิญญาณรุ่นพี่', 8, { T: [8, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Sp = ['#8affe0', '#f0fffb', '#0f4a4a'], T = o.T || c.T, a = live(t, T, 0.5, 0.6); fwd(g, x, y, f);
    [[-60, -40], [60, 40]].forEach((q, i) => { const px = q[0] * s, py = q[1] * s; if (t < 0.5) gather(g, t, px, py - 40 * s, 0.5, s, X(c, { embers: 10 }), Sp, 8600 + i);
      g.save(); g.globalAlpha = a * 0.8; H.glow(g, px, py - 45 * s, 60 * s * c.glow, Sp[0], 0.45); plinth(g, t, px, py, 30 * s, s, Sp, 1); H.parts(g, 8602 + i, t % 1, { n: 6, x: px, y: py - 20 * s, dir: -PI / 2, spread: 0.4, speed: 60 * s, drag: 0.5, grav: -30 * s, life: 1, size: 3 * s, kind: 'ember', c1: Sp[0], c2: Sp[1], stagger: 1 }); g.restore();
      H.obj(g, o, px, py - 45 * s, 24 * s, 'วิญญาณรุ่นพี่'); const n = Math.floor((t - 0.5 + i * 0.6) / 1.2); if (n >= 0 && t < T) slam(g, (t - 0.5 + i * 0.6) - n * 1.2, px + 50 * s, py, 102 * s, s, X(c, { smoke: 4, sparks: 12, shards: 4 }), Sp, 8610 + i * 20 + n, o); }); return null; });
  add('c87', 'ยกน้ำหนัก', 'ค้อนเหล็กร้อน', 1.5, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, F = pal(P, 'fire', o), cam = cam0(F); fwd(g, x, y, f); H.obj(g, o, 50 * s, -70 * s, 14 * s, 'ค้อน');
    [0.15, 0.4, 0.65].forEach((T0, i) => { const big = i === 2; camHit(cam, c, cut(g, t, T0 - 0.07, { cx: 30, cy: -70, r: 120, w: 50, a0: -1.8, a1: 0.6, tilt: -0.1, sy: 0.8, hx: 120, hy: -10 }, X(c, CUT_DEF), F, s, 8700 + i * 9, big), big ? 1.6 : 0.8, big);
      if (big) { slam(g, t - T0, 120 * s, 0, 100 * s, s, c, F, 8730, o); H.parts(g, 8731, t - T0, { n: 40, x: 120 * s, y: -10 * s, dir: -PI / 2, spread: 1.5, speed: 600 * s, drag: 2, grav: 900 * s, life: 0.9, size: 2.6 * s, kind: 'spark', c1: F[0], c2: F[1], stretch: 1.4 }); } }); return cam; });
  const CUT_DEF = {}; for (const k in CUT) CUT_DEF[k] = CUT[k][0];
  add('c88', 'ยกน้ำหนัก', 'เตาหลอมพกพา', 10, { T: [10, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, F = pal(P, 'fire', o), T = o.T || c.T, px = 70 * s, a = live(t, T, 0.3, 0.6); fwd(g, x, y, f);
    slam(g, t - 0.3, px, 0, 70 * s, s, X(c, { sparks: 10, smoke: 5 }), F, 8800, o); zone(g, t, T, px, 0, 154 * s, s, X(c, { embers: c.embers * 0.5 }), F, 8801); H.obj(g, o, px, -25 * s, 26 * s, 'เตาหลอม');
    g.save(); g.globalAlpha = a; H.glow(g, px, -30 * s, 70 * s * c.glow, F[0], 0.6 + 0.2 * Math.sin(t * 9)); H.parts(g, 8802, t % 0.5, { n: c.embers, x: px, y: -40 * s, dir: -PI / 2, spread: 0.5, speed: 160 * s, drag: 1, grav: -60 * s, life: 0.8, size: 3 * s, kind: 'ember', c1: F[0], c2: F[1], stagger: 0.5 });
    H.smoke(g, 8803, t % 1.5, { n: 5, x: px, y: -60 * s, dir: -PI / 2, spread: 0.4, speed: 30 * s, rise: 80 * s, size: 26 * s, life: 1.5, col: '#5a4a48', alpha: 0.35, stagger: 1.5 });
    const tk = (t % 0.5) / 0.5; H.ring(g, px, 0, tk, { r0: 30 * s, r1: 154 * s, w: 3 * s, life: 0.6, c1: F[0], c2: F[1], sy: 0.62 }); H.glow(g, 30 * s, -40 * s, 28 * s, F[0], 0.5); g.restore(); return null; });   // the hero's weapon catches fire

  // ================= AIR GUN (89-96) =================
  function shot(g, t, x0, y0, x1, y1, s, c, P, seed, w) { tracer(g, t, x0, y0, x1, y1, (w || 5) * s, s, X(c, { sparks: 4 }), P, seed, 0.06); H.glow(g, x0, y0, 30 * s, P[1], H.cl(1 - t / 0.08) * (t > 0)); H.star(g, x0, y0, 30 * s, P[1], H.cl(1 - t / 0.08) * (t > 0), 0); }
  add('c89', 'ยิงปืนลม', 'ยิงรัวสามนัด', 0.8, { shake: [6, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, cam = cam0(P); fwd(g, x, y, f); H.obj(g, o, 30 * s, -45 * s, 12 * s, 'ปืนลม');
    [0.08, 0.18, 0.28].forEach((T0, i) => { shot(g, t - T0, 40 * s, -45 * s, tx(o, s), ty(o, s) - 40 * s + (i - 1) * 6 * s, s, c, P, 8900 + i); camHit(cam, c, burst(g, t - T0 - 0.06, tx(o, s), ty(o, s) - 40 * s, ty(o, s), s, X(c, { smoke: 1, sparks: 10, shards: 3, embers: 3 }), P, 8910 + i, 0.55, o, 0), 0.5);
      H.parts(g, 8920 + i, t - T0, { n: 1, x: 30 * s, y: -45 * s, dir: -2.2, spread: 0.2, speed: 220 * s, drag: 1, grav: 900 * s, life: 0.5, size: 3 * s, kind: 'shard', c1: '#ffd34a', add: false }); }); return cam; });   // spent pellet
  add('c90', 'ยิงปืนลม', 'ลูกซองลม', 0.8, { shake: [10, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, cam = cam0(P); fwd(g, x, y, f); H.obj(g, o, 30 * s, -45 * s, 14 * s, 'ปืนลม');
    gather(g, t, 30 * s, -45 * s, 0.15, s, X(c, { embers: 6 }), P, 9000); fan(g, t, 0.2, 5, 0.44, 205 * s, 4 * s, s, c, P, 9001, 0.06);
    camHit(cam, c, burst(g, t - 0.2, 40 * s, -45 * s, 0, s, X(c, { smoke: c.smoke * 0.6, shards: 4 }), P, 9002, 0.9, o, 0), 1.2); cone(g, t, 40 * s, -45 * s, 205 * s, 0.44, s, X(c, { sparks: 0 }), P, 9003, 0.2, 0.28, 'push');
    H.smoke(g, 9004, t - 0.2, { n: 6, x: 45 * s, y: -45 * s, dir: 0, spread: 0.4, speed: 90 * s, rise: 20 * s, size: 22 * s, life: 0.8, col: '#d0d6e0', alpha: 0.4 }); return cam; });
  add('c91', 'ยิงปืนลม', 'ลูกเงินตัดเวท', 0.9, { shake: [9, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Sv = ['#d8e6ff', '#ffffff', '#3a4a6a'], cam = cam0(Sv); fwd(g, x, y, f); H.obj(g, o, 30 * s, -45 * s, 12 * s, 'ปืนลม');
    if (t < 0.3) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(Sv[0], 0.6 * H.cl(t / 0.1)); g.lineWidth = 1.2 * s; g.setLineDash([6 * s, 6 * s]); g.beginPath(); g.moveTo(40 * s, -45 * s); g.lineTo(tx(o, s), ty(o, s) - 45 * s); g.stroke(); g.restore(); }
    shot(g, t - 0.3, 40 * s, -45 * s, tx(o, s), ty(o, s) - 45 * s, s, c, Sv, 9100, 6); camHit(cam, c, burst(g, t - 0.34, tx(o, s), ty(o, s) - 45 * s, ty(o, s), s, X(c, { smoke: 2 }), Sv, 9101, 1, o, 0), 1, 1);
    const sh = t - 0.34; if (sh > 0) for (let i = 0; i < 8; i++) { const u = i / 8 * PI * 2, d = 30 * s + 90 * s * H.ease(sh / 0.4); g.save(); g.globalAlpha = H.cl(1 - sh / 0.5); g.globalCompositeOperation = 'lighter'; g.strokeStyle = S.PAL.shadow[0]; g.lineWidth = 3 * s;
      g.beginPath(); g.arc(tx(o, s) + Math.cos(u) * d, ty(o, s) - 45 * s + Math.sin(u) * d * 0.6, 12 * s, u, u + 1.2); g.stroke(); g.restore(); }   // the monster's spell circle breaking
    return cam; });
  add('c92', 'ยิงปืนลม', 'ตาข่ายยิง', 2.6, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, St = S.PAL.steel, X1 = (o.tx != null ? o.tx : 250) * s, R = 102 * s, d = 0.2 + (X1 / s) / 900; fwd(g, x, y, f);
    if (t > 0.2 && t < d) { const u = (t - 0.2) / (d - 0.2); trail(g, t, 40 * s + (X1 - 40 * s) * u, -45 * s + 25 * s * u, 0.1, 90 * s, 7 * s, s, c, St, 9200); H.obj(g, o, 40 * s + (X1 - 40 * s) * u, -45 * s + 25 * s * u, 10 * s, 'ตาข่าย'); }
    if (t > d) { const tt = t - d, op = H.back(tt / 0.2), a = H.cl(1 - (tt - 2) / 0.4); burst(g, tt, X1, -20 * s, 0, s, X(c, { smoke: 2, sparks: 14 }), St, 9201, 0.7, o); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(St[1], 0.8); g.lineWidth = 1.6 * s;
      for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(X1 + i * R * op / 3.5, -R * 0.62 * op); g.lineTo(X1 + i * R * op / 3.5, R * 0.62 * op); g.stroke(); g.beginPath(); g.moveTo(X1 - R * op, i * R * 0.62 * op / 3.5); g.lineTo(X1 + R * op, i * R * 0.62 * op / 3.5); g.stroke(); }
      g.restore(); plinth(g, t, X1, 0, R * op, s, St, a * 0.7); } return null; });
  add('c93', 'ยิงปืนลม', 'กระสุนคริสตัล', 1.0, { shake: [10, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, I = pal(P, 'ice', o), X1 = tx(o, s), Y1 = ty(o, s) - 40 * s, cam = cam0(I); fwd(g, x, y, f); H.obj(g, o, 30 * s, -45 * s, 12 * s, 'ปืนลม');
    shot(g, t - 0.15, 40 * s, -45 * s, X1, Y1, s, c, I, 9300, 7); camHit(cam, c, burst(g, t - 0.2, X1, Y1, ty(o, s), s, X(c, { smoke: 2 }), I, 9301, 1.1, o));
    for (let i = 0; i < 4; i++) { const u = i / 4 * PI * 2 + 0.4; tracer(g, t - 0.2, X1, Y1, X1 + Math.cos(u) * 154 * s, Y1 + Math.sin(u) * 95 * s, 6 * s, s, X(c, { sparks: 3 }), I, 9302 + i, 0.12); H.parts(g, 9310 + i, t - 0.32, { n: 5, x: X1 + Math.cos(u) * 154 * s, y: Y1 + Math.sin(u) * 95 * s, dir: u, spread: 0.8, speed: 160 * s, drag: 2, grav: 400 * s, life: 0.4, size: 4 * s, kind: 'shard', c1: I[1], c2: I[0] }); } return cam; });
  add('c94', 'ยิงปืนลม', 'เกราะคริสตัล', 6.8, { T: [6, 2, 12, 'เวลา (วิ)'], shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, I = pal(P, 'ice', o), T = (o.T || c.T) + 0.3, cam = cam0(I); fwd(g, x, y, f);
    if (t < T) { const gr = H.ease(t / 0.3), a = live(t, T, 0.1, 0.05); g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 10; i++) { const u = i / 10 * PI * 2 + 0.2, cx = Math.cos(u) * 38 * s, cy = -40 * s + Math.sin(u) * 46 * s, h = (16 + 10 * H.rnd(9400, i)) * s * gr; g.fillStyle = H.rgba(i % 2 ? I[0] : I[1], 0.45); g.strokeStyle = H.rgba(I[1], 0.9); g.lineWidth = 1.4 * s;
        g.beginPath(); g.moveTo(cx, cy - h); g.lineTo(cx + h * 0.45, cy); g.lineTo(cx, cy + h * 0.6); g.lineTo(cx - h * 0.45, cy); g.closePath(); g.fill(); g.stroke(); }
      g.restore(); H.glow(g, 0, -40 * s, 70 * s * c.glow, I[0], 0.35 * a); H.star(g, 20 * s, -70 * s, 22 * s, I[1], a * (0.5 + 0.5 * Math.sin(t * 4)), t); }
    camHit(cam, c, burst(g, t - T, 0, -40 * s, 0, s, X(c, { shards: c.shards * 2.5 }), I, 9401, 1.3, o), 1.3, 1); return cam; });
  add('c95', 'ยิงปืนลม', 'ตั้งป้อมปืนลม', 12, { T: [12, 2, 20, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, T = o.T || c.T, px = 60 * s, a = live(t, T, 0.3, 0.6); fwd(g, x, y, f);
    slam(g, t - 0.3, px, 0, 60 * s, s, X(c, { sparks: 8, smoke: 4 }), P, 9500, o); g.save(); g.globalAlpha = a; plinth(g, t, px, 0, 32 * s, s, P, 1); g.restore(); H.obj(g, o, px, -25 * s, 22 * s, 'ป้อมปืน');
    const n = Math.floor((t - 0.3) / 0.5); if (n >= 0 && t < T && !o.ns) { const tg = [[220, 0], [270, 50], [250, -50]][n % 3]; shot(g, (t - 0.3) - n * 0.5, px + 20 * s, -35 * s, tg[0] * s, (tg[1] - 40) * s, s, X(c, { sparks: 4 }), P, 9501 + n, 4);
      burst(g, (t - 0.3) - n * 0.5 - 0.06, tg[0] * s, (tg[1] - 40) * s, tg[1] * s, s, X(c, { smoke: 1, sparks: 8, shards: 2, embers: 2 }), P, 9520 + n, 0.45, o, 0); } return null; });
  add('c96', 'ยิงปืนลม', 'กระสอบทรายกำบัง', 8, { T: [8, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), St = S.PAL.steel, T = o.T || c.T, a = live(t, T, 0.35, 0.6), wx = 60 * s; fwd(g, x, y, f);
    for (let i = 0; i < 4; i++) slam(g, t - 0.1 - i * 0.06, wx, (-60 + i * 40) * s, 50 * s, s, X(c, { sparks: 6, smoke: 4, shards: 3 }), E, 9600 + i * 7, o);
    g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(St[1], 0.5); g.lineWidth = 2 * s; g.beginPath(); g.moveTo(wx - 10 * s, -77 * s); g.lineTo(wx - 10 * s, 77 * s); g.stroke(); g.restore();
    g.save(); g.globalAlpha = a; H.glow(g, 0, 0, 60 * s, St[0], 0.3, 0.62); g.restore(); H.obj(g, o, wx, -10 * s, 28 * s, 'กระสอบทราย'); return null; });

  // ================= KUNG FU / MUAY THAI (97-104) =================
  const fist = (g, t, x, y, s, c, P, seed, B) => burst(g, t, x, y, 0, s, X(c, { smoke: 1, shards: 2, embers: 2, sparks: 10 * (B || 1) }), P, seed, 0.55 * (B || 1), {}, 0);
  add('c97', 'กังฟู', 'หมัดรัว', 1.0, { shake: [7, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Ch = ['#7affc0', '#f0fff8', '#0f5a3a'], cam = cam0(Ch); fwd(g, x, y, f);
    for (let i = 0; i < 6; i++) { const T0 = 0.05 + i * 0.08, yy = (-58 + (i % 3) * 12) * s, xx = (70 + (i % 2) * 15) * s; tracer(g, t - T0 + 0.03, 20 * s, yy, xx, yy, 10 * s, s, X(c, { sparks: 0 }), Ch, 9700 + i, 0.03); camHit(cam, c, fist(g, t - T0 - 0.03, xx, yy, s, c, Ch, 9710 + i, i === 5 ? 1.6 : 1), 0.5); }
    H.parts(g, 9720, t, { n: c.lines, x: 30 * s, y: -50 * s, dir: 0, spread: 0.3, speed: 600 * s, drag: 4, life: 0.25, size: 1.6 * s, kind: 'line', c1: Ch[1], stretch: 1.6, stagger: 0.5 }); return cam; });
  add('c98', 'กังฟู', 'เตะกวาดหมุน', 1.0, X({ shake: [11, 0, 25, 'จอสั่น (px)'] }, CUT), (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Ch = ['#7affc0', '#f0fff8', '#0f5a3a'], cam = cam0(Ch); fwd(g, x, y, f);
    g.save(); g.translate(0, 28 * s); ringCut(g, t - 0.12, 120, 0.42, 44, s, c, Ch, 9800, 1); g.restore();
    camHit(cam, c, slam(g, t - 0.3, 0, 0, 128 * s, s, X(c, { sparks: c.sparks * 0.6 }), Ch, 9801, o)); H.smoke(g, 9802, t - 0.15, { n: c.smoke * 1.4, x: 0, y: 0, dir: 0, spread: PI, speed: 140 * s, rise: 15 * s, size: 26 * s, life: 0.8, col: '#b58a5a', alpha: 0.35 }); return cam; });
  add('c99', 'กังฟู', 'หมัดสามธาตุ', 1.1, { el: [1, 0, 2, 'ธาตุ 0 ลม · 1 น้ำแข็ง · 2 สายฟ้า'], shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, el = Math.round(o.el != null ? o.el : c.el), E = [['#9affe8', '#ffffff', '#1a5a50'], S.PAL.ice, S.PAL.bolt][el]; fwd(g, x, y, f);
    gather(g, t, 30 * s, -50 * s, 0.15, s, c, E, 9900); const a = beam(g, t, 30 * s, -50 * s, 307 * s, 60 * s, s, c, E, 9901, 0.2, 0.35);
    if (el === 2) for (let i = 0; i < 3; i++) bolt(g, 30 * s, -50 * s, 337 * s, (-50 + (i - 1) * 25) * s, 3 * s, E, a, 9902 + i, t);
    if (el === 1) for (let i = 0; i < 6; i++) H.parts(g, 9910 + i, t - 0.22 - i * 0.02, { n: 4, x: (70 + i * 45) * s, y: -50 * s, dir: -PI / 2, spread: 1, speed: 180 * s, drag: 2, grav: 400 * s, life: 0.5, size: 4 * s, kind: 'shard', c1: E[1], c2: E[0] });
    if (el === 0) for (let i = 0; i < 4; i++) H.ring(g, (80 + i * 60) * s, -50 * s, t - 0.2 - i * 0.03, { r0: 10 * s, r1: 45 * s, w: 3 * s, life: 0.3, c1: E[0], c2: E[1], sy: 1.6 });
    if (a > 0) H.distort(g, o.src, 180 * s, -50 * s, 160 * s, 40 * s, c.distort * a, t); return { shake: c.shake * a, zoom: c.zoom * a * 0.6, flash: 0 }; });
  add('c100', 'กังฟู', 'ฝ่ามือฟ้าร้อง', 1.0, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, B = pal(P, 'bolt', o), cam = cam0(B); fwd(g, x, y, f);
    camHit(cam, c, burst(g, t - 0.15, 95 * s, -50 * s, 0, s, c, B, 10000, 1.2, o, 0), 1, 1); const pts = [[95, -50], [190, -40], [250, 20], [235, -100]];
    for (let i = 0; i < 3; i++) { const tt = t - 0.15 - i * 0.06; bolt(g, pts[i][0] * s, pts[i][1] * s, pts[i + 1][0] * s, pts[i + 1][1] * s, 4 * s, B, H.cl(1 - tt / 0.2) * (tt > 0), 10001 + i, t); fist(g, tt, pts[i + 1][0] * s, pts[i + 1][1] * s, s, c, B, 10010 + i); } return cam; });
  add('c101', 'กังฟู', 'ก้าวเงา', 1.2, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, V = pal(P, 'shadow', o), X1 = tx(o, s), cam = cam0(V); fwd(g, x, y, f);
    puff(g, t, 0, -10 * s, 60 * s, s, X(c, { smoke: c.smoke * 0.7 }), '#3a2050', 10100, 0.65); H.glow(g, 0, 0, 60 * s, V[0], H.cl(1 - t / 0.2), 0.62);
    puff(g, t - 0.2, X1 + 50 * s, -10 * s, 50 * s, s, X(c, { smoke: c.smoke * 0.6 }), '#3a2050', 10101, 0.6); tracer(g, t - 0.1, 0, -6 * s, X1 + 50 * s, -6 * s, 4 * s, s, X(c, { sparks: 0 }), V, 10102, 0.1);
    camHit(cam, c, cut(g, t, 0.2, { cx: X1 / s + 50, cy: -50, r: 90, w: 46, a0: -2.8, a1: -0.6, tilt: 0, sy: 0.7, hx: X1 / s, hy: -40 }, X(c, CUT_DEF), V, s, 10103, 1), 1.2, 1);
    camHit(cam, c, cut(g, t, 0.72, { cx: X1 / s + 40, cy: -50, r: 80, w: 34, a0: 2.6, a1: 0.6, tilt: 0, sy: 0.7, hx: X1 / s, hy: -45 }, X(c, CUT_DEF, { after: 0.9 }), S.PAL.shadow, s, 10104), 0.7); return cam; });   // shadow strikes again
  add('c102', 'กังฟู', 'ฝ่ามือดูดความมืด', 2.3, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, V = pal(P, 'shadow', o), Ch = ['#7affc0', '#f0fff8', '#0f5a3a'], X1 = 95 * s, a = t > 0.1 ? live(t - 0.1, 2, 0.1, 0.3) : 0; fwd(g, x, y, f);
    fist(g, t - 0.1, X1, -50 * s, s, c, V, 10200); if (a > 0) { H.glow(g, X1, -50 * s, 60 * s * c.glow, V[0], 0.6 * a); flow(g, t, X1 + 20 * s, -50 * s, 20 * s, -50 * s, 5, 0.4, s, V, 10201, a); flow(g, t + 0.2, X1 + 20 * s, -50 * s, 0, -30 * s, 3, 0.4, s, Ch, 10202, a);
      const tk = ((t - 0.1) % 0.4) / 0.4; H.ring(g, X1, -50 * s, tk, { r0: 60 * s, r1: 6 * s, w: 3 * s, life: 1, c1: V[0], c2: V[1] }); H.smoke(g, 10203, (t - 0.1) % 0.8, { n: 6, x: X1 + 10 * s, y: -40 * s, dir: PI, spread: 0.6, speed: -60 * s, rise: 0, size: 22 * s, life: 0.8, col: '#2a1040', alpha: 0.5, stagger: 0.8 }); } return null; });
  add('c103', 'กังฟู', 'เข่าลอย', 1.0, { shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.25, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), X1 = (o.tx != null ? o.tx : 205) * s, cam = cam0(R); fwd(g, x, y, f);
    gather(g, t, 0, -20 * s, 0.12, s, X(c, { embers: 6 }), R, 10300); if (t > 0.12 && t < 0.35) { const [hx, hy, a] = lob((t - 0.12) / 0.23, 0, -40 * s, X1 - 20 * s, -60 * s, 90 * s); trail(g, t, hx, hy, a, 120 * s, 20 * s, s, c, R, 10301); }
    camHit(cam, c, burst(g, t - 0.35, X1, -55 * s, 0, s, c, R, 10302, 1.7, o, 0), 1.6, 1); H.star(g, X1, -55 * s, 130 * s * H.cl(1 - (t - 0.35) / 0.2) * (t > 0.35), R[1], 1, PI / 4); return cam; });
  add('c104', 'กังฟู', 'ศอกกลับ', 1.0, X({ shake: [18, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.28, 0, 0.35, 'แฟลช'] }, CUT), (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Ch = ['#7affc0', '#f0fff8', '#0f5a3a'], cam = cam0(Ch); fwd(g, x, y, f);
    ringCut(g, t - 0.03, 80, 0.6, 30, s, X(c, { sweep: 0.08 }), Ch, 10400, -1); camHit(cam, c, burst(g, t - 0.25, 90 * s, -55 * s, 0, s, c, Ch, 10401, 1.8, o, 0), 1.7, 1);
    for (let i = 0; i < 3; i++) H.parts(g, 10402 + i, t - 0.25, { n: 4, x: 90 * s, y: -100 * s, dir: -PI / 2 + (i - 1) * 0.5, spread: 0.1, speed: 90 * s, drag: 1, life: 0.8, size: 5 * s, kind: 'shard', c1: '#ffd34a', c2: '#ffffff', add: false }); return cam; });   // dizzy stars

  // ================= JAVELIN (105-112) =================
  function javelin(g, t, t0, x0, y0, x1, y1, speed, s, c, P, seed, o) { const L = Math.hypot(x1 - x0, y1 - y0), d = L / speed, u = (t - t0) / d; if (u < 0) return -1; const a = Math.atan2(y1 - y0, x1 - x0);
    if (u <= 1) { const px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u; trail(g, t, px, py, a, 180 * s, 7 * s, s, X(c, { embers: 6 }), P, seed); H.obj(g, o, px - Math.cos(a) * 25 * s, py - Math.sin(a) * 25 * s, 9 * s, 'แหลน'); return -1; } return t - t0 - d; }
  add('c105', 'กรีฑา', 'พุ่งแหลน', 1.3, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), L = 512 * s, cam = cam0(Gd); fwd(g, x, y, f);
    gather(g, t, -20 * s, -70 * s, 0.25, s, X(c, { embers: 10 }), Gd, 10500); burst(g, t - 0.3, 30 * s, -55 * s, 0, s, X(c, { smoke: 2, shards: 2 }), Gd, 10501, 0.6, o, 0);
    const h = javelin(g, t, 0.3, 30 * s, -55 * s, L, -5 * s, 22 * M * s, s, c, Gd, 10502, o); tracer(g, t - 0.3, 30 * s, -55 * s, L, -5 * s, 4 * s, s, X(c, { sparks: c.sparks * 0.5 }), Gd, 10503, 0.4);
    if (h >= 0) { camHit(cam, c, slam(g, h, L, 0, 80 * s, s, X(c, { sparks: c.sparks * 0.6 }), Gd, 10504, o)); H.obj(g, o, L, -20 * s, 9 * s, 'แหลน'); } return cam; });
  add('c106', 'กรีฑา', 'แทงหอกเร็ว', 0.8, { shake: [8, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, cam = cam0(P); fwd(g, x, y, f);
    [0.08, 0.25].forEach((T0, i) => { tracer(g, t - T0 + 0.04, 20 * s, (-48 + i * 8) * s, 154 * s, (-48 + i * 8) * s, 16 * s, s, X(c, { sparks: 6 }), P, 10600 + i, 0.04); camHit(cam, c, burst(g, t - T0, 150 * s, (-48 + i * 8) * s, 0, s, X(c, { smoke: 2, shards: 4 }), P, 10610 + i, 0.8, o, 0), 0.8);
      H.ring(g, 150 * s, (-48 + i * 8) * s, t - T0, { r0: 6 * s, r1: 45 * s, w: 4 * s, life: 0.2, c1: P[0], c2: P[1], sy: 1.6 }); }); return cam; });
  add('c107', 'กรีฑา', 'แหลนแยกสาม', 1.2, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), X1 = tx(o, s), Y1 = ty(o, s) - 40 * s, cam = cam0(Gd); fwd(g, x, y, f);
    gather(g, t, -10 * s, -70 * s, 0.25, s, X(c, { embers: 8 }), Gd, 10700); const h = javelin(g, t, 0.25, 30 * s, -55 * s, X1, Y1, 18 * M * s, s, c, Gd, 10701, o);
    if (h >= 0) { camHit(cam, c, burst(g, h, X1, Y1, ty(o, s), s, c, Gd, 10702, 1.2, o, 0), 1.2, 1); for (let i = -1; i <= 1; i++) { tracer(g, h, X1, Y1, X1 + Math.cos(i * 0.4) * 307 * s, Y1 + Math.sin(i * 0.4) * 210 * s, 6 * s, s, X(c, { sparks: 6 }), Gd, 10703 + i, 0.18); } } return cam; });
  add('c108', 'กรีฑา', 'พายุหอก', 3, { T: [3, 1, 6, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, T = o.T || c.T, a = live(t, T, 0.15, 0.3); fwd(g, x, y, f);
    g.save(); g.globalAlpha = a; for (let i = 0; i < 2; i++) { const a0 = t * 25 + i * PI; H.slash(g, { cx: 0, cy: -40 * s, r: 128 * s, w: 26 * s * (c.width || 1), a0, a1: a0 + 1.6, sy: 0.5, P, glow: c.glow, core: c.core, pop: 1 }, 1, 0); }
    const tk = (t % 0.25) / 0.25; H.ring(g, 0, 0, tk, { r0: 40 * s, r1: 128 * s, w: 4 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 }); H.parts(g, 10800, t % 0.25, { n: c.sparks * 0.4, x: 0, y: -40 * s, dir: 0, spread: PI, speed: 420 * s, drag: 3, life: 0.25, size: 2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: 0.25, sy: 0.5 });
    H.smoke(g, 10801, t % 0.8, { n: 5, x: 0, y: 0, dir: 0, spread: PI, speed: 120 * s, rise: 10 * s, size: 22 * s, life: 0.8, col: '#b58a5a', alpha: 0.3, stagger: 0.8 }); g.restore(); H.obj(g, o, 0, -40 * s, 14 * s, 'หอก');
    return { shake: c.shake * 0.25 * (1 - tk) * a, zoom: 0, flash: 0 }; });
  add('c109', 'กรีฑา', 'พิธีเลือด', 2.5, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), cam = cam0(R); fwd(g, x, y, f);
    H.parts(g, 10900, t, { n: 16, x: 0, y: -50 * s, dir: -PI / 2, spread: 1.4, speed: 200 * s, drag: 1.2, grav: 900 * s, life: 0.7, size: 3.5 * s, kind: 'ember', c1: '#c0182c', c2: '#ff5a6a', add: false });   // paying blood
    camHit(cam, c, shout(g, t - 0.3, 120 * s, s, X(c, { lines: 6 }), R, 10901, o), 0.6); const a = t > 0.3 ? live(t - 0.3, 2.2, 0.2, 0.6) : 0;
    for (let i = 0; i < 5; i++) { const u = t * 1.8 + i * PI * 2 / 5; H.glow(g, Math.cos(u) * 40 * s, -50 * s + Math.sin(u) * 14 * s, 12 * s, R[0], a); H.glow(g, Math.cos(u) * 40 * s, -50 * s + Math.sin(u) * 14 * s, 4 * s, R[1], a); }   // 5 charged hits
    plinth(g, t, 0, 0, 55 * s, s, R, a); return cam; });
  add('c110', 'กรีฑา', 'แหลนสาปเลือด', 2.0, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, R = pal(P, 'blood', o), X1 = tx(o, s), Y1 = ty(o, s) - 40 * s, cam = cam0(R); fwd(g, x, y, f);
    gather(g, t, -10 * s, -70 * s, 0.25, s, X(c, { embers: 8 }), R, 11000); const h = javelin(g, t, 0.25, 30 * s, -55 * s, X1, Y1, 18 * M * s, s, c, R, 11001, o);
    if (h >= 0) { camHit(cam, c, burst(g, h, X1, Y1, ty(o, s), s, c, R, 11002, 1.2, o, 0), 1.2, 1); H.parts(g, 11003, h % 1, { n: 10, x: X1, y: Y1, dir: PI / 2, spread: 1, speed: 60 * s, drag: 0.6, grav: 500 * s, life: 1, size: 3.5 * s, kind: 'ember', c1: '#c0182c', c2: '#ff5a6a', add: false, stagger: 1 }); H.glow(g, X1, Y1, 40 * s, R[0], 0.5 * H.cl(1 - (h - 1) / 0.5)); } return cam; });
  add('c111', 'กรีฑา', 'ค้ำถ่อข้าม', 1.3, { dist: [307, 150, 450, 'ระยะกระโดด 6 ม.'], shake: [14, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), X1 = c.dist * s, cam = cam0(Gd); fwd(g, x, y, f);
    if (t < 0.2) { slam(g, t, 60 * s, 0, 40 * s, s, X(c, { sparks: 6, smoke: 3, shards: 2 }), Gd, 11100, o); H.obj(g, o, 50 * s, -60 * s, 10 * s, 'ถ่อ'); }
    if (t > 0.15 && t < 0.5) { const [hx, hy, a] = lob((t - 0.15) / 0.35, 0, -40 * s, X1, -40 * s, 200 * s); trail(g, t, hx, hy, a, 160 * s, 18 * s, s, c, Gd, 11101); }
    camHit(cam, c, slam(g, t - 0.5, X1, 0, 128 * s, s, c, Gd, 11102, o), 1.4, 1); return cam; });
  add('c112', 'กรีฑา', 'ปักถ่อสั่นพื้น', 2.4, { shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), px = 70 * s, cam = cam0(E); fwd(g, x, y, f); if (t < 2.1) H.obj(g, o, px, -50 * s, 10 * s, 'ถ่อ');
    [0.25, 1.05, 1.85].forEach((T0, i) => camHit(cam, c, slam(g, t - T0, px, 0, 154 * s, s, X(c, { sparks: c.sparks * 0.6 }), E, 11200 + i * 9, o), i === 2 ? 1.4 : 1, i === 2));
    if (t > 0.2 && t < 2.1) H.glow(g, px, -50 * s, 40 * s, E[0], 0.4 + 0.3 * Math.sin(t * 8)); return cam; });

  // ================= SCIENCE (113-120) =================
  add('c113', 'วิทยาศาสตร์', 'ลูกไฟฟ้าสถิต', 1.3, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, B = pal(P, 'bolt', o); fwd(g, x, y, f); gather(g, t, 25 * s, -50 * s, 0.2, s, X(c, { embers: 8 }), B, 11300);
    [-0.26, 0, 0.26].forEach((a, i) => { const d = 260 * s, x1 = 25 * s + Math.cos(a) * d, y1 = -50 * s + Math.sin(a) * d * 0.7, dur = (d / s) / (14 * M), u = (t - 0.2) / dur; if (u < 0) return;
      if (u < 1) { const px = 25 * s + (x1 - 25 * s) * u, py = -50 * s + (y1 + 50 * s) * u; trail(g, t, px, py, a, 60 * s, 8 * s, s, X(c, { embers: 4 }), B, 11301 + i); bolt(g, px - 12 * s, py - 6 * s, px + 12 * s, py + 6 * s, 2 * s, B, 0.9, 11310 + i, t); H.glow(g, px, py, 24 * s, B[1], 0.9); }
      else { const h = t - 0.2 - dur; fist(g, h, x1, y1, s, c, B, 11320 + i); for (let j = 0; j < 2; j++) { const q = h - 0.08 - j * 0.08, nx = x1 + (60 + j * 50) * s, ny = y1 + (j ? -40 : 40) * s, px = j ? x1 + 60 * s : x1, py = j ? y1 + 40 * s : y1; bolt(g, px, py, nx, ny, 3 * s, B, H.cl(1 - q / 0.15) * (q > 0), 11330 + i * 3 + j, t); fist(g, q, nx, ny, s, X(c, { sparks: 6 }), B, 11340 + i * 3 + j, 0.7); } } }); return null; });
  add('c114', 'วิทยาศาสตร์', 'ขวดทดลองระเบิด', 5.0, { T: [4, 1, 8, 'แอ่งอยู่ (วิ)'], shake: [12, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'poison', o), X1 = (o.tx != null ? o.tx : 260) * s, cam = cam0(Pp), T = (o.T || c.T) + 0.7; fwd(g, x, y, f);
    lobFx(g, t, 0.25, 0.45, 20 * s, -55 * s, X1, 0, 130 * s, s, c, Pp, 11400, o, 'ขวดทดลอง', 10); camHit(cam, c, boomFx(g, t - 0.7, X1, 0, 128 * s, s, X(c, { smokeCol: '#5a7a3a' }), Pp, 11401, o), 1.2, 1);
    if (t > 0.7) { const a = live(t - 0.7, T - 0.7, 0.3, 0.6); g.save(); g.globalAlpha = a; zone(g, t, T, X1, 0, 102 * s, s, X(c, { embers: c.embers * 0.4 }), Pp, 11402);
      for (let i = 0; i < 14; i++) { const ph = (t * 1.3 + H.rnd(11403, i)) % 1, u = H.rnd(11404, i) * PI * 2, d = Math.sqrt(H.rnd(11405, i)) * 90 * s; g.strokeStyle = H.rgba(Pp[1], 0.8 * (1 - ph)); g.fillStyle = H.rgba(Pp[0], 0.3 * (1 - ph)); g.lineWidth = 1.4 * s; g.beginPath(); g.arc(X1 + Math.cos(u) * d, Math.sin(u) * d * 0.62 - ph * 16 * s, (3 + 6 * ph) * s, 0, PI * 2); g.fill(); g.stroke(); }
      g.restore(); } return cam; });
  add('c115', 'วิทยาศาสตร์', 'พายุฟ้าคะนอง', 6.8, { T: [6, 2, 10, 'เวลา (วิ)'], r: [205, 100, 350, 'รัศมี 4 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, B = pal(P, 'bolt', o), X1 = (o.tx != null ? o.tx : 260) * s, R = c.r * s, T = (o.T || c.T) + 0.75, a = t > 0.35 ? live(t - 0.35, T - 0.35, 0.4, 0.8) : 0; fwd(g, x, y, f);
    if (t < 0.35) gather(g, t, 20 * s, -80 * s, 0.35, s, X(c, { embers: 8 }), B, 11500); cloud(g, t, X1, -260 * s, R, s, a, 11501); g.save(); g.globalAlpha = a; zone(g, t, T, X1, 0, R, s, X(c, { embers: c.embers * 0.4 }), B, 11502); g.restore();
    let f2 = 0; const n = Math.floor((t - 0.75) / 0.4); for (let j = Math.max(0, n - 1); j <= n; j++) { const tt = t - 0.75 - j * 0.4; if (tt < 0 || t > T) continue; const u = H.rnd(11503, j) * PI * 2, d = Math.sqrt(H.rnd(11504, j)) * R * 0.85, bx = X1 + Math.cos(u) * d, by = Math.sin(u) * d * 0.62;
      bolt(g, bx + (H.rnd(11505, j) - 0.5) * 60 * s, -250 * s, bx, by, 6 * s, B, H.cl(1 - tt / 0.15), 11506 + j, t); f2 = Math.max(f2, slam(g, tt, bx, by, 51 * s, s, X(c, { smoke: 3, sparks: 14, shards: 3 }), B, 11520 + j, o)); }
    return { shake: c.shake * 0.5 * f2, zoom: 0, flash: c.flash * 0.4 * Math.max(0, f2 - 0.6) }; });
  add('c116', 'วิทยาศาสตร์', 'ทอร์นาโดน้ำแข็ง', 4.4, { T: [4, 1, 8, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, I = pal(P, 'ice', o), T = (o.T || c.T) + 0.3, a = t > 0.3 ? live(t - 0.3, T - 0.3, 0.3, 0.5) : 0, px = (40 + 512 * H.cl((t - 0.3) / (T - 0.3))) * s; fwd(g, x, y, f);
    if (t < 0.3) gather(g, t, 30 * s, -50 * s, 0.3, s, X(c, { embers: 8 }), I, 11600); tornado(g, t, px, 0, 77 * s, 180 * s, s, c, I, 11601, a);
    g.save(); g.globalAlpha = a; H.ring(g, px, 0, (t * 4) % 1, { r0: 154 * s, r1: 40 * s, w: 2.5 * s, life: 1, c1: I[0], c2: I[1], sy: 0.62 }); H.smoke(g, 11602, t % 1, { n: 6, x: px, y: 0, dir: 0, spread: PI, speed: 60 * s, rise: 30 * s, size: 30 * s, life: 1, col: '#dff4ff', alpha: 0.35, stagger: 1 }); g.restore();
    if (a > 0) H.distort(g, o.src, px, -90 * s, 90 * s, 110 * s, c.distort * 0.6 * a, t); return { shake: c.shake * 0.12 * a, zoom: 0, flash: 0 }; });
  add('c117', 'วิทยาศาสตร์', 'ย้อนเวลา', 0.9, { back: [120, 30, 300, 'ระยะที่ถอยกลับ (ตัวอย่าง)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Tm = pal(P, 'time', o), B = c.back * s; fwd(g, x, y, f);
    const u = H.ease(t / 0.3), hx = -B * u; for (let i = 0; i < 5; i++) { const q = H.cl(u - i * 0.12); H.glow(g, -B * q, -40 * s, 34 * s, Tm[0], 0.5 * (1 - i / 5) * H.cl(1 - (t - 0.3) / 0.3)); }
    g.save(); g.globalCompositeOperation = 'lighter'; const fa = H.cl(1 - (t - 0.3) / 0.5); g.strokeStyle = H.rgba(Tm[1], 0.8 * fa); g.lineWidth = 3 * s; g.beginPath(); g.arc(hx, -45 * s, 50 * s, -PI / 2, -PI / 2 - t * 12, true); g.stroke();
    g.lineWidth = 2 * s; g.beginPath(); g.moveTo(hx, -45 * s); g.lineTo(hx + Math.cos(-t * 20) * 30 * s, -45 * s + Math.sin(-t * 20) * 30 * s); g.stroke(); g.restore();   // a clock hand spinning backwards
    streak(g, t, 0, -B, -40 * s, 40 * s, s, X(c, { lines: 8 }), Tm, 11700, 0.3); burst(g, t - 0.3, -B, -40 * s, 0, s, X(c, { smoke: 2 }), Tm, 11701, 0.9, o); return { shake: 0, zoom: c.zoom * 0.4 * H.cl(1 - Math.abs(t - 0.3) / 0.2), flash: 0 }; });
  add('c118', 'วิทยาศาสตร์', 'นาฬิกาหยุดเวลา', 4.8, { T: [4, 1, 8, 'เวลา (วิ)'], shake: [16, 0, 25, 'จอสั่น (px)'], flash: [0.3, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Tm = pal(P, 'time', o), X1 = (o.tx != null ? o.tx : 260) * s, R = 179 * s, T = (o.T || c.T) + 0.35, cam = cam0(Tm); fwd(g, x, y, f);
    if (t < 0.35) gather(g, t, 20 * s, -60 * s, 0.35, s, X(c, { embers: 8 }), Tm, 11800);
    if (t > 0.35 && t < T) { const a = live(t - 0.35, T - 0.35, 0.3, 0.05); g.save(); g.globalAlpha = a; zone(g, t, T, X1, 0, R, s, X(c, { embers: c.embers * 0.3 }), Tm, 11801); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { const u = i / 12 * PI * 2; g.strokeStyle = H.rgba(Tm[1], 0.6); g.lineWidth = 2 * s; g.beginPath(); g.moveTo(X1 + Math.cos(u) * R * 0.85, Math.sin(u) * R * 0.53); g.lineTo(X1 + Math.cos(u) * R * 0.95, Math.sin(u) * R * 0.59); g.stroke(); }
      const sp = (t - 0.35) * 0.4; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(X1, 0); g.lineTo(X1 + Math.cos(sp - PI / 2) * R * 0.7, Math.sin(sp - PI / 2) * R * 0.43); g.stroke(); g.restore();   // slow clock hand on the ground
      H.glow(g, X1, -60 * s, 50 * s * c.glow, Tm[0], 0.4 * a * (0.5 + 0.5 * (t / T))); H.obj(g, o, X1, -90 * s, 20 * s, 'นาฬิกา');
      if (t > T - 1) H.parts(g, 11802, t - (T - 1), { n: 20, x: X1, y: -40 * s, dir: 0, spread: PI, speed: -200 * s, drag: 0, life: 1, size: 3 * s, kind: 'ember', c1: Tm[0], c2: Tm[1] }); }
    camHit(cam, c, boomFx(g, t - T, X1, 0, R, s, c, Tm, 11803, o), 1.6, 1); return cam; });
  add('c119', 'วิทยาศาสตร์', 'กรดกัดเกราะ', 1.0, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pp = pal(P, 'poison', o); fwd(g, x, y, f); H.obj(g, o, 25 * s, -45 * s, 12 * s, 'บีกเกอร์');
    const a = cone(g, t, 25 * s, -40 * s, 205 * s, PI / 6, s, X(c, { sparks: c.sparks * 1.3 }), Pp, 11900, 0.2, 0.6, 'spray');
    H.smoke(g, 11901, t - 0.2, { n: c.smoke * 1.3, x: 150 * s, y: -20 * s, dir: -PI / 2, spread: 1.2, speed: 60 * s, rise: 50 * s, size: 26 * s, life: 0.9, col: '#a6d04a', alpha: 0.35, stagger: 0.4 });
    for (let i = 0; i < 4; i++) { const tt = t - 0.3 - i * 0.07, hx = (120 + i * 25) * s, hy = (i % 2 ? 30 : -30) * s; if (tt > 0 && tt < 0.6) { H.glow(g, hx, hy, 20 * s, Pp[0], H.cl(1 - tt / 0.6), 0.62); H.parts(g, 11902 + i, tt, { n: 4, x: hx, y: hy, dir: -PI / 2, spread: 0.6, speed: 60 * s, drag: 1, grav: -40 * s, life: 0.5, size: 3 * s, kind: 'ember', c1: Pp[1], c2: Pp[0] }); } }   // armour fizzing
    return { shake: c.shake * 0.2 * a, zoom: 0, flash: 0 }; });
  add('c120', 'วิทยาศาสตร์', 'ระเบิดปฏิกิริยา', 1.2, { n: [3, 1, 4, 'จำนวนสถานะ (ตัวอย่าง)'], shake: [16, 0, 25, 'จอสั่น (px)'], flash: [0.3, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, X1 = tx(o, s), Y1 = ty(o, s), n = Math.round(c.n), Ls = [S.PAL.poison, S.PAL.fire, S.PAL.ice, S.PAL.steel], cam = cam0(P); fwd(g, x, y, f);
    H.star(g, 30 * s, -55 * s, 30 * s, P[1], H.cl(1 - Math.abs(t - 0.2) / 0.1), 0); for (let i = 0; i < n; i++) { const u = t * 6 + i * PI * 2 / n, q = H.cl(t / 0.3); H.glow(g, X1 + Math.cos(u) * 40 * s * (1 - q), Y1 - 45 * s + Math.sin(u) * 18 * s * (1 - q), 18 * s, Ls[i][0], 0.9 * H.cl(1 - (t - 0.3) / 0.05)); }
    for (let i = 0; i < n; i++) burst(g, t - 0.3 - i * 0.03, X1 + (i - (n - 1) / 2) * 20 * s, Y1 - 40 * s, Y1, s, X(c, { smoke: 2, sparks: c.sparks * 0.4 }), Ls[i], 12000 + i, 0.8, o);
    camHit(cam, c, slam(g, t - 0.3, X1, Y1, 128 * s * (0.7 + 0.12 * n), s, c, S.PAL.gold, 12010, o), 1.2 + 0.15 * n, 1); return cam; });

  // ================= COSPLAY (121-128) =================
  add('c121', 'คอสเพลย์', 'ใส่ชุดสัตว์', 1.2, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pk = pal(P, 'pink', o); fwd(g, x, y, f);
    H.star(g, 0, -70 * s, 50 * s, Pk[1], H.cl(1 - Math.abs(t - 0.22) / 0.06), 0); puff(g, t - 0.25, 0, -30 * s, 80 * s, s, X(c, { smoke: c.smoke * 1.2 }), '#f4e8f8', 12100, 0.85);
    burst(g, t - 0.25, 0, -45 * s, 0, s, X(c, { smoke: 0, sparks: c.sparks * 0.6, shards: 6 }), Pk, 12101, 1, o);
    ['#ff7ad0', '#ffd34a', '#7ad7ff'].forEach((col, i) => H.parts(g, 12102 + i, t - 0.3, { n: 8, x: 0, y: -45 * s, dir: -PI / 2, spread: 1.6, speed: 400 * s, drag: 2, grav: 400 * s, life: 0.9, size: 3.5 * s, kind: 'shard', c1: col, add: false, shrink: false })); H.obj(g, o, 0, -45 * s, 30 * s, 'ชุดสัตว์'); return null; });
  add('c122', 'คอสเพลย์', 'กรงเล็บผ้า', 0.9, { shake: [8, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Pk = pal(P, 'pink', o), cam = cam0(Pk); fwd(g, x, y, f);
    [0.08, 0.2, 0.35].forEach((T0, i) => { claws(g, t - T0, 85 * s, (-50 + i * 6) * s, 110 * s, [-0.7, 0.7, -0.15][i], s, c, Pk, 12200 + i); camHit(cam, c, fist(g, t - T0 - 0.03, 85 * s, -45 * s, s, X(c, { sparks: 8 }), Pk, 12210 + i, i === 2 ? 1.4 : 0.9), 0.7); }); return cam; });
  add('c123', 'คอสเพลย์', 'ตบหมีสะเทือน', 1.3, { shake: [18, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.25, 0, 0.35, 'แฟลช'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), cam = cam0(E); fwd(g, x, y, f);
    gather(g, t, 30 * s, -90 * s, 0.35, s, X(c, { embers: 8 }), E, 12300); camHit(cam, c, slam(g, t - 0.4, 40 * s, 0, 154 * s, s, c, E, 12301, o), 1.7, 1);
    if (t > 0.4 && t < 0.9) { g.save(); g.globalAlpha = H.cl(1 - (t - 0.4) / 0.5); for (let i = 0; i < 4; i++) H.glow(g, (40 + (i - 1.5) * 22) * s, -6 * s, 14 * s, E[0], 0.8, 0.62); H.glow(g, 40 * s, 14 * s, 30 * s, E[0], 0.8, 0.62); g.restore(); } return cam; });   // paw print of light
  add('c124', 'คอสเพลย์', 'คำรามหมี', 6.5, { T: [6, 2, 10, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, E = pal(P, 'earth', o), T = (o.T || c.T) + 0.3, cam = cam0(E); fwd(g, x, y, f);
    camHit(cam, c, shout(g, t - 0.3, 256 * s, s, X(c, { distort: c.distort * 1.5 }), E, 12400, o)); const a = t > 0.3 ? live(t - 0.3, T - 0.3, 0.2, 0.5) : 0; g.save(); g.globalAlpha = a; plinth(g, t, 0, 0, 60 * s, s, S.PAL.steel, 1); H.glow(g, 0, -45 * s, 80 * s, S.PAL.steel[0], 0.2); g.restore(); return cam; });
  add('c125', 'คอสเพลย์', 'กัดรัวหมาป่า', 1.2, { shake: [10, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, St = S.PAL.steel, R = pal(P, 'blood', o), X1 = tx(o, s), cam = cam0(St); fwd(g, x, y, f);
    streak(g, t, 0, X1 - 50 * s, -35 * s, 30 * s, s, X(c, { lines: 8 }), St, 12500, 0.15);
    [0.25, 0.35, 0.45, 0.55, 0.7].forEach((T0, i) => { const last = i === 4, tt = t - T0; if (tt > -0.04 && tt < 0.15) { const op = tt < 0 ? 1 + tt / 0.04 : H.cl(1 - tt / 0.05); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(last ? R[1] : St[1], 0.9 * Math.max(0, 1 - tt / 0.15)); g.lineWidth = 4 * s;
        for (const sd of [-1, 1]) { g.beginPath(); g.arc(X1, -45 * s + sd * (6 + 22 * op) * s, 26 * s, sd > 0 ? PI * 1.15 : PI * 0.15, sd > 0 ? PI * 1.85 : PI * 0.85); g.stroke(); } g.restore(); }   // jaws closing
      camHit(cam, c, fist(g, tt, X1, -45 * s, s, c, last ? R : St, 12510 + i, last ? 1.5 : 0.8), last ? 1.4 : 0.6, last); });
    H.parts(g, 12520, t - 0.7, { n: 14, x: X1, y: -45 * s, dir: 0, spread: 0.8, speed: 300 * s, drag: 1.2, grav: 1200 * s, life: 0.7, size: 3.4 * s, kind: 'ember', c1: '#c0182c', c2: '#ff5a6a', add: false }); return cam; });
  add('c126', 'คอสเพลย์', 'หอนเรียกฝูง', 10, { T: [10, 2, 15, 'เวลา (วิ)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Sh = pal(P, 'shadow', o), T = o.T || c.T; fwd(g, x, y, f);
    if (t < 0.6) { for (let i = 0; i < 1; i++) H.ring(g, 10 * s, -90 * s, t - i * 0.12, { r0: 10 * s, r1: 90 * s, w: 4 * s, life: 0.4, c1: S.PAL.steel[0], c2: S.PAL.steel[1] }); H.glow(g, 10 * s, -95 * s, 50 * s, S.PAL.steel[0], H.cl(1 - t / 0.5)); }
    [[-60, -45], [-60, 45]].forEach((q, i) => { puff(g, t - 0.4, q[0] * s, q[1] * s, 50 * s, s, X(c, { smoke: c.smoke * 0.6 }), '#2a2040', 12600 + i, 0.6); const a = t > 0.5 ? live(t - 0.5, T - 0.5, 0.2, 0.5) : 0;
      g.save(); g.globalAlpha = a; H.glow(g, q[0] * s, (q[1] - 25) * s, 45 * s, Sh[0], 0.4); H.parts(g, 12602 + i, t % 0.8, { n: 6, x: q[0] * s, y: (q[1] - 25) * s, dir: PI, spread: 0.4, speed: 60 * s, drag: 0.5, grav: -20 * s, life: 0.8, size: 4 * s, kind: 'ember', c1: Sh[0], c2: Sh[2], add: false, stagger: 0.8 }); g.restore(); H.obj(g, o, q[0] * s, (q[1] - 25) * s, 20 * s, 'หมาป่าเงา'); });
    if (t > 0.5) { g.save(); g.globalAlpha = live(t - 0.5, T - 0.5); H.parts(g, 12610, t % 0.5, { n: 5, x: 20 * s, y: -30 * s, dir: PI, spread: 0.2, speed: 500 * s, drag: 3, life: 0.25, size: 1.6 * s, kind: 'line', c1: S.PAL.steel[1], stretch: 2, stagger: 0.5 }); g.restore(); } return null; });
  add('c127', 'คอสเพลย์', 'ขนนกพายุ', 1.0, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Sk = ['#8ad8ff', '#ffffff', '#1a4a7a']; fwd(g, x, y, f);
    for (const sd of [-1, 1]) { const op = H.ease(t / 0.2); g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(Sk[1], 0.6 * H.cl(1 - (t - 0.3) / 0.3)); g.lineWidth = 3 * s; g.beginPath(); g.arc(-5 * s, -55 * s, 60 * s * op, -PI / 2 + sd * 0.2, -PI / 2 + sd * 1.4, sd < 0); g.stroke(); g.restore(); }   // wings opening
    fan(g, t, 0.25, 7, 0.61, 358 * s, 4 * s, s, X(c, { sparks: c.sparks * 0.7 }), Sk, 12700, 358 / (16 * M)); H.parts(g, 12701, t - 0.25, { n: c.shards, x: 20 * s, y: -50 * s, dir: 0, spread: 0.7, speed: 400 * s, drag: 1.5, grav: 200 * s, life: 0.9, size: 5 * s, kind: 'shard', c1: Sk[1], c2: Sk[0] }); return null; });
  add('c128', 'คอสเพลย์', 'บินโฉบ', 1.6, { dist: [300, 100, 360, 'ระยะโฉบ (ตัวอย่าง)'], shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Sk = ['#8ad8ff', '#ffffff', '#1a4a7a'], X1 = (o.tx != null ? o.tx : c.dist) * s, cam = cam0(Sk); fwd(g, x, y, f);
    if (t < 0.3) { H.smoke(g, 12800, t, { n: c.smoke, x: 0, y: 0, dir: 0, spread: PI, speed: 120 * s, rise: 10 * s, size: 26 * s, life: 0.7, col: '#dff0ff', alpha: 0.4 }); H.parts(g, 12801, t - 0.1, { n: c.lines, x: 0, y: -40 * s, dir: -PI / 2, spread: 0.2, speed: 900 * s, drag: 3, life: 0.3, size: 2 * s, kind: 'line', c1: Sk[1], stretch: 2 }); }
    if (t > 0.15 && t < 0.85) { const q = (t - 0.15) / 0.7, hx = X1 * H.easeIn(Math.max(0, (q - 0.6) / 0.4)) * 0 + (q < 0.85 ? X1 * q * 0.3 : X1), hy = -260 * s * Math.sin(Math.min(1, q / 0.85) * PI / 2) * (q < 0.85 ? 1 : 0);
      if (q >= 0.85) { const d = (q - 0.85) / 0.15; trail(g, t, X1 * 0.3 + (X1 - X1 * 0.3) * d, -260 * s * (1 - d) - 40 * s * d, Math.atan2(220 * s, X1 * 0.7), 200 * s, 20 * s, s, c, Sk, 12802); }
      else { H.glow(g, hx, hy - 40 * s, 50 * s, Sk[0], 0.6); H.parts(g, 12803, t % 0.4, { n: 6, x: hx, y: hy - 40 * s, dir: PI / 2, spread: 1, speed: 60 * s, drag: 1, grav: 120 * s, life: 0.4, size: 4 * s, kind: 'shard', c1: Sk[1], c2: Sk[0], stagger: 0.4 }); }
      g.save(); g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X1, 0, 50 * s * q, 30 * s * q, 0, 0, PI * 2); g.fill(); g.restore(); }
    camHit(cam, c, slam(g, t - 0.85, X1, 0, 102 * s, s, c, Sk, 12804, o), 1.5, 1); return cam; });

  // ================= STUDENT COUNCIL (129-130) =================
  add('c129', 'สภานักเรียน', 'ประกาศหน้าเสาธง', 1.3, { r: [307, 100, 500, 'รัศมี 6 ม.'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Gd = pal(P, 'gold', o), cam = cam0(Gd); fwd(g, x, y, f); H.obj(g, o, 30 * s, -60 * s, 14 * s, 'โทรโข่ง');
    gather(g, t, 30 * s, -60 * s, 0.3, s, X(c, { embers: 8 }), Gd, 12900); camHit(cam, c, shout(g, t - 0.3, c.r * s, s, c, Gd, 12901, o)); cone(g, t, 35 * s, -60 * s, 220 * s, PI / 5, s, X(c, { sparks: 0 }), Gd, 12902, 0.3, 0.7, 'sound');
    if (t > 0.4) aura(g, t - 0.4, 0.9, 70 * s, s, X(c, { embers: 12 }), Gd, 12903, 30); return cam; });
  add('c130', 'สภานักเรียน', 'สั่งพักการเรียน', 2.6, {}, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, Rd = ['#ff6a6a', '#fff0f0', '#6a1010'], X1 = tx(o, s), Y1 = ty(o, s) - 60 * s, cam = cam0(Rd); fwd(g, x, y, f);
    H.star(g, 30 * s, -55 * s, 30 * s, Rd[1], H.cl(1 - Math.abs(t - 0.2) / 0.08), 0); if (t > 0.2 && t < 0.35) { const u = (t - 0.2) / 0.15; trail(g, t, 30 * s + (X1 - 30 * s) * u, -55 * s + (Y1 + 55 * s) * u, 0, 80 * s, 6 * s, s, X(c, { embers: 5 }), Rd, 13000); H.obj(g, o, 30 * s + (X1 - 30 * s) * u, -55 * s + (Y1 + 55 * s) * u, 9 * s, 'ใบสั่ง'); }
    camHit(cam, c, burst(g, t - 0.35, X1, Y1, ty(o, s), s, X(c, { smoke: 2 }), Rd, 13001, 0.9, o), 0.8); if (t > 0.35) { const a = live(t - 0.35, 2.2, 0.1, 0.4); H.obj(g, o, X1, Y1, 12 * s, 'ใบสั่ง');
      g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(Rd[0], 0.7); g.lineWidth = 3 * s; for (let i = 0; i < 4; i++) { const u = i * PI / 2 + PI / 4; g.beginPath(); g.moveTo(X1 + Math.cos(u) * 34 * s, Y1 + 15 * s + Math.sin(u) * 30 * s); g.lineTo(X1 + Math.cos(u) * 50 * s, Y1 + 15 * s + Math.sin(u) * 44 * s); g.stroke(); }
      g.restore(); plinth(g, t, X1, ty(o, s), 40 * s, s, Rd, a); H.glow(g, X1, Y1 + 20 * s, 50 * s, Rd[0], 0.3 * a); } return cam; });
  // air-gun pellets as real projectiles in the game (owner 2026-12-11): the pellet follows the game ball (genPlay ref), the muzzle flash stays at the hero
  add('bbshot', 'ยิงปืนลม', 'เม็ดบีบีที่บินจริง', 0.8, { tail: [70, 10, 200, 'หางแสง'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, px = (o.px != null ? o.px : 40 + 1500 * t) * s, py = ((o.py != null ? o.py : 0) - 42) * s, a = o.ang || 0; fwd(g, x, y, f);
    trail(g, t, px, py, a, c.tail * s, 4 * s, s, X(c, { embers: 2 }), P, 14000); H.glow(g, px, py, 16 * s, P[0], 0.6); H.glow(g, px, py, 6 * s, '#ffffff', 0.95); return null; });
  add('bbmuz', 'ยิงปืนลม', 'ปากกระบอก', 0.4, { shake: [3, 0, 25, 'จอสั่น (px)'] }, (g, x, y, f, t, P, k, o, c) => { const s = k * c.size, cam = cam0(P), n = o.n || 1, sp = o.big ? 1.4 : 1; fwd(g, x, y, f); H.obj(g, o, 30 * s, -45 * s, 12 * s, 'ปืนลม');
    for (let i = 0; i < n; i++) { const tt = t - i * 0.1; if (tt < 0) continue; H.glow(g, 44 * s, -45 * s, 26 * s * sp, P[0], H.cl(1 - tt / 0.12)); H.star(g, 44 * s, -45 * s, 22 * s * sp, P[1], H.cl(1 - tt / 0.1), 0);
      H.smoke(g, 14010 + i, tt, { n: 3, x: 48 * s, y: -45 * s, dir: 0, spread: 0.5, speed: 70 * s, rise: 18 * s, size: 14 * s * sp, life: 0.5, col: '#d0d6e0', alpha: 0.35 });
      H.parts(g, 14020 + i, tt, { n: 1, x: 30 * s, y: -45 * s, dir: -2.2, spread: 0.2, speed: 220 * s, drag: 1, grav: 900 * s, life: 0.45, size: 3 * s, kind: 'shard', c1: '#ffd34a', add: false }); }
    if (cam && t < 0.08) cam.shake = c.shake; return cam; });
})();
