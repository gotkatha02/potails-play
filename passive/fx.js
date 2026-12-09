// Which sticker-book (passive tree) lines work in the game, and their totals.
// PTFX(ids) → {t: totals by game stat, use: [[line, total]], skip: [[line, total]]}
// The hero (maps5) is a sword fighter with two swords: only lines without a weapon
// condition or with a sword / one-hand / melee / dual-wield condition count.
(function () {
  const OK = /^(ใช้ดาบ|ใช้อาวุธมือเดียว|ใช้อาวุธประชิด|ถือสองมือ)$/;
  // [line name, game stat]; a line is "name #… (condition)"
  const R = [
    [/^แรง$/, 'str', 'n'], [/^ไว$/, 'agi', 'n'], [/^ปัญญา$/, 'int', 'n'],
    [/^เลือดสูงสุด$/, 'hp%', '%'], [/^เลือดสูงสุด$/, 'hp', 'n'], [/^มานาสูงสุด$/, 'mp%', '%'], [/^มานาสูงสุด$/, 'mp', 'n'],
    [/^(ดาเมจ|ดาเมจกายภาพ|ดาเมจโจมตี|ดาเมจประชิด|ดาเมจกายภาพประชิด|ดาเมจกายภาพของท่าโจมตี)$/, 'dmg'],
    [/^ความเร็วโจมตี(ประชิด)?$/, 'aspd'], [/^โอกาสคริ(ประชิด)?$/, 'crit'], [/^ดาเมจคริ$/, 'critx'],
    [/^หลบ$/, 'eva', '%'], [/^(เกราะ|หลบและเกราะ)$/, 'arm', '%'], [/^ความเร็วเดิน$/, 'spd'],
    [/^ฟื้นเลือด$/, 'regen', '%'], [/^ฟื้นเลือด$/, 'regenf', 'n'], [/^ฟื้นมานา$/, 'mpreg', '%'], [/^ดูดเลือด$/, 'leech', /ของดาเมจ(โจมตี|กายภาพ)/],
    [/^โจมตีโดนมอน ได้เลือด$/, 'onhit']];
  function parse(s) {
    const m = s.match(/^(.*?)\s*([+-]?)(\d+(?:\.\d+)?)(%?)(.*?)(?:\s*\((.*)\))?$/);
    if (!m) return null;
    return { name: m[1].replace(/\s*(มีโอกาส|โอกาส)$/, ''), v: (m[2] === '-' ? -1 : 1) * +m[3], pc: m[4], rest: m[5].trim(), cond: m[6] || '', key: s.replace(/[+-]?\d+(\.\d+)?/, '#') };
  }
  window.PTFX = function (ids) {
    const N = (window.PTREE || { n: [] }).n, t = {}, use = new Map(), skip = new Map();
    const add = (map, k, v) => map.set(k, (map.get(k) || 0) + v);
    for (const i of ids || []) {
      const n = N[i]; if (!n || n[2] === 3) continue;
      if (n[2] === 2) { add(skip, 'กฎใหญ่ ' + n[4] + ': ' + n[5], 0); continue; }   // keystones: not in the game yet
      for (const s of String(n[5]).split(' · ')) {
        const p = parse(s); let hit = null;
        if (p && (!p.cond || OK.test(p.cond))) for (const r of R) {
          if (!r[0].test(p.name)) continue;
          if (r[2] === '%' && !p.pc || r[2] === 'n' && p.pc) continue;
          const restOk = r[2] instanceof RegExp ? r[2].test(p.rest) : r[1] === 'onhit' ? /ต่อตัว/.test(p.rest) : /^(ต่อวินาที)?$/.test(p.rest);
          if (restOk) { hit = r[1]; break; }
        }
        if (hit) { t[hit] = (t[hit] || 0) + p.v; add(use, p.key, p.v); }
        else add(skip, p ? p.key : s, p ? p.v : 0);
      }
    }
    return { t, use: [...use], skip: [...skip] };
  };
})();
