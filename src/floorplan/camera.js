// Chọn góc máy "đứng trong phòng" như người chụp ảnh nội thất: đứng ở góc phòng hoặc giữa một
// bức tường, nhìn chéo về cụm đồ chính, thấy được nhiều đồ nhất, thấy mặt trước của sofa / giường.
// Hàm thuần (không cần Three.js) để kiểm thử được.
import { boxes } from './arrange.js';

const LOOSE = new Set(['den_chum', 'tham', 'tranh']);

function pip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
// Khoảng cách từ điểm tới cạnh gần nhất của đa giác
function edgeDist(x, z, poly) {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / L2));
    d = Math.min(d, Math.hypot(x - ax - t * ex, z - az - t * ez));
  }
  return d;
}
// Đoạn nhìn từ máy tới điểm đích nằm trọn trong phòng
function clear(x0, z0, x1, z1, poly) {
  const n = Math.max(4, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.2));
  for (let i = 1; i < n; i++) { const t = i / n; if (!pip(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, poly)) return false; }
  return true;
}
// Mặt trước của món đồ (lưng áp tường theo góc xoay): rot 0 → nhìn xuống (+z)
const front = (rot) => { const t = (rot * Math.PI) / 180; return [-Math.sin(t), Math.cos(t)]; };

// room: { poly, cx, cz }, furn: đồ trong phòng. hfov: nửa góc nhìn ngang (độ).
// Trả về { x, z, tx, tz } (toạ độ mặt bằng) hoặc null.
export function pickEye(room, furn = [], { hfov = 40, wall = 0.1 } = {}) {
  const poly = room.poly, n = poly.length;
  const items = furn.filter((f) => !LOOSE.has(f.type));
  const hits = items.flatMap(boxes);
  // món chính: lớn nhất (sofa, giường, bàn ăn…)
  const main = items.slice().sort((a, b) => b.w * b.d - a.w * a.d)[0];
  // tâm nhìn: trọng tâm cụm đồ (theo diện tích), không có đồ thì tâm phòng
  let tx = room.cx, tz = room.cz;
  if (items.length) {
    let A = 0; tx = 0; tz = 0;
    for (const f of items) { const a = f.w * f.d; tx += f.x * a; tz += f.z * a; A += a; }
    tx /= A; tz /= A;
  }
  // điểm đặt máy: các góc phòng và giữa các bức tường, lùi vào trong
  const cands = [];
  for (let i = 0; i < n; i++) {
    const [x, z] = poly[i], [px, pz] = poly[(i + n - 1) % n], [nx, nz] = poly[(i + 1) % n];
    for (const k of [0.45, 0.7]) {
      // phân giác trong của góc
      const a = Math.hypot(px - x, pz - z) || 1, b = Math.hypot(nx - x, nz - z) || 1;
      let bx = (px - x) / a + (nx - x) / b, bz = (pz - z) / a + (nz - z) / b;
      const bl = Math.hypot(bx, bz);
      if (bl < 1e-6) continue;
      bx /= bl; bz /= bl;
      cands.push([x + bx * (k + wall) * 1.41, z + bz * (k + wall) * 1.41]);
      cands.push([x - bx * (k + wall) * 1.41, z - bz * (k + wall) * 1.41]); // góc lõm (phòng chữ L)
    }
    const mx = (x + nx) / 2, mz = (z + nz) / 2, ex = nx - x, ez = nz - z, el = Math.hypot(ex, ez) || 1;
    for (const s of [1, -1]) cands.push([mx - (ez / el) * s * (0.4 + wall), mz + (ex / el) * s * (0.4 + wall)]);
  }
  const cosH = Math.cos((hfov * Math.PI) / 180);
  let best = null;
  for (const [x, z] of cands) {
    if (!pip(x, z, poly) || edgeDist(x, z, poly) < wall + 0.25) continue;
    if (hits.some((b) => x > b.x0 - 0.2 && x < b.x1 + 0.2 && z > b.z0 - 0.2 && z < b.z1 + 0.2)) continue;
    const dx = tx - x, dz = tz - z, dist = Math.hypot(dx, dz);
    if (dist < 1) continue;
    if (!clear(x, z, tx, tz, poly)) continue; // tầm nhìn tới cụm đồ không được xuyên tường (phòng chữ L)
    const ux = dx / dist, uz = dz / dist;
    // khoảng lùi đẹp 2,5–5 m; xa hơn thì đồ nhỏ đi, trừ điểm
    let s = Math.min(dist, 4.5) * 0.4 - Math.max(0, dist - 6) * 0.8;
    for (const f of items) {
      const fx = f.x - x, fz = f.z - z, fd = Math.hypot(fx, fz);
      const bd = Math.min(...boxes(f).map((q) => Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.z0 - z, 0, z - q.z1))));
      if (bd < 0.9 && (fx * ux + fz * uz) / Math.max(fd, 1e-6) > 0) { s -= 2 + (f.w * f.d) / 2; continue; } // đồ phía trước, quá sát máy, che khung hình
      if ((fx * ux + fz * uz) / fd >= cosH && clear(x, z, f.x, f.z, poly)) s += (1 + Math.min(1.5, (f.w * f.d) / 2)) * Math.max(0.3, Math.min(1, 4 / fd));
    }
    if (main) {
      // thấy mặt trước món chính (ngồi sofa, nằm giường quay về phía máy)
      const [fx, fz] = front(main.rot || 0), vx = x - main.x, vz = z - main.z, vl = Math.hypot(vx, vz) || 1;
      s += 3 * Math.max(0, (fx * vx + fz * vz) / vl);
    }
    if (!best || s > best.s) best = { s, x, z };
  }
  if (!best) {
    // phòng quá chật: đứng giữa phòng nhìn về món chính
    return { x: room.cx, z: room.cz, tx: main ? main.x : room.cx + 1, tz: main ? main.z : room.cz };
  }
  return { x: best.x, z: best.z, tx, tz };
}
