// Trình vẽ mặt bằng 2D bằng SVG: tường, cửa, cửa sổ, cột, tên phòng; bắt điểm, thẳng góc, hoàn tác.
import { uid, wallLen, wallDir, wallPieces, nearestWall, clampOpening, OPENING, bounds, projectOnWall, resizeWallLength, findRooms } from './model.js';
import { esc } from '../util.js';
import { FURN, footprint } from './furniture.js';

const r2 = (v) => Math.round(v * 100) / 100;
const mm = (v) => String(Math.round(v * 1000));

export function createEditor(svg, { onChange, onSelect, onStatus }) {
  let plan = null, tool = 'wall', sel = null, view = { x: -2, y: -2, w: 20, h: 14 };
  let chain = null, hover = null, pan = null, ortho = true, snapGrid = 0.1, under = null, underPath = '';
  const undo = [], redo = [];
  // Phòng tự nhận từ tường, tính lại khi tường hoặc tên phòng đổi
  let rooms = [], roomKey = '';
  function getRooms() {
    let key = plan.walls.length + ':' + plan.labels.length;
    for (const w of plan.walls) key += ',' + w.x1 + ',' + w.z1 + ',' + w.x2 + ',' + w.z2;
    for (const l of plan.labels) key += ';' + l.x + ',' + l.z + l.text;
    if (key !== roomKey) { roomKey = key; try { rooms = findRooms(plan); } catch { rooms = []; } }
    return rooms;
  }

  const snapshot = () => JSON.stringify(plan);
  function commit(fn) {
    undo.push(snapshot());
    if (undo.length > 200) undo.shift();
    redo.length = 0;
    fn();
    onChange(plan);
    draw();
  }

  function toM(ev) {
    const p = svg.createSVGPoint();
    p.x = ev.clientX; p.y = ev.clientY;
    const q = p.matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, z: q.y };
  }
  const pxPerM = () => (svg.clientWidth || 800) / view.w;
  const hidden = () => !svg.clientWidth || !svg.clientHeight;

  // Bắt điểm: đầu mút tường, cột, lưới
  function snap(p, from) {
    const tol = 12 / pxPerM();
    let best = null;
    const tryPt = (x, z, kind) => { const d = Math.hypot(p.x - x, p.z - z); if (d <= tol && (!best || d < best.d)) best = { x, z, d, kind }; };
    for (const w of plan.walls) { tryPt(w.x1, w.z1, 'end'); tryPt(w.x2, w.z2, 'end'); }
    for (const c of plan.cols) tryPt(c.x, c.z, 'col');
    if (chain) tryPt(chain.x0, chain.z0, 'start');
    if (best) return best;
    let x = Math.round(p.x / snapGrid) * snapGrid, z = Math.round(p.z / snapGrid) * snapGrid;
    if (from && ortho) {
      const dx = x - from.x, dz = z - from.z;
      if (Math.abs(dx) > Math.abs(dz)) z = from.z; else x = from.x;
    }
    return { x: r2(x), z: r2(z), kind: 'grid' };
  }

  function setView(v) { view = v; svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.h}`); }
  function fit() {
    if (hidden() || !plan) return;
    let b = bounds(plan);
    if (b.empty && under) { const w = under.w || 10, d = under.d || 10; b = { x0: 0, x1: w, z0: 0, z1: d, w, d }; }
    const m = 3;
    const ar = (svg.clientHeight || 500) / (svg.clientWidth || 800);
    let w = Math.max(b.w + 2 * m, 8), h = Math.max(b.d + 2 * m, 6);
    if (h / w > ar) w = h / ar; else h = w * ar;
    setView({ x: (b.x0 + b.x1) / 2 - w / 2, y: (b.z0 + b.z1) / 2 - h / 2, w, h });
    draw();
  }

  function draw() {
    if (!plan || hidden()) return;
    const v = view, k = 1 / pxPerM();
    let s = '';
    // lưới
    const g1 = v.w / svg.clientWidth > 0.08 ? 5 : 1;
    for (let x = Math.floor(v.x / g1) * g1; x <= v.x + v.w; x += g1) s += `<line x1="${x}" x2="${x}" y1="${v.y}" y2="${v.y + v.h}" class="g${x % 5 === 0 ? ' g5' : ''}"/>`;
    for (let z = Math.floor(v.y / g1) * g1; z <= v.y + v.h; z += g1) s += `<line y1="${z}" y2="${z}" x1="${v.x}" x2="${v.x + v.w}" class="g${z % 5 === 0 ? ' g5' : ''}"/>`;
    // bản vẽ nền để đồ
    if (under && under.image) s += `<image href="${under.image.url}" x="0" y="0" width="${under.image.w}" height="${under.image.h}" opacity="${under.image.op}" preserveAspectRatio="none" pointer-events="none"/>`;
    if (underPath) s += `<path class="under" d="${underPath}" stroke-width="${r2(1.2 * k)}"/>`;
    // phòng: tô nhạt, ghi diện tích theo tim tường
    const fs = r2(Math.max(0.3, 12 * k));
    for (const r of getRooms()) {
      s += `<polygon class="room" points="${r.poly.map((q) => q.join(',')).join(' ')}"/>`;
      const l = r.labelId && plan.labels.find((x) => x.id === r.labelId);
      if (l) s += `<text class="area" x="${l.x}" y="${r2(l.z + Math.max(0.45, 17 * k))}" font-size="${fs}">${String(r.area).replace('.', ',')} m²</text>`;
      else s += `<text class="area" x="${r2(r.cx)}" y="${r2(r.cz)}" font-size="${fs}">${esc(r.name)} · ${String(r.area).replace('.', ',')} m²</text>`;
    }
    // tường
    for (const w of plan.walls) {
      const [dx, dz] = wallDir(w), nx = -dz, nz = dx, h = w.t / 2, L = wallLen(w);
      const P = (u, t) => `${r2(w.x1 + dx * u + nx * t)},${r2(w.z1 + dz * u + nz * t)}`;
      const isSel = sel && sel.kind === 'wall' && sel.id === w.id;
      for (const [a, b] of wallPieces(plan, w, 1).filter((p) => p[2] === 0 && p[3] === 1))
        s += `<polygon data-k="wall" data-id="${w.id}" class="wall${isSel ? ' sel' : ''}" points="${P(a, -h)} ${P(b, -h)} ${P(b, h)} ${P(a, h)}"/>`;
      // vùng bấm chọn cả tường
      s += `<line data-k="wall" data-id="${w.id}" class="hit" x1="${w.x1}" y1="${w.z1}" x2="${w.x2}" y2="${w.z2}" stroke-width="${Math.max(w.t, 10 * k)}"/>`;
      // kích thước
      const off = h + 0.45, mx = w.x1 + dx * L / 2 + nx * off, mz = w.z1 + dz * L / 2 + nz * off;
      let ang = (Math.atan2(dz, dx) * 180) / Math.PI;
      if (ang > 90 || ang < -90) ang += 180;
      s += `<text class="dim" x="${r2(mx)}" y="${r2(mz)}" font-size="${r2(Math.max(0.22, 11 * k))}" transform="rotate(${ang.toFixed(1)} ${r2(mx)} ${r2(mz)})">${mm(L)}</text>`;
      for (const o of plan.openings.filter((x) => x.wall === w.id)) {
        const a = o.u - o.w / 2, b = o.u + o.w / 2, os = sel && sel.kind === 'op' && sel.id === o.id ? ' sel' : '';
        if (o.type === 'window') {
          s += `<polygon data-k="op" data-id="${o.id}" class="win${os}" points="${P(a, -h)} ${P(b, -h)} ${P(b, h)} ${P(a, h)}"/><line class="winl" x1="${P(a, 0).split(',')[0]}" y1="${P(a, 0).split(',')[1]}" x2="${P(b, 0).split(',')[0]}" y2="${P(b, 0).split(',')[1]}"/>`;
        } else {
          const [hx, hz] = P(a, h).split(',').map(Number), [lx, lz] = [hx + nx * o.w, hz + nz * o.w], [ex, ez] = P(b, h).split(',').map(Number);
          s += `<polygon data-k="op" data-id="${o.id}" class="dopen${os}" points="${P(a, -h)} ${P(b, -h)} ${P(b, h)} ${P(a, h)}"/>`;
          s += `<line data-k="op" data-id="${o.id}" class="door${os}" x1="${hx}" y1="${hz}" x2="${r2(lx)}" y2="${r2(lz)}"/><path class="swing" d="M${r2(lx)} ${r2(lz)} A${o.w} ${o.w} 0 0 ${dx * nz - dz * nx > 0 ? 0 : 1} ${ex} ${ez}"/>`;
        }
      }
    }
    for (const c of plan.cols) s += `<rect data-k="col" data-id="${c.id}" class="col${sel && sel.id === c.id ? ' sel' : ''}" x="${r2(c.x - c.s / 2)}" y="${r2(c.z - c.s / 2)}" width="${c.s}" height="${c.s}"/>`;
    // nội thất
    for (const f of plan.furn || []) {
      const F = FURN[f.type], isSel = sel && sel.kind === 'furn' && sel.id === f.id;
      s += `<g data-k="furn" data-id="${f.id}" class="furn${isSel ? ' sel' : ''}" transform="translate(${f.x} ${f.z}) rotate(${f.rot || 0})"><rect x="${r2(-f.w / 2)}" y="${r2(-f.d / 2)}" width="${f.w}" height="${f.d}"/><line x1="${r2(-f.w / 2)}" y1="${r2(-f.d / 2)}" x2="${r2(f.w / 2)}" y2="${r2(-f.d / 2)}" class="back"/>` +
        `<text x="0" y="0" font-size="${r2(Math.min(Math.max(0.16, 9 * k), f.d * 0.35, f.w * 0.22))}">${esc(F ? F.name : '')}</text></g>`;
    }
    for (const l of plan.labels) s += `<text data-k="label" data-id="${l.id}" class="lbl${sel && sel.id === l.id ? ' sel' : ''}" x="${l.x}" y="${l.z}" font-size="${r2(Math.max(0.35, 14 * k))}">${esc(l.text)}</text>`;
    // xem trước
    if (chain && hover) {
      const L = Math.hypot(hover.x - chain.x, hover.z - chain.z);
      s += `<line class="rubber" x1="${chain.x}" y1="${chain.z}" x2="${hover.x}" y2="${hover.z}" stroke-width="${plan.wallT}"/>`;
      s += `<text class="live" x="${(chain.x + hover.x) / 2}" y="${(chain.z + hover.z) / 2 - 0.4}" font-size="${r2(13 * k)}">${mm(L)} mm</text>`;
    }
    if (hover && (tool === 'door' || tool === 'window')) {
      const nw = nearestWall(plan, hover.x, hover.z);
      if (nw) {
        const ow = OPENING[tool].w, u = clampOpening(nw.w, nw.u, ow);
        if (u != null) { const [dx, dz] = wallDir(nw.w); s += `<line class="ghost" x1="${nw.w.x1 + dx * (u - ow / 2)}" y1="${nw.w.z1 + dz * (u - ow / 2)}" x2="${nw.w.x1 + dx * (u + ow / 2)}" y2="${nw.w.z1 + dz * (u + ow / 2)}" stroke-width="${nw.w.t + 0.1}"/>`; }
      }
    }
    if (hover && tool === 'furn') {
      const F = FURN[api.furnType()];
      if (F) s += `<rect class="ghost-furn" x="${r2(hover.x - F.w / 2)}" y="${r2(hover.z - F.d / 2)}" width="${F.w}" height="${F.d}"/>`;
    }
    if (hover && tool !== 'select') s += `<circle class="cursor${hover.kind !== 'grid' ? ' hot' : ''}" cx="${hover.x}" cy="${hover.z}" r="${r2(5 * k)}"/>`;
    svg.innerHTML = s;
  }

  function status() {
    const b = bounds(plan);
    const rs = getRooms(), A = rs.reduce((t, r) => t + r.area, 0);
    onStatus(`${plan.walls.length} tường · ${plan.openings.filter((o) => o.type === 'door').length} cửa đi · ${plan.openings.filter((o) => o.type === 'window').length} cửa sổ · ${plan.cols.length} cột · ${(plan.furn || []).length} đồ nội thất · ${rs.length} phòng, ${String(Math.round(A * 10) / 10).replace('.', ',')} m² · khung ${r2(b.w)} × ${r2(b.d)} m`);
  }

  function endChain() { chain = null; draw(); }
  function select(s) { sel = s; onSelect(sel ? find(sel) : null); draw(); }
  function find(s) {
    const list = { wall: plan.walls, op: plan.openings, col: plan.cols, label: plan.labels, furn: plan.furn || [] }[s.kind];
    const item = list && list.find((x) => x.id === s.id);
    return item ? { kind: s.kind, item } : null;
  }

  svg.addEventListener('pointerdown', (ev) => {
    if (ev.button === 2) { endChain(); return; }
    const p = toM(ev);
    if (tool === 'select' || ev.button === 1) {
      const t = ev.target.closest('[data-k]');
      if (t && ev.button === 0) { select({ kind: t.dataset.k, id: t.dataset.id }); if (t.dataset.k !== 'wall') pan = { drag: { kind: t.dataset.k, id: t.dataset.id, start: p, moved: false } }; svg.setPointerCapture(ev.pointerId); return; }
      select(null);
      pan = { cx: ev.clientX, cy: ev.clientY, v: { ...view } };
      svg.setPointerCapture(ev.pointerId);
      return;
    }
    if (tool === 'wall') {
      const q = snap(p, chain);
      if (!chain) { chain = { x: q.x, z: q.z, x0: q.x, z0: q.z }; draw(); return; }
      if (Math.hypot(q.x - chain.x, q.z - chain.z) < 0.05) { endChain(); return; }
      const closes = q.kind === 'start';
      commit(() => plan.walls.push({ id: uid('w'), x1: chain.x, z1: chain.z, x2: q.x, z2: q.z, t: plan.wallT }));
      if (closes) endChain(); else { chain.x = q.x; chain.z = q.z; draw(); }
      status();
      return;
    }
    if (tool === 'door' || tool === 'window') {
      const nw = nearestWall(plan, p.x, p.z);
      if (!nw) { onStatus('Bấm lên một bức tường để đặt ' + OPENING[tool].name.toLowerCase() + '.'); return; }
      const o = OPENING[tool], u = clampOpening(nw.w, nw.u, o.w);
      if (u == null) { onStatus('Tường quá ngắn để đặt ' + o.name.toLowerCase() + '.'); return; }
      const id = uid('o');
      commit(() => plan.openings.push({ id, wall: nw.w.id, type: tool, u: r2(u), w: o.w, h: o.h, sill: o.sill }));
      select({ kind: 'op', id });
      status();
      return;
    }
    if (tool === 'col') {
      const q = snap(p);
      commit(() => plan.cols.push({ id: uid('c'), x: q.x, z: q.z, s: 0.3 }));
      status();
      return;
    }
    if (tool === 'furn') {
      const type = api.furnType(), F = FURN[type];
      if (!F) return;
      const q = snap(p), id = uid('f');
      commit(() => { plan.furn = plan.furn || []; plan.furn.push({ id, type, x: q.x, z: q.z, w: F.w, d: F.d, rot: 0 }); });
      select({ kind: 'furn', id });
      status();
      return;
    }
    if (tool === 'label') {
      const q = snap(p), id = uid('l');
      commit(() => plan.labels.push({ id, x: q.x, z: q.z, text: api.labelText() || 'Phòng' }));
      select({ kind: 'label', id });
    }
  });
  svg.addEventListener('pointermove', (ev) => {
    const p = toM(ev);
    if (pan && pan.drag) {
      const d = pan.drag, f = find(d);
      if (!f) return;
      const q = snap(p);
      if (!d.moved) { undo.push(snapshot()); redo.length = 0; d.moved = true; }
      if (d.kind === 'op') { const w = plan.walls.find((x) => x.id === f.item.wall); const u = clampOpening(w, projectOnWall(w, p.x, p.z).u, f.item.w); if (u != null) f.item.u = r2(u); }
      else { f.item.x = q.x; f.item.z = q.z; }
      draw();
      return;
    }
    if (pan) {
      const s = view.w / svg.clientWidth;
      setView({ ...pan.v, x: pan.v.x - (ev.clientX - pan.cx) * s, y: pan.v.y - (ev.clientY - pan.cy) * s });
      draw();
      return;
    }
    hover = tool === 'wall' ? snap(p, chain) : tool === 'select' ? null : { ...snap(p), x: tool === 'door' || tool === 'window' ? p.x : snap(p).x, z: tool === 'door' || tool === 'window' ? p.z : snap(p).z };
    draw();
  });
  const up = () => { if (pan && pan.drag && pan.drag.moved) { onChange(plan); onSelect(find(pan.drag)); } pan = null; };
  svg.addEventListener('pointerup', up);
  svg.addEventListener('pointercancel', up);
  svg.addEventListener('pointerleave', () => { hover = null; draw(); });
  svg.addEventListener('dblclick', endChain);
  svg.addEventListener('contextmenu', (ev) => ev.preventDefault());
  svg.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const p = toM(ev), f = Math.exp(ev.deltaY * 0.0012), w = Math.min(400, Math.max(3, view.w * f)), h = (w / view.w) * view.h;
    setView({ x: p.x - ((p.x - view.x) * w) / view.w, y: p.z - ((p.z - view.y) * h) / view.h, w, h });
    draw();
  }, { passive: false });
  new ResizeObserver(() => { if (plan && !hidden()) { const ar = svg.clientHeight / svg.clientWidth; setView({ ...view, h: view.w * ar }); draw(); } }).observe(svg);

  const api = {
    labelText: () => '',
    furnType: () => '',
    rotateSel() { if (!sel || sel.kind !== 'furn') return false; const f = find(sel); if (!f) return false; commit(() => { f.item.rot = ((f.item.rot || 0) + 90) % 360; }); onSelect(find(sel)); return true; },
    selected: () => sel,
    setUnderlay(u) { under = u; underPath = u && u.lines ? u.lines.map(([a, b, c, d]) => `M${a.toFixed(2)} ${b.toFixed(2)}L${c.toFixed(2)} ${d.toFixed(2)}`).join('') : ''; draw(); },
    setPlan(p, { keepHistory = false } = {}) { plan = p; chain = null; sel = null; if (!keepHistory) { undo.length = 0; redo.length = 0; } onSelect(null); fit(); status(); },
    getPlan: () => plan,
    rooms: () => (plan ? getRooms() : []),
    setTool(t) { tool = t; chain = null; hover = null; svg.dataset.tool = t; draw(); },
    getTool: () => tool,
    setOrtho(v) { ortho = v; },
    fit,
    zoom(f) { const w = Math.min(400, Math.max(3, view.w * f)), h = (w / view.w) * view.h; setView({ x: view.x + (view.w - w) / 2, y: view.y + (view.h - h) / 2, w, h }); draw(); },
    undo() { if (!undo.length) return; redo.push(snapshot()); plan = JSON.parse(undo.pop()); sel = null; onSelect(null); onChange(plan); draw(); status(); },
    redo() { if (!redo.length) return; undo.push(snapshot()); plan = JSON.parse(redo.pop()); sel = null; onSelect(null); onChange(plan); draw(); status(); },
    canUndo: () => undo.length > 0,
    deleteSel() {
      if (!sel) return;
      const s = sel;
      commit(() => {
        if (s.kind === 'wall') { plan.walls = plan.walls.filter((w) => w.id !== s.id); plan.openings = plan.openings.filter((o) => o.wall !== s.id); }
        if (s.kind === 'op') plan.openings = plan.openings.filter((o) => o.id !== s.id);
        if (s.kind === 'col') plan.cols = plan.cols.filter((c) => c.id !== s.id);
        if (s.kind === 'label') plan.labels = plan.labels.filter((l) => l.id !== s.id);
        if (s.kind === 'furn') plan.furn = (plan.furn || []).filter((f) => f.id !== s.id);
      });
      select(null);
      status();
    },
    updateSel(props) {
      if (!sel) return;
      const f = find(sel);
      if (!f) return;
      commit(() => {
        if (f.kind === 'wall' && Number.isFinite(props.lengthMm)) {
          resizeWallLength(f.item, props.lengthMm / 1000, plan.walls);
          delete props.lengthMm;
          const attached = plan.openings.filter((x) => x.wall === f.item.id);
          for (const o of attached) {
            const u = clampOpening(f.item, o.u, o.w);
            if (u == null) plan.openings = plan.openings.filter((x) => x.id !== o.id);
            else o.u = r2(u);
          }
        }
        Object.assign(f.item, props);
        if (f.kind === 'op') { const w = plan.walls.find((x) => x.id === f.item.wall); const u = clampOpening(w, f.item.u, f.item.w); if (u != null) f.item.u = r2(u); }
      });
      onSelect(find(sel));
    },
    commitPlan(fn) { commit(() => fn(plan)); status(); },
    endChain,
    escape() { if (chain) endChain(); else select(null); },
    hasChain: () => !!chain,
  };
  return api;
}
