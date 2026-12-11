/* ============ Beyin kesiti (koronal dilim) + Rolando yarığı ============ */
const SLICE = (() => {
  const E = (x, y, cx, cy, rx, ry) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2;
  const ccTop = x => 2.25 - 0.09 * x * x;
  const segD = (x, y, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - ax - vx * t, y - ay - vy * t); };
  function F(x, y) {
    const u = Math.abs(x);
    const main = E(u, y, 3.4, 1.05, u < 3.4 ? 3.42 : 3.4, 3.95), tmp = E(u, y, 4.6, -2.2, 2.1, 1.4), core = E(u, y, 0, -1.1, 2.6, 1.9);
    let f = Math.max(main, tmp, core);
    const ph = Math.atan2(y - 1.05, u - 3.4), ph2 = Math.atan2(y + 2.2, u - 4.6);
    const sul = Math.pow(Math.max(0, Math.cos(15 * ph + 0.9 * Math.sin(4 * ph) + 0.4)), 7) * (main >= tmp ? 1 : 0) + Math.pow(Math.max(0, Math.cos(9 * ph2 + 1.3)), 7) * (tmp > main ? 1 : 0);
    const near = 1 - smooth(0.04, 0.5, Math.max(main, tmp));
    f -= 0.5 * sul * near * (y > -3 || u > 2.6 ? 1 : 0) * smooth(0.4, 1.2, u);
    f -= 0.55 * gauss(segD(u, y, 7.2, -1.15, 4.35, -0.55), 0.16);
    if (u < 0.16 && y > ccTop(x)) f = -1;
    return f;
  }
  function depth(x, y) {
    const h = 0.02, f = F(x, y), gx = (F(x + h, y) - F(x - h, y)) / (2 * h), gy = (F(x, y + h) - F(x, y - h)) / (2 * h);
    let d = f / Math.max(0.05, Math.hypot(gx, gy));
    if (y > ccTop(x)) d = Math.min(d, Math.abs(x) - 0.16);
    return d;
  }
  // 1 boz madde (kabuk), 2 ak madde, 3 boz madde çekirdekleri, 4 nasırlı cisim, 5 beyin üçgeni, 6 karıncık (BOS)
  function region(x, y) {
    const u = Math.abs(x), ct = ccTop(x);
    if (u < 0.14 && y > -2.2 && y < 0.5) return 6;
    if (E(u, y, 0.95, 1.35, 0.78, 0.3) > 0 || E(u, y, 1.45, 1.12, 0.34, 0.2) > 0) return 6;
    if (E(u, y, 0.33, 0.82, 0.27, 0.2) > 0) return 5;
    if (u < 2.25 && y < ct && y > ct - 0.5) return 4;
    if (E(u, y, 1.3, -0.35, 0.95, 0.85) > 0 || E(u, y, 1.75, 1.3, 0.34, 0.38) > 0 || E(u, y, 2.75, 0.3, 0.55, 1.0) > 0 || E(u, y, 0.45, -2.2, 0.45, 0.4) > 0) return 3;
    return depth(x, y) < 0.6 ? 1 : 2;
  }
  const COL = { 1: [0.66, 0.54, 0.6], 2: [1, 0.97, 0.9], 3: [0.62, 0.5, 0.57], 4: [1, 0.9, 0.66], 5: [1, 0.82, 0.38], 6: [0.42, 0.78, 1] };
  function colorAt(x, y, r) {
    let c = COL[r];
    if (r === 1) { const d = clamp(depth(x, y) / 0.6, 0, 1); c = [lerp(0.56, 0.7, d), lerp(0.42, 0.57, d), lerp(0.48, 0.62, d)]; }
    if (r === 2) { const n = noise3(x * 1.3, y * 1.3, 2) * 0.03; c = [c[0] + n, c[1] + n, c[2] + n]; }
    return c;
  }
  function buildSlab(T = 0.9, step = 0.055) {
    const g = new Geo(), X0 = -7.3, X1 = 7.3, Y0 = -3.9, Y1 = 5.3, nx = Math.ceil((X1 - X0) / step), ny = Math.ceil((Y1 - Y0) / step);
    const val = new Float32Array((nx + 1) * (ny + 1));
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) val[j * (nx + 1) + i] = F(X0 + i * step, Y0 + j * step);
    const P = (i, j) => [X0 + i * step, Y0 + j * step], V = (i, j) => val[j * (nx + 1) + i];
    const lerpP = (a, b, va, vb) => { const t = va / (va - vb); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; };
    const face = (poly, z, nz) => {
      const ids = poly.map(p => { const r = region(p[0], p[1]); return g.add([p[0], p[1], z], [0, 0, nz], [...colorAt(p[0], p[1], r), 0], r); });
      for (let k = 1; k < ids.length - 1; k++) nz > 0 ? g.idx.push(ids[0], ids[k], ids[k + 1]) : g.idx.push(ids[0], ids[k + 1], ids[k]);
    };
    const side = (a, b) => {
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, h = 0.02, gx = (F(mx + h, my) - F(mx - h, my)), gy = (F(mx, my + h) - F(mx, my - h)), L = Math.hypot(gx, gy) || 1, n = [-gx / L, -gy / L, 0];
      const cA = noise3(a[0] * 0.9, a[1] * 0.9, 5) * 0.08, col = [0.86 + cA, 0.5 + cA, 0.5 + cA, 0];
      const i0 = g.add([a[0], a[1], T / 2], n, col, 1), i1 = g.add([b[0], b[1], T / 2], n, col, 1), i2 = g.add([b[0], b[1], -T / 2], n, col, 1), i3 = g.add([a[0], a[1], -T / 2], n, col, 1);
      // yönü normal ile uyumlu seç
      const ex = b[0] - a[0], ey = b[1] - a[1], cr = ex * n[1] - ey * n[0];
      if (cr < 0) g.idx.push(i0, i1, i2, i0, i2, i3); else g.idx.push(i0, i2, i1, i0, i3, i2);
    };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = C.map(([a, b]) => V(a, b)), p = C.map(([a, b]) => P(a, b));
      if (v.every(x => x <= 0)) continue;
      const poly = [], cuts = [];
      for (let k = 0; k < 4; k++) {
        const k2 = (k + 1) % 4;
        if (v[k] > 0) poly.push(p[k]);
        if ((v[k] > 0) !== (v[k2] > 0)) { const q = lerpP(p[k], p[k2], v[k], v[k2]); poly.push(q); cuts.push(q); }
      }
      face(poly, T / 2, 1); face(poly, -T / 2, -1);
      if (cuts.length === 2) side(cuts[0], cuts[1]);
      else if (cuts.length === 4) { side(cuts[0], cuts[1]); side(cuts[2], cuts[3]); }
    }
    return g.finish();
  }
  // Rolando yarığı ve boyuna yarık çizgileri (beyin koordinatlarında)
  function rolandoPath(s) {
    return t => { const y = lerp(0.95, -0.09, t), z = centralZ(y), x = Math.sqrt(Math.max(0.0004, 1 - y * y - z * z)); return bsurfB([s * x, y, z], 0.2); };
  }
  function boyunaPath() {
    return t => { const z = lerp(0.93, -0.95, t), y = Math.sqrt(Math.max(0, 1 - z * z)) * 0.995, d = [0, y, z], b = cerebrumBase(d), k = 1 - 0.21 * smooth(-0.55, 0.25, d[1]); return [0, b[1] * k + 0.15, b[2] * k]; };
  }
  function bsurfB(d, off) { d = v3.norm(d); return v3.add(cerebrumBase(d), v3.mul(d, off)); }
  return { buildSlab, region, rolandoPath, boyunaPath };
})();

function addSliceToBrain(BR) {
  const root = BR.S.root;
  const slab = mkNode(root, 'kesit', SLICE.buildSlab(), { base: [1, 1, 1], vc: 1, spec: 0.12, shin: 20, rim: 0.25, rimCol: [1, 0.9, 0.9], side: 'double' }, { id: 'kesit' });
  slab.visible = false; slab.pos = [0, 0, 0.1]; BR.N.kesit = slab;
  const rol = Geo.merge([1, -1].map(s => Geo.tube({ path: SLICE.rolandoPath(s), r: 0.16, nSeg: 60, nRad: 8, color: [1, 0.78, 0.2] })));
  BR.N.rolando = mkNode(root, 'rolando', rol.finish(), { base: [1, 1, 1], vc: 1, emis: [0.55, 0.32, 0.02], rim: 1, rimCol: [1, 0.9, 0.5] }, { id: 'rolando' });
  BR.N.boyuna = mkNode(root, 'boyuna', Geo.tube({ path: SLICE.boyunaPath(), r: 0.16, nSeg: 60, nRad: 8, color: [0.4, 0.85, 1] }).finish(), { base: [1, 1, 1], vc: 1, emis: [0.05, 0.3, 0.5], rim: 1, rimCol: [0.6, 0.95, 1] }, { id: 'boyuna' });
  BR.N.rolando.visible = BR.N.boyuna.visible = false;
}
