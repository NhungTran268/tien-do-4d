// Mô hình mặt bằng kiến trúc: tường, cửa đi, cửa sổ, cột, tên phòng.
// Toạ độ mét trên mặt bằng: x sang phải, z xuống dưới (phía mặt tiền).

import { arrMax, arrMin } from '../util.js';

export const FORMAT = 'skyline4d-matbang';

export function emptyPlan() {
  return { format: FORMAT, version: 1, name: 'Mặt bằng mới', wallT: 0.2, wallH: 3.3, floors: 1, walls: [], openings: [], cols: [], labels: [] };
}

let seq = 1;
export const uid = (p) => p + Date.now().toString(36) + (seq++).toString(36);

export const wallLen = (w) => Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
export const wallDir = (w) => { const L = wallLen(w) || 1; return [(w.x2 - w.x1) / L, (w.z2 - w.z1) / L]; };

// Thay chiều dài, giữ nguyên điểm đầu và hướng tường.
export function resizeWallLength(w, length) {
  if (!Number.isFinite(length) || length < 0.05 || length > 1000) return false;
  const [dx, dz] = wallDir(w);
  w.x2 = Math.round((w.x1 + dx * length) * 100) / 100;
  w.z2 = Math.round((w.z1 + dz * length) * 100) / 100;
  return true;
}

// Khoảng cách từ điểm tới đoạn tường, kèm vị trí chiếu u (m tính từ đầu tường)
export function projectOnWall(w, x, z) {
  const L = wallLen(w), [dx, dz] = wallDir(w);
  let u = (x - w.x1) * dx + (z - w.z1) * dz;
  u = Math.max(0, Math.min(L, u));
  const px = w.x1 + dx * u, pz = w.z1 + dz * u;
  return { u, d: Math.hypot(x - px, z - pz), px, pz };
}

export function nearestWall(plan, x, z, maxD = 0.6) {
  let best = null;
  for (const w of plan.walls) {
    const p = projectOnWall(w, x, z);
    if (p.d <= maxD && (!best || p.d < best.d)) best = { w, ...p };
  }
  return best;
}

// Ô cửa đặt trên tường; u là tâm ô cửa. Giữ ô cửa nằm trọn trong tường.
export function clampOpening(w, u, width) {
  const L = wallLen(w);
  if (L < width + 0.2) return null;
  return Math.max(width / 2 + 0.1, Math.min(L - width / 2 - 0.1, u));
}

export const OPENING = {
  door: { w: 0.9, h: 2.2, sill: 0, name: 'Cửa đi' },
  window: { w: 1.2, h: 1.4, sill: 0.9, name: 'Cửa sổ' },
};

// Các đoạn tường đặc (bỏ ô cửa) theo chiều dài: [[a, b, y0, y1], ...] cho dựng 3D và xuất DXF
export function wallPieces(plan, w, H) {
  const L = wallLen(w);
  const ops = plan.openings.filter((o) => o.wall === w.id).map((o) => ({ a: o.u - o.w / 2, b: o.u + o.w / 2, sill: o.sill, top: o.sill + o.h })).sort((p, q) => p.a - q.a);
  const out = [];
  let cur = 0;
  for (const o of ops) {
    if (o.a > cur) out.push([cur, o.a, 0, H]);
    if (o.sill > 0) out.push([o.a, o.b, 0, o.sill]);
    if (o.top < H) out.push([o.a, o.b, o.top, H]);
    cur = Math.max(cur, o.b);
  }
  if (cur < L) out.push([cur, L, 0, H]);
  return out;
}

export function bounds(plan) {
  const xs = [], zs = [];
  for (const w of plan.walls) xs.push(w.x1, w.x2), zs.push(w.z1, w.z2);
  for (const c of plan.cols) xs.push(c.x), zs.push(c.z);
  for (const l of plan.labels) xs.push(l.x), zs.push(l.z);
  if (!xs.length) return { x0: 0, x1: 10, z0: 0, z1: 10, w: 10, d: 10, empty: true };
  const x0 = arrMin(xs), x1 = arrMax(xs), z0 = arrMin(zs), z1 = arrMax(zs);
  return { x0, x1, z0, z1, w: x1 - x0, d: z1 - z0 };
}

// Kiểm tra và làm sạch file nhập vào
export function sanitize(d) {
  if (!d || d.format !== FORMAT) throw new Error('File không phải mặt bằng Skyline 4D');
  const n = (v, lo, hi, def) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : def);
  const p = emptyPlan();
  p.name = String(d.name || 'Mặt bằng').slice(0, 80);
  p.wallT = n(d.wallT, 0.05, 1, 0.2);
  p.wallH = n(d.wallH, 2.2, 8, 3.3);
  p.floors = Math.round(n(d.floors, 1, 10, 1));
  const pt = (v) => n(v, -1000, 1000, 0);
  p.walls = (d.walls || []).slice(0, 2000).map((w) => ({ id: String(w.id), x1: pt(w.x1), z1: pt(w.z1), x2: pt(w.x2), z2: pt(w.z2), t: n(w.t, 0.05, 1, p.wallT) })).filter((w) => wallLen(w) > 0.05);
  const ids = new Set(p.walls.map((w) => w.id));
  p.openings = (d.openings || []).slice(0, 2000).filter((o) => ids.has(String(o.wall))).map((o) => ({ id: String(o.id), wall: String(o.wall), type: o.type === 'window' ? 'window' : 'door', u: n(o.u, 0, 1000, 0), w: n(o.w, 0.4, 6, 0.9), h: n(o.h, 0.4, 4, 2.2), sill: n(o.sill, 0, 3, 0) }));
  p.cols = (d.cols || []).slice(0, 2000).map((c) => ({ id: String(c.id), x: pt(c.x), z: pt(c.z), s: n(c.s, 0.15, 2, 0.3) }));
  p.labels = (d.labels || []).slice(0, 500).map((l) => ({ id: String(l.id), x: pt(l.x), z: pt(l.z), text: String(l.text || '').slice(0, 40) }));
  return p;
}

// Mẫu nhà phố 5 × 18 m, 3 tầng
export function samplePlan() {
  const p = emptyPlan();
  p.name = 'Nhà phố mẫu 5 × 18 m';
  p.floors = 3;
  const W = (x1, z1, x2, z2, t = 0.2) => { const w = { id: uid('w'), x1, z1, x2, z2, t }; p.walls.push(w); return w; };
  const back = W(0, 0, 5, 0), right = W(5, 0, 5, 18), front = W(5, 18, 0, 18), left = W(0, 18, 0, 0);
  const d1 = W(0, 6, 5, 0 + 6, 0.1), d2 = W(0, 11, 3.2, 11, 0.1), d3 = W(3.2, 11, 3.2, 14.5, 0.1), d4 = W(0, 14.5, 3.2, 14.5, 0.1);
  const op = (wall, type, u, w) => p.openings.push({ id: uid('o'), wall: wall.id, type, u, w, h: OPENING[type].h, sill: OPENING[type].sill });
  op(front, 'door', 2.5, 3.2);
  op(back, 'window', 2.5, 1.6);
  op(d1, 'door', 1.2, 0.9);
  op(d2, 'door', 2.2, 0.8);
  op(d4, 'door', 2.2, 0.8);
  op(right, 'window', 9, 1.2);
  for (const z of [0, 6, 11, 14.5, 18]) for (const x of [0, 5]) p.cols.push({ id: uid('c'), x, z, s: 0.25 });
  const L = (x, z, text) => p.labels.push({ id: uid('l'), x, z, text });
  L(2.5, 3, 'Bếp + ăn');
  L(2.5, 8.5, 'Phòng khách');
  L(1.6, 12.7, 'WC');
  L(4.1, 12.7, 'Thang');
  L(2.5, 16.3, 'Sảnh, để xe');
  return p;
}
