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
  const P = { bat: ['#ffb341', '#fff6dc', '#5a2c06'], hot: ['#ff6a2a', '#fff1d0', '#5c1404'], sky: ['#55c8ff', '#f2fbff', '#0c3a62'] };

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
  const SH = { hr_swing: [393, 256, 1], hr_impact: [257, 256, 1], hr_trail: [488, 160, 1], hr_ring: [460, 200, 1], hr_crash: [280, 256, 0], bb_ball: [193, 128, 0], bb_throw: [323, 200, 1], bb_spin: [432, 200, 1], bb_liner: [386, 160, 1], bb_curve: [358, 200, 1], bb_boom: [280, 256, 1], bb_fireball: [292, 160, 1], bb_mitt: [201, 200, 0], bb_shout: [297, 220, 1], sw_slash: [254, 200, 1], sw_cut: [241, 200, 1], sw_dash: [354, 140, 1], sw_blood: [246, 200, 1], sw_sweep: [412, 160, 1], sw_counter: [246, 220, 1], sw_crack: [333, 200, 0], sw_wave: [229, 200, 1], sw_spin: [313, 160, 1], sw_flow: [199, 256, 1], sw_wind: [231, 200, 1], flag_club: [201, 300, 0], pp_poof: [242, 220, 1], pp_string: [285, 120, 1], pp_web: [299, 140, 1], pp_hit: [231, 160, 1], pp_bind: [215, 180, 1], pp_spot: [252, 300, 1], pp_cross: [180, 240, 0], pp_smash: [230, 220, 0], pp_curtain: [289, 260, 0], sk_trail: [375, 120, 1], sk_slam: [356, 140, 1], sk_speed: [291, 200, 1], sk_spin: [311, 160, 1], sk_star: [224, 200, 1], sk_finale: [263, 260, 1], sk_hit: [276, 160, 1], sk_board: [215, 200, 0], sk_rail: [338, 140, 0], sk_ramp: [389, 240, 0] }, IM = {};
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
  let hero = () => ({ x: 0, y: 0, f: 1 });
  const E = {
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

  window.FX3 = {
    has: id => !!E[id] || (PIC && !!P2[id]),
    play(id, o) { o = Object.assign({ f: 1 }, o); if (PIC && P2[id]) P2[id](o); else if (E[id]) E[id](o); },
    // every damaging hit: small bloom + streak along the swing; crits and big hits get the glint
    hit(x, y, z, o) { o = o || {}; const hp = window.FX3.hitPic || 'hr_impact'; if (PIC && img(hp)) { const k = o.light ? 0.6 : o.big || o.crit ? 1 : 0.8; add(0.26, 1, p => pic(hp, p, x, y, Math.min(z || 40, 60), 120 * k, { flip: o.f < 0 })); return; } const big = o.big || o.kind === 'blunt' || o.crit, k = o.light ? 0.75 : big ? 1.25 : 1, c = o.crit ? P.hot : P.bat; impact(x, y, Math.min(z || 40, 60), k, c, o.f, big); },
    step(dt) { for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.t += dt; if (e.t >= e.T) FX.splice(i, 1); } stepParts(dt); },
    draw(g, X, Y, s, layer) { V = { g, X, Y, s }; g.save(); for (const e of FX) if (e.t >= 0 && (e.L === layer || e.L === 2)) { if (e.d(Math.min(1, e.t / e.T), layer) === -1) e.t = e.T; } if (layer) drawParts(); g.restore(); },
    busy: () => FX.length,
    setHero(fn) { hero = fn; },
  };
})();
