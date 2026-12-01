// Nội thất mức 1: đồ dùng dạng khối đơn giản, đặt trên mặt bằng từng tầng.
// Mỗi món: w × d là kích thước mặt bằng (m), parts là các khối [x0, z0, x1, z1, y0, y1, màu]
// với x, z tính theo tỉ lệ 0–1 của w, d (z = 0 là phía lưng, sát tường), y tính bằng mét.

export const COLORS = {
  go: 0xb07a4a, go2: 0x8a5a33, nem: 0xf3efe6, goi: 0xffffff, vai: 0x6f7f95, trang: 0xf2f2f0, da: 0x3b3b3b,
  bac: 0xc8ccd2, su: 0xfafafa, kinh: 0x9fd2f0, den: 0x1e1e1e, do: 0x9b2a1f, chau: 0x8b5a2b, la: 0x4f9a4a,
  xe: 0x2c3e66, oto: 0xb8bec8, tham: 0xc9a27e,
};

const legs = (y1, c = 'go2', i = 0.05) => [[0, 0, i, i, 0, y1, c], [1 - i, 0, 1, i, 0, y1, c], [0, 1 - i, i, 1, 0, y1, c], [1 - i, 1 - i, 1, 1, 0, y1, c]];

export const FURN = {
  giuong_doi: { name: 'Giường đôi', room: 'Phòng ngủ', w: 1.8, d: 2.0, parts: [[0, 0, 1, 1, 0.1, 0.45, 'go'], [0.03, 0.07, 0.97, 1, 0.45, 0.62, 'nem'], [0, 0, 1, 0.06, 0.1, 1.05, 'go'], [0.1, 0.1, 0.45, 0.24, 0.62, 0.72, 'goi'], [0.55, 0.1, 0.9, 0.24, 0.62, 0.72, 'goi']] },
  giuong_don: { name: 'Giường đơn', room: 'Phòng ngủ', w: 1.2, d: 2.0, parts: [[0, 0, 1, 1, 0.1, 0.45, 'go'], [0.03, 0.07, 0.97, 1, 0.45, 0.62, 'nem'], [0, 0, 1, 0.06, 0.1, 1.0, 'go'], [0.2, 0.1, 0.8, 0.24, 0.62, 0.72, 'goi']] },
  tu_ao: { name: 'Tủ quần áo', room: 'Phòng ngủ', w: 1.6, d: 0.6, parts: [[0, 0, 1, 1, 0, 2.2, 'go'], [0.495, 0.98, 0.505, 1.0, 0.05, 2.15, 'go2']] },
  ban_trang_diem: { name: 'Bàn trang điểm', room: 'Phòng ngủ', w: 1.0, d: 0.45, parts: [[0, 0, 1, 1, 0.72, 0.76, 'go'], [0, 0, 0.35, 1, 0, 0.72, 'go'], [0.15, 0, 0.85, 0.06, 0.9, 1.6, 'kinh']] },
  sofa: { name: 'Sofa 3 chỗ', room: 'Phòng khách', w: 2.2, d: 0.9, parts: [[0, 0.22, 1, 1, 0.12, 0.45, 'vai'], [0, 0, 1, 0.24, 0.12, 0.85, 'vai'], [0, 0.22, 0.08, 1, 0.12, 0.62, 'vai'], [0.92, 0.22, 1, 1, 0.12, 0.62, 'vai'], ...legs(0.12, 'den', 0.04)] },
  ban_tra: { name: 'Bàn trà', room: 'Phòng khách', w: 1.0, d: 0.6, parts: [[0, 0, 1, 1, 0.38, 0.45, 'go'], [0.1, 0.1, 0.9, 0.9, 0, 0.38, 'go2']] },
  ke_tivi: { name: 'Kệ tivi', room: 'Phòng khách', w: 1.8, d: 0.4, parts: [[0, 0, 1, 1, 0, 0.5, 'go'], [0.2, 0.3, 0.8, 0.42, 0.5, 1.25, 'den']] },
  ban_an: { name: 'Bàn ăn 4–6 người', room: 'Bếp, ăn', w: 1.6, d: 0.9, parts: [[0, 0, 1, 1, 0.72, 0.76, 'go'], ...legs(0.72)] },
  ghe: { name: 'Ghế ăn', room: 'Bếp, ăn', w: 0.45, d: 0.45, parts: [[0, 0, 1, 1, 0.42, 0.46, 'go'], [0, 0, 1, 0.12, 0.46, 0.92, 'go'], ...legs(0.42, 'go2', 0.1)] },
  tu_bep: { name: 'Tủ bếp (dưới + trên)', room: 'Bếp, ăn', w: 2.4, d: 0.6, parts: [[0, 0, 1, 1, 0, 0.85, 'trang'], [0, 0, 1, 1, 0.85, 0.88, 'da'], [0, 0, 1, 0.6, 1.5, 2.2, 'trang']] },
  tu_lanh: { name: 'Tủ lạnh', room: 'Bếp, ăn', w: 0.7, d: 0.7, parts: [[0, 0, 1, 1, 0, 1.8, 'bac']] },
  bon_cau: { name: 'Bồn cầu', room: 'Vệ sinh', w: 0.4, d: 0.7, parts: [[0.1, 0, 0.9, 0.28, 0, 0.78, 'su'], [0.12, 0.28, 0.88, 1, 0, 0.4, 'su']] },
  lavabo: { name: 'Lavabo + gương', room: 'Vệ sinh', w: 0.6, d: 0.45, parts: [[0, 0, 1, 1, 0, 0.8, 'go2'], [0.08, 0.1, 0.92, 0.95, 0.8, 0.87, 'su'], [0.1, 0, 0.9, 0.04, 1.0, 1.7, 'kinh']] },
  khay_tam: { name: 'Khu tắm đứng', room: 'Vệ sinh', w: 0.9, d: 0.9, parts: [[0, 0, 1, 1, 0, 0.05, 'su'], [0, 0.97, 1, 1, 0.05, 2.0, 'kinh']] },
  bon_tam: { name: 'Bồn tắm', room: 'Vệ sinh', w: 1.6, d: 0.75, parts: [[0, 0, 1, 1, 0, 0.55, 'su']] },
  may_giat: { name: 'Máy giặt', room: 'Giặt phơi', w: 0.6, d: 0.6, parts: [[0, 0, 1, 1, 0, 0.85, 'trang']] },
  ban_lam_viec: { name: 'Bàn làm việc', room: 'Làm việc', w: 1.2, d: 0.6, parts: [[0, 0, 1, 1, 0.72, 0.75, 'go'], [0.65, 0, 1, 1, 0, 0.72, 'go2'], [0, 0, 0.04, 1, 0, 0.72, 'go2']] },
  ke_sach: { name: 'Kệ sách', room: 'Làm việc', w: 0.9, d: 0.35, parts: [[0, 0, 1, 1, 0, 2.0, 'go']] },
  ban_tho: { name: 'Bàn thờ', room: 'Phòng thờ', w: 1.2, d: 0.6, parts: [[0, 0, 1, 1, 0, 1.1, 'do'], [0.1, 0, 0.9, 0.5, 1.1, 1.35, 'do']] },
  cay_canh: { name: 'Chậu cây', room: 'Khác', w: 0.5, d: 0.5, parts: [[0.2, 0.2, 0.8, 0.8, 0, 0.4, 'chau'], [0, 0, 1, 1, 0.4, 1.3, 'la']] },
  tham: { name: 'Thảm', room: 'Khác', w: 2.0, d: 1.4, parts: [[0, 0, 1, 1, 0, 0.015, 'tham']] },
  xe_may: { name: 'Xe máy', room: 'Để xe', w: 0.7, d: 1.9, parts: [[0.3, 0.05, 0.7, 0.95, 0.25, 0.75, 'xe'], [0.32, 0.35, 0.68, 0.75, 0.75, 0.9, 'den'], [0.42, 0, 0.58, 0.1, 0, 0.6, 'den'], [0.42, 0.9, 0.58, 1, 0, 0.6, 'den']] },
  o_to: { name: 'Ô tô', room: 'Để xe', w: 1.8, d: 4.5, parts: [[0, 0, 1, 1, 0.2, 0.85, 'oto'], [0.06, 0.28, 0.94, 0.75, 0.85, 1.45, 'kinh']] },
};
export const FURN_KEYS = Object.keys(FURN);

// Vị trí 4 góc của món đồ trên mặt bằng, theo góc xoay (độ, bội số 90)
export function footprint(f) {
  const r = (((f.rot || 0) % 360) + 360) % 360, swap = r === 90 || r === 270;
  const w = swap ? f.d : f.w, d = swap ? f.w : f.d;
  return { x0: f.x - w / 2, x1: f.x + w / 2, z0: f.z - d / 2, z1: f.z + d / 2, w, d };
}

export function sanitizeFurn(list) {
  const n = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  return (Array.isArray(list) ? list : []).slice(0, 1000).filter((f) => f && FURN[f.type]).map((f) => ({
    id: String(f.id), type: f.type, x: n(f.x, -1000, 1000, 0), z: n(f.z, -1000, 1000, 0),
    w: n(f.w, 0.1, 10, FURN[f.type].w), d: n(f.d, 0.1, 10, FURN[f.type].d), rot: [0, 90, 180, 270].includes(+f.rot) ? +f.rot : 0,
  }));
}

// Gợi ý đồ theo tên phòng. rooms: kết quả findRooms (đa giác theo tim tường).
const RULES = [
  [/ngủ|ngu|master/i, ['giuong_doi', 'tu_ao']],
  [/khách|khach|sinh hoạt|sinh hoat/i, ['sofa', 'ke_tivi', 'ban_tra']],
  [/bếp|bep|ăn|an\b/i, ['tu_bep', 'tu_lanh', 'ban_an']],
  [/wc|vệ sinh|ve sinh|tắm|tam/i, ['bon_cau', 'lavabo']],
  [/làm việc|lam viec|đọc|doc|học|hoc/i, ['ban_lam_viec', 'ke_sach']],
  [/thờ|tho\b/i, ['ban_tho']],
  [/xe|gara|garage|sảnh|sanh/i, ['xe_may', 'xe_may']],
  [/giặt|giat|phơi|phoi/i, ['may_giat']],
];
// Ô vuông của món đồ nằm trọn trong phòng (cả 4 góc và tâm), cách tim tường một khoảng m
function inside(poly, fp, m) {
  const pts = [[fp.x0 - m, fp.z0 - m], [fp.x1 + m, fp.z0 - m], [fp.x0 - m, fp.z1 + m], [fp.x1 + m, fp.z1 + m], [(fp.x0 + fp.x1) / 2, (fp.z0 + fp.z1) / 2]];
  return pts.every(([x, z]) => pip(x, z, poly));
}
function pip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}
const overlap = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.z0 < b.z1 && a.z1 > b.z0;

// Gợi ý đồ theo tên phòng: thử đặt sát tường trên, dưới, trái, phải, giữa; nếu không vừa thì tìm chỗ trống
// gần nhất trong phòng (lưới 25 cm). Không đè lên đồ đã có (others) và không ra ngoài phòng.
export function suggestFor(room, uid, halfT = 0.1, others = []) {
  const rule = RULES.find(([re]) => re.test(room.name || ''));
  if (!rule) return [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of room.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = halfT + 0.03, placed = others.map(footprint), out = [];
  const ax = room.labelX ?? room.cx, az = room.labelZ ?? room.cz; // ưu tiên gần chỗ ghi tên phòng
  for (const type of rule[1]) {
    const F = FURN[type];
    let best = null;
    for (const rot of [0, 180, 90, 270]) {
      const swap = rot === 90 || rot === 270, w = swap ? F.d : F.w, d = swap ? F.w : F.d;
      // vị trí sát tường theo hướng lưng của món đồ
      const wallPos = { 0: [ax, z0 + m + d / 2], 180: [ax, z1 - m - d / 2], 90: [x1 - m - w / 2, az], 270: [x0 + m + w / 2, az] }[rot];
      for (let gx = x0 + m + w / 2; gx <= x1 - m - w / 2 + 1e-6; gx += 0.25) for (let gz = z0 + m + d / 2; gz <= z1 - m - d / 2 + 1e-6; gz += 0.25) {
        const cand = { x: gx, z: gz, w: F.w, d: F.d, rot };
        const fp = footprint(cand);
        if (!inside(room.poly, fp, m - halfT) || placed.some((q) => overlap(fp, q))) continue;
        // điểm: gần tường (lưng sát tường) + gần chỗ ghi tên phòng
        const score = Math.hypot(gx - wallPos[0], gz - wallPos[1]) + 0.3 * Math.hypot(gx - ax, gz - az);
        if (!best || score < best.score) best = { score, cand };
      }
    }
    if (!best) continue;
    const item = { id: uid('f'), type, x: Math.round(best.cand.x * 100) / 100, z: Math.round(best.cand.z * 100) / 100, w: F.w, d: F.d, rot: best.cand.rot };
    placed.push(footprint(item));
    out.push(item);
  }
  return out;
}
