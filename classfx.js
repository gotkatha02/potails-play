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
    ember: { ink: '#ff8a3c', mid: '#ffc08a', lite: '#fff0d8', hi: '#ffffff', glow: '#ff7a2a' },
    rage: { ink: '#ff4a3a', mid: '#ff9a84', lite: '#ffe0d6', hi: '#ffffff', glow: '#ff3a2a' },
    guard: { ink: '#5a9cf0', mid: '#a8ccff', lite: '#e4f0ff', hi: '#ffffff', glow: '#4a8cff' },
    thorn: { ink: '#b06aff', mid: '#d4b0ff', lite: '#f0e2ff', hi: '#ffffff', glow: '#a050ff' },
    heal: { ink: '#4ccf7a', mid: '#9cf0b4', lite: '#e0ffe8', hi: '#ffffff', glow: '#3ad070' },
    shade: { ink: '#9a6cff', mid: '#4a2a7a', lite: '#2a1840', hi: '#5a3a98', glow: '#7a4aff' },
    venom: { ink: '#6ac82a', mid: '#b4ee62', lite: '#e8ffc0', hi: '#ffffff', glow: '#86e02a' },
    crimson: { ink: '#ff3a5a', mid: '#ff8a9a', lite: '#ffe0e4', hi: '#ffffff', glow: '#ff2a4a' },
    chi: { ink: '#22c8a8', mid: '#8af0d8', lite: '#dcfff6', hi: '#ffffff', glow: '#28e0b8' },
    sun: { ink: '#f0a820', mid: '#ffe27a', lite: '#fff8d0', hi: '#ffffff', glow: '#ffd040' },
    hunt: { ink: '#5ab83a', mid: '#b6ec7c', lite: '#ecffd4', hi: '#ffffff', glow: '#6fd040' },
    fire: { ink: '#ff5a1c', mid: '#ffa040', lite: '#ffe08a', hi: '#fffbe6', glow: '#ff6a1a' },
    ice: { ink: '#4ab0f0', mid: '#a8e0ff', lite: '#eafaff', hi: '#ffffff', glow: '#5ac8ff' },
    bolt: { ink: '#a070ff', mid: '#ffe85a', lite: '#fffbd0', hi: '#ffffff', glow: '#c0a0ff' },
    hex: { ink: '#c04aff', mid: '#dc9cff', lite: '#f6e0ff', hi: '#ffffff', glow: '#b040ff' },
    soul: { ink: '#4ad0e0', mid: '#aef2f8', lite: '#e8feff', hi: '#ffffff', glow: '#58dcee' },
    gray: { ink: '#8a857c', mid: '#a8a39a', lite: '#d8d4cc', hi: '#f2f0ea', glow: '#cfcac0' } };
  const parts = [], bits = [], C = { hs: 0, HP: 82, PAL, st: { x: 0, y: 0, f: 1, flow: 0, wind: 0, windN: 0, combo: 0, full: 0, rage: 0, blood: 0, thorn: 0, regen: 0, cloak: 0, venom: 0, ready: 0, chi: 0, chiflow: 0, plates: 0, fist: 0, calm: 0, split: 0, swift: 0, hawk: 0, charged: 0, frost: 0, pact: 0, souls: 0 } };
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
    else if (b.k === 'bubble') { const r = b.sz * (0.6 + 0.4 * Math.min(1, p * 5)); G.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : 1; G.beginPath(); G.arc(0, 0, r, 0, TAU); G.lineWidth = 2; G.strokeStyle = pal.ink; G.globalAlpha *= 0.85; G.fillStyle = pal.mid; G.fill(); G.stroke(); G.beginPath(); G.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, TAU); G.fillStyle = pal.hi; G.fill(); }
    else if (b.k === 'flame') { const q = 1 - p, r = b.sz * (0.5 + 0.5 * q); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; G.beginPath(); G.moveTo(0, -r * 1.9); G.quadraticCurveTo(r * 1.1, -r * 0.3, 0, r * 0.8); G.quadraticCurveTo(-r * 1.1, -r * 0.3, 0, -r * 1.9); inkFill(pal.ink, pal.mid, 2.5); G.beginPath(); G.moveTo(0, -r * 0.9); G.quadraticCurveTo(r * 0.55, 0, 0, r * 0.5); G.quadraticCurveTo(-r * 0.55, 0, 0, -r * 0.9); G.fillStyle = pal.lite; G.fill(); }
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
    const dr = (o && o.dir) || [f, 0], main = mk(x, y, dr[0], dr[1], len, (o && o.w) || 13), br = [main]; for (let i = 1; i < main.length - 1; i++) if (i % 2) { const s = i % 4 === 1 ? 1 : -1; br.push(mk(main[i][0], main[i][1], dr[0] * 0.55 - dr[1] * s * 0.5, dr[1] * 0.55 + dr[0] * s * 0.5, len * rnd(0.16, 0.3), 6)); }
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
  function blunt(x, y, z, pal, big, o) {   // blunt impact: short thick lines thrown out from the point + one shock hoop (for hammers, fists, stomps)
    const n = big > 1 ? 7 : 5, L = Array.from({ length: n }, (_, i) => [i / n * TAU + rnd(-0.25, 0.25), rnd(0.75, 1.15)]);
    add({ x, y, z, T: 0.24, t0: 0.03, L: 1, delay: o && o.delay, d(p) { const q = ease(p), R = 30 * big; at(this); G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1;
      G.beginPath(); G.ellipse(0, 0, R * (0.3 + 0.8 * q), R * (0.3 + 0.8 * q) * 0.8, 0, 0, TAU); G.lineWidth = 5 * (1 - p) + 1; soft(pal, 8); G.strokeStyle = pal.mid; G.stroke(); G.shadowBlur = 0;
      for (const l of L) { const r0 = R * (0.35 + 0.75 * q) * l[1], r1 = r0 + R * 0.5 * (1 - p), w = 3.5 * big * (1 - p * 0.7); G.save(); G.rotate(l[0]); G.beginPath(); G.moveTo(r0, -w); G.lineTo(r1, 0); G.lineTo(r0, w); G.closePath(); inkFill(pal.ink, pal.lite, 2.5); G.restore(); } } });
  }
  // a sign that stays on a target for T seconds: 'slow' = heavy arrows sinking at the feet, 'stun' = stars circling the head
  C.mark = function (ref, kind, T, o) {
    const pal = (o && o.pal) || (kind === 'slow' ? PAL.ember : kind === 'taunt' ? PAL.rage : PAL.gold), h = (o && o.h) || (kind === 'poison' || kind === 'el' || kind === 'curse' || kind === 'weak' ? 78 : 62);
    add({ T, L: 2, d(p, layer) { G.globalAlpha = Math.min(1, (1 - p) * T / 0.25);
      if (kind === 'slow') { if (!layer) { light(ref.x, ref.y, 0, 34, pal.glow, 0.25, 0.5); return; } for (let i = 0; i < 2; i++) { const u = (TT * 1.3 + i * 0.5) % 1; G.save(); G.translate(SX(ref.x + (i ? 13 : -13)), SY(ref.y) - (26 - u * 22) * S); G.scale(S, -S); G.globalAlpha *= Math.sin(Math.PI * u); const w = 7; G.beginPath(); G.moveTo(-w, w * 0.5); G.lineTo(0, -w * 0.5); G.lineTo(w, w * 0.5); G.lineTo(w, w * 1.05); G.lineTo(0, w * 0.1); G.lineTo(-w, w * 1.05); G.closePath(); inkFill(pal.ink, pal.lite, 3); G.restore(); } }
      else if (kind === 'poison') { const n = ref.poison || 0; if (!n) { this.t = 99; return; } if (!layer) return; for (let i = 0; i < n; i++) { G.save(); G.translate(SX(ref.x + (ref.ox || 0)) + (i - (n - 1) / 2) * 11 * S, SY(ref.y) - (h + 14 + Math.sin(TT * 5 + i) * 2) * S); G.scale(S, S); G.beginPath(); G.arc(0, 0, 4.5, 0, TAU); soft(PAL.venom, 6); G.fillStyle = PAL.venom.mid; G.fill(); G.shadowBlur = 0; G.lineWidth = 1.5; G.strokeStyle = PAL.venom.ink; G.stroke(); G.beginPath(); G.arc(-1.4, -1.4, 1.4, 0, TAU); G.fillStyle = '#fff'; G.fill(); G.restore(); } }
      else if (kind === 'bound') { const rx = 24, ry = 9, x = SX(ref.x + (ref.ox || 0)), y = SY(ref.y); G.lineCap = 'round'; for (let k = 0; k < 2; k++) { G.beginPath(); G.ellipse(x, y - (6 + k * 9) * S, rx * S, ry * S, 0, layer ? 0 : Math.PI, layer ? Math.PI : TAU); G.lineWidth = 5.5 * S; G.strokeStyle = '#7a5a2a'; G.stroke(); G.lineWidth = 3 * S; G.setLineDash([5 * S, 4 * S]); G.strokeStyle = '#f0d9a0'; G.stroke(); G.setLineDash([]); } }
      else if (kind === 'hunt') { if (!layer) { light(ref.x, ref.y, 0, 40, PAL.crimson.glow, 0.22, 0.5); return; } const drop = Math.max(0, 1 - p * T / 0.18); G.translate(SX(ref.x + (ref.ox || 0)), SY(ref.y) - (h + 22 + drop * 80) * S); G.scale(S, S); const b = 1 + 0.08 * Math.sin(TT * 6); G.scale(b, b); G.beginPath(); G.arc(0, 0, 11, 0, TAU); G.lineWidth = 5; G.strokeStyle = PAL.crimson.ink; G.stroke(); G.lineWidth = 2.5; soft(PAL.crimson, 8); G.strokeStyle = PAL.crimson.lite; G.stroke(); G.shadowBlur = 0; G.rotate(TT * 1.5); for (let i = 0; i < 4; i++) { G.rotate(Math.PI / 2); G.beginPath(); G.moveTo(7, 0); G.lineTo(17, 0); G.lineWidth = 5; G.strokeStyle = PAL.crimson.ink; G.stroke(); G.lineWidth = 2.5; G.strokeStyle = PAL.crimson.lite; G.stroke(); } G.beginPath(); G.arc(0, 0, 2.5, 0, TAU); G.fillStyle = PAL.crimson.lite; G.fill(); }
      else if (kind === 'el') { if (!layer) return; const E = PAL[ref.el || (o && o.el)]; if (!E || !ref.el) { this.t = 99; return; } G.translate(SX(ref.x + (ref.ox || 0)), SY(ref.y) - (h + 16 + Math.sin(TT * 5) * 2) * S); G.scale(S, S); elGlyph(ref.el, 8); }
      else if (kind === 'curse' || kind === 'weak') { const P = PAL.hex; if (!layer) { light(ref.x, ref.y, 0, 34, P.glow, 0.2, 0.5); return; } if (kind === 'curse' && Math.random() < 0.12) bit('flame', ref.x + (ref.ox || 0) + rnd(-12, 12), ref.y, rnd(10, 50), 0, 0, rnd(30, 70), 0.4, { pal: P, sz: rnd(4, 6) });
        G.translate(SX(ref.x + (ref.ox || 0)), SY(ref.y) - (h + 16 + Math.sin(TT * 4) * 2) * S); G.scale(S, S); if (kind === 'weak') { G.beginPath(); G.moveTo(-6, -8); G.lineTo(6, -8); G.lineTo(6, 0); G.lineTo(11, 0); G.lineTo(0, 10); G.lineTo(-11, 0); G.lineTo(-6, 0); G.closePath(); soft(P, 6); inkFill(P.ink, P.lite, 2.5); } else { G.rotate(-TT * 2); G.beginPath(); for (let i = 0; i <= 14; i++) { const a = i * 0.55, r = 1.5 + i * 0.7; G.lineTo(Math.cos(a) * r, Math.sin(a) * r); } G.lineCap = 'round'; G.lineWidth = 5; G.strokeStyle = P.ink; G.stroke(); G.lineWidth = 2.2; soft(P, 6); G.strokeStyle = P.lite; G.stroke(); } }
      else if (kind === 'taunt') { if (!layer) return; const b = 1 + 0.15 * Math.sin(TT * 12); G.translate(SX(ref.x + 14), SY(ref.y) - (h + 6) * S); G.scale(S * b, S * b); G.rotate(0.3); for (let i = 0; i < 4; i++) { G.rotate(Math.PI / 2); G.beginPath(); G.moveTo(3, 3); G.quadraticCurveTo(5, 9, 3, 12); G.lineTo(7, 12); G.quadraticCurveTo(9, 7, 12, 7); G.lineTo(12, 3); G.closePath(); inkFill(PAL.rage.ink, PAL.rage.lite, 3); } }
      else for (let i = 0; i < 3; i++) { const a = TT * 6 + i * TAU / 3; if ((Math.sin(a) < 0 ? 0 : 1) !== layer) continue; G.save(); G.translate(SX(ref.x) + Math.cos(a) * 17 * S, SY(ref.y) - (h + Math.sin(a) * 5) * S); G.scale(S, S); G.rotate(a); star(4, 7, 2.4, 0); soft(pal, 6); inkFill(pal.ink, pal.hi, 3); G.restore(); } } });
  };
  function arcs(x, y, z, f, pal, o) {   // sound arcs rolling forward (a roar)
    o = o || {}; add({ x, y, z, T: o.T || 0.55, L: 1, d(p) { at(this); G.scale(f, 1); for (let k = 0; k < 3; k++) { const q = p * 1.5 - k * 0.22; if (q <= 0 || q >= 1) continue; const r = (o.r || 150) * (0.25 + 0.75 * ease(q)); G.globalAlpha = 1 - q; cres(r, -0.75 + q * 0.15, 0.75 - q * 0.15, 13 * (1 - q * 0.5), 1); soft(pal, 10); G.fillStyle = pal.lite; G.fill(); G.shadowBlur = 0; G.lineWidth = 2; G.strokeStyle = pal.ink; G.stroke(); } } });
  }
  function crater(x, y, r, pal, n) { for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.25, 0.25); crack(x + Math.cos(a) * 14, y + Math.sin(a) * 7, 1, r * rnd(0.6, 1), { dir: [Math.cos(a), Math.sin(a) * 0.5], pal, w: 9, T: 1.3 }); } }
  const rocks = (x, y, n, v, r) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), q = rnd(0.3, 1) * (r || 0); bit('shard', x + Math.cos(a) * q, y + Math.sin(a) * q * 0.5, 2, Math.cos(a) * rnd(20, 90), Math.sin(a) * rnd(10, 45), rnd(v * 0.7, v * 1.5), rnd(0.5, 0.8), { pal: PAL.dust, sz: rnd(5, 10), g: 1000, bounce: 1 }); } };

  // impact on a target: a cut along the blade's direction (o.ang, as seen facing right; o.f mirrors it), sparks flying off along the cut
  C.hit = function (x, y, z, o) {
    o = o || {}; const f = o.f || 1, pal = o.crit ? o.cpal || PAL.gold : o.pal || PAL.steel, big = o.big ? 1.5 : 1, a0 = o.ang == null ? rnd(-0.9, 0.9) : o.ang, ang = f > 0 ? a0 : Math.PI - a0, len = (o.light ? 30 : 40) * big;
    if (o.kind === 'blunt') { blunt(x, y, z, pal, big * (o.strong ? 1.3 : 1)); if (o.strong) blunt(x, y, z, PAL.gold, big * 0.8, { delay: 0.05 }); flash(x, y, z, 46 * big, pal, { t0: 0.02, a: 0.3 }); sparks(x, y, z, o.big ? 7 : 4, pal, 220 * big); if (o.big) { rocks(x, y, 4, 150, 10); dusts(x, y, 4, 34); } C.hs = Math.max(C.hs, o.big ? 0.12 : o.light ? 0 : 0.06); return; }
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
  // ---------- heavy warrior (class 1): amber weight and broken ground, red when he rages ----------
  Object.assign(R, {
    // ทุบหนัก: a slow lift that gathers weight, then one blow that breaks the ground under the target
    smashUp(o) { const x = o.x - o.f * 16, z = C.HP * 1.32; gather(x, o.y, z, { pal: PAL.ember, T: 0.45, r: 100, n: 9 }); flash(x, o.y, z, 80, PAL.ember, { T: 0.5, a: 0.45, delay: 0.1 }); glint(x, o.y, z, { pal: PAL.ember, delay: 0.3, T: 0.22, r: 30 });
      slash({ x: o.x + o.f * 6, y: o.y, f: o.f, a0: -2.4, a1: 0.66, sq: 1, r: 140, w: 74, T: 0.3, pal: PAL.ember, z: C.HP * 0.55, delay: (o.lead || 0.5) - 0.11, t0: 0 }); },
    smash(o) { const hx = o.x + o.f * 100; crater(hx, o.y, 110, PAL.ember, 6); ring(hx, o.y, 120, { T: 0.4, pal: PAL.ember, lw: 11 }); ring(hx, o.y, 175, { T: 0.5, delay: 0.06, lw: 6 });
      flash(hx, o.y, 20, 160, PAL.ember, { T: 0.22, a: 0.55 }); flash(hx, o.y, 0, 200, PAL.ember, { T: 0.55, a: 0.4, L: 0, sq: 0.5 }); dusts(hx, o.y, 9, 80); rocks(hx, o.y, 9, 230, 40); C.hs = Math.max(C.hs, 0.12); },
    // กล้ามเหล็ก: a blow lands while he is mid-move and he does not flinch: sparks glance off his body
    iron(o) { flash(o.x, o.y, C.HP * 0.6, 60, PAL.steel, { T: 0.2, a: 0.5 }); for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9; cut(o.x + o.f * 16, o.y, C.HP * (0.75 - i * 0.16), o.f > 0 ? a : Math.PI - a, 15, PAL.gray, { w: 5, delay: i * 0.03 }); } sparks(o.x + o.f * 16, o.y, C.HP * 0.6, 6, PAL.steel, 240); },
    // กระทืบพื้น: the foot comes down and a ring of broken ground rolls out round him
    stomp(o) { crater(o.x, o.y, 150, PAL.ember, 8); ring(o.x, o.y, 110, { T: 0.3, pal: PAL.ember, lw: 12 }); ring(o.x, o.y, 185, { T: 0.46, delay: 0.05, pal: PAL.ember, lw: 9 }); ring(o.x, o.y, 205, { T: 0.55, delay: 0.1, lw: 5 });
      flash(o.x, o.y, 0, 240, PAL.ember, { T: 0.5, a: 0.45, L: 0, sq: 0.5 }); dusts(o.x, o.y, 12, 170); rocks(o.x, o.y, 12, 250, 150); for (let i = 0; i < 6; i++) bit('streak', o.x + rnd(-20, 20), o.y, 4, rnd(-40, 40), 0, rnd(160, 260), 0.25, { pal: PAL.ember, sz: 5 }); C.hs = Math.max(C.hs, 0.1); },
    // คำรามศึก: a roar rolls out of him and his body starts to burn red (while it lasts red heat rises off him)
    roar(o) { arcs(o.x + o.f * 14, o.y, C.HP * 0.82, o.f, PAL.rage, {}); arcs(o.x - o.f * 14, o.y, C.HP * 0.82, -o.f, PAL.rage, { r: 100, T: 0.45 }); flash(o.x, o.y, C.HP * 0.6, C.HP * 1.3, PAL.rage, { T: 0.5, a: 0.5 }); ring(o.x, o.y, 120, { T: 0.4, pal: PAL.rage, lw: 7 });
      for (let i = 0; i < 10; i++) bit('streak', o.x + rnd(-26, 26), o.y + rnd(-6, 6), rnd(6, 40), rnd(-20, 20), 0, rnd(170, 300), rnd(0.25, 0.4), { pal: PAL.rage, sz: 5, bend: rnd(-3, 3), t: -i * 0.02 }); },
    // เหวี่ยงรอบ: the weapon keeps turning round him for T seconds and he can walk while it does
    whirl(o) { const T = o.T || 2; let em = 0; add({ T, L: 2, d(p, layer) { const st = C.st, al = Math.min(1, p * T / 0.15, (1 - p) * T / 0.2); if (!layer) light(st.x, st.y, 0, 190, PAL.ember.glow, 0.22 * al, 0.5);
          G.translate(SX(st.x), SY(st.y) - C.HP * 0.42 * S); G.scale(S, S * 0.44); G.beginPath(); G.rect(-999, layer ? 0 : -999, 1998, 999); G.clip(); G.globalAlpha = al; const a = TT * 15 * (o.f || 1);
          for (let k = 0; k < 2; k++) { cres3(160, a + k * Math.PI - 2.3, a + k * Math.PI, 44, PAL.ember); G.globalCompositeOperation = 'lighter'; G.globalAlpha = al * 0.35; cres(118, a + k * Math.PI - 2.9, a + k * Math.PI - 0.3, 16, 0); G.fillStyle = PAL.ember.mid; G.fill(); G.globalCompositeOperation = 'source-over'; G.globalAlpha = al; } },
        u(dt) { if ((em += dt) > 0.06) { em = 0; const st = C.st, a = rnd(0, TAU); bit('dust', st.x + Math.cos(a) * 120, st.y + Math.sin(a) * 60, 3, Math.cos(a) * 90, Math.sin(a) * 45, 20, 0.4, { sz: rnd(7, 11), L: Math.sin(a) < 0 ? 0 : 1, drag: 3 }); bit('streak', st.x + Math.cos(a) * 150, st.y + Math.sin(a) * 66, C.HP * 0.42, -Math.sin(a) * 300, Math.cos(a) * 300, 0, 0.16, { pal: PAL.ember, sz: 4, L: Math.sin(a) < 0 ? 0 : 1 }); } } }); },
    // แรงส่ง: a kill sends its force back into him and the cooldowns wind back one second
    momentum(o) { for (let i = 0; i < 4; i++) { const sx = o.tx + rnd(-14, 14), sz = rnd(20, 50), bend = rnd(-50, 50); add({ T: 0.34, delay: i * 0.04, L: 1, d(p) { const st = C.st, q = p * p, x = sx + (st.x - sx) * q, y = o.ty + (st.y - o.ty) * q, z = sz + (C.HP * 0.6 - sz) * q + Math.sin(Math.PI * p) * bend; light(x, y, z, 22, PAL.ember.glow, 0.5); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); star(4, 9 * (1 - p * 0.4), 3, p * 6); soft(PAL.ember, 8); inkFill(PAL.ember.ink, PAL.ember.hi, 3); } }); }
      add({ T: 0.7, delay: 0.36, L: 1, d(p) { const st = C.st, k = p < 0.15 ? p / 0.15 : 1, a = -p * 7; G.translate(SX(st.x), SY(st.y) - C.HP * 1.42 * S); G.scale(S * k, S * k); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; G.save(); G.rotate(a); G.beginPath(); G.arc(0, 0, 13, 0.6, TAU - 0.5); G.lineWidth = 7.5; G.lineCap = 'round'; G.strokeStyle = PAL.ember.ink; G.stroke(); G.lineWidth = 4; soft(PAL.ember, 8); G.strokeStyle = PAL.ember.hi; G.stroke(); G.shadowBlur = 0; G.beginPath(); G.moveTo(13 * Math.cos(0.6) - 7, 13 * Math.sin(0.6) + 1); G.lineTo(13 * Math.cos(0.6) + 6, 13 * Math.sin(0.6) - 5); G.lineTo(13 * Math.cos(0.6) + 4, 13 * Math.sin(0.6) + 8); G.closePath(); inkFill(PAL.ember.ink, PAL.ember.hi, 3); G.restore();
          G.font = '900 19px system-ui,"Noto Sans Thai",sans-serif'; G.textAlign = 'left'; G.lineJoin = 'round'; G.lineWidth = 4; G.strokeStyle = '#7a3a10'; G.strokeText('-1 วิ', 21, 7); G.fillStyle = PAL.ember.lite; G.fillText('-1 วิ', 21, 7); } }); }
  });
  // ---------- shield knight (class 1): blue guard light, gold for the banner, violet thorns ----------
  function shieldShape(w, h) { G.beginPath(); G.moveTo(-w, -h); G.quadraticCurveTo(0, -h * 1.18, w, -h); G.lineTo(w, h * 0.1); G.quadraticCurveTo(w * 0.9, h * 0.75, 0, h * 1.1); G.quadraticCurveTo(-w * 0.9, h * 0.75, -w, h * 0.1); G.closePath(); }
  function drawShield(w, h, pal, al) {   // a shield of light, seen from the front; local origin = its middle
    const a = G.globalAlpha; shieldShape(w, h); soft(pal, 16); G.globalAlpha = a * 0.5 * al; G.fillStyle = pal.mid; G.fill(); G.shadowBlur = 0; G.globalAlpha = a * al; G.lineWidth = 4; G.lineJoin = 'round'; G.strokeStyle = pal.hi; G.stroke(); G.lineWidth = 1.5; G.strokeStyle = pal.ink; shieldShape(w + 3, h + 3); G.stroke();
    G.globalAlpha = a * 0.8 * al; G.beginPath(); G.moveTo(-w * 0.5, -h * 0.25); G.lineTo(0, h * 0.25); G.lineTo(w * 0.5, -h * 0.25); G.lineTo(w * 0.5, -h * 0.55); G.lineTo(0, -h * 0.05); G.lineTo(-w * 0.5, -h * 0.55); G.closePath(); G.fillStyle = pal.hi; G.fill(); G.globalAlpha = a;
  }
  // a shield standing in front of him (turned a little, so it is narrower than tall); o.push = how far it is thrust forward
  function shieldPart(o) { return add(Object.assign({ T: 0.4, L: 1, pal: PAL.guard, d(p) { const st = this.follow ? C.st : this, f = this.follow ? C.st.f : this.f, k = this.shape ? this.shape(p) : [1, 0, 1]; G.translate(SX(st.x + f * (34 + k[1])), SY(st.y) - C.HP * 0.5 * S); G.scale(f * S * k[0] * 0.62, S * k[0]); drawShield(30, 34, this.pal, k[2]); } }, o)); }
  Object.assign(R, {
    // กระแทกโล่: the shield is thrown forward a short way and shoves what it meets
    bash(o) { shieldPart({ x: o.x, y: o.y, f: o.f, T: 0.3, shape: p => [1 + 0.5 * ease(p / 0.35), 70 * ease(p / 0.35), p > 0.55 ? (1 - p) / 0.45 : 1] }); flash(o.x + o.f * 80, o.y, C.HP * 0.5, 70, PAL.guard, { T: 0.2, a: 0.4, delay: 0.06 });
      for (let i = 0; i < 5; i++) bit('streak', o.x + o.f * rnd(10, 40), o.y + rnd(-14, 14), rnd(14, 60), o.f * rnd(320, 460), 0, 0, 0.16, { pal: PAL.guard, sz: 4.5 }); dusts(o.x + o.f * 30, o.y, 3, 30); },
    // ตั้งโล่: a hit from the front glances off a flash of shield
    guard(o) { shieldPart({ x: o.x, y: o.y, f: o.f, T: 0.28, shape: p => [1.05 - 0.1 * p, -4 * Math.sin(p * 12) * (1 - p), p > 0.5 ? (1 - p) / 0.5 : 1] }); sparks(o.x + o.f * 40, o.y, C.HP * 0.55, 5, PAL.guard, 220); flash(o.x + o.f * 38, o.y, C.HP * 0.5, 46, PAL.guard, { a: 0.4 }); },
    // ยั่วยุ: a shout ring rolls out, the enemies it touches get an anger mark (CFX.mark 'taunt'), and plates of armour close round him
    taunt(o) { ring(o.x, o.y, 190, { T: 0.45, pal: PAL.rage, lw: 9 }); ring(o.x, o.y, 120, { T: 0.36, delay: 0.06, pal: PAL.gold, lw: 6 }); arcs(o.x + 10, o.y, C.HP * 0.85, 1, PAL.rage, { r: 110, T: 0.4 }); arcs(o.x - 10, o.y, C.HP * 0.85, -1, PAL.rage, { r: 110, T: 0.4 });
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3; add({ T: 0.5, delay: 0.15, L: 2, d(p, layer) { const q = a + p * 2.2, rr = 70 * (1 - ease(p / 0.6)) + 24; if ((Math.sin(q) < 0 ? 0 : 1) !== layer) return; G.translate(SX(o.x) + Math.cos(q) * rr * S, SY(o.y) - (C.HP * 0.5 - Math.sin(q) * rr * 0.3) * S); G.scale(S * 0.5 * (0.6 + 0.4 * Math.abs(Math.cos(q))), S * 0.5); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; drawShield(30, 34, PAL.guard, 1); } }); }
      flash(o.x, o.y, C.HP * 0.5, C.HP, PAL.guard, { T: 0.3, a: 0.45, delay: 0.42 }); },
    // ปัดสวน: he holds the shield up for o.T seconds (parryHit = a blow lands on it; counter = the answer)
    parry(o) { const T = o.T || 1; shieldPart({ follow: 1, T, shape: p => [1.15 + 0.04 * Math.sin(TT * 14), 2, Math.min(1, p * T / 0.1, (1 - p) * T / 0.15) * (0.75 + 0.25 * Math.sin(TT * 10))] }); glint(o.x + o.f * 40, o.y, C.HP * 0.95, { pal: PAL.guard, r: 16, T: 0.25 }); },
    parryHit(o) { const x = o.x + o.f * 40, z = C.HP * 0.55; flash(x, o.y, z, 90, PAL.gold, { T: 0.2, a: 0.6 }); glint(x, o.y, z, { pal: PAL.gold, r: 34, T: 0.24 }); sparks(x, o.y, z, 9, PAL.gold, 300); add({ x, y: o.y, z, T: 0.3, L: 1, d(p) { at(this); G.globalAlpha = 1 - p; G.beginPath(); G.arc(0, 0, 14 + 46 * ease(p), 0, TAU); G.lineWidth = 5 * (1 - p) + 1; soft(PAL.gold, 10); G.strokeStyle = PAL.gold.lite; G.stroke(); } }); C.hs = Math.max(C.hs, 0.09); },
    counter(o) { shieldPart({ x: o.x, y: o.y, f: o.f, T: 0.32, pal: PAL.gold, shape: p => [1.2 + 0.7 * ease(p / 0.3), 95 * ease(p / 0.3), p > 0.5 ? (1 - p) / 0.5 : 1] }); const hx = o.x + o.f * 110; ring(hx, o.y, 100, { T: 0.36, pal: PAL.gold, lw: 9 }); flash(hx, o.y, 20, 130, PAL.gold, { T: 0.22, a: 0.5 }); dusts(hx, o.y, 6, 60);
      for (let i = 0; i < 6; i++) bit('streak', o.x + o.f * rnd(20, 60), o.y + rnd(-16, 16), rnd(14, 64), o.f * rnd(380, 520), 0, 0, 0.18, { pal: PAL.gold, sz: 5 }); },
    // โล่หนาม: thorns of light stand round him for the buff (CFX.st.thorn); thornHit = one flies back at whoever hit him
    thorns(o) { flash(o.x, o.y, C.HP * 0.5, C.HP * 1.1, PAL.thorn, { T: 0.4, a: 0.45 }); ring(o.x, o.y, 80, { T: 0.3, pal: PAL.thorn, lw: 6 }); sparks(o.x, o.y, C.HP * 0.5, 7, PAL.thorn, 200); },
    thornHit(o) { const z = C.HP * 0.5; add({ T: 0.14, L: 1, d(p) { const x = o.x + (o.tx - o.x) * p, y = o.y + (o.ty - o.y) * p, a = Math.atan2((o.ty - o.y) * 0.5, o.tx - o.x); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.rotate(a); G.beginPath(); G.moveTo(22, 0); G.lineTo(-10, 6); G.lineTo(-4, 0); G.lineTo(-10, -6); G.closePath(); soft(PAL.thorn, 10); inkFill(PAL.thorn.ink, PAL.thorn.hi, 3); } }); sparks(o.x, o.y, z, 4, PAL.thorn, 160);
      add({ T: 0.01, delay: 0.14, L: 1, d() {}, u() { if (!this.done) { this.done = 1; C.hit(o.tx, o.ty, 34, { pal: PAL.thorn, light: 1, ang: 0.4, f: o.tx > o.x ? 1 : -1 }); } } }); },
    // ปักธงศึก: the banner drops in and stands for o.T seconds; the dashed line is the edge of its reach (o.r)
    banner(o) { const T = o.T || 12, r = o.r || 170, bx = o.x + o.f * 40; dusts(bx, o.y, 6, 40, { t: -0.16 }); ring(bx, o.y, r, { T: 0.5, delay: 0.16, pal: PAL.gold, lw: 8 });
      add({ T, L: 2, d(p, layer) { const t = p * T, al = Math.min(1, (T - t) / 0.4), drop = t < 0.16 ? (1 - t / 0.16) : 0, X0 = SX(bx), Y0 = SY(o.y);
          if (!layer) { light(bx, o.y, 0, r, PAL.gold.glow, 0.13 * al, 0.5); G.globalAlpha = 0.7 * al; G.setLineDash([10 * S, 9 * S]); G.lineDashOffset = -TT * 14 * S; G.lineWidth = 2.5 * S; G.strokeStyle = PAL.gold.lite; G.beginPath(); G.ellipse(X0, Y0, r * S, r * 0.5 * S, 0, 0, TAU); G.stroke(); G.setLineDash([]); return; }
          G.translate(X0, Y0 - drop * 260 * S); G.scale(S, S); G.globalAlpha = al; const H = 118; G.lineCap = 'round'; G.lineWidth = 7; G.strokeStyle = '#7a4310'; G.beginPath(); G.moveTo(0, 0); G.lineTo(0, -H); G.stroke(); G.lineWidth = 3.5; G.strokeStyle = '#e9c98c'; G.stroke();
          G.beginPath(); const N = 8; for (let i = 0; i <= N; i++) { const u = i / N; G.lineTo(4 + u * 58, -H + 4 + Math.sin(TT * 6 - u * 5) * 5 * u); } for (let i = N; i >= 0; i--) { const u = i / N; G.lineTo(4 + u * 58 - (i === N ? 12 : 0), -H + 46 + Math.sin(TT * 6 - u * 5 + 0.6) * 5 * u); } G.closePath(); soft(PAL.gold, 12); G.fillStyle = '#e8483a'; G.fill(); G.shadowBlur = 0; G.lineWidth = 3; G.lineJoin = 'round'; G.strokeStyle = PAL.gold.lite; G.stroke();
          G.beginPath(); G.moveTo(18, -H + 18); G.lineTo(30, -H + 30); G.lineTo(42, -H + 18); G.lineTo(42, -H + 26); G.lineTo(30, -H + 38); G.lineTo(18, -H + 26); G.closePath(); G.fillStyle = PAL.gold.lite; G.fill(); star(4, 8, 3, TT * 2); G.translate(0, -H - 6); star(4, 8, 3, TT * 2); inkFill(PAL.gold.ink, PAL.gold.hi, 3); },
        u(dt) { if (!this.land && this.t > 0.16) { this.land = 1; C.hs = Math.max(C.hs, 0.06); rocks(bx, o.y, 4, 160, 8); } if ((this.em = (this.em || 0) + dt) > 0.3) { this.em = 0; const a = rnd(0, TAU), q = rnd(0.2, 0.9) * r; bit('chev', bx + Math.cos(a) * q, o.y + Math.sin(a) * q * 0.5, 6, 0, 0, 60, 0.6, { pal: PAL.gold, sz: 6 }); } } }); },
    // ใจนำทัพ: a blow that lands while he has a buff is dulled: a gold plate flashes on his body
    lead(o) { add({ x: o.x, y: o.y, z: C.HP * 0.55, T: 0.3, L: 1, d(p) { at(this); G.globalAlpha = p > 0.5 ? (1 - p) / 0.5 : 1; G.scale(0.55 + 0.1 * ease(p / 0.3), 0.6 + 0.1 * ease(p / 0.3)); drawShield(30, 34, PAL.gold, 1); } }); sparks(o.x, o.y, C.HP * 0.55, 4, PAL.gold, 180); }
  });
  // ---------- assassin (class 1): thin fast steel, crimson for sure crits, violet shadow, green poison ----------
  const smoke = (x, y, n, pal, r) => { for (let i = 0; i < n; i++) { const a = rnd(0, TAU); bit('dust', x + Math.cos(a) * r * 0.4, y + Math.sin(a) * r * 0.2, rnd(4, C.HP * 0.8), Math.cos(a) * r, Math.sin(a) * r * 0.5, rnd(20, 70), rnd(0.35, 0.6), { pal, sz: rnd(9, 15), drag: 4 }); } };
  function knife(o) {   // one thrown knife flying from (x, y) along angle a (ground plane) for `range`
    const T = o.range / 950, vx = Math.cos(o.a), vy = Math.sin(o.a) * 0.5, pal = o.pal || PAL.steel; let em = 0;
    add({ T, delay: o.delay, L: 1, d(p) { const x = o.x + vx * o.range * p, y = o.y + vy * o.range * p; G.translate(SX(x), SY(y) - C.HP * 0.5 * S); G.scale(S, S); G.rotate(Math.atan2(vy, vx)); G.globalAlpha = p > 0.85 ? (1 - p) / 0.15 : 1;
        G.globalCompositeOperation = 'lighter'; G.beginPath(); G.moveTo(-46, 0); G.lineTo(0, -3); G.lineTo(0, 3); G.closePath(); G.fillStyle = pal.mid; G.globalAlpha *= 0.5; G.fill(); G.globalAlpha /= 0.5; G.globalCompositeOperation = 'source-over';
        G.beginPath(); G.moveTo(16, 0); G.lineTo(2, -4.5); G.lineTo(-6, -2); G.lineTo(-6, 2); G.lineTo(2, 4.5); G.closePath(); soft(pal, 8); inkFill(pal.ink, pal.hi, 2.5); G.shadowBlur = 0; G.fillStyle = pal.ink; G.fillRect(-13, -1.6, 7, 3.2); },
      u(dt) { if (o.onEnd && this.t + dt >= T && !this.fin) { this.fin = 1; o.onEnd(); } } });
  }
  Object.assign(R, {
    // แทงจุดอ่อน: a mark closes on the weak point, then one thin thrust goes through it
    weak(o) { add({ x: o.tx, y: o.ty, z: 36, T: 0.3, L: 1, d(p) { at(this); const r = 30 * (1 - ease(p / 0.6)) + 9; G.rotate(p * 2.4); G.globalAlpha = p > 0.8 ? (1 - p) / 0.2 : Math.min(1, p * 8); for (let i = 0; i < 4; i++) { G.rotate(Math.PI / 2); G.beginPath(); G.moveTo(r, -6); G.lineTo(r + 7, 0); G.lineTo(r, 6); G.lineTo(r + 2.5, 0); G.closePath(); soft(PAL.crimson, 8); inkFill(PAL.crimson.ink, PAL.crimson.lite, 2.5); } } }); },
    stab(o) { const pal = o.pal || PAL.steel; cut(o.x + o.f * 78, o.y, C.HP * 0.5, o.f > 0 ? 0 : Math.PI, 78, pal, { w: 6, T: 0.18 }); light(o.x, o.y, 0, 1, pal.glow, 0); flash(o.x + o.f * 120, o.y, C.HP * 0.5, 40, pal, { a: 0.4 });
      for (let i = 0; i < 4; i++) bit('streak', o.x + o.f * rnd(10, 50), o.y + rnd(-8, 8), C.HP * 0.5 + rnd(-12, 12), o.f * rnd(380, 560), 0, 0, 0.14, { pal, sz: 3.5 }); },
    // สัญชาตญาณนักฆ่า: after a roll his blade hand burns crimson until the next hit (CFX.st.ready); the hit itself is a crimson cross cut
    ready(o) { glint(o.x + o.f * 8, o.y, C.HP * 0.86, { pal: PAL.crimson, r: 15, T: 0.3 }); flash(o.x + o.f * 18, o.y, C.HP * 0.5, 40, PAL.crimson, { T: 0.3, a: 0.5 }); },
    // ก้าวเงา: he sinks into shadow, a dark line runs to the far side of the target, and he comes up behind it
    shadowOut(o) { smoke(o.x, o.y, 7, PAL.shade, 50); flash(o.x, o.y, C.HP * 0.5, 60, PAL.shade, { T: 0.25, a: 0.5 }); for (let i = 0; i < 5; i++) bit('streak', o.x + rnd(-16, 16), o.y, rnd(30, C.HP), 0, 0, -rnd(160, 260), 0.2, { pal: PAL.shade, sz: 4 }); },
    shadowLine(o) { add({ T: 0.28, L: 0, d(p) { const a = ease(p / 0.35), b = ease((p - 0.3) / 0.7), x0 = o.x + (o.tx - o.x) * b, y0 = o.y + (o.ty - o.y) * b, x1 = o.x + (o.tx - o.x) * a, y1 = o.y + (o.ty - o.y) * a, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2; G.beginPath(); G.moveTo(SX(x0), SY(y0)); G.quadraticCurveTo(SX(xm), SY(ym) - 12 * S, SX(x1), SY(y1)); G.quadraticCurveTo(SX(xm), SY(ym) + 12 * S, SX(x0), SY(y0)); soft(PAL.shade, 12); G.fillStyle = PAL.shade.lite; G.fill(); G.shadowBlur = 0; G.lineWidth = 2 * S; G.strokeStyle = PAL.shade.ink; G.stroke(); } }); },
    shadowIn(o) { smoke(o.x, o.y, 6, PAL.shade, 44); glint(o.x, o.y, C.HP * 0.9, { pal: PAL.shade, r: 16, T: 0.22 }); for (let i = 0; i < 5; i++) bit('streak', o.x + rnd(-16, 16), o.y, rnd(0, 20), 0, 0, rnd(180, 280), 0.2, { pal: PAL.shade, sz: 4 }); },
    // พรางกาย: smoke swallows him and he turns faint (the page draws him see-through while CFX.st.cloak); cloakBreak = the double-strength first hit
    cloak(o) { smoke(o.x, o.y, 9, PAL.shade, 60); ring(o.x, o.y, 70, { T: 0.3, pal: PAL.shade, lw: 5 }); },
    cloakBreak(o) { const f = o.tx > o.x ? 1 : -1; smoke(o.x, o.y, 4, PAL.shade, 40); C.hit(o.tx, o.ty, 36, { crit: 1, cpal: PAL.crimson, big: 1, ang: 0.9, f }); add({ x: o.tx, y: o.ty, z: 80, T: 0.7, L: 1, d(p) { this.z = 80 + 26 * ease(p); at(this); const k = 1 + 0.5 * Math.max(0, 1 - p / 0.15); G.scale(k, k); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; G.font = '900 24px system-ui,sans-serif'; G.textAlign = 'center'; G.lineJoin = 'round'; G.lineWidth = 5; G.strokeStyle = '#7a1024'; G.strokeText('×2', 0, 0); G.fillStyle = PAL.crimson.lite; G.fillText('×2', 0, 0); } }); },
    // มีดอาบพิษ: poison runs over the blade; while it lasts drops fall from his hand (CFX.st.venom) and hits leave poison beads over the target (CFX.mark 'poison')
    venomBuff(o) { flash(o.x, o.y, C.HP * 0.5, C.HP, PAL.venom, { T: 0.4, a: 0.45 }); for (let i = 0; i < 8; i++) bit('bubble', o.x + o.f * 16 + rnd(-14, 14), o.y, rnd(10, C.HP * 0.7), rnd(-20, 20), 0, rnd(50, 120), rnd(0.35, 0.6), { pal: PAL.venom, sz: rnd(3, 6), t: -i * 0.03 }); },
    // พิษกำเริบ: the beads burst in a green cloud and globs jump to the targets beside it
    venomBurst(o) { const n = o.n || 1, z = 36; flash(o.x, o.y, z, 60 + n * 12, PAL.venom, { T: 0.25, a: 0.55 }); ring(o.x, o.y, 50 + n * 12, { T: 0.36, pal: PAL.venom, lw: 7 }); smoke(o.x, o.y, 3 + n, PAL.venom, 40 + n * 8);
      for (let i = 0; i < 6 + n * 3; i++) { const a = rnd(0, TAU), v = rnd(60, 200 + n * 20); bit('bubble', o.x, o.y, z, Math.cos(a) * v, Math.sin(a) * v * 0.5, rnd(40, 220), rnd(0.35, 0.6), { pal: PAL.venom, sz: rnd(3, 7), g: 500, drag: 2 }); }
      for (const t of o.spread || []) add({ T: 0.26, L: 1, delay: 0.05, d(p) { const x = o.x + (t.x - o.x) * p, y = o.y + (t.y - o.y) * p, zz = z + Math.sin(Math.PI * p) * 46; light(x, y, zz, 20, PAL.venom.glow, 0.5); G.translate(SX(x), SY(y) - zz * S); G.scale(S, S); G.beginPath(); G.arc(0, 0, 7, 0, TAU); soft(PAL.venom, 8); inkFill(PAL.venom.ink, PAL.venom.mid, 2.5); },
        u(dt) { if (this.t + dt >= 0.26 && !this.fin) { this.fin = 1; flash(t.x, t.y, z, 44, PAL.venom, { a: 0.5 }); for (let i = 0; i < 6; i++) { const a = rnd(0, TAU); bit('bubble', t.x, t.y, z, Math.cos(a) * 110, Math.sin(a) * 55, rnd(30, 150), 0.4, { pal: PAL.venom, sz: rnd(3, 5), g: 500 }); } } } }); },
    // ปามีดพัด: five knives leave his hand in a fan
    knives(o) { const n = o.n || 5; for (let i = 0; i < n; i++) knife({ x: o.x + o.f * 20, y: o.y, a: (o.f > 0 ? 0 : Math.PI) + (i - (n - 1) / 2) * 0.3 * o.f, range: o.range || 300 }); flash(o.x + o.f * 24, o.y, C.HP * 0.5, 44, PAL.steel, { a: 0.45 }); slash({ x: o.x, y: o.y, f: o.f, a0: -1.2, a1: 1.2, sq: 0.4, r: 60, w: 16, T: 0.16, z: C.HP * 0.5 }); },
    // มือไว: now and then a normal hit throws one extra knife at the target
    knife1(o) { knife({ x: o.x + o.f * 20, y: o.y, a: Math.atan2((o.ty - o.y) * 2, o.tx - o.x), range: Math.hypot(o.tx - o.x, (o.ty - o.y) * 2) - 16, onEnd: () => C.hit(o.tx, o.ty, 36, { light: 1, ang: 0, f: o.tx > o.x ? 1 : -1 }) }); }
  });
  // ---------- fist monk (class 1): jade chi light, fists and palms of light, gold when the body hardens ----------
  function fistShape() { G.beginPath(); G.moveTo(-9, -8); G.lineTo(5, -9); G.quadraticCurveTo(12, -8, 12, -4); G.quadraticCurveTo(14, -2, 12, 0); G.quadraticCurveTo(14, 2, 12, 4); G.quadraticCurveTo(12, 8, 5, 9); G.lineTo(-9, 8); G.quadraticCurveTo(-12, 0, -9, -8); G.closePath(); }
  function fist(o) {   // a fist of light punching forward `len` from (x, y, z)
    const pal = o.pal || PAL.chi, k = o.k || 1; add({ T: o.T || 0.16, delay: o.delay, L: 1, d(p) { const q = ease(p / 0.45), x = o.x + o.f * (o.len || 70) * q; G.translate(SX(x), SY(o.y) - o.z * S); G.scale(o.f * S * k, S * k); G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1;
      G.globalCompositeOperation = 'lighter'; G.beginPath(); G.moveTo(-62 * q - 8, 0); G.lineTo(-4, -8); G.lineTo(-4, 8); G.closePath(); G.fillStyle = pal.mid; G.globalAlpha *= 0.45; G.fill(); G.globalAlpha /= 0.45; G.globalCompositeOperation = 'source-over';
      fistShape(); soft(pal, 10); inkFill(pal.ink, pal.lite, 3); G.shadowBlur = 0; G.beginPath(); for (let i = 0; i < 3; i++) { G.moveTo(6, -4.5 + i * 4.5); G.lineTo(11, -4.5 + i * 4.5); } G.lineWidth = 1.2; G.strokeStyle = pal.ink; G.stroke(); } });
  }
  function palmShape() { G.beginPath(); G.moveTo(-10, 16); G.quadraticCurveTo(-15, 4, -12, -4); G.lineTo(-13, -18); G.quadraticCurveTo(-10, -22, -8, -18); G.lineTo(-7, -6); G.lineTo(-6, -24); G.quadraticCurveTo(-3, -28, -1, -24); G.lineTo(0, -7); G.lineTo(2, -25); G.quadraticCurveTo(5, -29, 7, -25); G.lineTo(7, -6); G.lineTo(9, -20); G.quadraticCurveTo(12, -23, 14, -19); G.lineTo(13, 0); G.quadraticCurveTo(19, -6, 22, -4); G.quadraticCurveTo(24, -1, 16, 9); G.quadraticCurveTo(12, 17, 6, 18); G.closePath(); }
  const orbAt = (x, y, z, r, pal) => { light(x, y, z, r * 3, pal.glow, 0.4); G.save(); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.beginPath(); G.arc(0, 0, r, 0, TAU); soft(pal, 8); inkFill(pal.ink, pal.lite, 2.5); G.shadowBlur = 0; G.beginPath(); G.arc(-r * 0.3, -r * 0.3, r * 0.35, 0, TAU); G.fillStyle = '#fff'; G.fill(); G.restore(); };
  Object.assign(R, {
    // หมัดรัว: four fists of light in a quick row (the page calls it once per punch with i = 0..3)
    jab(o) { const i = o.i || 0; fist({ x: o.x + o.f * 18, y: o.y, f: o.f, z: C.HP * (0.42 + [0.16, 0, 0.24, 0.08][i % 4]), len: 74, k: i === 3 ? 1.35 : 1 }); if (i === 3) for (let k = 0; k < 3; k++) bit('streak', o.x + o.f * 30, o.y + rnd(-10, 10), rnd(20, 60), o.f * rnd(320, 460), 0, 0, 0.15, { pal: PAL.chi, sz: 4 }); },
    // a chi bead won from a hit flies from the target into his orbit (the beads themselves are CFX.st.chi)
    chiGain(o) { add({ T: 0.3, L: 1, d(p) { const st = C.st, q = p * p, x = o.tx + (st.x - o.tx) * q, y = o.ty + (st.y - o.ty) * q; orbAt(x, y, 36 + (C.HP * 0.55 - 36) * q + Math.sin(Math.PI * p) * 30, 5, PAL.chi); } }); },
    // เตะต่อเนื่อง: three kick arcs, low, middle, high, while he drives forward (the page calls it per kick, i = 0..2)
    kick(o) { const i = o.i || 0; slash({ x: o.x, y: o.y, f: o.f, a0: [0.9, -0.3, -2.2][i], a1: [-1.3, 2.4, 0.5][i], tilt: 0, sq: [0.7, 0.4, 0.9][i], r: [84, 100, 112][i], w: [28, 30, 38][i], T: 0.2, pal: PAL.chi, z: C.HP * [0.3, 0.42, 0.55][i], L: i === 1 ? 2 : 1 });
      for (let k = 0; k < 3; k++) bit('streak', o.x - o.f * rnd(10, 50), o.y + rnd(-8, 8), rnd(10, 50), -o.f * rnd(80, 160), 0, 0, 0.2, { pal: PAL.chi, sz: 4 }); dusts(o.x - o.f * 10, o.y, 2, 24); },
    // จังหวะนักสู้: after four normal hits the next one is two fists at once
    twin(o) { fist({ x: o.x + o.f * 18, y: o.y, f: o.f, z: C.HP * 0.66, len: 78, k: 1.2 }); fist({ x: o.x + o.f * 18, y: o.y, f: o.f, z: C.HP * 0.36, len: 78, k: 1.2, delay: 0.03 }); },
    // ฝ่ามือทะลวง: every bead runs into his palm (palmUp), then a palm of light goes through the target and its force leaves out the back
    palmUp(o) { const z = C.HP * 0.55, x = o.x + o.f * 22; gather(x, o.y, z, { pal: PAL.chi, T: 0.3, r: 70 + (o.n || 0) * 6, n: 6 + (o.n || 0) }); flash(x, o.y, z, 50 + (o.n || 0) * 6, PAL.chi, { T: 0.32, a: 0.5 }); glint(x, o.y, z, { pal: PAL.chi, delay: 0.16, T: 0.2, r: 16 + (o.n || 0) * 2 }); },
    palm(o) { const n = o.n || 0, k = 1.3 + n * 0.22, z = C.HP * 0.55, hx = o.x + o.f * 110;
      add({ T: 0.34, L: 1, d(p) { const q = ease(p / 0.3), x = o.x + o.f * (30 + 95 * q); G.translate(SX(x), SY(o.y) - z * S); G.scale(o.f * S * k * (0.7 + 0.5 * q) * 0.7, S * k * (0.7 + 0.5 * q)); G.globalAlpha = p > 0.5 ? (1 - p) / 0.5 : 1; palmShape(); soft(PAL.chi, 16); G.globalAlpha *= 0.75; G.fillStyle = PAL.chi.lite; G.fill(); G.globalAlpha /= 0.75; G.shadowBlur = 0; G.lineWidth = 3; G.lineJoin = 'round'; G.strokeStyle = PAL.chi.ink; G.stroke(); } });
      add({ x: hx, y: o.y, z, T: 0.3, delay: 0.06, L: 1, d(p) { at(this); G.scale(o.f, 1); for (let i = 0; i < 3; i++) { const q = p * 1.4 - i * 0.18; if (q <= 0 || q >= 1) continue; G.globalAlpha = 1 - q; cres(30 + (70 + n * 12) * ease(q) + i * 4, -0.6, 0.6, 9 * (1 - q * 0.5), 1); soft(PAL.chi, 8); G.fillStyle = PAL.chi.lite; G.fill(); G.shadowBlur = 0; } } });
      flash(hx, o.y, z, 80 + n * 14, PAL.chi, { T: 0.22, a: 0.55 }); ring(hx, o.y, 60 + n * 12, { T: 0.36, pal: PAL.chi, lw: 8 }); dusts(hx, o.y, 4 + n, 50);
      for (let i = 0; i < 4 + n * 2; i++) bit('streak', hx + o.f * rnd(10, 40), o.y + rnd(-16, 16), z + rnd(-26, 26), o.f * rnd(300, 520), rnd(-50, 50), rnd(-40, 40), 0.2, { pal: PAL.chi, sz: 5 }); C.hs = Math.max(C.hs, 0.08 + n * 0.008); },
    // เดินลมปราณ: he breathes and chi streams in from all round; while it lasts thin streams keep running into him (CFX.st.chiflow)
    breathe(o) { gather(o.x, o.y, C.HP * 0.55, { pal: PAL.chi, T: 0.5, r: 120, n: 12 }); ribbon({ x: o.x, y: o.y, pal: PAL.chi, delay: 0.2 }); ribbon({ x: o.x, y: o.y, pal: PAL.chi, ph: Math.PI, delay: 0.26 }); flash(o.x, o.y, C.HP * 0.55, C.HP * 1.1, PAL.chi, { T: 0.5, a: 0.45, delay: 0.25 }); },
    // เกร็งกาย: the beads sink into his body and it sets hard: plates of gold light close on him (they stay while CFX.st.plates)
    harden(o) { const n = o.n || 1; flash(o.x, o.y, C.HP * 0.55, C.HP * (0.9 + n * 0.08), PAL.gold, { T: 0.4, a: 0.55 }); ring(o.x, o.y, 60 + n * 10, { T: 0.3, pal: PAL.gold, lw: 7 }); sparks(o.x, o.y, C.HP * 0.55, 4 + n, PAL.gold, 200);
      for (let i = 0; i < n; i++) { const a = i / n * TAU; add({ T: 0.3, L: 1, delay: i * 0.03, d(p) { const r = 60 * (1 - ease(p)); G.translate(SX(o.x) + Math.cos(a) * r * S, SY(o.y) - (C.HP * 0.55 + Math.sin(a) * r * 0.7) * S); G.scale(S, S); G.globalAlpha = 1 - p * 0.5; star(3, 11, 11 * 0.87, a); soft(PAL.gold, 8); inkFill(PAL.gold.ink, PAL.gold.lite, 2.5); } }); } },
    // สวนหมัด: a clean dodge gives two beads and lights his fist for the next hit (CFX.st.fist)
    counterReady(o) { glint(o.x + o.f * 20, o.y, C.HP * 0.5, { pal: PAL.gold, r: 20, T: 0.3 }); flash(o.x + o.f * 20, o.y, C.HP * 0.5, 50, PAL.gold, { T: 0.3, a: 0.5 }); for (let i = 0; i < 2; i++) add({ T: 0.3, delay: i * 0.08, L: 1, d(p) { const st = C.st; orbAt(st.x + (i ? 26 : -26) * (1 - p), st.y, C.HP * (1.3 - 0.75 * p * p), 5, PAL.chi); } }); }
  });
  // ---------- archer (class 1): arrows of warm light; the further the shot the bigger its mark ----------
  function arrow(o) {   // flies from (x, y) toward (tx, ty) on the ground plane, `range` long (default: to the target); pass = [{x, y, fn}] called as it goes by
    const pal = o.pal || PAL.sun, a = Math.atan2((o.ty - o.y) * 2, o.tx - o.x), dist = Math.hypot(o.tx - o.x, (o.ty - o.y) * 2), range = o.range || dist, T = range / (o.v || 1150), k = o.k || 1, z0 = o.z0 == null ? C.HP * 0.58 : o.z0, z1 = o.z1 == null ? 38 : o.z1, vx = Math.cos(a), vy = Math.sin(a) * 0.5, ps = (o.pass || []).map(q => [Math.hypot(q.x - o.x, (q.y - o.y) * 2), q.fn]); let em = 0;
    add({ T, delay: o.delay, L: 1, d(p) { const x = o.x + vx * range * p, y = o.y + vy * range * p, z = z0 + (z1 - z0) * Math.min(1, range * p / dist); G.translate(SX(x), SY(y) - z * S); G.scale(S * k, S * k); G.rotate(Math.atan2(vy * range - (z1 - z0) * (range * p < dist ? range / dist : 0), vx * range));
        G.globalCompositeOperation = 'lighter'; G.beginPath(); G.moveTo(-80, 0); G.lineTo(-6, -3.5); G.lineTo(-6, 3.5); G.closePath(); G.fillStyle = pal.mid; G.globalAlpha = 0.5; G.fill(); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over';
        G.lineCap = 'round'; G.beginPath(); G.moveTo(-22, 0); G.lineTo(6, 0); G.lineWidth = 4.5; G.strokeStyle = pal.ink; G.stroke(); G.lineWidth = 2; G.strokeStyle = pal.hi; G.stroke();
        G.beginPath(); G.moveTo(17, 0); G.lineTo(4, -5.5); G.lineTo(7, 0); G.lineTo(4, 5.5); G.closePath(); soft(pal, 10); inkFill(pal.ink, pal.hi, 2.5); G.shadowBlur = 0; G.beginPath(); G.moveTo(-22, 0); G.lineTo(-28, -5); G.lineTo(-20, -5); G.lineTo(-15, 0); G.lineTo(-20, 5); G.lineTo(-28, 5); G.closePath(); G.fillStyle = pal.mid; G.fill(); },
      u(dt) { const d = range * Math.min(1, (this.t + dt) / T); for (const q of ps) if (!q[2] && d >= q[0]) { q[2] = 1; q[1](); } if ((em += dt) > 0.03 && o.spiral) { em = 0; const p = this.t / T; bit('streak', o.x + vx * range * p, o.y + vy * range * p, z0 + rnd(-14, 14), -vx * 120, -vy * 120, rnd(-60, 60), 0.2, { pal, sz: 3.5, bend: rnd(-5, 5) }); } if (o.onEnd && this.t + dt >= T && !this.fin) { this.fin = 1; o.onEnd(); } } });
    return T;
  }
  const bowFlash = (o, pal, k) => { const x = o.x + o.f * 26, z = C.HP * 0.58; flash(x, o.y, z, 40 * (k || 1), pal, { a: 0.5 }); add({ x, y: o.y, z, T: 0.16, L: 1, d(p) { at(this); G.scale(o.f * (k || 1), k || 1); G.globalAlpha = 1 - p; cres(26 + 8 * p, -1.25, 1.25, 7, 1); soft(pal, 8); G.fillStyle = pal.lite; G.fill(); } }); for (let i = 0; i < 3; i++) bit('streak', x, o.y + rnd(-8, 8), z + rnd(-10, 10), o.f * rnd(260, 420), 0, 0, 0.14, { pal, sz: 3.5 }); };
  Object.assign(R, {
    // a normal shot (o.n = 3 while Split Arrows is on); o.onHit(i) is called when arrow i lands
    shot(o) { const n = o.n || 1; bowFlash(o, PAL.sun, 0.8); for (let i = 0; i < n; i++) { const off = (i - (n - 1) / 2) * 46; arrow({ x: o.x + o.f * 26, y: o.y, tx: o.tx, ty: o.ty + off, k: n > 1 ? 0.85 : 1, onEnd: () => { C.hit(o.tx, o.ty + off * 0.3, 38, { pal: PAL.sun, light: 1, ang: 0, f: o.f, crit: o.crit }); if (o.onHit) o.onHit(i); } }); } },
    // ยิงเล็ง: a sight line and a mark settle on the target, then one heavy arrow
    aim(o) { add({ T: o.T || 0.3, L: 1, d(p) { const x0 = o.x + o.f * 26, z0 = C.HP * 0.58; G.globalAlpha = Math.min(1, p * 5) * 0.8; G.setLineDash([7 * S, 6 * S]); G.lineDashOffset = -TT * 60 * S; G.lineWidth = 2 * S; G.strokeStyle = PAL.sun.lite; G.beginPath(); G.moveTo(SX(x0), SY(o.y) - z0 * S); G.lineTo(SX(o.tx), SY(o.ty) - 38 * S); G.stroke(); G.setLineDash([]); } });
      add({ x: o.tx, y: o.ty, z: 38, T: o.T || 0.3, L: 1, d(p) { at(this); const r = 34 * (1 - ease(p / 0.7)) + 10; G.rotate(-p * 2); G.globalAlpha = Math.min(1, p * 8); G.beginPath(); G.arc(0, 0, r, 0, TAU); G.lineWidth = 2.5; soft(PAL.sun, 8); G.strokeStyle = PAL.sun.lite; G.stroke(); G.shadowBlur = 0; for (let i = 0; i < 4; i++) { G.rotate(Math.PI / 2); G.beginPath(); G.moveTo(r - 5, 0); G.lineTo(r + 7, 0); G.stroke(); } } }); },
    aimShot(o) { bowFlash(o, PAL.sun, 1.3); arrow({ x: o.x + o.f * 26, y: o.y, tx: o.tx, ty: o.ty, k: 1.5, v: 1500, onEnd: () => { C.hit(o.tx, o.ty, 38, { pal: PAL.sun, ang: 0, f: o.f, big: 1, crit: o.crit }); if (o.far) R.farMark({ x: o.tx, y: o.ty }); if (o.onHit) o.onHit(); } }); },
    // สายตานักธนู: a target further than 4 m takes a harder hit: a second ring opens round the mark
    farMark(o) { add({ x: o.x, y: o.y, z: 38, T: 0.4, L: 1, d(p) { at(this); G.globalAlpha = 1 - p; for (let i = 0; i < 2; i++) { G.beginPath(); G.arc(0, 0, (18 + i * 14) + 30 * ease(p), 0, TAU); G.lineWidth = 3 * (1 - p) + 1; soft(PAL.gold, 8); G.strokeStyle = PAL.gold.lite; G.stroke(); } G.shadowBlur = 0; G.font = '900 14px system-ui,"Noto Sans Thai",sans-serif'; G.textAlign = 'center'; G.lineJoin = 'round'; G.lineWidth = 4; G.strokeStyle = '#7a4310'; G.strokeText('ไกล!', 0, -46 - 10 * p); G.fillStyle = PAL.gold.lite; G.fillText('ไกล!', 0, -46 - 10 * p); } }); },
    // ยิงทะลุ: one big arrow wrapped in wind goes through everything on its line; o.pass = the targets it passes
    pierce(o) { bowFlash(o, PAL.sun, 1.5); const rg = o.range || 430; add({ T: 0.3, L: 0, d(p) { light(o.x + o.f * rg * 0.5, o.y, 0, rg * 0.55, PAL.sun.glow, 0.22 * (1 - p), 0.16); } });
      arrow({ x: o.x + o.f * 26, y: o.y, tx: o.x + o.f * 300, ty: o.y, range: rg, k: 1.9, v: 1300, z1: C.HP * 0.58, spiral: 1, pass: (o.pass || []).map(q => ({ x: q.x, y: o.y, fn: () => { C.hit(q.x, q.y, 38, { pal: PAL.sun, ang: 0, f: o.f }); if (o.onHit) o.onHit(q); } })) }); },
    // นิ่งสงบ: standing still, his aim settles: a ring closes on him and two small lights keep circling his head (CFX.st.calm) until he moves
    calm(o) { add({ x: o.x, y: o.y, z: C.HP * 0.6, T: 0.4, L: 1, d(p) { at(this); G.globalAlpha = Math.min(1, p * 4) * (1 - p * 0.3); G.beginPath(); G.arc(0, 0, 60 * (1 - ease(p)) + 14, 0, TAU); G.lineWidth = 2.5; soft(PAL.sun, 8); G.strokeStyle = PAL.sun.lite; G.stroke(); } }); glint(o.x + o.f * 8, o.y, C.HP * 0.86, { pal: PAL.sun, r: 13, T: 0.3, delay: 0.3 }); },
    // ฝนลูกศร: arrows fall into the ring for o.T seconds (the dashed ring is the area); o.onTick() every 0.4 s for the hits
    rain(o) { const T = o.T || 2, r = o.r || 105; let em = 0, tk = 0.2; add({ T: T + 0.3, L: 0, d(p) { const al = Math.min(1, p * 8, (1 - p) * 6); light(o.tx, o.ty, 0, r * 1.2, PAL.sun.glow, 0.2 * al, 0.5); G.globalAlpha = 0.8 * al; G.setLineDash([9 * S, 8 * S]); G.lineDashOffset = TT * 16 * S; G.lineWidth = 2.5 * S; G.strokeStyle = PAL.sun.lite; G.beginPath(); G.ellipse(SX(o.tx), SY(o.ty), r * S, r * 0.5 * S, 0, 0, TAU); G.stroke(); G.setLineDash([]); },
        u(dt) { if (this.t > T) return; if ((em += dt) > 0.055) { em = 0; const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * r, x = o.tx + Math.cos(a) * q, y = o.ty + Math.sin(a) * q * 0.5;
            arrow({ x: x - 70, y, tx: x, ty: y, z0: 330, z1: 0, v: 1500, k: 0.9, onEnd: () => { bit('dust', x, y, 2, 0, 0, 14, 0.25, { sz: 5, L: 0 }); sparks(x, y, 3, 2, PAL.sun, 120); add({ x, y, T: 0.35, L: 1, d(p) { G.translate(SX(x), SY(y)); G.scale(S, S); G.rotate(-1.15); G.globalAlpha = 1 - p * p; G.lineCap = 'round'; G.beginPath(); G.moveTo(0, 0); G.lineTo(-20, 0); G.lineWidth = 3.5; G.strokeStyle = PAL.sun.ink; G.stroke(); G.lineWidth = 1.5; G.strokeStyle = PAL.sun.hi; G.stroke(); } }); } }); }
          if ((tk -= dt) <= 0) { tk = 0.4; if (o.onTick) o.onTick(); } } }); },
    // ลูกศรแตก: three arrowheads flash apart over the bow; while it lasts three small heads ride at his bow hand (CFX.st.split) and every shot is three arrows
    splitBuff(o) { flash(o.x, o.y, C.HP * 0.58, C.HP, PAL.sun, { T: 0.4, a: 0.45 }); for (let i = -1; i <= 1; i++) add({ T: 0.45, L: 1, delay: 0.05, d(p) { const q = ease(p / 0.5); G.translate(SX(o.x + o.f * (24 + 26 * q)), SY(o.y) - (C.HP * 0.58 - i * 26 * q) * S); G.scale(o.f * S, S); G.rotate(i * 0.35 * q); G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1; G.beginPath(); G.moveTo(14, 0); G.lineTo(-4, -7); G.lineTo(0, 0); G.lineTo(-4, 7); G.closePath(); soft(PAL.sun, 8); inkFill(PAL.sun.ink, PAL.sun.hi, 2.5); } }); },
    // ถอยยิง: he springs back (the page moves him) and looses one arrow from the air; o.x0 = where he left the ground
    hop(o) { dusts(o.x0, o.y, 5, 40); ring(o.x0, o.y, 46, { T: 0.3, lw: 5 }); for (let i = 0; i < 5; i++) bit('streak', o.x0 - o.f * rnd(0, 60), o.y + rnd(-8, 8), rnd(10, 60), o.f * rnd(100, 200), 0, 0, 0.22, { pal: PAL.sun, sz: 4 }); }
  });
  // ---------- hunter (class 1): green arrows, traps on the ground, a hawk of light, a red mark on the prey ----------
  function bird(flap, pal, k) {   // a hawk of light seen from the side, nose toward +x
    G.scale(k, k); const w = Math.sin(flap); soft(pal, 10);
    G.beginPath(); G.moveTo(-4, -2); G.quadraticCurveTo(-10, -18 * w - 8, -24, -20 * w - 4); G.quadraticCurveTo(-12, -6 * w, 6, 0); G.closePath(); inkFill(pal.ink, pal.lite, 2.5);
    G.beginPath(); G.moveTo(16, 0); G.quadraticCurveTo(6, -6, -8, -3); G.lineTo(-22, -1); G.lineTo(-16, 2); G.lineTo(-22, 5); G.quadraticCurveTo(0, 6, 16, 0); G.closePath(); inkFill(pal.ink, pal.hi, 2.5);
    G.beginPath(); G.moveTo(-2, 0); G.quadraticCurveTo(-4, -22 * w - 10, -16, -26 * w - 8); G.quadraticCurveTo(-4, -8 * w, 8, 1); G.closePath(); inkFill(pal.ink, pal.lite, 2.5); G.shadowBlur = 0;
    G.beginPath(); G.moveTo(16, 0); G.lineTo(21, 1.5); G.lineTo(15, 2.5); G.closePath(); G.fillStyle = PAL.gold.mid; G.fill();
  }
  let hawkBusy = 0;
  const hawkPos = () => { const st = C.st, a = TT * 1.7; return [st.x + Math.cos(a) * 46, st.y + Math.sin(a) * 18, C.HP * 1.5 + Math.sin(TT * 3) * 5, -Math.sin(a) >= 0 ? 1 : -1]; };
  function trapDraw(shut, pal) {   // a toothed ring lying on the ground; shut 0..1 lifts the two jaws up
    G.lineJoin = 'round'; G.beginPath(); G.ellipse(0, 0, 9, 4.5, 0, 0, TAU); inkFill('#6a7078', '#c8ced6', 3);
    for (let side = 0; side < 2; side++) { G.save(); G.scale(1, side ? 1 : -1); const up = shut * 15, ry = 11 * (1 - shut * 0.7); G.beginPath(); G.moveTo(-22, 0); for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8, x = -Math.cos(a) * 22, y = Math.sin(a) * ry; G.lineTo(x, y - (side ? -1 : 1) * 0 - up * Math.sin(a) * (side ? 1 : -1) * 0); if (i < 8) { const a2 = Math.PI * (i + 0.5) / 8; G.lineTo(-Math.cos(a2) * 22 * 0.84, Math.sin(a2) * ry * 0.6); } } G.closePath(); G.translate(0, 0); soft(pal, 6); inkFill('#6a7078', '#e8edf2', 3); G.restore(); }
  }
  Object.assign(R, {
    // ยิงคู่: two quick arrows; the second is cold blue and leaves the slow sign on the target (the page adds CFX.mark 'slow')
    twin(o) { bowFlash(o, PAL.hunt, 0.9); arrow({ x: o.x + o.f * 26, y: o.y, tx: o.tx, ty: o.ty, pal: PAL.hunt, onEnd: () => { C.hit(o.tx, o.ty, 38, { pal: PAL.hunt, light: 1, ang: 0, f: o.f }); if (o.onHit) o.onHit(0); } });
      arrow({ x: o.x + o.f * 26, y: o.y, tx: o.tx, ty: o.ty, pal: PAL.wind, delay: 0.14, z0: C.HP * 0.5, onEnd: () => { C.hit(o.tx, o.ty, 32, { pal: PAL.wind, ang: 0.2, f: o.f }); if (o.onHit) o.onHit(1); } }); add({ T: 0.01, delay: 0.14, L: 1, d() {}, u() { if (!this.k) { this.k = 1; bowFlash(o, PAL.wind, 0.9); } } }); },
    // นักล่าช่ำชอง: a hit on prey (slowed, bound or marked) rakes it with three claw lines
    claw(o) { const f = o.f || 1; for (let i = -1; i <= 1; i++) cut(o.x + i * 9, o.y, 38 - i * 3, f > 0 ? 1.05 : Math.PI - 1.05, 26, PAL.gold, { w: 5, delay: 0.02 * (i + 1) }); sparks(o.x, o.y, 38, 4, PAL.gold, 200); },
    // กับดักหนีบ: the trap is tossed to (tx, ty) and lies open (returns nothing; trapSnap = it shuts on a foot)
    trapSet(o) { const T = o.T || 6; add({ T, L: 0, d(p) { const t = p * T, fly = Math.min(1, t / 0.22), x = o.x + (o.tx - o.x) * fly, y = o.y + (o.ty - o.y) * fly, z = Math.sin(Math.PI * fly) * 50 + (1 - fly) * 40; if (o.ref && o.ref.shut) { this.t = 99; return; } G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.rotate((1 - fly) * 5); G.globalAlpha = Math.min(1, (T - t) / 0.3); trapDraw(0, PAL.steel); },
        u() { if (!this.land && this.t > 0.22) { this.land = 1; dusts(o.tx, o.ty, 3, 20); } } }); },
    trapSnap(o) { add({ x: o.x, y: o.y, T: 2, L: 1, d(p) { const t = p * 2, sh = Math.min(1, t / 0.07); G.translate(SX(o.x), SY(o.y)); G.scale(S, S); G.globalAlpha = Math.min(1, (2 - t) / 0.3); G.scale(1 + 0.25 * Math.max(0, 1 - t / 0.15), 1); for (let side = -1; side <= 1; side += 2) { G.save(); G.scale(side, 1); G.rotate(-sh * 1.15 + 0.1); G.beginPath(); G.moveTo(0, 0); for (let i = 0; i <= 5; i++) { G.lineTo(4 + i * 4, -4 + (i % 2 ? -6 : 0)); } G.lineTo(26, 3); G.lineTo(0, 4); G.closePath(); soft(PAL.steel, 6); inkFill('#6a7078', '#e8edf2', 3); G.restore(); } } });
      flash(o.x, o.y, 14, 60, PAL.steel, { a: 0.5 }); sparks(o.x, o.y, 12, 7, PAL.steel, 240); dusts(o.x, o.y, 4, 30); C.hs = Math.max(C.hs, 0.07); },
    // กับดักระเบิด: a plate with a red light that blinks faster and faster (mineSet), then goes up (mineBoom)
    mineSet(o) { const T = o.T || 6; add({ T, L: 0, d(p) { const t = p * T, fly = Math.min(1, t / 0.22), x = o.x + (o.tx - o.x) * fly, y = o.y + (o.ty - o.y) * fly, z = Math.sin(Math.PI * fly) * 50 + (1 - fly) * 40; if (o.ref && o.ref.boom) { this.t = 99; return; } const bl = 0.5 + 0.5 * Math.sin(t * (4 + t * 3)); if (fly >= 1) light(x, y, 4, 26, PAL.rage.glow, 0.5 * bl);
        G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.beginPath(); G.ellipse(0, 0, 17, 8, 0, 0, TAU); inkFill('#6a4a2a', '#c9a26a', 3); G.beginPath(); G.ellipse(0, -2, 12, 5.5, 0, 0, TAU); inkFill('#6a4a2a', '#e8cf9a', 2); G.beginPath(); G.ellipse(0, -3, 5, 2.6, 0, 0, TAU); G.fillStyle = bl > 0.5 ? PAL.rage.lite : PAL.rage.ink; soft(PAL.rage, 8 * bl); G.fill(); } }); },
    mineBoom(o) { const r = o.r || 130; flash(o.x, o.y, 24, r * 1.3, PAL.ember, { T: 0.25, a: 0.6 }); flash(o.x, o.y, 0, r * 1.5, PAL.ember, { T: 0.5, a: 0.45, L: 0, sq: 0.5 }); ring(o.x, o.y, r, { T: 0.36, pal: PAL.ember, lw: 12 }); ring(o.x, o.y, r * 1.25, { T: 0.48, delay: 0.05, lw: 6 }); crater(o.x, o.y, r * 0.6, PAL.ember, 6); smoke(o.x, o.y, 8, PAL.dust, r * 0.8); rocks(o.x, o.y, 10, 260, 30);
      add({ x: o.x, y: o.y, z: 26, T: 0.3, L: 1, d(p) { at(this); const q = ease(p / 0.5), R0 = r * 0.5 * (0.4 + 0.6 * q); G.globalAlpha = p > 0.5 ? (1 - p) / 0.5 : 1; star(9, R0, R0 * 0.62, 0.3); soft(PAL.ember, 16); inkFill(PAL.ember.ink, PAL.ember.mid, 4); G.shadowBlur = 0; star(9, R0 * 0.62, R0 * 0.36, 0.6); G.fillStyle = PAL.ember.hi; G.fill(); } }); for (let i = 0; i < 10; i++) { const a = rnd(0, TAU); bit('spark', o.x, o.y, 20, Math.cos(a) * rnd(200, 420), Math.sin(a) * rnd(100, 210), rnd(60, 320), rnd(0.25, 0.45), { pal: PAL.ember, sz: 7, g: 500 }); } C.hs = Math.max(C.hs, 0.12); },
    // เรียกเหยี่ยว: a whistle ring and the hawk comes down to circle over him (CFX.st.hawk); hawkStrike = it stoops on the target and climbs back
    hawkCall(o) { arcs(o.x, o.y, C.HP * 0.9, o.f, PAL.hunt, { r: 70, T: 0.35 }); flash(o.x, o.y, C.HP * 1.5, 60, PAL.hunt, { T: 0.4, a: 0.5, delay: 0.15 }); for (let i = 0; i < 5; i++) bit('streak', o.x + rnd(-20, 20), o.y, C.HP * 2.4, rnd(-20, 20), 0, -rnd(200, 300), 0.3, { pal: PAL.hunt, sz: 4, t: -0.1 }); },
    hawkStrike(o) { const pal = o.gold ? PAL.gold : PAL.hunt, T = 0.5, s0 = hawkPos(); hawkBusy = TT + T; add({ T, L: 1, d(p) { const st = C.st, go = p < 0.4, q = go ? ease(p / 0.4) : (p - 0.4) / 0.6, e = hawkPos(), x = go ? s0[0] + (o.tx - s0[0]) * q : o.tx + (e[0] - o.tx) * q, y = go ? s0[1] + (o.ty - s0[1]) * q : o.ty + (e[1] - o.ty) * q, z = go ? s0[2] + (40 - s0[2]) * q : 40 + (e[2] - 40) * q + Math.sin(Math.PI * q) * 30, f = go ? (o.tx > s0[0] ? 1 : -1) : (e[0] > o.tx ? 1 : -1);
          if (go) { G.save(); G.globalCompositeOperation = 'lighter'; G.globalAlpha = 0.5; G.lineWidth = 6 * S; G.lineCap = 'round'; G.strokeStyle = pal.mid; G.beginPath(); G.moveTo(SX(s0[0] + (x - s0[0]) * 0.5), SY(s0[1] + (y - s0[1]) * 0.5) - (s0[2] + (z - s0[2]) * 0.5) * S); G.lineTo(SX(x), SY(y) - z * S); G.stroke(); G.restore(); }
          G.translate(SX(x), SY(y) - z * S); G.scale(f * S, S); G.rotate(go ? 0.5 : -0.4); bird(go ? 0.3 : TT * 22, pal, 1.15); },
        u(dt) { if (!this.hit && this.t + dt >= T * 0.4) { this.hit = 1; const f = o.tx > s0[0] ? 1 : -1; for (let i = -1; i <= 1; i++) cut(o.tx + i * 8, o.ty, 40, f > 0 ? 0.9 : Math.PI - 0.9, 24, pal, { w: 5 }); flash(o.tx, o.ty, 40, 50, pal, { a: 0.45 }); sparks(o.tx, o.ty, 40, 5, pal, 220); C.hs = Math.max(C.hs, 0.05); if (o.onHit) o.onHit(); } } }); },
    // สายใยสัตว์: his crit calls the hawk at once: a gold thread flashes between them (then the page plays hawkStrike with gold: 1)
    bond(o) { add({ T: 0.25, L: 1, d(p) { const st = C.st, h = hawkPos(); G.globalCompositeOperation = 'lighter'; G.globalAlpha = 1 - p; G.lineWidth = 3 * S; soft(PAL.gold, 10); G.strokeStyle = PAL.gold.lite; G.beginPath(); G.moveTo(SX(st.x), SY(st.y) - C.HP * 0.7 * S); G.quadraticCurveTo(SX((st.x + h[0]) / 2) + 14 * S, SY(st.y) - C.HP * 1.2 * S, SX(h[0]), SY(h[1]) - h[2] * S); G.stroke(); } }); },
    // หมายหัว: a red line snaps from him to the prey and the mark drops onto it (the mark itself is CFX.mark 'hunt')
    markCast(o) { add({ T: 0.25, L: 1, d(p) { G.globalAlpha = 1 - p; G.lineWidth = (4 - 3 * p) * S; soft(PAL.crimson, 10); G.strokeStyle = PAL.crimson.lite; G.beginPath(); G.moveTo(SX(o.x + o.f * 20), SY(o.y) - C.HP * 0.8 * S); G.lineTo(SX(o.tx), SY(o.ty) - 60 * S); G.stroke(); } }); glint(o.x + o.f * 8, o.y, C.HP * 0.86, { pal: PAL.crimson, r: 13, T: 0.25 }); ring(o.tx, o.ty, 50, { T: 0.35, delay: 0.16, pal: PAL.crimson, lw: 6 }); },
    // กลิ่นเหยื่อ: the marked prey dies and its mark flies back to him; he runs faster for a while (CFX.st.swift)
    scent(o) { add({ T: 0.32, L: 1, d(p) { const st = C.st, q = p * p, x = o.tx + (st.x - o.tx) * q, y = o.ty + (st.y - o.ty) * q, z = 80 + (C.HP * 0.6 - 80) * q + Math.sin(Math.PI * p) * 30; light(x, y, z, 26, PAL.crimson.glow, 0.5); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.rotate(p * 9); G.beginPath(); G.arc(0, 0, 8 * (1 - p * 0.4), 0, TAU); G.lineWidth = 3; soft(PAL.crimson, 8); G.strokeStyle = PAL.crimson.lite; G.stroke(); },
        u(dt) { if (!this.fin && this.t + dt >= 0.32) { this.fin = 1; const st = C.st; flash(st.x, st.y, C.HP * 0.55, C.HP, PAL.crimson, { T: 0.3, a: 0.5 }); ring(st.x, st.y, 60, { T: 0.3, pal: PAL.crimson, lw: 5 }); } } }); }
  });
  // ---------- elementalist (class 1): fire, ice and lightning, and the burst when two of them meet ----------
  function elGlyph(el, r) { const pal = PAL[el]; soft(pal, 8);
    if (el === 'fire') { G.beginPath(); G.moveTo(0, -r * 1.5); G.quadraticCurveTo(r * 1.2, -r * 0.1, 0, r); G.quadraticCurveTo(-r * 1.2, -r * 0.1, 0, -r * 1.5); inkFill(pal.ink, pal.mid, 2.5); G.shadowBlur = 0; G.beginPath(); G.moveTo(0, -r * 0.6); G.quadraticCurveTo(r * 0.6, r * 0.1, 0, r * 0.7); G.quadraticCurveTo(-r * 0.6, r * 0.1, 0, -r * 0.6); G.fillStyle = pal.lite; G.fill(); }
    else if (el === 'ice') { G.beginPath(); G.moveTo(0, -r * 1.4); G.lineTo(r * 0.8, 0); G.lineTo(0, r * 1.1); G.lineTo(-r * 0.8, 0); G.closePath(); inkFill(pal.ink, pal.mid, 2.5); G.shadowBlur = 0; G.beginPath(); G.moveTo(0, -r * 1.4); G.lineTo(r * 0.8, 0); G.lineTo(0, 0); G.closePath(); G.fillStyle = pal.hi; G.fill(); }
    else { G.beginPath(); G.moveTo(r * 0.3, -r * 1.4); G.lineTo(-r * 0.8, r * 0.15); G.lineTo(-r * 0.05, r * 0.15); G.lineTo(-r * 0.4, r * 1.3); G.lineTo(r * 0.8, -r * 0.35); G.lineTo(r * 0.05, -r * 0.35); G.closePath(); inkFill(pal.ink, pal.mid, 2.5); } G.shadowBlur = 0; }
  // a lightning bolt through world points [[x, y, z], ...]; it re-jags a few times while it lasts
  function bolt(pts, o) { o = o || {}; const pal = o.pal || PAL.bolt; let seed = [], st = -1; const jag = () => { seed = []; for (let i = 0; i < pts.length - 1; i++) { const n = Math.max(2, Math.round(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1], pts[i + 1][2] - pts[i][2]) / 26)), a = []; for (let k = 1; k < n; k++) a.push([k / n, rnd(-13, 13), rnd(-13, 13)]); seed.push(a); } };
    add({ T: o.T || 0.24, delay: o.delay, L: 1, d(p) { const k = Math.floor(p * 4); if (k !== st) { st = k; jag(); } G.lineJoin = 'round'; G.lineCap = 'round'; G.beginPath(); for (let i = 0; i < pts.length - 1; i++) { const A = pts[i], B = pts[i + 1]; G.lineTo(SX(A[0]), SY(A[1]) - A[2] * S); for (const j of seed[i]) G.lineTo(SX(A[0] + (B[0] - A[0]) * j[0]) + j[1] * S, SY(A[1] + (B[1] - A[1]) * j[0]) - (A[2] + (B[2] - A[2]) * j[0] + j[2]) * S); G.lineTo(SX(B[0]), SY(B[1]) - B[2] * S); }
        const w = (o.w || 5) * S * (1 - p * 0.6); G.globalAlpha = p > 0.6 ? (1 - p) / 0.4 : 1; G.lineWidth = w + 5 * S; soft(pal, 14); G.strokeStyle = pal.ink; G.stroke(); G.shadowBlur = 0; G.lineWidth = w; G.strokeStyle = pal.mid; G.stroke(); G.lineWidth = w * 0.4; G.strokeStyle = '#fff'; G.stroke(); } }); }
  function crystal(o) {   // an ice spike that shoots up out of the ground at (x, y), h tall, then cracks away
    const h = o.h || 60, w = o.w || 16, lean = o.lean || 0; add({ T: o.T || 0.9, delay: o.delay, L: 1, d(p) { const t = p * this.T, up = ease(Math.min(1, t / 0.09)), al = p > 0.75 ? (1 - p) / 0.25 : 1; G.translate(SX(o.x), SY(o.y)); G.scale(S, S * up); G.globalAlpha = al; const P = PAL.ice;
        G.beginPath(); G.moveTo(-w, 0); G.lineTo(-w * 0.5 + lean * 0.5, -h * 0.7); G.lineTo(lean, -h); G.lineTo(w * 0.6 + lean * 0.5, -h * 0.6); G.lineTo(w, 0); G.closePath(); soft(P, 10); inkFill(P.ink, P.mid, 3); G.shadowBlur = 0; G.beginPath(); G.moveTo(lean, -h); G.lineTo(w * 0.6 + lean * 0.5, -h * 0.6); G.lineTo(w, 0); G.lineTo(w * 0.1, 0); G.closePath(); G.fillStyle = P.lite; G.fill(); G.beginPath(); G.moveTo(lean, -h); G.lineTo(-w * 0.1 + lean * 0.5, -h * 0.5); G.lineTo(w * 0.1, 0); G.lineWidth = 1.5; G.strokeStyle = P.hi; G.stroke(); },
      u() { if (!this.pop) { this.pop = 1; for (let i = 0; i < 3; i++) bit('shard', o.x + rnd(-w, w), o.y, rnd(4, h * 0.6), rnd(-80, 80), rnd(-20, 20), rnd(80, 200), 0.45, { pal: PAL.ice, sz: rnd(3, 6), g: 700 }); bit('dust', o.x, o.y, 2, rnd(-20, 20), 0, 16, 0.4, { pal: PAL.ice, sz: 8, L: 0 }); } } }); }
  const elHit = (el, x, y, z, big) => { const pal = PAL[el], k = big ? 1.5 : 1; flash(x, y, z, 54 * k, pal, { a: 0.5 });
    if (el === 'fire') { for (let i = 0; i < 6 * k; i++) { const a = rnd(0, TAU); bit('flame', x + Math.cos(a) * 8, y, z + Math.sin(a) * 8, Math.cos(a) * rnd(40, 130), 0, Math.sin(a) * rnd(30, 90) + 60, rnd(0.3, 0.5), { pal, sz: rnd(6, 10) * k }); } ring(x, y, 44 * k, { T: 0.3, pal, lw: 6 }); }
    else if (el === 'ice') { for (let i = 0; i < 7 * k; i++) { const a = rnd(0, TAU); bit('shard', x, y, z, Math.cos(a) * rnd(60, 200), Math.sin(a) * rnd(30, 100), rnd(40, 220), rnd(0.4, 0.6), { pal, sz: rnd(4, 8) * k, g: 700, bounce: 1 }); } blunt(x, y, z, pal, 0.9 * k); }
    else { sparks(x, y, z, 8 * k, pal, 300); for (let i = 0; i < 3; i++) { const a = rnd(0, TAU); bolt([[x, y, z], [x + Math.cos(a) * 34 * k, y, z + Math.sin(a) * 30 * k]], { T: 0.16, w: 3 }); } }
    C.hs = Math.max(C.hs, 0.05); };
  C.elHit = elHit;
  Object.assign(R, {
    // ลูกพลังธาตุ: a ball of o.el ('fire', 'ice', 'bolt') flies to the target and breaks in that element's way
    orb(o) { const pal = PAL[o.el], x0 = o.x + o.f * 26, z0 = C.HP * 0.6, dist = Math.hypot(o.tx - x0, (o.ty - o.y) * 2), T = dist / 760; let em = 0; flash(x0, o.y, z0, 44, pal, { a: 0.5 }); glint(x0, o.y, z0, { pal, r: 14, T: 0.18 });
      add({ T, L: 1, d(p) { const x = x0 + (o.tx - x0) * p, y = o.y + (o.ty - o.y) * p, z = z0 + (38 - z0) * p; light(x, y, z, 40, pal.glow, 0.45); light(x, y, 0, 46, pal.glow, 0.18, 0.5); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); G.rotate(TT * 10); if (o.el === 'ice') { star(4, 13, 6, 0); soft(pal, 12); inkFill(pal.ink, pal.lite, 3); } else { G.beginPath(); G.arc(0, 0, 10 + Math.sin(TT * 30) * 1.2, 0, TAU); soft(pal, 14); inkFill(pal.ink, pal.mid, 3); G.shadowBlur = 0; G.beginPath(); G.arc(0, 0, 5.5, 0, TAU); G.fillStyle = pal.hi; G.fill(); } },
        u(dt) { const p = this.t / T, x = x0 + (o.tx - x0) * p, y = o.y + (o.ty - o.y) * p, z = z0 + (38 - z0) * p; if ((em += dt) > 0.03) { em = 0; if (o.el === 'fire') bit('flame', x, y, z, rnd(-20, 20), 0, rnd(20, 60), 0.3, { pal, sz: rnd(5, 8) }); else if (o.el === 'ice') bit('shard', x, y, z, rnd(-30, 30), 0, rnd(-20, 40), 0.3, { pal, sz: 4, g: 300 }); else bit('spark', x, y, z, rnd(-140, 140), 0, rnd(-140, 140), 0.14, { pal, sz: 5 }); }
          if (!this.fin && this.t + dt >= T) { this.fin = 1; elHit(o.el, o.tx, o.ty, 38); if (o.onEnd) o.onEnd(); } } }); },
    // ความรู้ธาตุ: a second element lands on a target that already carries one: the two colours burst together
    react(o) { const A = PAL[o.a], B = PAL[o.b], z = 40; flash(o.x, o.y, z, 110, A, { T: 0.25, a: 0.5 }); flash(o.x, o.y, z, 80, B, { T: 0.3, a: 0.5, delay: 0.04 }); ring(o.x, o.y, 90, { T: 0.36, pal: A, lw: 9 }); ring(o.x, o.y, 120, { T: 0.44, delay: 0.05, pal: B, lw: 6 }); elHit(o.a, o.x, o.y, z, 1); elHit(o.b, o.x, o.y, z, 1);
      add({ x: o.x, y: o.y, z, T: 0.3, L: 1, d(p) { at(this); const q = ease(p / 0.5), r = 46 * (0.4 + 0.6 * q); G.globalAlpha = p > 0.5 ? (1 - p) / 0.5 : 1; G.rotate(p * 1.5); star(8, r, r * 0.55, 0); soft(A, 14); inkFill(A.ink, A.lite, 4); G.shadowBlur = 0; star(8, r * 0.6, r * 0.33, 0.4); G.fillStyle = B.mid; G.fill(); } });
      add({ x: o.x, y: o.y, z: 92, T: 0.8, L: 1, d(p) { this.z = 92 + 22 * ease(p); at(this); const k = 1 + 0.4 * Math.max(0, 1 - p / 0.15); G.scale(k, k); G.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1; G.font = '900 17px system-ui,"Noto Sans Thai",sans-serif'; G.textAlign = 'center'; G.lineJoin = 'round'; G.lineWidth = 5; G.strokeStyle = '#4a2a14'; G.strokeText('ปฏิกิริยา!', 0, 0); G.fillStyle = A.lite; G.fillText('ปฏิกิริยา!', 0, 0); } }); C.hs = Math.max(C.hs, 0.1); },
    // เสาเพลิง: the ground glows under the target for a moment, then a column of fire stands up out of it
    pillar(o) { const r = o.r || 46, T = o.T || 0.9, P = PAL.fire; flash(o.x, o.y, 0, r * 2.2, P, { T: 0.3, a: 0.5, L: 0, sq: 0.5 }); ring(o.x, o.y, r * 1.2, { T: 0.28, pal: P, lw: 6 });
      add({ T, delay: 0.22, L: 2, d(p, layer) { const t = p * T, up = ease(Math.min(1, t / 0.12)), al = p > 0.7 ? (1 - p) / 0.3 : 1, H = 190 * up; if (!layer) { light(o.x, o.y, 0, r * 2.6, P.glow, 0.4 * al, 0.5); return; } light(o.x, o.y, H * 0.5, 120, P.glow, 0.3 * al); G.translate(SX(o.x), SY(o.y)); G.scale(S, S); G.globalAlpha = al;
          for (let pass = 0; pass < 3; pass++) { const w = r * [1, 0.66, 0.34][pass], hh = H * [1, 0.86, 0.66][pass]; G.beginPath(); G.moveTo(-w, 0); for (let i = 1; i <= 8; i++) { const u = i / 8; G.lineTo(-w * (1 - u * u * 0.9) + Math.sin(TT * 14 + i * 1.3 + pass) * 5 * u, -hh * u); } for (let i = 8; i >= 0; i--) { const u = i / 8; G.lineTo(w * (1 - u * u * 0.9) + Math.sin(TT * 14 + i * 1.3 + pass + 2) * 5 * u, -hh * u); } G.closePath(); if (!pass) { soft(P, 18); inkFill(P.ink, P.mid, 3); G.shadowBlur = 0; } else { G.fillStyle = pass === 1 ? P.lite : P.hi; G.fill(); } }
          G.beginPath(); G.ellipse(0, 0, r, r * 0.4, 0, 0, TAU); G.fillStyle = P.hi; G.globalAlpha = al * 0.8; G.fill(); },
        u(dt) { if (!this.go) { this.go = 1; C.hs = Math.max(C.hs, 0.07); dusts(o.x, o.y, 5, r); if (o.onHit) o.onHit(); } if ((this.em = (this.em || 0) + dt) > 0.04 && this.t < T * 0.7) { this.em = 0; bit('flame', o.x + rnd(-r, r), o.y + rnd(-6, 6), rnd(10, 150), rnd(-30, 30), 0, rnd(100, 220), rnd(0.3, 0.5), { pal: P, sz: rnd(5, 9) }); bit('spark', o.x + rnd(-r, r), o.y, rnd(60, 190), rnd(-40, 40), 0, rnd(80, 200), 0.3, { pal: P, sz: 4 }); } } }); },
    // เชื้อไฟ: a burning enemy dies and its fire leaps to the ones beside it (o.to = [{x, y}], o.onLand(target))
    spread(o) { elHit('fire', o.x, o.y, 30, 1); for (const t of o.to || []) add({ T: 0.3, delay: 0.05, L: 1, d(p) { const x = o.x + (t.x - o.x) * p, y = o.y + (t.y - o.y) * p, z = 36 + Math.sin(Math.PI * p) * 56; light(x, y, z, 28, PAL.fire.glow, 0.5); G.translate(SX(x), SY(y) - z * S); G.scale(S, S); elGlyph('fire', 9); },
      u(dt) { const p = this.t / 0.3; if (Math.random() < 0.6) bit('flame', o.x + (t.x - o.x) * p, o.y + (t.y - o.y) * p, 36 + Math.sin(Math.PI * p) * 56, 0, 0, 20, 0.25, { pal: PAL.fire, sz: 5 }); if (!this.fin && this.t + dt >= 0.3) { this.fin = 1; elHit('fire', t.x, t.y, 36); if (o.onLand) o.onLand(t); } } }); },
    // สายฟ้าลูกโซ่: lightning from his hand to the first target, then on from one to the next (o.chain = [{x, y}], o.onHit(target, i))
    chain(o) { let prev = [o.x + o.f * 26, o.y, C.HP * 0.6]; flash(prev[0], prev[1], prev[2], 50, PAL.bolt, { a: 0.55 }); (o.chain || []).forEach((t, i) => { const a = prev, b = [t.x, t.y, 40]; bolt([a, b], { delay: i * 0.08, T: 0.26, w: 6 - i }); add({ T: 0.01, delay: i * 0.08, L: 1, d() {}, u() { if (!this.k) { this.k = 1; elHit('bolt', t.x, t.y, 40); light(t.x, t.y, 0, 1, '#fff', 0); if (o.onHit) o.onHit(t, i); } } }); prev = b; }); },
    // ประจุไฟฟ้า: sparks start to crawl over him (CFX.st.charged); zap = the small extra bolt each skill throws at one more enemy
    charge(o) { flash(o.x, o.y, C.HP * 0.55, C.HP * 1.1, PAL.bolt, { T: 0.4, a: 0.5 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; bolt([[o.x + Math.cos(a) * 70, o.y, C.HP * 0.55 + Math.sin(a) * 60], [o.x, o.y, C.HP * 0.55]], { T: 0.22, w: 4, delay: i * 0.03 }); } },
    zap(o) { bolt([[o.x, o.y, C.HP * 0.8], [o.tx, o.ty, 40]], { T: 0.2, w: 3.5 }); elHit('bolt', o.tx, o.ty, 40); },
    // หนามน้ำแข็ง: spikes burst out of the ground one after another in a row ahead of him (o.n spikes, o.onSpike(x) as each comes up)
    spikes(o) { const n = o.n || 6, st = o.step || 52; for (let i = 0; i < n; i++) { const x = o.x + o.f * (60 + i * st), big = i === n - 1; crystal({ x, y: o.y + (i % 2 ? 7 : -7), h: 46 + i * 7 + (big ? 16 : 0), w: 13 + i * 1.2, lean: o.f * 8, delay: i * 0.055, T: 1 - i * 0.03 }); crystal({ x: x + o.f * 14, y: o.y + (i % 2 ? -12 : 12), h: 26 + i * 3, w: 9, lean: -o.f * 5, delay: i * 0.055 + 0.03, T: 0.9 });
        add({ T: 1.2, delay: i * 0.055, L: 0, d(p) { light(x, o.y, 0, 44, PAL.ice.glow, 0.3 * (1 - p), 0.5); G.globalAlpha = (1 - p) * 0.55; G.fillStyle = PAL.ice.lite; G.beginPath(); G.ellipse(SX(x), SY(o.y), 34 * S, 13 * S, 0, 0, TAU); G.fill(); }, u() { if (!this.k) { this.k = 1; if (o.onSpike) o.onSpike(x); } } }); } },
    // เกราะน้ำค้างแข็ง: frost closes round him as a shell (CFX.st.frost while it lasts); frostBite = whoever hits him is chilled
    frost(o) { flash(o.x, o.y, C.HP * 0.55, C.HP * 1.1, PAL.ice, { T: 0.4, a: 0.5 }); ring(o.x, o.y, 70, { T: 0.3, pal: PAL.ice, lw: 6 }); for (let i = 0; i < 8; i++) { const a = rnd(0, TAU); bit('shard', o.x + Math.cos(a) * 60, o.y, C.HP * 0.55 + Math.sin(a) * 50, -Math.cos(a) * 200, 0, -Math.sin(a) * 170, 0.25, { pal: PAL.ice, sz: 5 }); } },
    frostBite(o) { add({ T: 0.2, L: 1, d(p) { const x = o.x + (o.tx - o.x) * p, y = o.y + (o.ty - o.y) * p; light(x, y, 40, 24, PAL.ice.glow, 0.5); G.translate(SX(x), SY(y) - 40 * S); G.scale(S, S); G.rotate(p * 8); star(6, 9, 3.5, 0); soft(PAL.ice, 8); inkFill(PAL.ice.ink, PAL.ice.hi, 2.5); }, u(dt) { if (!this.fin && this.t + dt >= 0.2) { this.fin = 1; elHit('ice', o.tx, o.ty, 36); } } }); sparks(o.x, o.y, C.HP * 0.55, 4, PAL.ice, 180); }
  });
  // ---------- hexer (class 1): violet curse fire, crimson blood, pale teal souls ----------
  function wisp(pal, r, wag) {   // a little ghost flame: round head toward +x, a tail that wags behind
    soft(pal, 10); G.beginPath(); G.arc(0, 0, r, -1.9, 1.9); G.quadraticCurveTo(-r * 1.6, r * 0.5 + wag * r, -r * 3, wag * r * 1.6); G.quadraticCurveTo(-r * 1.4, -r * 0.3 + wag * r * 0.4, Math.cos(-1.9) * r, Math.sin(-1.9) * r); G.closePath(); inkFill(pal.ink, pal.mid, 2.5); G.shadowBlur = 0; G.beginPath(); G.arc(r * 0.1, 0, r * 0.55, 0, TAU); G.fillStyle = pal.hi; G.fill(); }
  // a wisp that flies a bent path from (x, y, z) to (tx, ty, 38) in T seconds, then onEnd
  function wispFly(o) { const pal = o.pal || PAL.hex, T = o.T || 0.4, bend = o.bend == null ? rnd(-60, 60) : o.bend, z0 = o.z == null ? C.HP * 0.6 : o.z; let em = 0;
    const pos = p => { const q = o.ease ? p * p : p; return [o.x + (o.tx - o.x) * q, o.y + (o.ty - o.y) * q + Math.sin(Math.PI * p) * bend * 0.5, z0 + ((o.tz == null ? 38 : o.tz) - z0) * q + Math.sin(Math.PI * p) * Math.abs(bend) * 0.6]; };
    add({ T, delay: o.delay, L: 1, d(p) { const a = pos(p), b = pos(Math.min(1, p + 0.04)); light(a[0], a[1], a[2], 30, pal.glow, 0.4); G.translate(SX(a[0]), SY(a[1]) - a[2] * S); G.scale(S, S); G.rotate(Math.atan2((b[1] - a[1]) * 0.5 - (b[2] - a[2]), b[0] - a[0])); wisp(pal, o.r || 8, Math.sin(TT * 22)); },
      u(dt) { if ((em += dt) > 0.04) { em = 0; const a = pos(this.t / T); bit('flame', a[0], a[1], a[2], 0, 0, 16, 0.26, { pal, sz: 4 }); } if (!this.fin && this.t + dt >= T) { this.fin = 1; if (o.onEnd) o.onEnd(); } } }); }
  const hexHit = (x, y, z, pal, big) => { pal = pal || PAL.hex; flash(x, y, z, big ? 80 : 50, pal, { a: 0.5 }); for (let i = 0; i < (big ? 10 : 6); i++) { const a = rnd(0, TAU); bit('flame', x + Math.cos(a) * 6, y, z + Math.sin(a) * 6, Math.cos(a) * rnd(40, 120), 0, Math.sin(a) * rnd(30, 80) + 50, rnd(0.3, 0.5), { pal, sz: rnd(5, 9) }); } ring(x, y, big ? 60 : 40, { T: 0.3, pal, lw: 5 }); C.hs = Math.max(C.hs, 0.04); };
  const soulPos = i => { const st = C.st, a = TT * 1.4 + i * TAU / 5; return [st.x - st.f * 26 + Math.cos(a) * 26, st.y + Math.sin(a) * 8, C.HP * 1.05 + Math.sin(TT * 3 + i * 1.7) * 6 + i * 4, a]; };
  Object.assign(R, {
    // ไฟวิญญาณ: a violet ghost flame swims to the target and sets a curse on it (the spiral over its head is CFX.mark 'curse')
    soulfire(o) { const x0 = o.x + o.f * 26; flash(x0, o.y, C.HP * 0.6, 44, PAL.hex, { a: 0.5 }); wispFly({ x: x0, y: o.y, tx: o.tx, ty: o.ty, r: 10, T: Math.hypot(o.tx - x0, o.ty - o.y) / 620, bend: 40, onEnd: () => { hexHit(o.tx, o.ty, 38); if (o.onEnd) o.onEnd(); } }); },
    // one tick of a curse eating at the target (o.deep = the passive สาปฝังลึก: a heavier tick)
    tick(o) { const P = o.pal || PAL.hex; add({ x: o.x, y: o.y, z: 36, T: 0.3, L: 1, d(p) { at(this); G.globalAlpha = 1 - p; G.beginPath(); G.arc(0, 0, 10 + (o.deep ? 30 : 18) * ease(p), 0, TAU); G.lineWidth = (o.deep ? 5 : 3) * (1 - p) + 1; soft(P, 8); G.strokeStyle = P.lite; G.stroke(); } }); for (let i = 0; i < (o.deep ? 4 : 2); i++) bit('flame', o.x + rnd(-12, 12), o.y, rnd(16, 50), rnd(-20, 20), 0, rnd(40, 90), 0.35, { pal: P, sz: o.deep ? 8 : 5 }); },
    // สาปอ่อนแรง: a pool of curse spreads on the ground for o.T seconds; things inside hit weaker (the page adds CFX.mark 'weak')
    weaken(o) { const T = o.T || 8, r = o.r || 120, P = PAL.hex; ring(o.tx, o.ty, r, { T: 0.4, pal: P, lw: 8 }); add({ T, L: 0, d(p) { const t = p * T, al = Math.min(1, t / 0.3, (T - t) / 0.4), X0 = SX(o.tx), Y0 = SY(o.ty); G.globalAlpha = 0.5 * al; G.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = r * (1 + 0.05 * Math.sin(a * 6 + TT * 2) + 0.03 * Math.sin(a * 11 - TT * 3)) * Math.min(1, t / 0.25); G.lineTo(X0 + Math.cos(a) * q * S, Y0 + Math.sin(a) * q * 0.5 * S); } G.closePath(); G.fillStyle = '#3a1450'; G.fill(); G.globalAlpha = 0.9 * al; G.lineWidth = 2.5 * S; soft(P, 10); G.strokeStyle = P.mid; G.stroke(); G.shadowBlur = 0; light(o.tx, o.ty, 0, r, P.glow, 0.18 * al, 0.5); },
        u(dt) { if ((this.em = (this.em || 0) + dt) > 0.12) { this.em = 0; const a = rnd(0, TAU), q = Math.sqrt(Math.random()) * r; bit('flame', o.tx + Math.cos(a) * q, o.ty + Math.sin(a) * q * 0.5, 2, 0, 0, rnd(30, 70), 0.6, { pal: P, sz: rnd(4, 7) }); } } }); },
    // ตุ๊กตาสาป: a little cloth doll hangs over the target on a thread for o.T seconds; dollPulse = the hurt it takes jumps to the ones round it
    doll(o) { const T = o.T || 8, P = PAL.hex, ref = o.ref; hexHit(ref.x, ref.y, 60); add({ T, L: 1, d(p) { const t = p * T, al = Math.min(1, t / 0.2, (T - t) / 0.3), sw = Math.sin(TT * 3) * 0.2, k = 1 + 0.3 * Math.max(0, 1 - (TT - (ref.dollT || -9)) / 0.2); G.translate(SX(ref.x + (ref.ox || 0)), SY(ref.y) - 122 * S); G.scale(S, S); G.globalAlpha = al; G.beginPath(); G.moveTo(0, 14); G.lineTo(0, 34); G.lineWidth = 1.5; G.strokeStyle = P.lite; G.stroke(); G.rotate(sw); G.scale(k, k); G.lineJoin = 'round'; G.lineCap = 'round';
          G.beginPath(); G.moveTo(-9, 0); G.lineTo(9, 0); G.moveTo(-5, 14); G.lineTo(0, 4); G.lineTo(5, 14); G.lineWidth = 8; G.strokeStyle = P.ink; G.stroke(); G.lineWidth = 4.5; G.strokeStyle = '#f0dcc0'; G.stroke(); G.beginPath(); G.ellipse(0, 1, 5, 7, 0, 0, TAU); soft(P, 8); inkFill(P.ink, '#f0dcc0', 3); G.shadowBlur = 0; G.beginPath(); G.arc(0, -11, 7, 0, TAU); inkFill(P.ink, '#f0dcc0', 3);
          G.lineWidth = 1.4; G.strokeStyle = '#7a3aa0'; G.beginPath(); G.moveTo(-4, -13); G.lineTo(-1, -10); G.moveTo(-1, -13); G.lineTo(-4, -10); G.moveTo(1, -13); G.lineTo(4, -10); G.moveTo(4, -13); G.lineTo(1, -10); G.moveTo(-3, 0); G.lineTo(3, 3); G.moveTo(3, 0); G.lineTo(-3, 3); G.stroke(); } }); },
    dollPulse(o) { const ref = o.ref; ref.dollT = TT; for (const t of o.to || []) wispFly({ x: ref.x, y: ref.y, z: 110, tx: t.x, ty: t.y, r: 5, T: 0.25, bend: rnd(-30, 30), onEnd: () => { hexHit(t.x, t.y, 38); if (o.onHit) o.onHit(t); } }); },
    // พันธะเลือด: blood leaves his body, hangs a moment, and comes back into his hands as power (CFX.st.pact while it lasts)
    pact(o) { const P = PAL.crimson; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; add({ T: 0.55, delay: i * 0.02, L: 1, d(p) { const out = p < 0.5 ? ease(p / 0.5) : 1 - ease((p - 0.5) / 0.5), x = o.x + Math.cos(a + p * 2) * 54 * out, z = C.HP * 0.55 + Math.sin(a + p * 2) * 44 * out; light(x, o.y, z, 16, P.glow, 0.5); G.translate(SX(x), SY(o.y) - z * S); G.scale(S, S); G.beginPath(); G.moveTo(0, -8); G.quadraticCurveTo(6, 1, 0, 5); G.quadraticCurveTo(-6, 1, 0, -8); soft(P, 6); inkFill(P.ink, P.mid, 2.5); } }); } flash(o.x, o.y, C.HP * 0.55, C.HP * 1.2, P, { T: 0.35, a: 0.55, delay: 0.5 }); ring(o.x, o.y, 70, { T: 0.3, delay: 0.5, pal: P, lw: 6 }); },
    // กระหายเลือด: a curse tick sends a drop of life back to him
    leech(o) { wispFly({ x: o.tx, y: o.ty, z: 40, tx: C.st.x, ty: C.st.y, tz: C.HP * 0.6, pal: PAL.crimson, r: 5, T: 0.35, ease: 1, onEnd: () => { const st = C.st; flash(st.x, st.y, C.HP * 0.6, 40, PAL.heal, { a: 0.5 }); add({ x: st.x, y: st.y, z: C.HP * 1.1, T: 0.5, L: 1, d(p) { this.z = C.HP * 1.1 + p * 22; at(this); G.globalAlpha = Math.sin(Math.PI * p); G.beginPath(); G.rect(-2.5, -7, 5, 14); G.rect(-7, -2.5, 14, 5); soft(PAL.heal, 8); inkFill(PAL.heal.ink, PAL.heal.hi, 2.5); } }); } }); },
    // เก็บวิญญาณ: something dies near him and its soul rises and drifts over to join the ones that follow him (CFX.st.souls)
    soulRise(o) { const P = PAL.soul; flash(o.tx, o.ty, 30, 50, P, { a: 0.45 }); add({ T: 0.5, L: 1, d(p) { const z = 20 + 60 * ease(p); light(o.tx, o.ty, z, 26, P.glow, 0.4); G.translate(SX(o.tx), SY(o.ty) - z * S); G.scale(S, S); G.rotate(-Math.PI / 2); G.globalAlpha = Math.min(1, p * 4); wisp(P, 8, Math.sin(TT * 14)); } }); wispFly({ x: o.tx, y: o.ty, z: 80, tx: C.st.x - C.st.f * 26, ty: C.st.y, tz: C.HP * 1.1, pal: P, r: 8, T: 0.45, delay: 0.5, bend: 30, onEnd: o.onEnd }); },
    // ปลดปล่อยวิญญาณ: every soul he carries shoots off after an enemy by itself (o.to = [{x, y}] one per soul, o.onHit(target))
    soulsGo(o) { const P = PAL.soul, n = (o.to || []).length; flash(C.st.x, C.st.y, C.HP * 1.1, 70, P, { a: 0.5 }); (o.to || []).forEach((t, i) => { const s0 = soulPos(i); wispFly({ x: s0[0], y: s0[1], z: s0[2], tx: t.x, ty: t.y, pal: P, r: 9, T: 0.42, delay: i * 0.09, bend: (i % 2 ? 1 : -1) * rnd(50, 110), ease: 1, onEnd: () => { hexHit(t.x, t.y, 38, P, 1); if (o.onHit) o.onHit(t); } }); }); }
  });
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
      if (st.rage) bit('streak', st.x + rnd(-18, 18), st.y + rnd(-4, 4), rnd(8, C.HP * 0.9), rnd(-14, 14), 0, rnd(90, 170), 0.3, { pal: PAL.rage, sz: 4, bend: rnd(-3, 3) });
      if (st.blood > 0.15 && Math.random() < st.blood) bit('streak', st.x + rnd(-20, 20), st.y + rnd(-4, 4), rnd(C.HP * 0.2, C.HP * 0.9), rnd(-10, 10), 0, rnd(70, 110 + st.blood * 90), 0.32, { pal: PAL.rage, sz: 2.5 + st.blood * 2.5, bend: rnd(-3, 3) });
      if (st.regen && Math.random() < 0.5) { const x = st.x + rnd(-20, 20), z = rnd(C.HP * 0.3, C.HP * 0.9); add({ x, y: st.y, z, T: 0.6, L: 1, d(p) { this.z = z + p * 26; at(this); G.globalAlpha = Math.sin(Math.PI * p); G.beginPath(); G.rect(-2, -6, 4, 12); G.rect(-6, -2, 12, 4); soft(PAL.heal, 8); inkFill(PAL.heal.ink, PAL.heal.hi, 2.5); } }); }
      if (st.cloak && Math.random() < 0.5) bit('dust', st.x + rnd(-18, 18), st.y, rnd(2, 20), rnd(-10, 10), 0, rnd(20, 50), 0.5, { pal: PAL.shade, sz: rnd(5, 8) });
      if (st.venom) bit('bubble', st.x + st.f * rnd(14, 26), st.y, C.HP * 0.5, rnd(-8, 8), 0, -rnd(20, 60), 0.4, { pal: PAL.venom, sz: rnd(2.5, 4.5), g: 300 });
      if (st.ready) bit('streak', st.x + st.f * rnd(12, 24), st.y, C.HP * 0.5 + rnd(-8, 8), rnd(-12, 12), 0, rnd(80, 150), 0.22, { pal: PAL.crimson, sz: 3 });
      if (st.chiflow) { const a = rnd(0, TAU), r = rnd(50, 80); bit('streak', st.x + Math.cos(a) * r, st.y, C.HP * 0.55 + Math.sin(a) * r * 0.7, -Math.cos(a) * 190, 0, -Math.sin(a) * 135, 0.26, { pal: PAL.chi, sz: 3 }); }
      if (st.fist) bit('streak', st.x + st.f * rnd(12, 24), st.y, C.HP * 0.5 + rnd(-8, 8), rnd(-12, 12), 0, rnd(80, 150), 0.22, { pal: PAL.gold, sz: 3 });
      if (st.swift) { bit('dust', st.x - st.f * 8, st.y + rnd(-3, 3), 2, -st.f * 30, 0, 16, 0.28, { sz: 5, L: 0 }); bit('streak', st.x - st.f * rnd(4, 14), st.y, rnd(4, 26), -st.f * rnd(120, 200), 0, 0, 0.18, { pal: PAL.sun, sz: 3 }); }
      if (st.charged) { const a = rnd(0, TAU), r = rnd(14, 30), x = st.x + Math.cos(a) * r, z = C.HP * 0.5 + Math.sin(a) * r * 1.3; bolt([[x, st.y, z], [x + rnd(-22, 22), st.y, z + rnd(-22, 22)]], { T: 0.12, w: 2.5 }); }
      if (st.frost && Math.random() < 0.4) bit('shard', st.x + rnd(-26, 26), st.y, rnd(C.HP * 0.3, C.HP), 0, 0, -rnd(10, 40), 0.5, { pal: PAL.ice, sz: 3, vr: 2 });
      if (st.pact) { bit('streak', st.x + rnd(-18, 18), st.y + rnd(-4, 4), rnd(8, C.HP * 0.9), rnd(-14, 14), 0, rnd(90, 170), 0.3, { pal: PAL.crimson, sz: 4, bend: rnd(-3, 3) }); if (Math.random() < 0.3) bit('bubble', st.x + st.f * rnd(10, 24), st.y, C.HP * 0.5, 0, 0, -30, 0.4, { pal: PAL.crimson, sz: 3, g: 300 }); }
      if (st.full && Math.random() < 0.6) bit('star', st.x + rnd(-22, 22), st.y, rnd(C.HP * 0.3, C.HP), 0, 0, rnd(30, 60), 0.4, { pal: PAL.gold, sz: rnd(4, 7) }); }
    if (st.combo !== cPrev) { if (st.combo > cPrev) cPop = 0; cPrev = st.combo; } cPop += dt;
  };
  C.draw = function (g, X, Y, s, layer, HP) {
    G = g; SX = X; SY = Y; S = s; if (HP) C.HP = HP; const st = C.st;
    for (const b of bits) if (b.t >= 0 && b.L === layer) drawBit(b);
    for (const p of parts) { if (p.t < 0 || (p.L !== 2 && p.L !== layer)) continue; g.save(); p.d(p.t / p.T, layer); g.restore(); }
    if (!layer && (st.rage || st.blood > 0.15)) light(st.x, st.y, C.HP * 0.5, C.HP * (0.75 + 0.08 * Math.sin(TT * (st.blood > 0.5 ? 9 : 5))), PAL.rage.glow, st.rage ? 0.26 : 0.26 * st.blood);
    if (!layer && (st.venom || st.ready)) light(st.x + st.f * 20, st.y, C.HP * 0.5, 30, st.ready ? PAL.crimson.glow : PAL.venom.glow, 0.3);
    for (let i = 0; i < (st.chi || 0); i++) { const a = TT * 2.6 + i * TAU / 5; if ((Math.sin(a) < 0 ? 0 : 1) !== layer) continue; orbAt(st.x + Math.cos(a) * 36, st.y, C.HP * 0.6 + Math.sin(a) * 12 + Math.sin(TT * 4 + i) * 2, st.chiflow ? 6 : 5, PAL.chi); }
    for (let i = 0; i < (st.plates || 0); i++) { const a = TT * 1.1 + i * TAU / st.plates; if ((Math.sin(a) < 0 ? 0 : 1) !== layer) continue; g.save(); g.translate(X(st.x) + Math.cos(a) * 28 * s, Y(st.y) - (C.HP * 0.5 - Math.sin(a) * 9) * s); g.scale(s * (0.4 + 0.6 * Math.abs(Math.sin(a))), s); g.globalAlpha = 0.85; star(3, 12, 12 * 0.87, 0.52); soft(PAL.gold, 8); inkFill(PAL.gold.ink, PAL.gold.lite, 2.5); g.restore(); }
    if (!layer && (st.plates || st.fist)) light(st.x, st.y, C.HP * 0.5, C.HP * 0.75, PAL.gold.glow, 0.2);
    if (st.calm) for (let i = 0; i < 2; i++) { const a = TT * 2 + i * Math.PI; if ((Math.sin(a) < 0 ? 0 : 1) !== layer) continue; g.save(); g.translate(X(st.x) + Math.cos(a) * 22 * s, Y(st.y) - (C.HP * 0.98 + Math.sin(a) * 5) * s); g.scale(s, s); star(4, 6, 2, TT * 2); soft(PAL.sun, 6); inkFill(PAL.sun.ink, PAL.sun.hi, 2.5); g.restore(); }
    if (layer && st.split) for (let i = -1; i <= 1; i++) { g.save(); g.translate(X(st.x + st.f * 30), Y(st.y) - (C.HP * 0.58 - i * 11 + Math.sin(TT * 5 + i) * 1.5) * s); g.scale(st.f * s, s); g.rotate(i * 0.3); g.beginPath(); g.moveTo(8, 0); g.lineTo(-3, -4); g.lineTo(0, 0); g.lineTo(-3, 4); g.closePath(); soft(PAL.sun, 6); inkFill(PAL.sun.ink, PAL.sun.hi, 2); g.restore(); }
    if (layer && st.hawk && TT > hawkBusy) { const h = hawkPos(); light(h[0], h[1], h[2], 30, PAL.hunt.glow, 0.25); g.save(); g.translate(X(h[0]), Y(h[1]) - h[2] * s); g.scale(h[3] * s, s); bird(TT * 9, PAL.hunt, 1); g.restore(); g.globalAlpha = 0.18; g.fillStyle = '#20301a'; g.beginPath(); g.ellipse(X(h[0]), Y(h[1]), 12 * s, 4 * s, 0, 0, TAU); g.fill(); g.globalAlpha = 1; }
    if (st.frost) { const P = PAL.ice, rx = 36 * s, ry = C.HP * 0.62 * s, cx = X(st.x), cy = Y(st.y) - C.HP * 0.52 * s; if (!layer) light(st.x, st.y, C.HP * 0.5, C.HP * 0.9, P.glow, 0.2); else { g.save(); g.globalAlpha = 0.22 + 0.05 * Math.sin(TT * 3); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.fillStyle = P.mid; g.fill(); g.globalAlpha = 0.9; g.lineWidth = 2.5 * s; soft(P, 10); g.strokeStyle = P.lite; g.stroke(); g.shadowBlur = 0; g.lineWidth = 1.5 * s; g.globalAlpha = 0.6; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + TT * 0.4; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); g.lineTo(cx + Math.cos(a + 0.5) * rx * 0.55, cy + Math.sin(a + 0.5) * ry * 0.55); g.lineTo(cx + Math.cos(a + 1.26) * rx, cy + Math.sin(a + 1.26) * ry); g.stroke(); } g.restore(); } }
    if (!layer && st.pact) light(st.x, st.y, C.HP * 0.5, C.HP * 0.8, PAL.crimson.glow, 0.24 + 0.05 * Math.sin(TT * 7));
    if (layer) for (let i = 0; i < (st.souls || 0); i++) { const p = soulPos(i); light(p[0], p[1], p[2], 22, PAL.soul.glow, 0.3); g.save(); g.translate(X(p[0]), Y(p[1]) - p[2] * s); g.scale(s, s); g.rotate(-Math.PI / 2 + Math.sin(TT * 2 + i) * 0.3); wisp(PAL.soul, 7, Math.sin(TT * 9 + i)); g.restore(); }
    if (st.thorn) for (let i = 0; i < 8; i++) { const a = TT * 1.6 + i * TAU / 8; if ((Math.sin(a) < 0 ? 0 : 1) !== layer) continue; g.save(); g.translate(X(st.x) + Math.cos(a) * 34 * s, Y(st.y) - (C.HP * 0.45 - Math.sin(a) * 12) * s); g.scale(s, s); g.rotate(Math.cos(a) * 0.9); const hh = 15 + 3 * Math.sin(TT * 7 + i); g.beginPath(); g.moveTo(-5, 6); g.lineTo(0, -hh); g.lineTo(5, 6); g.closePath(); soft(PAL.thorn, 8); inkFill(PAL.thorn.ink, PAL.thorn.lite, 2.5); g.restore(); }
    if (!layer && st.regen) light(st.x, st.y, C.HP * 0.5, C.HP * 0.7, PAL.heal.glow, 0.16 + 0.06 * Math.sin(TT * 4));
    if (st.wind) { const n = (st.windN % 3) + 1; for (let i = 0; i < n; i++) { const a = TT * 5.2 + i * TAU / 3; if ((Math.sin(a - 0.5) < 0 ? 0 : 1) !== layer) continue; g.save(); g.translate(X(st.x), Y(st.y) - C.HP * 0.52 * s); g.scale(s, s * 0.4); cres3(40, a - 1.15, a, 11, PAL.wind); g.restore(); } }
    if (layer && st.combo > 0) {   // combo counter above the head: pops on every gain, gold when full
      const pal = st.full ? PAL.gold : PAL.steel, k = 1 + 0.45 * Math.max(0, 1 - cPop / 0.14); g.save(); g.translate(X(st.x), Y(st.y) - C.HP * 1.36 * s); g.scale(s, s); g.textAlign = 'center'; g.lineJoin = 'round';
      g.font = '900 12px system-ui,"Noto Sans Thai",sans-serif'; g.lineWidth = 4; g.strokeStyle = st.full ? '#7a4310' : '#5a3a22'; g.strokeText('คอมโบ', 0, -19); g.fillStyle = pal.lite; g.fillText('คอมโบ', 0, -19);
      g.scale(k, k); g.rotate(-0.06); g.font = '900 26px system-ui,sans-serif'; g.lineWidth = 6; g.strokeText(st.combo, 0, 9); g.fillStyle = st.full ? PAL.gold.lite : '#fff'; g.fillText(st.combo, 0, 9); g.restore(); }
  };
  C.clear = () => { parts.length = 0; bits.length = 0; C.hs = 0; };
  window.CFX = C;
})();
