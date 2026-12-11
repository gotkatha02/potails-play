// SKFX: the 6 class-3 sword trial skills (maps5.html TRYS, ?try=1 / ?try=2), redrawn in the approved soft-light style (owner 2026-12-11 'เอาให้เป็นเอฟเฟคแบบใหม่ให้หมด').
// Same timings as the old classfx.js versions: the game (fx3.js SKT) fires the damage callbacks at these times; these only draw.
(function () {
  const S = window.SKFX, H = S.H, K = S.K2, PI = Math.PI, TAU = PI * 2;
  const { J, CUT, cam0, camHit, fwd, pal, burst, slam, streak } = K;
  const G = (P, o) => pal(P, 'gold', o);
  // one soft crescent (no burst), revealed by p and faded by fade
  const arc = (g, o, p, fade, al) => { g.save(); g.globalAlpha = al == null ? 1 : al; H.slash(g, o, p, fade); g.restore(); };
  // a short nearly straight cut through (x, y) along angle a, length ~ r
  const line = (g, t, x, y, a, r, w, s, c, P, life) => { if (t < 0 || t > life) return; const p = H.cl(t / 0.05), fade = H.cl((t - 0.05) / (life - 0.05)), R = r * 1.6 * s, span = 0.62;
    arc(g, { cx: x - Math.cos(a - PI / 2) * R, cy: y - Math.sin(a - PI / 2) * R, r: R, w: w * s * c.width, a0: a - PI / 2 - span / 2, a1: a - PI / 2 + span / 2, tilt: 0, sy: 1, P, glow: c.glow, core: c.core, pop: 1 }, p, fade); };

  // ระบำพันใบมีด: he turns forward like a screw: two gold blades circle him the whole time, a soft pulse on every beat (0.13 s)
  S.add('helixDance', { name: 'ระบำพันใบมีด', life: 1.3, defaults: J({ dur: [1.05, 0.4, 3, 'เวลาหมุน (วิ)'], r: [150, 80, 260, 'รัศมีใบมีด'], spd: [16, 4, 30, 'ความเร็วหมุน'], bw: [38, 10, 80, 'ความหนาใบมีด'] }, CUT),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.D || c.dur, Pg = G(P, o), env = Math.min(1, t * 8, (T + 0.25 - t) * 4), cam = cam0(Pg); fwd(g, x, y, face); if (env <= 0) return null;
      const beat = t % 0.13, pf = H.cl(1 - beat / 0.12) * (t < T ? 1 : 0);
      H.glow(g, 0, 0, c.r * 1.25 * s, Pg[0], (0.18 + 0.22 * pf) * env, 0.44);
      for (let i = 0; i < 2; i++) { const a0 = t * c.spd + i * PI, h = (-34 + Math.sin(t * 9 + i * 2) * 14) * s;
        arc(g, { cx: 0, cy: h, r: c.r * s * (1 - i * 0.12), w: c.bw * s * c.width * (1 - i * 0.2), a0, a1: a0 + 2.3, tilt: 0, sy: 0.44, P: Pg, glow: c.glow, core: c.core, pop: 1 + 0.12 * pf }, 1, 0, env * (i ? 0.75 : 1)); }
      H.parts(g, 600 + Math.floor(t / 0.13), beat, { n: c.edgeSparks * 0.35, x: 0, y: -34 * s, dir: 0, spread: PI, speed: 520 * s, drag: 3, grav: 200 * s, life: 0.3, size: 2.2 * s, kind: 'spark', c1: Pg[0], c2: Pg[1], sy: 0.5 });
      cam.shake = c.shake * 0.3 * pf * env; return cam; } });

  // เงาระบำ: three gold shades of him fly to the target, cut round it together (0.27 s), one burst at 0.36, then fly back
  S.add('shadowDance', { name: 'เงาระบำ', life: 1.1, defaults: J({ R0: [92, 50, 160, 'ระยะเงาจากเป้า'] }, Object.assign({}, CUT, { shake: [12, 0, 25, 'จอสั่น (px)'], flash: [0.2, 0, 0.35, 'แฟลช'] })),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, Pg = G(P, o), cam = cam0(Pg), tx = (o.tx != null ? o.tx : 190) * s, ty = (o.ty || 0) * s, R0 = c.R0 * s; fwd(g, x, y, face);
      for (let i = 0; i < 3; i++) { const a = -PI / 2 + i / 3 * TAU + 0.5, sx = tx + Math.cos(a) * R0, sy = ty + Math.sin(a) * R0 * 0.5; let px = sx, py = sy, al = 0.85;
        if (t < 0.14) { const q = H.ease(t / 0.14); px = sx * q; py = sy * q; al = 0.6; } else if (t > 0.72) { const q = H.ease(H.cl((t - 0.72) / 0.28)); px = sx * (1 - q); py = sy * (1 - q); al = 0.85 * (1 - q); }
        if (al > 0.02) { H.glow(g, px, py - 40 * s, 34 * s, Pg[0], 0.55 * al, 1.9); H.glow(g, px, py - 62 * s, 14 * s, Pg[1], 0.7 * al); }
        if (t >= 0.27 && t < 0.62) { const q = t - 0.27, a0 = a + PI * 0.6; arc(g, { cx: tx, cy: ty - 40 * s, r: R0 * 1.25, w: 36 * s * c.width, a0, a1: a0 + 2.2, tilt: 0, sy: 0.45, P: Pg, glow: c.glow, core: c.core, pop: 1 }, H.cl(q / 0.07), H.cl((q - 0.07) / 0.26)); } }
      if (t >= 0.36) { camHit(cam, c, burst(g, t - 0.36, tx, ty - 40 * s, ty, s, Object.assign({}, c, { wave: 0 }), Pg, 620, 1.3, o, null), 1.2, 1); slam(g, t - 0.36, tx, ty, R0 * 2.1, s, c, Pg, 630, o); }
      return cam; } });

  // ระบำสุดท้าย (ultimate): soft gold floor, three big blades turning round the ring for T seconds, a pulse every beat (0.4 s), then one gold blast
  S.add('lastDance', { name: 'ระบำสุดท้าย', life: 4.8, defaults: J({ dur: [4, 1, 6, 'เวลาพายุ (วิ)'], r: [300, 150, 400, 'รัศมี'], spd: [3.4, 1, 8, 'ความเร็วหมุน'], bw: [46, 10, 90, 'ความหนาใบมีด'] },
      Object.assign({}, CUT, { shake: [20, 0, 30, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.3, 0, 0.35, 'แฟลช'] })),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.D || c.dur, r = (o.r || c.r) * s, Pg = G(P, o), cam = cam0(Pg); fwd(g, x, y, face);
      const env = Math.min(1, t * 3, (T - t) * 4);
      if (env > 0) { const bt = (t - 0.15) % 0.4, pf = t > 0.15 ? H.cl(1 - bt / 0.25) : 0;
        H.glow(g, 0, 0, r * 1.05, Pg[0], (0.16 + 0.12 * pf) * env, 0.5);
        for (let i = 0; i < 3; i++) { const dir = i % 2 ? -1 : 1, a0 = t * c.spd * dir * (1 + i * 0.2) + i * 2.1, rr = r * (0.55 + i * 0.2), h = (-30 - i * 22) * s;
          arc(g, { cx: 0, cy: h, r: rr, w: c.bw * s * c.width * (1 - i * 0.15), a0, a1: a0 + 1.9 * dir, tilt: 0, sy: 0.48, P: Pg, glow: c.glow, core: c.core, pop: 1 + 0.08 * pf }, 1, 0, env * (0.7 + 0.3 * pf)); }
        H.parts(g, 640 + Math.floor(t / 0.8), t % 0.8, { n: c.embers, x: 0, y: -20 * s, dir: -PI / 2, spread: 2.2, speed: r * 0.6, drag: 1, grav: -40 * s, life: 0.8, size: 2.6 * s, kind: 'ember', c1: Pg[0], c2: Pg[1], stagger: 0.7, sy: 0.5 });
        cam.shake = c.shake * 0.12 * pf * env; }
      if (t >= T) { camHit(cam, c, slam(g, t - T, 0, 0, r * 1.1, s, c, Pg, 650, o), 1, 1); burst(g, t - T, 0, -50 * s, 0, s, c, Pg, 660, 1.6, o, null);
        H.parts(g, 670, t - T, { n: c.embers * 3, x: 0, y: -30 * s, dir: 0, spread: PI, speed: r * 2.2, drag: 2.2, grav: 120 * s, life: 1, size: 4 * s, kind: 'ember', c1: Pg[0], c2: Pg[1], sy: 0.5 }); }
      return cam; } });

  // เส้นตัดฟ้า: a thin line of light marks the path for 0.5 s, then he is already at the far end and the whole line cuts at once
  S.add('skyLine', { name: 'เส้นตัดฟ้า', life: 1.1, defaults: J({ wait: [0.5, 0.2, 1, 'รอก่อนตัด (วิ)'], len: [420, 150, 500, 'ระยะ (ตัวอย่าง)'] }, Object.assign({}, CUT, { shake: [16, 0, 25, 'จอสั่น (px)'], flash: [0.25, 0, 0.35, 'แฟลช'] })),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, L = (o.tx != null ? o.tx : c.len) * s, W = c.wait, Pg = G(P, o), cam = cam0(Pg), z = -42 * s; fwd(g, x, y, face);
      if (t < W + 0.05) { const gr = H.cl(t / 0.05), al = 0.55 + 0.2 * Math.sin(t * 40); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        [[7, Pg[0], 0.18], [2.4, Pg[1], al]].forEach(([w, col, a]) => { g.strokeStyle = col; g.globalAlpha = a; g.lineWidth = w * s; g.beginPath(); g.moveTo(0, z); g.lineTo(L * gr, z); g.stroke(); }); g.restore();
        H.glow(g, L * gr, z, 30 * s, Pg[0], 0.5); }
      if (t >= W) { streak(g, t - W, 0, L, z, 40 * s, s, c, Pg, 680, 0.05); camHit(cam, c, burst(g, t - W, L, z, 0, s, c, Pg, 690, 1.1, o, 0), 1, 1); }
      return cam; } });

  // สิบดาบในหนึ่งลม: ten quick cuts cross on one target inside 0.5 s, the tenth is one big gold cut
  S.add('tenCuts', { name: 'สิบดาบในหนึ่งลม', life: 1.1, defaults: J({ dur: [0.5, 0.2, 1.2, 'เวลาฟันครบ (วิ)'] }, Object.assign({}, CUT, { shake: [14, 0, 25, 'จอสั่น (px)'], flash: [0.22, 0, 0.35, 'แฟลช'] })),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.D || c.dur, tx = (o.tx != null ? o.tx : 190) * s, ty = ((o.ty || 0) - 40) * s, Pg = G(P, o), cam = cam0(Pg); fwd(g, x, y, face);
      for (let i = 0; i < 9; i++) { const ti = 0.06 + i * (T - 0.12) / 9, a = (i * 2.4) % PI - PI / 2; line(g, t - ti, tx, ty, a, 95, 22, s, c, P, 0.18); }
      if (t >= T) { const q = t - T; line(g, q, tx, ty, 0.25, 150, 34, s, c, Pg, 0.35); camHit(cam, c, burst(g, q, tx, ty, ty + 40 * s, s, c, Pg, 700, 1.4, o, 0), 1.2, 1); }
      return cam; } });

  // ดาบสิ้นลม (ultimate): the screen goes dark, a thin line settles on every enemy, he slides the blade home and every line cuts at once (T)
  S.add('lastBreath', { name: 'ดาบสิ้นลม', life: 1.7, defaults: J({ dur: [1.1, 0.5, 2, 'เวลาก่อนตัด (วิ)'], dark: [0.5, 0, 0.8, 'ความมืด'] }, Object.assign({}, CUT, { shake: [22, 0, 30, 'จอสั่น (px)'], zoom: [0.12, 0, 0.2, 'ซูมกระแทก'], flash: [0.3, 0, 0.35, 'แฟลช'] })),
    draw(g, x, y, face, t, P, k, o, c) { const s = k * c.size, T = o.D || c.dur, Pg = G(P, o), cam = cam0(Pg);
      const list = o.list || [[190, 0], [235, -60], [250, 60], [310, -15], [345, 45]], dk = Math.min(1, t / 0.25, (T + 0.5 - t) / 0.3);
      if (dk > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = dk * c.dark; g.fillStyle = '#0c1026'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); }
      fwd(g, x, y, face);
      list.forEach(([lx, ly], i) => { const X = lx * s, Y = (ly - 40) * s, a = (i * 1.9) % PI - PI / 2, d0 = 0.15 + i * 0.08;
        if (t >= d0 && t < T) { const gr = H.cl((t - d0) * 5), dx = Math.cos(a) * 110 * s, dy = Math.sin(a) * 77 * s; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.strokeStyle = P[1]; g.globalAlpha = 0.85; g.lineWidth = 1.8 * s;
          g.beginPath(); g.moveTo(X - dx, Y - dy); g.lineTo(X - dx + 2 * dx * gr, Y - dy + 2 * dy * gr); g.stroke(); g.restore(); }
        if (t >= T) { line(g, t - T, X, Y, a, 170, 36, s, c, Pg, 0.4); burst(g, t - T, X, Y, Y + 40 * s, s, Object.assign({}, c, { smoke: c.smoke * 0.5, wave: 0, sparks: c.sparks * 0.6 }), Pg, 710 + i * 7, 0.8, o, 0); } });
      if (t >= T) camHit(cam, c, H.cl(1 - (t - T) / 0.25), 1, 1);
      return cam; } });
})();
