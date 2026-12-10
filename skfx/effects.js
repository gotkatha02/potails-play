// SKFX effects, one per game skill id. Times are seconds from the moment the game calls the effect.
(function () {
  const S = window.SKFX, H = S.H;

  // one slash + its contact burst; used by every sword-like cut. c = settings, s = scale, T0 = start of the cut
  function cut(g, t, T0, geo, c, P, s, seed, big) {
    const tt = t - T0, sw = c.sweep * (big ? 1.25 : 1), p = H.cl(tt / sw), fade = H.cl((tt - sw) / c.fade);
    if (tt < -0.08 || tt > sw + c.fade + 0.9) return 0;
    const pop = 1 + (c.pop - 1) * (1 - H.back(H.cl(tt / (sw + 0.06)))) + (big ? c.bigPop - 1 : 0) * H.ease(p);
    const o = Object.assign({ P, glow: c.glow, core: c.core, pop }, geo);
    o.cx *= s; o.cy *= s; o.r *= s; o.w *= s * c.width;
    // wind-up spark on the blade just before the cut
    if (tt < 0) { const [bx, by] = H.slashPt(o, 0); H.glow(g, bx, by, 26 * s * c.glow, P[0], 0.9 * (1 + tt / 0.08)); H.star(g, bx, by, 30 * s, P[1], 0.9 * (1 + tt / 0.08), tt * 20); return 0; }
    // afterimage: a thinner arc just inside, one beat behind
    if (c.after > 0) { const o2 = Object.assign({}, o, { r: o.r * 0.8, w: o.w * 0.55, glow: o.glow * 0.7, core: o.core * 0.6 }); g.save(); g.globalAlpha = c.after; H.slash(g, o2, H.cl((tt - sw * 0.25) / sw), H.cl((tt - sw * 1.1) / c.fade)); g.restore(); }
    H.slash(g, o, p, fade);
    // sparks thrown off the leading edge while it sweeps
    const [lx, ly, la] = H.slashPt(o, p);
    if (p < 1) H.parts(g, seed + 5, tt, { n: c.edgeSparks * (big ? 1.5 : 1), x: lx, y: ly, dir: la + Math.PI / 2 * (geo.a1 > geo.a0 ? 1 : -1), spread: 0.7, speed: 420 * s, drag: 5, life: 0.28, size: 2.2 * s, kind: 'spark', c1: P[0], c2: P[1], stagger: sw });
    // speed lines along the cut
    if (c.lines > 0) H.parts(g, seed + 9, tt, { n: c.lines, x: lx, y: ly, dir: la + Math.PI / 2 * (geo.a1 > geo.a0 ? 1 : -1), spread: 0.15, speed: 900 * s, drag: 6, life: 0.2, size: 1.6 * s, kind: 'line', c1: P[1], stretch: 1.6, stagger: sw * 0.8 });
    // contact burst at the end of the sweep
    const hx = geo.hx * s, hy = geo.hy * s, ht = tt - sw * 0.85, B = big ? c.bigBurst : 1;
    if (ht >= 0) {
      const f = H.cl(1 - ht / 0.22);
      H.glow(g, hx, hy, 95 * s * B * c.glow, P[0], 0.85 * f);
      H.glow(g, hx, hy, 40 * s * B, P[1], 1.0 * H.cl(1 - ht / 0.1));
      H.star(g, hx, hy, 70 * s * B, P[1], f, geo.tilt || 0);
      H.star(g, hx, hy, 40 * s * B, P[0], f, (geo.tilt || 0) + 0.78);
      H.parts(g, seed, ht, { n: c.sparks * B, x: hx, y: hy, dir: 0, spread: Math.PI, speed: 620 * s * B, drag: 3.5, grav: 380 * s, life: 0.55, size: 2.8 * s, kind: 'spark', c1: P[0], c2: P[1], stretch: 1.3 });
      H.parts(g, seed + 1, ht, { n: c.shards * B, x: hx, y: hy, dir: -0.3, spread: 1.4, speed: 380 * s * B, drag: 2.5, grav: 700 * s, life: 0.7, size: 5 * s, kind: 'shard', c1: P[1], c2: P[0] });
      H.parts(g, seed + 2, ht, { n: c.embers * B, x: hx, y: hy, dir: -Math.PI / 2, spread: 1.6, speed: 160 * s, drag: 1.5, grav: -60 * s, life: 0.9, size: 3 * s, kind: 'ember', c1: P[0], c2: P[1] });
      H.ring(g, hx, hy, ht, { r0: 10 * s, r1: 120 * s * B * c.wave, w: 7 * s, life: 0.3, c1: P[0], c2: P[1], sy: 1 });
      H.ring(g, hx, 0, ht - 0.03, { r0: 20 * s, r1: 170 * s * B * c.wave, w: 6 * s, life: 0.42, c1: P[0], c2: P[1], sy: 0.62 });
      return f;
    }
    return 0;
  }

  S.K = { cut };

  // สามคมดาบ: three fast cuts (down, up, wide level finisher); game hits at 0.10 / 0.32 / 0.56 s of the action = 0 / 0.22 / 0.46 here
  S.add('tri', { name: 'สามคมดาบ', life: 1.5,
    defaults: {
      gap1: [0.22, 0.05, 0.6, 'เวลาฟันครั้งที่ 2 (วิ)'], gap2: [0.46, 0.1, 0.9, 'เวลาฟันครั้งที่ 3 (วิ)'],
      size: [1, 0.4, 2.5, 'ขนาดรวม'], reach: [210, 100, 400, 'ระยะฟัน (px)'], width: [1, 0.3, 3, 'ความหนาแสงฟัน'],
      sweep: [0.09, 0.03, 0.3, 'ความเร็ววาด (วิ ยิ่งน้อยยิ่งไว)'], fade: [0.26, 0.05, 1, 'เวลาจาง (วิ)'],
      glow: [1.3, 0, 3, 'แสงเรือง'], core: [1, 0, 1.5, 'แกนขาว'], pop: [1.35, 1, 2, 'เด้งขยายตอนฟัน'],
      bigPop: [1.25, 1, 2, 'ครั้งสุดท้ายใหญ่ขึ้น'], bigBurst: [1.6, 1, 3, 'ระเบิดครั้งสุดท้าย'],
      edgeSparks: [26, 0, 80, 'ประกายจากคมดาบ'], after: [0, 0, 1, 'เงาดาบซ้อน (เส้นที่ 2 ด้านใน)'], lines: [10, 0, 40, 'เส้นความเร็ว'], sparks: [34, 0, 120, 'ประกายตอนโดน'], shards: [14, 0, 60, 'เศษแสง'], embers: [18, 0, 60, 'ละอองไฟลอยขึ้น'],
      wave: [1, 0, 3, 'คลื่นกระแทก'], smoke: [10, 0, 40, 'ควันฝุ่น'], smokeCol: ['#c9d6e8', 'สีควัน'],
      shake: [7, 0, 25, 'จอสั่น (px)'], zoom: [0.06, 0, 0.2, 'ซูมกระแทก'], flash: [0.22, 0, 0.35, 'แฟลช'], distort: [6, 0, 20, 'ภาพบิด (ไอร้อน)'] },
    draw(g, x, y, face, t, P, k, o, c) {
      const s = k * c.size, R = c.reach / 210;
      g.translate(x, y); g.scale(face, 1);
      const cuts = [
        { T: 0, geo: { cx: 40 * R, cy: -60, r: 150 * R, w: 62, a0: -2.0, a1: 1.0, tilt: -0.35, sy: 0.6, hx: 150 * R, hy: -30 } },
        { T: c.gap1, geo: { cx: 40 * R, cy: -40, r: 150 * R, w: 62, a0: 1.6, a1: -1.2, tilt: 0.3, sy: 0.6, hx: 155 * R, hy: -45 } },
        { T: c.gap2, geo: { cx: 10 * R, cy: -36, r: 205 * R, w: 84, a0: -2.2, a1: 1.0, tilt: 0, sy: 0.36, hx: 190 * R, hy: -30 }, big: 1 } ];
      // smoke and distortion under the light
      cuts.forEach((q, i) => { const ht = t - q.T - c.sweep * 0.85;
        H.smoke(g, 40 + i, ht, { n: c.smoke * (q.big ? 1.6 : 1), x: q.geo.hx * s, y: -6 * s, dir: 0, spread: 1.3, speed: 110 * s, rise: 40 * s, size: 34 * s, life: 0.9, col: c.smokeCol, alpha: 0.38, stagger: 0.1 });
        if (ht > 0 && ht < 0.35) H.distort(g, o.src, q.geo.hx * s, q.geo.hy * s, (60 + 260 * ht) * s, (40 + 160 * ht) * s, c.distort * (1 - ht / 0.35), t); });
      let cam = { shake: 0, zoom: 0, flash: 0, flashColor: P[1] };
      cuts.forEach((q, i) => { const f = cut(g, t, q.T, q.geo, c, P, s, 100 + i * 17, q.big);
        cam.shake = Math.max(cam.shake, c.shake * f * f * (q.big ? 1.8 : 1)); cam.zoom = Math.max(cam.zoom, c.zoom * f * f * (q.big ? 1 : 0.4));
        const fl = t - q.T - c.sweep * 1.25; if (q.big && fl >= 0) cam.flash = Math.max(cam.flash, c.flash * H.cl(1 - fl / 0.07)); });
      return cam;
    } });
})();
