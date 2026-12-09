// skillfx2.js: glowing code VFX for the club skills (sword + puppetry), 2026-12-09.
// window.SFX2 = { play(id, o), step(dt), draw(g, X, Y, s, layer), has(id) }
// o = { x, y, f, tx, ty, r, T, list }: world px, feet position; f = facing (1 / -1). Hero = 82 world px tall.
// Rules: no shadowBlur / filter (slow on phones); glow = cached radial sprites + 'lighter' passes; few particles.
(function () {
  const TAU = Math.PI * 2, HH = 82;
  const ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3), rnd = (a, b) => a + Math.random() * (b - a);
  // cached soft glow sprite per colour
  const GL = {};
  function glow(c) { if (GL[c]) return GL[c]; const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return GL[c] = cv; }
  const SM = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(230,225,240,.25)'); gr.addColorStop(1, 'rgba(230,225,240,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return cv; })();

  const FX = [], PT = [];
  let FI = null; const FLAG = () => { if (!FI) { FI = new Image(); FI.src = 'fxpic/flag_club.webp'; } return FI.complete && FI.naturalWidth ? FI : null; };
  let V = null;   // current view {g, X, Y, s}
  const SX = x => V.X(x), SY = (y, h) => V.Y(y) - (h || 0) * V.s;

  // ---- particles: spark (streak), dot (glow), smoke, chip (stone / wood), drop (blood), mote (rising) ----
  function part(k, x, y, h, vx, vy, vh, T, c, sz, layer) { if (PT.length > 260) return; PT.push({ k, x, y, h, vx, vy, vh, T, t: 0, c, sz, L: layer == null ? 1 : layer, rot: rnd(0, TAU) }); }
  function burst(x, y, h, n, c, sp, T, k, sz) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = sp * rnd(0.4, 1); part(k || 'spark', x, y, h, Math.cos(a) * v, Math.sin(a) * v * 0.5, Math.sin(a) * v * 0.6 + rnd(0, sp * 0.3), T * rnd(0.6, 1), c, sz || 3); } }
  function stepParts(dt) { for (let i = PT.length - 1; i >= 0; i--) { const p = PT[i]; p.t += dt; if (p.t >= p.T) { PT.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.h += p.vh * dt;
      if (p.k === 'chip' || p.k === 'drop') { p.vh -= 900 * dt; if (p.h < 0) { p.h = 0; p.vh *= -0.3; p.vx *= 0.6; p.vy *= 0.6; } }
      else if (p.k === 'smoke') { p.vx *= 0.94; p.vy *= 0.94; p.vh = 20; } else { p.vx *= 0.9; p.vy *= 0.9; p.vh *= 0.9; } } }
  function drawParts(L) { const g = V.g, s = V.s;
    for (const p of PT) { if (p.L !== L) continue; const q = p.t / p.T, x = SX(p.x), y = SY(p.y, p.h), a = 1 - q;
      if (p.k === 'smoke') { const r = p.sz * (1 + q * 1.6) * s; g.globalAlpha = a * 0.7; g.drawImage(SM, x - r, y - r, r * 2, r * 2); }
      else if (p.k === 'spark') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.strokeStyle = p.c; g.lineWidth = p.sz * s * (1 - q * 0.6); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - p.vx * 0.04 * s, y - (p.vy - p.vh) * 0.04 * s); g.stroke();
        const r = p.sz * 2.2 * s; g.drawImage(glow(p.c), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }
      else if (p.k === 'dot' || p.k === 'mote') { g.globalCompositeOperation = 'lighter'; g.globalAlpha = p.k === 'mote' ? Math.sin(q * Math.PI) : a; const r = p.sz * s * (p.k === 'mote' ? 1 : 1 + q); g.drawImage(glow(p.c), x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }
      else if (p.k === 'chip') { g.globalAlpha = Math.min(1, a * 2); g.save(); g.translate(x, y); g.rotate(p.rot + p.t * 8); g.fillStyle = p.c; g.strokeStyle = '#3a2614'; g.lineWidth = 1.2 * s; g.beginPath(); g.rect(-p.sz * s, -p.sz * 0.7 * s, p.sz * 2 * s, p.sz * 1.4 * s); g.fill(); g.stroke(); g.restore(); }
      else if (p.k === 'drop') { g.globalAlpha = Math.min(1, a * 2); g.fillStyle = p.c; g.beginPath(); g.ellipse(x, y, p.sz * s, p.sz * s * (p.h > 1 ? 1.3 : 0.5), 0, 0, TAU); g.fill(); } }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

  // ---- shapes ----
  // glowing crescent in the vertical plane in front of the hero. a0 → a1 (radians, 0 = forward, positive = down), sy squash, tilt
  function crescent(p, o) { const g = V.g, s = V.s, f = o.f || 1, n = 26, head = ease(p / 0.5), tail = Math.max(0, (p - 0.3) / 0.7), fade = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
    if (head <= tail) return; const cx = o.x + f * (o.ox || 0), cy = o.y, hz = o.hz || 44, r = o.r, sy = o.sy || 0.75, tl = o.tilt || 0;
    const P = (a, rr) => { const lx = Math.cos(a) * rr, ly = Math.sin(a) * rr * sy, rx = lx * Math.cos(tl) - ly * Math.sin(tl), ry = lx * Math.sin(tl) + ly * Math.cos(tl); return [SX(cx + f * rx), SY(cy, hz) + ry * s]; };
    const band = (wk, al, col) => { g.globalAlpha = al * fade; g.fillStyle = col; g.beginPath(); const pts = [], inn = [];
      for (let i = 0; i <= n; i++) { const u = i / n, a = o.a0 + (o.a1 - o.a0) * (tail + (head - tail) * u), w = o.w * wk * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.75) + 0.5; pts.push(P(a, r + w / 2)); inn.push(P(a, r - w / 2)); }
      pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); for (let i = inn.length - 1; i >= 0; i--) g.lineTo(inn[i][0], inn[i][1]); g.closePath(); g.fill(); };
    g.globalCompositeOperation = 'source-over'; band(1.25, 0.55, o.c[2] || '#24304a');   // dark underlay so the light reads on bright ground
    g.globalCompositeOperation = 'lighter'; band(2.4, 0.16, o.c[0]); band(1.5, 0.35, o.c[0]); band(0.8, 0.8, o.c[0]); band(0.35, 0.95, o.c[1]);
    const ha = o.a0 + (o.a1 - o.a0) * head, hp = P(ha, r), gr = o.w * 2.2 * s * fade; g.globalAlpha = 0.9 * fade; g.drawImage(glow(o.c[0]), hp[0] - gr, hp[1] - gr, gr * 2, gr * 2);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (o.sparks && p < 0.5 && Math.random() < 0.7) { const a = ha, w = [cx + f * Math.cos(a) * r, cy]; part('spark', w[0], cy, hz - Math.sin(a) * r * sy, f * rnd(60, 200), rnd(-40, 40), rnd(-60, 120), 0.35, o.c[0], 2.2); } }
  // flat ground ellipse ring
  function ringG(x, y, r, lw, al, c, a0, a1) { const g = V.g, s = V.s; g.globalAlpha = al * 0.35; g.strokeStyle = 'rgba(20,24,40,1)'; g.lineWidth = lw * 2.2 * s; g.beginPath(); g.ellipse(SX(x), SY(y), r * s, r * 0.7 * s, 0, a0 || 0, a1 == null ? TAU : a1); g.stroke(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = c;
    for (const [k, aa] of [[3, 0.18], [1.6, 0.4], [0.6, 0.9]]) { g.globalAlpha = al * aa; g.lineWidth = lw * k * s; g.beginPath(); g.ellipse(SX(x), SY(y), r * s, r * 0.7 * s, 0, a0 || 0, a1 == null ? TAU : a1); g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  function flash(x, y, h, r, c, al) { const g = V.g, s = V.s, R = r * s; g.globalCompositeOperation = 'lighter'; g.globalAlpha = al; g.drawImage(glow(c), SX(x) - R, SY(y, h) - R, R * 2, R * 2); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  function star4(x, y, h, r, c, al, rot) { const g = V.g, s = V.s, X = SX(x), Y = SY(y, h); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al; g.fillStyle = c; g.beginPath();
    for (let i = 0; i < 8; i++) { const a = (rot || 0) + i * Math.PI / 4, rr = (i % 2 ? 0.14 : 1) * r * s; g.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  function line(x0, y0, h0, x1, y1, h1, w, c, al) { const g = V.g, s = V.s; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const [k, aa, cc] of [[3, 0.2, c[0]], [1.4, 0.5, c[0]], [0.5, 1, c[1]]]) { g.globalAlpha = al * aa; g.strokeStyle = cc; g.lineWidth = w * k * s; g.beginPath(); g.moveTo(SX(x0), SY(y0, h0)); g.lineTo(SX(x1), SY(y1, h1)); g.stroke(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
  function crack(x, y, f, len, c, al, seed) { const g = V.g, s = V.s; let px = x, py = y, a = 0, r = seed || 1; const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    g.lineCap = 'round'; g.strokeStyle = 'rgba(40,25,15,' + 0.6 * al + ')'; g.lineWidth = 3 * s; g.beginPath(); g.moveTo(SX(px), SY(py)); const pts = [[px, py]];
    for (let i = 0; i < 7; i++) { a += (rr() - 0.5) * 0.9; px += f * len / 7 * Math.cos(a); py += len / 7 * Math.sin(a) * 0.5; pts.push([px, py]); g.lineTo(SX(px), SY(py)); } g.stroke();
    g.globalCompositeOperation = 'lighter'; g.strokeStyle = c; g.globalAlpha = al * 0.8; g.lineWidth = 1.4 * s; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(SX(q[0]), SY(q[1])) : g.moveTo(SX(q[0]), SY(q[1]))); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }

  const add = (T, L, d, u) => FX.push({ t: 0, T, L, d, u });   // L: 0 ground, 1 top, 2 both
  const C = { blue: ['#62b8ff', '#ffffff', '#123a78'], ice: ['#7fe0ff', '#ffffff', '#0f4a6e'], gold: ['#ffb84a', '#fffbe8', '#6e3a08'], red: ['#ff3d5a', '#fff0f0', '#5e0618'], violet: ['#a774ff', '#ffffff', '#33106e'], pink: ['#ff6fc2', '#ffffff', '#6a0e44'], orange: ['#ff7a3a', '#fff3e8', '#6a2008'], puppet: ['#b07dff', '#f5ecff', '#2e0f5a'] };

  // standard slash: crescent + sparks + small flash at the start
  function slash(o, a0, a1, r, w, T, c, extra) { r *= 1.3; w *= 1.3; burst(o.x + o.f * r * 0.75, o.y, 44, 6, c[0], 320, 0.35); const oo = Object.assign({ a0, a1, r, w, c, ox: r * 0.15, sparks: 1 }, o, extra || {});
    add(T, 1, p => { crescent(p, oo); if (p < 0.25) flash(o.x + o.f * r * 0.6, o.y, 44, r * 0.5, c[0], 0.35 * (1 - p / 0.25)); });
    for (let i = 0; i < 5; i++) part('mote', o.x + o.f * rnd(20, r), o.y + rnd(-20, 20), rnd(20, 70), o.f * rnd(20, 60), 0, rnd(20, 60), rnd(0.4, 0.8), c[0], rnd(3, 6)); }

  const E = {
    tri1: o => slash(o, -1.9, 0.9, 112, 26, 0.24, C.blue),
    tri2: o => slash(o, 1.2, -1.6, 124, 26, 0.24, C.blue, { tilt: 0.25 }),
    tri3: o => { slash(o, -0.3, 0.35, 150, 40, 0.3, C.ice, { sy: 0.4, hz: 36 }); burst(o.x + o.f * 120, o.y, 36, 8, C.ice[0], 340, 0.4); },
    dbl: o => { slash(o, -1.6, 1.0, 118, 24, 0.22, C.ice, { tilt: 0.2 }); setTimeout(() => slash(o, 1.4, -1.2, 118, 24, 0.22, C.ice, { tilt: -0.2 }), 120); },
    spin: o => { const r = o.r || 170; add(0.42, 2, (p, L) => { const head = ease(p / 0.6) * TAU * 1.05, a0 = Math.max(0, head - 3.6), fade = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
        // back half on the ground layer, front half on top
        for (let k = 0; k < 4; k++) { const al = [0.15, 0.3, 0.7, 1][k] * fade, lw = [22, 12, 6, 2.5][k], c = k === 3 ? '#ffffff' : C.ice[0]; const g = V.g;
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = al; g.strokeStyle = c; g.lineWidth = lw * V.s; g.lineCap = 'round'; g.beginPath();
          const step = 0.08; let first = 1; for (let a = a0; a <= head; a += step) { const front = Math.sin(a) > 0; if ((L === 1) !== front) { first = 1; continue; } const x = SX(o.x + Math.cos(a) * r), y = SY(o.y + Math.sin(a) * r * 0.7, 30); if (first) { g.moveTo(x, y); first = 0; } else g.lineTo(x, y); } g.stroke(); }
        V.g.globalAlpha = 1; V.g.globalCompositeOperation = 'source-over';
        if (L === 1 && p < 0.6) { const a = head; part('spark', o.x + Math.cos(a) * r, o.y + Math.sin(a) * r * 0.7, 30, -Math.sin(a) * 260, Math.cos(a) * 180, rnd(20, 90), 0.35, C.ice[0], 2.4); } });
      add(0.5, 0, p => ringG(o.x, o.y, r * (0.6 + 0.5 * ease(p)), 2, 1 - p, C.ice[0])); for (let i = 0; i < 6; i++) part('smoke', o.x + rnd(-r, r), o.y + rnd(-r, r) * 0.6, 4, rnd(-30, 30), rnd(-20, 20), 0, 0.7, '', rnd(16, 26), 0); },
    reave: o => { const r = o.r || 150; slash(o, -1.25, 1.25, r, 34 + r * 0.06, 0.3, C.violet, { sy: 0.55, hz: 30 }); burst(o.x + o.f * r * 0.8, o.y, 30, 6, C.violet[0], 300, 0.35); },
    cleaveUp: o => { add(0.35, 1, p => { flash(o.x + o.f * 20, o.y, 70 + 20 * p, 26 + 30 * p, C.gold[0], 0.5 * p); }); for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), d = rnd(60, 110); part('dot', o.x + o.f * 20 + Math.cos(a) * d, o.y, 70 + Math.sin(a) * d * 0.6, -Math.cos(a) * d * 3, 0, -Math.sin(a) * d * 1.8, 0.33, C.gold[0], 4); } },
    cleave: o => { const big = 1 + 0.06 * (o.combo || 0); slash(o, -1.5, 1.35, 120 * big, 52 * big, 0.36, C.gold, { tilt: 0.1, hz: 60, sy: 1 });
      setTimeout(() => { const x = o.x + o.f * 95; add(0.9, 0, p => { crack(x - o.f * 20, o.y, o.f, 170 * big, C.gold[0], 1 - p, 7); crack(x, o.y + 6, o.f, 110 * big, C.gold[0], 1 - p, 3); ringG(x, o.y, 130 * big * ease(p / 0.5), 3, 1 - p, C.gold[0]); });
        add(0.2, 1, p => flash(x, o.y, 20, 110 * big, C.gold[0], 0.6 * (1 - p)));
        for (let i = 0; i < 10; i++) part('chip', x + rnd(-30, 30), o.y + rnd(-14, 14), 4, rnd(-160, 160), rnd(-60, 60), rnd(200, 420), 0.9, '#b9a184', rnd(3, 5));
        for (let i = 0; i < 6; i++) part('smoke', x + rnd(-60, 60), o.y + rnd(-20, 20), 6, rnd(-60, 60), rnd(-20, 20), 0, 0.9, '', rnd(20, 34), 0);
        burst(x, o.y, 24, 12, C.gold[0], 420, 0.5); }, 140); },
    wave: o => { const x0 = o.x + o.f * 30, tx = o.tx != null ? o.tx : o.x + o.f * 340, T = Math.abs(tx - x0) / 900 + 0.12;
      add(T, 1, p => { const x = x0 + (tx - x0) * Math.min(1, p * 1.1), fade = p > 0.85 ? (1 - p) / 0.15 : 1;
        crescent(0.42, { x, y: o.y, f: o.f, a0: -1.35, a1: 1.35, r: 58, w: 26, c: C.ice, ox: 0, hz: 44, sy: 1, tilt: 0 });
        line(x - o.f * 120, o.y, 44, x, o.y, 44, 3, C.ice, 0.5 * fade); if (Math.random() < 0.6) part('spark', x, o.y + rnd(-16, 16), rnd(20, 70), -o.f * rnd(100, 250), 0, 0, 0.3, C.ice[0], 2); }); },
    flow: o => { add(0.9, 2, (p, L) => { if (L === 0) ringG(o.x, o.y, 40 + 30 * ease(p), 2.5, 1 - p, C.ice[0]); });
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; part('mote', o.x + Math.cos(a) * 40, o.y + Math.sin(a) * 26, 6, -Math.sin(a) * 60, Math.cos(a) * 40, rnd(80, 150), rnd(0.6, 1), C.ice[0], rnd(4, 7)); } },
    wind: o => { add(0.8, 1, p => { for (let k = 0; k < 3; k++) { const a = p * 9 + k * 2.1; crescent(0.42, { x: o.x, y: o.y, f: 1, a0: a, a1: a + 1.3, r: 36 + k * 8, w: 7, c: C.ice, ox: 0, hz: 40 + k * 6, sy: 0.45 }); } });
      for (let i = 0; i < 8; i++) part('spark', o.x + rnd(-30, 30), o.y + rnd(-10, 10), rnd(20, 60), rnd(-200, 200), 0, rnd(0, 60), 0.5, C.ice[0], 2); },
    dash: o => { const tx = o.tx != null ? o.tx : o.x + o.f * 260;
      add(0.4, 1, p => { const fade = 1 - p; line(o.x, o.y, 40, tx, o.y, 40, 10 * (1 - p * 0.5), C.ice, fade); line(o.x, o.y, 58, tx, o.y, 30, 3, C.ice, fade * 0.7);
        for (let i = 1; i <= 4; i++) { const x = o.x + (tx - o.x) * i / 5; star4(x, o.y, 40, 14 * fade, '#ffffff', fade * 0.7, p * 3); } });
      for (let i = 0; i < 5; i++) part('smoke', o.x + rnd(-20, 20), o.y + rnd(-8, 8), 4, -o.f * rnd(20, 80), rnd(-10, 10), 0, 0.6, '', rnd(14, 22), 0);
      for (let i = 0; i < 10; i++) part('spark', o.x + (tx - o.x) * Math.random(), o.y + rnd(-14, 14), rnd(20, 60), o.f * rnd(80, 300), 0, rnd(-20, 40), 0.4, C.ice[0], 2.2); },
    lacer: o => { slash(o, -1.5, 1.0, 118, 26, 0.24, C.red, { tilt: 0.3, ox: 26 }); setTimeout(() => { slash(o, 1.3, -1.3, 118, 26, 0.24, C.red, { tilt: -0.3, ox: 26 });
        for (let i = 0; i < 9; i++) part('drop', o.x + o.f * rnd(60, 120), o.y + rnd(-14, 14), rnd(30, 60), o.f * rnd(40, 160), rnd(-30, 30), rnd(80, 260), 0.8, '#d81c3c', rnd(2.2, 3.6)); }, 140); },
    shcrush: o => { const x = o.x + o.f * 85; slash(o, -1.4, 1.2, 100, 40, 0.24, C.gold, { hz: 50, sy: 1 });
      setTimeout(() => { add(0.45, 1, p => { flash(x, o.y, 36, 90 * (1 + p), '#ffffff', 0.8 * (1 - p)); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; line(x, o.y, 36, x + Math.cos(a) * 80 * ease(p * 2), o.y + Math.sin(a) * 40 * ease(p * 2), 36 + Math.sin(a) * 30, 5 * (1 - p), C.gold, 1 - p); } });
        add(0.6, 0, p => { ringG(x, o.y, 120 * ease(p), 3, 1 - p, C.gold[0]); crack(x, o.y, o.f, 90, C.gold[0], 1 - p, 11); });
        for (let i = 0; i < 8; i++) part('chip', x, o.y, 10, rnd(-200, 200), rnd(-60, 60), rnd(220, 420), 0.9, '#b9a184', rnd(3, 5)); burst(x, o.y, 36, 10, C.gold[0], 380, 0.45); }, 110); },
    ripo: o => { slash(o, -0.9, 0.6, 140, 30, 0.22, C.pink, { sy: 0.6 }); const x = o.x + o.f * 150; add(0.3, 1, p => { star4(x, o.y, 44, 60 * (1 - p * 0.5), '#ffffff', 1 - p, p * 2); flash(x, o.y, 44, 60, C.pink[0], 0.6 * (1 - p)); }); burst(x, o.y, 44, 10, C.pink[0], 380, 0.4); },
    cry: o => { add(0.7, 1, p => { for (let k = 0; k < 3; k++) { const q = p * 1.4 - k * 0.2; if (q < 0 || q > 1) continue; const g = V.g; g.globalCompositeOperation = 'lighter';
          for (const [lw, al] of [[10, 0.2], [4, 0.6], [1.5, 1]]) { g.globalAlpha = al * (1 - q); g.strokeStyle = k ? C.orange[0] : '#ffffff'; g.lineWidth = lw * V.s; g.beginPath(); g.ellipse(SX(o.x), SY(o.y, 70), (30 + 220 * q) * V.s, (20 + 150 * q) * V.s, 0, -2.4, -0.7); g.stroke(); g.beginPath(); g.ellipse(SX(o.x), SY(o.y, 70), (30 + 220 * q) * V.s, (20 + 150 * q) * V.s, 0, 0.7 + Math.PI - 0.7 * 2, Math.PI + 0.7); g.stroke(); }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
        for (const [mx, my] of o.list || []) { const q = Math.min(1, p * 3); const g = V.g, X = SX(mx), Y = SY(my, 110 + 10 * Math.sin(p * 20)); g.globalAlpha = 1 - Math.max(0, p - 0.7) / 0.3; g.font = `900 ${Math.round(26 * V.s * q)}px system-ui`; g.textAlign = 'center'; g.lineWidth = 4 * V.s; g.strokeStyle = '#3a1408'; g.strokeText('!', X, Y); g.fillStyle = '#ff5a3a'; g.fillText('!', X, Y); g.globalAlpha = 1; } });
      add(0.7, 0, p => ringG(o.x, o.y, 300 * ease(p), 3, 1 - p, C.orange[0])); },
    banner: o => { const T = o.T || 10, bx = o.x + (o.f || 1) * 40, by = o.y; E.bannerRing({ x: bx, y: by, T, r: o.r || 300 });
      add(T, 1, p => { const im = FLAG(); if (!im) return; const tt = p * T, up = ease(Math.min(1, tt / 0.25)), out = Math.min(1, (T - tt) / 0.3), h = 150 * up, w = h * 201 / 300, fr = Math.floor(tt * 7) % 4, g = V.g;
        g.globalAlpha = out; g.drawImage(im, fr * 201, 0, 201, 300, SX(bx) - w * 0.201 * V.s, SY(by) - h * V.s, w * V.s, h * V.s); g.globalAlpha = 1; });
      for (let i = 0; i < 6; i++) part('chip', bx, by, 6, rnd(-120, 120), rnd(-40, 40), rnd(120, 260), 0.7, '#9c8466', rnd(2, 3.5)); },
    bannerRing: o => { const T = o.T || 10, r = o.r || 300; add(T, 0, p => { const tt = p * T, al = Math.min(1, tt / 0.4) * Math.min(1, (T - tt) / 0.5); const g = V.g; g.setLineDash([12 * V.s, 10 * V.s]); g.lineDashOffset = -tt * 30 * V.s; ringG(o.x, o.y, r, 1.6, al * (0.55 + 0.25 * Math.sin(tt * 4)), C.gold[0]); g.setLineDash([]);
        if (Math.random() < 0.15) part('mote', o.x + rnd(-r, r) * 0.8, o.y + rnd(-r, r) * 0.5, 4, 0, 0, rnd(40, 80), 1, C.gold[0], rnd(3, 5)); }); },
    // puppetry
    pstring: o => { const hx = o.x + o.f * 14, tx = o.tx != null ? o.tx : o.x + o.f * 240, ty = o.ty != null ? o.ty : o.y;
      add(0.55, 1, p => { const out = ease(p / 0.3), vib = p > 0.3 && p < 0.7 ? Math.sin(p * 90) * 6 * (0.7 - p) : 0, al = p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
        for (let k = -1; k <= 1; k++) { const ex = hx + (tx - hx) * out, ey = o.y + (ty - o.y) * out + k * 14; const g = V.g; g.globalCompositeOperation = 'lighter';
          for (const [lw, aa, c] of [[6, 0.25, C.puppet[0]], [2.5, 0.6, C.puppet[0]], [1, 1, C.puppet[1]]]) { g.globalAlpha = aa * al; g.strokeStyle = c; g.lineWidth = lw * V.s; g.beginPath(); g.moveTo(SX(hx), SY(o.y, 50)); g.quadraticCurveTo(SX((hx + ex) / 2), SY((o.y + ey) / 2, 70 + k * 10 + vib), SX(ex), SY(ey, 40)); g.stroke(); }
          g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (p < 0.35) flash(ex, ey, 40, 14, C.puppet[0], 0.8); }
        if (p > 0.7 && Math.random() < 0.8) part('mote', hx + (tx - hx) * Math.random(), o.y + (ty - o.y) * Math.random(), rnd(40, 70), 0, 0, rnd(20, 50), 0.5, C.puppet[0], rnd(3, 5)); }); },
    pweb: o => { const tx = o.tx != null ? o.tx : o.x + o.f * 160, ty = o.ty != null ? o.ty : o.y, r = o.r || 180, T = o.T || 2, fly = 0.22;
      add(fly + T, 0, (p, L) => { const t = p * (fly + T); if (t < fly) return; const q = ease((t - fly) / 0.25), al = Math.min(1, (fly + T - t) / 0.6), g = V.g;
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = C.puppet[0];
        for (const [lw, aa] of [[5, 0.2], [1.6, 0.8]]) { g.globalAlpha = aa * al; g.lineWidth = lw * V.s; g.beginPath();
          for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; g.moveTo(SX(tx), SY(ty)); g.lineTo(SX(tx + Math.cos(a) * r * q), SY(ty + Math.sin(a) * r * 0.7 * q)); }
          for (const rk of [0.35, 0.65, 0.95]) { for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU, x = SX(tx + Math.cos(a) * r * q * rk), y = SY(ty + Math.sin(a) * r * 0.7 * q * rk); i ? g.lineTo(x, y) : g.moveTo(x, y); } } g.stroke(); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
      add(fly, 1, p => { const x = o.x + (tx - o.x) * p, y = o.y + (ty - o.y) * p; flash(x, y, 60 * Math.sin(p * Math.PI) + 20, 30, C.puppet[0], 0.9); });
      setTimeout(() => burst(tx, ty, 10, 10, C.puppet[0], 300, 0.5), fly * 1000); },
    puppet: o => { const tx = o.tx, ty = o.ty; E.pstring(o);
      setTimeout(() => { add(0.9, 0, p => { for (let k = 0; k < 2; k++) ringG(tx, ty, 50 + k * 22 + 10 * Math.sin(p * 12), 2, (1 - p) * (0.7 + 0.3 * Math.sin(p * 20)), C.puppet[0]); });
        add(0.5, 1, p => flash(tx, ty, 40, 80, C.puppet[0], 0.6 * (1 - p))); for (let i = 0; i < 12; i++) part('mote', tx + rnd(-40, 40), ty + rnd(-14, 14), 4, 0, 0, rnd(60, 140), rnd(0.5, 0.9), C.puppet[0], rnd(3, 6)); }, 250); },
    summon: o => { add(0.45, 0, p => ringG(o.x, o.y, 50 * ease(p), 3, 1 - p, C.puppet[0])); add(0.25, 1, p => flash(o.x, o.y, 30, 60, C.puppet[0], 0.7 * (1 - p)));
      for (let i = 0; i < 7; i++) part('chip', o.x, o.y, 20, rnd(-140, 140), rnd(-50, 50), rnd(150, 320), 0.8, '#c99a62', rnd(2.5, 4)); for (let i = 0; i < 4; i++) part('smoke', o.x + rnd(-20, 20), o.y, 10, rnd(-40, 40), 0, 0, 0.6, '', rnd(14, 22), 0); },
    curtain: o => { const tx = o.tx, ty = o.ty; add(0.6, 1, p => { const g = V.g, q = ease(p / 0.6), al = p > 0.75 ? (1 - p) / 0.25 : 1, w = 90, h = 150;
        g.globalCompositeOperation = 'lighter';
        for (const sd of [-1, 1]) { g.globalAlpha = 0.55 * al; g.fillStyle = C.pink[0]; g.beginPath(); const x0 = tx + sd * w, xi = tx + sd * w * (1 - q);
          g.moveTo(SX(x0), SY(ty, h)); for (let i = 0; i <= 8; i++) { const yy = h * (1 - i / 8); g.lineTo(SX(xi + sd * Math.sin(i + p * 10) * 6), SY(ty, yy)); } g.lineTo(SX(x0), SY(ty, 0)); g.closePath(); g.fill(); }
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; if (p > 0.55 && p < 0.7) flash(tx, ty, 60, 120, '#ffffff', 0.8); });
      setTimeout(() => burst(tx, ty, 50, 14, C.pink[0], 420, 0.5), 360); },
  };

  window.SFX2 = {
    has: id => !!E[id],
    play(id, o) { if (E[id]) E[id](Object.assign({ f: 1 }, o)); },
    step(dt) { for (let i = FX.length - 1; i >= 0; i--) { const e = FX[i]; e.t += dt; if (e.t >= e.T) FX.splice(i, 1); } stepParts(dt); },
    draw(g, X, Y, s, layer) { V = { g, X, Y, s }; g.save(); for (const e of FX) if (e.L === layer || e.L === 2) e.d(Math.min(1, e.t / e.T), layer); drawParts(layer); g.restore(); },
  };
})();
