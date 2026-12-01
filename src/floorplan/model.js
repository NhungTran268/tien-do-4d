// Mô hình mặt bằng kiến trúc: tường, cửa đi, cửa sổ, cột, tên phòng.
// Toạ độ mét trên mặt bằng: x sang phải, z xuống dưới (phía mặt tiền).

import { arrMax, arrMin } from '../util.js';
import { sanitizeFurn } from './furniture.js';

export const FORMAT = 'skyline4d-matbang';

export function emptyPlan() {
  return { format: FORMAT, version: 1, name: 'Mặt bằng mới', wallT: 0.2, wallH: 3.3, floors: 1, walls: [], openings: [], cols: [], labels: [], furn: [] };
}

let seq = 1;
export const uid = (p) => p + Date.now().toString(36) + (seq++).toString(36);

export const wallLen = (w) => Math.hypot(w.x2 - w.x1, w.z2 - w.z1);
export const wallDir = (w) => { const L = wallLen(w) || 1; return [(w.x2 - w.x1) / L, (w.z2 - w.z1) / L]; };

// Thay chiều dài, giữ nguyên điểm đầu và hướng tường (làm tròn tới mm).
// Có others: tường khác chạm vào đầu cuối cũ thì dời theo, để mối nối không bị hở.
export function resizeWallLength(w, length, others = []) {
  if (!Number.isFinite(length) || length < 0.05 || length > 1000) return false;
  const [dx, dz] = wallDir(w), ox = w.x2, oz = w.z2;
  const r3 = (v) => Math.round(v * 1000) / 1000;
  w.x2 = r3(w.x1 + dx * length);
  w.z2 = r3(w.z1 + dz * length);
  for (const o of others) {
    if (o === w) continue;
    if (Math.hypot(o.x1 - ox, o.z1 - oz) < 0.005) { o.x1 = w.x2; o.z1 = w.z2; }
    if (Math.hypot(o.x2 - ox, o.z2 - oz) < 0.005) { o.x2 = w.x2; o.z2 = w.z2; }
  }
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
  p.furn = sanitizeFurn(d.furn);
  // Tầng vẽ riêng: levels["2".."10"] = { walls, openings, cols, labels }. Tầng không có thì giống tầng ngay dưới.
  if (d.levels && typeof d.levels === 'object') {
    const lv = {};
    for (const [k, v] of Object.entries(d.levels)) {
      const n = +k;
      if (!(n >= 2 && n <= MAX_FLOORS && Number.isInteger(n)) || !v) continue;
      const q = sanitize({ ...v, format: FORMAT, levels: null });
      lv[n] = { walls: q.walls, openings: q.openings, cols: q.cols, labels: q.labels, furn: q.furn };
    }
    if (Object.keys(lv).length) p.levels = lv;
  }
  return p;
}

/* ---------- Tầng ---------- */
export const MAX_FLOORS = 10;
const PARTS = ['walls', 'openings', 'cols', 'labels', 'furn'];
// Tầng n (1 là tầng trệt) tự vẽ riêng hay lấy theo tầng nào
export function levelSource(plan, n) {
  for (let k = n; k >= 2; k--) if (plan.levels && plan.levels[k]) return k;
  return 1;
}
// Dữ liệu tầng n: { walls, openings, cols, labels }
export function levelOf(plan, n) {
  const k = levelSource(plan, n), src = k === 1 ? plan : plan.levels[k];
  const out = {};
  for (const f of PARTS) out[f] = src[f] || [];
  return out;
}
// Mặt bằng phẳng của một tầng (dùng cho dựng 3D, xuất DXF, bóc khối lượng một tầng)
export function levelPlan(plan, n) {
  const { levels, ...rest } = plan;
  return { ...rest, ...levelOf(plan, n) };
}
// Ghi dữ liệu một tầng vào mặt bằng đầy đủ (tầng 1 nằm ở các trường gốc)
export function setLevel(plan, n, data) {
  const part = {};
  for (const f of PARTS) part[f] = data[f] || [];
  if (n === 1) return { ...plan, ...part };
  return { ...plan, levels: { ...(plan.levels || {}), [n]: part } };
}
// Bỏ vẽ riêng: tầng n quay về giống tầng dưới
export function clearLevel(plan, n) {
  if (n < 2 || !plan.levels || !plan.levels[n]) return plan;
  const levels = { ...plan.levels };
  delete levels[n];
  const out = { ...plan, levels };
  if (!Object.keys(levels).length) delete out.levels;
  return out;
}
// Khung bao của mọi tầng
export function boundsAll(plan) {
  const parts = [plan];
  for (let n = 2; n <= plan.floors; n++) if (plan.levels && plan.levels[n]) parts.push(plan.levels[n]);
  const xs = [], zs = [];
  for (const q of parts) {
    for (const w of q.walls || []) xs.push(w.x1, w.x2), zs.push(w.z1, w.z2);
    for (const c of q.cols || []) xs.push(c.x), zs.push(c.z);
  }
  if (!xs.length) return bounds({ walls: [], cols: [], labels: [] });
  const x0 = arrMin(xs), x1 = arrMax(xs), z0 = arrMin(zs), z1 = arrMax(zs);
  return { x0, x1, z0, z1, w: x1 - x0, d: z1 - z0 };
}

/* ---------- Nhận phòng từ tường (theo tim tường) ---------- */
// Trả [{ poly: [[x, z], ...], area (m², theo tim tường), perim, cx, cz, name, labelId }]
export function findRooms(lv, { tol = 0.25, minArea = 1 } = {}) {
  const W = (lv.walls || []).filter((w) => wallLen(w) > 0.05).slice(0, 1500);
  if (W.length < 3) return [];
  // 1. điểm chia trên mỗi tường: hai đầu, chỗ đầu tường khác chạm vào, chỗ giao cắt
  const cut = W.map((w) => [0, wallLen(w)]);
  const ends = [];
  W.forEach((w, i) => { ends.push([w.x1, w.z1, i, 0]); ends.push([w.x2, w.z2, i, 1]); });
  const pt = [];
  for (let i = 0; i < W.length; i++) {
    const a = W[i], L = wallLen(a), [dx, dz] = wallDir(a);
    for (const [x, z, j] of ends) {
      if (j === i) continue;
      const u = (x - a.x1) * dx + (z - a.z1) * dz;
      if (u < -tol || u > L + tol) continue;
      const d = Math.abs((x - a.x1) * dz - (z - a.z1) * dx);
      if (d <= tol) cut[i].push(Math.max(0, Math.min(L, u)));
    }
    for (let j = i + 1; j < W.length; j++) {
      const b = W[j], ex = b.x2 - b.x1, ez = b.z2 - b.z1, den = dx * ez - dz * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((b.x1 - a.x1) * ez - (b.z1 - a.z1) * ex) / den;
      const v = ((b.x1 - a.x1) * dz - (b.z1 - a.z1) * dx) / den;
      if (t > -tol && t < L + tol && v > -tol / wallLen(b) && v < 1 + tol / wallLen(b)) {
        cut[i].push(Math.max(0, Math.min(L, t)));
        cut[j].push(Math.max(0, Math.min(wallLen(b), v * wallLen(b))));
      }
    }
  }
  // 2. gộp điểm gần nhau thành nút
  const nodes = [];
  const nodeAt = (x, z) => {
    for (let k = 0; k < nodes.length; k++) if (Math.hypot(nodes[k][0] - x, nodes[k][1] - z) <= tol) return k;
    nodes.push([x, z]);
    return nodes.length - 1;
  };
  const edges = new Set(), adj = [];
  W.forEach((w, i) => {
    const [dx, dz] = wallDir(w);
    const us = cut[i].sort((p, q) => p - q);
    let prev = null;
    for (const u of us) {
      const k = nodeAt(w.x1 + dx * u, w.z1 + dz * u);
      if (prev != null && prev !== k) {
        const key = prev < k ? prev + ',' + k : k + ',' + prev;
        if (!edges.has(key)) { edges.add(key); (adj[prev] = adj[prev] || []).push(k); (adj[k] = adj[k] || []).push(prev); }
      }
      prev = k;
    }
  });
  // 3. đi vòng các mặt của đồ thị phẳng
  const ang = (a, b) => Math.atan2(nodes[b][1] - nodes[a][1], nodes[b][0] - nodes[a][0]);
  for (let a = 0; a < nodes.length; a++) if (adj[a]) adj[a].sort((p, q) => ang(a, p) - ang(a, q));
  const used = new Set(), faces = [];
  for (let a = 0; a < nodes.length; a++) for (const b of adj[a] || []) {
    if (used.has(a + '>' + b)) continue;
    const cyc = [];
    let u = a, v = b, guard = 0;
    while (!used.has(u + '>' + v) && guard++ < 5000) {
      used.add(u + '>' + v);
      cyc.push(u);
      const nb = adj[v], i = nb.indexOf(u);
      const w = nb[(i - 1 + nb.length) % nb.length];
      u = v; v = w;
    }
    if (cyc.length >= 3) faces.push(cyc);
  }
  const rooms = [];
  for (const f of faces) {
    const poly = f.map((k) => nodes[k]);
    let A = 0, cx = 0, cz = 0, P = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length], c = x1 * z2 - x2 * z1;
      A += c; cx += (x1 + x2) * c; cz += (z1 + z2) * c; P += Math.hypot(x2 - x1, z2 - z1);
    }
    A /= 2;
    // mặt trong của đồ thị có diện tích dương (z hướng xuống), mặt ngoài âm
    if (A < minArea) continue;
    rooms.push({ poly: poly.map(([x, z]) => [Math.round(x * 1000) / 1000, Math.round(z * 1000) / 1000]), area: Math.round(A * 100) / 100, perim: Math.round(P * 100) / 100, cx: cx / (6 * A), cz: cz / (6 * A), name: '', labelId: null });
  }
  rooms.sort((p, q) => p.cz - q.cz || p.cx - q.cx);
  let n = 0;
  for (const r of rooms) {
    const l = (lv.labels || []).find((x) => pointInPoly(x.x, x.z, r.poly));
    if (l) { r.name = l.text; r.labelId = l.id; r.labelX = l.x; r.labelZ = l.z; } else r.name = 'Phòng ' + ++n;
  }
  return rooms;
}
export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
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
