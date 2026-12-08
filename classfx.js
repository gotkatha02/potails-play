// Class skill effects (owner 2026-12-08): cartoon code VFX for the class skills, one class at a time.
// Look: dark outline in the element's own colour (never black), 2-3 flat tones, no additive glow, no white-outs,
// no magic circles under the feet. Ground pieces (cracks, shock rings, back halves of spins) are drawn UNDER the
// characters (layer 0), the rest over them (layer 1). The game and the gallery page fx.html both use this file.
//   CFX.play(id, {x, y, f, ...})   one effect of a skill at a world point, f = facing (1 right, -1 left)
//   CFX.hit(x, y, z, {pal, big, crit})   impact mark on a target
//   CFX.proj(w, {pal})             follows a flying wave object {x, y, f, size, gone}
//   CFX.st = {x, y, f, flow, wind, windN, combo, full}   lasting looks, set every frame by the page
//   CFX.step(dt) · CFX.draw(g, X, Y, s, layer, HP) · CFX.hs = hit-stop seconds the page should hold the game
(function () {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), cl = v => v < 0 ? 0 : v > 1 ? 1 : v, ease = p => 1 - Math.pow(1 - cl(p), 3);
  // ink = the soft coloured edge (not a dark outline), glow = the light the piece gives off (owner 2026-12-08: a little light, like the old wolf effects)
  const PAL = {
    steel: { ink: '#7fcdf2', mid: '#cfeeff', lite: '#f2fbff', hi: '#ffffff', glow: '#6fd0ff' },
    gold: { ink: '#ff9a1c', mid: '#ffc247', lite: '#ffe9a0', hi: '#fffdf0', glow: '#ffa826' },
    wind: { ink: '#3aa8ee', mid: '#8fd6ff', lite: '#dcf5ff', hi: '#ffffff', glow: '#48b8ff' },
    flow: { ink: '#2ccabc', mid: '#7fe8dc', lite: '#d2fff8', hi: '#ffffff', glow: '#3fe0d0' },
    dust: { ink: '#b89a72', mid: '#e3cfa8', lite: '#f6ead0', hi: '#fffaf0', glow: '#ffe9c0' },
    gray: { ink: '#8a857c', mid: '#a8a39a', lite: '#d8d4cc', hi: '#f2f0ea', glow: '#cfcac0' } };
  const parts = [], bits = [], C = { hs: 0, HP: 82, PAL, st: { x: 0, y: 0, f: 1, flow: 0, wind: 0, windN: 0, combo: 0, full: 0 } };
  let G, SX, SY, S, TT = 0, emT = 0, cPrev = 0, cPop = 9;
  const add = o => { o.t = -(o.delay || 0) + (o.t0 || 0); parts.push(o); return o; };

  // ---------- shapes ----------
  // crescent between angles A..B at radius r, w thick: pointed tail at A, thick head at B (sym = both ends pointed)
  function cres(r, A, B, w, sym) {
    const N = 18; G.beginPath();
    for (let i = 0; i <= N; i++) { const a = A + (B - A) * i / N; G.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    for (let i = N; i >= 0; i--) { const t = i / N, a = A + (B - A) * t, k = sym ? Math.pow(Math.sin(Math.PI * t), 0.75) : Math.pow(t, 0.7) * (t > 0.9 ? 0.35 + 0.65 * (1 - t) / 0.1 : 1); G.lineTo(Math.cos(a) * (r - w * k), Math.sin(a) * (r - w * k)); }
    G.closePath();
  }
  const inkFill = (ink, fill, lw) => { const a = G.globalAlpha; G.lineJoin = 'round'; G.lineWidth = lw || 6; G.strokeStyle = ink; G.globalAlpha = a * 0.6; G.stroke(); G.globalAlpha = a; G.fillStyle = fill; G.fill(); };
  const soft = (pal, k) => { G.shadowColor = pal.glow; G.shadowBlur = (k || 14) * S; };
  function light(x, y, z, r, col, a, sq) {   // a soft pool of light (additive), sq squashes it flat on the ground
    if (a <= 0.01 || r < 1) return; const X0 = SX(x), Y0 = SY(y) - z * S, R = r * S, gr = G.createRadialGradient(X0, Y0 / (sq || 1), 0, X0, Y0 / (sq || 1), R); gr.addColorStop(0, col); gr.addColorStop(1, col + '00');
    G.save(); G.globalCompositeOperation = 'lighter'; G.globalAlpha = a; if (sq) G.scale(1, sq); G.fillStyle = gr; G.fillRect(X0 - R, Y0 / (sq || 1) - R, R * 2, R * 2); G.restore();
  }
  const flash = (x, y, z, r, pal, o) => add(Object.assign({ x, y, z, T: 0.14, L: 1, a: 0.5, d(p) { light(this.x, this.y, this.z, r * (0.7 + 0.3 * p), pal.glow, this.a * (1 - p), this.sq); } }, o));
  function cres3(r, A, B, w, pal, sym) {   // 3 flat tones: mid body, light band, white edge on the outside
    cres(r, A, B, w, sym); soft(pal); G.fillStyle = pal.mid; G.fill(); G.shadowBlur = 0; G.lineWidth = 2.5; G.strokeStyle = pal.ink; G.stroke();
    const gr = G.createRadialGradient(0, 0, Math.max(1, r - w), 0, 0, r); gr.addColorStop(0, pal.ink + '66'); gr.addColorStop(0.5, pal.mid); gr.addColorStop(0.82, pal.lite); gr.addColorStop(1, pal.hi); G.fillStyle = gr; G.fill();
    cres(r - 2.5, A + (B - A) * 0.22, B - (sym ? (B - A) * 0.22 : 0), w * 0.2, sym); G.fillStyle = pal.hi; G.fill();
  }
  function star(n, R, r2, rot) { G.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i % 2 ? r2 : R; G.lineTo(Math.cos(a) * q, Math.sin(a) * q); } G.closePath(); }
  const at = (o, z) => { G.translate(SX(o.x), SY(o.y) - (z == null ? o.z || 0 : z) * S); G.scale(S, S); };

  // ---------- small pieces (pool) ----------
  function bit(k, x, y, z, vx, vy, vz, T, o) { if (bits.length > 260) bits.shift(); bits.push(Object.assign({ k, x, y, z, vx, vy, vz, t: 0, T, g: 0, sz: 6, rot: rnd(0, TAU), vr: rnd(-8, 8), pal: PAL.steel, L: 1 }, o)); }
  function drawBit(b) {
    const p = b.t / b.T, pal = b.pal; G.save(); at(b);
    if (b.k === 'spark') { const a = Math.atan2(b.vy * 0.5 - b.vz, b.vx), l = b.sz * (2.2 - p * 1.4); G.rotate(a); G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1; G.beginPath(); G.moveTo(l, 0); G.lineTo(0, b.sz * 0.33); G.lineTo(-l * 0.6, 0); G.lineTo(0, -b.sz * 0.33); G.closePath(); inkFill(pal.ink, pal.lite, 3); }
    else if (b.k === 'shard') { G.rotate(b.rot); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; G.beginPath(); G.moveTo(b.sz, 0); G.lineTo(-b.sz * 0.6, b.sz * 0.6); G.lineTo(-b.sz * 0.4, -b.sz * 0.7); G.closePath(); inkFill(pal.ink, pal.mid, 3); G.beginPath(); G.moveTo(b.sz, 0); G.lineTo(-b.sz * 0.4, -b.sz * 0.7); G.lineTo(0, 0); G.closePath(); G.fillStyle = pal.lite; G.fill(); }
    else if (b.k === 'dust') { const r = b.sz * (0.55 + 0.75 * ease(p)); G.globalAlpha = 1 - p * p; G.beginPath(); G.arc(-r * 0.5, 0, r * 0.7, 0, TAU); G.arc(r * 0.45, r * 0.1, r * 0.6, 0, TAU); G.arc(0, -r * 0.45, r * 0.75, 0, TAU); inkFill(pal.ink, pal.lite, 3.5); G.beginPath(); G.arc(-r * 0.1, -r * 0.6, r * 0.3, 0, TAU); G.fillStyle = pal.hi; G.fill(); }
    else if (b.k === 'streak') { const a = Math.atan2(b.vy * 0.5 - b.vz, b.vx), l = b.sz * 5 * (1 - p * 0.6); G.rotate(a); G.globalAlpha = 1 - p; G.lineCap = 'round'; G.beginPath(); G.moveTo(-l, 0); G.quadraticCurveTo(-l * 0.4, -b.sz * (b.bend || 0), 0, 0); G.lineWidth = b.sz * 0.5 + 3; G.strokeStyle = pal.ink; G.stroke(); G.lineWidth = b.sz * 0.5; G.strokeStyle = pal.lite; G.stroke(); }
    else if (b.k === 'star') { const q = Math.sin(Math.PI * p); G.rotate(b.rot); star(4, b.sz * q, b.sz * 0.28 * q, 0); inkFill(pal.ink, pal.hi, 3); }
    else if (b.k === 'chev') { G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : Math.min(1, p * 6); const w = b.sz; G.beginPath(); G.moveTo(-w, w * 0.5); G.lineTo(0, -w * 0.5); G.lineTo(w, w * 0.5); G.lineTo(w, w * 1.05); G.lineTo(0, w * 0.1); G.lineTo(-w, w * 1.05); G.closePath(); inkFill(pal.ink, pal.lite, 3.5); }
    G.restore();
  }
  const sparks = (x, y, z, n, pal, v, o) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), q = rnd(0.5, 1) * v; bit('spark', x, y, z, Math.cos(a) * q, Math.sin(a) * q * 0.5, Math.sin(a) * q * 0.6 + rnd(0, v * 0.3), rnd(0.16, 0.28), Object.assign({ pal, sz: rnd(4, 7) }, o)); } };
  const dusts = (x, y, n, r, o) => { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.3, 0.3); bit('dust', x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.25, 3, Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.7, rnd(8, 26), rnd(0.35, 0.55), Object.assign({ pal: PAL.dust, sz: rnd(9, 14), L: Math.sin(a) < 0 ? 0 : 1, drag: 4 }, o)); } };
  const shards = (x, y, z, n, pal, v, f) => { for (let i = 0; i < n; i++) bit('shard', x, y, z, (f || 0) * rnd(20, 90) + rnd(-v, v), rnd(-v, v) * 0.4, rnd(v * 0.9, v * 2), rnd(0.45, 0.7), { pal, sz: rnd(4, 8), g: 900, bounce: 1 }); };

  // ---------- parts ----------
  function slash(o) {   // a blade smear: the head sweeps A -> B fast, then the tail eats it up (born part-way open: effects start on the hit frame)
    o.t0 = o.t0 == null ? (o.T || 0.26) * 0.22 : o.t0;
    return add(Object.assign({ T: 0.26, r: 120, w: 40, a0: -2.2, a1: 0.8, tilt: 0, sq: 0.85, z: C.HP * 0.5, pal: PAL.steel, L: 1, f: 1,
      d(p, layer) { const lead = ease(p / 0.42), tail = ease((p - 0.26) / 0.74); if (lead - tail < 0.03) return; const A = this.a0 + (this.a1 - this.a0) * tail, B = this.a0 + (this.a1 - this.a0) * lead;
        if (!layer || this.L === 1) light(this.x + this.f * this.r * (this.L === 2 ? 0 : 0.45), this.y, 0, this.r * 0.9, this.pal.glow, 0.2 * (1 - p), 0.5);
        G.translate(SX(this.x), SY(this.y) - this.z * S); G.scale(this.f * S, S); G.rotate(this.tilt); G.scale(1, this.sq);
        if (this.L === 2) { G.beginPath(); G.rect(-999, layer ? 0 : -999, 1998, 999); G.clip(); }
        G.globalAlpha = p > 0.78 ? (1 - p) / 0.22 : 1; cres3(this.r, A, B, this.w * (1 - 0.3 * tail), this.pal); } }, o));
  }
  function burst(x, y, z, o) {   // comic impact star, born a little into its life so it is already open during hit-stop
    o = o || {}; const pal = o.pal || PAL.steel, n = o.n || 7, R = o.r || 30, jit = Array.from({ length: n * 2 }, (_, i) => i % 2 ? rnd(0.36, 0.5) : rnd(0.78, 1.1)), rot = rnd(0, TAU);
    add({ x, y, z, T: o.T || 0.22, t0: 0.035, L: 1, delay: o.delay, d(p) { const sc = p < 0.3 ? 0.55 + 0.45 * ease(p / 0.3) : 1 - (p - 0.3) / 0.7 * 0.5; at(this); G.globalAlpha = p > 0.65 ? (1 - p) / 0.35 : 1;
      G.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = R * sc * jit[i]; G.lineTo(Math.cos(a) * q, Math.sin(a) * q); } G.closePath(); soft(pal, 12); inkFill(pal.ink, pal.lite, 5); G.shadowBlur = 0;
      star(n, R * sc * 0.52, R * sc * 0.24, rot + 0.3); G.fillStyle = pal.hi; G.fill();
      if (o.crit) { G.rotate(0.5); for (let k = 0; k < 2; k++) { G.rotate(Math.PI / 2); G.beginPath(); G.moveTo(R * 2.1 * sc, 0); G.lineTo(0, 3.5); G.lineTo(-R * 2.1 * sc, 0); G.lineTo(0, -3.5); G.closePath(); inkFill(PAL.gold.ink, PAL.gold.lite, 4); } } } });
  }
  function ring(x, y, r, o) {   // broken shock ring on the ground
    o = o || {}; const pal = o.pal || PAL.dust, rot = rnd(0, TAU);
    add({ x, y, T: o.T || 0.34, L: 0, delay: o.delay, d(p) { const q = r * (0.3 + 0.7 * ease(p)), lw = (o.lw || 9) * (1 - p); G.globalAlpha = 1 - p * p; G.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) { G.strokeStyle = pass ? pal.lite : pal.ink; G.lineWidth = (lw + (pass ? 0 : 4)) * S; for (let i = 0; i < 5; i++) { const a = rot + i * TAU / 5; G.beginPath(); G.ellipse(SX(x), SY(y), q * S, q * 0.5 * S, 0, a, a + 0.85); G.stroke(); } } } });
  }
  function crack(x, y, f, len, o) {   // jagged crack running forward on the ground, with short side cracks
    const mk = (x0, y0, dx, dy, L, w) => { const n = Math.max(3, Math.round(L / 22)), P = []; for (let i = 0; i <= n; i++) { const t = i / n; P.push([x0 + dx * L * t + (i && i < n ? rnd(-5, 5) : 0), y0 + dy * L * t + (i && i < n ? rnd(-7, 7) : 0), w * (1 - t) + 0.6]); } return P; };
    const main = mk(x, y, f, 0, len, 13), br = [main]; for (let i = 1; i < main.length - 1; i++) if (i % 2) { const s = i % 4 === 1 ? 1 : -1; br.push(mk(main[i][0], main[i][1], f * 0.55, s * 0.5, len * rnd(0.16, 0.3), 6)); }
    add({ T: (o && o.T) || 1.5, L: 0, d(p) { const show = cl(p / 0.06), al = p > 0.55 ? (1 - p) / 0.45 : 1; G.globalAlpha = al;
      for (const P of br) { const n = Math.max(2, Math.ceil(P.length * show)); for (let pass = 0; pass < 2; pass++) { G.beginPath(); for (let i = 0; i < n; i++) G.lineTo(SX(P[i][0]), SY(P[i][1]) - (P[i][2] + (pass ? 0 : 2)) * 0.5 * S); for (let i = n - 1; i >= 0; i--) G.lineTo(SX(P[i][0]), SY(P[i][1]) + (P[i][2] + (pass ? -1 : 1.5)) * 0.5 * S); G.closePath(); G.fillStyle = pass ? '#3a2416' : '#c9a876'; G.fill(); }
        if (o && o.pal && p < 0.4) { G.save(); G.globalCompositeOperation = 'lighter'; G.globalAlpha = (1 - p / 0.4) * 0.9; G.lineWidth = 3 * S; G.lineCap = 'round'; soft(o.pal, 10); G.strokeStyle = o.pal.lite; G.beginPath(); for (let i = 0; i < n; i++) G.lineTo(SX(P[i][0]), SY(P[i][1])); G.stroke(); G.restore(); } } } });
  }
  function glint(x, y, z, o) {   // four-point twinkle (wind-up tell)
    o = o || {}; const pal = o.pal || PAL.steel; add({ x, y, z, T: o.T || 0.3, L: 1, delay: o.delay, d(p) { const q = Math.sin(Math.PI * Math.pow(p, 0.7)) * (o.r || 20); at(this); G.rotate(p * 1.6); star(4, q, q * 0.22, 0); soft(pal, 12); inkFill(pal.ink, pal.lite, 4); G.shadowBlur = 0; star(4, q * 0.5, q * 0.12, 0); G.fillStyle = pal.hi; G.fill(); } });
  }
  function gather(x, y, z, o) {   // short lines pulled into a point (power gathers)
    const pal = o.pal || PAL.steel, L = Array.from({ length: o.n || 7 }, () => [rnd(0, TAU), rnd(0.7, 1.1), rnd(0, 0.35)]);
    add({ x, y, z, T: o.T || 0.3, L: 1, d(p) { at(this); G.lineCap = 'round'; for (const l of L) { const q = cl((p - l[2]) / (1 - l[2])); if (q <= 0 || q >= 1) continue; const r1 = (o.r || 70) * l[1] * (1 - ease(q)) + 6, r0 = r1 + 36 * (1 - q); for (let pass = 0; pass < 2; pass++) { G.beginPath(); G.moveTo(Math.cos(l[0]) * r0, Math.sin(l[0]) * r0 * 0.8); G.lineTo(Math.cos(l[0]) * r1, Math.sin(l[0]) * r1 * 0.8); G.lineWidth = pass ? 4.5 : 9; G.strokeStyle = pass ? pal.lite : pal.ink; G.stroke(); } } } });
  }
  function ribbon(o) {   // a ribbon winding up round the body, back half under the characters
    add(Object.assign({ T: 0.6, L: 2, pal: PAL.flow, ph: 0, rad: 36, d(p, layer) { G.lineCap = 'round'; G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; const N = 16, head = ease(p / 0.75) * 1.25;
      for (let i = 0; i < N; i++) { const u0 = head - 0.5 + i / N * 0.5, u1 = u0 + 0.5 / N; if (u1 < 0 || u0 > 1) continue; const P = u => { const a = this.ph + u * 7.5; return [SX(this.x) + Math.cos(a) * this.rad * (1 - u * 0.25) * S, SY(this.y) + (Math.sin(a) * this.rad * 0.36 - u * C.HP * 1.15) * S, Math.sin(a)]; };
        const A = P(Math.max(0, u0)), B = P(Math.min(1, u1)); if ((A[2] < 0 ? 0 : 1) !== layer) continue; const w = (4 + 9 * i / N) * S;
        G.beginPath(); G.moveTo(A[0], A[1]); G.lineTo(B[0], B[1]); G.lineWidth = w + 3.5 * S; G.strokeStyle = this.pal.ink; G.globalAlpha *= 0.6; G.stroke(); G.globalAlpha /= 0.6; G.lineWidth = w; G.strokeStyle = i > N - 4 ? this.pal.hi : this.pal.lite; G.stroke(); } } }, o));
  }

  // ---------- hits and flying waves ----------
  function cut(x, y, z, ang, len, pal, o) {   // a cut mark: a thin bright line that whips across the target along the blade's path, then closes
    o = o || {}; add({ x, y, z, T: o.T || 0.2, t0: 0.03, L: 1, delay: o.delay, d(p) { const a = ease(p / 0.3), b = ease((p - 0.25) / 0.75), w = (o.w || 7) * (1 - p * 0.8); at(this); G.rotate(ang);
      const x0 = -len + 2 * len * b, x1 = -len + 2 * len * a, xm = (x0 + x1) / 2; if (x1 - x0 < 2) return;
      G.beginPath(); G.moveTo(x0, 0); G.quadraticCurveTo(xm, -w, x1, 0); G.quadraticCurveTo(xm, w, x0, 0); G.closePath(); soft(pal, 12); G.fillStyle = pal.mid; G.fill(); G.shadowBlur = 0; G.lineWidth = 2; G.strokeStyle = pal.ink; G.stroke();
      G.beginPath(); G.moveTo(x0 + (x1 - x0) * 0.15, 0); G.quadraticCurveTo(xm, -w * 0.4, x1, 0); G.quadraticCurveTo(xm, w * 0.4, x0 + (x1 - x0) * 0.15, 0); G.fillStyle = pal.hi; G.fill(); } });
  }
  // impact on a target: a cut along the blade's direction (o.ang, as seen facing right; o.f mirrors it), sparks flying off along the cut
  C.hit = function (x, y, z, o) {
    o = o || {}; const f = o.f || 1, pal = o.crit ? PAL.gold : o.pal || PAL.steel, big = o.big ? 1.5 : 1, a0 = o.ang == null ? rnd(-0.9, 0.9) : o.ang, ang = f > 0 ? a0 : Math.PI - a0, len = (o.light ? 30 : 40) * big;
    cut(x, y, z, ang, len, pal, { w: 7 * big }); if (o.crit || o.big) cut(x, y, z, ang + (o.big ? 0.5 : 1.3) * f, len * 0.8, pal, { w: 6 * big, delay: 0.04 });
    flash(x, y, z, 44 * big, pal, { t0: 0.02, a: 0.4 });
    for (let i = 0; i < (o.big ? 8 : o.light ? 3 : 5); i++) { const s = i % 2 ? 1 : -1, q = rnd(160, 320) * big * s, j = rnd(-0.35, 0.35); bit('spark', x, y, z, Math.cos(ang + j) * q, 0, -Math.sin(ang + j) * q, rnd(0.14, 0.24), { pal, sz: rnd(4, 6.5) }); }
    if (o.big) { shards(x, y, z, 5, PAL.dust, 120, f); dusts(x, y, 4, 34); }
    C.hs = Math.max(C.hs, o.big ? 0.11 : o.light ? 0 : 0.055);
  };
  C.proj = function (w, o) {
    o = o || {}; const pal = o.pal || PAL.wind; let em = 0;
    add({ T: 9, L: 2, d(p, layer) { if (w.gone) { this.t = 99; return; } const k = w.size || 1, wob = 1 + 0.07 * Math.sin(TT * 34);
        if (!layer) { light(w.x, w.y, 0, 70 * k, pal.glow, 0.3, 0.5); return; }
        G.translate(SX(w.x), SY(w.y) - C.HP * 0.48 * S); G.scale(w.f * S * k, S * k * wob);
        G.globalCompositeOperation = 'lighter'; for (let i = 5; i > 0; i--) { G.globalAlpha = 0.07 * (6 - i); cres(48 - i * 13, -1.15 + i * 0.04, 1.15 - i * 0.04, 15, 1); G.fillStyle = pal.mid; G.fill(); } G.globalCompositeOperation = 'source-over';
        G.globalAlpha = 1; cres3(48, -1.22, 1.22, 24, pal, 1); },
      u(dt) { if (w.gone) { if (!w.silent) { for (let i = 0; i < 5; i++) bit('streak', w.x, w.y, C.HP * 0.48 + rnd(-14, 14), w.f * rnd(120, 260), rnd(-60, 60), rnd(-40, 90), 0.22, { pal, sz: 5, bend: rnd(-3, 3) }); sparks(w.x, w.y, C.HP * 0.48, 4, pal, 160); } return; }
        if ((em += dt) > 0.035) { em = 0; const k = w.size || 1; bit('streak', w.x - w.f * 26 * k, w.y + rnd(-10, 10), C.HP * 0.48 + rnd(-26, 26) * k, -w.f * rnd(60, 160), 0, rnd(-20, 20), 0.2, { pal, sz: rnd(3, 5) * k, bend: rnd(-2, 2) }); if (Math.random() < 0.4) bit('dust', w.x - w.f * 10, w.y, 2, -w.f * 40, 0, 20, 0.3, { sz: 6 * k, L: 0 }); } } });
  };

  // ---------- swordsman (class 1): what each skill shows ----------
  const R = {
    // ฟันสามจังหวะ: down cut, rising cut, then a wide level cut that reaches further
    tri1(o) { slash({ x: o.x, y: o.y, f: o.f, a0: -2.3, a1: 0.75, tilt: 0.18, sq: 0.82, r: 112, w: 36, T: 0.2 }); },
    tri2(o) { slash({ x: o.x, y: o.y, f: o.f, a0: 1.05, a1: -2.0, tilt: -0.1, sq: 0.78, r: 116, w: 36, T: 0.2 }); },
    tri3(o) { slash({ x: o.x, y: o.y, f: o.f, a0: -2.5, a1: 2.1, sq: 0.36, r: 150, w: 50, T: 0.28, L: 2, z: C.HP * 0.42 });
      for (let i = 0; i < 4; i++) bit('streak', o.x + o.f * rnd(30, 90), o.y + rnd(-20, 20), rnd(18, 56), o.f * rnd(260, 420), 0, 0, 0.18, { sz: 5 }); dusts(o.x + o.f * 20, o.y, 3, 30); },
    // ฟันกวาดวง: one full turn of the blade round the hero, dust thrown out at the rim
    spin(o) { flash(o.x, o.y, 0, 210, PAL.steel, { T: 0.4, a: 0.35, L: 0, sq: 0.5 }); slash({ x: o.x, y: o.y, f: o.f, a0: -0.6, a1: TAU + 0.5, sq: 0.44, r: 165, w: 46, T: 0.36, L: 2, z: C.HP * 0.4, t0: 0.09 }); slash({ x: o.x, y: o.y, f: o.f, a0: -0.6, a1: TAU + 0.5, sq: 0.44, r: 112, w: 20, T: 0.36, L: 2, z: C.HP * 0.4, delay: 0.03, pal: PAL.wind });
      ring(o.x, o.y, 175, { delay: 0.1, T: 0.4 }); dusts(o.x, o.y, 9, 150, { delay: 0 }); },
    // ฟันผ่า: the blade is lifted and gathers power (gold when it eats combo), then one heavy chop that breaks the ground
    cleaveUp(o) { const pal = o.combo ? PAL.gold : PAL.steel, x = o.x - o.f * 14, z = C.HP * 1.28; gather(x, o.y, z, { pal, T: 0.3, r: 88 + (o.combo || 0) * 3 }); flash(x, o.y, z, 70, pal, { T: 0.34, a: 0.45, delay: 0.04 }); glint(x, o.y, z, { pal, delay: 0.16, T: 0.22, r: 28 + (o.combo || 0) * 1.4 });
      slash({ x: o.x + o.f * 8, y: o.y, f: o.f, a0: -2.35, a1: 0.62, sq: 1, r: 150 + (o.combo || 0) * 2, w: 58 + (o.combo || 0) * 2, T: 0.32, pal, z: C.HP * 0.55, delay: (o.lead || 0.36) - 0.12, t0: 0 });
      for (let i = 0; i < (o.combo || 0); i++) { const a = rnd(0, TAU); bit('spark', o.x + Math.cos(a) * 50, o.y, C.HP * 1.3 + Math.sin(a) * 40, -Math.cos(a) * 190 - o.f * 30, 0, -Math.sin(a) * 150, 0.26, { pal: PAL.gold, sz: 6 }); } },
    cleave(o) { const c = o.combo || 0, pal = c ? PAL.gold : PAL.steel, hx = o.x + o.f * 105;
      crack(o.x + o.f * 50, o.y, o.f, 150 + c * 9, { pal }); ring(hx, o.y, 70 + c * 6, { T: 0.36 }); if (c >= 5) ring(hx, o.y, 120 + c * 5, { T: 0.44, delay: 0.05, lw: 6 });
      dusts(hx, o.y, 6 + (c > 4 ? 3 : 0), 60); shards(hx, o.y, 4, 6 + Math.round(c / 2), PAL.dust, 150, o.f); flash(hx, o.y, 20, 150 + c * 8, pal, { T: 0.22, a: 0.55 }); flash(hx, o.y, 0, 190 + c * 8, pal, { T: 0.5, a: 0.4, L: 0, sq: 0.5 }); C.hs = Math.max(C.hs, 0.11); },
    // คลื่นดาบ: a quick cut that lets a wave go (the wave itself is CFX.proj)
    waveCast(o) { slash({ x: o.x, y: o.y, f: o.f, a0: -1.9, a1: 0.9, tilt: 0.1, sq: 0.8, r: 104, w: 30, T: 0.18, pal: PAL.wind }); for (let i = 0; i < 3; i++) bit('streak', o.x + o.f * 40, o.y + rnd(-12, 12), rnd(24, 52), o.f * rnd(300, 460), 0, 0, 0.16, { pal: PAL.wind, sz: 4 }); },
    // จังหวะไหลลื่น: two ribbons wind up the body and speed marks rise: he moves faster now
    flow(o) { flash(o.x, o.y, C.HP * 0.55, C.HP * 1.1, PAL.flow, { T: 0.4, a: 0.45 }); ribbon({ x: o.x, y: o.y, ph: 0 }); ribbon({ x: o.x, y: o.y, ph: Math.PI, delay: 0.06 });
      for (let i = 0; i < 3; i++) bit('chev', o.x, o.y, C.HP * (1.2 + i * 0.16), 0, 0, 70, 0.55, { pal: PAL.flow, sz: 16 - i * 3, t: -0.1 * i - 0.2 }); sparks(o.x, o.y, C.HP * 0.6, 6, PAL.flow, 150); },
    // ดาบอาบลม: wind wraps the blade hand; while it lasts small wind blades circle him (1-3 = swings until the next wave)
    wind(o) { flash(o.x, o.y, C.HP * 0.55, C.HP * 1.1, PAL.wind, { T: 0.4, a: 0.45 }); for (let i = 0; i < 3; i++) slash({ x: o.x + o.f * 12, y: o.y, f: o.f, a0: i * 2.1, a1: i * 2.1 + TAU * 0.9, sq: 0.42, r: 52 - i * 6, w: 16, T: 0.34, delay: i * 0.07, pal: PAL.wind, L: 2, z: C.HP * (0.5 + i * 0.18) });
      for (let i = 0; i < 6; i++) bit('streak', o.x + rnd(-24, 24), o.y + rnd(-8, 8), rnd(10, 50), rnd(-30, 30), 0, rnd(120, 220), 0.3, { pal: PAL.wind, sz: 4, bend: rnd(-4, 4), t: -i * 0.03 }); },
    windWave(o) { for (let i = 0; i < 2; i++) bit('streak', o.x + o.f * 30, o.y + rnd(-8, 8), rnd(26, 50), o.f * rnd(260, 380), 0, 0, 0.14, { pal: PAL.wind, sz: 3.5 }); },
    // combo lost (3 s without a hit, or a roll): the counter breaks into grey chips
    comboLost(o) { shards(o.x, o.y, C.HP * 1.38, Math.min(8, 2 + (o.n || 0)), PAL.gray, 90, 0); },
    jobUp(o) { ribbon({ x: o.x, y: o.y, pal: PAL.gold, rad: 34 }); for (let i = 0; i < 8; i++) bit('star', o.x + rnd(-36, 36), o.y, rnd(10, C.HP * 1.3), 0, 0, rnd(30, 80), rnd(0.4, 0.7), { pal: PAL.gold, sz: rnd(6, 11), t: -i * 0.05 }); }
  };
  C.play = (id, o) => { if (R[id]) R[id](o); };
  C.ids = Object.keys(R);

  // ---------- step and draw ----------
  C.step = function (dt) {
    TT += dt; const st = C.st;
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; if (p.u && p.t >= 0) p.u(dt); if (p.t >= p.T) parts.splice(i, 1); }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t < 0) continue; if (b.t >= b.T) { bits.splice(i, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.vz -= b.g * dt; b.rot += b.vr * dt; if (b.drag) { const k = Math.exp(-b.drag * dt); b.vx *= k; b.vy *= k; }
      if (b.bounce && b.z < 0) { b.z = 0; b.vz *= -0.35; b.vx *= 0.6; b.vr *= 0.5; } }
    if ((emT += dt) > 0.09) { emT = 0;
      if (st.flow) bit('streak', st.x - st.f * rnd(6, 20), st.y + rnd(-5, 5), rnd(6, C.HP * 0.85), -st.f * rnd(110, 190), 0, 0, 0.22, { pal: PAL.flow, sz: 3.5 });
      if (st.full && Math.random() < 0.6) bit('star', st.x + rnd(-22, 22), st.y, rnd(C.HP * 0.3, C.HP), 0, 0, rnd(30, 60), 0.4, { pal: PAL.gold, sz: rnd(4, 7) }); }
    if (st.combo !== cPrev) { if (st.combo > cPrev) cPop = 0; cPrev = st.combo; } cPop += dt;
  };
  C.draw = function (g, X, Y, s, layer, HP) {
    G = g; SX = X; SY = Y; S = s; if (HP) C.HP = HP; const st = C.st;
    for (const b of bits) if (b.t >= 0 && b.L === layer) drawBit(b);
    for (const p of parts) { if (p.t < 0 || (p.L !== 2 && p.L !== layer)) continue; g.save(); p.d(p.t / p.T, layer); g.restore(); }
    if (st.wind) { const n = (st.windN % 3) + 1; for (let i = 0; i < n; i++) { const a = TT * 5.2 + i * TAU / 3; if ((Math.sin(a - 0.5) < 0 ? 0 : 1) !== layer) continue; g.save(); g.translate(X(st.x), Y(st.y) - C.HP * 0.52 * s); g.scale(s, s * 0.4); cres3(40, a - 1.15, a, 11, PAL.wind); g.restore(); } }
    if (layer && st.combo > 0) {   // combo counter above the head: pops on every gain, gold when full
      const pal = st.full ? PAL.gold : PAL.steel, k = 1 + 0.45 * Math.max(0, 1 - cPop / 0.14); g.save(); g.translate(X(st.x), Y(st.y) - C.HP * 1.36 * s); g.scale(s, s); g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '900 12px system-ui,"Noto Sans Thai",sans-serif'; g.lineWidth = 4; g.strokeStyle = st.full ? '#7a4310' : '#5a3a22'; g.strokeText('คอมโบ', 0, -19); g.fillStyle = pal.lite; g.fillText('คอมโบ', 0, -19);
      g.scale(k, k); g.rotate(-0.06); g.font = '900 26px system-ui,sans-serif'; g.lineWidth = 6; g.strokeText(st.combo, 0, 9); g.fillStyle = st.full ? PAL.gold.lite : '#fff'; g.fillText(st.combo, 0, 9); g.restore(); }
  };
  C.clear = () => { parts.length = 0; bits.length = 0; C.hs = 0; };
  window.CFX = C;
})();
