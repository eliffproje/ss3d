/* ============ Homunculus sahnesi ============ */
function buildHomScene() {
  const S = new Scene(), root = S.root, N = {}, parts = [];
  const skin = { base: [0.98, 0.74, 0.62], rim: 0.55, rimCol: [1, 0.85, 0.75], spec: 0.3, shin: 30, vc: 0, emis: [0.04, 0.02, 0.02] };
  const M = (o) => Object.assign({}, skin, o);
  const grp = (name, parent, pos) => { const g = new Node(name); g.pos = pos; (parent || root).add(g); return g; };
  const mesh = (parent, name, geo, mat, pickId) => mkNode(parent, name, geo.finish ? geo.finish() : geo, M(mat || {}), pickId ? { id: pickId } : null);
  const ell = (rx, ry, rz, p, rot) => { const g = Geo.ellipsoid(rx, ry, rz, 26, 18); return (p || rot) ? g.xf(p || [0, 0, 0], rot || [0, 0, 0]) : g; };
  const tube = (pts, r) => Geo.tube({ path: spline(pts), r, nSeg: 18, nRad: 12, color: [1, 1, 1] });
  // kaide
  mkNode(root, 'base', ell(11, 0.7, 11).finish(), { base: [0.3, 0.6, 1], alpha: 0.55, rim: 1, rimCol: [0.6, 0.9, 1], fres: 0.4, vc: 0, emis: [0.05, 0.15, 0.35] }, null).pos = [0, -2.6, 0];
  // gövde
  const torso = grp('torsoG', root, [0, 22, 0]);
  mesh(torso, 'torso', Geo.merge([ell(5.2, 7.4, 3.4, [0, 2, 0]), ell(4.8, 3, 3.2, [0, -5.5, 0])]), {}, 'trunk');
  parts.push({ n: torso, sens: [0.72, 0.85, 0.72], motor: [0.75, 0.85, 0.75] });
  mesh(root, 'neck', tube([[0, 30.2, -0.2], [0, 32.8, 0]], 1.3), {}, 'trunk');
  // baş
  const head = grp('headG', root, [0, 35.6, 0]);
  mesh(head, 'head', ell(3.6, 4.2, 3.8), {}, 'face');
  mkNode(head, 'hair', ell(3.75, 2.6, 3.9, [0, 1.9, -0.4]).finish(), { base: [0.32, 0.2, 0.14], rim: 0.3, spec: 0.2, vc: 0 }, null);
  parts.push({ n: head, sens: [1.25, 1.2, 1.25], motor: [1.2, 1.15, 1.2] });
  const part = (name, parent, pos, build, sens, motor, pickId, mat) => { const g = grp(name + 'G', parent, pos); mesh(g, name, build(), mat, pickId); parts.push({ n: g, sens: [sens, sens, sens], motor: [motor, motor, motor] }); return g; };
  for (const s of [-1, 1]) {
    part('ear' + s, head, [s * 3.6, 0, -0.3], () => ell(0.45, 1.15, 0.8), 1.7, 1.2, 'ear');
    const eye = part('eye' + s, head, [s * 1.3, 0.6, 3.25], () => ell(0.6, 0.6, 0.4), 1.7, 1.5, 'face', { base: [1, 1, 1], rim: 0.2 });
    mkNode(eye, 'iris' + s, ell(0.33, 0.33, 0.2, [0, 0, 0.32]).finish(), { base: [0.15, 0.35, 0.55], vc: 0, spec: 0.8 }, null);
  }
  part('nose', head, [0, -0.3, 3.7], () => ell(0.45, 0.75, 0.6), 2, 1.4, 'face');
  part('lips', head, [0, -1.9, 3.35], () => Geo.merge([ell(1.15, 0.33, 0.5, [0, 0.25, 0]), ell(1.05, 0.38, 0.5, [0, -0.32, 0])]), 3.2, 2.6, 'lips', { base: [0.88, 0.3, 0.35] });
  part('tongue', head, [0, -2.2, 3.4], () => ell(0.6, 0.22, 0.75, [0, -0.1, 0.4]), 2.6, 3.2, 'tongue', { base: [0.95, 0.45, 0.5] });
  // kollar ve eller
  for (const s of [-1, 1]) {
    mesh(root, 'arm' + s, Geo.merge([tube([[s * 5.4, 29.4, 0], [s * 7.2, 26, 0.3], [s * 8.2, 23, 0.6]], 1), tube([[s * 8.2, 23, 0.6], [s * 9, 20, 1.1], [s * 9.6, 17.3, 1.6]], 0.82)]), {}, 'arm');
    const hand = grp('handG' + s, root, [s * 9.6, 17, 1.6]);
    const fingers = [[-0.62, 1.7], [-0.2, 1.95], [0.22, 1.85], [0.62, 1.5]].map(([x, L]) => tube([[s * x, -2.4, 0], [s * x * 1.15, -2.4 - L * 0.55, 0.15], [s * x * 1.2, -2.4 - L, 0.3]], 0.24));
    mesh(hand, 'hand' + s, Geo.merge([ell(0.95, 1.4, 0.45, [0, -1.3, 0]), ...fingers, tube([[-s * 0.8, -0.9, 0.1], [-s * 1.4, -1.8, 0.5], [-s * 1.6, -2.6, 0.7]], 0.28)]), {}, 'hand');
    parts.push({ n: hand, sens: [3.3, 3.3, 3.3], motor: [4, 4, 4] });
    // bacaklar ve ayaklar
    mesh(root, 'leg' + s, Geo.merge([tube([[s * 2.4, 16, 0], [s * 2.6, 12, 0.3], [s * 2.6, 8.4, 0.6]], 1.4), tube([[s * 2.6, 8.4, 0.6], [s * 2.6, 5, 0.3], [s * 2.6, 1.4, 0]], 1.05)]), {}, 'leg');
    const foot = grp('footG' + s, root, [s * 2.6, 1.2, 0]);
    mesh(foot, 'foot' + s, Geo.merge([ell(0.95, 0.6, 2.1, [0, -0.6, 1]), ...[-0.5, 0, 0.5].map(x => ell(0.28, 0.25, 0.3, [x, -0.7, 3.05]))]), {}, 'foot');
    parts.push({ n: foot, sens: [2.2, 2.2, 2.2], motor: [1.8, 1.8, 1.8] });
  }
  for (const p of parts) p.cur = [1, 1, 1];
  const st = { mode: 'normal' };
  const update = (dt, time) => {
    tick(root, dt);
    const k = 1 - Math.exp(-dt * 3.2);
    for (const p of parts) {
      const tg = st.mode === 'normal' ? [1, 1, 1] : p[st.mode];
      for (let i = 0; i < 3; i++) p.cur[i] += (tg[i] - p.cur[i]) * k;
      p.n.scl = p.cur.slice();
    }
    // eller yere değmesin: büyüdükçe öne doğru kaldır
    for (const p of parts) if (p.n.name.startsWith('handG')) { const g = p.cur[0] - 1; p.n.rot = [-0.35 * g / 3, 0, 0]; }
  };
  return {
    S, N, st, update, focus: ids => applyFocus(root, ids),
    pins: [
      { id: 'hand', at: [9.6, 12, 2], text: 'El' }, { id: 'lips', at: [0, 33.4, 4.6], text: 'Dudaklar' },
      { id: 'foot', at: [2.6, 0, 3], text: 'Ayak' }, { id: 'trunk', at: [0, 24, 3.6], text: 'Gövde' },
    ],
    cam: { target: [0, 21, 0], dist: 84, yaw: 0.35, pitch: 0.08 }, camMin: 25, camMax: 150,
  };
}

/* ============ "Bu bölge çalışmasaydı?" paneli ============ */
const SimLesion = {
  st: { off: { vis: false, aud: false, mot: false, bal: false, vit: false }, t: 0, ecg: hist(220, 0), notes: [], sway: 0 },
  reset() { const o = this.st.off; for (const k in o) o[k] = false; },
  step(dt) {
    const s = this.st; s.t += dt;
    const x = (s.t * 1.15) % 1; let e = 0;
    if (!s.off.vit) e = 0.12 * gauss(x - 0.15, 0.04) - 0.15 * gauss(x - 0.3, 0.012) + 1.0 * gauss(x - 0.33, 0.014) - 0.3 * gauss(x - 0.36, 0.014) + 0.25 * gauss(x - 0.6, 0.06);
    else e = (Math.random() - 0.5) * 0.02;
    push(s.ecg, e);
    if (Math.random() < dt * 2.2) s.notes.push({ t: 0, y: Math.random() });
    for (const n of s.notes) n.t += dt * 0.35; s.notes = s.notes.filter(n => n.t < 1);
    s.sway += ((s.off.bal ? 1 : 0) - s.sway) * (1 - Math.exp(-dt * 2));
  },
  draw(ctx, w, h) {
    const s = this.st, o = s.off;
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a6ef0'); g.addColorStop(1, '#0b2a7a'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, h * 0.66, w, h * 0.34);
    const cx = w * 0.46, base = h * 0.66, H = Math.min(h * 0.42, w * 0.55);
    // radyo
    const rx = w * 0.86, ry = base - 34;
    ctx.fillStyle = '#ff6b6b'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, rx - 32, ry - 24, 64, 44, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd9d9'; ctx.beginPath(); ctx.arc(rx - 10, ry - 2, 11, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; rr(ctx, rx + 6, ry - 12, 18, 6, 3); ctx.fill(); rr(ctx, rx + 6, ry, 18, 6, 3); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(rx + 20, ry - 24); ctx.lineTo(rx + 30, ry - 48); ctx.stroke();
    // notalar kulağa doğru
    const earX = cx + H * 0.1, earY = base - H * 0.86;
    for (const n of s.notes) {
      const t = n.t, px = lerp(rx - 20, earX + 8, t), py = lerp(ry - 30, earY, t) - Math.sin(t * Math.PI) * 40 * (0.5 + n.y);
      if (o.aud && t > 0.82) continue;
      ctx.fillStyle = `rgba(255,220,80,${t < 0.85 ? 1 : (1 - t) * 6})`; ctx.beginPath(); ctx.ellipse(px, py, 7, 5, -0.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + 6, py); ctx.lineTo(px + 6, py - 20); ctx.lineTo(px + 14, py - 15); ctx.stroke();
    }
    // kişi
    const sway = s.sway * (0.22 * Math.sin(s.t * 2.1) + 0.08 * Math.sin(s.t * 5.3)), pale = o.vit;
    const sk = pale ? '#c9c4cf' : '#f7c3a0';
    ctx.save(); ctx.translate(cx, base); ctx.rotate(sway); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,30,.25)'; ctx.beginPath(); ctx.ellipse(0, 4, H * 0.2, 9, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#1b2e6b'; ctx.lineWidth = H * 0.075; ctx.beginPath(); ctx.moveTo(-H * 0.06, 0); ctx.lineTo(-H * 0.05, -H * 0.36); ctx.moveTo(H * 0.06, 0); ctx.lineTo(H * 0.05, -H * 0.36); ctx.stroke();
    ctx.fillStyle = pale ? '#8f97b5' : '#ffc83d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; rr(ctx, -H * 0.13, -H * 0.74, H * 0.26, H * 0.42, H * 0.08); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = sk; ctx.lineWidth = H * 0.055;
    ctx.beginPath(); ctx.moveTo(-H * 0.12, -H * 0.68); ctx.quadraticCurveTo(-H * 0.2, -H * 0.5, -H * 0.18, -H * 0.36); ctx.stroke();
    const wave = o.mot ? 0 : Math.sin(s.t * 5) * 0.5;
    ctx.save(); ctx.translate(H * 0.12, -H * 0.68); ctx.rotate(o.mot ? 0.15 : -2.3 + wave); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, H * 0.3); ctx.stroke(); ctx.restore();
    ctx.fillStyle = sk; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -H * 0.86, H * 0.12, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5b3524'; ctx.beginPath(); ctx.arc(0, -H * 0.89, H * 0.12, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    ctx.fillStyle = '#1b1b2a';
    if (o.vis) { ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 3; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * H * 0.04 - 4, -H * 0.86 - 4); ctx.lineTo(sg * H * 0.04 + 4, -H * 0.86 + 4); ctx.moveTo(sg * H * 0.04 + 4, -H * 0.86 - 4); ctx.lineTo(sg * H * 0.04 - 4, -H * 0.86 + 4); ctx.stroke(); } }
    else for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(sg * H * 0.04, -H * 0.86, H * 0.015, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = '#1b1b2a'; ctx.lineWidth = 2.5; ctx.beginPath(); if (o.mot) { ctx.moveTo(-H * 0.03, -H * 0.81); ctx.lineTo(H * 0.03, -H * 0.81); } else ctx.arc(0, -H * 0.83, H * 0.035, 0.3, Math.PI - 0.3); ctx.stroke();
    // kulak
    ctx.fillStyle = o.aud ? '#9aa3bf' : sk; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(H * 0.115, -H * 0.86, H * 0.025, H * 0.04, 0, 0, TAU); ctx.fill(); ctx.stroke();
    if (s.sway > 0.3) { ctx.strokeStyle = `rgba(255,255,255,${s.sway})`; ctx.lineWidth = 3; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(Math.cos(s.t * 4 + i * 2.1) * H * 0.12, -H * 1.05 + Math.sin(s.t * 4 + i * 2.1) * 6, 6, 0, TAU * 0.75); ctx.stroke(); } }
    ctx.restore();
    // düşünce/görüş balonu
    const bx = cx - H * 0.62, by = base - H * 1.18, bw = H * 0.62, bh = H * 0.42;
    ctx.fillStyle = '#fff'; rr(ctx, bx, by, bw, bh, 18); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + bw * 0.85, by + bh + 12, 8, 0, TAU); ctx.arc(bx + bw * 0.98, by + bh + 28, 5, 0, TAU); ctx.fill();
    ctx.save(); rr(ctx, bx + 8, by + 8, bw - 16, bh - 16, 12); ctx.clip();
    if (o.vis) { ctx.fillStyle = '#0b0b14'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = '#5a6280'; ctx.font = `800 ${bh * 0.45}px 'Baloo 2', sans-serif`; ctx.textAlign = 'center'; ctx.fillText('?', bx + bw / 2, by + bh * 0.66); }
    else {
      const sky = ctx.createLinearGradient(0, by, 0, by + bh); sky.addColorStop(0, '#8fd8ff'); sky.addColorStop(1, '#d9f4ff'); ctx.fillStyle = sky; ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(bx + bw * 0.78, by + bh * 0.3, bh * 0.14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#4fcf7a'; ctx.fillRect(bx, by + bh * 0.75, bw, bh * 0.3);
      ctx.fillStyle = '#7b4a2a'; ctx.fillRect(bx + bw * 0.28, by + bh * 0.45, bw * 0.06, bh * 0.32); ctx.fillStyle = '#2fae5c'; ctx.beginPath(); ctx.arc(bx + bw * 0.31, by + bh * 0.4, bh * 0.2, 0, TAU); ctx.fill();
    }
    ctx.restore();
    // konuşma balonu
    const sx = cx + H * 0.2, sy = base - H * 1.2;
    ctx.fillStyle = '#fff'; rr(ctx, sx, sy, H * 0.55, H * 0.2, 16); ctx.fill(); ctx.beginPath(); ctx.moveTo(sx + 14, sy + H * 0.2 - 2); ctx.lineTo(sx + 4, sy + H * 0.2 + 16); ctx.lineTo(sx + 32, sy + H * 0.2 - 2); ctx.fill();
    ctx.fillStyle = '#0b2d82'; ctx.font = `900 ${Math.round(H * 0.085)}px Nunito, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(o.mot ? '. . .' : 'Merhaba!', sx + H * 0.275, sy + H * 0.13);
    // EKG
    const gx = 22, gy = h - 92, gw = w - 44, gh = 60;
    ctx.fillStyle = o.vit ? `rgba(160,20,30,${0.55 + 0.2 * Math.sin(s.t * 6)})` : 'rgba(6,21,66,.6)'; rr(ctx, gx - 8, gy - 12, gw + 16, gh + 24, 16); ctx.fill();
    drawIcon(ctx, 'heart', gx + 22, gy + gh / 2, 18, o.vit ? '#6b6f80' : '#ff5d73');
    trace2d(ctx, s.ecg, gx + 52, gy, gw - 60, gh, o.vit ? '#ff8a8a' : '#5fff9f', 3, -0.4, 1.1);
  },
};
