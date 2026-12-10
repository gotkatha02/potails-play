// A bone-rig character (the Night Camp style rig of web/chars/<id>, owner 2026-12-09 'เอาเข้าเกมเลย') as the game hero.
// Same interface as wolfspr/hero.js:  loadRigHero(base, id) -> Promise<{ rig: { pose(anim, t), drawImages(g, M), setSkins() }, meta: { durations, hits }, skins }>
// Needs rigspr/rig.js (window.WolfRig). M = [±k, 0, 0, -k, x, y] from maps5.html, where k*795 = the hero's height on screen.
(function () {
  const MAP = { idle: 'idle', run: 'run', walk: 'walk', attack1: 'attack1', attack2: 'attack2', attack3: 'attack3', hurt: 'hurt', buff: 'attack3', thrust2: 'attack1' };
  const WEAPON = { dragonkid: 'bat' };
  const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; });
  window.loadRigHero = function (base, id) {
    // a held weapon keeps one angle in the fist (the owner's 'ล็อกตามมือ'); the page's tuner values are not on this site yet
    if (!window.WTUNE) window.WTUNE = { lock: true, rot: 0, rots: {}, slide: 0, side: 0, scale: 1, head: { r: 0, x: 0, y: 0 } };
    const dir = base + 'chars/' + id + '/';
    return fetch(dir + 'char.json').then(r => r.json()).then(j => {
      const data = j.skeleton, m = j.meta, names = new Set();
      for (const sk of data.skins) for (const slot in sk.attachments) for (const a in sk.attachments[slot]) names.add(sk.attachments[slot][a].path || a);
      const images = {};
      return Promise.all([...names].map(n => load(dir + 'images/' + n + '.png').then(im => { images[n] = im; }, () => {}))).then(() => {
        const R = new window.WolfRig.Rig(data, images), w = WEAPON[id];
        R.setSkins(['default'].concat(w ? ['weapon_f/' + w] : []));
        const H = (m.body && m.body.y1) || 795, K = 795 / H;          // drawn as tall as the wolf (ears / horns to feet)
        const durations = {}, hits = {};
        for (const a in MAP) { if (m.durations[MAP[a]] != null) durations[a] = m.durations[MAP[a]]; if (m.hits && m.hits[MAP[a]] != null) hits[a] = m.hits[MAP[a]]; }
        let cur = 'idle', ct = 0, prev = null;
        const rig = {
          setSkins() {},
          pose(a, t) { const n = MAP[a] || 'idle'; if (n !== cur) { prev = { anim: cur, t: ct, at: performance.now() }; cur = n; } ct = t || 0; },
          drawImages(g, M) {
            const w = prev ? Math.min(1, (performance.now() - prev.at) / (/attack/.test(cur) ? 110 : 220)) : 1;     // eased cross-fade: 0.22 s, into an attack 0.11 s
            const loop = (m.loops || ['idle', 'walk', 'run']).indexOf(cur) >= 0, d = m.durations[cur] || 1;
            const t = loop ? ct % d : Math.min(ct, d);
            R.pose(cur, t, w < 1 ? { anim: prev.anim, t: prev.t, w } : null); if (w >= 1) prev = null;
            R.drawImages(g, [M[0] * K, M[1], M[2], M[3] * K, M[4], M[5]]);
          }
        };
        return { rig, meta: { durations, hits }, skins: [] };
      });
    });
  };
})();
