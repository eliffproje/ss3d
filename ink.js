/* ============ Akıllı kalem: çizim, şekil, metin, çıkartma, tahta, perde, spot ============ */
const INK = (() => {
  const LS = 'sinir3d-v3';
  let DB = { pages: {} };
  try { const raw = localStorage.getItem(LS); if (raw) DB = JSON.parse(raw) || DB; if (!DB.pages) DB.pages = {}; } catch (e) { }
  let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(LS, JSON.stringify(DB)); } catch (e) { } }, 400); };
  const st = { tool: 'mouse', col: '#ffd23f', w: 1, shape: 'line', board: false, key: null, slide: null, cur: null, hist: {} };
  const COLS = ['#ffffff', '#ffd23f', '#ff4d5e', '#3ddc84', '#3ec9ff', '#b07cff', '#ff9a3d', '#10204a'];
  const WIDTHS = [3, 6, 11];
  const stage = () => document.getElementById('stage');
  const cv = document.getElementById('ink'), cx = cv.getContext('2d');
  const page = () => { const k = (st.board ? 'b:' : '') + st.key; return DB.pages[k] || (DB.pages[k] = { s: [], t: [] }); };
  const H = () => { const k = (st.board ? 'b:' : '') + st.key; return st.hist[k] || (st.hist[k] = { u: [], r: [] }); };
  const snap = () => JSON.stringify({ s: page().s, t: page().t, k: page().k });
  const commit = (before) => { const h = H(); h.u.push(before); if (h.u.length > 60) h.u.shift(); h.r.length = 0; save(); };
  const restore = (j) => { const o = JSON.parse(j), p = page(); p.s = o.s || []; p.t = o.t || []; if (o.k) p.k = o.k; renderAll(); save(); };

  /* ---- tuval boyutu ve çizim ---- */
  function size() { const r = stage().getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); const W = Math.round(r.width * d), Hh = Math.round(r.height * d); if (cv.width !== W || cv.height !== Hh) { cv.width = W; cv.height = Hh; } return [r.width, r.height, d]; }
  function drawStroke(s, w, h) {
    const k = h / 900, lw = s.w * k; cx.save();
    cx.strokeStyle = s.col; cx.fillStyle = s.col; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.lineWidth = lw;
    if (s.type === 'hl') { cx.globalAlpha = 0.38; cx.lineWidth = lw * 4; cx.lineCap = 'butt'; }
    const P = s.pts.map(p => [p[0] * w, p[1] * h]);
    if (s.type === 'pen' || s.type === 'hl') {
      cx.beginPath(); cx.moveTo(P[0][0], P[0][1]);
      if (P.length < 3) { for (const p of P) cx.lineTo(p[0] + 0.01, p[1]); }
      else { for (let i = 1; i < P.length - 1; i++) { const mx = (P[i][0] + P[i + 1][0]) / 2, my = (P[i][1] + P[i + 1][1]) / 2; cx.quadraticCurveTo(P[i][0], P[i][1], mx, my); } cx.lineTo(P[P.length - 1][0], P[P.length - 1][1]); }
      cx.stroke();
    } else {
      const [a, b] = [P[0], P[P.length - 1]];
      cx.beginPath();
      if (s.type === 'line' || s.type === 'arrow') { cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.stroke(); if (s.type === 'arrow') { const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = Math.max(14, lw * 4.5); cx.beginPath(); cx.moveTo(b[0], b[1]); cx.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); cx.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); cx.closePath(); cx.fill(); } }
      else if (s.type === 'rect') { cx.strokeRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); }
      else if (s.type === 'ellipse') { cx.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2 + 0.5, Math.abs(b[1] - a[1]) / 2 + 0.5, 0, 0, TAU); cx.stroke(); }
    }
    cx.restore();
  }
  function redraw() { const [w, h, d] = size(); cx.setTransform(d, 0, 0, d, 0, 0); cx.clearRect(0, 0, w, h); for (const s of page().s) drawStroke(s, w, h); if (st.cur) drawStroke(st.cur, w, h); }

  /* ---- işaretçi olayları ---- */
  const norm = e => { const r = stage().getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  let before = null;
  cv.addEventListener('pointerdown', e => {
    if (st.tool === 'mouse') return; e.preventDefault(); cv.setPointerCapture(e.pointerId); const p = norm(e);
    if (st.tool === 'text') { addText(p); return; }
    before = snap();
    if (st.tool === 'erase') { eraseAt(p); return; }
    const type = st.tool === 'shape' ? st.shape : st.tool;
    st.cur = { type, col: st.col, w: WIDTHS[st.w], pts: [p] };
    redraw();
  });
  cv.addEventListener('pointermove', e => {
    if (st.tool === 'erase' && e.buttons) { eraseAt(norm(e)); return; }
    if (!st.cur) return; const p = norm(e);
    if (st.cur.type === 'pen' || st.cur.type === 'hl') { const q = st.cur.pts[st.cur.pts.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.0012) st.cur.pts.push(p); }
    else st.cur.pts = [st.cur.pts[0], p];
    redraw();
  });
  const up = () => {
    if (st.tool === 'erase' && before) { if (before !== snap()) commit(before); before = null; return; }
    if (!st.cur) return; const s = st.cur; st.cur = null;
    if (s.pts.length > 1 || s.type === 'pen' || s.type === 'hl') { s.pts = s.pts.map(p => [+p[0].toFixed(4), +p[1].toFixed(4)]); page().s.push(s); commit(before); }
    before = null; redraw();
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function eraseAt(p) {
    const r = stage().getBoundingClientRect(), R = 18 / r.width, Ry = 18 / r.height, ps = page().s;
    const hit = s => { const P = s.type === 'pen' || s.type === 'hl' ? s.pts : seg(s.pts); return P.some(q => Math.abs(q[0] - p[0]) < R && Math.abs(q[1] - p[1]) < Ry); };
    const n = ps.length; page().s = ps.filter(s => !hit(s)); if (page().s.length !== n) redraw();
  }
  const seg = pts => { const [a, b] = [pts[0], pts[pts.length - 1]], o = []; for (let i = 0; i <= 24; i++) o.push([lerp(a[0], b[0], i / 24), lerp(a[1], b[1], i / 24)]); o.push([a[0], b[1]], [b[0], a[1]]); return o; };

  /* ---- metin kutuları ---- */
  const tbox = document.getElementById('texts');
  function addText(p) {
    const b = snap(); const t = { x: p[0], y: p[1], txt: '', col: st.col, sz: [22, 30, 42][st.w] };
    page().t.push(t); commit(b); renderTexts(); const el = tbox.lastElementChild; el && el.querySelector('.tx').focus();
    setTool('mouse');
  }
  function renderTexts() {
    tbox.innerHTML = '';
    page().t.forEach((t, i) => {
      const d = document.createElement('div'); d.className = 'tbox'; d.style.cssText = `left:${t.x * 100}%;top:${t.y * 100}%;color:${t.col};font-size:${t.sz}px`;
      d.innerHTML = `<span class="tg" title="Taşı"></span><div class="tx" contenteditable="true" spellcheck="false"></div><button class="tdel" type="button" aria-label="Metni sil">×</button>`;
      const tx = d.querySelector('.tx'); tx.textContent = t.txt;
      tx.addEventListener('input', () => { t.txt = tx.textContent; save(); });
      tx.addEventListener('blur', () => { if (!t.txt.trim()) { const b = snap(); page().t.splice(page().t.indexOf(t), 1); commit(b); renderTexts(); } });
      d.querySelector('.tdel').addEventListener('click', () => { const b = snap(); page().t.splice(page().t.indexOf(t), 1); commit(b); renderTexts(); });
      dragger(d.querySelector('.tg'), d, (x, y) => { t.x = x; t.y = y; save(); });
      tbox.appendChild(d);
    });
  }
  function dragger(handle, el, done) {
    let dr = null;
    handle.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); handle.setPointerCapture(e.pointerId); const r = el.getBoundingClientRect(), R2 = stage().getBoundingClientRect(); dr = { dx: e.clientX - r.left, dy: e.clientY - r.top, R2 }; el.classList.add('drag'); });
    handle.addEventListener('pointermove', e => { if (!dr) return; const x = (e.clientX - dr.dx - dr.R2.left) / dr.R2.width, y = (e.clientY - dr.dy - dr.R2.top) / dr.R2.height; el.style.left = x * 100 + '%'; el.style.top = y * 100 + '%'; dr.x = x; dr.y = y; });
    const end = () => { if (dr && dr.x != null) done(dr.x, dr.y); dr = null; el.classList.remove('drag'); };
    handle.addEventListener('pointerup', end); handle.addEventListener('pointercancel', end);
  }

  /* ---- çıkartmalar ---- */
  const sbox = document.getElementById('stk');
  function stickers() { const p = DB.pages[st.key] || (DB.pages[st.key] = { s: [], t: [] }); if (!p.k) p.k = (st.slide.stk || []).map(([id, x, y, sz, rot]) => ({ id, x: x / 100, y: y / 100, sz, rot })); return p.k; }
  function renderStickers(anim) {
    sbox.innerHTML = '';
    stickers().forEach((k, i) => {
      const d = document.createElement('div'); d.className = 'sticker' + (anim ? ' pop' : ''); d.innerHTML = stickerSVG(k.id) + '<button class="sdel" type="button" aria-label="Çıkartmayı sil">×</button>';
      d.style.cssText = `left:${k.x * 100}%;top:${k.y * 100}%;--s:${k.sz}px;--r:${k.rot}deg;animation-delay:${0.15 + i * 0.1}s`;
      dragger(d, d, (x, y) => { k.x = x; k.y = y; save(); });
      d.querySelector('.sdel').addEventListener('pointerdown', e => e.stopPropagation());
      d.querySelector('.sdel').addEventListener('click', e => { e.stopPropagation(); stickers().splice(stickers().indexOf(k), 1); save(); renderStickers(false); });
      d.addEventListener('wheel', e => { e.preventDefault(); k.sz = clamp(k.sz * (e.deltaY < 0 ? 1.1 : 0.9), 36, 320); d.style.setProperty('--s', k.sz + 'px'); save(); }, { passive: false });
      sbox.appendChild(d);
    });
  }
  function addSticker(id) { stickers().push({ id, x: 0.42 + Math.random() * 0.1, y: 0.38 + Math.random() * 0.1, sz: 110, rot: Math.round(Math.random() * 20 - 10) }); save(); renderStickers(false); sbox.lastElementChild.classList.add('pop'); }

  /* ---- başlık düzenleme ---- */
  const title = document.getElementById('title');
  title.addEventListener('dblclick', () => { title.contentEditable = 'true'; title.focus(); document.getSelection().selectAllChildren(title); });
  title.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); title.blur(); } });
  title.addEventListener('blur', () => { title.contentEditable = 'false'; const p = DB.pages[st.key] || (DB.pages[st.key] = { s: [], t: [] }); const v = title.textContent.trim(); p.title = v && v !== st.slide.title ? v : undefined; if (!v) title.textContent = st.slide.title; save(); });

  /* ---- araç çubuğu ---- */
  const bar = document.getElementById('pen');
  const I = {
    mouse: '<path d="M5 3l13 7-6 1.5L9.5 18z" fill="currentColor"/>',
    pen: '<path d="M4 20l3.5-1L19 7.5 16.5 5 5 16.5z" fill="currentColor"/><path d="M15 6.5l2.5 2.5" stroke="#0b2d82" stroke-width="1.4"/>',
    hl: '<path d="M7 14l7-10 5 4-7 10z" fill="currentColor"/><path d="M6 15l4 3-2 2H4z" fill="currentColor" opacity=".7"/>',
    erase: '<path d="M4 15l8-9 8 7-6 7H8z" fill="currentColor"/><path d="M8 20h12" stroke="currentColor" stroke-width="2"/>',
    shape: '<rect x="3" y="11" width="9" height="9" rx="1.5" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="16" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    text: '<path d="M5 5h14M12 5v14M9 19h6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    undo: '<path d="M9 7L4 11l5 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 11H14a6 6 0 010 12h-3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" transform="translate(0 -4)"/>',
    redo: '<path d="M15 7l5 4-5 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M19.5 11H10a6 6 0 000 12h3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" transform="translate(0 -4)"/>',
    clear: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
    board: '<rect x="3" y="4" width="18" height="13" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 21l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    curtain: '<path d="M3 3h18" stroke="currentColor" stroke-width="2.4"/><path d="M5 4c0 6 1 10 4 16M19 4c0 6-1 10-4 16M5 4h14v9H5z" fill="currentColor" opacity=".9"/>',
    spot: '<circle cx="12" cy="12" r="5" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    sticker: '<path d="M4 4h16v10l-6 6H4z" fill="currentColor"/><path d="M14 20v-6h6" fill="none" stroke="#0b2d82" stroke-width="1.6"/>',
    grip: '<circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/>',
    fold: '<path d="M8 10l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const B = [
    ['mouse', 'Fare: 3B modeli döndür, tıkla (Esc)'], ['pen', 'Kalem (P)'], ['hl', 'Fosforlu kalem (H)'], ['erase', 'Silgi (E)'], ['shape', 'Şekiller'], ['text', 'Metin (T)'],
    '|', ['col', 'Renk'], ['w', 'Kalınlık'], '|', ['undo', 'Geri al (Ctrl+Z)'], ['redo', 'Yinele (Ctrl+Y)'], ['clear', 'Bu sayfayı temizle'], '|', ['board', 'Beyaz tahta'], ['curtain', 'Perde'], ['spot', 'Spot ışığı'], ['sticker', 'Çıkartma ekle'],
  ];
  bar.innerHTML = `<div class="pgrip" title="Taşı">${svg('grip')}</div><button class="pb pfold" type="button" data-k="fold" title="Küçült">${svg('fold')}</button><div class="pbody">` + B.map(b => b === '|' ? '<i class="psep"></i>' :
    b[0] === 'col' ? `<button class="pb pcol" type="button" data-k="col" title="${b[1]}" aria-label="${b[1]}"><span></span></button>` :
      b[0] === 'w' ? `<button class="pb pw" type="button" data-k="w" title="${b[1]}" aria-label="${b[1]}"><span></span></button>` :
        `<button class="pb" type="button" data-k="${b[0]}" title="${b[1]}" aria-label="${b[1]}">${svg(b[0])}</button>`).join('') + '</div>';
  if (innerWidth < 820) bar.classList.add('folded');
  const pop = document.getElementById('penpop');
  function showPop(kind, btn) {
    if (pop.dataset.k === kind && !pop.hidden) { pop.hidden = true; return; }
    pop.dataset.k = kind;
    if (kind === 'col') pop.innerHTML = COLS.map(c => `<button type="button" class="sw${c === st.col ? ' on' : ''}" data-c="${c}" style="background:${c}" aria-label="Renk ${c}"></button>`).join('');
    else if (kind === 'w') pop.innerHTML = WIDTHS.map((w, i) => `<button type="button" class="ww${i === st.w ? ' on' : ''}" data-w="${i}" aria-label="Kalınlık ${i + 1}"><i style="width:${w + 4}px;height:${w + 4}px"></i></button>`).join('');
    else if (kind === 'shape') pop.innerHTML = [['line', '<path d="M4 20L20 4" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>', 'Çizgi'], ['arrow', '<path d="M4 20L18 6M10 5h9v9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', 'Ok'], ['rect', '<rect x="4" y="6" width="16" height="12" rx="1" fill="none" stroke="currentColor" stroke-width="2.6"/>', 'Dikdörtgen'], ['ellipse', '<ellipse cx="12" cy="12" rx="8.5" ry="6.5" fill="none" stroke="currentColor" stroke-width="2.6"/>', 'Daire']].map(([k, p, l]) => `<button type="button" class="shp${k === st.shape ? ' on' : ''}" data-s="${k}" aria-label="${l}" title="${l}"><svg viewBox="0 0 24 24">${p}</svg></button>`).join('');
    else if (kind === 'sticker') pop.innerHTML = Object.keys(STK).map(k => `<button type="button" class="stp" data-st="${k}" aria-label="Çıkartma">${stickerSVG(k)}</button>`).join('');
    pop.className = 'pp-' + kind; pop.hidden = false;
    const r = btn.getBoundingClientRect(), R2 = stage().getBoundingClientRect(), pr = pop.getBoundingClientRect();
    let x = r.right + 10 - R2.left, y = r.top - R2.top - 6; if (x + pr.width > R2.width - 8) x = r.left - pr.width - 10 - R2.left; y = clamp(y, 8, R2.height - pr.height - 8);
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
  }
  pop.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.c) { st.col = b.dataset.c; if (st.tool === 'mouse' || st.tool === 'erase') setTool('pen'); }
    if (b.dataset.w) st.w = +b.dataset.w;
    if (b.dataset.s) { st.shape = b.dataset.s; setTool('shape'); }
    if (b.dataset.st) addSticker(b.dataset.st);
    pop.hidden = true; refresh();
  });
  bar.addEventListener('click', e => {
    const b = e.target.closest('.pb'); if (!b) return; const k = b.dataset.k;
    if (k === 'fold') { bar.classList.toggle('folded'); pop.hidden = true; return; }
    if (['col', 'w', 'shape', 'sticker'].includes(k)) { if (k === 'shape' && st.tool !== 'shape') setTool('shape'); showPop(k, b); return; }
    pop.hidden = true;
    if (k === 'undo') return undo(); if (k === 'redo') return redo();
    if (k === 'clear') { const b2 = snap(); page().s = []; page().t = []; commit(b2); renderAll(); return; }
    if (k === 'board') return toggleBoard();
    if (k === 'curtain') return toggleCurtain();
    if (k === 'spot') return toggleSpot();
    setTool(k);
  });
  function undo() { const h = H(); if (!h.u.length) return; h.r.push(snap()); restore(h.u.pop()); }
  function redo() { const h = H(); if (!h.r.length) return; h.u.push(snap()); restore(h.r.pop()); }
  function setTool(t) { st.tool = t; document.body.classList.toggle('inking', t !== 'mouse'); cv.dataset.tool = t; refresh(); }
  function refresh() {
    bar.querySelectorAll('.pb').forEach(b => { const k = b.dataset.k; b.setAttribute('aria-pressed', k === st.tool || (k === 'board' && st.board) || (k === 'curtain' && !curtain.hidden) || (k === 'spot' && !spot.hidden)); });
    bar.querySelector('.pcol span').style.background = st.col; bar.querySelector('.pw span').style.cssText = `width:${WIDTHS[st.w] + 4}px;height:${WIDTHS[st.w] + 4}px;background:${st.col}`;
    const h = H(); bar.querySelector('[data-k=undo]').disabled = !h.u.length; bar.querySelector('[data-k=redo]').disabled = !h.r.length;
  }
  // çubuğu taşı
  { const g = bar.querySelector('.pgrip'); let d = null; g.addEventListener('pointerdown', e => { g.setPointerCapture(e.pointerId); const r = bar.getBoundingClientRect(); d = { dx: e.clientX - r.left, dy: e.clientY - r.top }; });
    g.addEventListener('pointermove', e => { if (!d) return; const R2 = stage().getBoundingClientRect(); bar.style.left = clamp(e.clientX - d.dx - R2.left, 4, R2.width - 60) + 'px'; bar.style.top = clamp(e.clientY - d.dy - R2.top, 4, R2.height - 80) + 'px'; bar.style.transform = 'none'; pop.hidden = true; });
    g.addEventListener('pointerup', () => d = null); }

  /* ---- tahta, perde, spot ---- */
  const board = document.getElementById('board'), curtain = document.getElementById('curtain'), spot = document.getElementById('spot');
  function toggleBoard() { st.board = !st.board; board.hidden = !st.board; document.body.classList.toggle('on-board', st.board); if (st.board && (st.col === '#ffffff' || st.col === '#ffd23f')) st.col = '#10204a'; if (!st.board && st.col === '#10204a') st.col = '#ffd23f'; if (st.tool === 'mouse') setTool('pen'); renderAll(); }
  function toggleCurtain() { curtain.hidden = !curtain.hidden; if (!curtain.hidden) curtain.style.height = '100%'; refresh(); }
  { const hd = curtain.querySelector('.ch'); let d = null; hd.addEventListener('pointerdown', e => { hd.setPointerCapture(e.pointerId); d = 1; }); hd.addEventListener('pointermove', e => { if (!d) return; const R2 = stage().getBoundingClientRect(); curtain.style.height = clamp(e.clientY - R2.top, 24, R2.height) + 'px'; }); hd.addEventListener('pointerup', () => d = null); }
  let spR = 170;
  function toggleSpot() { spot.hidden = !spot.hidden; refresh(); }
  spot.addEventListener('pointermove', e => { const R2 = stage().getBoundingClientRect(); spot.style.setProperty('--x', e.clientX - R2.left + 'px'); spot.style.setProperty('--y', e.clientY - R2.top + 'px'); });
  spot.addEventListener('wheel', e => { e.preventDefault(); spR = clamp(spR * (e.deltaY < 0 ? 1.1 : 0.9), 60, 600); spot.style.setProperty('--r', spR + 'px'); }, { passive: false });
  spot.addEventListener('dblclick', toggleSpot);

  window.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('[contenteditable=true],input')) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const m = { p: 'pen', h: 'hl', e: 'erase', t: 'text' }[e.key.toLowerCase()]; if (m) setTool(m);
    if (e.key === 'Escape') { setTool('mouse'); pop.hidden = true; if (!spot.hidden) toggleSpot(); }
  });
  addEventListener('resize', () => redraw());

  function renderAll() { redraw(); renderTexts(); refresh(); }
  return {
    st, setTool,
    page(key, slide) {
      st.key = key; st.slide = slide; pop.hidden = true;
      const p = DB.pages[key]; title.textContent = (p && p.title) || slide.title;
      renderStickers(true); renderAll();
    },
  };
})();
