// SKFX: skill effects drawn by code, very exaggerated (owner 2026-12-11: particles, glow, shockwave, smoke, scale punch, shake, distortion).
// Every effect is a pure function of time t (seeded random, no state), so the editor can scrub and the game can replay.
// def = { name, life, defaults: { key: [value, min, max, 'label'] | ['#colour', 'label'] | [true, 'label'] }, draw(ctx, x, y, face, t, P, k, o, c) -> camera request }
// x, y = the hero's feet (world px, 1 m = 51.2 px, hero 82 px tall), P = [glow, core, dark], k = size, c = settings.
(function () {
  const S = window.SKFX = { list: [], fx: {}, H: {} };
  S.add = (id, def) => { def.id = id; def.defaults = def.defaults || {}; if (!def.defaults.grade) def.defaults.grade = [0.55, 0, 1, 'ย้อมจอให้มืดลงตอนใช้สกิล']; S.fx[id] = def; S.list.push(id); };
  S.cfg = (id, over) => { const d = S.fx[id].defaults, c = {}; for (const k in d) c[k] = d[k][0]; return Object.assign(c, over || {}); };
  S.PAL = { steel: ['#7fd4ff', '#ffffff', '#1c3c78'], gold: ['#ffc94a', '#fff6d8', '#7a3a08'], fire: ['#ff7a2a', '#fff0b0', '#7a1206'],
    ice: ['#7fe6ff', '#f2feff', '#16508a'], bolt: ['#c39bff', '#ffffff', '#36127a'], poison: ['#9cf04a', '#f4ffd0', '#265a0c'], blood: ['#ff3d4f', '#ffe0e0', '#5a0614'],
    shadow: ['#a56bff', '#f2e6ff', '#2a0f55'], paper: ['#ffd98a', '#fffaf0', '#6a4a20'], earth: ['#f0a85a', '#fff0d0', '#5a3410'], time: ['#6fffd0', '#ffffff', '#0f5a4a'], pink: ['#ff7ad0', '#fff0fa', '#6a1050'] };
  // draw one effect; returns the camera request {shake, zoom, flash, flashColor}
  S.draw = (id, ctx, x, y, face, t, P, k, o, c) => { const d = S.fx[id]; if (!d) return null; c = c || S.cfg(id); o = o || {};
    if (t < 0 || t > (o.T || d.life)) return null; ctx.save(); let r; try { r = d.draw(ctx, x, y, face, t, P || S.PAL.steel, k || 1, o, c); } finally { ctx.restore(); } return r || null; };

  // ---------- helpers ----------
  const H = S.H, TAU = Math.PI * 2;
  H.cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  H.ease = v => 1 - Math.pow(1 - H.cl(v), 3);
  H.easeIn = v => Math.pow(H.cl(v), 2);
  H.back = v => { v = H.cl(v); const s = 2.2; return 1 + (s + 1) * Math.pow(v - 1, 3) + s * Math.pow(v - 1, 2); };   // overshoot = scale punch
  H.win = (t, a, b) => H.cl((t - a) / (b - a));
  H.rnd = (seed, i) => { let h = (seed * 374761393 + i * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  H.mix = (a, b, m) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * m)).join(',') + ')'; };
  H.rgba = (c, a) => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return 'rgba(' + v.join(',') + ',' + Math.max(0, Math.min(1, a)) + ')'; };

  // soft radial light (additive)
  // soft light: a saturated colour body (normal blend, keeps its colour on bright ground) + a small additive core
  H.glow = (g, x, y, r, col, a, sy) => { if (a <= 0 || r <= 0) return; g.save(); g.translate(x, y); g.scale(1, sy || 1);
    let gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, H.rgba(col, a * 0.55)); gr.addColorStop(0.45, H.rgba(col, a * 0.28)); gr.addColorStop(1, H.rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter';
    gr = g.createRadialGradient(0, 0, 0, 0, 0, r * 0.45); gr.addColorStop(0, H.rgba(col, a * 0.5)); gr.addColorStop(1, H.rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * 0.45, 0, TAU); g.fill(); g.restore(); };

  // glowing crescent slash in a tilted plane. p = sweep 0..1 (leading edge), fade = 0..1 (tail eaten + dim), pop = scale punch
  // o: cx cy r w a0 a1 tilt sy P glow core taper pop
  H.slash = (g, o, p, fade) => { if (p <= 0 || fade >= 1) return; const n = 40, A0 = o.a0, A1 = o.a0 + (o.a1 - o.a0) * H.cl(p), tail = A0 + (A1 - A0) * H.cl(fade * 1.15);
    if (Math.abs(A1 - tail) < 1e-3) return; const pop = o.pop || 1;
    const pts = (wk, rk) => { const out = [], inn = []; for (let i = 0; i <= n; i++) { const u = i / n, a = tail + (A1 - tail) * u, th = Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)), 0.7) * (0.25 + 0.75 * u);
        const w0 = o.w * pop * th * (1 - fade * 0.6), w = w0 * wk, R = o.r * pop * rk + (w - w0) / 2; out.push([Math.cos(a) * R, Math.sin(a) * R]); inn.push([Math.cos(a) * (R - w), Math.sin(a) * (R - w)]); } return out.concat(inn.reverse()); };
    const poly = P => { g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
    g.save(); g.translate(o.cx, o.cy); g.rotate(o.tilt || 0); g.scale(1, o.sy || 1); const al = 1 - fade;
    // dark under-shape so it reads on bright ground
    g.globalAlpha = 0.45 * al; g.fillStyle = o.P[2]; poly(pts(1.15, 1.02)); g.fill();
    g.globalCompositeOperation = 'lighter';
    const NG = Math.max(12, Math.min(40, Math.round(o.w * pop / 3))); for (let i = NG; i >= 1; i--) { g.globalAlpha = (o.glow || 1) * 0.54 / NG * al; g.fillStyle = o.P[0]; poly(pts(1 + i * 1.56 / NG, 1)); g.fill(); }
    // body + white core = one radial gradient across the blade width (layered fills showed as stripes)
    { const Ro = o.r * pop, wm = o.w * pop * (1 - fade * 0.6), Ri = Math.max(0, Ro - wm), gr = g.createRadialGradient(0, 0, Ri, 0, 0, Ro + 1), cr = Math.min(1.5, o.core == null ? 1 : o.core);
      gr.addColorStop(0, H.rgba(o.P[0], 0)); gr.addColorStop(0.35, H.rgba(o.P[0], 0.55)); gr.addColorStop(0.7, H.rgba(o.P[1], 0.75 * cr)); gr.addColorStop(0.9, H.rgba(o.P[1], Math.min(1, cr)));
      gr.addColorStop(1, H.rgba(o.P[0], 0.7)); g.globalAlpha = al; g.fillStyle = gr; poly(pts(1, 1)); g.fill(); }
    g.restore(); };

  // where the leading edge of a slash is (world px)
  H.slashPt = (o, p) => { const a = o.a0 + (o.a1 - o.a0) * H.cl(p), R = o.r * (o.pop || 1), x = Math.cos(a) * R, y = Math.sin(a) * R * (o.sy || 1), c = Math.cos(o.tilt || 0), s = Math.sin(o.tilt || 0);
    return [o.cx + x * c - y * s, o.cy + x * s + y * c, a]; };

  // particles as functions of time: n pieces from (x, y), direction dir ± spread, speed, gravity, drag, life
  // kind: 'spark' (streak), 'ember' (dot that flickers), 'shard' (diamond), 'line' (speed line)
  H.parts = (g, seed, t, o) => { if (t < 0) return; const n = Math.round(o.n); g.save(); g.globalCompositeOperation = o.add === false ? 'source-over' : 'lighter';
    for (let i = 0; i < n; i++) { const r1 = H.rnd(seed, i), r2 = H.rnd(seed, i + 999), r3 = H.rnd(seed, i + 1999), lf = o.life * (0.55 + 0.45 * r3), tt = t - (o.stagger || 0) * r2;
      if (tt < 0 || tt > lf) continue; const a = o.dir + (r1 - 0.5) * 2 * o.spread, sp = o.speed * (0.4 + 0.6 * r2), dr = o.drag || 2,
        d = sp * (1 - Math.exp(-dr * tt)) / dr, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d * (o.sy || 1) + 0.5 * (o.grav || 0) * tt * tt,
        f = 1 - tt / lf, sz = o.size * (0.5 + r3) * (o.shrink === false ? 1 : 0.3 + 0.7 * f), col = r1 > 0.6 ? o.c2 || o.c1 : o.c1;
      g.globalAlpha = Math.min(1, f * 1.4) * (o.alpha || 1); g.fillStyle = col; g.strokeStyle = col;
      if (o.kind === 'spark' || o.kind === 'line') { if (i % 2) continue; const v = sp * Math.exp(-dr * tt), vx = Math.cos(a) * v, vy = Math.sin(a) * v * (o.sy || 1) + (o.grav || 0) * tt, L = (o.kind === 'line' ? 0.05 : 0.03) * (o.stretch || 1),
          tx = x - vx * L, ty = y - vy * L, len = Math.hypot(x - tx, y - ty); if (len < 1) continue; const nx = -(y - ty) / len, ny = (x - tx) / len, W = sz * 1.1;
        g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(x - (x - tx) * 0.25 + nx * W, y - (y - ty) * 0.25 + ny * W, x, y); g.quadraticCurveTo(x - (x - tx) * 0.25 - nx * W, y - (y - ty) * 0.25 - ny * W, tx, ty); g.fill(); }
      else if (o.kind === 'shard') { g.save(); g.translate(x, y); g.rotate(a + tt * 9 * (r1 - 0.5)); g.beginPath(); g.moveTo(sz * 1.6, 0); g.lineTo(0, sz * 0.5); g.lineTo(-sz * 1.2, 0); g.lineTo(0, -sz * 0.5); g.closePath(); g.fill(); g.restore(); }
      else { g.beginPath(); g.arc(x, y, sz * (0.75 + 0.25 * Math.sin(tt * 40 + i)), 0, TAU); g.fill(); } }
    g.restore(); };

  // expanding ring (shockwave). sy = 0.62 for the ground
  H.ring = (g, x, y, t, o) => { if (t < 0 || t > o.life) return; const u = t / o.life, r = o.r0 + (o.r1 - o.r0) * H.ease(u), w = Math.max(4, o.w * 2.6) * (1 - u * 0.5), a = (1 - u) * (1 - u * 0.3);
    if (r <= 1) return; const ri = Math.max(0, r - w * 2.2); g.save(); g.translate(x, y); g.scale(1, o.sy || 1);
    // body: transparent inside, colour toward the edge, soft outside = a wave of light, not a line
    let gr = g.createRadialGradient(0, 0, ri, 0, 0, r + w * 0.6); gr.addColorStop(0, H.rgba(o.c1, 0)); gr.addColorStop(0.72, H.rgba(o.c1, 0.42 * a)); gr.addColorStop(0.86, H.rgba(o.c1, 0.6 * a)); gr.addColorStop(1, H.rgba(o.c1, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r + w * 0.6, 0, TAU); g.arc(0, 0, ri, 0, TAU, true); g.fill();
    // bright leading edge (one soft additive band)
    g.globalCompositeOperation = 'lighter'; gr = g.createRadialGradient(0, 0, Math.max(0, r - w * 0.5), 0, 0, r + w * 0.25); const c2 = o.c2 || '#ffffff';
    gr.addColorStop(0, H.rgba(c2, 0)); gr.addColorStop(0.6, H.rgba(c2, 0.45 * a)); gr.addColorStop(1, H.rgba(c2, 0)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r + w * 0.25, 0, TAU); g.arc(0, 0, Math.max(0, r - w * 0.5), 0, TAU, true); g.fill(); g.restore(); };

  // soft filled rim of a ground area (replaces thin outline strokes): colour fades in toward the edge
  H.rim = (g, x, y, r, col, a, sy, w) => { if (a <= 0 || r <= 2) return; w = w || r * 0.22; g.save(); g.translate(x, y); g.scale(1, sy || 0.62);
    const gr = g.createRadialGradient(0, 0, Math.max(0, r - w), 0, 0, r + w * 0.25); gr.addColorStop(0, H.rgba(col, 0)); gr.addColorStop(0.8, H.rgba(col, 0.55 * a)); gr.addColorStop(1, H.rgba(col, 0));
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r + w * 0.25, 0, TAU); g.arc(0, 0, Math.max(0, r - w), 0, TAU, true); g.fill(); g.restore(); };
  // soft smoke / dust puffs that rise and fade (normal blend, darkish)
  H.smoke = (g, seed, t, o) => { if (t < 0) return; g.save();
    for (let i = 0; i < Math.round(o.n); i++) { const r1 = H.rnd(seed, i + 77), r2 = H.rnd(seed, i + 177), r3 = H.rnd(seed, i + 277), lf = o.life * (0.6 + 0.4 * r3), tt = t - (o.stagger || 0) * r2;
      if (tt < 0 || tt > lf) continue; const u = tt / lf, a = o.dir + (r1 - 0.5) * 2 * o.spread, d = o.speed * H.ease(u) * (0.5 + 0.5 * r2),
        x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d * 0.62 - o.rise * u, R = o.size * (0.5 + 0.6 * r3) * (0.5 + 0.9 * H.ease(u));
      const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, H.rgba(o.col, o.alpha * (1 - u))); gr.addColorStop(1, H.rgba(o.col, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }
    g.restore(); };

  // four-point glint
  H.star = (g, x, y, r, col, a, rot) => { if (a <= 0) return; g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.rotate(rot || 0); g.globalAlpha = a; g.fillStyle = col;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.09, r, 0); g.quadraticCurveTo(0, r * 0.09, -r, 0); g.fill(); g.rotate(Math.PI / 2); } g.restore(); };

  // heat-haze / shock ripple: redraw thin strips of the scene snapshot with a sideways wobble inside an ellipse
  H.distort = (g, src, x, y, rx, ry, amp, t) => { if (!src || amp <= 0) return; const m = g.getTransform(), X = m.a * x + m.e, Y = m.d * y + m.f, RX = rx * m.a, RY = ry * m.d, step = 4;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.ellipse(X, Y, RX, RY, 0, 0, TAU); g.clip();
    for (let sy = Y - RY; sy < Y + RY; sy += step) { const e = 1 - Math.abs(sy - Y) / RY, dx = Math.sin(sy * 0.09 + t * 30) * amp * m.a * e;
      g.drawImage(src, X - RX, sy, RX * 2, step, X - RX + dx, sy, RX * 2, step); } g.restore(); };
  // where an OBJECT goes (ball, board, banner, glove, rail, ramp, puppet, arrow, bottle): drawn only in the editor (o.demo) as a dashed marker; the game draws the generated picture there later
  // object pictures by label (Codex 2026-12-11, skfx/pic/obj_*.webp): [file, height in radii, anchor 'b' = bottom on y + r, 'c' = centre]
  const OBJP = { 'ป้อมปืน': ['turret', 3.4, 'b'], 'กระสอบทราย': ['sandbag', 1.9, 'b'], 'ลำโพง': ['speaker', 3.2, 'b'], 'กลองชุด': ['drum', 3.0, 'b'], 'เตาหลอม': ['forge', 3.0, 'b'], 'ร่างแทน': ['decoy', 4.2, 'b'], 'มังกรกระดาษ': ['dragon', 2.6, 'c'], 'หนังสือยักษ์': ['book', 2.6, 'c'], 'แผ่นน้ำหนัก': ['plate', 2.6, 'c'], 'เสาประตูไฟ': ['goalpost', 4.0, 'b'], 'นาฬิกา': ['clock', 6.0, 'c'] }, OIM = {};
  const OBASE = (typeof document !== 'undefined' && document.currentScript && document.currentScript.src || '').replace(/skfx\.js.*$/, '') + 'pic/obj_';
  const objPic = n => { let i = OIM[n]; if (!i) { if (typeof Image === 'undefined') return null; i = OIM[n] = new Image(); i.src = OBASE + n + '.webp'; } return i.complete && i.naturalWidth ? i : null; };
  H.obj = (g, o, x, y, r, label) => { const op = OBJP[label], im = op && objPic(op[0]); if (im) { const h = r * op[1], w = h * im.naturalWidth / im.naturalHeight; g.drawImage(im, x - w / 2, op[2] === 'b' ? y + r - h : y - h / 2, w, h); return; } if (!o.demo) return; g.save(); g.setLineDash([4, 4]); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    g.setLineDash([]); g.font = '10px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.translate(x, y - r - 4); if (g.getTransform().a < 0) g.scale(-1, 1); g.fillText(label, 0, 0); g.restore(); };
})();
