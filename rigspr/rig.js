// rig.js — small canvas renderer for a subset of the Spine 4.1 JSON format.
// Supports: bone hierarchy (normal inheritance), region + weighted mesh attachments, multiple skins combined,
// rotate / translate / scale / slot-attachment timelines, animation cross-fade, direct pose deltas,
// slot tint (multiply), mesh wireframe and bone overlays.
(function (root) {
  const RAD = Math.PI / 180;
  function bezierValue(t, t0, v0, cx1, cy1, cx2, cy2, t1, v1) {
    let lo = 0, hi = 1, s = 0.5;
    for (let i = 0; i < 24; i++) {
      s = (lo + hi) / 2; const u = 1 - s;
      const x = u * u * u * t0 + 3 * u * u * s * cx1 + 3 * u * s * s * cx2 + s * s * s * t1;
      if (x < t) lo = s; else hi = s;
    }
    const u = 1 - s;
    return u * u * u * v0 + 3 * u * u * s * cy1 + 3 * u * s * s * cy2 + s * s * s * v1;
  }
  function evalTimeline(keys, t, fields, def) {
    if (!keys || !keys.length) return null;
    const time = k => (k.time || 0);
    const val = (k, f) => (k[f] === undefined ? def : k[f]);
    if (t <= time(keys[0])) return fields.map(f => val(keys[0], f));
    const last = keys[keys.length - 1];
    if (t >= time(last)) return fields.map(f => val(last, f));
    let lo = 0, hi = keys.length - 1;                      // binary search: keys[lo].time <= t < keys[hi].time
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (time(keys[m]) <= t) lo = m; else hi = m; }
    const a = keys[lo], b = keys[lo + 1], ta = time(a), tb = time(b);
    return fields.map((f, fi) => {
      const va = val(a, f), vb = val(b, f);
      if (a.curve === 'stepped') return va;
      if (Array.isArray(a.curve)) { const c = a.curve, o = fi * 4; return bezierValue(t, ta, va, c[o], c[o + 1], c[o + 2], c[o + 3], tb, vb); }
      return va + (vb - va) * (t - ta) / (tb - ta);
    });
  }
  function mul(m, n) {
    return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
            m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
  }
  // grow a triangle by d px (edges pushed outwards, miter capped) so neighbouring triangles overlap without seams
  function grow(x0, y0, x1, y1, x2, y2, d) {
    const P = [[x0, y0], [x1, y1], [x2, y2]];
    const area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0), sgn = area > 0 ? 1 : -1;
    const lines = [];
    for (let k = 0; k < 3; k++) {
      const a = P[k], b = P[(k + 1) % 3];
      let nx = (b[1] - a[1]), ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; nx = nx / l * sgn; ny = ny / l * sgn;
      lines.push([a[0] + nx * d, a[1] + ny * d, b[0] + nx * d, b[1] + ny * d]);
    }
    const out = [];
    for (let k = 0; k < 3; k++) {
      const L1 = lines[(k + 2) % 3], L2 = lines[k];
      const d1x = L1[2] - L1[0], d1y = L1[3] - L1[1], d2x = L2[2] - L2[0], d2y = L2[3] - L2[1];
      const den = d1x * d2y - d1y * d2x; let vx = P[k][0], vy = P[k][1];
      if (Math.abs(den) > 1e-9) {
        const t = ((L2[0] - L1[0]) * d2y - (L2[1] - L1[1]) * d2x) / den;
        let ix = L1[0] + t * d1x, iy = L1[1] + t * d1y;
        const mx = ix - vx, my = iy - vy, ml = Math.hypot(mx, my), cap = 3 * d;
        if (ml > cap) { ix = vx + mx / ml * cap; iy = vy + my / ml * cap; }
        vx = ix; vy = iy;
      }
      out.push(vx, vy);
    }
    return out;
  }
  class Rig {
    constructor(data, images) {
      this.data = data; this.images = images;
      this.bones = data.bones.map(b => ({ data: b, parent: null, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, a: 1, b: 0, c: 0, d: 1, worldX: 0, worldY: 0 }));
      this.boneByName = {}; this.bones.forEach(b => this.boneByName[b.data.name] = b);
      this.bones.forEach(b => { if (b.data.parent) b.parent = this.boneByName[b.data.parent]; });
      this.slots = data.slots.map(s => ({ data: s, bone: this.boneByName[s.bone], attachment: s.attachment || null }));
      this.slotByName = {}; this.slots.forEach(s => this.slotByName[s.data.name] = s);
      this.skins = {}; (data.skins || []).forEach(s => this.skins[s.name] = s.attachments || {});
      this.activeSkins = []; this.overrides = {}; this.hidden = {}; this.slotColors = {};
      this.makeCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
      this._tint = new Map();
    }
    setSkins(names) { this.activeSkins = names.slice(); }
    getAttachment(slotName, attName) {
      for (let i = this.activeSkins.length - 1; i >= 0; i--) {
        const sk = this.skins[this.activeSkins[i]];
        if (sk && sk[slotName] && sk[slotName][attName]) return sk[slotName][attName];
      }
      const d = this.skins['default'];
      return d && d[slotName] && d[slotName][attName] ? d[slotName][attName] : null;
    }
    _locals(animName, t) {
      const anim = animName ? this.data.animations[animName] : null;
      return this.bones.map(b => {
        const d = b.data;
        let x = d.x || 0, y = d.y || 0, r = d.rotation || 0;
        let sx = d.scaleX === undefined ? 1 : d.scaleX, sy = d.scaleY === undefined ? 1 : d.scaleY;
        const tl = anim && anim.bones && anim.bones[d.name];
        if (tl) {
          const rr = evalTimeline(tl.rotate, t, ['value'], 0); if (rr) r += rr[0];
          const tr = evalTimeline(tl.translate, t, ['x', 'y'], 0); if (tr) { x += tr[0]; y += tr[1]; }
          const sc = evalTimeline(tl.scale, t, ['x', 'y'], 1); if (sc) { sx *= sc[0]; sy *= sc[1]; }
        }
        { const W = typeof window !== 'undefined' ? window.WTUNE : null;      // owner's tuner: a held stick keeps one grip angle per move and turns only with the hand; the head can be straightened
          if (W && W.lock && (d.name === 'weapon_f' || d.name === 'weapon_b')) { const q = W.rots && W.rots[animName]; r = (d.rotation || 0) - 78 + (q === undefined || q === null ? (W.rot || 0) : q) + (anim && anim.grip && anim.grip[d.name] ? (Array.isArray(anim.grip[d.name]) ? (evalTimeline(anim.grip[d.name], t, ['value'], 0) || [0])[0] : anim.grip[d.name]) : 0); }   // anim.grip = the move's own fixed grip turn
          if (W && W.head && d.name === 'head') { r += W.head.r || 0; x += W.head.x || 0; y += W.head.y || 0; } }
        { const E = typeof window !== 'undefined' ? window.RIGEDIT : null;    // owner's rig editor: each bone moved / turned / sized, in every move or only one move
          if (E) for (const o of [E.all && E.all[d.name], E.anims && E.anims[animName] && E.anims[animName][d.name]]) if (o) { x += o.x || 0; y += o.y || 0; r += o.r || 0; sx *= o.s || 1; sy *= o.s || 1; } }
        return [x, y, r, sx, sy];
      });
    }
    // Spine drawOrder timeline (stepped): returns slot indices in draw order
    _drawOrder(animName, t) {
      const anim = animName ? this.data.animations[animName] : null;
      const n = this.slots.length, setup = [...Array(n).keys()];
      const tl = anim && anim.drawOrder;
      if (!tl || !tl.length) return setup;
      let key = null; for (const k of tl) if ((k.time || 0) <= t) key = k;
      if (!key || !key.offsets) return setup;
      const order = new Array(n).fill(-1), unchanged = []; let orig = 0;
      for (const o of key.offsets) {
        const idx = this.slots.findIndex(s => s.data.name === o.slot);
        while (orig !== idx) unchanged.push(orig++);
        order[orig + o.offset] = orig++;
      }
      while (orig < n) unchanged.push(orig++);
      for (let i = n - 1; i >= 0; i--) if (order[i] === -1) order[i] = unchanged.pop();
      return order;
    }
    _slots(animName, t) {
      this.drawOrder = this._drawOrder(animName, t);
      const anim = animName ? this.data.animations[animName] : null;
      for (const s of this.slots) {
        let att = s.data.attachment || null;
        const tl = anim && anim.slots && anim.slots[s.data.name] && anim.slots[s.data.name].attachment;
        if (tl) { let k = null; for (const key of tl) if ((key.time || 0) <= t) k = key; if (k) att = k.name; }
        if (s.data.name in this.overrides) att = this.overrides[s.data.name];
        s.attachment = att;
      }
    }
    // mix: { anim, t, w } -> blend from that pose (w = 0) to this pose (w = 1)
    pose(animName, t, mix) {
      if (typeof window !== 'undefined') window.WT_ANIM = animName || '';
      const L = this._locals(animName, t);
      const M = mix && mix.w < 1 ? this._locals(mix.anim, mix.t) : null;
      this.bones.forEach((b, i) => {
        let [x, y, r, sx, sy] = L[i];
        if (M) {
          const w = Math.max(0, mix.w), [x0, y0, r0, sx0, sy0] = M[i];
          const dr = ((r - r0 + 180) % 360 + 360) % 360 - 180;
          x = x0 + (x - x0) * w; y = y0 + (y - y0) * w; r = r0 + dr * w; sx = sx0 + (sx - sx0) * w; sy = sy0 + (sy - sy0) * w;
        }
        b.x = x; b.y = y; b.rotation = r; b.scaleX = sx; b.scaleY = sy;
      });
      this._slots(animName, t);
      this.updateWorld();
    }
    // deltas: bone -> {rot, x, y, sx, sy} added to (multiplied with) the setup pose
    poseDeltas(D) {
      for (const b of this.bones) {
        const d = b.data, q = D[d.name] || {};
        b.x = (d.x || 0) + (q.x || 0); b.y = (d.y || 0) + (q.y || 0); b.rotation = (d.rotation || 0) + (q.rot || 0);
        b.scaleX = (d.scaleX === undefined ? 1 : d.scaleX) * (q.sx === undefined ? 1 : q.sx);
        b.scaleY = (d.scaleY === undefined ? 1 : d.scaleY) * (q.sy === undefined ? 1 : q.sy);
      }
      this._slots(null, 0);
      this.updateWorld();
    }
    updateWorld() {
      for (const b of this.bones) {
        const rx = b.rotation * RAD, ry = (b.rotation + 90) * RAD;
        const la = Math.cos(rx) * b.scaleX, lb = Math.cos(ry) * b.scaleY, lc = Math.sin(rx) * b.scaleX, ld = Math.sin(ry) * b.scaleY;
        const p = b.parent;
        if (!p) { b.a = la; b.b = lb; b.c = lc; b.d = ld; b.worldX = b.x; b.worldY = b.y; continue; }
        b.a = p.a * la + p.b * lc; b.b = p.a * lb + p.b * ld; b.c = p.c * la + p.d * lc; b.d = p.c * lb + p.d * ld;
        b.worldX = p.a * b.x + p.b * b.y + p.worldX; b.worldY = p.c * b.x + p.d * b.y + p.worldY;
        if (b.data.transform === 'noScale') {      // keep the parent's turn but not its stretch (a held weapon must not change length when an arm piece is scaled unevenly)
          const ang = Math.atan2(b.c, b.a), det = p.a * p.d - p.b * p.c, k = Math.sqrt(Math.abs(det)), sg = det < 0 ? -1 : 1;
          b.a = Math.cos(ang) * k * b.scaleX; b.c = Math.sin(ang) * k * b.scaleX; b.b = -Math.sin(ang) * k * b.scaleY * sg; b.d = Math.cos(ang) * k * b.scaleY * sg;
        }
      }
    }
    bonePoint(name, dist) { const b = this.boneByName[name]; return [b.a * dist + b.worldX, b.c * dist + b.worldY]; }
    pieceAff(slotName) {      // the owner's piece edit as one world affine [a, b, c, d, e, f] (canvas order), or null
      const E = typeof window !== 'undefined' && window.RIGEDIT && window.RIGEDIT.piece && window.RIGEDIT.piece[slotName];
      const sl = E && this.slots.find(q => q.data.name === slotName); if (!sl) return null;
      const b = sl.bone, L = E.l || 1, Wd = E.w || 1, B = [b.a, b.c, b.b, b.d, b.worldX, b.worldY], det = b.a * b.d - b.b * b.c || 1;
      const Bi = [b.d / det, -b.c / det, -b.b / det, b.a / det, (b.b * b.worldY - b.d * b.worldX) / det, (b.c * b.worldX - b.a * b.worldY) / det];
      const F = mul(mul(B, [L, 0, 0, Wd, 0, 0]), Bi); F[4] += E.x || 0; F[5] += E.y || 0; return F;
    }
    meshWorld(att, slot) {
      const v = att.vertices, out = [];
      for (let i = 0; i < v.length;) {
        const n = v[i++]; let wx = 0, wy = 0;
        for (let k = 0; k < n; k++) {
          const b = this.bones[v[i]], bx = v[i + 1], by = v[i + 2], w = v[i + 3]; i += 4;
          wx += (b.a * bx + b.b * by + b.worldX) * w; wy += (b.c * bx + b.d * by + b.worldY) * w;
        }
        out.push(wx, wy);
      }
      const E = slot && typeof window !== 'undefined' && window.RIGEDIT && window.RIGEDIT.piece && window.RIGEDIT.piece[slot.data.name];
      if (E) {      // owner's piece editor: this picture only (children stay): length / width in the bone's own frame from its joint, then a shift
        const b = slot.bone, det = b.a * b.d - b.b * b.c || 1, L = E.l || 1, Wd = E.w || 1;
        for (let i = 0; i < out.length; i += 2) {
          const dx = out[i] - b.worldX, dy = out[i + 1] - b.worldY;
          const u = (b.d * dx - b.b * dy) / det * L, v = (-b.c * dx + b.a * dy) / det * Wd;
          out[i] = b.a * u + b.b * v + b.worldX + (E.x || 0); out[i + 1] = b.c * u + b.d * v + b.worldY + (E.y || 0);
        }
      }
      return out;
    }
    tinted(img, key, color) {
      if (!color || color.toLowerCase() === '#ffffff') return img;
      const k = key + '|' + color; let c = this._tint.get(k);
      if (!c) {
        c = this.makeCanvas(img.width, img.height); const x = c.getContext('2d');
        x.drawImage(img, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = color; x.fillRect(0, 0, img.width, img.height);
        x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0); this._tint.set(k, c);
      }
      return c;
    }
    draw(ctx, view, opts) { this.drawImages(ctx, view); this.drawOverlays(ctx, view, opts); }
    drawOverlays(ctx, view, opts) {
      opts = opts || {};
      const wires = [];
      if (opts.showMesh) {
        for (const si of (this.drawOrder || this.slots.map((_, i) => i))) {
          const s = this.slots[si]; if (!s.attachment || this.hidden[s.data.name]) continue;
          const att = this.getAttachment(s.data.name, s.attachment); if (!att || att.type !== 'mesh') continue;
          const wv = this.meshWorld(att, s), P = [];
          for (let i = 0; i < wv.length; i += 2) P.push(view[0] * wv[i] + view[2] * wv[i + 1] + view[4], view[1] * wv[i] + view[3] * wv[i + 1] + view[5]);
          wires.push([P, att.triangles]);
        }
      }
      this._overlays(ctx, view, opts, wires);
    }
    // view: [a, b, c, d, e, f] maps skeleton space (y up) to canvas pixels. The context transform must be identity.
    drawImages(ctx, view) {
      const opts = {}, wires = [];
      const ord = this.drawOrder || this.slots.map((_, i) => i);
      for (const si of ord) {
        const s = this.slots[si];
        if (!s.attachment || this.hidden[s.data.name]) continue;
        const att = this.getAttachment(s.data.name, s.attachment); if (!att) continue;
        const key = att.path || s.attachment; let img = this.images[key]; if (!img) continue;
        img = this.tinted(img, key, this.slotColors[s.data.name]);
        const iw = img.width, ih = img.height;
        if (att.type === 'mesh') {
          const wv = this.meshWorld(att, s), uv = att.uvs, tr = att.triangles, P = [];
          for (let i = 0; i < wv.length; i += 2) P.push(view[0] * wv[i] + view[2] * wv[i + 1] + view[4], view[1] * wv[i] + view[3] * wv[i + 1] + view[5]);
          if (opts.showMesh) wires.push([P, tr]);
          for (let i = 0; i < tr.length; i += 3) {
            const i0 = tr[i], i1 = tr[i + 1], i2 = tr[i + 2];
            const x0 = P[i0 * 2], y0 = P[i0 * 2 + 1], x1 = P[i1 * 2], y1 = P[i1 * 2 + 1], x2 = P[i2 * 2], y2 = P[i2 * 2 + 1];
            const u0 = uv[i0 * 2] * iw, v0 = uv[i0 * 2 + 1] * ih, u1 = uv[i1 * 2] * iw, v1 = uv[i1 * 2 + 1] * ih, u2 = uv[i2 * 2] * iw, v2 = uv[i2 * 2 + 1] * ih;
            const du1 = u1 - u0, dv1 = v1 - v0, du2 = u2 - u0, dv2 = v2 - v0, det = du1 * dv2 - du2 * dv1;
            if (Math.abs(det) < 1e-9) continue;
            const dx1 = x1 - x0, dy1 = y1 - y0, dx2 = x2 - x0, dy2 = y2 - y0;
            const a = (dx1 * dv2 - dx2 * dv1) / det, c = (dx2 * du1 - dx1 * du2) / det;
            const b = (dy1 * dv2 - dy2 * dv1) / det, d = (dy2 * du1 - dy1 * du2) / det;
            const e = x0 - a * u0 - c * v0, f = y0 - b * u0 - d * v0;
            const g = grow(x0, y0, x1, y1, x2, y2, 1.0);
            // only the source pixels this triangle needs
            const su = Math.max(0, Math.floor(Math.min(u0, u1, u2)) - 3), sv = Math.max(0, Math.floor(Math.min(v0, v1, v2)) - 3);
            const eu = Math.min(iw, Math.ceil(Math.max(u0, u1, u2)) + 3), ev = Math.min(ih, Math.ceil(Math.max(v0, v1, v2)) + 3);
            if (eu <= su || ev <= sv) continue;
            ctx.save();
            ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(g[2], g[3]); ctx.lineTo(g[4], g[5]); ctx.closePath(); ctx.clip();
            ctx.setTransform(a, b, c, d, e, f);
            ctx.drawImage(img, su, sv, eu - su, ev - sv, su, sv, eu - su, ev - sv);
            ctx.restore();
          }
        } else {
          const bn = s.bone, r = (att.rotation || 0) * RAD, w = att.width, h = att.height;
          const B = [bn.a, bn.c, bn.b, bn.d, bn.worldX, bn.worldY];
          const sxa = att.scaleX || 1, sya = att.scaleY || 1;
          let A = [Math.cos(r) * sxa, Math.sin(r) * sxa, -Math.sin(r) * sya, Math.cos(r) * sya, att.x || 0, att.y || 0];
          { const W = window.WTUNE; if (W && s.data.name.indexOf('weapon') === 0) { const q = (W.lock ? 0 : (W.rot || 0)) * RAD, k = W.scale || 1; A[4] += W.slide || 0; A[5] += W.side || 0; A = mul([Math.cos(q) * k, Math.sin(q) * k, -Math.sin(q) * k, Math.cos(q) * k, 0, 0], A); } }   // owner's weapon tuner: turn about the grip, slide along the handle
          const I = [w / iw, 0, 0, -h / ih, -w / 2, h / 2];
          let M = mul(mul(mul(view, B), A), I);
          { const F = this.pieceAff(s.data.name.replace('weapon', 'arm')); if (F) M = mul(mul(view, F), mul(mul(B, A), I)); }   // a held weapon follows its arm picture
          ctx.save(); ctx.setTransform(M[0], M[1], M[2], M[3], M[4], M[5]); ctx.drawImage(img, 0, 0); ctx.restore();
        }
      }
    }
    _overlays(ctx, view, opts, wires) {
      if (opts.showMesh && wires.length) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.strokeStyle = 'rgba(255,214,90,0.7)'; ctx.lineWidth = opts.meshWidth || 1;
        for (const [P, tr] of wires) {
          ctx.beginPath();
          for (let i = 0; i < tr.length; i += 3) {
            const a = tr[i] * 2, b = tr[i + 1] * 2, c = tr[i + 2] * 2;
            ctx.moveTo(P[a], P[a + 1]); ctx.lineTo(P[b], P[b + 1]); ctx.lineTo(P[c], P[c + 1]); ctx.closePath();
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      if (opts.showBones) {
        ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
        const bw = opts.boneWidth || 3;
        for (const b of this.bones) {
          const L = b.data.length || 0; if (!b.parent) continue;
          const x0 = view[0] * b.worldX + view[2] * b.worldY + view[4], y0 = view[1] * b.worldX + view[3] * b.worldY + view[5];
          const tx = b.worldX + b.a * L, ty = b.worldY + b.c * L;
          const x1 = view[0] * tx + view[2] * ty + view[4], y1 = view[1] * tx + view[3] * ty + view[5];
          const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0), wdt = Math.min(len * 0.18, bw * 4);
          ctx.beginPath(); ctx.moveTo(x0, y0);
          ctx.lineTo(x0 + Math.cos(ang) * len * 0.2 - Math.sin(ang) * wdt, y0 + Math.sin(ang) * len * 0.2 + Math.cos(ang) * wdt);
          ctx.lineTo(x1, y1);
          ctx.lineTo(x0 + Math.cos(ang) * len * 0.2 + Math.sin(ang) * wdt, y0 + Math.sin(ang) * len * 0.2 - Math.cos(ang) * wdt);
          ctx.closePath();
          ctx.fillStyle = 'rgba(255,170,60,0.28)'; ctx.fill(); ctx.strokeStyle = '#ffb347'; ctx.lineWidth = Math.max(1, bw * 0.5); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x0, y0, bw + 1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }
  }

  // ---------------- GPU renderer (WebGL): one draw call per visible slot, mipmapped textures ----------------
  class GLRenderer {
    constructor(canvas) {
      const o = { alpha: true, premultipliedAlpha: true, antialias: true };
      const gl = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o);
      if (!gl) throw new Error('WebGL unavailable');
      this.gl = gl; this.canvas = canvas; this.tex = new Map();
      const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;attribute vec2 b;uniform vec2 r;varying vec2 v;void main(){v=b;gl_Position=vec4(a.x/r.x*2.0-1.0,1.0-a.y/r.y*2.0,0.0,1.0);}'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D s;uniform vec4 c;void main(){gl_FragColor=texture2D(s,v)*c;}'));
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.useProgram(p); this.p = p;
      this.la = gl.getAttribLocation(p, 'a'); this.lb = gl.getAttribLocation(p, 'b');
      this.ur = gl.getUniformLocation(p, 'r'); this.uc = gl.getUniformLocation(p, 'c');
      gl.uniform1i(gl.getUniformLocation(p, 's'), 0);
      this.vb = gl.createBuffer(); this.tb = gl.createBuffer(); this.ib = gl.createBuffer();
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    }
    texture(img) {
      let t = this.tex.get(img); if (t) return t;
      const gl = this.gl, pot = n => { let k = 1; while (k < n) k *= 2; return k; };
      const pw = pot(img.width), ph = pot(img.height); let src = img;
      if (pw !== img.width || ph !== img.height) { const c = document.createElement('canvas'); c.width = pw; c.height = ph; c.getContext('2d').drawImage(img, 0, 0); src = c; }
      const id = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, id);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      t = { id, su: img.width / pw, sv: img.height / ph }; this.tex.set(img, t); return t;
    }
    begin(W, H) {
      const gl = this.gl;
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(this.p); gl.uniform2f(this.ur, W, H);
    }
    _submit(tex, pos, uv, idx, color) {
      const gl = this.gl;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex.id);
      let r = 1, g = 1, b = 1;
      if (color && color.length === 7) { r = parseInt(color.slice(1, 3), 16) / 255; g = parseInt(color.slice(3, 5), 16) / 255; b = parseInt(color.slice(5, 7), 16) / 255; }
      const al = this.alpha === undefined ? 1 : this.alpha;
      gl.uniform4f(this.uc, r * al, g * al, b * al, al);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STREAM_DRAW);
      gl.enableVertexAttribArray(this.la); gl.vertexAttribPointer(this.la, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.tb); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STREAM_DRAW);
      gl.enableVertexAttribArray(this.lb); gl.vertexAttribPointer(this.lb, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STREAM_DRAW);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
    drawRig(rig, view) {
      const ord = rig.drawOrder || rig.slots.map((_, i) => i);
      for (const si of ord) {
        const s = rig.slots[si];
        if (!s.attachment || rig.hidden[s.data.name]) continue;
        const att = rig.getAttachment(s.data.name, s.attachment); if (!att) continue;
        const img = rig.images[att.path || s.attachment]; if (!img) continue;
        const tex = this.texture(img), color = rig.slotColors[s.data.name];
        if (att.type === 'mesh') {
          const wv = rig.meshWorld(att, s), n = wv.length / 2, pos = new Float32Array(n * 2), uv = new Float32Array(n * 2);
          for (let i = 0; i < n; i++) {
            const x = wv[i * 2], y = wv[i * 2 + 1];
            pos[i * 2] = view[0] * x + view[2] * y + view[4]; pos[i * 2 + 1] = view[1] * x + view[3] * y + view[5];
            uv[i * 2] = att.uvs[i * 2] * tex.su; uv[i * 2 + 1] = att.uvs[i * 2 + 1] * tex.sv;
          }
          this._submit(tex, pos, uv, new Uint16Array(att.triangles), color);
        } else {
          const bn = s.bone, r = (att.rotation || 0) * RAD, w = att.width, h = att.height, iw = img.width, ih = img.height;
          const B = [bn.a, bn.c, bn.b, bn.d, bn.worldX, bn.worldY];
          const sxa = att.scaleX || 1, sya = att.scaleY || 1;
          let A = [Math.cos(r) * sxa, Math.sin(r) * sxa, -Math.sin(r) * sya, Math.cos(r) * sya, att.x || 0, att.y || 0];
          { const W = window.WTUNE; if (W && s.data.name.indexOf('weapon') === 0) { const q = (W.lock ? 0 : (W.rot || 0)) * RAD, k = W.scale || 1; A[4] += W.slide || 0; A[5] += W.side || 0; A = mul([Math.cos(q) * k, Math.sin(q) * k, -Math.sin(q) * k, Math.cos(q) * k, 0, 0], A); } }   // owner's weapon tuner: turn about the grip, slide along the handle
          const M = mul(mul(mul(view, B), A), [w / iw, 0, 0, -h / ih, -w / 2, h / 2]);
          const pos = new Float32Array(8), corners = [[0, 0], [iw, 0], [iw, ih], [0, ih]];
          corners.forEach(([px, py], k) => { pos[k * 2] = M[0] * px + M[2] * py + M[4]; pos[k * 2 + 1] = M[1] * px + M[3] * py + M[5]; });
          const uv = new Float32Array([0, 0, tex.su, 0, tex.su, tex.sv, 0, tex.sv]);
          this._submit(tex, pos, uv, new Uint16Array([0, 1, 2, 0, 2, 3]), color);
        }
      }
    }
  }
  const api = { Rig, evalTimeline, GLRenderer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WolfRig = api;
})(typeof self !== 'undefined' ? self : this);
