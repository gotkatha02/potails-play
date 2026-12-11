// fx3.js: skill effects round 3 (owner 2026-12-09: all old effects reset; light effects = code, objects = generated pictures).
// window.FX3 = { has(id), play(id, o), hit(x, y, z, o), step(dt), draw(g, X, Y, s, layer), busy() }
// o: x, y = feet in world px, f = facing (1 / -1), tx / ty = target. Hero ≈ 82 world px tall. No shadowBlur (slow on phones).
(function () {
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const eo = t => 1 - Math.pow(1 - cl(t), 3);
  // cached soft light sprite per colour (white core → colour → clear)
  const GL = {};
  const glow = c => { if (GL[c]) return GL[c]; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, c); gr.addColorStop(0.55, c + '55'); gr.addColorStop(1, c + '00'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return GL[c] = cv; };
  // palettes: [glow, core, dark underlay]
  const P = { bat: ['#ffb341', '#fff6dc', '#5a2c06'], hot: ['#ff6a2a', '#fff1d0', '#5c1404'], sky: ['#55c8ff', '#f2fbff', '#0c3a62'], arw: ['#ffd56a', '#fffbe8', '#4a2a08'], psn: ['#9be04a', '#f4ffe0', '#22400a'], mark: ['#ff4f63', '#fff0f2', '#5a0a14'] };

  const FX = [], PT = []; let V = null;
  const SX = x => V.X(x), SY = (y, h) => V.Y(y) - (h || 0) * V.s;
  const add = (T, L, d, delay) => FX.push({ t: -(delay || 0), T, L, d });   // L 0 = ground, 1 = above, 2 = both

  // ---- light particles: spark streaks, glow dots, embers ----
  function part(k, x, y, h, vx, vy, vh, T, c, sz) { if (PT.length < 240) PT.push({ k, x, y, h, vx, vy, vh, T, t: 0, c, sz }); }
  function sparks(x, y, h, n, c, sp, f) { for (let i = 0; i < n; i++) { const a = f ? (f > 0 ? 0 : Math.PI) + rnd(-0.9, 0.9) : rnd(0, TAU), v = sp * rnd(0.45, 1); part('spark', x, y, h, Math.cos(a) * v, rnd(-40, 40), Math.sin(a) * v * 0.7 + rnd(0, sp * 0.4), rnd(0.18, 0.32), c, rnd(2, 3.2)); } }
  function stepParts(dt) { for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.t += dt; if (p.t >= p.T) { PT.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt; const k = Math.pow(0.04, dt); p.vx *= k; p.vy *= k; p.vh = p.vh * k - (p.k === 'ember' ? -30 : 260) * dt; if (p.h < 0) p.h = 0; } }
  function drawParts() { const g = V.g, s = V.s; g.globalCompositeOperation = 'lighter';
    for (const p of PT) { const q = p.t / p.T, x = SX(p.x), y = SY(p.y, p.h), a = 1 - q; g.globalAlpha = a;
      if (p.k === 'spark') { g.strokeStyle = p.c; g.lineCap = 'round'; g.lineWidth = p.sz * s; g.beginPath(); g.moveTo(x, y); g.lineTo(x - p.vx * 0.035 * s, y + p.vh * 0.035 * s); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = p.sz * 0.4 * s; g.stroke(); }
      else { const r = p.sz * s * (1.5 - q * 0.5); g.drawImage(glow(p.c), x - r, y - r, r * 2, r * 2); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

  // ---- shapes ----
  const light = (x, y, h, r, c, a) => { const g = V.g, R = r * V.s; g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(glow(c), SX(x) - R, SY(y, h) - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; };
  function star4(x, y, h, r, rot, a) { const g = V.g, s = V.s, X = SX(x), Y = SY(y, h); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath();
    for (let i = 0; i < 8; i++) { const an = rot + i * Math.PI / 4, rr = (i % 2 ? 0.12 : i % 4 ? 0.55 : 1) * r * s; g.lineTo(X + Math.cos(an) * rr, Y + Math.sin(an) * rr); } g.closePath(); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // swing arc of light in the plane in front of the hero: a0 → a1 radians (0 = forward, + = down), squashed by sy, centred hz above the feet
  function arc(o, p) {
    const g = V.g, s = V.s, f = o.f, n = 28, head = eo(p / 0.42), tail = cl((p - 0.18) / 0.8), fade = p > 0.55 ? 1 - (p - 0.55) / 0.45 : 1; if (head <= tail + 0.01) return;
    const cx = o.x + f * (o.ox || 0), r = o.r, sy = o.sy || 0.8, tl = o.tilt || 0, c = o.c;
    const pt = (a, rr) => { const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * sy; return [SX(cx + f * (lx * Math.cos(tl) - ly * Math.sin(tl))), SY(o.y, o.hz) + (lx * Math.sin(tl) + ly * Math.cos(tl)) * s]; };
    const band = (wk, al, col, op) => { g.globalCompositeOperation = op; g.globalAlpha = al * fade; g.fillStyle = col; g.beginPath(); const inn = [];
      for (let i = 0; i <= n; i++) { const u = i / n, a = o.a0 + (o.a1 - o.a0) * (tail + (head - tail) * u), w = o.w * wk * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.08)), 0.6) + 0.4, q = pt(a, r + w * 0.35); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); inn.push(pt(a, r - w * 0.65)); }
      for (let i = inn.length - 1; i >= 0; i--) g.lineTo(inn[i][0], inn[i][1]); g.closePath(); g.fill(); };
    band(1.15, 0.45, c[2], 'source-over');          // dark underlay: the light reads on bright grass and sand
    band(2.2, 0.18, c[0], 'lighter'); band(1.35, 0.42, c[0], 'lighter'); band(0.75, 0.9, c[0], 'lighter'); band(0.3, 1, c[1], 'lighter');
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const hp = pt(o.a0 + (o.a1 - o.a0) * head, r); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.85 * fade; const R = o.w * 1.8 * s; g.drawImage(glow(c[0]), hp[0] - R, hp[1] - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  // flat glowing ring on the ground
  function ring(x, y, r, lw, a, c) { const g = V.g, s = V.s; g.globalCompositeOperation = 'lighter';
    for (const [k, aa, cc] of [[3.2, 0.16, c[0]], [1.6, 0.45, c[0]], [0.55, 0.9, c[1]]]) { g.globalAlpha = a * aa; g.strokeStyle = cc; g.lineWidth = lw * k * s; g.beginPath(); g.ellipse(SX(x), SY(y), r * s, r * 0.62 * s, 0, 0, TAU); g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  // bright line (streak) between two world points
  function streak(x0, y0, h0, x1, y1, h1, w, c, a) { const g = V.g, s = V.s; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [k, aa, cc] of [[3, 0.18, c[0]], [1.4, 0.5, c[0]], [0.45, 1, c[1]]]) { g.globalAlpha = a * aa; g.strokeStyle = cc; g.lineWidth = w * k * s; g.beginPath(); g.moveTo(SX(x0), SY(y0, h0)); g.lineTo(SX(x1), SY(y1, h1)); g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

  // impact of light: white-hot bloom + 4-point glint + burst ring + sparks
  function impact(x, y, h, k, c, f, glint) {
    add(0.32, 1, p => { const q = 1 - p; light(x, y, h, 46 * k * (1 + p * 0.8), c[0], 0.65 * q); light(x, y, h, 20 * k * (1 + p), '#ffffff', 0.9 * q * q);
      const g = V.g, s = V.s; g.globalCompositeOperation = 'lighter'; g.strokeStyle = c[0]; g.globalAlpha = 0.8 * q; g.lineWidth = 3 * s * q + 0.5; g.beginPath(); g.arc(SX(x), SY(y, h), (14 + 44 * eo(p)) * k * s, 0, TAU); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (glint) star4(x, y, h, 54 * k * (1 - p * 0.5), 0.2 + p * 0.6, q); });
    sparks(x, y, h, Math.round(6 * k), c[0], 330 * k, f);
  }

  // ---- painted effects (owner 2026-12-09: 'version with generated pictures'): 4-frame strips in fxpic3/, black ones drawn additive
  const PIC = (() => { try { return new URLSearchParams(location.search).get('fxpic') !== '0'; } catch (e) { return true; } })();
  const SH = { hr_swing: [393, 256, 1], hr_impact: [257, 256, 1], hr_trail: [488, 160, 1], hr_ring: [460, 200, 1], hr_crash: [280, 256, 0], bb_ball: [193, 128, 0], bb_throw: [323, 200, 1], bb_spin: [432, 200, 1], bb_liner: [386, 160, 1], bb_curve: [358, 200, 1], bb_boom: [280, 256, 1], bb_fireball: [292, 160, 1], bb_mitt: [201, 200, 0], bb_shout: [297, 220, 1], sw_slash: [254, 200, 1], sw_cut: [241, 200, 1], sw_dash: [354, 140, 1], sw_blood: [246, 200, 1], sw_sweep: [412, 160, 1], sw_counter: [246, 220, 1], sw_crack: [333, 200, 0], sw_wave: [229, 200, 1], sw_spin: [313, 160, 1], sw_flow: [199, 256, 1], sw_wind: [231, 200, 1], flag_club: [201, 300, 0], pp_poof: [242, 220, 1], pp_string: [285, 120, 1], pp_web: [299, 140, 1], pp_hit: [231, 160, 1], pp_bind: [215, 180, 1], pp_spot: [252, 300, 1], pp_cross: [180, 240, 0], pp_smash: [230, 220, 0], pp_curtain: [289, 260, 0], sk_trail: [375, 120, 1], sk_slam: [356, 140, 1], sk_speed: [291, 200, 1], sk_spin: [311, 160, 1], sk_star: [224, 200, 1], sk_finale: [263, 260, 1], sk_hit: [276, 160, 1], sk_board: [215, 200, 0], tri_slash: [360, 360, 1], tri_mark: [360, 360, 1], tri_hit: [360, 360, 1], sw_slash_g: [254, 200, 1], hr_impact_g: [257, 256, 1], sk_rail: [338, 140, 0], sk_ramp: [389, 240, 0], ar_arrow: [335, 96, 0] }, IM = {};
  const img = n => { let i = IM[n]; if (!i) { i = IM[n] = new Image(); i.src = 'fxpic3/' + n + '.webp'; } return i.complete && i.naturalWidth ? i : null; };
  if (typeof Image !== 'undefined') for (const n in SH) img(n);
  // frame by progress p (0..1), centred at world (x, y, height h), wh = world height, ww = world width (default keeps aspect), rot, flip, alpha
  function pic(n, p, x, y, h, wh, o) { o = o || {}; const im = img(n); if (!im) return false; const [W, H, add] = SH[n], fr = Math.min(3, Math.floor(p * 4)), g = V.g, s = V.s;
    const dh = wh * s, dw = (o.ww || wh * W / H) * s; g.save(); g.translate(SX(x), SY(y, h)); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.sy) g.scale(1, o.sy);
    g.globalCompositeOperation = add ? 'lighter' : 'source-over'; g.globalAlpha = o.a == null ? 1 : o.a; g.drawImage(im, fr * W, 0, W, H, -dw * (o.ax == null ? 0.5 : o.ax), -dh / 2, dw, dh); g.restore(); return true; }
  const P2 = {
    homerun: o => { add(0.3, 1, p => pic('hr_swing', p, o.x + o.f * 58, o.y, 56, 170, { flip: o.f < 0 }), 0.06); },
    homerunHit: o => { add(0.34, 1, p => pic('hr_impact', p, o.tx, o.ty, 46, 190, { flip: o.f < 0 })); add(0.45, 0, p => pic('hr_ring', p, o.tx, o.ty, 0, 230, { a: 0.9 })); },
    fly: o => { const m = o.ref, x0 = m.x, y0 = m.y, T = o.T || 0.5; add(T, 1, p => { const L = Math.abs(m.x - x0); if (L < 20) return; pic('hr_trail', p, m.x, m.y, 40, 80, { ww: L + 40, ax: 1, flip: m.x < x0 }); }); },
    crash: o => { add(0.42, 1, p => pic('hr_crash', p, o.tx, o.ty, 44, 130)); },
    // ขว้างลูกเร็ว: flash at the hand, then the ball (o.ref = the game's ball {x, y, f, gone}) spins along until it is gone
    pitch: o => { add(0.28, 1, p => pic('bb_throw', p, o.x + o.f * 30, o.y, 52, 110, { ax: 0.12, flip: o.f < 0 })); },
    ball: o => { const b = o.ref; let t = 0; add(9, 1, (p, L) => { if (b.gone) return -1; t += 1 / 60; pic('hr_trail', 0.4, b.x - b.f * 8, b.y, 44, 34, { ww: 130, ax: 1, flip: b.f < 0, a: 0.8 }); pic('bb_ball', (t * 14) % 1, b.x, b.y, 44, 42, { ax: 0.66, flip: b.f < 0 }); light(b.x, b.y, 44, 26, '#ffb341', 0.35); }); },
    // baseball positions
    swing: o => { add(0.36, 1, p => pic('bb_spin', p, o.x, o.y, 30, 150, { ww: 2 * (o.r || 170) })); },
    liner: o => { const L = o.L || 600; add(0.34, 1, p => pic('bb_liner', p, o.x + o.f * 20, o.y, 44, 120, { ww: L, ax: 0, flip: o.f < 0 })); },
    curve: o => { add(0.3, 1, p => pic('bb_curve', p, o.x, o.y, 44, 110, { flip: o.f < 0 })); },
    fireball: o => { const b = o.ref; let t = 0; add(9, 1, () => { if (b.gone) return -1; t += 1 / 60; pic('bb_fireball', (t * 10) % 1, b.x, b.y, 44, 70, { ax: 0.84, flip: b.f < 0 }); }); },
    boom: o => { add(0.55, 1, p => pic('bb_boom', p, o.tx, o.ty, 50, 2.2 * (o.r || 120))); },
    mitt: o => { const T = o.T || 1.5; add(T, 1, p => { const tt = p * T, c = o.st(); pic('bb_mitt', c ? Math.min(0.99, 0.25 + (tt - c) * 2.5) : 0, hero().x + hero().f * 46, hero().y, 50, 54, { a: Math.min(1, tt * 8, (T - tt) * 6) }); }); },
    shout: o => { add(0.5, 1, p => pic('bb_shout', p, o.x, o.y, 64, 150)); add(0.5, 0, p => ring(o.x, o.y, 60 + 300 * eo(p), 2.4, 1 - p, P.hot)); },
    // ---- sword club (owner's 11 sheets 2026-12-10); sy -1 = the same slash swung the other way
    tri1: o => { add(0.18, 1, p => pic('sw_slash', p, o.x + o.f * 62, o.y, 50, 120, { flip: o.f < 0 })); },
    tri2: o => { add(0.18, 1, p => pic('sw_slash', p, o.x + o.f * 62, o.y, 50, 120, { flip: o.f < 0, sy: -1 })); },
    tri3: o => { add(0.24, 1, p => pic('sw_slash', p, o.x + o.f * 70, o.y, 52, 160, { flip: o.f < 0 })); },
    dbl: o => { add(0.18, 1, p => pic('sw_slash', p, o.x + o.f * 62, o.y, 50, 125, { flip: o.f < 0 })); add(0.18, 1, p => pic('sw_slash', p, o.x + o.f * 62, o.y, 50, 125, { flip: o.f < 0, sy: -1 }), 0.2); },
    dash: o => { const L = Math.abs(o.tx - o.x) + 120; add(0.3, 1, p => pic('sw_dash', p, o.x - o.f * 40, o.y, 44, 90, { ww: L, ax: 0, flip: o.f < 0 })); },
    lacer: o => { add(0.2, 1, p => pic('sw_blood', p, o.x + o.f * 64, o.y, 50, 130, { flip: o.f < 0, sy: -1 })); add(0.2, 1, p => pic('sw_blood', p, o.x + o.f * 64, o.y, 50, 130, { flip: o.f < 0 }), 0.22); },
    reave: o => { const r = o.r || 150; add(0.3, 0, p => pic('sw_sweep', p, o.x + o.f * r * 0.15, o.y, 18, r * 0.8, { ww: 2 * r, flip: o.f < 0 })); },
    shcrush: o => { add(0.5, 0, p => pic('sw_crack', p, o.x + o.f * 95, o.y, 0, 120)); },
    ripo: o => { add(0.24, 1, p => pic('sw_counter', p, o.x + o.f * 70, o.y, 52, 140)); },
    cleave: o => { add(0.22, 1, p => pic('sw_slash', p, o.x + o.f * 80, o.y, 60, 170, { flip: o.f < 0, rot: o.f * 0.9 })); add(0.55, 0, p => pic('sw_crack', p, o.x + o.f * 105, o.y, 0, o.combo ? 170 : 135), 0.08); },
    spin: o => { add(0.32, 0, p => pic('sw_spin', p, o.x, o.y, 26, 200, { ww: 2 * (o.r || 170) })); },
    wave: o => { const w = o.ref; let t = 0; add(9, 1, () => { if (w.gone) return -1; t += 1 / 60; pic('sw_wave', (t * 12) % 1, w.x, w.y, 50, 110 * (w.size || 1), { ax: 0.75, flip: w.f < 0 }); }); },
    cleaveUp: o => { add(0.36, 1, p => { const h = hero(); pic('sw_flow', p, h.x, h.y, 60, 130, { a: 0.6 * (1 - p * 0.4) }); }); },
    waveCast: o => { add(0.16, 1, p => pic('sw_slash', p, o.x + o.f * 55, o.y, 52, 105, { flip: o.f < 0, sy: -1 })); },
    windWave: o => { add(0.3, 1, p => pic('sw_wind', p, o.x + o.f * 40, o.y, 46, 100, { ww: 130, flip: o.f < 0, a: 0.7 })); },
    third: o => { add(0.3, 1, p => pic(window.FX3.hitPic || 'sw_cut', p, o.x, o.y, 44, 165)); },
    flow: o => { const T = o.T || 10; add(T, 1, p => { if (o.on && !o.on()) return -1; const tt = p * T, h = hero(); pic('sw_flow', (tt * 5) % 1, h.x, h.y, 64, 150, { a: 0.55 * Math.min(1, tt * 4, (T - tt) * 2) }); }); },
    wind: o => { const T = o.T || 15; add(T, 1, p => { if (o.on && !o.on()) return -1; const tt = p * T, h = hero(); pic('sw_wind', (tt * 6) % 1, h.x, h.y, 48, 120, { ww: 160, a: 0.6 * Math.min(1, tt * 4, (T - tt) * 2) }); }); },
    banner: o => { const T = o.T || 10, bx = o.x + o.f * 40, by = o.y - 2; add(T, 0, p => { const tt = p * T; ring(bx, by, o.r || 300, 1.6, 0.25 * Math.min(1, tt * 3, (T - tt) * 2), P.hot); }); add(T, 1, p => { const tt = p * T; pic('flag_club', (tt * 3) % 1, bx, by, 60, 120, { a: Math.min(1, tt * 6, (T - tt) * 3) }); }); },
    cry: o => { add(0.5, 1, p => pic('bb_shout', p, o.x, o.y, 64, 150)); add(0.5, 0, p => ring(o.x, o.y, 60 + (o.r || 300) * eo(p), 2.4, 1 - p, P.hot)); },
    // ---- skateboard club (owner's 10 sheets 2026-12-10)
    grind: o => { const L = Math.abs(o.tx - o.x) + 90; add(0.4, 0, p => pic('sk_trail', p, o.tx + o.f * 30, o.y, 26, 70, { ww: L, ax: 1, flip: o.f < 0 })); },
    ollie: o => { add(0.5, 1, p => { const h = hero(); pic('sk_board', (p * 4) % 1, h.x, h.y, 20 + 90 * Math.sin(Math.PI * p), 55); }); },
    skslam: o => { const r = o.r || 155; add(0.45, 0, p => pic('sk_slam', p, o.x, o.y, 0, r * 0.8, { ww: 2.2 * r })); },
    sspin: o => { const T = o.T || 3; add(T, 0, p => { if (o.on && !o.on()) return -1; const tt = p * T, h = hero(); pic('sk_spin', (tt * 5) % 1, h.x, h.y, 10, 120, { ww: 330, a: Math.min(1, tt * 5, (T - tt) * 4) }); }); },
    kflip: o => { const L = o.L || 300, x0 = o.x, f = o.f; add(0.62, 1, p => { const d = Math.sin(Math.PI * p) * L; pic('sk_board', (p * 6) % 1, x0 + f * d, o.y, 46, 58); }); },
    finale: o => { add(0.7, 1, p => pic('sk_finale', p, o.x, o.y, 70, 260)); add(0.45, 0, p => pic('sk_slam', p, o.x, o.y, 0, 170, { ww: 440 })); },
    skstar: o => { add(0.6, 1, p => { const h = hero(); pic('sk_star', p, h.x, h.y, 150 + 30 * p, o.big ? 90 : 60); }); },
    skspeed: o => { let t = 0; add(1e4, 1, () => { if (!o.on()) { o.off(); return -1; } t += 1 / 60; const h = hero(); pic('sk_speed', (t * 6) % 1, h.x, h.y, 40, 115, { ww: 160, a: 0.5 }); }); },
    srail: o => { const r = o.ref; let t = 0; add(60, 0, () => { if (r.t <= 0 && t > 0.3) { return -1; } t += 1 / 60; const fr = t < 0.2 ? 0 : r.t < 0.25 ? 0.75 : 0.25 + ((t * 2) % 1 > 0.85 ? 0.25 : 0); pic('sk_rail', fr, r.x, r.y, 22, 48, { ww: r.L + 20 }); }); },
    sramp: o => { const r = o.ref; let t = 0; add(1.75, 1, () => { t += 1 / 60; if (t < 1.2) { pic('sk_ramp', t < 0.15 ? 0 : t < 0.85 ? 0.25 : 0.5, o.tx, o.ty, 40, 82); return; } const q = (t - 1.2) / 0.55; pic('sk_ramp', 0.75, o.tx, o.ty, 40, 82, { a: 1 - q }); });
      add(0.5, 0, p => pic('sk_slam', p, o.tx, o.ty, 0, o.R * 0.8, { ww: 2.2 * o.R }), 1.2); },
    // ---- puppetry club (owner's 10 sheets 2026-12-10)
    summon: o => { add(0.5, 1, p => pic('pp_poof', p, o.x, o.y, 60, 140)); },
    pstring: o => { const L = Math.abs(o.tx - o.x) + 40; add(0.36, 1, p => pic('pp_string', p, o.x + o.f * 20, o.y, 48, 70, { ww: L, ax: 0, flip: o.f < 0 })); },
    pweb: o => { const T = o.T || 4, r = o.r || 230; add(T, 0, p => { const tt = p * T, fr = tt < 0.45 ? tt / 0.45 * 0.74 : 0.5 + ((tt * 3) % 1 > 0.5 ? 0.25 : 0); pic('pp_web', fr, o.tx, o.ty, 0, r * 0.62, { ww: 2 * r, a: Math.min(1, (T - tt) * 1.5) * (tt < 0.45 ? 1 : 0.75) }); }); },
    bind: o => { const m = o.ref; let t = 0; add(30, 1, () => { if (!(m.web > 0) || m.dead) { m._bfx = 0; return -1; } t += 1 / 60; const h = (m.d && m.d.h) || 2; pic('pp_bind', (t * 3) % 1, m.x, m.y, h * 22, h * 34, { ww: h * 46, a: 0.8 }); }); },
    puppet: o => { const m = o.ref; let t = 0; add(0.5, 1, p => pic('pp_poof', p, o.tx, o.ty, 40, 110));
      if (m) add(40, 1, () => { if (!(m.ally > 0) || m.dead) return -1; t += 1 / 60; const h = (m.d && m.d.h) || 2; pic('pp_cross', (t * 2) % 1, m.x, m.y, h * 61 + 58, 115, { a: Math.min(1, t * 4) }); }); },
    smash: o => { add(0.4, 1, p => pic('pp_smash', p, o.x + o.f * 100, o.y, 34, 160)); },
    curtain: o => { add(1.2, 1, p => pic('pp_curtain', Math.min(0.99, p * 1.05), o.tx, o.ty, 110, 220)); add(1.2, 0, p => pic('pp_spot', p, o.tx, o.ty, 140, 290, { a: 0.85 }), 0.1); },
  };
  // ---- outlined cartoon pieces for code effects (archery first). Palettes follow a support gem's element (CFX.rune) so gems can recolour them.
  const APAL = { gold: { ink: '#6b3a0a', mid: '#ffb92e', lite: '#ffe68a', hi: '#fffbe6' }, fire: { ink: '#6a1404', mid: '#ff6a1f', lite: '#ffc04a', hi: '#fff3d6' }, ice: { ink: '#0d4a7a', mid: '#58c4ff', lite: '#bfeaff', hi: '#ffffff' },
    bolt: { ink: '#4a1f9a', mid: '#a77bff', lite: '#ffe45c', hi: '#ffffff' }, poison: { ink: '#3d1556', mid: '#a24ad8', lite: '#e0a8ff', hi: '#fbeaff' }, bleed: { ink: '#4a0610', mid: '#d61f35', lite: '#ff8a8a', hi: '#fff0f0' },
    mark: { ink: '#5a0a14', mid: '#ff3b52', lite: '#ffb3bd', hi: '#ffffff' }, flask: { ink: '#2c5a0a', mid: '#8ddc3a', lite: '#d9ff9a', hi: '#ffffff' } };
  // glow palettes [glow, core, dark underlay] per element; GP() follows the support gem's element (CFX.rune), RB() its area size
  const GPAL = { steel: ['#7ad0ff', '#ffffff', '#0c3a62'], gold: ['#ffc23a', '#fff6d8', '#5a3006'], fire: ['#ff5a1e', '#fff0d0', '#5c1404'], ice: ['#4cc4ff', '#f2fbff', '#0c3a62'], bolt: ['#b98cff', '#fffbe0', '#2a1060'],
    poison: ['#b45aff', '#fbefff', '#2a0a40'], bleed: ['#ff2a40', '#fff0f0', '#4a0610'], mark: ['#ff3550', '#fff0f2', '#4a0610'], flask: ['#9cf04a', '#f6ffe6', '#1e4006'] };
  const GP = d => { const r = (window.CFX && window.CFX.rune) || null, e = r && (r.el || r.add); return GPAL[e] || GPAL[d] || GPAL.gold; };
  // glowing line with a dark underlay so it reads on bright ground
  function glowSeg(x0, y0, h0, x1, y1, h1, w, c, a) { const g = V.g, s = V.s; g.save(); g.lineCap = 'round'; g.globalAlpha = 0.3 * a; g.strokeStyle = c[2]; g.lineWidth = w * 2.2 * s; g.beginPath(); g.moveTo(SX(x0), SY(y0, h0)); g.lineTo(SX(x1), SY(y1, h1)); g.stroke(); g.restore(); streak(x0, y0, h0, x1, y1, h1, w, c, a); }
  // comet: tapered glowing body from tail to head (screen-space polygon, gradient tail → head), white core, bright head
  function comet(x0, y0, h0, x1, y1, h1, w, c, a) { const g = V.g, s = V.s, X0 = SX(x0), Y0 = SY(y0, h0), X1 = SX(x1), Y1 = SY(y1, h1), dx = X1 - X0, dy = Y1 - Y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    const body = (W, col, al, op) => { const gr = g.createLinearGradient(X0, Y0, X1, Y1); gr.addColorStop(0, col + '00'); gr.addColorStop(0.7, col + 'aa'); gr.addColorStop(1, col); g.globalCompositeOperation = op; g.globalAlpha = al * a; g.fillStyle = gr; g.beginPath(); g.moveTo(X0, Y0);
      g.quadraticCurveTo(X1 - dx * 0.25 + nx * W * s, Y1 - dy * 0.25 + ny * W * s, X1 + dx / L * W * 0.6 * s, Y1 + dy / L * W * 0.6 * s); g.quadraticCurveTo(X1 - dx * 0.25 - nx * W * s, Y1 - dy * 0.25 - ny * W * s, X0, Y0); g.fill(); };
    g.save(); body(w * 1.5, c[2], 0.35, 'source-over'); body(w * 2.4, c[0], 0.35, 'lighter'); body(w, c[0], 0.9, 'lighter'); body(w * 0.38, c[1], 1, 'lighter'); g.restore(); light(x1, y1, h1, w * 3.2, c[0], 0.8 * a); light(x1, y1, h1, w * 1.3, '#ffffff', a); }
  // ground pieces: a soft gradient glow lying on the ground, a turning dashed rim, a small crack, a dust puff
  function groundGlow(x, y, r, c, a) { if (a <= 0) return; const g = V.g, s = V.s, X = SX(x), Y = SY(y); g.save(); g.translate(X, Y); g.scale(1, 0.62); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r * s); gr.addColorStop(0, c[0] + '66'); gr.addColorStop(0.7, c[0] + '33'); gr.addColorStop(1, c[0] + '00');
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * s, 0, TAU); g.fill(); g.restore(); }
  function dashRim(x, y, r, c, a, rot) { if (a <= 0) return; const g = V.g, s = V.s, X = SX(x), Y = SY(y); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [w, col, al] of [[6, c[0], 0.25], [2.6, c[0], 0.8], [1, c[1], 1]]) { g.globalAlpha = a * al; g.strokeStyle = col; g.lineWidth = w * s; for (let i = 0; i < 12; i++) { const a0 = rot + i * TAU / 12; g.beginPath(); g.ellipse(X, Y, r * s, r * 0.62 * s, 0, a0, a0 + TAU / 12 * 0.6); g.stroke(); } } g.restore(); }
  function crack(x, y, r, seed, a) { if (a <= 0) return; const g = V.g, s = V.s, X = SX(x), Y = SY(y); g.save(); g.globalAlpha = 0.5 * a; g.strokeStyle = '#3a2410'; g.lineWidth = 1.6 * s; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { const an = seed + i * 1.7; g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(an) * r * 0.6 * s, Y + Math.sin(an) * r * 0.35 * s); g.lineTo(X + Math.cos(an + 0.4) * r * s, Y + Math.sin(an + 0.4) * r * 0.55 * s); g.stroke(); } g.restore(); }
  function dust(x, y, n, col) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 70), b = col ? 1 : 0; add(0.5, 1, p => { const g = V.g, s = V.s, px = x + Math.cos(a) * v * p, py = y + Math.sin(a) * v * p * 0.6, r = (6 + 10 * p) * s;
      g.save(); g.globalAlpha = 0.45 * (1 - p); g.fillStyle = b ? col : '#c9b48a'; g.beginPath(); g.arc(SX(px), SY(py, 4 + 12 * p), r, 0, TAU); g.fill(); g.restore(); }); } }
  const impactLater = (x, y, c, d) => { add(0.32, 1, p => { light(x, y, 10, 40 * (1 + p), c[0], 0.75 * (1 - p)); light(x, y, 10, 16 * (1 + p), '#ffffff', (1 - p) * (1 - p)); star4(x, y, 10, 40 * (1 - p * 0.5), p, 1 - p); }, d); add(0.4, 0, p => ring(x, y, 10 + 50 * eo(p), 2, 1 - p, c), d); };
  const sparksLater = (x, y, c, d) => add(0.01, 1, () => { sparks(x, y, 10, 4, c[0], 220, 0); }, d);
  const RN = () => (window.CFX && window.CFX.rune) || null, AP = () => { const r = RN(), e = r && (r.el || r.add); return APAL[e] || APAL.gold; }, RB = () => { const r = RN(); return r && r.big || 1; };
  // arrow object at world (x, y, h), heading hd (screen radians), length L: picture ar_arrow (drawn pointing right) or a drawn shaft + head + fletch
  function arrowObj(x, y, h, hd, L, pal, a) { const g = V.g, s = V.s, X = SX(x), Y = SY(y, h); g.save(); g.translate(X, Y); g.rotate(hd); if (a != null) g.globalAlpha = a;
    const im = SH.ar_arrow && img('ar_arrow'); if (im) { if (a != null) g.globalAlpha = a; const m = SH.ar_arrow, w = L * s, hh = w * m[1] / m[0], fr = Math.floor(performance.now() / 70) % 4; g.drawImage(im, fr * m[0], 0, m[0], m[1], -w, -hh / 2, w, hh); g.restore(); return; }
    const l = L * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 5 * s; g.strokeStyle = pal.ink; g.beginPath(); g.moveTo(-l, 0); g.lineTo(-l * 0.18, 0); g.stroke(); g.lineWidth = 2.4 * s; g.strokeStyle = '#d9a35e'; g.stroke();
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(-l * 0.98, 0); g.lineTo(-l * 1.1, k * 6 * s); g.lineTo(-l * 0.8, k * 5 * s); g.lineTo(-l * 0.72, 0); g.closePath(); g.lineWidth = 2 * s; g.strokeStyle = pal.ink; g.stroke(); g.fillStyle = pal.hi; g.fill(); }
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-l * 0.24, -6 * s); g.lineTo(-l * 0.19, 0); g.lineTo(-l * 0.24, 6 * s); g.closePath(); g.lineWidth = 2.2 * s; g.strokeStyle = pal.ink; g.stroke(); g.fillStyle = pal.lite; g.fill(); g.restore(); }
  function bottleObj(x, y, h, rot) { const g = V.g, s = V.s, pal = APAL.poison; g.save(); g.translate(SX(x), SY(y, h)); g.rotate(rot);
    const im = SH.ar_bottle && img('ar_bottle'); if (im) { const m = SH.ar_bottle, w = 34 * s, hh = w * m[1] / m[0]; g.drawImage(im, 0, 0, m[0], m[1], -w / 2, -hh / 2, w, hh); g.restore(); return; }
    g.lineWidth = 2.4 * s; g.strokeStyle = pal.ink; g.fillStyle = pal.mid; g.beginPath(); g.arc(0, 3 * s, 11 * s, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#e8f6ff'; g.beginPath(); g.rect(-4 * s, -14 * s, 8 * s, 8 * s); g.fill(); g.stroke(); g.fillStyle = '#a8743a'; g.beginPath(); g.rect(-4.5 * s, -18 * s, 9 * s, 5 * s); g.fill(); g.stroke();
    g.fillStyle = pal.hi; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(-4 * s, 0, 3 * s, 5 * s, 0.4, 0, TAU); g.fill(); g.restore(); }
  // spiky outlined cartoon burst: 8 points, ink outline, flat fill, hot centre
  function burst(x, y, h, r, pal, a, rot) { if (a <= 0) return; const g = V.g, s = V.s, X = SX(x), Y = SY(y, h), R = r * s; g.save(); g.globalAlpha = Math.min(1, a); g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < 16; i++) { const an = (rot || 0) + i * Math.PI / 8, rr = i % 2 ? R * 0.42 : R * (i % 4 ? 0.8 : 1); g.lineTo(X + Math.cos(an) * rr, Y + Math.sin(an) * rr * 0.85); } g.closePath();
    g.lineWidth = 3 * s; g.strokeStyle = pal.ink; g.stroke(); g.fillStyle = pal.mid; g.fill(); g.fillStyle = pal.hi; g.beginPath(); g.arc(X, Y, R * 0.28, 0, TAU); g.fill(); g.restore(); }
  function dashRing(x, y, r, pal, a) { const g = V.g, s = V.s; g.save(); g.globalAlpha = a; g.setLineDash([10 * s, 7 * s]); g.lineWidth = 4 * s; g.strokeStyle = pal.ink; g.beginPath(); g.ellipse(SX(x), SY(y), r * s, r * 0.62 * s, 0, 0, TAU); g.stroke(); g.lineWidth = 2 * s; g.strokeStyle = pal.lite; g.stroke(); g.restore(); }
  let hero = () => ({ x: 0, y: 0, f: 1 });
  const E = {
    // ---- archery club (owner 2026-12-10/11: effects = code so support gems can scale / recolour them; glowing light in the same look as the painted sword effects) ----
    // energy arrow: dark underlay, tapered glow trail, white-hot core, flare at the tip; the arrow object picture ar_arrow is drawn on top when it exists
    arrow: o => { const b = o.ref, c = GP(), K = (b.big ? 1.4 : 1) * RB(); let px = b.x, py = b.y, hd = b.f > 0 ? 0 : Math.PI, t = 0; const tr = [];
      add(9, 1, () => { if (b.gone) return -1; t += 1 / 60; const dx = b.x - px, dy = b.y - py; if (dx * dx + dy * dy > 4) hd = Math.atan2(dy * 0.7, dx); px = b.x; py = b.y;
        tr.unshift([b.x, b.y]); if (tr.length > 11) tr.pop(); const n = tr.length;
        const tl = tr[n - 1], L0 = Math.hypot(b.x - tl[0], b.y - tl[1]), Lw = (b.big ? 200 : 140) * K, k = L0 > 1 ? Lw / L0 : 0, tx = b.x - (b.x - tl[0]) * k, ty = b.y - (b.y - tl[1]) * k;
        comet(L0 > 1 ? tx : b.x - b.f * Lw, L0 > 1 ? ty : b.y, 44, b.x, b.y, 44, (b.big ? 13 : 9) * K, c, 1); star4(b.x, b.y, 44, 20 * K * (0.8 + 0.2 * Math.sin(t * 40)), t * 6, 0.9);
        if (b.big && Math.random() < 0.25) { const wx = b.x - b.f * 30; add(0.3, 1, q => { const g = V.g, ss = V.s; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7 * (1 - q); g.strokeStyle = c[0]; g.lineWidth = 2.5 * ss; g.beginPath(); g.ellipse(SX(wx), SY(b.y, 44), (6 + 6 * q) * ss, (16 + 22 * q) * ss, 0, 0, TAU); g.stroke(); g.restore(); }); }
        if (Math.random() < 0.5) part('ember', b.x, b.y + rnd(-6, 6), 44 + rnd(-6, 6), -b.f * rnd(20, 80), rnd(-20, 20), rnd(-10, 30), 0.35, c[0], rnd(2, 3.5));
        if (SH.ar_arrow && img('ar_arrow')) arrowObj(b.x, b.y, 44, hd, 64 * K, null); }); },
    abow: o => { const c = GP(); add(0.18, 1, p => { light(o.x + o.f * 36, o.y, 48, 34 * (0.6 + p), c[0], 0.8 * (1 - p)); star4(o.x + o.f * 36, o.y, 48, 30 * (1 - p * 0.5), p, 1 - p); }); },
    acharge: o => { const h = hero(), c = GP(); add(0.38, 1, p => { const x = h.x + h.f * 38; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + p * 3, r = 60 * (1 - eo(p)); streak(x + Math.cos(a) * r, h.y, 48 + Math.sin(a) * r * 0.7, x + Math.cos(a) * r * 0.5, h.y, 48 + Math.sin(a) * r * 0.35, 2.4, c, 0.9 * p); }
        light(x, h.y, 48, 14 + 30 * p, c[0], 0.9 * p); light(x, h.y, 48, 8 + 10 * p, '#ffffff', p); }); },
    // ห่าศร: glowing ring on the ground, bright arrows streak down from the upper left, each lands with a small bloom + ring
    // ห่าศร: soft glowing target area (gradient, slowly turning dashed rim); arrows dive in, stick in the ground (picture), kick up a dust puff and a little crack, then fade
    arain: o => { const z = o.ref, c = GP(), stuck = []; let acc = 0, t = 0;
      add(9, 0, () => { if (z.gone) return -1; t += 1 / 60; const live = z.t <= 0, a = live ? Math.min(1, -z.t * 4 + 0.4) * Math.min(1, (z.T + z.t) / 0.4) : 0.35 + 0.25 * Math.sin(t * 18);
        groundGlow(z.x, z.y, z.r, c, 0.5 * a); dashRim(z.x, z.y, z.r, c, a, t * 0.4);
        for (let i = stuck.length - 1; i >= 0; i--) { const s0 = stuck[i]; s0.t += 1 / 60; if (s0.t > 1.1) { stuck.splice(i, 1); continue; } const q = s0.t < 0.9 ? 1 : 1 - (s0.t - 0.9) / 0.2;
          crack(s0.x, s0.y, 16, s0.r, q * 0.6); if (SH.ar_arrow && img('ar_arrow')) arrowObj(s0.x - 8, s0.y, 12, 1.12, 42, null, q); } });
      add(9, 1, () => { if (z.gone) return -1; if (z.t > 0) return; acc += 1 / 60; if (acc < 0.04) return; acc = 0;
        const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * z.r * 0.9, x = z.x + Math.cos(an) * r, y = z.y + Math.sin(an) * r * 0.62;
        add(0.16, 1, q => { const hh = 260 * (1 - q), hx = x - 80 * (1 - q); comet(hx - 55, y, hh + 115, hx, y, hh, 7.5, c, 1); if (SH.ar_arrow && img('ar_arrow')) arrowObj(hx, y, hh, 1.12, 50, null); });
        add(0.25, 1, q => { light(x, y, 6, 36 * (0.6 + q), c[0], 0.75 * (1 - q)); star4(x, y, 8, 26 * (1 - q * 0.6), q, 1 - q); }, 0.16);
        add(0.01, 0, () => { stuck.push({ x, y, t: 0, r: Math.random() * 6 }); dust(x, y, 3); }, 0.16); }); },
    alob: o => { const h = hero(), x0 = h.x + h.f * 20, y0 = h.y, T = o.T || 0.4, c = GP('poison'); add(T, 1, p => { const x = x0 + (o.tx - x0) * p, y = y0 + (o.ty - y0) * p, hh = 60 + 130 * Math.sin(Math.PI * p);
        if (SH.ar_bottle && img('ar_bottle')) bottleObj(x, y, hh, p * 9); else { light(x, y, hh, 22, c[0], 0.9); light(x, y, hh, 9, '#ffffff', 1); }
        part('ember', x, y, hh, 0, 0, 0, 0.3, c[0], 3); }, 0.15); },
    // แอ่งพิษ: a liquid puddle lying on the ground: wobbly edge, darker rim, lighter middle, wet highlight, bubbles that swell and pop, low purple vapour
    apool: o => { const z = o.ref, c = GP('poison'), bub = []; let t = 0, acc = 0, vac = 0;
      add(0.3, 1, p => { light(z.x, z.y, 10, 70 * (0.5 + p), c[0], 0.7 * (1 - p)); star4(z.x, z.y, 12, 50 * (1 - p * 0.5), p, 1 - p); }); dust(z.x, z.y, 4, c[0]);
      add(9, 0, () => { if (z.gone) return -1; t += 1 / 60; const a = eo(Math.min(1, t / 0.3)) * Math.min(1, (z.T + z.t) / 0.6), g = V.g, s = V.s, X = SX(z.x), Y = SY(z.y), R = z.r * s * (0.35 + 0.65 * eo(Math.min(1, t / 0.35)));
        const edge = (k, ph) => { g.beginPath(); for (let i = 0; i <= 48; i++) { const an = i / 48 * TAU, w = k * (1 + 0.08 * Math.sin(an * 4 + t * 1.6 + ph) + 0.05 * Math.sin(an * 7 - t * 2.3)); const x = X + Math.cos(an) * R * w, y = Y + Math.sin(an) * R * 0.6 * w; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
        g.save(); g.globalAlpha = 0.85 * a; edge(1.04, 0); const gr = g.createRadialGradient(X - R * 0.15, Y - R * 0.1, R * 0.1, X, Y, R * 1.05); gr.addColorStop(0, c[0]); gr.addColorStop(0.65, c[0] + 'cc'); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.fill();
        g.lineWidth = 2.5 * s; g.strokeStyle = c[2]; g.globalAlpha = 0.6 * a; g.stroke();
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35 * a; g.fillStyle = c[1]; g.beginPath(); g.ellipse(X - R * 0.3, Y - R * 0.18, R * 0.34, R * 0.09, -0.1, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X + R * 0.2, Y + R * 0.2, R * 0.16, R * 0.05, -0.1, 0, TAU); g.fill(); g.restore();
        light(z.x, z.y, 0, z.r * 0.9, c[0], 0.25 * a);
        acc += 1 / 60; if (acc > 0.09 && a > 0.6) { acc = 0; const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * z.r * 0.8; bub.push({ x: z.x + Math.cos(an) * r, y: z.y + Math.sin(an) * r * 0.6, t: 0, T: rnd(0.4, 0.8), r: rnd(4, 9) }); }
        for (let i = bub.length - 1; i >= 0; i--) { const b = bub[i]; b.t += 1 / 60; const q = b.t / b.T; if (q >= 1) { bub.splice(i, 1); add(0.18, 0, p => { const gg = V.g, ss = V.s; gg.save(); gg.globalCompositeOperation = 'lighter'; gg.globalAlpha = 0.8 * (1 - p); gg.strokeStyle = c[1]; gg.lineWidth = 1.5 * ss; gg.beginPath(); gg.ellipse(SX(b.x), SY(b.y, 2), (b.r + 10 * p) * ss, (b.r + 10 * p) * 0.6 * ss, 0, 0, TAU); gg.stroke(); gg.restore(); }); continue; }
          const x = SX(b.x), y = SY(b.y, 3), r = b.r * s * eo(q); g.save(); g.globalAlpha = 0.9 * a; g.fillStyle = c[0]; g.strokeStyle = c[2]; g.lineWidth = 1.4 * s; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); g.fill(); g.stroke(); g.globalCompositeOperation = 'lighter'; g.fillStyle = c[1]; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.45, r * 0.25, 0, TAU); g.fill(); g.restore(); }
        vac += 1 / 60; if (vac > 0.12 && a > 0.6) { vac = 0; const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * z.r * 0.7; part('dot', z.x + Math.cos(an) * r, z.y + Math.sin(an) * r * 0.6, 6, rnd(-10, 10), 0, rnd(25, 50), rnd(0.7, 1.1), c[0], rnd(6, 10)); } }); },
    apsn: o => { const m = o.ref, c = GP('poison'); let acc = 0; add(60, 1, () => { if (!(m.psn > 0) || m.dead) { m._pfx = 0; return -1; } acc += m.psn / 60; if (acc > 0.35) { acc = 0; part('dot', m.x + rnd(-16, 16), m.y, ((m.d && m.d.h) || 2) * 30 + rnd(0, 20), 0, 0, rnd(30, 60), 0.7, c[0], rnd(3, 5)); } }); },
    aflask: o => { const c = GP('flask'); let acc = 0, t = 0; add(o.T || 6, 1, () => { if (o.on && !o.on()) return -1; t += 1 / 60; acc += 1 / 60; const h = hero();
        if (acc > 0.07) { acc = 0; const a = Math.random() * TAU; part('dot', h.x + Math.cos(a) * 26, h.y + Math.sin(a) * 12, rnd(0, 20), 0, 0, rnd(60, 110), 0.8, c[0], rnd(3, 5)); } });
      add(o.T || 6, 0, () => { if (o.on && !o.on()) return -1; const h = hero(); groundGlow(h.x, h.y, 46, c, 0.35); });
      add(0.5, 1, p => { const h = hero(); light(h.x, h.y, 50, 30 + 60 * p, c[0], 0.8 * (1 - p)); }); add(0.45, 0, p => { const h = hero(); groundGlow(h.x, h.y, 30 + 80 * eo(p), c, 0.7 * (1 - p)); }); },
    amark: o => { const m = o.ref, c = GP('mark'); let t = 0; impact(m.x, m.y, ((m.d && m.d.h) || 2) * 30, 1.1, c, 0, 1);
      add(60, 1, () => { if (!(m.mark > 0) || m.dead) return -1; t += 1 / 60; const hz = ((m.d && m.d.h) || 2) * 61 + 36 + 4 * Math.sin(t * 4), g = V.g, s = V.s, X = SX(m.x), Y = SY(m.y, hz), r = (15 + (t < 0.2 ? (0.2 - t) * 70 : 0)) * s, rot = t * 1.4;
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        for (const [w, col, al] of [[9, c[0], 0.25], [4.5, c[0], 0.7], [1.6, c[1], 1]]) { g.globalAlpha = al; g.lineWidth = w * s; g.strokeStyle = col; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.stroke();
          for (let i = 0; i < 4; i++) { const a = rot + i * Math.PI / 2; g.beginPath(); g.moveTo(X + Math.cos(a) * r * 0.5, Y + Math.sin(a) * r * 0.5); g.lineTo(X + Math.cos(a) * r * 1.5, Y + Math.sin(a) * r * 1.5); g.stroke(); } }
        g.restore(); light(m.x, m.y, hz, 22, c[0], 0.35); }); },
    // ศรตรึงเงา: three bright arrows dive in round the target, bloom, then glowing chains pulse between them on the ground
    apin: o => { const c = GP('mark'), P3 = [0, 1, 2].map(i => { const a = i * TAU / 3 - Math.PI / 2; return [o.tx + Math.cos(a) * 78, o.ty + Math.sin(a) * 48]; });
      P3.forEach((q, i) => { add(0.15, 1, p => { const hh = 240 * (1 - p), hx = q[0] - 80 * (1 - p); comet(hx - 45, q[1], hh + 95, hx, q[1], hh, 5.5, c, 1); if (SH.ar_arrow && img('ar_arrow')) arrowObj(hx, q[1], hh, 1.12, 50, null); }, 0.04 * i); impactLater(q[0], q[1], c, 0.15 + 0.04 * i); });
      let t = 0; add(2.2, 0, p => { t += 1 / 60; const a = p > 0.8 ? (1 - p) / 0.2 : Math.min(1, p * 5); for (let i = 0; i < 3; i++) { const A = P3[i], B = P3[(i + 1) % 3]; glowSeg(A[0], A[1], 4, B[0], B[1], 4, 2.6 + Math.sin(t * 10 + i), c, a * 0.9); }
        for (const q of P3) { crack(q[0], q[1], 18, q[0] % 5, a); if (SH.ar_arrow && img('ar_arrow')) arrowObj(q[0] - 8, q[1], 12, 1.12, 42, null, a); light(q[0], q[1], 6, 18, c[0], 0.6 * a); } }, 0.25);
      add(2.2, 0, p => { const a = p > 0.8 ? (1 - p) / 0.2 : Math.min(1, p * 5), g = V.g, ss = V.s; g.save(); g.globalAlpha = 0.45 * a; g.translate(SX(o.tx), SY(o.ty)); g.scale(1, 0.62); const gr = g.createRadialGradient(0, 0, 0, 0, 0, 70 * ss); gr.addColorStop(0, '#1a0010'); gr.addColorStop(1, '#1a001000'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 70 * ss, 0, TAU); g.fill(); g.restore(); groundGlow(o.tx, o.ty, 110, c, 0.35 * a); }, 0.2);
      add(0.45, 0, p => dashRim(o.tx, o.ty, 140 * (1 - 0.3 * eo(p)), c, 1 - p, p), 0.25); P3.forEach((q, i) => add(0.01, 0, () => dust(q[0], q[1], 2), 0.15 + 0.04 * i)); },
    // ตีโฮมรัน: wind-up glint on the bat, wide flat swing of light, impact handled by 'homerunHit', flight trail by 'fly'
    homerun: o => { const c = P.bat;
      add(0.18, 1, p => { light(o.x - o.f * 30, o.y, 70, 26 + 14 * p, c[0], 0.5 * p); star4(o.x - o.f * 30, o.y, 70, 20 * p, p * 2, 0.8 * p); });
      add(0.34, 1, p => arc({ x: o.x, y: o.y, f: o.f, a0: -2.3, a1: 0.6, r: 125, w: 56, sy: 0.55, hz: 46, ox: 14, tilt: 0.15, c }, p), 0.08);
      add(0.3, 1, p => arc({ x: o.x, y: o.y, f: o.f, a0: -2.0, a1: 0.45, r: 92, w: 22, sy: 0.5, hz: 50, ox: 10, tilt: 0.2, c: P.sky }, p), 0.12); },
    homerunHit: o => { const c = P.bat, f = o.f; impact(o.tx, o.ty, 46, 2.3, c, f, 1); impact(o.tx + f * 30, o.ty, 50, 1.3, P.hot, f, 0);
      add(0.45, 0, p => { ring(o.tx, o.ty, 30 + 170 * eo(p), 3, 1 - p, c); ring(o.tx, o.ty, 20 + 100 * eo(p * 1.3), 2, 1 - p, P.hot); });
      add(0.25, 1, p => { for (let i = 0; i < 7; i++) { const a = (i / 7 - 0.5) * 1.6 + (f > 0 ? 0 : Math.PI), L = 60 + 120 * eo(p); streak(o.tx + Math.cos(a) * 30, o.ty, 46 + Math.sin(a) * 20, o.tx + Math.cos(a) * L, o.ty, 46 + Math.sin(a) * L * 0.6, 4 * (1 - p), c, 1 - p); } }); },
    // a monster knocked flying: bright trail from where it was hit to where it is now (o.ref = the monster)
    fly: o => { const m = o.ref, c = P.bat, x0 = m.x, y0 = m.y; let lx = m.x;
      add(o.T || 0.5, 1, p => { const a = 1 - p; streak(x0, y0, 40, m.x, m.y, 40, 16 * a, c, 0.85 * a); streak(x0, y0, 62, m.x, m.y, 50, 5 * a, P.sky, 0.6 * a); light(m.x, m.y, 40, 60, c[0], 0.7 * a);
        if (Math.abs(m.x - lx) > 18) { lx = m.x; part('ember', m.x, m.y + rnd(-12, 12), rnd(20, 60), 0, 0, 0, 0.4, c[0], rnd(3, 5)); } }); },
    // the flying monster hits another one
    crash: o => { const c = P.hot; impact(o.tx, o.ty, 40, 1.8, c, 0, 1); add(0.4, 0, p => ring(o.tx, o.ty, 20 + 130 * eo(p), 2.6, 1 - p, c)); },
  };

  // ---- สามคมดาบ v2 (owner 2026-12-11: one skill at a time, painted light from his sheets, recoloured by code so support gems change the colour) ----
  // grey sheets (brightness only) -> per palette [glow, core, dark]: a dark underlay (normal blend, reads on bright ground) + the light (additive)
  const TC = {}, hexc = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  function tinted(n, c) { const k = n + c.join(); if (TC[k]) return TC[k]; const im = img(n); if (!im) return null; const w = im.naturalWidth, h = im.naturalHeight;
    const mk = () => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }, src = mk(), sx = src.getContext('2d'); sx.drawImage(im, 0, 0);
    let d; try { d = sx.getImageData(0, 0, w, h).data; } catch (e) { return null; }
    const lt = mk(), un = mk(), lx = lt.getContext('2d'), ux = un.getContext('2d'), ld = lx.createImageData(w, h), ud = ux.createImageData(w, h), D = hexc(c[2]), M = hexc(c[0]), C = hexc(c[1]);
    const Mh = M.map((v, j) => (v + C[j]) / 2);   // most of the light stays the element colour; only the very brightest core turns white
    for (let i = 0; i < d.length; i += 4) { const L = d[i] / 255; if (L < 0.01) continue; let A, B, q; if (L < 0.55) { A = D; B = M; q = L / 0.55; } else if (L < 0.9) { A = M; B = Mh; q = (L - 0.55) / 0.35; } else { A = Mh; B = C; q = (L - 0.9) / 0.1; } const e = L < 0.09 ? 0 : Math.min(1, Math.pow(L, 1.25) * 1.6);   // faint light dropped: on bright ground it only turns into pale haze
      for (let j = 0; j < 3; j++) ld.data[i + j] = (A[j] + (B[j] - A[j]) * q) * e; ld.data[i + 3] = 255;
      ud.data[i] = D[0]; ud.data[i + 1] = D[1]; ud.data[i + 2] = D[2]; ud.data[i + 3] = 255 * 0.55 * Math.pow(Math.min(1, L * 2.2), 0.8); }
    lx.putImageData(ld, 0, 0); ux.putImageData(ud, 0, 0); return TC[k] = { lt, un }; }
  // one frame (by progress p) of a tinted strip at world (x, y, height h), wh = world height; o: rot, flip, sy, a, under (0 = no dark underlay)
  function tpic(n, p, x, y, h, wh, c, o) { o = o || {}; const T = tinted(n, c); if (!T) return false; const [W, H] = SH[n], fr = Math.min(3, Math.floor(p * 4)), g = V.g, s = V.s, dh = wh * s, dw = wh * W / H * s;
    g.save(); g.translate(SX(x), SY(y, h)); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.sy) g.scale(1, o.sy); const a = o.a == null ? 1 : o.a;
    if (o.under !== 0) { g.globalAlpha = a * (o.under || 1); g.drawImage(T.un, fr * W, 0, W, H, -dw / 2, -dh / 2, dw, dh); }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(T.lt, fr * W, 0, W, H, -dw / 2, -dh / 2, dw, dh); g.restore(); return true; }
  const triReady = () => !/tri=0/.test(location.search) && ['tri_slash', 'tri_mark', 'hr_impact_g', 'sw_slash_g'].every(n => img(n));
  const TRI = { n: 0, at: 0 };   // which cut is landing now: FX3.hit draws the matching hit mark
  const TRIP = {
    tri1: o => { const c = GP('steel'), k = RB(); TRI.n = 1; TRI.at = performance.now();
      star4(o.x + o.f * 22, o.y, 70, 16 * k, 0.3, 0.9); add(0.1, 1, p => star4(o.x + o.f * 22, o.y, 70, 26 * k * (1 - p), 0.3 + p, 1 - p));   // glint on the blade as it starts
      add(0.2, 1, p => tpic('tri_slash', p, o.x + o.f * 62 * k, o.y, 46, 120 * k, c, { flip: o.f < 0, rot: o.f * 0.35 })); },
    tri2: o => { const c = GP('steel'), k = RB(); TRI.n = 2; TRI.at = performance.now();
      add(0.2, 1, p => tpic('tri_slash', p, o.x + o.f * 64 * k, o.y, 46, 130 * k, c, { flip: o.f < 0, sy: -1, rot: -o.f * 0.25 })); },
    tri3: o => { const c = GP('steel'), k = RB(); TRI.n = 3; TRI.at = performance.now();
      add(0.3, 1, p => tpic('tri_slash', p, o.x + o.f * 88 * k, o.y, 62, 170 * k, c, { flip: o.f < 0, a: 0.85, under: 1.3 }));
      add(0.3, 0, p => { light(o.x + o.f * 120 * k, o.y, 0, 70 * k, c[0], 0.22 * (1 - p)); });   // small light on the ground in front
      for (let i = 0; i < 10; i++) part('spark', o.x + o.f * rnd(40, 160) * k, o.y + rnd(-30, 30), rnd(4, 30), o.f * rnd(220, 420), rnd(-30, 30), rnd(40, 160), rnd(0.25, 0.45), c[0], rnd(1.6, 2.6)); }
  };
  // hit marks of the three cuts: 1-2 = a cut line of light that stays on the target, 3 = the lines meet as a triangle that shatters + big spark
  function triHit(x, y, z, o, n) { const c = GP('steel'), k = RB(), hz = Math.min(z || 40, 60), f = o.f || 1;
    if (n < 3) { const ang = n === 1 ? 1.0 : -1.0; add(0.6, 1, p => { const q = p < 0.1 ? p / 0.1 : 1 - Math.pow((p - 0.1) / 0.9, 2), L = 30 * k * Math.min(1, p / 0.08 + 0.2), dx = Math.cos(ang) * L * f, dh = Math.sin(ang) * L;
        glowSeg(x - dx, y, hz + dh, x + dx, y, hz - dh, 3.2 * k, c, q); });
      add(0.24, 1, p => tpic('hr_impact_g', p, x, y, hz, 95 * k, c, { flip: f < 0, under: 0.5 })); sparks(x, y, hz, 4, c[0], 240, f); return; }   // hit = the earlier impact burst (owner 2026-12-11)
    add(0.28, 1, p => tpic('hr_impact_g', p, x, y, hz, 150 * k, c, { flip: f < 0, under: 0.7 }));
    add(0.5, 1, p => tpic('tri_mark', p, x, y, hz + 6, 160 * k, c, { flip: f < 0, under: 1.4 }), 0.05);   // the triangle a moment after the spark, so the spark does not cover it
    add(0.3, 0, p => light(x, y, 0, 70 * k, c[0], 0.5 * (1 - p)));
    sparks(x, y, hz, 10, c[0], 420, f); }

  // effects written by ChatGPT (web/gptfx.js): id -> player. The whole triple cut starts at the first cut's event (0.10 s), so tri2 / tri3 are silent.
  const GPT = {
    tri1: o => { const h = hero(), t0 = 0.1, c = GP('steel'), k = 1.45 * RB(); add(0.75, 1, p => { const g = V.g, s = V.s; g.save(); g.translate(SX(h.x), SY(h.y)); g.scale(s, s); window.GPTFX.tripleCut(g, 0, 0, o.f, t0 + p * 0.7, c, k, 1); g.restore(); }); },
    tri2: () => {}, tri3: () => {},
    // วงดาบพายุ: the game calls 'spin' at the strike (0.18 s); the drawing's own clock starts there too. Back half (above the blade line) on the ground layer, front half above the hero.
    spin: o => { const h = { x: hero().x, y: hero().y }, c = GP('steel'), k = RB(); add(0.32, 2, (p, L) => { const g = V.g, s = V.s, X = SX(h.x), Y = SY(h.y); g.save(); g.beginPath(); if (L === 0) g.rect(-1e4, -1e4, 2e4, 1e4 + Y - 40 * s); else g.rect(-1e4, Y - 40 * s, 2e4, 1e4); g.clip(); g.translate(X, Y); g.scale(s, s); window.GPTFX.spin(g, 0, 0, o.f, 0.18 + p * 0.32, c, k); g.restore(); }); } };
  // effects made in the editor (web/skfx, owner approved 2026-12-11): the whole triple cut plays from tri1; its own contact bursts mark the hits
  const SKP = { tri: 0.07, spin: 0, flow: 0, cleaveUp: 0, cleave: 0, waveCast: 0, wind: 0 };   // id -> editor time at the game's first hit event
  const skOn = id => window.SKFX && window.SKFX.fx[id] && !/skfx=0/.test(location.search);
  const SKF = { flow: 1, cleaveUp: 1, wind: 1 };   // effects that follow the hero (buffs)
  function skPlay(id, o) { const S = window.SKFX, h0 = { x: hero().x, y: hero().y }, c = GP('steel'), t0 = SKP[id], L = (o.T || S.fx[id].life) - t0, cfg = S.cfg(id);
    add(L, 1, p => { if (o.on && !o.on()) return -1; const h = SKF[id] ? hero() : h0, g = V.g, s = V.s; g.save(); g.translate(SX(h.x), SY(h.y)); g.scale(s, s); S.draw(id, g, 0, 0, SKF[id] ? h.f || o.f : o.f, t0 + p * L, c, 1, { T: o.T, combo: o.combo || 0 }, cfg); g.restore(); }); }
  // every other effect made in the editor (owner 2026-12-11 'ทำให้ครบ'): drawn by the editor code itself.
  // o.ref = follow that object (monster, ball, zone) and draw at it; else at the cast spot, o.tx / o.ty / o.list turned into editor offsets.
  const SKFOLLOW = { mitt: 1, sspin: 1, skspeed: 1, aflask: 1, acharge: 1, c43: 1, c44: 1, c60: 1, c71: 1, c72: 1, c74: 1, c76: 1, c84: 1, c85: 1, c86: 1, c94: 1, c108: 1, c109: 1, c121: 1, c124: 1, c126: 1, c129: 1 };
  const SKNO = { hit: 1 };   // played from FX3.hit
  function genPlay(id, o) { const S = window.SKFX, c = GP('steel'), cfg = S.cfg(id), life = o.T || S.fx[id].life, x0 = o.x, y0 = o.y, f = o.f || 1;
    const oo = {}; for (const k of ['T', 'r', 'L', 'R', 'n', 'big', 'crit', 'combo', 'ang', 'el', 'rage', 'trig', 'ns']) if (o[k] != null) oo[k] = o[k];
    if (o.ref) Object.assign(oo, { tx: 0, ty: 0, px: 0, py: 0 });
    else { if (o.tx != null) oo.tx = (o.tx - x0) * f; if (o.ty != null) oo.ty = o.ty - y0; if (o.list) oo.list = o.list.map(m => [(m.x - x0) * f, m.y - y0]); if (id === 'third' && oo.tx == null) { oo.tx = 0; oo.ty = 0; } }
    let t = 0; add(o.ref ? 60 : life, 1, () => { t += 1 / 60; const r = o.ref; if (r && (r.gone || r.dead || t > life)) return -1; if ((o.st && !o.st()) || (o.on && !o.on())) return -1;
      const h = r ? r : SKFOLLOW[id] ? hero() : { x: x0, y: y0 }, ff = r ? (r.f || 1) : SKFOLLOW[id] ? (h.f || f) : f, g = V.g, sc = V.s;
      g.save(); try { g.translate(SX(h.x), SY(h.y)); g.scale(sc, sc); S.draw(id, g, 0, 0, ff, Math.min(t, life), c, 1, oo, cfg); } catch (e) { g.restore(); if (!genPlay.err) { genPlay.err = 1; console.warn('skfx ' + id, e); } return -1; } g.restore(); }); }
  // class-3 sword trial skills (skfx/effectsT.js): the editor effect draws, this fires the game's damage callbacks at the old classfx.js times
  function skTimed(id, o, oo, life, ev, follow) { const S = window.SKFX, c = GP('gold'), cfg = S.cfg(id), x0 = o.x, y0 = o.y, f = o.f || 1; let t = 0, k = 0; ev.sort((a, b) => a[0] - b[0]);
    add(life, 1, () => { t += 1 / 60; while (k < ev.length && ev[k][0] <= t) ev[k++][1](); const h = follow ? hero() : { x: x0, y: y0 }, ff = follow ? (h.f || f) : f, g = V.g, sc = V.s;
      g.save(); try { g.translate(SX(h.x), SY(h.y)); g.scale(sc, sc); S.draw(id, g, 0, 0, ff, Math.min(t, life), c, 1, oo, cfg); } catch (e) { g.restore(); console.warn('skfx ' + id, e); return -1; } g.restore(); }); }
  const HS = v => { if (window.CFX) window.CFX.hs = Math.max(window.CFX.hs || 0, v); };
  const rel = (o, x, y) => [(x - o.x) * (o.f || 1), y - o.y];
  const SKT = {
    helixDance: o => { const T = o.T || 1, ev = []; let n = 0; for (let t = 0; t < T; t += 0.13) ev.push([t, () => o.onTick && o.onTick(++n)]); skTimed('helixDance', o, { D: T }, T + 0.3, ev, 1); },
    shadowDance: o => { const [tx, ty] = rel(o, o.tx, o.ty); skTimed('shadowDance', o, { tx, ty }, 1.1, [[0.36, () => { HS(0.09); o.onHit && o.onHit(193); }]]); },
    lastDance: o => { const T = o.T || 4, ev = []; let n = 0; for (let t = 0.15; t < T; t += 0.4) ev.push([t, () => o.onTick && o.onTick(++n)]); ev.push([T, () => { HS(0.14); o.onEnd && o.onEnd(o.r || 300); }]); skTimed('lastDance', o, { D: T, r: o.r || 300 }, T + 0.8, ev); },
    skyLine: o => { skTimed('skyLine', o, { tx: (o.x2 - o.x) * (o.f || 1) }, 1.1, [[0.5, () => { HS(0.1); o.onHit && o.onHit(); }]]); },
    tenCuts: o => { const T = o.T || 0.5, [tx, ty] = rel(o, o.tx, o.ty), ev = []; for (let i = 0; i < 10; i++) ev.push([i < 9 ? 0.06 + i * (T - 0.12) / 9 : T, () => { if (i === 9) HS(0.12); o.onHit && o.onHit(i); }]); skTimed('tenCuts', o, { D: T, tx, ty }, T + 0.6, ev); },
    lastBreath: o => { const T = o.T || 1.1, to = o.to || []; skTimed('lastBreath', o, { D: T, list: to.map(m => rel(o, m.x, m.y)) }, T + 0.6, [[T, () => { HS(0.16); to.forEach(m => o.onHit && o.onHit(m)); }]]); },
  };
  window.FX3 = {
    has: id => !!E[id] || (PIC && !!P2[id]) || !!(skOn(id) && !SKNO[id]),
    play(id, o) { o = Object.assign({ f: 1 }, o);
      if ((id === 'cleaveUp' || id === 'cleave') && skOn(id)) { if (id === 'cleave') { TRI.sk = performance.now(); TRI.skId = 'cleave'; } skPlay(id, o); return; }
      if (id === 'wind' && skOn('wind')) { skPlay('wind', o); return; }
      if (id === 'windWave' && skOn('waveCast')) { skPlay('waveCast', o); return; }   // the small wave itself = mkWave's fx('wave')
      if (id === 'waveCast' && skOn('waveCast')) { skPlay('waveCast', o); return; }
      if (id === 'wave' && skOn('wave') && o.ref) { const S = window.SKFX, w = o.ref, c = GP('steel'), cfg = S.cfg('wave'); let t = 0;
        add(9, 1, () => { if (w.gone) return -1; t += 1 / 60; TRI.wv = performance.now(); const g = V.g, s = V.s; g.save(); g.translate(SX(w.x), SY(w.y)); g.scale(s * (w.size || 1), s * (w.size || 1));
          const vx = w.vx != null ? w.vx : w.f * 720; g.translate(0, -45); g.rotate(Math.atan2(w.vy || 0, vx)); g.translate(0, 45);   // face the way it flies (split / bounce / return)
          S.draw('wave', g, 0, 0, 1, Math.min(t, 0.3), c, 1, { px: 0, py: 0 }, cfg); g.restore(); }); return; }
      if (id === 'flow' && skOn('flow')) { skPlay('flow', o); return; }
      if (id === 'spin' && skOn('spin')) { TRI.sp = performance.now(); skPlay('spin', o); return; }
      if (/^tri[123]$/.test(id) && skOn('tri')) { if (id === 'tri1') { TRI.sk = performance.now(); TRI.skId = 'tri'; skPlay('tri', o); } return; }
      if (SKT[id] && skOn(id)) { SKT[id](o); return; }
      if (skOn(id) && !SKNO[id] && !/^tri[123]$/.test(id)) { genPlay(id, o); return; }
      if (TRIP[id] && triReady()) { TRIP[id](o); return; }
      if (window.__fxcode !== false && !/fxcode=0/.test(location.search) && window.GPTFX && GPT[id]) { GPT[id](o); return; }   // owner 2026-12-11: ChatGPT code effects are the default; ?fxcode=0 = the painted ones
      if (PIC && P2[id]) P2[id](o); else if (E[id]) E[id](o); },
    // every damaging hit: small bloom + streak along the swing; crits and big hits get the glint
    hit(x, y, z, o) { o = o || {}; const SLW = 1 / (window.__slow || 1); if (TRI.sk && performance.now() - TRI.sk < 800 * SLW) { const S = window.SKFX, c = GP('steel'), cfg = Object.assign({}, S.cfg(TRI.skId || 'tri'), { hitB: 0.35 }), q = { x, y }; if (S.spinHit) add(0.7, 1, p => { const g = V.g, s = V.s; g.save(); g.translate(SX(q.x), SY(q.y)); g.scale(s, s); S.spinHit(g, p * 0.7, 0, 0, 1, cfg, c, 480 + (q.x | 0) % 50); g.restore(); }); return; } const wv = TRI.wv && performance.now() - TRI.wv < 120 * SLW; if (((TRI.sp && performance.now() - TRI.sp < 600 * SLW) || wv) && window.SKFX.spinHit) { const S = window.SKFX, c = GP('steel'), cfg = S.cfg(wv ? 'wave' : 'spin'), q = { x, y }; add(0.9, 1, p => { const g = V.g, s = V.s; g.save(); g.translate(SX(q.x), SY(q.y)); g.scale(s, s); S.spinHit(g, p * 0.9, 0, 0, 1, cfg, c, 470 + (q.x | 0) % 50); g.restore(); }); return; } if (TRI.n && performance.now() - TRI.at < 80 && triReady()) { triHit(x, y, z, o, TRI.n); return; } if (skOn('hit')) { const S = window.SKFX, now = performance.now(), ring = !o.light && (o.big || o.crit || o.kind === 'blunt') && now - (TRI.ring || 0) > 160 * SLW, cfg = Object.assign({}, S.cfg('hit'), ring ? {} : { wave: 0 }, o.light ? { sparks: 8, shards: 2, embers: 2, smoke: 1 } : {}), q = { x, y }, _r = ring ? (TRI.ring = now) : 0, /* one ring at a time: many hits used to stack rings (owner 2026-12-11) */ oo = { tx: 0, ty: 0, big: o.big || o.kind === 'blunt', crit: o.crit }, c = GP('steel'), L = 0.6; let t = 0; add(L, 1, () => { t += 1 / 60; const g = V.g, sc = V.s; g.save(); g.translate(SX(q.x), SY(q.y)); g.scale(sc * 0.8, sc * 0.8); S.draw('hit', g, 0, 0, o.f || 1, Math.min(t, L), c, 1, oo, cfg); g.restore(); }); return; } const hp = window.FX3.hitPic || 'hr_impact'; if (hp === 'code') { const k = (o.light ? 0.6 : o.big || o.crit ? 1.5 : 1.1) * RB(); impact(x, y, Math.min(z || 40, 60), k, GP(), o.f, o.big || o.crit); return; } if (PIC && img(hp)) { const k = o.light ? 0.6 : o.big || o.crit ? 1 : 0.8; add(0.26, 1, p => pic(hp, p, x, y, Math.min(z || 40, 60), 120 * k, { flip: o.f < 0 })); return; } const big = o.big || o.kind === 'blunt' || o.crit, k = o.light ? 0.75 : big ? 1.25 : 1, c = o.crit ? P.hot : P.bat; impact(x, y, Math.min(z || 40, 60), k, c, o.f, big); },
    step(dt) { for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.t += dt; if (e.t >= e.T) FX.splice(i, 1); } stepParts(dt); },
    draw(g, X, Y, s, layer) { V = { g, X, Y, s }; g.save(); for (const e of FX) if (e.t >= 0 && (e.L === layer || e.L === 2)) { if (e.d(Math.min(1, e.t / e.T), layer) === -1) e.t = e.T; } if (layer) drawParts(); g.restore(); },
    busy: () => FX.length,
    setHero(fn) { hero = fn; },
  };
})();
