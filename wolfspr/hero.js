// The wolf video sprite as the game hero. Same interface as the old bone rig (chars/mint):
//   loadWolfHero(base) -> Promise<{ rig: { pose(anim, t), drawImages(g, M), setSkins() }, meta: { durations, hits }, skins: [] }>
// Needs wolfspr/data.js (window.WOLF_SPR) and wolfspr/swords.js (window.WOLF_SWORDS) loaded first.
(function () {
  // game move -> sprite move; attacks play faster than the source video so the combo feels snappy.
  // The sprite's 'walk' holds the standing clip and its 'idle' the walking clip (swapped when the sprite was built;
  // the keys stay because the owner's sword placements are saved under them), so they are swapped back here.
  const MAP = { idle: 'walk', run: 'run', walk: 'idle', attack1: 'thrust', attack2: 'sweep', attack3: 'chop', hurt: 'hurt', buff: 'buff', thrust2: 'thrust2' };
  const SPEED = { attack1: 1.6, attack2: 1.6, attack3: 1.6 };
  const RIG_UNITS = 795;    // the pages scale the old rig by HERO_H / 795; the sprite is drawn just as tall
  const SPR_H = 193;        // wolf height in sprite pixels (ears to feet)
  const SZ = 0.85, BLUR = 0.45, SW = { src: 'w_sword.png', gx: 22, gy: 127, cut: 129 };   // same sword look as the sword editor
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; });
  function swordCanvas(im) {
    const k = SZ / 2, P = 3, c = document.createElement('canvas');
    c.width = Math.ceil(im.width * k) + P * 2; c.height = Math.ceil(SW.cut * k) + P * 2;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; if (BLUR > 0) x.filter = 'blur(' + BLUR + 'px)';
    x.drawImage(im, 0, 0, im.width, SW.cut, P, P, im.width * k, SW.cut * k);
    return { c, ox: -P - SW.gx * k, oy: -P - SW.gy * k };
  }
  window.loadWolfHero = function (base) {
    const J = window.WOLF_SPR, S = window.WOLF_SWORDS || {};
    return Promise.all([load(base + 'wolf_sprite.webp'), load(base + SW.src)]).then(([sheet, swImg]) => {
      const sw = swordCanvas(swImg), CW = J.cell[0], CH = J.cell[1], C = J.cols;
      const fps = a => J.anims[MAP[a]].fps * (SPEED[a] || 1);
      const durations = {}, hits = {};
      for (const a in MAP) { const A = J.anims[MAP[a]]; if (!A) continue; durations[a] = A.frames.length / fps(a); if (A.hit != null) hits[a] = A.hit / fps(a); }
      let cur = 'idle', ct = 0;
      const drawSword = (g, s) => { g.save(); g.translate(s[0], s[1]); g.rotate((s[2] + 90) * Math.PI / 180); g.drawImage(sw.c, sw.ox, sw.oy); g.restore(); };
      const rig = {
        setSkins() {},
        pose(a, t) { cur = MAP[a] ? a : 'idle'; ct = t || 0; },
        drawImages(g, M) {
          const name = MAP[cur], A = J.anims[name], N = A.frames.length;
          let i = Math.floor(ct * fps(cur) + 1e-6); i = A.loop ? ((i % N) + N) % N : Math.max(0, Math.min(N - 1, i));
          const F = A.frames[i], ws = S[name] && S[name][i], k = Math.abs(M[3]) * RIG_UNITS / SPR_H;
          g.save(); g.translate(M[4], M[5]); g.scale(M[0] < 0 ? -k : k, k); g.translate(-J.pivot[0], -J.pivot[1]);
          g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          if (ws) for (const s of ws) if (s && s[3] === 'b') drawSword(g, s);     // swords behind the body; null = hidden
          g.drawImage(sheet, (F.i % C) * CW, Math.floor(F.i / C) * CH, CW, CH, 0, 0, CW, CH);
          if (ws) for (const s of ws) if (s && s[3] !== 'b') drawSword(g, s);
          g.restore();
        }
      };
      return { rig, meta: { durations, hits }, skins: [] };
    });
  };
})();
