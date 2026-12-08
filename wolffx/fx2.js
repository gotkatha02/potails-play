// wolffx/fx2.js: exaggerated skill effects for the wolf video sprite.
// One stage: background, the wolf sprite (with its sword placements), three straw dummies, and an effects engine with
// particles, additive glow + bloom, shockwaves with screen distortion, smoke, sword slashes, projectiles, pillars, rays,
// runes, ground cracks, lightning, afterimages, dash, hero scale punch and tint, screen shake, camera zoom punch, flash,
// darkening, slow motion and hit-stop. Recipes (wolffx/recipes.js) are lists of timed events; every number is editable.
// World units: 1 unit = 1 sprite pixel (the wolf is ~188 units tall), x to the right, y up, hero feet at (0, 0).
(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const ease = { out: f => 1 - (1 - f) * (1 - f), out3: f => 1 - Math.pow(1 - f, 3), inout: f => f * f * (3 - 2 * f) };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };

  // ---------------- colour: hex -> rgb, global hue / saturation shift ----------------
  const hexRgb = h => { h = (h || '#ffffff').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function shiftRgb(rgb, hue, sat) {
    if (!hue && sat === 1) return rgb;
    let [r, g, b] = rgb.map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2;
    if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
    h = ((h + hue / 360) % 1 + 1) % 1; s = clamp(s * sat, 0, 1);
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    const f = t => { t = (t % 1 + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
    return s === 0 ? [l * 255, l * 255, l * 255] : [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }

  // ---------------- event schema: labels (Thai), ranges and defaults; the preview tool builds its sliders from this ----------------
  const ANCH = ['hand', 'tip', 'mid', 'hand_b', 'chest', 'head', 'top', 'feet', 'back', 'front', 't1', 't2', 't3', 'tall', 'tcenter', 'sky'];
  const ANCH_TH = { hand: 'มือหน้า', tip: 'ปลายดาบ', mid: 'กลางดาบ', hand_b: 'มือหลัง', chest: 'อก', head: 'หัว', top: 'เหนือหัว', feet: 'เท้า', back: 'หลัง', front: 'หน้าตัว', t1: 'หุ่น 1', t2: 'หุ่น 2', t3: 'หุ่น 3', tall: 'หุ่นทุกตัว', tcenter: 'กลางหุ่น', sky: 'ฟ้าเหนือหุ่น' };
  const SHAPES = ['dot', 'spark', 'star', 'ember', 'shard', 'debris', 'feather', 'ring', 'plus', 'rock', 'drop', 'pic'];
  // pictures made for the effects (wolffx/img/<name>.webp): an equal-cell strip of n frames. Loaded on first use.
  const IMGS = { buffup: { n: 6, th: 'ลูกศรบัฟ' }, sparkle: { n: 6, th: 'ประกายดาว' }, dashdust: { n: 6, th: 'ฝุ่นพุ่งตัว' }, hammer: { n: 4, th: 'ค้อนไฟยักษ์' }, axe: { n: 4, th: 'ขวานไฟยักษ์' }, crack: { n: 6, th: 'พื้นแตกลาวา' }, rocks: { n: 8, th: 'ก้อนหิน' }, shield: { n: 1, th: 'โล่มังกร' }, wolfspirit: { n: 6, th: 'วิญญาณหมาป่าไฟ' }, dragonaura: { n: 6, th: 'ออร่ามังกร' }, cross: { n: 5, th: 'กางเขนไฟ' }, poisondrop: { n: 8, th: 'ฟอง/หยดพิษ' }, poisonpool: { n: 6, th: 'บ่อพิษ' }, poisonboom: { n: 6, th: 'ระเบิดพิษรูปเห็ด' }, poisongas: { n: 6, th: 'ควันพิษ' }, thunderbeast: { n: 6, th: 'สัตว์สายฟ้า' }, muzzle: { n: 6, th: 'ประกายปากกระบอก' }, potsplash: { n: 6, th: 'ขวดยาแตกสาด' }, boom: { n: 6, th: 'ระเบิดไฟ' }, turret: { n: 6, th: 'แผงปืนแครอท' }, labtable: { n: 6, th: 'โต๊ะแล็บ' }, items: { n: 8, th: 'ของปา/กระสุน' }, blackhole: { n: 6, th: 'หลุมดำ' }, icetornado: { n: 6, th: 'ทอร์นาโดหิมะ' }, iceblock: { n: 6, th: 'ก้อนน้ำแข็งห่อ' }, snowman: { n: 6, th: 'ตุ๊กตาหิมะ' }, icespike: { n: 6, th: 'ผลึกน้ำแข็งผุด' }, icegems: { n: 4, th: 'ผลึกน้ำแข็ง/มงกุฎ' }, holyitems: { n: 8, th: 'ของแสง (แกะ)' }, holyspear: { n: 6, th: 'หอกแสงพุ่ง' }, wings: { n: 6, th: 'ปีกขนนกทอง' }, garden: { n: 6, th: 'สวนดอกไม้ทอง' }, meteor: { n: 6, th: 'อุกกาบาตไฟ' }, quicksand: { n: 6, th: 'วงทรายดูด' }, lavapool: { n: 6, th: 'แอ่งลาวา' }, stoneweap: { n: 8, th: 'ค้อน/ดาบหิน' }, stonehand: { n: 8, th: 'มือหิน/เสาหิน' }, stonewall: { n: 6, th: 'กำแพงหิน' }, phoenix: { n: 6, th: 'นกเพลิง' }, banner: { n: 8, th: 'ธงรบ/แตรศึก' }, dustdome: { n: 6, th: 'โดมฝุ่น' }, bash: { n: 6, th: 'โล่กระแทก' }, dustgeyser: { n: 6, th: 'ฝุ่นพวยพุ่ง' }, rhinoitems: { n: 8, th: 'ของแรด' }, rhinospirit: { n: 6, th: 'แรดวิญญาณวิ่ง' }, catcrit: { n: 4, th: 'ตราคริ/กะโหลก' }, cateye: { n: 4, th: 'ตาแมว/วงตา' }, catspirit: { n: 6, th: 'วิญญาณแมวทอง' }, dice: { n: 8, th: 'ลูกเต๋าทอง' }, roulette: { n: 6, th: 'วงล้อรูเล็ต' }, catdagger: { n: 4, th: 'มีดเงา' }, catcards: { n: 8, th: 'ไพ่แมว' }, pandaitems: { n: 8, th: 'ของแพนด้าแดง' }, waterring: { n: 6, th: 'วงน้ำหมุน' }, bigpalm: { n: 6, th: 'ฝ่ามือยักษ์ทอง' }, lotus: { n: 6, th: 'ดอกบัวบาน' }, windtornado: { n: 6, th: 'พายุลมหมุน' }, tigerclaw: { n: 4, th: 'กรงเล็บเสือ' }, qidragon: { n: 6, th: 'คลื่นปราณหัวมังกร' }, qiorb: { n: 6, th: 'ลูกปราณ' }, shadowsmoke: { n: 6, th: 'ควันเงา' }, blizzard: { n: 6, th: 'พายุหิมะ' }, icemeteor: { n: 6, th: 'อุกกาบาตน้ำแข็ง' }, eclipse: { n: 6, th: 'สุริยุปราคา' }, frostburst: { n: 6, th: 'ระเบิดน้ำแข็ง' }, iceneedle: { n: 6, th: 'เข็มน้ำแข็ง' } };
  const IMG_TH = Object.fromEntries(Object.entries(IMGS).map(([k, v]) => [k, v.th]));
  const imgCache = {};
  const fxImg = name => { if (!IMGS[name]) return null; let im = imgCache[name]; if (!im) { im = imgCache[name] = new Image(); im.src = (window.FX2_IMG_BASE || 'wolffx/img/') + name + '.webp'; } return im.complete && im.naturalWidth ? im : null; };
  const SHAPE_TH = { dot: 'จุดเรือง', spark: 'ประกายเส้น', star: 'ดาว', ember: 'ถ่านไฟ', shard: 'เศษคริสตัล', debris: 'เศษหิน', rock: 'ก้อนหิน (ภาพ)', drop: 'ฟอง/หยดพิษ (ภาพ)', pic: 'ภาพ (ตามช่องภาพ)', feather: 'ขนนก/ใบไม้', ring: 'วงเล็ก', plus: 'กากบาทรักษา' };
  const FORMS = ['palm', 'whale', 'golem', 'bird', 'card', 'dice', 'shield', 'sword', 'spear', 'fist', 'flask', 'tornado', 'spirit', 'turret', 'dragon', 'axe', 'book', 'wheel', 'rock', 'rhino', 'snowman', 'cross', 'gcross', 'img', 'gum', 'twister', 'vortex'];
  const FORM_TH = { palm: 'ฝ่ามือยักษ์', whale: 'วาฬ', golem: 'ยักษ์หิน', bird: 'นกเพลิง', card: 'ไพ่', dice: 'ลูกเต๋า', shield: 'โล่', sword: 'ดาบ', spear: 'หอก', fist: 'หมัด', flask: 'ขวดยา', tornado: 'ทอร์นาโด', spirit: 'ภูต', turret: 'แผงปืน', dragon: 'หัวมังกร', axe: 'ขวาน', book: 'คัมภีร์', wheel: 'วงล้อ', rock: 'เสาหิน', rhino: 'แรดวิญญาณ', snowman: 'ตุ๊กตาหิมะ', cross: 'กางเขน', gcross: 'กางเขนบนพื้น', img: 'ภาพ (เลือกในช่องภาพ)', gum: 'หมากฝรั่งติดพื้น', twister: 'ทอร์นาโดเกลียว', vortex: 'หลุมดำวังวน' };
  const SHOTS = ['orb', 'arrow', 'bullet', 'blade', 'card', 'rock', 'comet', 'spear', 'flask', 'shuriken'];
  const SHOT_TH = { orb: 'ลูกเวท', arrow: 'ลูกศร', bullet: 'กระสุน', blade: 'มีด/ดาบ', card: 'ไพ่', rock: 'หิน', comet: 'ดาวตก', spear: 'หอก', flask: 'ขวดยา', shuriken: 'ดาวกระจาย' };
  const C = (k, l) => [k, l, 'color'], N = (k, l, a, b, s) => [k, l, 'num', a, b, s], B = (k, l) => [k, l, 'bool'], S = (k, l, o) => [k, l, 'sel', o];
  const POS = [S('at', 'ตำแหน่ง', ANCH), N('dx', 'เลื่อน X', -300, 300, 1), N('dy', 'เลื่อน Y', -200, 300, 1)];
  const TYPES = {
    burst: { th: 'อนุภาค', f: [...POS, S('shape', 'รูปทรง', SHAPES), N('n', 'จำนวน', 0, 400, 1), N('dur', 'ปล่อยต่อเนื่อง (วิ)', 0, 4, 0.05), N('spd', 'ความเร็ว', 0, 1600, 10), N('spdV', 'ความเร็วสุ่ม', 0, 1, 0.05), N('ang', 'ทิศ (องศา)', -180, 180, 1), N('spread', 'กระจาย (องศา)', 0, 360, 1), N('life', 'อายุ (วิ)', 0.05, 4, 0.05), N('size', 'ขนาด', 1, 80, 0.5), N('sizeEnd', 'ขนาดตอนจบ ×', 0, 3, 0.05), N('grav', 'แรงโน้มถ่วง', -1500, 2500, 10), N('drag', 'แรงต้าน', 0, 10, 0.1), N('rad', 'รัศมีเกิด', 0, 400, 1), N('squash', 'แบนกับพื้น', 0.1, 1, 0.05), B('inward', 'ดูดเข้าหาจุด'), B('follow', 'ตามตัว'), B('add', 'เรืองแสง'), C('c1', 'สี 1'), C('c2', 'สี 2'), C('c3', 'สี 3')] },
    glow: { th: 'แสงเรือง', f: [...POS, N('r', 'รัศมี', 5, 900, 1), N('a', 'ความสว่าง', 0, 2, 0.05), N('life', 'อายุ', 0.05, 4, 0.05), N('grow', 'ขยาย ×', 0.2, 4, 0.05), N('pulse', 'กะพริบ', 0, 30, 0.5), B('follow', 'ตามตัว'), C('c1', 'สี')] },
    ring: { th: 'คลื่นกระแทก', f: [...POS, N('r0', 'รัศมีเริ่ม', 0, 400, 1), N('r1', 'รัศมีจบ', 10, 1400, 1), N('w', 'ความหนา', 1, 200, 1), N('life', 'อายุ', 0.05, 3, 0.05), N('a', 'ความสว่าง', 0, 2, 0.05), N('squash', 'แบนกับพื้น', 0.1, 1, 0.05), N('dist', 'บิดภาพ', 0, 1, 0.01), C('c1', 'สี')] },
    smoke: { th: 'ควัน/ฝุ่น', f: [...POS, N('n', 'จำนวน', 0, 120, 1), N('size', 'ขนาด', 5, 200, 1), N('grow', 'ขยาย ×', 0.5, 6, 0.1), N('life', 'อายุ', 0.1, 5, 0.05), N('a', 'ความทึบ', 0, 1, 0.02), N('spd', 'ความเร็ว', 0, 900, 5), N('ang', 'ทิศ', -180, 180, 1), N('spread', 'กระจาย', 0, 360, 1), N('rise', 'ลอยขึ้น', -200, 400, 5), N('rad', 'รัศมีเกิด', 0, 300, 1), N('squash', 'แบนกับพื้น', 0.1, 1, 0.05), C('c1', 'สี')] },
    slash: { th: 'รอยฟัน', f: [...POS, N('r', 'รัศมี', 10, 600, 1), N('th', 'ความหนา', 2, 200, 1), N('a0', 'มุมเริ่ม', -360, 360, 1), N('a1', 'มุมจบ', -360, 360, 1), N('sweep', 'เวลาตวัด', 0.01, 1, 0.01), N('life', 'อายุ', 0.05, 2, 0.05), N('tilt', 'เอียง (แบน)', 0.1, 1, 0.05), N('rot', 'หมุน', -180, 180, 1), N('n', 'จำนวนครั้ง', 1, 12, 1), N('gap', 'ห่างกัน (วิ)', 0, 0.5, 0.01), N('jit', 'สุ่มมุม', 0, 180, 1), N('dist', 'บิดภาพ', 0, 1, 0.01), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สีขอบ'), C('c2', 'สีแกน')] },
    wave: { th: 'คลื่นพุ่ง', f: [...POS, N('speed', 'ความเร็ว', 50, 3000, 10), N('range', 'ระยะ', 50, 1400, 10), N('r', 'ขนาด', 10, 400, 1), N('th', 'ความหนา', 2, 150, 1), N('grow', 'ขยายระหว่างทาง ×', 0.2, 4, 0.05), N('tilt', 'แบน', 0.1, 1, 0.05), N('trail', 'อนุภาคตามหลัง', 0, 200, 1), N('dmg', 'ดาเมจตอนผ่าน', 0, 9999, 1), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สีขอบ'), C('c2', 'สีแกน')] },
    pillar: { th: 'เสาแสง', f: [...POS, N('w', 'กว้าง', 4, 500, 1), N('ht', 'สูง', 50, 2000, 10), N('life', 'อายุ', 0.05, 4, 0.05), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สีขอบ'), C('c2', 'สีแกน')] },
    rays: { th: 'ลำแสงรอบทิศ', f: [...POS, N('n', 'จำนวน', 2, 40, 1), N('len', 'ยาว', 20, 1500, 5), N('w', 'กว้าง (องศา)', 1, 40, 0.5), N('life', 'อายุ', 0.05, 4, 0.05), N('spin', 'หมุน', -4, 4, 0.05), N('a', 'ความสว่าง', 0, 2, 0.05), B('follow', 'ตามตัว'), C('c1', 'สี')] },
    rune: { th: 'วงเวท', f: [...POS, N('r', 'รัศมี', 10, 600, 1), N('life', 'อายุ', 0.1, 6, 0.05), N('spin', 'หมุน', -6, 6, 0.05), N('squash', 'แบนกับพื้น', 0.1, 1, 0.05), N('a', 'ความสว่าง', 0, 2, 0.05), B('follow', 'ตามตัว'), C('c1', 'สี')] },
    crack: { th: 'พื้นแตก', f: [...POS, N('n', 'จำนวนรอย', 1, 30, 1), N('len', 'ยาว', 10, 700, 5), N('life', 'อายุ', 0.1, 6, 0.05), N('w', 'หนา', 1, 20, 0.5), C('c1', 'สีแสงในรอย')] },
    bolt: { th: 'สายฟ้า', f: [...POS, S('to', 'ไปที่', ANCH), N('n', 'จำนวนสาย', 1, 10, 1), N('seg', 'จำนวนหัก', 3, 30, 1), N('jag', 'ความหยัก', 0, 120, 1), N('w', 'หนา', 1, 30, 0.5), N('life', 'อายุ', 0.05, 2, 0.05), C('c1', 'สี')] },
    moon: { th: 'พระจันทร์', f: [...POS, N('r', 'รัศมี', 10, 600, 1), N('life', 'อายุ', 0.1, 6, 0.05), N('phase', 'เสี้ยว', 0, 1, 0.02), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สี')] },
    hit: { th: 'โดนเป้า', f: [S('tg', 'เป้า', ['all', 't1', 't2', 't3']), N('dmg', 'ดาเมจ', 0, 99999, 1), B('crit', 'คริติคอล'), N('n', 'จำนวนครั้ง', 1, 12, 1), N('gap', 'ห่างกัน (วิ)', 0, 0.5, 0.01), N('knock', 'กระเด็น', 0, 300, 1), N('lift', 'ลอยขึ้น', 0, 300, 1), N('spark', 'ประกายตอนโดน', 0, 80, 1), C('c1', 'สีประกาย')] },
    shake: { th: 'สั่นจอ', f: [N('amp', 'แรง', 0, 60, 0.5), N('dur', 'นาน (วิ)', 0.02, 3, 0.02), N('freq', 'ถี่', 5, 80, 1)] },
    flash: { th: 'แฟลชจอ', f: [N('a', 'ความสว่าง', 0, 1, 0.02), N('life', 'นาน', 0.02, 2, 0.02), C('c1', 'สี')] },
    darken: { th: 'จอมืด', f: [N('a', 'ความมืด', 0, 1, 0.02), N('in', 'ค่อยมืด (วิ)', 0, 2, 0.02), N('hold', 'ค้าง', 0, 5, 0.05), N('out', 'ค่อยสว่าง', 0, 3, 0.02), C('c1', 'สี')] },
    zoom: { th: 'ซูมกล้อง', f: [S('at', 'ซูมไปที่', ANCH), N('amt', 'ซูม ×', -0.5, 1, 0.01), N('in', 'เข้า (วิ)', 0.01, 1, 0.01), N('hold', 'ค้าง', 0, 3, 0.02), N('out', 'ออก', 0.02, 2, 0.02)] },
    hitstop: { th: 'หยุดภาพ', f: [N('sec', 'นาน (วิ)', 0, 0.6, 0.01)] },
    slowmo: { th: 'สโลว์', f: [N('amt', 'ความเร็ว ×', 0.05, 1, 0.01), N('dur', 'นาน (วิ)', 0.02, 3, 0.02)] },
    dash: { th: 'พุ่งตัว', f: [N('dx', 'ระยะ X', -600, 900, 5), N('lift', 'กระโดดสูง', 0, 400, 5), N('dur', 'เวลาพุ่ง', 0.01, 1, 0.01), N('hold', 'ค้าง', 0, 2, 0.02), N('back', 'กลับ', 0, 1.5, 0.02)] },
    clone: { th: 'ร่างแยก', f: [N('dx', 'ห่างจากตัว X', -400, 400, 1), N('dy', 'ลอยสูง Y', 0, 300, 1), N('life', 'อยู่นาน', 0.1, 8, 0.05), N('a', 'ความชัด', 0, 1, 0.02), N('dark', 'ความเข้ม', 0, 1, 0.02), C('c1', 'สีเงา')] },
    ghosts: { th: 'ภาพติดตา', f: [N('dur', 'นาน', 0.02, 3, 0.02), N('every', 'ทุกๆ (วิ)', 0.01, 0.3, 0.01), N('life', 'อายุภาพ', 0.05, 2, 0.05), N('a', 'ความชัด', 0, 1, 0.02), C('c1', 'สี')] },
    punch: { th: 'ตัวขยาย', f: [N('amt', 'ขยาย ×', -0.5, 1.5, 0.01), N('in', 'เข้า', 0.01, 1, 0.01), N('hold', 'ค้าง', 0, 3, 0.02), N('out', 'ออก', 0.02, 2, 0.02)] },
    tint: { th: 'ตัวเรืองสี', f: [S('mode', 'แบบ', ['glow', 'steel']), N('a', 'ความแรง', 0, 1, 0.02), N('life', 'นาน', 0.05, 5, 0.05), C('c1', 'สี')] },
    shot: { th: 'ยิง/ขว้าง', f: [...POS, S('to', 'ไปที่', ANCH), S('form', 'ชนิด', SHOTS), N('n', 'จำนวนลูก', 1, 40, 1), N('gap', 'ห่างกัน (วิ)', 0, 0.5, 0.01), N('fan', 'กระจายเป้า', 0, 300, 1), N('speed', 'ความเร็ว', 100, 4000, 10), N('arc', 'โค้งขึ้น', -400, 900, 5), N('size', 'ขนาด', 2, 120, 1), N('trail', 'หางอนุภาค', 0, 100, 1), N('boom', 'ระเบิดตอนถึง', 0, 200, 1), N('ring', 'คลื่นตอนถึง', 0, 600, 5), N('dmg', 'ดาเมจ', 0, 9999, 1), B('crit', 'คริติคอล'), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สี 1'), C('c2', 'สี 2')] },
    beam: { th: 'ลำแสงยาว', f: [...POS, N('len', 'ยาว', 50, 1500, 10), N('w', 'กว้าง', 4, 300, 1), N('ang', 'มุม', -180, 180, 1), N('life', 'นาน', 0.05, 4, 0.05), N('grow', 'เวลายืด', 0.01, 1, 0.01), N('dmg', 'ดาเมจ', 0, 9999, 1), N('ticks', 'จำนวนครั้งโดน', 1, 20, 1), N('a', 'ความสว่าง', 0, 2, 0.05), C('c1', 'สีขอบ'), C('c2', 'สีแกน')] },
    shape: { th: 'รูปทรงใหญ่', f: [...POS, S('form', 'รูป', FORMS), S('move', 'การเคลื่อนที่', ['grow', 'drop', 'rise', 'fly', 'spin', 'hover', 'orbit']), N('size', 'ขนาด', 10, 900, 1), N('life', 'นาน', 0.1, 6, 0.05), N('fx', 'ระยะบิน X', -1200, 1200, 10), N('rot', 'หมุน', -180, 180, 1), N('sq', 'แบนลงพื้น', 0.1, 1, 0.05), S('img', 'ภาพ', Object.keys(IMGS)), N('anim', 'เวลาเล่นภาพ', 0, 6, 0.05), N('frame', 'ค้างเฟรม (-1 = เล่น)', -1, 7, 1), N('piv', 'จุดยึดภาพ (0 บน 1 ล่าง)', 0, 1, 0.05), N('fps', 'เฟรมต่อวิ (0 = ตามเวลาเล่นภาพ)', 0, 30, 1), N('loop0', 'วนจากเฟรม (-1 = ไม่วน)', -1, 7, 1), N('loop1', 'วนถึงเฟรม (-1 = เฟรมสุดท้าย)', -1, 7, 1), N('hue', 'เปลี่ยนสีภาพ (องศา)', -180, 180, 5), B('back', 'อยู่หลังตัวละคร'), N('a', 'ความสว่าง', 0, 2, 0.05), B('solid', 'ทึบ (ไม่เรือง)'), C('c1', 'สี 1'), C('c2', 'สี 2')] },
    text: { th: 'ตัวหนังสือใหญ่', f: [...POS, ['str', 'ข้อความ', 'str'], N('size', 'ขนาด', 10, 160, 1), N('life', 'นาน', 0.2, 4, 0.05), C('c1', 'สี')] }
  };
  const DEF = {   // defaults per type (anything a recipe leaves out)
    burst: { at: 'chest', shape: 'dot', n: 30, dur: 0, spd: 300, spdV: 0.6, ang: 0, spread: 360, life: 0.6, size: 8, sizeEnd: 0.2, grav: 0, drag: 2, rad: 0, squash: 1, inward: false, follow: false, add: true, c1: '#ffffff', c2: '#9fe8ff', c3: '#5aa8ff' },
    glow: { at: 'chest', r: 120, a: 1, life: 0.5, grow: 1.4, pulse: 0, follow: false, c1: '#9fe8ff' },
    ring: { at: 'feet', r0: 10, r1: 320, w: 30, life: 0.5, a: 1, squash: 0.35, dist: 0.2, c1: '#bff4ff' },
    smoke: { at: 'feet', n: 14, size: 40, grow: 2.2, life: 1.2, a: 0.45, spd: 160, ang: 0, spread: 360, rise: 60, rad: 20, squash: 0.5, c1: '#c8c4d8' },
    slash: { at: 'chest', r: 150, th: 40, a0: 120, a1: -60, sweep: 0.1, life: 0.35, tilt: 0.6, rot: 0, n: 1, gap: 0.06, jit: 0, dist: 0.1, a: 1, c1: '#7fd8ff', c2: '#ffffff' },
    wave: { at: 'hand', speed: 1100, range: 700, r: 120, th: 40, grow: 1.4, tilt: 1, trail: 40, dmg: 0, a: 1, c1: '#7fe8ff', c2: '#ffffff' },
    pillar: { at: 'feet', w: 120, ht: 900, life: 0.6, a: 1, c1: '#ffd36b', c2: '#ffffff' },
    rays: { at: 'chest', n: 12, len: 400, w: 6, life: 0.8, spin: 0.5, a: 0.8, follow: false, c1: '#fff1b0' },
    rune: { at: 'feet', r: 160, life: 1.2, spin: 1, squash: 0.35, a: 1, follow: false, c1: '#9fe8ff' },
    crack: { at: 'feet', n: 8, len: 220, life: 1.6, w: 5, c1: '#ff9a3c' },
    bolt: { at: 'sky', to: 't2', n: 2, seg: 12, jag: 40, w: 6, life: 0.3, c1: '#c9b8ff' },
    moon: { at: 'top', r: 160, life: 1.5, phase: 0.35, a: 1, c1: '#e8f2ff' },
    hit: { tg: 'all', dmg: 120, crit: false, n: 1, gap: 0.08, knock: 30, lift: 0, spark: 16, c1: '#ffffff' },
    shake: { amp: 8, dur: 0.25, freq: 30 },
    flash: { a: 0.5, life: 0.15, c1: '#ffffff' },
    darken: { a: 0.6, in: 0.15, hold: 0.6, out: 0.4, c1: '#05030f' },
    zoom: { at: 'chest', amt: 0.15, in: 0.06, hold: 0.1, out: 0.3 },
    hitstop: { sec: 0.08 },
    slowmo: { amt: 0.3, dur: 0.3 },
    dash: { dx: 250, lift: 0, dur: 0.12, hold: 0.3, back: 0.25 },
    clone: { dx: -110, dy: 0, life: 2, a: 1, dark: 0.35, c1: '#2a1408' },
    ghosts: { dur: 0.3, every: 0.03, life: 0.3, a: 0.6, c1: '#8fd8ff' },
    punch: { amt: 0.15, in: 0.05, hold: 0.05, out: 0.25 },
    tint: { mode: 'glow', a: 0.6, life: 0.4, c1: '#bff4ff' },
    text: { at: 'top', dx: 0, dy: 40, str: 'CRITICAL!', size: 46, life: 1, c1: '#ffd84a' },
    shot: { at: 'hand', to: 't2', form: 'orb', n: 1, gap: 0.06, fan: 0, speed: 1200, arc: 0, size: 14, trail: 30, boom: 30, ring: 120, dmg: 100, crit: false, a: 1, c1: '#9fe8ff', c2: '#ffffff' },
    beam: { at: 'hand', len: 700, w: 40, ang: 0, life: 0.5, grow: 0.08, dmg: 100, ticks: 1, a: 1, c1: '#9fe8ff', c2: '#ffffff' },
    shape: { at: 'tcenter', form: 'palm', move: 'grow', size: 200, life: 1, fx: 0, rot: 0, sq: 1, img: 'hammer', anim: 0, frame: -1, piv: 0.5, fps: 0, loop0: -1, loop1: -1, hue: 0, back: false, a: 1, solid: false, c1: '#ffd36b', c2: '#ffffff' }
  };
  const GDEF = { intensity: 1, parts: 1, glow: 1, bloom: 1, shake: 1, distort: 1, smoke: 1, shock: 1, scale: 1, fxSpeed: 1, slow: 1, hitstop: 1, hue: 0, sat: 1, zoom: 1, cam: 1, heroSpeed: 1, nums: true, targets: true, bg: 'night', loop: false };
  const GSCHEMA = [
    N('intensity', 'ความแรงรวม', 0, 3, 0.05), N('parts', 'จำนวนอนุภาค ×', 0, 4, 0.05), N('glow', 'แสงเรือง ×', 0, 3, 0.05), N('bloom', 'ฟุ้ง (bloom) ×', 0, 3, 0.05),
    N('shock', 'คลื่นกระแทก ×', 0, 3, 0.05), N('distort', 'บิดภาพ ×', 0, 4, 0.05), N('smoke', 'ควัน ×', 0, 3, 0.05), N('shake', 'สั่นจอ ×', 0, 4, 0.05),
    N('zoom', 'ซูมกล้อง ×', 0, 3, 0.05), N('hitstop', 'หยุดภาพ ×', 0, 4, 0.05), N('scale', 'ขนาดเอฟเฟกต์ ×', 0.3, 3, 0.05), N('fxSpeed', 'ความเร็วเอฟเฟกต์ ×', 0.2, 3, 0.05),
    N('heroSpeed', 'ความเร็วท่า ×', 0.2, 3, 0.05), N('slow', 'สโลว์ทั้งฉาก ×', 0.05, 1.5, 0.05), N('hue', 'เปลี่ยนสี (องศา)', -180, 180, 1), N('sat', 'ความสดสี ×', 0, 2, 0.05), N('cam', 'ระยะกล้อง ×', 0.5, 2, 0.05),
    B('nums', 'ตัวเลขดาเมจ'), B('targets', 'หุ่นฟาง'), S('bg', 'พื้นหลัง', ['night', 'day', 'dark', 'green']), B('loop', 'เล่นวนซ้ำ')
  ];

  // ---------------- sprite tables ----------------
  // the sprite clip named 'hurt' is really the wolf howling (there is no hurt clip), so it is offered as 'howl'
  const MAP = { idle: 'walk', run: 'run', walk: 'idle', attack1: 'thrust', attack2: 'sweep', attack3: 'chop', howl: 'hurt', buff: 'buff', thrust2: 'thrust2' };
  const HIT_FRAME = { howl: 9 };   // the frame where the howl is loudest (mouth wide open)
  const MOVE_TH = { attack1: 'แทง', attack2: 'ฟันกวาด', attack3: 'ฟันลง', buff: 'ชูดาบ (buff)', thrust2: 'แทงสองจังหวะ', howl: 'หอน', run: 'วิ่ง', idle: 'ยืน' };
  const BASE_SPEED = { attack1: 1.6, attack2: 1.6, attack3: 1.6 };
  const SW = { src: 'w_sword.png', gx: 22, gy: 127, cut: 129, sz: 0.85, blur: 0.45 }, BLADE = 127 * 0.425, PAD = 80;
  const TGX = [235, 340, 445], TGH = 150;

  class Stage {
    constructor(canvas, opts) {
      this.cv = canvas; this.ctx = canvas.getContext('2d'); this.G = Object.assign({}, GDEF, opts && opts.G);
      this.J = window.WOLF_SPR; this.SWD = window.WOLF_SWORDS || {}; this.PV = this.J.pivot;
      this.scene = mk(2, 2); this.fx = mk(2, 2); this.bloomC = mk(2, 2); this.comp = mk(2, 2); this.cell = mk(this.J.cell[0] + PAD * 2, this.J.cell[1] + PAD * 2);
      this.W = 2; this.H = 2; this.dpr = 1; this._bgCache = {}; this._dots = {};
      this.hero = { anim: 'idle', t: 0, queue: [], hold: 0, offX: 0, offY: 0, dash: null, punch: null, tint: null, sp: 1 };
      this.tg = TGX.map((x, i) => ({ x, i, kx: 0, kv: 0, ly: 0, lv: 0, flash: 0, wob: 0, hp: 1 }));
      this.items = []; this.nums = []; this.evq = []; this.T = 0; this.rec = null; this.hits = [];
      this.shk = []; this.flashes = []; this.dark = []; this.zooms = []; this.slows = []; this.stop = 0; this.ghostRuns = [];
      this.supportsFilter = (() => { try { const c = mk(2, 2).getContext('2d'); c.filter = 'blur(2px)'; return c.filter === 'blur(2px)'; } catch (e) { return false; } })();
    }
    load(base) {
      const L = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; });
      return Promise.all([L(base + 'wolf_sprite.webp'), L(base + SW.src)]).then(([sheet, sw]) => {
        this.sheet = sheet; const k = SW.sz / 2, P = 3, c = mk(Math.ceil(sw.width * k) + P * 2, Math.ceil(SW.cut * k) + P * 2), x = c.getContext('2d');
        if (this.supportsFilter) x.filter = 'blur(' + SW.blur + 'px)'; x.drawImage(sw, 0, 0, sw.width, SW.cut, P, P, sw.width * k, SW.cut * k);
        this.sword = { c, ox: -P - SW.gx * k, oy: -P - SW.gy * k };
      });
    }
    resize(w, h, dpr) {
      this.dpr = dpr; this.W = Math.round(w * dpr); this.H = Math.round(h * dpr);
      for (const c of [this.cv, this.scene, this.fx, this.comp]) { c.width = this.W; c.height = this.H; }
      this.bloomC.width = Math.max(1, this.W >> 2); this.bloomC.height = Math.max(1, this.H >> 2); this._bgCache = {};
    }
    // ---------------- hero animation ----------------
    fps(a) { const A = this.J.anims[MAP[a]]; return A.fps * (BASE_SPEED[a] || 1) * (this.hero.sp || 1) * this.G.heroSpeed; }
    dur(a) { return this.J.anims[MAP[a]].frames.length / this.fps(a); }
    hitOf(a) { const A = this.J.anims[MAP[a]], h = HIT_FRAME[a] != null ? HIT_FRAME[a] : A.hit; return h != null ? h / this.fps(a) : this.dur(a) * 0.4; }
    isLoop(a) { return !!this.J.anims[MAP[a]].loop; }
    frameIdx(a, t) { const A = this.J.anims[MAP[a]], N = A.frames.length; let i = Math.floor(t * this.fps(a) + 1e-6); return A.loop ? ((i % N) + N) % N : clamp(i, 0, N - 1); }
    // ---------------- anchors (world units) ----------------
    toW(px, py) { return [px - this.PV[0] + this.hero.offX, this.PV[1] - py + this.hero.offY]; }
    anchor(name) {
      const H = this.hero, a = H.anim, i = this.frameIdx(a, H.t), sw = (this.SWD[MAP[a]] || [])[i] || [], f = sw[0], b = sw[1];
      switch (name) {
        case 'tip': case 'mid': if (f) { const L = BLADE * (name === 'tip' ? 0.95 : 0.55), r = f[2] * D2R; return this.toW(f[0] + Math.cos(r) * L, f[1] + Math.sin(r) * L); } return this.toW(130, 130);
        case 'hand': return f ? this.toW(f[0], f[1]) : this.toW(120, 140);
        case 'hand_b': return b ? this.toW(b[0], b[1]) : this.anchor('hand');
        case 'head': return this.toW(95, 80);
        case 'top': return this.toW(95, 10);
        case 'chest': return this.toW(98, 128);
        case 'back': return this.toW(45, 120);
        case 'front': return [H.offX + 120, 90];
        case 't1': case 't2': case 't3': { const T = this.tg[+name[1] - 1]; return [T.x + T.kx, 85 + T.ly]; }
        case 'tcenter': return [(TGX[0] + TGX[2]) / 2, 85];
        case 'sky': return [TGX[1], 560];
        default: return [H.offX, H.offY];
      }
    }
    pts(o) {          // an event's spawn point(s): 'tall' gives one per dummy
      const list = o.at === 'tall' ? ['t1', 't2', 't3'] : [o.at || 'chest'];
      return list.map(n => { const p = this.anchor(n); return [p[0] + (o.dx || 0), p[1] + (o.dy || 0)]; });
    }
    col(c) { const G = this.G; return shiftRgb(hexRgb(c), G.hue, G.sat); }
    rgba(c, a) { const r = Array.isArray(c) ? c : this.col(c); return 'rgba(' + (r[0] | 0) + ',' + (r[1] | 0) + ',' + (r[2] | 0) + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }

    // ---------------- playback ----------------
    play(rec) {
      this.rec = rec; this.items = []; this.nums = []; this.shk = []; this.flashes = []; this.dark = []; this.zooms = []; this.slows = []; this.ghostRuns = []; this.stop = 0; this.T = 0;
      const H = this.hero; Object.assign(H, { offX: 0, offY: 0, dash: null, punch: null, tint: null });
      for (const T of this.tg) Object.assign(T, { kx: 0, kv: 0, ly: 0, lv: 0, flash: 0, wob: 0 });
      const moves = (rec.moves || [['attack1', 1]]).map(m => Array.isArray(m) ? m.slice() : [m, 1]); for (const m of moves) if (!MAP[m[0]] || m[0] === 'hurt') m[0] = m[0] === 'hurt' ? 'howl' : 'attack1';
      this.moves = moves; this.charge = rec.charge || 0;
      H.queue = moves.slice(1); H.anim = moves[0][0]; H.sp = moves[0][1]; H.t = 0; H.hold = this.charge;
      const hits = []; let acc = this.charge;
      for (const [m, sp] of moves) { H.sp = sp; hits.push(acc + this.hitOf(m)); acc += this.dur(m); }
      H.sp = moves[0][1]; this.hits = hits; this.endT = acc;
      this.evq = (rec.events || []).filter(e => e.on !== false).map(e => {
        if (e.type === 'pillar' && e.ht === undefined && e.h > 20) e = Object.assign({}, e, { ht: e.h, h: 999 });   // old recipes kept the height in h (it then fired on the last hit)
        const d = Object.assign({}, DEF[e.type], e), h = d.h === undefined ? -1 : d.h;
        return { t: (h < 0 ? 0 : hits[Math.min(h, hits.length - 1)]) + (d.t || 0), e: d };
      }).sort((a, b) => a.t - b.t);
    }
    busy() { return !!(this.rec && (this.evq.length || this.items.length || this.hero.hold > 0 || this.hero.anim !== 'idle' || this.nums.length)); }

    fire(e) {
      const G = this.G, I = G.intensity, sc = G.scale;
      switch (e.type) {
        case 'burst': for (const p of this.pts(e)) this.items.push({ k: 'emit', e, p, age: 0, acc: 0, done: !(e.dur > 0) }), e.dur > 0 || this.emit(e, p, Math.round(e.n * G.parts * I)); break;
        case 'glow': for (const p of this.pts(e)) this.items.push({ k: 'glow', e, p, age: 0, life: e.life, rgb: this.col(e.c1) }); break;
        case 'ring': for (const p of this.pts(e)) this.items.push({ k: 'ring', e, p, age: 0, life: e.life, rgb: this.col(e.c1) }); break;
        case 'smoke': for (const p of this.pts(e)) { const n = Math.round(e.n * G.smoke * Math.sqrt(I)); for (let i = 0; i < n; i++) { const a = (e.ang + rnd(-e.spread / 2, e.spread / 2)) * D2R, v = e.spd * rnd(0.3, 1) * sc, r = rnd(0, e.rad) * sc, ra = rnd(0, TAU); this.items.push({ k: 'smoke', x: p[0] + Math.cos(ra) * r, y: p[1] + Math.sin(ra) * r * e.squash, vx: Math.cos(a) * v, vy: Math.sin(a) * v * e.squash, sz: e.size * rnd(0.6, 1.2) * sc, e, age: 0, life: e.life * rnd(0.7, 1.2), rot: rnd(0, TAU), vr: rnd(-1, 1), rgb: this.col(e.c1) }); } } break;
        case 'slash': for (let k = 0; k < e.n; k++) for (const p of this.pts(e)) this.items.push({ k: 'slash', e, p, age: -k * e.gap, life: e.life, j: rnd(-e.jit, e.jit) + (k % 2 ? 180 : 0) * (e.jit > 0 ? 1 : 0), rgb: this.col(e.c1), rgb2: this.col(e.c2) }); break;
        case 'wave': for (const p of this.pts(e)) this.items.push({ k: 'wave', e, x0: p[0], y: p[1], x: p[0], age: 0, hit: {}, rgb: this.col(e.c1), rgb2: this.col(e.c2), acc: 0 }); break;
        case 'pillar': for (const p of this.pts(e)) this.items.push({ k: 'pillar', e, p, age: 0, life: e.life, rgb: this.col(e.c1), rgb2: this.col(e.c2) }); break;
        case 'rays': for (const p of this.pts(e)) this.items.push({ k: 'rays', e, p, age: 0, life: e.life, rgb: this.col(e.c1), a0: rnd(0, TAU), ws: Array.from({ length: e.n }, () => rnd(0.6, 1.3)) }); break;
        case 'rune': for (const p of this.pts(e)) this.items.push({ k: 'rune', e, p, age: 0, life: e.life, rgb: this.col(e.c1) }); break;
        case 'crack': for (const p of this.pts(e)) { const lines = []; for (let i = 0; i < e.n; i++) { let a = i / e.n * TAU + rnd(-0.3, 0.3), x = 0, y = 0; const pts = [[0, 0]], segs = 5, L = e.len * rnd(0.5, 1) * sc; for (let s = 0; s < segs; s++) { a += rnd(-0.5, 0.5); x += Math.cos(a) * L / segs; y += Math.sin(a) * L / segs * 0.4; pts.push([x, y]); } lines.push(pts); } this.items.push({ k: 'crack', e, p, lines, age: 0, life: e.life, rgb: this.col(e.c1) }); } break;
        case 'bolt': for (const p of this.pts(e)) { const q = this.anchor(e.to || 't2'); for (let i = 0; i < e.n; i++) this.items.push({ k: 'bolt', e, p, q: e.to === 'tall' ? this.anchor('t' + (1 + i % 3)) : q, age: 0, life: e.life, seed: Math.random() * 1000, rgb: this.col(e.c1) }); } break;
        case 'moon': for (const p of this.pts(e)) this.items.push({ k: 'moon', e, p, age: 0, life: e.life, rgb: this.col(e.c1) }); break;
        case 'hit': this.items.push({ k: 'hitrun', e, age: 0, n: 0 }); break;
        case 'shake': this.shk.push({ amp: e.amp * G.shake * I, dur: e.dur, freq: e.freq, age: 0 }); break;
        case 'flash': this.flashes.push({ a: Math.min(0.1, e.a * 0.3) * Math.min(1.5, I), life: e.life, age: 0, rgb: this.col(e.c1) }); break;
        case 'darken': this.dark.push({ e, age: 0, rgb: hexRgb(e.c1) }); break;
        case 'zoom': this.zooms.push({ e, age: 0, p: this.anchor(e.at || 'chest') }); break;
        case 'hitstop': this.stop = Math.max(this.stop, e.sec * G.hitstop); break;
        case 'slowmo': this.slows.push({ amt: e.amt, dur: e.dur, age: 0 }); break;
        case 'dash': this.hero.dash = { x0: this.hero.offX, x1: this.hero.offX + e.dx, lift: e.lift, dur: e.dur, hold: e.hold, back: e.back, t: 0 }; break;
        case 'clone': this.items.push({ k: 'clone', e, age: 0, life: e.life, rgb: this.col(e.c1) }); break;
        case 'ghosts': this.ghostRuns.push({ e, age: 0, acc: 1e9, rgb: this.col(e.c1) }); break;
        case 'punch': this.hero.punch = { e, age: 0 }; break;
        case 'tint': this.hero.tint = { e, age: 0, rgb: this.col(e.c1) }; break;
        case 'shot': {
          const o = this.pts(e)[0], tgs = e.to === 'tall' ? ['t1', 't2', 't3'] : [e.to || 't2'];
          for (let i = 0; i < e.n; i++) {
            const tn = tgs[i % tgs.length], tp = this.anchor(tn), fan = e.n > 1 ? (i / (e.n - 1) - 0.5) * e.fan : 0;
            const tx = tp[0] + (e.tdx || 0) + (e.fan ? rnd(-0.15, 0.15) * e.fan : 0), ty = tp[1] + (e.tdy || 0) + fan;
            this.items.push({ k: 'shot', e, x0: o[0], y0: o[1], tx, ty, tg: tn, age: -i * e.gap, dur: Math.max(0.05, Math.hypot(tx - o[0], ty - o[1]) / e.speed), done: false, acc: 0, rgb: this.col(e.c1), rgb2: this.col(e.c2) });
          }
          break;
        }
        case 'beam': for (const p of this.pts(e)) this.items.push({ k: 'beam', e, p, age: 0, life: e.life, n: 0, rgb: this.col(e.c1), rgb2: this.col(e.c2) }); break;
        case 'shape': for (const p of this.pts(e)) this.items.push({ k: 'shape', e, p, age: 0, life: e.life, rgb: this.col(e.c1), rgb2: this.col(e.c2), seed: Math.random() }); break;
        case 'text': for (const p of this.pts(e)) this.nums.push({ text: e.str, x: p[0], y: p[1], age: 0, life: e.life, size: e.size, rgb: this.col(e.c1), big: true }); break;
      }
    }
    emit(e, p, n) {
      const sc = this.G.scale, cols = [e.c1, e.c2, e.c3].filter(Boolean).map(c => this.col(c));
      for (let i = 0; i < n; i++) {
        const a = (e.ang + rnd(-e.spread / 2, e.spread / 2)) * D2R, v = e.spd * (1 - rnd(0, e.spdV)) * sc, ra = rnd(0, TAU), r = (e.inward ? e.rad * rnd(0.6, 1) : rnd(0, e.rad)) * sc;
        let x = p[0] + Math.cos(ra) * r, y = p[1] + Math.sin(ra) * r * e.squash, vx = Math.cos(a) * v, vy = Math.sin(a) * v * e.squash;
        const life = e.life * rnd(0.6, 1.25);
        if (e.inward) { const d = Math.hypot(x - p[0], y - p[1]) || 1, sp = d / life * 1.1; vx = (p[0] - x) / d * sp; vy = (p[1] - y) / d * sp; }
        this.items.push({ k: 'p', e, x, y, vx, vy, age: 0, life, sz: e.size * rnd(0.6, 1.3) * sc, rgb: cols[i % cols.length] || [255, 255, 255], rot: rnd(0, TAU), vr: rnd(-12, 12), seed: Math.random(), fx: e.follow ? p : null });
      }
    }
    hitTarget(T, e) {
      const G = this.G, knock = e.knock * G.intensity, crit = e.crit;
      T.kv += knock * 6; T.lv += e.lift * 5; T.flash = 1; T.wob = 1;
      const dmg = Math.round(e.dmg * rnd(0.9, 1.1) * (crit ? 2 : 1));
      const stack = this.nums.filter(n => n.tg === T.i && n.age < 0.35).length;
      if (G.nums && dmg > 0) this.nums.push({ tg: T.i, text: String(dmg), x: T.x + T.kx + rnd(-12, 12) + (stack % 2 ? 22 : -10), y: 190 + T.ly + stack * 30, age: 0, life: 0.9, size: crit ? 40 : 30, crit, rgb: crit ? [255, 214, 74] : [255, 255, 255] });
      if (e.spark > 0) this.emit(Object.assign({}, DEF.burst, { shape: 'spark', spd: 520, life: 0.28, size: 5, sizeEnd: 0.1, drag: 3, c1: e.c1, c2: '#ffffff', c3: e.c1 }), [T.x + T.kx - 10, 85 + T.ly], Math.round(e.spark * G.parts * G.intensity));
    }

    // ---------------- simulation ----------------
    update(dtReal) {
      const G = this.G; let dt = dtReal * G.slow;
      for (const s of this.slows) { s.age += dtReal; if (s.age < s.dur) dt *= s.amt; }
      this.slows = this.slows.filter(s => s.age < s.dur);
      let heroDt = dt; if (this.stop > 0) { this.stop -= dtReal; heroDt = 0; dt *= 0.08; }
      const fdt = dt * G.fxSpeed;
      // timeline
      if (this.rec) { this.T += heroDt > 0 ? dt : dt; while (this.evq.length && this.evq[0].t <= this.T) this.fire(this.evq.shift().e); }
      // hero
      const H = this.hero;
      if (heroDt > 0) {
        if (H.hold > 0) H.hold -= heroDt; else H.t += heroDt;
        if (H.t >= this.dur(H.anim)) {
          if (this.isLoop(H.anim)) H.t %= this.dur(H.anim);
          else if (H.queue.length) { const [m, sp] = H.queue.shift(); H.anim = m; H.sp = sp; H.t = 0; }
          else { H.anim = 'idle'; H.sp = 1; H.t = 0; }
        }
        if (H.dash) {
          const D = H.dash; D.t += heroDt;
          if (D.t < D.dur) { const f = ease.out(D.t / D.dur); H.offX = D.x0 + (D.x1 - D.x0) * f; H.offY = D.lift * Math.sin(Math.PI * Math.min(1, D.t / D.dur)); }
          else if (D.t < D.dur + D.hold) { H.offX = D.x1; H.offY = 0; }
          else if (D.t < D.dur + D.hold + D.back) { const f = ease.inout((D.t - D.dur - D.hold) / D.back); H.offX = D.x1 + (D.x0 - D.x1) * f; H.offY = 0; }
          else { H.offX = D.x0; H.offY = 0; H.dash = null; }
        }
      }
      if (H.punch) { H.punch.age += dt; const e = H.punch.e; if (H.punch.age > e.in + e.hold + e.out) H.punch = null; }
      if (H.tint) { H.tint.age += dt; if (H.tint.age > H.tint.e.life) H.tint = null; }
      for (const g of this.ghostRuns) { g.age += dt; g.acc += dt; if (g.age < g.e.dur && g.acc >= g.e.every) { g.acc = 0; this.items.push({ k: 'ghost', img: this.snap(g.rgb), x: H.offX, y: H.offY, age: 0, life: g.e.life, a: g.e.a }); } }
      this.ghostRuns = this.ghostRuns.filter(g => g.age < g.e.dur);
      // dummies: spring back
      for (const T of this.tg) {
        T.kv += (-T.kx * 160 - T.kv * 14) * dt; T.kx += T.kv * dt;
        T.lv += (-T.ly * 120 - T.lv * 10) * dt - 0 * dt; T.ly = Math.max(0, T.ly + T.lv * dt); if (T.ly === 0 && T.lv < 0) T.lv = 0;
        T.flash = Math.max(0, T.flash - dt * 6); T.wob = Math.max(0, T.wob - dt * 2.5);
      }
      // items
      const keep = [];
      for (const it of this.items) {
        it.age += fdt;
        switch (it.k) {
          case 'p': {
            const e = it.e; if (it.age >= it.life) continue;
            const dr = Math.exp(-e.drag * fdt); it.vx *= dr; it.vy *= dr; it.vy -= e.grav * fdt;
            it.x += it.vx * fdt; it.y += it.vy * fdt; it.rot += it.vr * fdt;
            if ((e.shape === 'debris' || e.shape === 'rock') && it.y < 0) { it.y = 0; it.vy *= -0.35; it.vx *= 0.6; it.vr *= 0.5; }
            break;
          }
          case 'emit': { const e = it.e; if (it.age >= e.dur) continue; const rate = e.n * this.G.parts * this.G.intensity / e.dur; it.acc += rate * fdt; const n = Math.floor(it.acc); it.acc -= n; if (n > 0) this.emit(e, e.follow ? this.pts(e)[0] : it.p, n); break; }
          case 'smoke': { if (it.age >= it.life) continue; const dr = Math.exp(-2.5 * fdt); it.vx *= dr; it.vy *= dr; it.x += it.vx * fdt; it.y += (it.vy + it.e.rise) * fdt; it.rot += it.vr * fdt * 0.3; break; }
          case 'wave': {
            const e = it.e, d = it.x - it.x0; if (d > e.range * this.G.scale) continue;
            it.x += e.speed * fdt * this.G.scale;
            it.acc += e.trail * this.G.parts * fdt * 20; const n = Math.floor(it.acc); it.acc -= n;
            if (n > 0) this.emit(Object.assign({}, DEF.burst, { shape: 'spark', spd: 120, ang: 180, spread: 70, life: 0.35, size: 5, drag: 3, rad: e.r * 0.5, c1: e.c1, c2: e.c2, c3: e.c1 }), [it.x - 20, it.y], n);
            if (e.dmg > 0) for (const T of this.tg) if (!it.hit[T.i] && it.x >= T.x) { it.hit[T.i] = 1; this.hitTarget(T, Object.assign({}, DEF.hit, { dmg: e.dmg, knock: 40, spark: 18, c1: e.c1 })); this.shk.push({ amp: 5 * this.G.shake, dur: 0.12, freq: 40, age: 0 }); }
            break;
          }
          case 'shot': {
            if (it.age < 0) break;
            const e = it.e, f = Math.min(1, it.age / it.dur), x = it.x0 + (it.tx - it.x0) * f, y = it.y0 + (it.ty - it.y0) * f + e.arc * 4 * f * (1 - f);
            it.px = it.x; it.py = it.y; it.x = x; it.y = y;
            if (e.trail > 0 && f < 1) { it.acc += e.trail * this.G.parts * fdt * 20; const n = Math.floor(it.acc); it.acc -= n; if (n > 0) this.emit(Object.assign({}, DEF.burst, { shape: e.form === 'arrow' || e.form === 'bullet' || e.form === 'spear' ? 'spark' : 'ember', spd: 60, spread: 360, life: 0.35, size: Math.max(3, e.size * 0.4), sizeEnd: 0.1, drag: 3, rad: e.size * 0.4, c1: e.c1, c2: e.c2, c3: e.c1 }), [x, y], n); }
            if (f >= 1 && !it.done) {
              it.done = true;
              if (e.boom > 0) this.emit(Object.assign({}, DEF.burst, { shape: 'spark', spd: 600, life: 0.4, size: 5, drag: 3, c1: e.c1, c2: '#ffffff', c3: e.c2 }), [x, y], Math.round(e.boom * this.G.parts * this.G.intensity));
              if (e.ring > 0) this.items.push({ k: 'ring', e: Object.assign({}, DEF.ring, { r0: 5, r1: e.ring, w: e.ring * 0.15, life: 0.35, squash: 1, dist: 0.3, c1: e.c1 }), p: [x, y], age: 0, life: 0.35, rgb: it.rgb });
              const T = this.tg.find(t => 't' + (t.i + 1) === it.tg);
              if (T && e.dmg > 0) this.hitTarget(T, Object.assign({}, DEF.hit, { dmg: e.dmg, crit: e.crit, knock: 25, spark: 0, c1: e.c1 }));
            }
            if (it.age > it.dur + 0.05) continue;
            break;
          }
          case 'beam': {
            const e = it.e; if (it.age >= e.life) continue;
            const tick = e.life / Math.max(1, e.ticks);
            while (it.n < e.ticks && it.age >= it.n * tick + e.grow) {
              const a = e.ang * D2R, L = e.len * this.G.scale;
              for (const T of this.tg) { const dx = T.x - it.p[0], dy = 85 - it.p[1], along = dx * Math.cos(a) + dy * Math.sin(a), off = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a)); if (along > 0 && along < L && off < e.w * 0.8 + 50 && e.dmg > 0) this.hitTarget(T, Object.assign({}, DEF.hit, { dmg: e.dmg, knock: 20, spark: 12, c1: e.c1 })); }
              it.n++;
            }
            break;
          }
          case 'hitrun': {
            const e = it.e, gap = Math.max(0.001, e.gap);
            while (it.n < e.n && it.age >= it.n * gap) { const tg = e.tg === 'all' ? this.tg : [this.tg[+e.tg[1] - 1]]; for (const T of tg) this.hitTarget(T, e); it.n++; }
            if (it.n >= e.n) continue; break;
          }
          case 'ghost': if (it.age >= it.life) continue; break;
          default: if (it.life !== undefined && it.age >= it.life + (it.k === 'slash' ? it.e.sweep : 0)) continue;
        }
        keep.push(it);
      }
      this.items = keep.length > 2500 ? keep.slice(keep.length - 2500) : keep;
      for (const n of this.nums) n.age += dt;
      this.nums = this.nums.filter(n => n.age < n.life);
      for (const s of this.shk) s.age += dtReal;
      this.shk = this.shk.filter(s => s.age < s.dur);
      for (const f of this.flashes) f.age += dtReal;
      this.flashes = this.flashes.filter(f => f.age < f.life);
      for (const d of this.dark) d.age += dt;
      this.dark = this.dark.filter(d => d.age < d.e.in + d.e.hold + d.e.out);
      for (const z of this.zooms) z.age += dt;
      this.zooms = this.zooms.filter(z => z.age < z.e.in + z.e.hold + z.e.out);
      if (this.rec && !this.evq.length && !this.items.length && H.anim === 'idle' && H.hold <= 0 && !this.nums.length && this.T > this.endT) { this.rec = null; if (this.onEnd) this.onEnd(); }
    }
    envelope(age, a, h, o) { return age < a ? ease.out(age / Math.max(1e-3, a)) : age < a + h ? 1 : Math.max(0, 1 - ease.inout((age - a - h) / Math.max(1e-3, o))); }

    // ---------------- drawing helpers ----------------
    dot(rgb) {   // soft round sprite per colour, cached
      const k = rgb.map(v => v | 0).join(); let c = this._dots[k]; if (c) return c;
      c = mk(64, 64); const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.18, 'rgba(' + k + ',1)'); gr.addColorStop(0.5, 'rgba(' + k + ',0.35)'); gr.addColorStop(1, 'rgba(' + k + ',0)');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); this._dots[k] = c; return c;
    }
    puff(rgb) {
      const k = 's' + rgb.map(v => v | 0).join(); let c = this._dots[k]; if (c) return c;
      c = mk(96, 96); const g = c.getContext('2d');
      for (let i = 0; i < 7; i++) { const x = 48 + rnd(-16, 16), y = 48 + rnd(-16, 16), r = rnd(18, 30), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(' + rgb.map(v => v | 0).join() + ',0.55)'); gr.addColorStop(1, 'rgba(' + rgb.map(v => v | 0).join() + ',0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      this._dots[k] = c; return c;
    }
    // the current hero frame (with swords) on a padded cell canvas, optionally flat-tinted
    heroCell() {
      const H = this.hero, J = this.J, A = J.anims[MAP[H.anim]], i = this.frameIdx(H.anim, H.t), F = A.frames[i], CW = J.cell[0], CH = J.cell[1];
      const ws = (this.SWD[MAP[H.anim]] || [])[i], c = this.cell, g = c.getContext('2d');
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, c.width, c.height);
      g.translate(PAD, PAD);
      const sword = s => { g.save(); g.translate(s[0], s[1]); g.rotate((s[2] + 90) * D2R); g.drawImage(this.sword.c, this.sword.ox, this.sword.oy); g.restore(); };
      if (ws) for (const s of ws) if (s && s[3] === 'b') sword(s);
      g.drawImage(this.sheet, (F.i % J.cols) * CW, Math.floor(F.i / J.cols) * CH, CW, CH, 0, 0, CW, CH);
      if (ws) for (const s of ws) if (s && s[3] !== 'b') sword(s);
      g.setTransform(1, 0, 0, 1, 0, 0);
      return c;
    }
    snap(rgb) {
      const src = this.heroCell(), c = mk(src.width, src.height), g = c.getContext('2d');
      g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = this.rgba(rgb, 0.85); g.fillRect(0, 0, c.width, c.height);
      return c;
    }

    // ---------------- render ----------------
    render() {
      const G = this.G, W = this.W, H = this.H, dpr = this.dpr, hero = this.hero;
      // camera: fit the stage frame, then zoom punches
      const F = { x0: -180, x1: 540, y0: -60, y1: 310 };
      let s = Math.min(W / (F.x1 - F.x0), H / (F.y1 - F.y0)) * G.cam, cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2;
      let zk = 1, zx = cx, zy = cy;
      for (const z of this.zooms) { const e = z.e, f = this.envelope(z.age, e.in, e.hold, e.out) * e.amt * G.zoom; zk += f; zx += (z.p[0] - zx) * Math.min(1, Math.abs(f) * 2.5); zy += (z.p[1] - zy) * Math.min(1, Math.abs(f) * 2.5); }
      s *= zk; cx = cx + (zx - cx) * (1 - 1 / zk); cy = cy + (zy - cy) * (1 - 1 / zk);
      const ox = W / 2 - cx * s, oy = H / 2 + cy * s;
      this.view = { s, ox, oy };
      const X = x => ox + x * s, Y = y => oy - y * s;

      // ---- scene layer: background, darkening, ground marks, dummies, hero, smoke, solid particles
      const g = this.scene.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      this.drawBg(g, X, Y, s);
      for (const d of this.dark) { const e = d.e, f = this.envelope(d.age, e.in, e.hold, e.out) * e.a; const gr = g.createRadialGradient(X(hero.offX + 60), Y(110), 40 * s, X(hero.offX + 60), Y(110), Math.max(W, H)); gr.addColorStop(0, this.rgba(d.rgb, f * 0.55)); gr.addColorStop(1, this.rgba(d.rgb, Math.min(1, f * 1.1))); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      for (const it of this.items) if (it.k === 'crack') this.drawCrack(g, it, X, Y, s);
      // shadows
      g.fillStyle = 'rgba(5,3,20,0.35)';
      const sh = (x, w) => { g.beginPath(); g.ellipse(X(x), Y(0), w * s, w * 0.22 * s, 0, 0, TAU); g.fill(); };
      sh(hero.offX + 5, 62 * (1 - Math.min(0.6, hero.offY / 300)));
      if (G.targets) for (const T of this.tg) sh(T.x + T.kx * 0.6, 40);
      for (const it of this.items) if (it.k === 'shape' && it.e.solid && (it.e.sq < 1 || it.e.back)) this.drawShape(g, it, X, Y, s); // solid shapes flat on the ground, or marked 'back', go under everyone
      if (G.targets) for (const T of this.tg) this.drawDummy(g, T, X, Y, s);
      for (const it of this.items) if (it.k === 'ghost') { const k = s, img = it.img; g.globalAlpha = it.a * (1 - it.age / it.life); g.globalCompositeOperation = 'lighter'; g.drawImage(img, X(it.x) - (this.PV[0] + PAD) * k, Y(it.y) - (this.PV[1] + PAD) * k, img.width * k, img.height * k); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      // body copies (the monster's twin): the hero's current pose, darker, beside the hero
      for (const it of this.items) if (it.k === 'clone') {
        const e = it.e, f = Math.min(1, it.age / 0.15, (it.life - it.age) / 0.25), cc = this.heroCell(), k = s, cx = X(hero.offX + e.dx) - (this.PV[0] + PAD) * k, cy = Y(hero.offY + e.dy) - (this.PV[1] + PAD) * k;
        g.globalAlpha = clamp(f * e.a, 0, 1); g.drawImage(cc, cx, cy, cc.width * k, cc.height * k);
        g.globalAlpha = clamp(f * e.a * e.dark, 0, 1); const sc = this.snap(it.rgb); g.drawImage(sc, cx, cy, sc.width * k, sc.height * k); g.globalAlpha = 1;
      }
      // hero
      let pk = 1; if (hero.punch) { const e = hero.punch.e; pk = 1 + this.envelope(hero.punch.age, e.in, e.hold, e.out) * e.amt * Math.min(2, G.intensity); }
      const cell = this.heroCell(), k = s * pk, hx = X(hero.offX) - (this.PV[0] + PAD) * k, hy = Y(hero.offY) - (this.PV[1] + PAD) * k;
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      g.drawImage(cell, hx, hy, cell.width * k, cell.height * k);
      if (hero.tint && hero.tint.e.mode === 'steel') { // body turns to metal: opaque steel cover with a shine band sweeping across, fades in and out
        const e = hero.tint.e, q = hero.tint.age / e.life, f = e.a * (q < 0.08 ? q / 0.08 : q > 0.85 ? (1 - q) / 0.15 : 1), src = this.heroCell(), c = mk(src.width, src.height), cg = c.getContext('2d'), Wc = c.width, Hc = c.height;
        cg.drawImage(src, 0, 0); cg.globalCompositeOperation = 'source-atop';
        const gr = cg.createLinearGradient(0, 0, 0, Hc); gr.addColorStop(0, '#f0f4fa'); gr.addColorStop(0.45, e.c1); gr.addColorStop(1, '#6a7890'); cg.fillStyle = gr; cg.fillRect(0, 0, Wc, Hc);
        const sx = ((hero.tint.age * 0.9) % 1.4 - 0.2) * Wc * 1.6 - Wc * 0.3, sh = cg.createLinearGradient(sx, 0, sx + Wc * 0.35, Hc * 0.35);
        sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.5, 'rgba(255,255,255,0.75)'); sh.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = sh; cg.fillRect(0, 0, Wc, Hc);
        cg.globalCompositeOperation = 'multiply'; cg.globalAlpha = 0.4; cg.filter = 'grayscale(1) contrast(1.4) brightness(1.3)'; cg.drawImage(src, 0, 0); cg.filter = 'none'; cg.globalCompositeOperation = 'destination-in'; cg.globalAlpha = 1; cg.drawImage(src, 0, 0);
        g.globalAlpha = clamp(f, 0, 1); g.drawImage(c, hx, hy, cell.width * k, cell.height * k); g.globalAlpha = 1;
      } else if (hero.tint) { const e = hero.tint.e, f = (1 - hero.tint.age / e.life) * e.a; const tc = this.snap(hero.tint.rgb); g.globalAlpha = clamp(f, 0, 1); g.globalCompositeOperation = 'lighter'; g.drawImage(tc, hx, hy, cell.width * k, cell.height * k); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
      // smoke and solid particles on the scene
      for (const it of this.items) if (it.k === 'smoke') { const f = it.age / it.life, r = it.sz * (1 + (it.e.grow - 1) * ease.out(f)) * s; g.globalAlpha = it.e.a * G.smoke * Math.sin(Math.PI * Math.min(1, f * 1.2 + 0.05)) ; g.save(); g.translate(X(it.x), Y(it.y)); g.rotate(it.rot); g.drawImage(this.puff(it.rgb), -r, -r, r * 2, r * 2); g.restore(); }
      g.globalAlpha = 1;
      for (const it of this.items) if (it.k === 'p' && !it.e.add) this.drawPart(g, it, X, Y, s);
      for (const it of this.items) if (it.k === 'shape' && it.e.solid && !(it.e.sq < 1 || it.e.back)) this.drawShape(g, it, X, Y, s); else if (it.k === 'shot' && it.e.img) this.drawShot(g, it, X, Y, s);
      g.globalAlpha = 1;

      // ---- additive effects layer
      const f = this.fx.getContext('2d'); f.setTransform(1, 0, 0, 1, 0, 0); f.globalCompositeOperation = 'source-over'; f.clearRect(0, 0, W, H); f.globalCompositeOperation = 'lighter';
      const GL = G.glow * Math.sqrt(Math.max(0.01, G.intensity));
      for (const it of this.items) {
        switch (it.k) {
          case 'glow': { const e = it.e, p = e.follow ? this.pts(e)[0] : it.p, q = it.age / it.life, r = e.r * (1 + (e.grow - 1) * ease.out(q)) * s * G.scale, a = Math.min(0.5, e.a * 0.45) * GL * (1 - q) * (e.pulse ? 0.75 + 0.25 * Math.sin(it.age * e.pulse * TAU) : 1); if (a <= 0) break; const sq = e.squash > 0 && e.squash < 1 ? e.squash : 1; f.globalAlpha = clamp(a, 0, 1); f.drawImage(this.dot(it.rgb), X(p[0]) - r, Y(p[1]) - r * sq, r * 2, r * 2 * sq); if (a > 1) { f.globalAlpha = clamp(a - 1, 0, 1); f.drawImage(this.dot(it.rgb), X(p[0]) - r * 0.5, Y(p[1]) - r * 0.5 * sq, r, r * sq); } break; }
          case 'ring': this.drawRing(f, it, X, Y, s); break;
          case 'slash': this.drawSlash(f, it, X, Y, s); break;
          case 'wave': this.drawWave(f, it, X, Y, s); break;
          case 'pillar': this.drawPillar(f, it, X, Y, s); break;
          case 'rays': this.drawRays(f, it, X, Y, s); break;
          case 'rune': this.drawRune(f, it, X, Y, s); break;
          case 'bolt': this.drawBolt(f, it, X, Y, s); break;
          case 'moon': this.drawMoon(f, it, X, Y, s); break;
          case 'shot': if (!it.e.img) this.drawShot(f, it, X, Y, s); break;
          case 'beam': this.drawBeam(f, it, X, Y, s); break;
          case 'shape': if (!it.e.solid) this.drawShape(f, it, X, Y, s); break;
          case 'p': if (it.e.add) this.drawPart(f, it, X, Y, s); break;
        }
      }
      f.globalAlpha = 1; f.globalCompositeOperation = 'source-over';

      // ---- composite: scene + fx + bloom
      const c = this.comp.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.drawImage(this.scene, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8; c.drawImage(this.fx, 0, 0); c.globalAlpha = 1;
      const BL = G.bloom * G.glow * 0.4;
      if (BL > 0.01) {
        const b = this.bloomC.getContext('2d'), bw = this.bloomC.width, bh = this.bloomC.height;
        b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, bw, bh);
        if (this.supportsFilter) { b.filter = 'blur(' + Math.max(2, Math.round(5 * dpr)) + 'px)'; b.drawImage(this.fx, 0, 0, bw, bh); b.filter = 'none'; }
        else { b.globalAlpha = 0.5; for (const [dx, dy] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) b.drawImage(this.fx, dx, dy, bw, bh); b.globalAlpha = 1; }
        c.globalAlpha = clamp(BL * 0.9, 0, 1); c.drawImage(this.bloomC, 0, 0, W, H); if (BL > 1.1) { c.globalAlpha = clamp(BL - 1.1, 0, 1); c.drawImage(this.bloomC, 0, 0, W, H); }
        c.globalAlpha = 1;
      }
      c.globalCompositeOperation = 'source-over';

      // ---- final: shake, distortion, flash, numbers
      const m = this.ctx; m.setTransform(1, 0, 0, 1, 0, 0); m.globalAlpha = 1; m.globalCompositeOperation = 'source-over';
      let sx = 0, sy = 0; for (const q of this.shk) { const fall = 1 - q.age / q.dur, a = q.amp * dpr * fall * fall; sx += Math.sin(q.age * q.freq * 6.1 + 1.3) * a; sy += Math.cos(q.age * q.freq * 5.3) * a * 0.75; }
      m.fillStyle = '#05040c'; m.fillRect(0, 0, W, H);
      m.drawImage(this.comp, sx - W * 0.015, sy - H * 0.015, W * 1.03, H * 1.03);
      this.drawDistort(m, X, Y, s, sx, sy);
      for (const fl of this.flashes) { const a = fl.a * (1 - fl.age / fl.life); m.fillStyle = this.rgba(fl.rgb, a); m.fillRect(0, 0, W, H); }
      this.drawNums(m, X, Y, s, sx, sy);
    }
    drawBg(g, X, Y, s) {
      const G = this.G, key = G.bg + this.W + 'x' + this.H + ':' + Math.round(Y(0));
      let c = this._bgCache[key];
      if (!c) {
        this._bgCache = {}; c = mk(this.W, this.H); const b = c.getContext('2d');
        if ((G.bg === 'night' || G.bg === 'day') && window.Studio) c = window.Studio.prototype._skillBg.call({ _bg: {}, makeCanvas: mk }, this.W, this.H, Math.round(Y(0)), G.bg === 'day');
        else { const gr = b.createLinearGradient(0, 0, 0, this.H); if (G.bg === 'green') { b.fillStyle = '#00b140'; b.fillRect(0, 0, this.W, this.H); } else { gr.addColorStop(0, '#0d0b1c'); gr.addColorStop(1, '#1c1838'); b.fillStyle = gr; b.fillRect(0, 0, this.W, this.H); b.strokeStyle = 'rgba(160,150,255,0.12)'; b.lineWidth = 2; b.beginPath(); b.moveTo(0, Y(0)); b.lineTo(this.W, Y(0)); b.stroke(); } }
        this._bgCache[key] = c;
      }
      g.drawImage(c, 0, 0);
    }
    drawDummy(g, T, X, Y, s) {
      const x = X(T.x + T.kx), y = Y(T.ly), w = Math.sin(T.wob * 20) * T.wob * 0.25;
      g.save(); g.translate(x, Y(0)); g.lineJoin = 'round'; g.lineCap = 'round';
      g.strokeStyle = '#3a2416'; g.lineWidth = 3 * s;
      g.fillStyle = '#8a5a34'; g.beginPath(); g.rect(-5 * s, -95 * s, 10 * s, 95 * s); g.fill(); g.stroke();
      g.translate(0, (y - Y(0))); g.rotate(w);
      g.fillStyle = '#e7c98b'; g.beginPath(); g.ellipse(0, -100 * s, 30 * s, 40 * s, 0, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#c9a35e'; g.fillRect(-30 * s, -98 * s, 60 * s, 8 * s);
      g.beginPath(); g.moveTo(-46 * s, -110 * s); g.lineTo(46 * s, -110 * s); g.lineWidth = 7 * s; g.strokeStyle = '#8a5a34'; g.stroke(); g.lineWidth = 3 * s; g.strokeStyle = '#3a2416';
      g.fillStyle = '#efd49a'; g.beginPath(); g.arc(0, -158 * s, 22 * s, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = '#3a2416'; g.lineWidth = 2.5 * s; for (const dx of [-8, 8]) { g.beginPath(); g.moveTo((dx - 4) * s, -162 * s); g.lineTo((dx + 4) * s, -154 * s); g.moveTo((dx + 4) * s, -162 * s); g.lineTo((dx - 4) * s, -154 * s); g.stroke(); }
      g.strokeStyle = '#c0392b'; g.lineWidth = 3 * s; g.beginPath(); g.arc(0, -100 * s, 12 * s, 0, TAU); g.stroke(); g.fillStyle = '#c0392b'; g.beginPath(); g.arc(0, -100 * s, 4 * s, 0, TAU); g.fill();
      if (T.flash > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,' + (T.flash * 0.16).toFixed(3) + ')'; g.beginPath(); g.ellipse(0, -100 * s, 32 * s, 42 * s, 0, 0, TAU); g.arc(0, -158 * s, 24 * s, 0, TAU); g.fill(); }
      g.restore();
    }
    drawPart(g, it, X, Y, s) {
      const e = it.e, q = it.age / it.life, a = (1 - q * q), sz = it.sz * (1 + (e.sizeEnd - 1) * q) * s; if (sz <= 0.2 || a <= 0) return;
      let x = X(it.x), y = Y(it.y); if (it.fx) { const p = this.pts(e)[0]; x += (p[0] - it.fx[0]) * s; y -= (p[1] - it.fx[1]) * s; }
      g.globalAlpha = clamp(a * (e.add ? this.G.glow : 1), 0, 1);
      switch (e.shape) {
        case 'spark': { const vx = it.vx * s, vy = -it.vy * s, L = Math.hypot(vx, vy) * 0.035 + sz; const ang = Math.atan2(vy, vx); g.save(); g.translate(x, y); g.rotate(ang); g.drawImage(this.dot(it.rgb), -L, -sz * 0.5, L * 2, sz); g.restore(); break; }
        case 'star': { const r = sz * (0.8 + 0.4 * Math.sin(it.age * 30 + it.seed * 9)); g.drawImage(this.dot(it.rgb), x - r, y - r, r * 2, r * 2); g.fillStyle = 'rgba(255,255,255,' + (a * 0.9).toFixed(3) + ')'; g.beginPath(); g.moveTo(x, y - r * 1.6); g.lineTo(x + r * 0.18, y); g.lineTo(x, y + r * 1.6); g.lineTo(x - r * 0.18, y); g.closePath(); g.moveTo(x - r * 1.6, y); g.lineTo(x, y + r * 0.18); g.lineTo(x + r * 1.6, y); g.lineTo(x, y - r * 0.18); g.closePath(); g.fill(); break; }
        case 'ember': { const r = sz * (0.7 + 0.5 * Math.abs(Math.sin(it.age * 25 + it.seed * 20))); g.drawImage(this.dot(it.rgb), x - r, y - r, r * 2, r * 2); break; }
        case 'shard': { g.save(); g.translate(x, y); g.rotate(it.rot); g.fillStyle = this.rgba(it.rgb, a); g.beginPath(); g.moveTo(0, -sz); g.lineTo(sz * 0.45, 0); g.lineTo(0, sz * 0.7); g.lineTo(-sz * 0.45, 0); g.closePath(); g.fill(); if (!e.add) { g.strokeStyle = 'rgba(20,10,40,' + a.toFixed(3) + ')'; g.lineWidth = Math.max(1, sz * 0.12); g.stroke(); } g.restore(); break; }
        case 'pic': { const im = fxImg(e.img); if (!im) break; const n = IMGS[e.img].n, cw = im.naturalWidth / n, i = e.frame >= 0 ? e.frame | 0 : Math.floor(it.seed * 997) % n, d = sz * 2.4, w = d * cw / im.naturalHeight; g.save(); g.translate(x, y); g.rotate(it.rot * 0.3); g.drawImage(im, i * cw, 0, cw, im.naturalHeight, -w / 2, -d / 2, w, d); g.restore(); break; }
        case 'drop': { const im = fxImg('poisondrop'); if (!im) break; const n = IMGS.poisondrop.n, cw = im.naturalWidth / n, i = Math.floor(it.seed * 997) % n, d = sz * 2.4; g.drawImage(im, i * cw, 0, cw, im.naturalHeight, x - d / 2, y - d / 2, d, d); break; }
        case 'rock': { const im = fxImg('rocks'); if (!im) break; const n = IMGS.rocks.n, cw = im.naturalWidth / n, i = Math.floor(it.seed * 997) % n, d = sz * 2.4; g.save(); g.translate(x, y); g.rotate(it.rot * 0.5); g.drawImage(im, i * cw, 0, cw, im.naturalHeight, -d / 2, -d / 2, d, d); g.restore(); break; }
        case 'debris': { const ri = fxImg('rocks'); if (ri) { const n = IMGS.rocks.n, cw = ri.naturalWidth / n, i = Math.floor(it.seed * 997) % n, d = sz * 2.4; g.save(); g.translate(x, y); g.rotate(it.rot * 0.5); g.drawImage(ri, i * cw, 0, cw, ri.naturalHeight, -d / 2, -d / 2, d, d); g.restore(); break; } g.save(); g.translate(x, y); g.rotate(it.rot); g.fillStyle = this.rgba(it.rgb, a); g.strokeStyle = 'rgba(30,18,10,' + a.toFixed(3) + ')'; g.lineWidth = Math.max(1, sz * 0.15); g.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, r = sz * (0.7 + 0.3 * Math.sin(it.seed * 50 + i * 2.1)); i ? g.lineTo(Math.cos(an) * r, Math.sin(an) * r) : g.moveTo(r, 0); } g.closePath(); g.fill(); g.stroke(); g.restore(); break; }
        case 'feather': { g.save(); g.translate(x, y); g.rotate(it.rot * 0.3 + Math.sin(it.age * 6 + it.seed * 9) * 0.8); g.fillStyle = this.rgba(it.rgb, a); g.beginPath(); g.ellipse(0, 0, sz, sz * 0.38, 0, 0, TAU); g.fill(); g.restore(); break; }
        case 'plus': { const w = sz * 0.36; g.fillStyle = this.rgba(it.rgb, a); g.fillRect(x - sz, y - w / 2, sz * 2, w); g.fillRect(x - w / 2, y - sz, w, sz * 2); g.fillStyle = 'rgba(255,255,255,' + (a * 0.8).toFixed(3) + ')'; g.fillRect(x - sz * 0.6, y - w / 4, sz * 1.2, w / 2); g.fillRect(x - w / 4, y - sz * 0.6, w / 2, sz * 1.2); break; }
        case 'ring': { g.strokeStyle = this.rgba(it.rgb, a); g.lineWidth = Math.max(1, sz * 0.25); g.beginPath(); g.arc(x, y, sz * (0.5 + q), 0, TAU); g.stroke(); break; }
        default: g.drawImage(this.dot(it.rgb), x - sz, y - sz, sz * 2, sz * 2);
      }
    }
    drawRing(g, it, X, Y, s) {
      const e = it.e, G = this.G, q = it.age / it.life, r = (e.r0 + (e.r1 - e.r0) * ease.out3(q)) * s * G.scale * (0.7 + 0.3 * G.shock), w = e.w * (1 - q * 0.7) * s * G.scale, a = e.a * (1 - q) * G.shock * G.glow;
      if (a <= 0 || r <= 0) return;
      g.save(); g.translate(X(it.p[0]), Y(it.p[1])); g.scale(1, e.squash);
      const gr = g.createRadialGradient(0, 0, Math.max(0, r - w), 0, 0, r + w * 0.3);
      gr.addColorStop(0, this.rgba(it.rgb, 0)); gr.addColorStop(0.7, this.rgba(it.rgb, a * 0.25)); gr.addColorStop(0.88, this.rgba(it.rgb, clamp(a * 0.75, 0, 0.8))); gr.addColorStop(1, this.rgba(it.rgb, 0));
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r + w * 0.3, 0, TAU); g.fill(); g.restore();
    }
    slashGeom(it, s) {
      const e = it.e, G = this.G, sw = Math.max(0.001, e.sweep), prog = clamp(it.age / sw, 0, 1), fade = it.age > sw ? clamp((it.age - sw) / e.life, 0, 1) : 0;
      return { e, prog, fade, R: e.r * s * G.scale, TH: e.th * s * G.scale };
    }
    drawSlash(g, it, X, Y, s) {
      if (it.age < 0) return;
      const { e, prog, fade, R, TH } = this.slashGeom(it, s); if (fade >= 1) return;
      const a0 = e.a0 * D2R, a1 = e.a1 * D2R, cur = a0 + (a1 - a0) * ease.out(prog), tail = a0 + (a1 - a0) * ease.out(Math.max(0, prog - 0.9 - fade * 0)) * 0 + (cur - a0) * fade;
      const N = 26, A = e.a * this.G.glow * (1 - fade);
      g.save(); g.translate(X(it.p[0]), Y(it.p[1])); g.rotate((e.rot + it.j) * D2R); g.scale(1, e.tilt);
      const path = (thk) => { g.beginPath(); for (let i = 0; i <= N; i++) { const f = i / N, an = tail + (cur - tail) * f, w = thk * Math.sin(Math.PI * Math.pow(f, 0.7)) ; g.lineTo(Math.cos(an) * (R + w * 0.5), -Math.sin(an) * (R + w * 0.5)); } for (let i = N; i >= 0; i--) { const f = i / N, an = tail + (cur - tail) * f, w = thk * Math.sin(Math.PI * Math.pow(f, 0.7)); g.lineTo(Math.cos(an) * (R - w * 0.5), -Math.sin(an) * (R - w * 0.5)); } g.closePath(); };
      g.shadowBlur = 0;
      path(TH * 1.9); g.fillStyle = this.rgba(it.rgb, A * 0.35); g.fill();
      path(TH); g.fillStyle = this.rgba(it.rgb, A * 0.95); g.fill();
      path(TH * 0.42); g.fillStyle = this.rgba(it.rgb2, A); g.fill();
      g.restore();
    }
    drawWave(g, it, X, Y, s) {
      const e = it.e, G = this.G, d = (it.x - it.x0) / (e.range * G.scale), r = e.r * (1 + (e.grow - 1) * d) * s * G.scale, th = e.th * s * G.scale, a = e.a * G.glow * (d > 0.8 ? (1 - d) / 0.2 : 1) * Math.min(1, it.age * 12);
      if (a <= 0) return;
      g.save(); g.translate(X(it.x), Y(it.y)); g.scale(1, e.tilt);
      const cres = (k, col, al) => { g.beginPath(); g.arc(-r * 0.55 * k, 0, r * k, -1.15, 1.15); g.arc(-r * 0.55 * k - th * k, 0, r * k * 0.95, 1.05, -1.05, true); g.closePath(); g.fillStyle = this.rgba(col, al); g.fill(); };
      cres(1.25, it.rgb, a * 0.3); cres(1, it.rgb, a * 0.9); cres(0.82, it.rgb2, a);
      g.restore();
    }
    drawPillar(g, it, X, Y, s) {
      const e = it.e, G = this.G, q = it.age / it.life, open = q < 0.15 ? ease.out(q / 0.15) : 1, a = Math.min(0.6, e.a * 0.5) * G.glow * (q < 0.15 ? 1 : 1 - (q - 0.15) / 0.85), w = e.w * 0.7 * s * G.scale * open * (1 + 0.08 * Math.sin(it.age * 50)), h = e.ht * s * G.scale, x = X(it.p[0]), y = Y(it.p[1]);
      if (a <= 0) return;
      const gr = g.createLinearGradient(x - w, 0, x + w, 0);
      gr.addColorStop(0, this.rgba(it.rgb, 0)); gr.addColorStop(0.3, this.rgba(it.rgb, a * 0.5)); gr.addColorStop(0.5, this.rgba(it.rgb, a)); gr.addColorStop(0.7, this.rgba(it.rgb, a * 0.5)); gr.addColorStop(1, this.rgba(it.rgb, 0));
      g.fillStyle = gr; g.fillRect(x - w, y - h, w * 2, h + 8 * s);
      g.globalAlpha = clamp(a, 0, 1); g.drawImage(this.dot(it.rgb), x - w * 1.6, y - w * 0.5, w * 3.2, w); g.globalAlpha = 1;
    }
    drawRays(g, it, X, Y, s) {
      const e = it.e, G = this.G, q = it.age / it.life, a = Math.min(0.4, e.a * 0.5) * G.glow * Math.sin(Math.PI * Math.min(1, q)), p = e.follow ? this.pts(e)[0] : it.p, x = X(p[0]), y = Y(p[1]), L = e.len * s * G.scale * (0.6 + 0.4 * ease.out(q));
      if (a <= 0) return;
      g.save(); g.translate(x, y); g.rotate(it.a0 + it.age * e.spin);
      for (let i = 0; i < e.n; i++) { const an = i / e.n * TAU, hw = e.w * D2R * it.ws[i] / 2, l = L * it.ws[i]; const gr = g.createRadialGradient(0, 0, 0, 0, 0, l); gr.addColorStop(0, this.rgba(it.rgb, a)); gr.addColorStop(1, this.rgba(it.rgb, 0)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, l, an - hw, an + hw); g.closePath(); g.fill(); }
      g.restore();
    }
    drawRune(g, it, X, Y, s) {
      const e = it.e, G = this.G, q = it.age / it.life, a = e.a * G.glow * Math.min(1, q * 6) * (q > 0.75 ? (1 - q) / 0.25 : 1), p = e.follow ? this.pts(e)[0] : it.p, r = e.r * s * G.scale * (0.85 + 0.15 * ease.out(Math.min(1, q * 4)));
      if (a <= 0) return;
      g.save(); g.translate(X(p[0]), Y(p[1])); g.scale(1, e.squash); g.rotate(it.age * e.spin);
      g.strokeStyle = this.rgba(it.rgb, a); g.lineWidth = Math.max(1, 3 * s);
      g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.78, 0, TAU); g.stroke();
      if (e.glyph) { // cast circle: two thin rings and a band of rune letters turning the other way
        g.save(); g.rotate(-it.age * e.spin * 2.2); g.lineWidth = Math.max(1, 2.2 * s); g.lineCap = 'round';
        const rune = (i, gs) => { g.beginPath(); const k = (i * 7 + 3) % 5;
          if (k === 0) { g.moveTo(0, -gs); g.lineTo(0, gs); g.moveTo(0, -gs); g.lineTo(gs * 0.8, -gs * 0.3); }
          else if (k === 1) { g.moveTo(-gs * 0.7, gs); g.lineTo(0, -gs); g.lineTo(gs * 0.7, gs); g.moveTo(-gs * 0.4, gs * 0.2); g.lineTo(gs * 0.4, gs * 0.2); }
          else if (k === 2) { g.moveTo(0, -gs); g.lineTo(0, gs); g.moveTo(-gs * 0.7, -gs * 0.5); g.lineTo(gs * 0.7, gs * 0.1); }
          else if (k === 3) { g.moveTo(-gs * 0.6, -gs); g.lineTo(gs * 0.6, 0); g.lineTo(-gs * 0.6, gs); }
          else { g.moveTo(0, -gs); g.lineTo(gs * 0.7, 0); g.lineTo(0, gs); g.lineTo(-gs * 0.7, 0); g.closePath(); } g.stroke(); };
        // inner ring of runes turning with the outer rings, an inner circle and a small star in the middle, so the centre is not empty
        g.save(); g.rotate(it.age * e.spin * 3.2); g.beginPath(); g.arc(0, 0, r * 0.62, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.4, 0, TAU); g.stroke();
        for (let i = 0; i < 7; i++) { g.save(); g.rotate(i / 7 * TAU); g.translate(0, -r * 0.51); rune(i + 3, r * 0.06); g.restore(); }
        g.beginPath(); for (let i = 0; i < 6; i++) { const an = i / 6 * TAU * 2 - Math.PI / 2, xx = Math.cos(an) * r * 0.36, yy = Math.sin(an) * r * 0.36; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.closePath(); g.stroke();
        g.beginPath(); for (let i = 0; i < 6; i++) { const an = (i / 6 * TAU * 2) + Math.PI / 6 - Math.PI / 2 + Math.PI / 6, xx = Math.cos(an) * r * 0.36, yy = Math.sin(an) * r * 0.36; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke(); g.restore();
        const n = 10, gr = r * 0.89, gs = r * 0.085;
        for (let i = 0; i < n; i++) { const an = i / n * TAU; g.save(); g.rotate(an); g.translate(0, -gr); g.beginPath();
          const k = (i * 7 + 3) % 5; // five simple rune shapes
          if (k === 0) { g.moveTo(0, -gs); g.lineTo(0, gs); g.moveTo(0, -gs); g.lineTo(gs * 0.8, -gs * 0.3); }
          else if (k === 1) { g.moveTo(-gs * 0.7, gs); g.lineTo(0, -gs); g.lineTo(gs * 0.7, gs); g.moveTo(-gs * 0.4, gs * 0.2); g.lineTo(gs * 0.4, gs * 0.2); }
          else if (k === 2) { g.moveTo(0, -gs); g.lineTo(0, gs); g.moveTo(-gs * 0.7, -gs * 0.5); g.lineTo(gs * 0.7, gs * 0.1); }
          else if (k === 3) { g.moveTo(-gs * 0.6, -gs); g.lineTo(gs * 0.6, 0); g.lineTo(-gs * 0.6, gs); }
          else { g.moveTo(0, -gs); g.lineTo(gs * 0.7, 0); g.lineTo(0, gs); g.lineTo(-gs * 0.7, 0); g.closePath(); }
          g.stroke(); g.restore(); }
        g.restore(); g.globalAlpha = clamp(a * 0.45, 0, 1); g.drawImage(this.dot(it.rgb), -r, -r, r * 2, r * 2); g.restore(); return; }
      g.lineWidth = Math.max(1, 2 * s); g.beginPath(); for (let i = 0; i <= 6; i++) { const an = i / 6 * TAU * 2; const xx = Math.cos(an) * r * 0.78, yy = Math.sin(an) * r * 0.78; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } g.stroke();
      for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; g.beginPath(); g.moveTo(Math.cos(an) * r * 0.82, Math.sin(an) * r * 0.82); g.lineTo(Math.cos(an) * r * 0.96, Math.sin(an) * r * 0.96); g.stroke(); }
      g.globalAlpha = clamp(a * 0.6, 0, 1); g.drawImage(this.dot(it.rgb), -r, -r, r * 2, r * 2);
      g.restore();
    }
    drawCrack(g, it, X, Y, s) {
      const e = it.e, q = it.age / it.life, grow = ease.out(Math.min(1, q * 6)), a = q > 0.6 ? (1 - q) / 0.4 : 1, x = X(it.p[0]), y = Y(0);
      g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
      for (const pts of it.lines) {
        const n = Math.max(1, Math.round((pts.length - 1) * grow));
        g.beginPath(); for (let i = 0; i <= n; i++) { const P = pts[i]; i ? g.lineTo(P[0] * s, P[1] * s) : g.moveTo(P[0] * s, P[1] * s); }
        g.strokeStyle = 'rgba(15,8,5,' + (0.85 * a).toFixed(3) + ')'; g.lineWidth = e.w * s * 1.6; g.stroke();
        g.strokeStyle = this.rgba(it.rgb, a * (0.6 + 0.4 * Math.sin(it.age * 20))); g.lineWidth = e.w * s * 0.6; g.stroke();
      }
      g.restore();
    }
    drawBolt(g, it, X, Y, s) {
      const e = it.e, q = it.age / it.life, a = (1 - q) * this.G.glow; if (a <= 0) return;
      let seed = it.seed + Math.floor(it.age * 30); const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
      const x0 = X(it.p[0]), y0 = Y(it.p[1]), x1 = X(it.q[0]), y1 = Y(it.q[1]), pts = [[x0, y0]];
      for (let i = 1; i < e.seg; i++) { const f = i / e.seg; pts.push([x0 + (x1 - x0) * f + (r() - 0.5) * e.jag * s * 2, y0 + (y1 - y0) * f + (r() - 0.5) * e.jag * s]); }
      pts.push([x1, y1]);
      const line = (w, col) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
      line(e.w * s * 3, this.rgba(it.rgb, a * 0.3)); line(e.w * s, this.rgba(it.rgb, a)); line(e.w * s * 0.35, 'rgba(255,255,255,' + a.toFixed(3) + ')');
    }
    drawMoon(g, it, X, Y, s) {
      const e = it.e, q = it.age / it.life, a = e.a * this.G.glow * Math.min(1, q * 5) * (q > 0.7 ? (1 - q) / 0.3 : 1), r = e.r * s * this.G.scale * (0.9 + 0.1 * ease.out(q)), x = X(it.p[0]), y = Y(it.p[1]);
      if (a <= 0) return;
      g.globalAlpha = clamp(a * 0.28, 0, 1); g.drawImage(this.dot(it.rgb), x - r * 1.9, y - r * 1.9, r * 3.8, r * 3.8); g.globalAlpha = 1;
      const m = mk(Math.ceil(r * 2 + 4), Math.ceil(r * 2 + 4)), mg = m.getContext('2d'), c = r + 2;
      const gr = mg.createRadialGradient(c - r * 0.3, c - r * 0.3, 0, c, c, r); gr.addColorStop(0, 'rgba(255,255,255,' + clamp(a * 0.85, 0, 1) + ')'); gr.addColorStop(0.7, this.rgba(it.rgb, a * 0.7)); gr.addColorStop(1, this.rgba(it.rgb, a * 0.45));
      mg.fillStyle = gr; mg.beginPath(); mg.arc(c, c, r, 0, TAU); mg.fill();
      if (e.phase > 0) { mg.globalCompositeOperation = 'destination-out'; mg.beginPath(); mg.arc(c + r * e.phase * 1.6, c - r * e.phase * 0.5, r * 0.95, 0, TAU); mg.fill(); }
      g.drawImage(m, x - c, y - c);
    }
    drawShot(g, it, X, Y, s) {
      if (it.age < 0 || it.x === undefined) return;
      if (it.e.img) { const e = it.e, im = fxImg(e.img); if (!im) return; const n = IMGS[e.img].n, cw = im.naturalWidth / n, ch = im.naturalHeight, d = e.size * 4 * s * this.G.scale, w = d * cw / ch;
        const ang = (e.irot || 0) * Math.PI / 180 + (e.spin ? it.age * e.spin : Math.atan2(-(it.y - (it.py ?? it.y0)), it.x - (it.px ?? it.x0)));
        g.save(); g.translate(X(it.x), Y(it.y)); g.rotate(ang); g.drawImage(im, Math.min(n - 1, e.frame | 0) * cw, 0, cw, ch, -w / 2, -d / 2, w, d); g.restore(); return; }
      const e = it.e, x = X(it.x), y = Y(it.y), A = e.a * this.G.glow, sz = e.size * s * this.G.scale;
      const ang = Math.atan2(-(it.y - (it.py ?? it.y0)), it.x - (it.px ?? it.x0));
      g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = clamp(A, 0, 1);
      const glow = (r, rgb) => g.drawImage(this.dot(rgb), -r, -r, r * 2, r * 2);
      switch (e.form) {
        case 'arrow': case 'spear': { const L = sz * (e.form === 'spear' ? 7 : 5); g.drawImage(this.dot(it.rgb), -L * 1.4, -sz * 0.8, L * 1.6, sz * 1.6); g.fillStyle = this.rgba(it.rgb2, A); g.fillRect(-L, -sz * 0.12, L, sz * 0.24); g.beginPath(); g.moveTo(sz * 0.9, 0); g.lineTo(-sz * 0.2, -sz * 0.45); g.lineTo(-sz * 0.2, sz * 0.45); g.closePath(); g.fill(); break; }
        case 'bullet': { g.drawImage(this.dot(it.rgb), -sz * 4, -sz, sz * 5, sz * 2); glow(sz * 0.9, it.rgb2); break; }
        case 'blade': case 'shuriken': { g.rotate(it.age * 30); g.fillStyle = this.rgba(it.rgb2, A); g.beginPath(); for (let i = 0; i < (e.form === 'shuriken' ? 4 : 2); i++) { const a0 = i * Math.PI / (e.form === 'shuriken' ? 2 : 1); g.moveTo(0, 0); g.lineTo(Math.cos(a0 - 0.25) * sz * 0.5, Math.sin(a0 - 0.25) * sz * 0.5); g.lineTo(Math.cos(a0) * sz * 1.4, Math.sin(a0) * sz * 1.4); g.closePath(); } g.fill(); glow(sz * 1.4, it.rgb); break; }
        case 'card': { g.rotate(it.age * 18); glow(sz * 1.6, it.rgb); g.fillStyle = 'rgba(255,250,240,' + A.toFixed(3) + ')'; g.fillRect(-sz * 0.55, -sz * 0.8, sz * 1.1, sz * 1.6); g.fillStyle = this.rgba(it.rgb, A); g.beginPath(); g.moveTo(0, -sz * 0.4); g.lineTo(sz * 0.3, 0); g.lineTo(0, sz * 0.4); g.lineTo(-sz * 0.3, 0); g.closePath(); g.fill(); break; }
        case 'rock': { g.rotate(it.age * 8); g.fillStyle = 'rgba(120,90,60,' + A.toFixed(3) + ')'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, r = sz * (0.75 + 0.25 * Math.sin(i * 2.3)); i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0); } g.closePath(); g.fill(); g.strokeStyle = this.rgba(it.rgb, A); g.lineWidth = Math.max(1, sz * 0.12); g.stroke(); break; }
        case 'comet': { g.drawImage(this.dot(it.rgb), -sz * 7, -sz * 1.4, sz * 8, sz * 2.8); glow(sz * 1.8, it.rgb); glow(sz * 0.9, it.rgb2); break; }
        case 'flask': { g.rotate(it.age * 10); glow(sz * 1.6, it.rgb); g.fillStyle = this.rgba(it.rgb, A); g.beginPath(); g.arc(0, sz * 0.2, sz * 0.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(230,240,255,' + A.toFixed(3) + ')'; g.fillRect(-sz * 0.18, -sz * 0.8, sz * 0.36, sz * 0.6); break; }
        default: { glow(sz * 2.2, it.rgb); glow(sz * 1.1, it.rgb2); }
      }
      g.restore(); g.globalAlpha = 1;
    }
    drawBeam(g, it, X, Y, s) {
      const e = it.e, q = it.age / e.life, open = ease.out(Math.min(1, it.age / Math.max(0.01, e.grow))), fade = q > 0.75 ? (1 - q) / 0.25 : 1, A = e.a * this.G.glow * fade;
      if (A <= 0) return;
      const L = e.len * s * this.G.scale * open, w = e.w * s * this.G.scale * (0.85 + 0.15 * Math.sin(it.age * 60)) * (q > 0.75 ? fade : 1);
      g.save(); g.translate(X(it.p[0]), Y(it.p[1])); g.rotate(-e.ang * D2R);
      const gr = g.createLinearGradient(0, -w, 0, w); gr.addColorStop(0, this.rgba(it.rgb, 0)); gr.addColorStop(0.3, this.rgba(it.rgb, A * 0.7)); gr.addColorStop(0.5, this.rgba(it.rgb2, A)); gr.addColorStop(0.7, this.rgba(it.rgb, A * 0.7)); gr.addColorStop(1, this.rgba(it.rgb, 0));
      g.fillStyle = gr; g.fillRect(0, -w, L, w * 2);
      g.globalAlpha = clamp(A, 0, 1); g.drawImage(this.dot(it.rgb), -w * 1.5, -w * 1.5, w * 3, w * 3); g.drawImage(this.dot(it.rgb2), L - w, -w, w * 2, w * 2);
      g.restore(); g.globalAlpha = 1;
    }
    drawShape(g, it, X, Y, s) {
      const e = it.e, q = it.age / e.life, G = this.G; let a = e.a * (e.solid ? 1 : G.glow), sc = 1, ox = 0, oy = 0, rot = e.rot * D2R;
      if (q < 0.15) a *= q / 0.15; if (q > 0.75) a *= (1 - q) / 0.25;
      switch (e.move) {
        case 'grow': sc = 0.4 + 0.6 * ease.out3(Math.min(1, q * 3)); break;
        case 'drop': oy = 700 * (1 - ease.out3(Math.min(1, q * 2.5))); break;
        case 'rise': oy = -260 * (1 - ease.out3(Math.min(1, q * 2.2))); break;
        case 'fly': ox = e.fx * ease.inout(q); oy = Math.sin(q * Math.PI) * 60; break;
        case 'spin': rot += it.age * 6; sc = 0.6 + 0.4 * ease.out(Math.min(1, q * 3)); break;
        case 'hover': oy = Math.sin(it.age * 4) * 10; break;
        case 'orbit': { const an = it.age * 3.5 + rot; ox = Math.cos(an) * e.fx; oy = Math.sin(an) * e.fx * 0.4; rot = an * 0.6; sc = 0.85 + 0.15 * Math.sin(an); break; }
      }
      if (a <= 0) return;
      const sz = e.size * s * G.scale * sc, x = X(it.p[0] + ox), y = Y(it.p[1] + oy);
      g.save(); g.translate(x, y); if (e.sq < 1) g.scale(1, e.sq); g.rotate(rot); g.scale(sz / 100, sz / 100);
      const fillA = clamp(a, 0, 1), col = this.rgba(it.rgb, fillA * (e.solid ? 1 : 0.8)), core = this.rgba(it.rgb2, fillA);
      if (e.form === 'img') { const im = fxImg(e.img); if (im) { const n = IMGS[e.img].n, cw = im.naturalWidth / n, ch = im.naturalHeight, fr = e.frame >= 0 ? Math.min(n - 1, e.frame | 0) : e.fps > 0 ? (f0 => f0 < n ? f0 : e.loop0 >= 0 && e.loop0 < n ? (L1 => f0 <= L1 ? f0 : e.loop0 + (f0 - e.loop0) % (L1 - e.loop0 + 1))(e.loop1 >= e.loop0 && e.loop1 < n ? e.loop1 : n - 1) : n - 1)(Math.floor(it.age * e.fps) + (e.f0 | 0)) : Math.min(n - 1, Math.floor(it.age / (e.anim > 0 ? e.anim : e.life) * n)), h = 200, w = h * cw / ch;
          g.globalAlpha = fillA; if (e.hue) g.filter = 'hue-rotate(' + e.hue + 'deg)'; if (e.flip) g.scale(-1, 1); g.drawImage(im, fr * cw, 0, cw, ch, -w / 2, -h * e.piv, w, h); g.filter = 'none'; g.globalAlpha = 1; } g.restore(); return; }
      if (!e.solid) { g.globalAlpha = clamp(a * 0.6, 0, 1); g.drawImage(this.dot(it.rgb), -130, -130, 260, 260); g.globalAlpha = 1; }
      g.fillStyle = col; g.strokeStyle = core; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round';
      const P = () => { g.fill(); g.stroke(); };
      switch (e.form) {
        case 'palm': g.beginPath(); g.ellipse(0, 10, 38, 34, 0, 0, TAU); P(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-27 + i * 18, 56, 8, 26, 0, 0, TAU); P(); } g.beginPath(); g.ellipse(-44, 6, 9, 24, 0.9, 0, TAU); P(); break;
        case 'fist': g.beginPath(); g.ellipse(0, 0, 40, 32, 0, 0, TAU); P(); for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(36, -22 + i * 15, 12, 9, 0, 0, TAU); P(); } break;
        case 'whale': g.beginPath(); g.ellipse(0, 0, 80, 34, 0, 0, TAU); P(); g.beginPath(); g.moveTo(-70, 0); g.lineTo(-110, -30); g.lineTo(-100, 0); g.lineTo(-110, 30); g.closePath(); P(); g.beginPath(); g.moveTo(-5, -30); g.lineTo(15, -55); g.lineTo(25, -28); P(); g.fillStyle = core; g.beginPath(); g.arc(48, -8, 5, 0, TAU); g.fill(); break;
        case 'golem': g.beginPath(); g.roundRect(-40, -10, 80, 70, 14); P(); g.beginPath(); g.roundRect(-24, 62, 48, 36, 12); P(); g.beginPath(); g.roundRect(-70, -4, 28, 60, 12); P(); g.beginPath(); g.roundRect(42, -4, 28, 60, 12); P(); g.beginPath(); g.roundRect(-34, -50, 30, 42, 8); g.roundRect(4, -50, 30, 42, 8); P(); g.fillStyle = core; g.fillRect(-18, 72, 8, 8); g.fillRect(10, 72, 8, 8); break;
        case 'bird': case 'dragon': g.beginPath(); g.ellipse(0, 0, 38, 16, 0, 0, TAU); P(); const fl = Math.sin(it.age * 14) * 18; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-30, -60 - fl, 20, -80 - fl); g.quadraticCurveTo(10, -30, 15, 0); P(); g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-30, 50 + fl, 20, 66 + fl); g.quadraticCurveTo(10, 25, 15, 0); P(); g.beginPath(); g.moveTo(-34, 0); g.lineTo(-90, -14); g.lineTo(-74, 0); g.lineTo(-90, 14); g.closePath(); P(); if (e.form === 'dragon') { g.beginPath(); g.moveTo(36, -6); g.lineTo(62, -20); g.lineTo(52, 0); g.lineTo(62, 18); g.closePath(); P(); } break;
        case 'card': g.beginPath(); g.roundRect(-35, -50, 70, 100, 8); P(); g.fillStyle = core; g.beginPath(); g.moveTo(0, -24); g.lineTo(18, 0); g.lineTo(0, 24); g.lineTo(-18, 0); g.closePath(); g.fill(); break;
        case 'dice': g.beginPath(); g.roundRect(-45, -45, 90, 90, 16); P(); g.fillStyle = core; for (const [dx, dy] of [[-20, -20], [20, 20], [0, 0], [20, -20], [-20, 20]]) { g.beginPath(); g.arc(dx, dy, 8, 0, TAU); g.fill(); } break;
        case 'shield': g.beginPath(); g.moveTo(0, -60); g.quadraticCurveTo(50, -55, 50, -20); g.quadraticCurveTo(45, 40, 0, 65); g.quadraticCurveTo(-45, 40, -50, -20); g.quadraticCurveTo(-50, -55, 0, -60); P(); break;
        case 'sword': g.beginPath(); g.moveTo(0, 90); g.lineTo(12, -40); g.lineTo(0, -55); g.lineTo(-12, -40); g.closePath(); P(); g.beginPath(); g.roundRect(-32, -48, 64, 12, 5); P(); g.beginPath(); g.roundRect(-6, -80, 12, 32, 4); P(); break;
        case 'spear': g.beginPath(); g.roundRect(-5, -90, 10, 160, 4); P(); g.beginPath(); g.moveTo(0, 100); g.lineTo(14, 66); g.lineTo(-14, 66); g.closePath(); P(); break;
        case 'axe': g.beginPath(); g.roundRect(-6, -80, 12, 160, 4); P(); g.beginPath(); g.moveTo(6, -70); g.quadraticCurveTo(70, -70, 60, -10); g.quadraticCurveTo(30, -30, 6, -20); g.closePath(); P(); break;
        case 'flask': g.beginPath(); g.arc(0, 20, 45, 0, TAU); P(); g.beginPath(); g.roundRect(-14, -60, 28, 40, 6); P(); break;
        case 'book': g.beginPath(); g.roundRect(-55, -40, 110, 80, 8); P(); g.beginPath(); g.moveTo(0, -40); g.lineTo(0, 40); g.stroke(); break;
        case 'wheel': g.rotate(it.age * 8); g.beginPath(); g.arc(0, 0, 60, 0, TAU); P(); for (let i = 0; i < 8; i++) { const a2 = i / 8 * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a2) * 60, Math.sin(a2) * 60); g.stroke(); } break;
        case 'tornado': for (let i = 0; i < 6; i++) { const r = 18 + i * 13, yy = 60 - i * 26; g.beginPath(); g.ellipse(Math.sin(it.age * 9 + i) * 8, yy, r, r * 0.3, 0, 0, TAU); P(); } break;
        case 'spirit': g.beginPath(); g.moveTo(0, -70); g.quadraticCurveTo(40, -20, 34, 20); g.quadraticCurveTo(20, 50, 0, 50); g.quadraticCurveTo(-20, 50, -34, 20); g.quadraticCurveTo(-40, -20, 0, -70); P(); g.fillStyle = core; g.beginPath(); g.arc(-12, 12, 6, 0, TAU); g.arc(12, 12, 6, 0, TAU); g.fill(); break;
        case 'rock': g.beginPath(); g.moveTo(-42, 62); g.lineTo(-50, 12); g.lineTo(-32, -48); g.lineTo(-8, -88); g.lineTo(20, -72); g.lineTo(44, -22); g.lineTo(48, 62); g.closePath(); P();
          g.fillStyle = this.rgba(it.rgb2, fillA * 0.45); g.beginPath(); g.moveTo(-8, -88); g.lineTo(20, -72); g.lineTo(44, -22); g.lineTo(48, 62); g.lineTo(10, 62); g.lineTo(4, -20); g.closePath(); g.fill();
          g.strokeStyle = this.rgba(it.rgb2, fillA * 0.7); g.lineWidth = 3; g.beginPath(); g.moveTo(-26, -10); g.lineTo(-6, 8); g.lineTo(-14, 34); g.moveTo(18, -40); g.lineTo(28, -6); g.stroke(); break;
        case 'rhino': { const run = Math.sin(it.age * 22) * 16;
          for (const [lx, ph] of [[-44, 1], [-24, -1], [30, -1], [48, 1]]) { g.save(); g.translate(lx, 24); g.rotate(run * ph * 0.02); g.beginPath(); g.roundRect(-8, 0, 16, 40, 6); P(); g.restore(); }
          g.beginPath(); g.ellipse(0, 0, 72, 38, 0, 0, TAU); P(); g.beginPath(); g.ellipse(66, -6, 32, 24, 0.15, 0, TAU); P();
          g.beginPath(); g.moveTo(84, -20); g.lineTo(122, -52); g.lineTo(96, -4); g.closePath(); P(); g.beginPath(); g.moveTo(70, -26); g.lineTo(84, -46); g.lineTo(80, -22); g.closePath(); P();
          g.beginPath(); g.moveTo(50, -26); g.lineTo(46, -46); g.lineTo(58, -30); g.closePath(); P(); g.fillStyle = core; g.beginPath(); g.arc(70, -12, 4, 0, TAU); g.fill(); break; }
        case 'snowman': g.beginPath(); g.arc(0, 30, 46, 0, TAU); P(); g.beginPath(); g.arc(0, -40, 32, 0, TAU); P();
          g.fillStyle = '#e04a3a'; g.beginPath(); g.roundRect(-34, -16, 68, 14, 6); g.fill(); g.beginPath(); g.roundRect(14, -12, 14, 40, 5); g.fill();
          g.fillStyle = '#2a3450'; g.beginPath(); g.arc(-11, -46, 4.5, 0, TAU); g.arc(11, -46, 4.5, 0, TAU); g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#2a3450'; g.beginPath(); g.arc(0, -38, 12, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
          g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(0, -40); g.lineTo(18, -36); g.lineTo(0, -32); g.closePath(); g.fill(); g.fillStyle = '#2a3450'; for (const yy of [16, 34, 52]) { g.beginPath(); g.arc(0, yy, 4, 0, TAU); g.fill(); } break;
        case 'cross': { // Latin cross drawn as two blade strokes: the long upright first, then the crossbar
          const kv = ease.out3(clamp(it.age / 0.09, 0, 1)), kh = ease.out3(clamp((it.age - 0.07) / 0.09, 0, 1));
          const blade = (x0, y0, x1, y1, w, k) => { if (k <= 0) return; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hx = (x1 - x0) / 2 * k, hy = (y1 - y0) / 2 * k, L = Math.hypot(hx, hy) || 1, nx = -hy / L * w, ny = hx / L * w;
            g.beginPath(); g.moveTo(cx - hx, cy - hy); g.quadraticCurveTo(cx + nx * 1.4, cy + ny * 1.4, cx + hx, cy + hy); g.quadraticCurveTo(cx - nx * 1.4, cy - ny * 1.4, cx - hx, cy - hy); g.closePath(); P();
            g.save(); g.strokeStyle = core; g.lineWidth = w * 0.5; g.beginPath(); g.moveTo(cx - hx * 0.85, cy - hy * 0.85); g.lineTo(cx + hx * 0.85, cy + hy * 0.85); g.stroke(); g.restore(); };
          blade(0, -120, 0, 95, 16, kv); blade(-66, -42, 66, -42, 14, kh);
          if (kh > 0.9) { g.fillStyle = core; g.beginPath(); g.arc(0, -42, 10, 0, TAU); g.fill(); } break; }
        case 'gcross': { // broad cross of light for the ground (use with sq < 1): arms widen from pointed tips to the centre
          const k = ease.out3(clamp(it.age / 0.12, 0, 1)), arm = (len, w) => { g.beginPath(); g.moveTo(0, -w); g.lineTo(len * k * 0.82, -w * 0.7); g.lineTo(len * k, 0); g.lineTo(len * k * 0.82, w * 0.7); g.lineTo(0, w); g.closePath(); P(); };
          for (const [ang, len, w] of [[-Math.PI / 2, 125, 24], [Math.PI / 2, 80, 24], [0, 100, 26], [Math.PI, 100, 26]]) { g.save(); g.rotate(ang); arm(len, w); g.restore(); }
          g.save(); g.strokeStyle = core; g.lineWidth = 10; g.beginPath(); g.moveTo(0, -110 * k); g.lineTo(0, 70 * k); g.moveTo(-90 * k, 0); g.lineTo(90 * k, 0); g.stroke(); g.restore(); break; }
        case 'gum': { // sticky gum: a glossy splat flat on the ground and stretchy strings pulling up to the feet, wobbling like elastic
          const sd = it.seed * 50, pop = q < 0.12 ? ease.out3(q / 0.12) * (1 + 0.25 * Math.sin(q / 0.12 * Math.PI)) : 1, dark = this.rgba(it.rgb.map(v => v * 0.55), fillA);
          g.lineJoin = 'round'; g.strokeStyle = dark; g.lineWidth = 4;
          // splat
          g.save(); g.scale(pop, pop * 0.36); g.beginPath();
          for (let i = 0; i <= 28; i++) { const an = i / 28 * TAU, r = 62 + 9 * Math.sin(an * 5 + sd) + 5 * Math.sin(an * 9 - sd * 2); i ? g.lineTo(Math.cos(an) * r, Math.sin(an) * r) : g.moveTo(Math.cos(an) * r, Math.sin(an) * r); }
          g.closePath(); g.fillStyle = col; g.fill(); g.stroke();
          for (let k = 0; k < 5; k++) { const an = sd + k * 1.31, r = 80 + 10 * (k % 2); g.beginPath(); g.arc(Math.cos(an) * r, Math.sin(an) * r, 7 + (k % 3) * 2, 0, TAU); g.fill(); g.stroke(); }
          g.fillStyle = this.rgba([255, 255, 255], fillA * 0.7); g.beginPath(); g.ellipse(-18, -20, 20, 8, -0.2, 0, TAU); g.fill(); g.restore();
          // strings: thick at both ends, thin in the middle, stretching and swaying
          const st = 0.5 + 0.5 * Math.sin(it.age * 5.5 + sd), H = (38 + 30 * st) * pop;
          for (const [bx, tx, ph] of [[-26, -12, 0], [2, 4, 1.7], [28, 14, 3.1]]) {
            const sw = Math.sin(it.age * 7 + ph + sd) * 7, wb = 9, wt = 6, wm = 4.5 - 2.5 * st, mx = (bx + tx) / 2 + sw, my = -H * 0.5;
            g.beginPath(); g.moveTo(bx - wb, 0); g.quadraticCurveTo(mx - wm, my, tx - wt, -H); g.lineTo(tx + wt, -H); g.quadraticCurveTo(mx + wm, my, bx + wb, 0); g.closePath();
            g.fillStyle = col; g.fill(); g.stroke();
            g.strokeStyle = this.rgba([255, 255, 255], fillA * 0.6); g.lineWidth = 2; g.beginPath(); g.moveTo(bx - wb * 0.3, -4); g.quadraticCurveTo(mx - wm * 0.3, my, tx - wt * 0.3, -H + 4); g.stroke(); g.strokeStyle = dark; g.lineWidth = 4;
            g.beginPath(); g.ellipse(tx, -H, wt + 3, 4, 0, 0, TAU); g.fillStyle = col; g.fill(); g.stroke(); }
          break; }
        case 'twister': { // twisted funnel: wide at the top, thin at the base, layered spinning wind bands, flat swirl at the ground
          const T = it.age, grow = ease.out3(Math.min(1, q * 6)), N = 9, Hh = 230 * grow, rr = k => 12 + Math.pow(k, 1.5) * 78, sway = k => Math.sin(T * 3 + k * 4) * 10 * k;
          const dark = this.rgba(it.rgb.map(v => v * 0.45), fillA), body = this.rgba(it.rgb, fillA * 0.55), hi = this.rgba(it.rgb2, fillA);
          // base swirl
          g.save(); g.scale(1, 0.3); g.lineCap = 'round';
          for (let j = 0; j < 3; j++) { const R0 = 40 + j * 22, a0 = T * (5 - j) + j; g.strokeStyle = j ? this.rgba(it.rgb, fillA * 0.7) : hi; g.lineWidth = 9 - j * 2; g.beginPath(); g.arc(0, 0, R0, a0, a0 + 4.2); g.stroke(); }
          g.restore();
          // funnel body
          g.beginPath(); g.moveTo(-rr(0) + sway(0), 0);
          for (let i = 1; i <= N; i++) { const k = i / N; g.lineTo(-rr(k) + sway(k), -Hh * k); }
          for (let i = N; i >= 0; i--) { const k = i / N; g.lineTo(rr(k) + sway(k), -Hh * k); }
          g.closePath(); g.fillStyle = body; g.fill(); g.strokeStyle = dark; g.lineWidth = 4; g.stroke();
          // inner twist streaks moving up
          g.lineWidth = 3; g.strokeStyle = this.rgba(it.rgb2, fillA * 0.7);
          for (let j = 0; j < 4; j++) { g.beginPath(); for (let i = 0; i <= 16; i++) { const k = i / 16, ph = T * 9 + j * 1.57 + k * 7, x = Math.sin(ph) * rr(k) * 0.85 + sway(k); i ? g.lineTo(x, -Hh * k) : g.moveTo(x, 0); } g.stroke(); }
          // wind bands: back half dim, front half bright
          for (let i = 1; i <= 5; i++) { const k = i / 5.4, y = -Hh * k, rx = rr(k) * 1.12, ry = rx * 0.22, sp = T * (7 + i), cx = sway(k);
            g.lineCap = 'round'; g.strokeStyle = this.rgba(it.rgb, fillA * 0.45); g.lineWidth = 5; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, Math.PI + sp % 1, TAU); g.stroke();
            g.strokeStyle = dark; g.lineWidth = 11; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0.2, Math.PI - 0.2); g.stroke();
            g.strokeStyle = hi; g.lineWidth = 7; g.beginPath(); g.ellipse(cx, y, rx, ry, 0, 0.2, Math.PI - 0.2); g.stroke(); }
          break; }
        case 'vortex': { // black hole on the ground with depth: arm layers sink and darken toward the middle like a funnel, the hole has a lit far rim
          const T = it.age, grow = ease.out3(Math.min(1, q * 5)), R1 = 95 * grow, mix = (c1, c2, k) => c1.map((v, i) => v + (c2[i] - v) * k);
          const lite = it.rgb2, mid = it.rgb, deep = it.rgb.map(v => v * 0.25);
          g.save(); g.scale(1, 0.48);
          g.globalAlpha = fillA * 0.5; g.drawImage(this.dot(it.rgb), -R1 * 1.7, -R1 * 1.7, R1 * 3.4, R1 * 3.4); g.globalAlpha = 1;
          const arm = (a0, len, r0, r1, w, c) => { g.beginPath(); for (let i = 0; i <= 18; i++) { const k = i / 18, an = a0 + k * len, r = r0 + (r1 - r0) * k, ww = w * Math.sin(k * Math.PI); const x = Math.cos(an) * (r + ww), y = Math.sin(an) * (r + ww); i ? g.lineTo(x, y) : g.moveTo(x, y); }
            for (let i = 18; i >= 0; i--) { const k = i / 18, an = a0 + k * len, r = r0 + (r1 - r0) * k, ww = w * Math.sin(k * Math.PI); g.lineTo(Math.cos(an) * (r - ww), Math.sin(an) * (r - ww)); } g.closePath(); g.fillStyle = c; g.fill(); };
          const L = 5;
          for (let l = 0; l < L; l++) { const k = l / (L - 1), sc = 1 - k * 0.62, yo = k * R1 * 0.22, rot = -T * (1.8 + l * 0.9) + l * 0.7;
            g.save(); g.translate(0, yo); g.rotate(rot);
            const base = mix(mix(lite, mid, Math.min(1, k * 1.6)), deep, Math.max(0, k - 0.4) * 1.6), shade = base.map(v => v * 0.6);
            for (let j = 0; j < 5; j++) { arm(j * TAU / 5, 2.2, R1 * 1.2 * sc, R1 * 0.45 * sc, 15 * sc + 3, this.rgba(shade, fillA)); arm(j * TAU / 5 + 0.18, 1.9, R1 * 1.15 * sc, R1 * 0.5 * sc, 8 * sc + 2, this.rgba(base, fillA)); }
            g.restore(); }
          // the hole: dark inside, back wall lit, front lip in shadow
          const hy = R1 * 0.24, hr = R1 * 0.33, gr = g.createRadialGradient(0, hy, 0, 0, hy, hr); gr.addColorStop(0, 'rgba(0,0,0,' + fillA + ')'); gr.addColorStop(0.75, this.rgba([6, 0, 18], fillA)); gr.addColorStop(1, this.rgba(deep, fillA));
          g.fillStyle = gr; g.beginPath(); g.arc(0, hy, hr, 0, TAU); g.fill();
          g.lineWidth = 6; g.strokeStyle = this.rgba(lite, fillA); g.beginPath(); g.arc(0, hy, hr, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
          g.lineWidth = 4; g.strokeStyle = this.rgba(mid, fillA * 0.8); g.beginPath(); g.arc(0, hy, hr, 0.1, Math.PI - 0.1); g.stroke();
          g.restore();
          g.save(); g.scale(1, 0.48);
          for (let j = 0; j < 7; j++) { const an = j * 0.9 + it.seed * 9, r = R1 * (0.7 + 0.12 * (j % 4)), tw = 0.5 + 0.5 * Math.sin(T * 8 + j * 2), x = Math.cos(an) * r, y = Math.sin(an) * r, z = 7 * tw + 3;
            g.fillStyle = this.rgba([255, 255, 255], fillA * tw); g.beginPath(); g.moveTo(x, y - z * 2); g.lineTo(x + z * 0.35, y); g.lineTo(x, y + z * 2); g.lineTo(x - z * 0.35, y); g.closePath(); g.moveTo(x - z * 2, y); g.lineTo(x, y + z * 0.35); g.lineTo(x + z * 2, y); g.lineTo(x, y - z * 0.35); g.closePath(); g.fill(); }
          g.restore(); break; }
        case 'turret': g.beginPath(); g.roundRect(-40, 0, 80, 50, 10); P(); g.beginPath(); g.roundRect(-10, -20, 80, 18, 6); P(); break;
      }
      g.restore();
    }
    drawDistort(m, X, Y, s, sx, sy) {
      const D = this.G.distort; if (D <= 0) return;
      const src = this.comp;
      for (const it of this.items) {
        let cx, cy, R, w, str;
        if (it.k === 'ring' && it.e.dist > 0) { const e = it.e, q = it.age / it.life; R = (e.r0 + (e.r1 - e.r0) * ease.out3(q)) * s * this.G.scale; w = Math.max(10, e.w * s * 1.4); str = e.dist * D * (1 - q) * this.G.shock; cx = X(it.p[0]); cy = Y(it.p[1]); }
        else if (it.k === 'slash' && it.e.dist > 0 && it.age >= 0) { const { e, prog, fade, R: r } = this.slashGeom(it, s); if (fade >= 1) continue; R = r; w = e.th * s * this.G.scale * 1.2; str = e.dist * D * (1 - fade) * prog; cx = X(it.p[0]); cy = Y(it.p[1]); }
        else continue;
        if (str <= 0.002 || R <= 1) continue;
        const k = 1 + str * 0.18;
        m.save(); m.beginPath(); m.arc(cx + sx, cy + sy, R + w, 0, TAU); m.arc(cx + sx, cy + sy, Math.max(0, R - w), 0, TAU, true); m.clip();
        m.translate(cx + sx, cy + sy); m.scale(k, k); m.translate(-cx, -cy); m.drawImage(src, 0, 0);
        m.restore();
      }
    }
    drawNums(m, X, Y, s, sx, sy) {
      m.textAlign = 'center'; m.textBaseline = 'middle'; m.lineJoin = 'round';
      for (const n of this.nums) {
        const q = n.age / n.life, pop = q < 0.12 ? 0.4 + 1.1 * ease.out(q / 0.12) : q < 0.22 ? 1.5 - 0.5 * (q - 0.12) / 0.1 : 1, a = q > 0.7 ? (1 - q) / 0.3 : 1;
        const fs = n.size * s * pop * (n.big ? 1 : 1) * 1.15, x = X(n.x) + sx, y = Y(n.y + q * 50) + sy;
        m.font = '900 ' + Math.round(fs) + 'px system-ui, "Noto Sans Thai", sans-serif';
        m.globalAlpha = clamp(a, 0, 1); m.lineWidth = Math.max(2, fs * 0.16); m.strokeStyle = n.crit || n.big ? '#4a1206' : '#1b1430'; m.strokeText(n.text, x, y);
        m.fillStyle = this.rgba(n.rgb, 1); m.fillText(n.text, x, y);
        m.globalAlpha = 1;
      }
    }
  }
  window.WolfFX2 = { Stage, TYPES, DEF, GDEF, GSCHEMA, ANCH_TH, SHAPE_TH, MOVE_TH, MAP, FORM_TH, SHOT_TH, IMG_TH, IMGS, fxImg, mk, clamp, rnd };
})();
