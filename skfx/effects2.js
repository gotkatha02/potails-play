// SKFX: every other skill effect of the game (sword, baseball, puppetry, skateboard, archery clubs + hits).
// Positions in o (tx, ty, px, py, L, r, list) are FORWARD-space offsets from the anchor: +x = the way the hero faces, y = down, feet = 0.
// Objects (ball, board, banner, glove, rail, ramp, puppets, arrows, bottle) are NOT drawn: only their light; H.obj marks the spot in the editor.
(function () {
  const S = window.SKFX, H = S.H, K = S.K, PI = Math.PI;

  // shared settings every effect gets
  const J = (extra, base) => Object.assign({
    size: [1, 0.4, 2.5, 'ขนาดรวม'], glow: [1.3, 0, 3, 'แสงเรือง'],
    sparks: [34, 0, 120, 'ประกาย'], shards: [14, 0, 60, 'เศษแสง'], embers: [18, 0, 60, 'ละอองลอยขึ้น'],
    wave: [1, 0, 3, 'คลื่นกระแทก'], smoke: [10, 0, 40, 'ควันฝุ่น'], smokeCol: ['#c9d6e8', 'สีควัน'],
    shake: [7, 0, 25, 'จอสั่น (px)'], zoom: [0.05, 0, 0.2, 'ซูมกระแทก'], flash: [0.15, 0, 0.35, 'แฟลช'], distort: [6, 0, 20, 'ภาพบิด (ไอร้อน)'] }, base || {}, extra);
  // settings of a slash (sword-like cut)
  const CUT = { width: [1, 0.3, 3, 'ความหนาแสงฟัน'], sweep: [0.09, 0.03, 0.3, 'ความเร็ววาด (วิ)'], fade: [0.26, 0.05, 1, 'เวลาจาง (วิ)'],
    core: [1, 0, 1.5, 'แกนขาว'], pop: [1.35, 1, 2, 'เด้งขยาย'], bigPop: [1.25, 1, 2, 'ท่าปิดใหญ่ขึ้น'], bigBurst: [1.6, 1, 3, 'ระเบิดท่าปิด'],
    edgeSparks: [26, 0, 80, 'ประกายจากคม'], after: [0, 0, 1, 'เงาซ้อน (เส้นที่ 2 ด้านใน)'], lines: [10, 0, 40, 'เส้นความเร็ว'] };
  const cam0 = P => ({ shake: 0, zoom: 0, flash: 0, flashColor: P[1], gradeColor: P[2] });
  const camHit = (cam, c, f, mul, fl) => { cam.shake = Math.max(cam.shake, c.shake * f * f * (mul || 1)); cam.zoom = Math.max(cam.zoom, c.zoom * f * f * (mul || 1)); if (fl) cam.flash = Math.max(cam.flash, c.flash * Math.max(0, (f - 0.65) / 0.35)); return cam; };
  const fwd = (g, x, y, face) => { g.translate(x, y); g.scale(face, 1); };
  const pal = (P, name, o) => o && o.keepPal ? P : S.PAL[name];

  // ---------- building blocks ----------
  // impact burst at (x, y) in the air; gy = the ground under it. B = strength. Returns 0..1 (1 = the moment of the hit)
  function burst(g, t, x, y, gy, s, c, P, seed, B, o, dir) {
    if (t < 0) return 0; B = B || 1; const f = H.cl(1 - t / 0.22);
    H.smoke(g, seed + 7, t, { n: c.smoke * B, x, y: gy, dir: dir || 0, spread: 1.6, speed: 120 * s * B, rise: 45 * s, size: 36 * s * B, life: 0.95, col: c.smokeCol, alpha: 0.4, stagger: 0.08 });
    if (t < 0.35) H.distort(g, o.src, x, y, (60 + 300 * t) * s * B, (40 + 180 * t) * s * B, c.distort * (1 - t / 0.35), t);
    H.glow(g, x, y, 100 * s * B * c.glow, P[0], 0.85 * f);
    H.glow(g, x, y, 42 * s * B, P[1], H.cl(1 - t / 0.1));
    H.star(g, x, y, 72 * s * B, P[1], f, 0.2); H.star(g, x, y, 42 * s * B, P[0], f, 0.98);
    H.parts(g, seed, t, { n: c.sparks * B, x, y, dir: dir || 0, spread: dir == null ? PI : 1.5, speed: 640 * s * B, drag: 3.5, grav: 380 * s, life: 0.55, size: 2.8 * s, kind: 'spark', c1: P[0], c2: P[1], stretch: 1.3 });
    H.parts(g, seed + 1, t, { n: c.shards * B, x, y, dir: -0.4, spread: 1.6, speed: 400 * s * B, drag: 2.5, grav: 720 * s, life: 0.75, size: 5 * s, kind: 'shard', c1: P[1], c2: P[0] });
    H.parts(g, seed + 2, t, { n: c.embers * B, x, y, dir: -PI / 2, spread: 1.6, speed: 170 * s, drag: 1.5, grav: -70 * s, life: 1, size: 3 * s, kind: 'ember', c1: P[0], c2: P[1] });
    H.ring(g, x, y, t, { r0: 10 * s, r1: 85 * s * B * c.wave, w: 6 * s, life: 0.26, c1: P[0], c2: P[1] });
    H.ring(g, x, gy, t - 0.03, { r0: 20 * s, r1: 175 * s * B * c.wave, w: 6 * s, life: 0.45, c1: P[0], c2: P[1], sy: 0.62 });
    return f;
  }
  // heavy hit on the ground at (x, y), radius r
  function slam(g, t, x, y, r, s, c, P, seed, o) {
    if (t < 0) return 0; const f = H.cl(1 - t / 0.25);
    H.smoke(g, seed + 7, t, { n: c.smoke * 1.8, x, y, dir: 0, spread: PI, speed: r * 0.9, rise: 55 * s, size: 44 * s, life: 1.1, col: c.smokeCol, alpha: 0.45, stagger: 0.06 });
    if (t < 0.4) H.distort(g, o.src, x, y - 20 * s, r * (0.5 + 1.2 * t), r * 0.62 * (0.5 + 1.2 * t), c.distort * (1 - t / 0.4), t);
    H.glow(g, x, y, r * 1.1 * c.glow, P[0], 0.7 * f, 0.62); H.glow(g, x, y - 20 * s, r * 0.45, P[1], H.cl(1 - t / 0.12));
    for (let i = 0; i < 1; i++) H.ring(g, x, y, t - i * 0.1, { r0: r * 0.15, r1: r * (1 + 0.3 * i) * c.wave, w: (12 - 4 * i) * s, life: 0.45 + i * 0.1, c1: P[0], c2: P[1], sy: 0.62 });
    H.parts(g, seed, t, { n: c.sparks * 1.4, x, y: y - 6 * s, dir: -PI / 2, spread: 1.3, speed: 700 * s, drag: 2.6, grav: 900 * s, life: 0.75, size: 3 * s, kind: 'spark', c1: P[0], c2: P[1], stretch: 1.2 });
    H.parts(g, seed + 1, t, { n: c.shards * 1.5, x, y, dir: 0, spread: PI, speed: r * 2.2, drag: 3, grav: 300 * s, life: 0.7, size: 5 * s, kind: 'shard', c1: P[1], c2: P[0], sy: 0.62 });
    H.parts(g, seed + 2, t, { n: c.embers, x, y: y - 10 * s, dir: -PI / 2, spread: 1.8, speed: 150 * s, drag: 1.4, grav: -60 * s, life: 1.1, size: 3 * s, kind: 'ember', c1: P[0], c2: P[1] });
    return f;
  }
  // glowing streak along the ground from x0 to x1 (a dash), revealed over dur
  function streak(g, t, x0, x1, y, w, s, c, P, seed, dur) {
    const rev = H.cl(t / dur), fade = H.cl((t - dur) / 0.35); if (fade >= 1) return; const xe = x0 + (x1 - x0) * H.ease(rev), xs = x0 + (x1 - x0) * H.ease(fade);
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 3; i >= 0; i--) { const ww = w * (1 + i * 0.7) * (1 - fade * 0.7); const gr = g.createLinearGradient(xs, 0, xe, 0); gr.addColorStop(0, H.rgba(P[0], 0)); gr.addColorStop(0.8, H.rgba(i ? P[0] : P[1], (i ? 0.22 : 0.95) * (1 - fade)));
      gr.addColorStop(1, H.rgba(P[1], (i ? 0.3 : 1) * (1 - fade))); g.fillStyle = gr; g.beginPath(); g.moveTo(xs, y); g.quadraticCurveTo((xs + xe) / 2, y - ww / 2, xe, y - ww * 0.15); g.lineTo(xe, y + ww * 0.15); g.quadraticCurveTo((xs + xe) / 2, y + ww / 2, xs, y); g.fill(); }
    g.restore();
    H.parts(g, seed, t, { n: c.lines * 2, x: (x0 + x1) / 2, y, dir: x1 > x0 ? 0 : PI, spread: 0.05, speed: 1100 * s, drag: 4, life: 0.25, size: 1.6 * s, kind: 'line', c1: P[1], stretch: 1.8, stagger: dur });
    H.glow(g, xe, y, 60 * s * c.glow, P[0], 0.8 * (1 - fade));
  }
  // straight tracer from (x0,y0) to (x1,y1)
  function tracer(g, t, x0, y0, x1, y1, w, s, c, P, seed, dur) {
    const rev = H.cl(t / dur), fade = H.cl((t - dur) / 0.3); if (fade >= 1 || t < 0) return; const ex = x0 + (x1 - x0) * H.ease(rev), ey = y0 + (y1 - y0) * H.ease(rev), sx = x0 + (ex - x0) * fade, sy = y0 + (ey - y0) * fade;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    [[3.2, P[0], 0.18], [1.8, P[0], 0.35], [1, P[0], 0.9], [0.35, P[1], 1]].forEach(([k, col, a]) => { g.strokeStyle = col; g.globalAlpha = a * (1 - fade); g.lineWidth = w * k * (1 - fade * 0.6); g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke(); });
    g.restore(); H.glow(g, ex, ey, 55 * s * c.glow, P[0], 0.9 * (1 - rev * 0.3) * (1 - fade)); H.star(g, ex, ey, 40 * s, P[1], 1 - fade, 0);
    H.parts(g, seed, t, { n: c.sparks, x: (x0 + x1) / 2, y: (y0 + y1) / 2, dir: -PI / 2, spread: PI, speed: 260 * s, drag: 3, grav: 300 * s, life: 0.45, size: 2.2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: dur });
  }
  // comet trail behind a moving object at (x, y) going toward angle a
  function trail(g, t, x, y, a, len, w, s, c, P, seed) {
    const bx = x - Math.cos(a) * len, by = y - Math.sin(a) * len;
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    [[2.6, P[0], 0.2], [1.4, P[0], 0.45], [0.55, P[1], 0.95]].forEach(([k, col, al]) => { const gr = g.createLinearGradient(bx, by, x, y); gr.addColorStop(0, H.rgba(col, 0)); gr.addColorStop(1, H.rgba(col, al)); g.strokeStyle = gr; g.lineWidth = w * k; g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); g.stroke(); });
    g.restore(); H.glow(g, x, y, w * 3.2 * c.glow, P[0], 0.8);
    H.parts(g, seed, t % 0.6, { n: c.embers, x, y, dir: a + PI, spread: 0.5, speed: 220 * s, drag: 3, grav: 120 * s, life: 0.45, size: 2.6 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: 0.6 });
  }
  // looping aura round the hero for T seconds (fade in / out)
  function aura(g, t, T, r, s, c, P, seed, hy) {
    const a = Math.min(1, t * 4, (T - t) * 2); if (a <= 0) return; g.save(); g.globalAlpha = a;
    H.glow(g, 0, 0, r * 1.3 * c.glow, P[0], 0.35, 0.62);
    H.ring(g, 0, 0, (t * 1.2) % 1, { r0: r * 0.6, r1: r * 1.25, w: 3 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 });
    g.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 3; k++) { const h = (hy || 30) * s + k * 22 * s, ph = t * (4 + k) + k * 2.1; g.lineCap = 'round';
      for (const back of [1, 0]) { g.beginPath(); for (let i = 0; i <= 24; i++) { const u = ph + i * 0.13, sx = Math.cos(u) * r * (0.75 + 0.1 * k), sy = -h + Math.sin(u) * r * 0.3; if ((Math.sin(u) < 0) !== !!back) continue; i ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }
        g.strokeStyle = back ? H.rgba(P[0], 0.25) : H.rgba(P[1], 0.75); g.lineWidth = (back ? 2 : 3) * s; g.stroke(); } }
    g.restore(); g.save(); g.globalAlpha = a;
    H.parts(g, seed, t % 1, { n: c.embers, x: 0, y: -10 * s, dir: -PI / 2, spread: 1.2, speed: 120 * s, drag: 1, grav: -40 * s, life: 1, size: 2.6 * s, kind: 'ember', c1: P[0], c2: P[1], stagger: 1 }); g.restore();
  }
  // looping ground zone at (x, y), radius r
  function zone(g, t, T, x, y, r, s, c, P, seed) {
    const a = Math.min(1, t * 4, (T - t) * 2); if (a <= 0) return; g.save(); g.globalAlpha = a;
    H.glow(g, x, y, r * c.glow, P[0], 0.45, 0.62);
    H.rim(g, x, y, r, P[0], 1, 0.62, r * 0.3); g.save(); g.globalCompositeOperation = 'lighter'; H.rim(g, x, y, r, P[1], 0.5, 0.62, 10 * s); g.restore(); g.restore(); g.save(); g.globalAlpha = a;
    for (let i = 0; i < 1; i++) H.ring(g, x, y, (t * 0.8 + i * 0.5) % 1, { r0: r * 0.2, r1: r, w: 3 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 });
    H.parts(g, seed, t % 1.2, { n: c.embers * 1.5, x, y, dir: -PI / 2, spread: 0.3, speed: 90 * s, drag: 0.6, grav: -30 * s, life: 1.2, size: 2.8 * s, kind: 'ember', c1: P[0], c2: P[1], stagger: 1.2 });
    for (let i = 0; i < 10; i++) { const u = H.rnd(seed, i) * PI * 2, d = Math.sqrt(H.rnd(seed, i + 50)) * r, ph = (t * 0.7 + H.rnd(seed, i + 90)) % 1;
      H.glow(g, x + Math.cos(u) * d, y + Math.sin(u) * d * 0.62 - ph * 40 * s, 10 * s, P[1], Math.sin(ph * PI) * 0.8); }
    g.restore();
  }
  // shout: rings expanding to r round the hero
  function shout(g, t, r, s, c, P, seed, o) {
    if (t < 0) return 0; const f = H.cl(1 - t / 0.25);
    for (let i = 0; i < 1; i++) { H.ring(g, 0, -45 * s, t - i * 0.08, { r0: 15 * s, r1: r * (0.22 + 0.06 * i), w: 5 * s, life: 0.4, c1: P[0], c2: P[1] }); H.ring(g, 0, 0, t - i * 0.06, { r0: 20 * s, r1: r * (1 + 0.1 * i) * c.wave, w: 5 * s, life: 0.55, c1: P[0], c2: P[1], sy: 0.62 }); }
    if (t < 0.45) H.distort(g, o.src, 0, -20 * s, r * (0.3 + 1.6 * t), r * 0.62 * (0.3 + 1.6 * t), c.distort * (1 - t / 0.45), t);
    H.parts(g, seed, t, { n: c.lines * 2.5, x: 0, y: -45 * s, dir: 0, spread: PI, speed: 1000 * s, drag: 3, life: 0.35, size: 2 * s, kind: 'line', c1: P[1], c2: P[0], stretch: 1.6 });
    H.glow(g, 0, -50 * s, 90 * s * c.glow, P[0], 0.8 * f); return f;
  }
  // power gathering into (x, y) over dur
  function gather(g, t, x, y, dur, s, c, P, seed) {
    const p = H.cl(t / dur), f = H.cl((t - dur) / 0.15); if (f >= 1) return; const a = 1 - f;
    for (let i = 0; i < Math.round(c.embers * 1.5); i++) { const u = H.rnd(seed, i) * PI * 2, st = H.rnd(seed, i + 40) * 0.6, q = H.cl((p - st) / (1 - st)); if (q <= 0 || q >= 1) continue;
      const d = (1 - H.easeIn(q)) * 120 * s, px = x + Math.cos(u) * d, py = y + Math.sin(u) * d; g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(i % 3 ? P[0] : P[1], a); g.lineWidth = 2 * s; g.lineCap = 'round';
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(u) * 14 * s, py + Math.sin(u) * 14 * s); g.stroke(); g.restore(); }
    H.glow(g, x, y, (20 + 60 * p) * s * c.glow, P[0], 0.9 * a); H.glow(g, x, y, (8 + 20 * p) * s, P[1], a); H.star(g, x, y, (20 + 50 * p) * s, P[1], a * (0.4 + 0.6 * p), t * 6);
    H.ring(g, x, y, (p * 3) % 1, { r0: 80 * s, r1: 10 * s, w: 2 * s, life: 1, c1: P[0], c2: P[1] });
  }
  // glowing thread from a to b
  function thread(g, x0, y0, x1, y1, w, P, a, wob, t) {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + Math.sin(t * 25) * wob;
    [[3, P[0], 0.25], [1, P[0], 0.8], [0.4, P[1], 1]].forEach(([k, col, al]) => { g.strokeStyle = col; g.globalAlpha = al * a; g.lineWidth = w * k; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); g.stroke(); });
    g.restore();
  }
  // play a cut from tri's toolkit
  const cut = (g, t, T0, geo, c, P, s, seed, big) => K.cut(g, t, T0, geo, c, P, s, seed, big);
  // simple helper: a whole-circle slash (spins)
  function ringCut(g, t, r, sy, w, s, c, P, seed, spinDir) {
    const sw = c.sweep * 2.4, p = H.cl(t / sw), fade = H.cl((t - sw) / c.fade); if (t < 0 || fade >= 1) return 0;
    const a0 = -PI * 0.6, o = { cx: 0, cy: -34 * s, r: r * s, w: w * s * c.width, a0, a1: a0 + PI * 2.1 * (spinDir || 1), tilt: 0, sy, P, glow: c.glow, core: c.core, pop: 1 + (c.pop - 1) * (1 - H.back(p)) };
    if (c.after > 0) { g.save(); g.globalAlpha = c.after; H.slash(g, Object.assign({}, o, { r: o.r * 0.82, w: o.w * 0.5 }), H.cl((t - sw * 0.2) / sw), H.cl((t - sw * 1.1) / c.fade)); g.restore(); }
    H.slash(g, o, p, fade); const [lx, ly, la] = H.slashPt(o, p);
    if (p < 1) H.parts(g, seed, t, { n: c.edgeSparks * 1.6, x: lx, y: ly, dir: la + PI / 2, spread: 0.6, speed: 460 * s, drag: 5, life: 0.3, size: 2.2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: sw });
    return p;
  }

  const DUMMY = { tx: 190, ty: 0 };
  S.K2 = { J, CUT, cam0, camHit, fwd, pal, burst, slam, streak, tracer, trail, aura, zone, shout, gather, thread, cut, ringCut };
  const T0 = o => o.tx != null ? o.tx : DUMMY.tx;

  // ================= SWORD CLUB =================
  S.add('dbl', { name: 'คมไขว้ (ฟันคู่)', life: 1.1, defaults: J(Object.assign({ gap: [0.2, 0.05, 0.5, 'เวลาฟันครั้งที่ 2'] }, CUT)),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face);
      [[0, { cx: 40, cy: -60, r: 150, w: 62, a0: -2.0, a1: 1.0, tilt: -0.35, sy: 0.6, hx: 150, hy: -30 }], [c.gap, { cx: 40, cy: -40, r: 150, w: 62, a0: 1.6, a1: -1.2, tilt: 0.3, sy: 0.6, hx: 155, hy: -45 }]]
        .forEach(([T, geo], i) => camHit(cam, c, cut(g, t, T, geo, c, P, s, 300 + i * 13, i === 1), i ? 1.3 : 1)); return cam; } });

  S.add('lacer', { name: 'กรีดโลหิต', life: 1.3, defaults: J(Object.assign({ gap: [0.22, 0.05, 0.5, 'เวลาฟันครั้งที่ 2'], blood: [24, 0, 80, 'หยดเลือด'] }, CUT), { smokeCol: ['#9a3a46', 'สีควัน'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P), B = pal(P, 'blood', o); fwd(g, x, y, face);
      [[0, { cx: 40, cy: -55, r: 155, w: 60, a0: -2.1, a1: 0.9, tilt: -0.5, sy: 0.55, hx: 150, hy: -35 }], [c.gap, { cx: 40, cy: -55, r: 155, w: 60, a0: -1.0, a1: 2.0, tilt: 0.5, sy: 0.55, hx: 150, hy: -40 }]]
        .forEach(([T, geo], i) => { camHit(cam, c, cut(g, t, T, geo, c, B, s, 320 + i * 11, i === 1), i ? 1.3 : 1);
          H.parts(g, 330 + i, t - T - c.sweep * 0.8, { n: c.blood, x: 150 * s, y: -38 * s, dir: -1.2, spread: 1.2, speed: 360 * s, drag: 1.2, grav: 1300 * s, life: 0.7, size: 3.6 * s, kind: 'ember', c1: '#c0182c', c2: '#ff5a6a', add: false }); });
      return cam; } });

  S.add('reave', { name: 'คลื่นกวาด', life: 1.1, defaults: J(Object.assign({ r: [150, 80, 300, 'รัศมีจากเกม (โตตามสแตก)'] }, CUT)),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, R = (o.r || c.r) * 1.5 / 225, cam = cam0(P); fwd(g, x, y, face);
      return camHit(cam, c, cut(g, t, 0, { cx: 0, cy: -34, r: 220 * R, w: 90, a0: -2.3, a1: 1.4, tilt: 0, sy: 0.42, hx: 200 * R, hy: -30 }, c, P, s, 340, 1)); } });

  S.add('ripo', { name: 'ปัดแล้วฟัน', life: 1.1, defaults: J(Object.assign({ parry: [1, 0, 2, 'แสงปัดดาบ'] }, CUT)),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face);
      const pf = H.cl(1 - t / 0.16) * c.parry; H.star(g, 40 * s, -55 * s, 80 * s * pf, P[1], pf, 0.6); H.glow(g, 40 * s, -55 * s, 60 * s * c.glow, P[0], 0.9 * pf); H.ring(g, 40 * s, -55 * s, t, { r0: 8 * s, r1: 70 * s, w: 5 * s, life: 0.2, c1: P[0], c2: P[1] });
      H.parts(g, 361, t, { n: c.sparks * 0.6, x: 40 * s, y: -55 * s, dir: PI, spread: 1, speed: 500 * s, drag: 4, grav: 400 * s, life: 0.35, size: 2.4 * s, kind: 'spark', c1: P[0], c2: P[1] });
      return camHit(cam, c, cut(g, t, 0.08, { cx: 40, cy: -60, r: 160, w: 70, a0: -2.2, a1: 0.9, tilt: -0.45, sy: 0.6, hx: 155, hy: -32 }, c, P, s, 360, 1), 1.4, 1); } });

  S.add('cleaveUp', { name: 'ดาบตัดสิน: ง้าง', life: 0.5, defaults: J({ dur: [0.36, 0.1, 1, 'เวลาง้าง (วิ)'], combo: [5, 0, 10, 'คอมโบ (ตัวอย่าง)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size * (1 + 0.04 * (o.combo != null ? o.combo : c.combo)); fwd(g, x, y, face);
      gather(g, t, -12 * s, -100 * s, c.dur, s, c, (o.combo != null ? o.combo : c.combo) > 0 ? S.PAL.gold : P, 380); return { shake: c.shake * 0.25 * H.cl(t / c.dur), zoom: 0, flash: 0 }; } });

  S.add('cleave', { name: 'ดาบตัดสิน', life: 1.6, defaults: J(Object.assign({ combo: [5, 0, 10, 'คอมโบ (ตัวอย่าง)'] }, CUT), { shake: [14, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.28, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const cb = o.combo != null ? o.combo : c.combo, s = k * c.size * (1 + 0.03 * cb), Pc = cb > 0 && !o.keepPal ? S.PAL.gold : P, cam = cam0(Pc); fwd(g, x, y, face);
      const f = cut(g, t, 0, { cx: 40, cy: -70, r: 175, w: 72, a0: -2.3, a1: 0.95, tilt: -0.2, sy: 0.72, hx: 165, hy: -10 }, c, Pc, s, 400, 1);
      slam(g, t - c.sweep, 165 * s, 0, 115 * s, s, c, Pc, 410, o); return camHit(cam, c, f, 1, 1); } });

  // hit on one monster: the game calls this for every monster the spin hits (fx3.js SKHIT), the editor for the dummies inside the ring
  S.spinHit = (g, t, x, y, s, c, P, seed) => burst(g, t, x, y - 40 * s, y, s, Object.assign({}, c, { smoke: c.smoke * 0.3, sparks: c.sparks * 0.45, shards: c.shards * 0.4, embers: c.embers * 0.3 }), P, seed, c.hitB, {}, null);
  S.add('spin', { name: 'วงดาบพายุ', life: 1.1, defaults: J(Object.assign({}, CUT), { shake: [9, 0, 25, 'จอสั่น (px)'], R: [175, 100, 320, 'รัศมีวง (ในเกมโดนถึง 170)'], hitB: [0.55, 0, 1.5, 'ประกายบนตัวที่โดน'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face);
      if (o.demo) [[190, 0], [235, -60], [250, 60], [310, -15], [345, 45]].forEach((d, i) => { if (Math.hypot(d[0], d[1] / 0.7) < c.R + 25) S.spinHit(g, t - c.sweep * 2.2, d[0] * s, d[1] * s, s, c, P, 460 + i * 7); });
      const p = ringCut(g, t, c.R, 0.5, 80 * c.R / 245, s, c, P, 420, 1);
      slam(g, t - c.sweep * 2.2, 0, 0, c.R * 1.04 * s, s, Object.assign({}, c, { sparks: c.sparks * 0.7 }), P, 430, o);
      H.parts(g, 440, t - c.sweep, { n: c.sparks * 1.5, x: 0, y: -34 * s, dir: 0, spread: PI, speed: 720 * s, drag: 3, grav: 300 * s, life: 0.55, size: 2.6 * s, kind: 'spark', c1: P[0], c2: P[1], stretch: 1.4, sy: 0.5 });
      return camHit(cam, c, H.cl(1 - (t - c.sweep * 2.2) / 0.25) * (t > c.sweep * 2.2 ? 1 : 0)); } });

  S.add('waveCast', { name: 'คลื่นคมลม: ปล่อย', life: 0.4, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const f = H.cl(1 - t / 0.25);
      H.glow(g, 40 * s, -45 * s, 70 * s * c.glow, P[0], f); H.star(g, 40 * s, -45 * s, 60 * s, P[1], f, 0); H.ring(g, 40 * s, -45 * s, t, { r0: 6 * s, r1: 80 * s * c.wave, w: 5 * s, life: 0.3, c1: P[0], c2: P[1] });
      H.parts(g, 450, t, { n: c.lines, x: 40 * s, y: -45 * s, dir: 0, spread: 0.2, speed: 900 * s, drag: 4, life: 0.25, size: 1.8 * s, kind: 'line', c1: P[1], stretch: 1.6 }); return { shake: c.shake * 0.3 * f, zoom: 0, flash: 0 }; } });

  // owner 2026-12-11: no stroked rod trail, no ring outline; the wave = one glowing crescent + fading afterimages of itself behind it
  function flyWave(g, t, life, speed, max, scale, s, c, P, seed, o) {
    const d = o.px != null ? o.px : Math.min(max, speed * t), y0 = o.py != null ? o.py : 0, a = Math.min(1, t * 10, (life - t) * 4); if (a <= 0) return;
    const R = 70 * scale * s, cx = d * s, cy = y0 * s - 45 * s, moving = o.px != null || speed * t < max; g.save(); g.globalAlpha = a;
    if (o.src) H.distort(g, o.src, cx - R * 0.6, cy, R * 0.9, R * 1.1, c.distort * 0.6, t);
    H.glow(g, cx - R * 0.5, cy, R * 1.1 * c.glow, P[0], 0.22, 0.75);
    const cres = (x, k, al) => { g.save(); g.globalAlpha = a * al; H.slash(g, { cx: x - R * 0.55, cy, r: R * k, w: 34 * s * scale * c.width * k, a0: -1.25, a1: 1.25, tilt: 0, sy: 1, P, glow: c.glow, core: al < 1 ? 0 : c.core, pop: 1 + 0.06 * Math.sin(t * 40) }, 1, 0); g.restore(); };
    if (moving) for (let i = c.ghosts; i >= 1; i--) cres(cx - i * R * c.ghostGap, 1 - i * 0.06, 0.2 * Math.pow(0.5, i - 1));
    cres(cx, 1, 1);
    H.parts(g, seed + 1, t % 0.5, { n: c.sparks * 0.5, x: cx, y: cy, dir: PI, spread: 0.9, speed: 260 * s, drag: 3, life: 0.35, size: 2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: 0.5 });
    g.restore();
  }
  S.add('wave', { name: 'คลื่นคมลม', life: 1.0, defaults: J({ speed: [900, 200, 1400, 'ความเร็วคลื่น (การ์ด 18 ม./วิ = 920)'], scale: [1, 0.4, 2.5, 'ขนาดคลื่น'], ghosts: [0, 0, 6, 'เงาคลื่นตามหลัง'], ghostGap: [0.22, 0.1, 1, 'ระยะห่างเงา'],
      range: [310, 150, 600, 'ระยะบิน'], hitB: [0.55, 0, 1.5, 'ประกายบนตัวที่โดน'] }, CUT),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const life = c.range / c.speed + 0.12;
      if (o.demo) [[190, 0], [235, -60], [250, 60], [310, -15], [345, 45]].forEach((d, i) => { if (Math.abs(d[1]) < 40 && d[0] < c.range + 30) S.spinHit(g, t - (d[0] - 20) / c.speed, d[0] * s, d[1] * s, s, c, P, 470 + i * 7); });
      flyWave(g, t, life, c.speed, c.range, c.scale, s, c, P, 460, o); return null; } });
  S.add('windWave', { name: 'ดาบห่มลม: คลื่นเล็ก', life: 0.8, defaults: J({ speed: [560, 200, 1200, 'ความเร็วคลื่น'], scale: [0.65, 0.3, 2, 'ขนาดคลื่น'] }, CUT),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); flyWave(g, t, 0.75, c.speed, 380, c.scale, s, c, P, 470, o); return null; } });

  S.add('dash', { name: 'ฟันผ่านลม (พุ่ง)', life: 1.0, defaults: J(Object.assign({ len: [260, 80, 500, 'ระยะพุ่ง (ตัวอย่าง)'] }, CUT)),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, L = (o.tx != null ? o.tx : c.len) * s, cam = cam0(P); fwd(g, x, y, face);
      H.smoke(g, 481, t, { n: c.smoke * 1.5, x: L * 0.5, y: 0, dir: PI, spread: 0.6, speed: 160 * s, rise: 30 * s, size: 30 * s, life: 0.8, col: c.smokeCol, alpha: 0.35, stagger: 0.12 });
      streak(g, t, 0, L, -40 * s, 30 * s, s, c, P, 480, 0.1);
      camHit(cam, c, cut(g, t, 0.08, { cx: L / s - 60, cy: -50, r: 130, w: 64, a0: -1.9, a1: 1.0, tilt: -0.3, sy: 0.6, hx: L / s + 40, hy: -30 }, c, P, s, 490, 1)); return cam; } });

  S.add('shcrush', { name: 'โล่ถล่ม', life: 1.3, defaults: J({}, { shake: [15, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.25, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face);
      // shock cone pushed forward from the shield
      const q = H.cl(t / 0.18), fa = H.cl(1 - (t - 0.1) / 0.3); if (fa > 0) { g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 5; i++) { const r = (60 + 160 * q + i * 22) * s; g.strokeStyle = H.rgba(i ? P[0] : P[1], 0.7 * fa * (1 - i * 0.15)); g.lineWidth = (8 - i) * s; g.beginPath(); g.ellipse(30 * s, -40 * s, r * 0.55, r * 0.75, 0, -0.9, 0.9); g.stroke(); } g.restore(); }
      H.obj(g, o, 50 * s, -48 * s, 26 * s, 'โล่');
      camHit(cam, c, burst(g, t, 150 * s, -45 * s, 0, s, c, P, 500, 1.5, o, 0), 1.6, 1); slam(g, t - 0.03, 150 * s, 0, 130 * s, s, c, P, 510, o); return cam; } });

  // owner 2026-12-11: same soft light as the approved slashes. Cast = two wind crescents spiral up round the hero; while it lasts = three short
  // wind ribbons circle him at different heights (back half dim, front half bright), a few light motes rise. Calm, no rings, no stroked lines.
  S.add('flow', { name: 'สายลมระบำ', life: 10, defaults: J({ T: [10, 1, 20, 'เวลา (วิ)'], r: [58, 30, 140, 'รัศมีลม'], spd: [3.2, 1, 8, 'ความเร็วลมหมุน'], rib: [3, 1, 5, 'จำนวนสายลม'],
      ribW: [30, 3, 60, 'ความหนาสายลม'], ribL: [1.7, 0.4, 3, 'ความยาวสายลม'], castR: [70, 30, 150, 'รัศมีลมตอนร่าย'], loopA: [0.8, 0.1, 1, 'ความสว่างตอนค้าง'] }, { embers: [6, 0, 30, 'ละอองลอยขึ้น'], glow: [0.8, 0, 3, 'แสงเรือง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T; fwd(g, x, y, face);
      const env = Math.min(1, t * 3, (T - t) * 2); if (env <= 0) return null;
      const rib = (cy, r, a0, len, w, al, back) => { if (back) return; const sn = Math.sin(a0 + len / 2);   // drawn whole; the part going behind the hero is dimmer
        g.save(); g.globalAlpha = al * (0.55 + 0.45 * Math.max(0, sn)); H.slash(g, { cx: 0, cy, r, w, a0, a1: a0 + len, tilt: 0, sy: 0.42, P, glow: c.glow, core: 0.5 + 0.5 * Math.max(0, sn), pop: 1 }, 1, 0); g.restore(); };
      const loop = back => { for (let i = 0; i < c.rib; i++) { const h = (14 + i * 26) * s, ph = t * c.spd * (i % 2 ? -1 : 1) * (1 + i * 0.15) + i * 2.1, r = c.r * s * (1.05 - i * 0.12);
          rib(-h, r, ph, c.ribL, c.ribW * s * (1 - i * 0.15), c.loopA * Math.min(1, (t - 0.25) * 3) * env, back); } };
      // cast: two crescents spiral up from the feet in 0.5 s
      const cast = back => { const q = H.cl(t / 0.5); if (q >= 1) return; for (let j = 0; j < 2; j++) { const a0 = j * PI + q * 5, h = (6 + q * 80) * s;
          rib(-h, c.castR * s * (1 - q * 0.35), a0, 2.2 * (1 - q * 0.5), 16 * s * (1 - q * 0.6), H.cl(1 - q) * 1.0, back); } };
      cast(true); loop(true);
      H.glow(g, 0, 0, c.castR * 1.2 * s, P[0], (t < 0.6 ? 0.35 * H.cl(1 - t / 0.6) : 0) + 0.12 * env * H.cl((t - 0.3) * 3), 0.4);
      H.parts(g, 540 + Math.floor(t / 0.8), t % 0.8, { n: c.embers, x: 0, y: -10 * s, dir: -PI / 2, spread: 1.1, speed: 70 * s, drag: 0.4, life: 0.8, size: 1.8 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: 0.7 });
      cast(false); loop(false);
      return null; } });
  // owner 2026-12-11: like สายลมระบำ but small and wrapped round the sword hand (soft wind crescents, no stroked lines)
  S.add('wind', { name: 'ดาบห่มลม', life: 15, defaults: J({ T: [15, 1, 30, 'เวลา (วิ)'], r: [30, 12, 80, 'รัศมีลมที่ดาบ'], spd: [7, 2, 14, 'ความเร็วลมหมุน'], rib: [2, 1, 4, 'จำนวนสายลม'],
      ribW: [16, 4, 40, 'ความหนาสายลม'], ribL: [1.9, 0.6, 3, 'ความยาวสายลม'], hx: [30, -20, 80, 'ตำแหน่งมือ (หน้า)'], hy: [-34, -90, 0, 'ตำแหน่งมือ (สูง)'], loopA: [0.75, 0.1, 1, 'ความสว่างตอนค้าง'] },
      { embers: [4, 0, 20, 'ละอองลอยขึ้น'], glow: [0.8, 0, 3, 'แสงเรือง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T; fwd(g, x, y, face);
      const env = Math.min(1, t * 3, (T - t) * 2); if (env <= 0) return null; const hx = c.hx * s, hy = c.hy * s;
      const rib = (cy, r, a0, len, w, al) => { const sn = Math.sin(a0 + len / 2); g.save(); g.globalAlpha = al * (0.55 + 0.45 * Math.max(0, sn));
        H.slash(g, { cx: hx, cy, r, w, a0, a1: a0 + len, tilt: -0.5, sy: 0.5, P, glow: c.glow, core: 0.5 + 0.5 * Math.max(0, sn), pop: 1 }, 1, 0); g.restore(); };
      // cast: one big crescent wraps in toward the hand
      const q = H.cl(t / 0.45); if (q < 1) { rib(hy, c.r * s * (2.6 - 1.6 * q), q * 6, 2.4 * (1 - q * 0.4), 18 * s * (1 - q * 0.5), 1 - q); H.glow(g, hx, hy, c.r * 2 * s, P[0], 0.4 * (1 - q), 0.4); }
      for (let i = 0; i < c.rib; i++) rib(hy + (i - (c.rib - 1) / 2) * 12 * s, c.r * s * (1 - i * 0.1), t * c.spd * (1 + i * 0.2) + i * PI, c.ribL, c.ribW * s * (1 - i * 0.12), c.loopA * env * H.cl((t - 0.2) * 3));
      H.glow(g, hx, hy, c.r * 1.4 * s, P[0], 0.15 * env, 0.45);
      H.parts(g, 530 + Math.floor(t / 0.8), t % 0.8, { n: c.embers, x: hx, y: hy, dir: -PI / 2, spread: 1.2, speed: 60 * s, drag: 0.4, life: 0.7, size: 1.6 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: 0.6 });
      return null; } });

  S.add('banner', { name: 'ธงชัย', life: 10, defaults: J({ T: [10, 1, 20, 'เวลา (วิ)'], r: [300, 100, 500, 'รัศมีวงธง'] }, { embers: [20, 0, 60, 'ละอองลอยขึ้น'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, Pg = pal(P, 'gold', o); fwd(g, x, y, face);
      zone(g, t, T, 40 * s, 0, (o.r || c.r) * s, s, c, Pg, 540);
      const pl = H.cl(1 - t / 0.35); slam(g, t, 40 * s, 0, 120 * s, s, Object.assign({}, c, { smoke: c.smoke * 0.6 }), Pg, 545, o);
      H.glow(g, 40 * s, -60 * s, 70 * s * c.glow, Pg[0], 0.4 * Math.min(1, t * 4, (T - t) * 2)); H.obj(g, o, 40 * s, -70 * s, 40 * s, 'ธง');
      return { shake: c.shake * pl * pl, zoom: c.zoom * pl * pl, flash: 0 }; } });

  S.add('cry', { name: 'ตะโกนยั่ว', life: 0.9, defaults: J({ r: [360, 150, 600, 'รัศมี'], marks: [1, 0, 2, 'ขนาดเครื่องหมาย !'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pr = pal(P, 'blood', o); fwd(g, x, y, face); const f = shout(g, t, (o.r || c.r) * s, s, c, Pr, 550, o);
      (o.list || [[190, 0], [235, -60], [250, 60], [310, -15], [345, 45]]).forEach((q, i) => { const tt = t - 0.05 - i * 0.03, a = H.cl(tt / 0.08) * H.cl(1 - (tt - 0.5) / 0.3); if (a <= 0) return;
        const mx = q[0] * s, my = q[1] * s - 95 * s - 10 * s * H.back(H.cl(tt / 0.15)); H.glow(g, mx, my, 26 * s, Pr[0], a); g.save(); g.globalAlpha = a; g.fillStyle = Pr[1]; g.strokeStyle = Pr[2]; g.lineWidth = 3 * s;
        g.translate(mx, my); g.scale(face, 1); g.font = 'bold ' + 30 * s * c.marks + 'px sans-serif'; g.textAlign = 'center'; g.strokeText('!', 0, 10 * s); g.fillText('!', 0, 10 * s); g.restore(); });
      return { shake: c.shake * f * f, zoom: c.zoom * f, flash: 0 }; } });

  // ================= BASEBALL CLUB =================
  S.add('homerun', { name: 'โฮมรันถล่ม', life: 1.3, defaults: J(Object.assign({ wind: [0.21, 0.05, 0.6, 'เวลาง้าง (วิ)'] }, CUT), { shake: [12, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face);
      gather(g, t, -45 * s, -50 * s, c.wind, s, c, P, 600); H.obj(g, o, -30 * s, -60 * s, 22 * s, 'ไม้ตี');
      camHit(cam, c, cut(g, t, c.wind, { cx: 0, cy: -40, r: 230, w: 95, a0: -2.6, a1: 0.8, tilt: 0.05, sy: 0.38, hx: 200, hy: -35 }, c, P, s, 610, 1), 1.3, 1); return cam; } });

  S.add('homerunHit', { name: 'โฮมรัน: ตีโดน', life: 1.0, defaults: J({ lines: [24, 0, 60, 'เส้นพุ่ง'] }, { shake: [14, 0, 25, 'จอสั่น (px)'], flash: [0.2, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P), tx = T0(o) * s, ty = ((o.ty || 0) - 40) * s; fwd(g, x, y, face);
      H.parts(g, 621, t, { n: c.lines, x: tx, y: ty, dir: 0, spread: 0.5, speed: 1400 * s, drag: 3, life: 0.35, size: 3 * s, kind: 'line', c1: P[1], c2: P[0], stretch: 2 });
      return camHit(cam, c, burst(g, t, tx, ty, (o.ty || 0) * s, s, c, P, 620, 1.8, o, 0), 1.6, 1); } });

  S.add('fly', { name: 'มอนกระเด็น', life: 0.7, defaults: J({ dist: [450, 100, 800, 'ระยะกระเด็น (ตัวอย่าง)'] }, { embers: [14, 0, 60, 'ละออง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const x0 = T0(o) * s, px = o.px != null ? o.px * s : x0 + c.dist * s * H.ease(t / 0.55), py = ((o.py != null ? o.py : o.ty || 0) - 40) * s;
      const a = H.cl(1 - (t - 0.55) / 0.15); g.save(); g.globalAlpha = a; trail(g, t, px, py, 0, Math.min(px - x0, 260 * s), 22 * s, s, c, P, 630);
      H.parts(g, 631, t % 0.3, { n: c.lines, x: px, y: py, dir: PI, spread: 0.3, speed: 700 * s, drag: 4, life: 0.25, size: 2 * s, kind: 'line', c1: P[1], stretch: 1.6, stagger: 0.3 }); g.restore();
      H.obj(g, o, px, py, 30 * s, 'มอน'); return null; } });

  S.add('crash', { name: 'มอนชนกัน', life: 1.0, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P), tx = T0(o) * s; fwd(g, x, y, face);
      camHit(cam, c, burst(g, t, tx, ((o.ty || 0) - 35) * s, (o.ty || 0) * s, s, c, P, 640, 1.2, o), 1.1); slam(g, t - 0.04, tx, (o.ty || 0) * s, 90 * s, s, c, P, 645, o); return cam; } });

  S.add('pitch', { name: 'ขว้างลูก: ปล่อย', life: 0.45, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, f = H.cl(1 - t / 0.25); fwd(g, x, y, face);
      H.glow(g, 34 * s, -40 * s, 75 * s * c.glow, P[0], f); H.star(g, 34 * s, -40 * s, 70 * s, P[1], f, 0.1); H.ring(g, 34 * s, -40 * s, t, { r0: 6 * s, r1: 90 * s * c.wave, w: 5 * s, life: 0.3, c1: P[0], c2: P[1], sy: 1.4 });
      H.parts(g, 650, t, { n: c.sparks * 0.6, x: 34 * s, y: -40 * s, dir: 0, spread: 0.5, speed: 900 * s, drag: 4, life: 0.3, size: 2 * s, kind: 'line', c1: P[1], c2: P[0], stretch: 1.6 });
      return { shake: c.shake * 0.4 * f, zoom: 0, flash: 0 }; } });

  S.add('ball', { name: 'ลูกเบสบอลพุ่ง', life: 0.5, defaults: J({ speed: [980, 300, 2000, 'ความเร็ว (ตัวอย่าง)'], tail: [180, 40, 400, 'หางแสง'] }, { embers: [14, 0, 60, 'ละอองหาง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const px = (o.px != null ? o.px : 34 + c.speed * t) * s, py = ((o.py != null ? o.py : 0) - 40) * s;
      trail(g, t, px, py, o.ang || 0, c.tail * s, 12 * s, s, c, P, 660); H.ring(g, px, py, (t * 8) % 1, { r0: 10 * s, r1: 34 * s, w: 2 * s, life: 1, c1: P[0], c2: P[1], sy: 1.5 }); H.obj(g, o, px, py, 9 * s, 'ลูก'); return null; } });

  S.add('liner', { name: 'ลูกพุ่งทะลวง', life: 0.8, defaults: J({ L: [620, 200, 1000, 'ระยะ'], w: [22, 5, 60, 'ความหนาเส้น'] }, { shake: [9, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, L = (o.L || c.L) * s, f = H.cl(1 - t / 0.25); fwd(g, x, y, face);
      tracer(g, t, 30 * s, -35 * s, L, -35 * s, c.w * s, s, c, P, 670, 0.22); burst(g, t, 30 * s, -35 * s, 0, s, Object.assign({}, c, { sparks: c.sparks * 0.5 }), P, 675, 0.8, o, 0);
      for (let i = 0; i < 4; i++) { const bx = 30 * s + L * (0.2 + i * 0.2), bt = t - 0.05 * i; H.glow(g, bx, -35 * s, 45 * s * c.glow, P[0], H.cl(1 - bt / 0.2) * (bt > 0)); H.parts(g, 676 + i, bt, { n: c.sparks * 0.35, x: bx, y: -35 * s, dir: 0, spread: PI, speed: 380 * s, drag: 4, grav: 300 * s, life: 0.35, size: 2.2 * s, kind: 'spark', c1: P[0], c2: P[1] }); }
      if (t < 0.4) H.distort(g, o.src, L * 0.5, -35 * s, L * 0.5, 40 * s, c.distort * (1 - t / 0.4), t); return { shake: c.shake * f * f, zoom: c.zoom * f, flash: 0 }; } });

  S.add('swing', { name: 'ทอร์นาโดไม้ตี', life: 1.2, defaults: J(Object.assign({}, CUT), { shake: [12, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); H.obj(g, o, 40 * s, -40 * s, 20 * s, 'ไม้ตี');
      ringCut(g, t, 240, 0.62, 90, s, c, P, 680, 1); slam(g, t - c.sweep * 2.2, 0, 0, 240 * 1.04 * s, s, c, P, 685, o);
      return camHit(cam, c, t > c.sweep * 2.2 ? H.cl(1 - (t - c.sweep * 2.2) / 0.25) : 0, 1, 1); } });

  S.add('curve', { name: 'ลูกเลี้ยว', life: 0.6, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, f = H.cl(1 - t / 0.4); fwd(g, x, y, face); const hx = 40 * s, hy = -45 * s;
      g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { g.strokeStyle = H.rgba(i ? P[0] : P[1], f * 0.8); g.lineWidth = (3 - i * 0.7) * s; g.beginPath();
        for (let j = 0; j <= 30; j++) { const u = j / 30, a = u * 5 + t * 14 + i * 2.1, r = (8 + 40 * u) * s; const px = hx + u * 110 * s + Math.cos(a) * r * 0.4, py = hy + Math.sin(a) * r * 0.5 - Math.sin(u * PI) * 30 * s; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } g.restore();
      H.parts(g, 690, t, { n: c.sparks * 0.7, x: hx, y: hy, dir: -0.6, spread: 1.4, speed: 300 * s, drag: 3, grav: -80 * s, life: 0.5, size: 2.4 * s, kind: 'spark', c1: P[0], c2: P[1] });
      H.glow(g, hx, hy, 50 * s * c.glow, P[0], f); return null; } });

  S.K2.boomFx = (...a) => boomFx(...a);
  function boomFx(g, t, tx, ty, r, s, c, P, seed, o) { const f = burst(g, t, tx, ty - 30 * s, ty, s, c, P, seed, r / (110 * s), o); slam(g, t - 0.02, tx, ty, r, s, c, P, seed + 9, o); return f; }
  S.add('fireball', { name: 'ฟาสต์บอลไฟ: ระเบิด', life: 1.3, defaults: J({ r: [180, 60, 400, 'รัศมีระเบิด'] }, { smokeCol: ['#3a2a28', 'สีควัน'], smoke: [16, 0, 40, 'ควัน'], shake: [14, 0, 25, 'จอสั่น (px)'], flash: [0.25, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pf = pal(P, 'fire', o), cam = cam0(Pf); fwd(g, x, y, face); return camHit(cam, c, boomFx(g, t, T0(o) * s, (o.ty || 0) * s, (o.r ? o.r * 1.5 : c.r) * s, s, c, Pf, 700, o), 1.5, 1); } });
  S.add('boom', { name: 'ระเบิด (ทั่วไป)', life: 1.3, defaults: J({ r: [140, 60, 400, 'รัศมีระเบิด'] }, { shake: [12, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); return camHit(cam, c, boomFx(g, t, T0(o) * s, (o.ty || 0) * s, (o.r ? o.r * 1.5 : c.r) * s, s, c, P, 710, o), 1.3, 1); } });

  S.add('mitt', { name: 'จับตายสวนกลับ: ตั้งรับ', life: 1.5, defaults: J({ T: [1.5, 0.5, 4, 'เวลา (วิ)'], caught: [0.8, 0, 1.5, 'เวลารับลูก (ตัวอย่าง)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, a = Math.min(1, t * 6, (T - t) * 3); fwd(g, x, y, face);
      g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) { const r = (55 + i * 12 + 5 * Math.sin(t * 8 + i)) * s; g.strokeStyle = H.rgba(i ? P[0] : P[1], 0.75 - i * 0.2); g.lineWidth = (5 - i) * s; g.beginPath(); g.ellipse(25 * s, -45 * s, r * 0.5, r, 0, -1.2, 1.2); g.stroke(); }
      g.restore(); H.glow(g, 40 * s, -45 * s, 70 * s * c.glow, P[0], 0.45 * a); H.obj(g, o, 40 * s, -45 * s, 18 * s, 'ถุงมือ');
      const ct = o.caughtAt != null ? o.caughtAt : c.caught, ht = t - ct; const f = ht >= 0 ? burst(g, ht, 45 * s, -45 * s, 0, s, c, P, 720, 0.9, o, PI) : 0;
      return { shake: c.shake * f * f, zoom: c.zoom * f * f, flash: c.flash * Math.max(0, f - 0.7) }; } });

  S.add('shout', { name: 'ท้าดวล', life: 0.9, defaults: J({ r: [360, 150, 600, 'รัศมี'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const f = shout(g, t, (o.r || c.r) * s, s, c, P, 730, o); return { shake: c.shake * f * f, zoom: c.zoom * f, flash: 0 }; } });

  // ================= PUPPETRY CLUB =================
  S.add('summon', { name: 'เปิดกล่องหุ่น', life: 1.0, defaults: J({}, { smoke: [14, 0, 40, 'ควันป๊อป'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o); fwd(g, x, y, face); let f = 0;
      (o.list || [[-70, -30], [-60, 35]]).forEach((q, i) => { const tt = t - i * 0.08, qx = q[0] * s, qy = q[1] * s; if (tt < 0) return;
        f = Math.max(f, slam(g, tt, qx, qy, 70 * s, s, Object.assign({}, c, { sparks: c.sparks * 0.5 }), Pv, 740 + i * 9, o));
        H.glow(g, qx, qy - 40 * s, 70 * s * c.glow, Pv[0], H.cl(1 - tt / 0.3)); H.star(g, qx, qy - 40 * s, 60 * s, Pv[1], H.cl(1 - tt / 0.25), 0.4); H.obj(g, o, qx, qy - 30 * s, 22 * s, 'หุ่น'); });
      return { shake: c.shake * 0.4 * f, zoom: 0, flash: 0 }; } });

  S.add('pstring', { name: 'ใยกระชาก', life: 0.6, defaults: J({ reach: [240, 100, 400, 'ระยะใย'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o), L = (o.tx != null ? o.tx : c.reach) * s; fwd(g, x, y, face);
      const out = H.ease(t / 0.12), back = H.easeIn((t - 0.18) / 0.25), e = Math.max(0, out - back), hx = 30 * s, hy = -50 * s, ex = hx + (L - hx) * e, ey = hy + (-35 * s - hy) * e;
      if (e > 0) { thread(g, hx, hy, ex, ey, 3 * s, Pv, 1, 18 * s * (1 - out) + 6 * s * back, t); H.glow(g, ex, ey, 40 * s * c.glow, Pv[0], 0.9); H.star(g, ex, ey, 30 * s, Pv[1], 1, t * 10); }
      const f = burst(g, t - 0.12, L, -35 * s, 0, s, Object.assign({}, c, { shards: c.shards * 0.5 }), Pv, 750, 0.8, o, PI);
      return { shake: c.shake * f * f, zoom: 0, flash: 0 }; } });

  S.add('pweb', { name: 'ใยแมงมุมเงา', life: 4, defaults: J({ T: [4, 1, 8, 'เวลา (วิ)'], r: [230, 100, 400, 'รัศมี'], strands: [12, 4, 24, 'จำนวนเส้นใย'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o), T = o.T || c.T, cx = (o.tx != null ? o.tx : 150) * s, R = (o.r || c.r) * s, a = Math.min(1, t * 5, (T - t) * 2); fwd(g, x, y, face);
      zone(g, t, T, cx, 0, R, s, Object.assign({}, c, { embers: c.embers * 0.5 }), Pv, 760);
      g.save(); g.globalAlpha = a * H.ease(t / 0.3); const sh = 0.6 + 0.4 * Math.sin(t * 6);
      for (let i = 0; i < c.strands; i++) { const u = i / c.strands * PI * 2; thread(g, cx, 0, cx + Math.cos(u) * R, Math.sin(u) * R * 0.62, 1.6 * s, Pv, sh, 0, 0); }
      for (let r = 1; r <= 3; r++) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = H.rgba(Pv[1], 0.5 * sh); g.lineWidth = 1.4 * s; g.beginPath();
        for (let i = 0; i <= c.strands; i++) { const u = i / c.strands * PI * 2, rr = R * r / 3.4; const px = cx + Math.cos(u) * rr, py = Math.sin(u) * rr * 0.62; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.restore(); }
      g.restore(); const f = burst(g, t, cx, -20 * s, 0, s, Object.assign({}, c, { sparks: c.sparks * 0.5 }), Pv, 765, 0.8, o); return { shake: c.shake * 0.5 * f * f, zoom: 0, flash: 0 }; } });

  S.add('bind', { name: 'ติดใย (บนมอน)', life: 4, defaults: J({ T: [4, 1, 8, 'เวลา (วิ)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o), T = o.T || c.T, a = Math.min(1, t * 5, (T - t) * 2), tx = T0(o) * s; fwd(g, x, y, face);
      g.save(); g.globalAlpha = a; for (let i = 0; i < 5; i++) { const u = i * 1.26 + t * 0.6; thread(g, tx + Math.cos(u) * 26 * s, -20 * s + Math.sin(u) * 10 * s, tx - Math.cos(u) * 22 * s, -55 * s - Math.sin(u) * 12 * s, 1.4 * s, Pv, 0.7, 4 * s, t + i); } g.restore();
      H.glow(g, tx, -40 * s, 40 * s * c.glow, Pv[0], 0.3 * a); return null; } });

  S.add('puppet', { name: 'หุ่นเชิดจำเป็น', life: 1.0, defaults: J({ strings: [5, 1, 10, 'จำนวนสาย'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o), tx = T0(o) * s, ty = (o.ty || 0) * s, cam = cam0(Pv); fwd(g, x, y, face);
      const top = ty - 160 * s, up = H.ease(t / 0.3), fa = H.cl(1 - (t - 0.6) / 0.3);
      g.save(); g.globalAlpha = fa; for (let i = 0; i < c.strings; i++) { const ox = (i - (c.strings - 1) / 2) * 12 * s; thread(g, tx + ox, ty - 40 * s, tx + ox * 0.3, ty - 40 * s - (120 * s) * up, 1.6 * s, Pv, 1, 3 * s, t + i); }
      H.glow(g, tx, top, 50 * s * c.glow, Pv[0], up); H.star(g, tx, top, 50 * s * up, Pv[1], up, t * 4); g.restore();
      return camHit(cam, c, burst(g, t - 0.32, tx, ty - 40 * s, ty, s, c, Pv, 770, 1.2, o), 1, 1); } });

  S.add('smash', { name: 'สองแรงถล่ม', life: 1.3, defaults: J({}, { shake: [15, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.22, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); camHit(cam, c, slam(g, t, 120 * s, 0, 170 * s, s, c, P, 780, o), 1.5, 1);
      burst(g, t, 120 * s, -25 * s, 0, s, Object.assign({}, c, { smoke: 0 }), P, 785, 1.2, o); return cam; } });

  S.add('curtain', { name: 'ม่านปิดฉาก', life: 1.2, defaults: J({ rays: [8, 3, 16, 'จำนวนแสงพุ่งเข้า'] }, { shake: [12, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pv = pal(P, 'bolt', o), tx = T0(o) * s, ty = ((o.ty || 0) - 40) * s, cam = cam0(Pv); fwd(g, x, y, face);
      for (let i = 0; i < c.rays; i++) { const u = i / c.rays * PI * 2 + 0.3, d0 = 280 * s, sx = tx + Math.cos(u) * d0, sy = ty + Math.sin(u) * d0 * 0.6; tracer(g, t - i * 0.025, sx, sy, tx, ty, 5 * s, s, Object.assign({}, c, { sparks: 2 }), Pv, 790 + i, 0.3); }
      return camHit(cam, c, burst(g, t - 0.35, tx, ty, (o.ty || 0) * s, s, c, Pv, 800, 1.6, o), 1.4, 1); } });

  // ================= SKATEBOARD CLUB =================
  function wheelSparks(g, t, x0, x1, s, c, seed, dur) { const P2 = S.PAL.fire;
    for (let i = 0; i < 2; i++) H.parts(g, seed + i, t, { n: c.sparks, x: (x0 + x1) / 2, y: (i ? 6 : -4) * s, dir: x1 > x0 ? PI : 0, spread: 0.5, speed: 500 * s, drag: 4, grav: 500 * s, life: 0.4, size: 2.4 * s, kind: 'spark', c1: P2[0], c2: P2[1], stagger: dur }); }
  function skate(g, t, L, s, c, P, seed, o, n) { const dur = 0.12; H.obj(g, o, Math.min(L, L * H.ease(t / dur)), -6 * s, 18 * s, 'กระดาน');
    H.smoke(g, seed + 3, t, { n: c.smoke * 1.4, x: L * 0.5, y: 0, dir: PI, spread: 0.5, speed: 170 * s, rise: 25 * s, size: 30 * s, life: 0.8, col: c.smokeCol, alpha: 0.35, stagger: 0.12 });
    streak(g, t, 0, L, -18 * s, (26 + 6 * (n || 0)) * s, s, c, P, seed, dur); wheelSparks(g, t, 0, L, s, c, seed + 5, dur);
    return burst(g, t - dur, L, -30 * s, 0, s, Object.assign({}, c, { smoke: 0 }), P, seed + 9, 1 + 0.12 * (n || 0), o, 0); }
  S.add('grind', { name: 'ล้อพิฆาต', life: 1.0, defaults: J({ len: [410, 100, 700, 'ระยะไถล'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); return camHit(cam, c, skate(g, t, (o.tx != null ? o.tx : c.len) * s, s, c, P, 810, o)); } });
  S.add('slong', { name: 'ทางด่วน', life: 1.1, defaults: J({ len: [615, 100, 900, 'ระยะไถล'], n: [3, 0, 5, 'ชั้นความเร็ว (ตัวอย่าง)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); return camHit(cam, c, skate(g, t, (o.tx != null ? o.tx : c.len) * s, s, c, P, 820, o, o.n != null ? o.n : c.n), 1.2); } });

  S.add('ollie', { name: 'ออลลี่: กระโดด', life: 0.6, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, f = H.cl(1 - t / 0.25); fwd(g, x, y, face);
      H.smoke(g, 831, t, { n: c.smoke * 1.4, x: 0, y: 0, dir: 0, spread: PI, speed: 120 * s, rise: 20 * s, size: 28 * s, life: 0.7, col: c.smokeCol, alpha: 0.4 }); H.ring(g, 0, 0, t, { r0: 10 * s, r1: 110 * s * c.wave, w: 6 * s, life: 0.35, c1: P[0], c2: P[1], sy: 0.62 });
      H.parts(g, 830, t, { n: c.lines * 1.5, x: 0, y: -20 * s, dir: -PI / 2, spread: 0.35, speed: 900 * s, drag: 4, life: 0.3, size: 2 * s, kind: 'line', c1: P[1], c2: P[0], stretch: 1.6 }); H.glow(g, 0, -10 * s, 70 * s * c.glow, P[0], f, 0.62);
      return { shake: c.shake * 0.3 * f, zoom: 0, flash: 0 }; } });
  S.add('skslam', { name: 'ออลลี่ถล่ม: ลงพื้น', life: 1.3, defaults: J({ r: [232, 100, 400, 'รัศมี'] }, { shake: [15, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.2, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); return camHit(cam, c, slam(g, t, 0, 0, (o.r ? o.r * 1.5 : c.r) * s, s, c, P, 840, o), 1.4, 1); } });

  S.add('sspin', { name: 'ลูกข่างล้อ', life: 3, defaults: J({ T: [3, 1, 6, 'เวลา (วิ)'], r: [170, 80, 350, 'รัศมี'], every: [0.3, 0.1, 1, 'ตีทุก (วิ)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, R = c.r * s, a = Math.min(1, t * 6, (T - t) * 3); fwd(g, x, y, face);
      g.save(); g.globalAlpha = a; for (let i = 0; i < 2; i++) { const a0 = t * 16 + i * PI; g.save(); g.globalAlpha *= 0.75; H.slash(g, { cx: 0, cy: -20 * s, r: R, w: 22 * s * (c.width || 1), a0, a1: a0 + 1.8, tilt: 0, sy: 0.5, P, glow: c.glow, core: (c.core ?? 1) * 0.7, pop: 1 }, 1, 0); g.restore();
        const lx = Math.cos(a0 + 2.2) * R, ly = -20 * s + Math.sin(a0 + 2.2) * R * 0.5; H.parts(g, 850 + i, t % 0.3, { n: c.sparks * 0.4, x: lx, y: ly, dir: a0 + 2.2 + PI / 2, spread: 0.6, speed: 380 * s, drag: 4, grav: 400 * s, life: 0.3, size: 2.2 * s, kind: 'spark', c1: S.PAL.fire[0], c2: S.PAL.fire[1], stagger: 0.3 }); }
      H.ring(g, 0, 0, (t % c.every) / c.every, { r0: R * 0.3, r1: R, w: 4 * s, life: 1, c1: P[0], c2: P[1], sy: 0.62 }); g.restore(); H.obj(g, o, 0, -10 * s, 20 * s, 'กระดาน');
      const f = H.cl(1 - (t % c.every) / 0.12); return { shake: c.shake * 0.25 * f * a, zoom: 0, flash: 0 }; } });

  S.add('kflip', { name: 'กระดานบูมเมอแรง', life: 0.9, defaults: J({ L: [300, 100, 500, 'ระยะ'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, L = (o.L || c.L) * s, u = H.cl(t / 0.8), d = Math.sin(u * PI) * L, py = -40 * s + Math.sin(u * PI * 2) * 30 * s, dir = u < 0.5 ? 0 : PI; fwd(g, x, y, face);
      trail(g, t, d, py, dir, 140 * s, 14 * s, s, c, P, 860); for (let i = 0; i < 2; i++) { const a0 = t * 30 + i * PI; H.slash(g, { cx: d, cy: py, r: 34 * s, w: 12 * s, a0, a1: a0 + 2, sy: 0.7, P, glow: c.glow, core: c.core, pop: 1 }, 1, 0); }
      H.obj(g, o, d, py, 18 * s, 'กระดาน'); const f = burst(g, t - 0.4, L, -40 * s, 0, s, Object.assign({}, c, { smoke: c.smoke * 0.4 }), P, 865, 0.9, o);
      return { shake: c.shake * f * f, zoom: 0, flash: 0 }; } });

  S.add('finale', { name: 'โชว์ใหญ่ปิดลาน', life: 1.6, defaults: J({ r: [307, 100, 500, 'รัศมี'], confetti: [60, 0, 160, 'กระดาษสี'] }, { shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.3, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, cam = cam0(P); fwd(g, x, y, face); const f = slam(g, t, 0, 0, c.r * s, s, c, P, 870, o); burst(g, t, 0, -60 * s, 0, s, Object.assign({}, c, { smoke: 0 }), P, 875, 2, o);
      ['#ff5a7a', '#ffd34a', '#5ad7ff', '#8aff7a', '#c38bff'].forEach((col, i) => H.parts(g, 880 + i, t, { n: c.confetti / 5, x: 0, y: -60 * s, dir: -PI / 2, spread: 1.6, speed: 650 * s, drag: 2, grav: 500 * s, life: 1.4, size: 4.5 * s, kind: 'shard', c1: col, add: false, shrink: false }));
      return camHit(cam, c, f, 1.6, 1); } });

  S.add('srail', { name: 'รางเหล็กกล้า', life: 10, defaults: J({ T: [10, 1, 20, 'เวลา (วิ)'], L: [300, 100, 600, 'ความยาวราง'], every: [0.5, 0.1, 2, 'ไฟวิ่งทุก (วิ)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, L = (o.L || c.L) * s, cx = (o.tx != null ? o.tx : c.L / 2 + 30) * s, a = Math.min(1, t * 5, (T - t) * 2); fwd(g, x, y, face);
      const x0 = cx - L / 2, x1 = cx + L / 2; g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; [[16, P[0], 0.15], [6, P[0], 0.5], [2, P[1], 0.9]].forEach(([w, col, al]) => { g.strokeStyle = H.rgba(col, al); g.lineWidth = w * s; g.beginPath(); g.moveTo(x0, -6 * s); g.lineTo(x1, -6 * s); g.stroke(); }); g.restore();
      const u = (t % c.every) / c.every, rx = x0 + (x1 - x0) * u; g.save(); g.globalAlpha = a; H.glow(g, rx, -6 * s, 40 * s * c.glow, P[0], 0.9); H.star(g, rx, -6 * s, 30 * s, P[1], 1, 0);
      H.parts(g, 890, t % c.every, { n: c.sparks * 0.4, x: rx, y: -6 * s, dir: -PI / 2, spread: 1.2, speed: 260 * s, drag: 3, grav: 600 * s, life: 0.35, size: 2 * s, kind: 'spark', c1: S.PAL.fire[0], c2: S.PAL.fire[1], stagger: c.every }); g.restore();
      H.obj(g, o, cx, -10 * s, 16 * s, 'ราง'); const f = slam(g, t, cx, 0, L * 0.5, s, Object.assign({}, c, { sparks: c.sparks * 0.5 }), P, 895, o); return { shake: c.shake * 0.5 * f * f, zoom: 0, flash: 0 }; } });

  S.add('sramp', { name: 'แรมป์ตูม', life: 2.6, defaults: J({ fuse: [1.2, 0.3, 3, 'เวลาก่อนระเบิด'], R: [270, 100, 450, 'รัศมีระเบิด'] }, { shake: [16, 0, 25, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.28, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, tx = (o.tx != null ? o.tx : 170) * s, cam = cam0(P), Pf = pal(P, 'fire', o); fwd(g, x, y, face);
      if (t < c.fuse) { const q = t / c.fuse, bl = 0.5 + 0.5 * Math.sin(t * (8 + 30 * q)); H.glow(g, tx, -20 * s, (40 + 60 * q) * s * c.glow, Pf[0], 0.5 + 0.5 * bl); H.ring(g, tx, 0, (t * (1 + 3 * q)) % 1, { r0: 20 * s, r1: (o.R || c.R) * s, w: 3 * s, life: 1, c1: Pf[0], c2: Pf[1], sy: 0.62 }); H.obj(g, o, tx, -20 * s, 24 * s, 'แรมป์'); }
      return camHit(cam, c, boomFx(g, t - c.fuse, tx, 0, (o.R || c.R) * s, s, c, Pf, 900, o), 1.6, 1); } });

  S.add('skspeed', { name: 'ชั้นความเร็ว (ออร่า)', life: 4, defaults: J({ T: [4, 1, 10, 'เวลา (ตัวอย่าง)'] }, { lines: [14, 0, 40, 'เส้นความเร็ว'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, a = Math.min(1, t * 5, (T - t) * 2); fwd(g, x, y, face); g.save(); g.globalAlpha = a;
      H.parts(g, 910, t % 0.5, { n: c.lines || 14, x: 40 * s, y: -40 * s, dir: PI, spread: 0.25, speed: 800 * s, drag: 3, life: 0.3, size: 1.8 * s, kind: 'line', c1: P[1], c2: P[0], stretch: 2, stagger: 0.5 });
      H.glow(g, 0, -30 * s, 60 * s * c.glow, P[0], 0.25); g.restore(); return null; } });
  S.add('skstar', { name: 'แต้มโชว์ (ดาว)', life: 0.8, defaults: J({ big: [0, 0, 1, 'ดาวใหญ่ (1 = ใหญ่)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size * ((o.big || c.big >= 0.5) ? 1.5 : 1), Pg = pal(P, 'gold', o), f = H.cl(1 - t / 0.5); fwd(g, x, y, face);
      const sy = -120 * s - 30 * s * H.ease(t / 0.6); H.glow(g, 0, sy, 50 * s * c.glow, Pg[0], f); H.star(g, 0, sy, 50 * s * H.back(t / 0.2), Pg[1], f, t * 4); H.star(g, 0, sy, 30 * s, Pg[0], f, t * 4 + 0.78);
      H.parts(g, 920, t, { n: c.sparks * 0.5, x: 0, y: sy, dir: 0, spread: PI, speed: 300 * s, drag: 3, grav: 200 * s, life: 0.5, size: 2.2 * s, kind: 'spark', c1: Pg[0], c2: Pg[1] }); return null; } });

  // ================= ARCHERY CLUB =================
  S.add('acharge', { name: 'ง้างธนู', life: 0.5, defaults: J({ dur: [0.4, 0.1, 1, 'เวลาง้าง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); gather(g, t, 25 * s, -45 * s, c.dur, s, c, P, 930); return { shake: c.shake * 0.15 * H.cl(t / c.dur), zoom: 0, flash: 0 }; } });
  S.add('abow', { name: 'ปล่อยศร', life: 0.4, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, f = H.cl(1 - t / 0.25); fwd(g, x, y, face); H.glow(g, 25 * s, -45 * s, 60 * s * c.glow, P[0], f); H.star(g, 25 * s, -45 * s, 50 * s, P[1], f, 0);
      H.ring(g, 25 * s, -45 * s, t, { r0: 6 * s, r1: 70 * s * c.wave, w: 4 * s, life: 0.25, c1: P[0], c2: P[1], sy: 1.6 }); H.parts(g, 940, t, { n: c.lines, x: 25 * s, y: -45 * s, dir: 0, spread: 0.15, speed: 1000 * s, drag: 4, life: 0.25, size: 1.6 * s, kind: 'line', c1: P[1], stretch: 1.8 });
      return { shake: c.shake * 0.25 * f, zoom: 0, flash: 0 }; } });
  S.add('arrow', { name: 'ลูกศรพุ่ง', life: 0.6, defaults: J({ speed: [1100, 300, 2000, 'ความเร็ว (ตัวอย่าง)'], tail: [150, 30, 400, 'หางแสง'] }, { embers: [10, 0, 60, 'ละอองหาง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size; fwd(g, x, y, face); const px = (o.px != null ? o.px : 25 + c.speed * t) * s, py = ((o.py != null ? o.py : 0) - 45) * s;
      trail(g, t, px, py, o.ang || 0, c.tail * s, 7 * s, s, c, P, 950); H.obj(g, o, px - 15 * s, py, 8 * s, 'ลูกศร'); return null; } });
  S.add('alob', { name: 'ขว้างขวดยา', life: 0.45, defaults: J({ T: [0.4, 0.2, 1, 'เวลาลอย'], arc: [120, 20, 300, 'ความสูงโค้ง'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pp = pal(P, 'poison', o), T = o.T || c.T, u = H.cl(t / T), tx = T0(o) * s, px = 20 * s + (tx - 20 * s) * u, py = -50 * s + 50 * s * u - Math.sin(u * PI) * c.arc * s; fwd(g, x, y, face);
      const ang = Math.atan2(50 * s - Math.cos(u * PI) * PI * c.arc * s, tx); trail(g, t, px, py, ang, 90 * s, 8 * s, s, c, Pp, 960); H.obj(g, o, px, py, 12 * s, 'ขวด'); return null; } });
  S.add('apool', { name: 'บ่อพิษ', life: 4, defaults: J({ T: [4, 1, 8, 'เวลา (วิ)'], r: [120, 50, 300, 'รัศมี'], bubbles: [16, 0, 40, 'ฟองพิษ'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pp = pal(P, 'poison', o), T = o.T || c.T, tx = T0(o) * s, R = (o.r || c.r) * s, a = Math.min(1, t * 5, (T - t) * 2); fwd(g, x, y, face);
      const f = burst(g, t, tx, -10 * s, 0, s, Object.assign({}, c, { smokeCol: '#6b8a3a' }), Pp, 975, 0.9, o); zone(g, t, T, tx, 0, R, s, c, Pp, 970);
      g.save(); g.globalAlpha = a; for (let i = 0; i < c.bubbles; i++) { const ph = (t * 0.9 + H.rnd(971, i)) % 1, u = H.rnd(972, i) * PI * 2, d = Math.sqrt(H.rnd(973, i)) * R * 0.85, bx = tx + Math.cos(u) * d, by = Math.sin(u) * d * 0.62 - ph * 18 * s, br = (3 + 5 * H.rnd(974, i)) * s * (0.4 + ph);
        g.strokeStyle = H.rgba(Pp[1], 0.8 * (1 - ph)); g.lineWidth = 1.5 * s; g.fillStyle = H.rgba(Pp[0], 0.35 * (1 - ph)); g.beginPath(); g.arc(bx, by, br, 0, PI * 2); g.fill(); g.stroke(); }
      H.smoke(g, 976, t % 1.5, { n: c.smoke, x: tx, y: 0, dir: -PI / 2, spread: PI, speed: R * 0.5, rise: 50 * s, size: 30 * s, life: 1.5, col: '#7fb04a', alpha: 0.25, stagger: 1.5 }); g.restore();
      return { shake: c.shake * 0.4 * f * f, zoom: 0, flash: 0 }; } });
  S.add('apsn', { name: 'ติดพิษ (บนมอน)', life: 4, defaults: J({ T: [4, 1, 8, 'เวลา (วิ)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pp = pal(P, 'poison', o), T = o.T || c.T, a = Math.min(1, t * 5, (T - t) * 2), tx = T0(o) * s; fwd(g, x, y, face); g.save(); g.globalAlpha = a;
      H.parts(g, 980, t % 1, { n: c.embers * 1.6, x: tx, y: -30 * s, dir: -PI / 2, spread: 0.7, speed: 90 * s, drag: 0.5, grav: -30 * s, life: 1, size: 5 * s, kind: 'ember', c1: Pp[0], c2: Pp[1], stagger: 1 });
      H.glow(g, tx, -35 * s, 55 * s * c.glow, Pp[0], 0.55 + 0.15 * Math.sin(t * 6)); H.glow(g, tx, 0, 45 * s, Pp[0], 0.5, 0.62); g.restore(); return null; } });
  S.add('aflask', { name: 'ดื่มยาเร่ง (ออร่า)', life: 6, defaults: J({ T: [6, 1, 15, 'เวลา (วิ)'], r: [60, 30, 140, 'รัศมี'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pp = pal(P, 'poison', o), T = o.T || c.T; fwd(g, x, y, face); aura(g, t, T, c.r * s, s, c, Pp, 990, 24); return null; } });
  S.add('amark', { name: 'ตีตรา (เป้า)', life: 5, defaults: J({ T: [5, 1, 12, 'เวลา (ตัวอย่าง)'], r: [42, 10, 80, 'ขนาดเป้า'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pr = pal(P, 'blood', o), T = o.T || c.T, a = Math.min(1, t * 6, (T - t) * 2), tx = T0(o) * s, ty = ((o.ty || 0) - 100) * s, R = c.r * s * (1 + 0.6 * (1 - H.back(t / 0.3))); fwd(g, x, y, face);
      g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.translate(tx, ty); g.rotate(t * 1.2);
      [[R, 3, Pr[1]], [R * 1.35, 1.5, Pr[0]]].forEach(([r, w, col]) => { g.strokeStyle = col; g.lineWidth = w * s; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, r, i * PI / 2 + 0.25, i * PI / 2 + PI / 2 - 0.25); g.stroke(); } });
      g.lineWidth = 2.5 * s; g.strokeStyle = Pr[1]; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(R * 0.55, 0); g.lineTo(R * 1.15, 0); g.stroke(); g.rotate(PI / 2); }
      g.restore(); H.glow(g, tx, ty, R * 1.6 * c.glow, Pr[0], 0.4 * a * (0.7 + 0.3 * Math.sin(t * 8))); return null; } });
  S.add('apin', { name: 'ศรตรึง', life: 1.3, defaults: J({}, { shake: [15, 0, 25, 'จอสั่น (px)'], zoom: [0.1, 0, 0.2, 'ซูมกระแทก'], flash: [0.25, 0, 0.35, 'แฟลช'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, tx = T0(o) * s, cam = cam0(P); fwd(g, x, y, face); tracer(g, t + 0.1, tx - 220 * s, -260 * s, tx, -20 * s, 12 * s, s, Object.assign({}, c, { sparks: 2 }), P, 1000, 0.1);
      H.obj(g, o, tx, -30 * s, 10 * s, 'ลูกศร'); burst(g, t, tx, -25 * s, 0, s, Object.assign({}, c, { smoke: 0 }), P, 1005, 1.3, o); return camHit(cam, c, slam(g, t, tx, 0, 150 * s, s, c, P, 1008, o), 1.5, 1); } });
  S.add('arain', { name: 'ห่าศรจากฟ้า', life: 3.4, defaults: J({ T: [3.4, 1, 6, 'เวลา (วิ)'], r: [231, 80, 400, 'รัศมี'], every: [0.25, 0.08, 1, 'ตกทุก (วิ)'], per: [5, 1, 12, 'ลูกศรต่อรอบ'] }),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.T || c.T, tx = T0(o) * s, R = (o.r ? o.r * 1.5 : c.r) * s; fwd(g, x, y, face); zone(g, t, T, tx, 0, R, s, Object.assign({}, c, { embers: c.embers * 0.5 }), P, 1010);
      let f = 0; const n = Math.floor(t / c.every); for (let j = Math.max(0, n - 3); j <= n; j++) { const t0 = j * c.every; if (t0 > T - 0.3) continue;
        for (let i = 0; i < c.per; i++) { const u = H.rnd(1011 + j, i) * PI * 2, d = Math.sqrt(H.rnd(1012 + j, i)) * R * 0.9, ax = tx + Math.cos(u) * d, ay = Math.sin(u) * d * 0.62, fall = 0.16, tt = t - t0 - i * c.every / c.per;
          if (tt < 0) continue; if (tt < fall) { const q = tt / fall; tracer(g, 0.05, ax - 40 * s, ay - 300 * s * (1 - q) - 60 * s, ax, ay - 300 * s * (1 - q), 6 * s, s, Object.assign({}, c, { sparks: 0 }), P, 1013, 0.05); }
          else { const ht = tt - fall; if (ht < 0.4) { H.glow(g, ax, ay, 40 * s * c.glow, P[0], H.cl(1 - ht / 0.25)); H.ring(g, ax, ay, ht, { r0: 5 * s, r1: 50 * s, w: 3 * s, life: 0.3, c1: P[0], c2: P[1], sy: 0.62 });
            H.parts(g, 1014 + i, ht, { n: c.sparks * 0.25, x: ax, y: ay, dir: -PI / 2, spread: 1.2, speed: 300 * s, drag: 3, grav: 700 * s, life: 0.35, size: 2 * s, kind: 'spark', c1: P[0], c2: P[1] }); f = Math.max(f, H.cl(1 - ht / 0.1)); } } } }
      return { shake: c.shake * 0.3 * f, zoom: 0, flash: 0 }; } });

  // ================= HITS =================
  S.add('hit', { name: 'ตีโดนมอน (ทุกครั้ง)', life: 1.0, defaults: J({ big: [0, 0, 1, 'หนัก (1 = ตีหนัก)'], crit: [0, 0, 1, 'คริติคอล (1 = คริ)'] }, { sparks: [22, 0, 120, 'ประกาย'], shards: [8, 0, 60, 'เศษแสง'], embers: [8, 0, 60, 'ละออง'], smoke: [4, 0, 40, 'ควันฝุ่น'], shake: [4, 0, 25, 'จอสั่น (px)'] }),
    draw(g, x, y, face, t, P, k, o, c) { const big = o.big || c.big >= 0.5, crit = o.crit || c.crit >= 0.5, B = crit ? 1.5 : big ? 1.2 : 0.7, s = k * c.size, cam = cam0(P), Pc = crit && !o.keepPal ? S.PAL.gold : P; fwd(g, x, y, face);
      return camHit(cam, c, burst(g, t, T0(o) * s, ((o.ty || 0) - 40) * s, (o.ty || 0) * s, s, c, Pc, 1020, B, o, 0), B, crit); } });
  S.add('third', { name: 'ครั้งที่ 3 (ตีแรง)', life: 0.8, defaults: J({}),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pg = pal(P, 'gold', o), cam = cam0(Pg); fwd(g, x, y, face); return camHit(cam, c, burst(g, t, T0(o) * s, ((o.ty || 0) - 40) * s, (o.ty || 0) * s, s, c, Pg, 1030, 1.1, o), 1.1); } });
})();
