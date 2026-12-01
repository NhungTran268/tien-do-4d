// Bày nội thất theo bộ: mỗi loại phòng là một bộ đồ có quan hệ với nhau và khoảng cách sử dụng
// (sofa nhìn về kệ tivi, bàn trà trước sofa, ghế quanh bàn ăn, tab hai bên giường…).
// Thử lần lượt 4 bức tường làm "tường chính", chấm điểm từng phương án, chọn phương án tốt nhất.
// Toạ độ mặt bằng: x sang phải, z xuống dưới, mét. Góc xoay rot (0/90/180/270): lưng món đồ áp về
// tường trên / phải / dưới / trái (giống footprint trong furniture.js).
import { FURN } from './furniture.js';

const r2 = (v) => Math.round(v * 100) / 100;

// Khối va chạm của từng món (theo tỉ lệ 0–1 của w, d). Mặc định cả khung. Sofa góc là chữ L.
const HIT = { sofa_goc: [[0, 0, 1, 0.5], [0, 0.5, 0.33, 1]] };
// Đồ treo trần, treo tường hoặc trải sàn: không tính va chạm với đồ khác
const LOOSE = new Set(['den_chum', 'tham', 'tranh']);
// Đồ cao, không nên che cửa sổ
const TALL = new Set(['tu_ao', 'tu_lanh', 'ke_sach', 'tu_bep', 'tu_giay']);

// Các ô chữ nhật (trục song song) mà món đồ chiếm trên mặt bằng
export function boxes(it) {
  const th = (((it.rot || 0) % 360) + 360) % 360 * Math.PI / 180, c = Math.round(Math.cos(th)), s = Math.round(Math.sin(th));
  return (HIT[it.type] || [[0, 0, 1, 1]]).map(([a0, b0, a1, b1]) => {
    const pts = [[a0, b0], [a1, b1]].map(([a, b]) => {
      const lx = (a - 0.5) * it.w, lz = (b - 0.5) * it.d;
      return [it.x + lx * c - lz * s, it.z + lx * s + lz * c];
    });
    return { x0: Math.min(pts[0][0], pts[1][0]), x1: Math.max(pts[0][0], pts[1][0]), z0: Math.min(pts[0][1], pts[1][1]), z1: Math.max(pts[0][1], pts[1][1]) };
  });
}
const hit = (a, b, g = 0) => a.x0 < b.x1 - g && a.x1 > b.x0 + g && a.z0 < b.z1 - g && a.z1 > b.z0 + g;

function pip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}

// Loại phòng từ tên phòng
export function roomKind(name = '') {
  const n = name.toLowerCase();
  if (/ngủ|ngu\b|master/.test(n)) return 'ngu';
  if (/khách|khach|sinh hoạt|sinh hoat/.test(n)) return 'khach';
  if (/bếp|bep/.test(n)) return 'bep';
  if (/(^|\s)ăn(\s|$)|phòng ăn|an uống|an uong/.test(n)) return 'an';
  if (/wc|vệ sinh|ve sinh|tắm|tam\b/.test(n)) return 'wc';
  if (/làm việc|lam viec|đọc|doc sach|học|hoc\b/.test(n)) return 'lamviec';
  if (/thờ|tho\b/.test(n)) return 'tho';
  if (/giặt|giat|phơi|phoi/.test(n)) return 'giat';
  if (/xe|gara|garage|sảnh|sanh/.test(n)) return 'xe';
  return '';
}

// Khung toạ độ theo một bức tường: u chạy dọc tường, v vuông góc từ tường vào trong phòng
const SIDES = ['top', 'right', 'bottom', 'left'];
const THETA = { top: 0, right: 90, bottom: 180, left: 270 };
const OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
function frame(R, side) {
  const th = THETA[side], c = Math.round(Math.cos(th * Math.PI / 180)), s = Math.round(Math.sin(th * Math.PI / 180));
  const o = { top: [R.x0, R.z0], right: [R.x1, R.z0], bottom: [R.x1, R.z1], left: [R.x0, R.z1] }[side];
  const L = side === 'top' || side === 'bottom' ? R.x1 - R.x0 : R.z1 - R.z0;
  const P = side === 'top' || side === 'bottom' ? R.z1 - R.z0 : R.x1 - R.x0;
  return { side, th, L, P, at: (u, v) => [o[0] + c * u - s * v, o[1] + s * u + c * v] };
}

class Board {
  constructor(room, ctx) {
    this.room = room; this.ctx = ctx; this.items = []; this.penalty = 0;
    this.fixed = (ctx.others || []).filter((f) => FURN[f.type] && !LOOSE.has(f.type)).flatMap(boxes);
  }
  // Đặt món đồ trong khung F: tâm cách đầu tường u, cách tường v; lr là góc xoay so với khung (0 = lưng áp tường)
  put(F, type, u, v, lr = 0, size = {}) {
    const Fu = FURN[type];
    if (!Fu) return null;
    const [x, z] = F.at(u, v);
    const it = { type, x: r2(x), z: r2(z), w: size.w || Fu.w, d: size.d || Fu.d, rot: (F.th + lr) % 360 };
    if (!this.ok(it)) return null;
    this.items.push(it);
    return it;
  }
  ok(it) {
    const bs = boxes(it), m = this.ctx.margin;
    for (const b of bs) {
      for (const [x, z] of [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]]) {
        const ins = [[x, z], [x - Math.sign(x - this.room.cx) * m, z - Math.sign(z - this.room.cz) * m]].some(([px, pz]) => pip(px, pz, this.room.poly));
        if (!ins) return false;
      }
    }
    // trong khung phòng đã thu vào (tránh tường)
    const R = this.ctx.R;
    for (const b of bs) if (b.x0 < R.x0 - 1e-6 || b.x1 > R.x1 + 1e-6 || b.z0 < R.z0 - 1e-6 || b.z1 > R.z1 + 1e-6) return false;
    if (LOOSE.has(it.type)) return true;
    for (const b of bs) {
      if (this.fixed.some((q) => hit(b, q, 0.01))) return false;
      if (this.items.some((o) => !LOOSE.has(o.type) && boxes(o).some((q) => hit(b, q, 0.01)))) return false;
      if ((this.ctx.doors || []).some((dz) => hit(b, dz))) return false;
    }
    // đồ cao che cửa sổ: vẫn cho đặt nhưng trừ điểm
    if (TALL.has(it.type)) for (const w of this.ctx.windows || []) if (bs.some((b) => hit(b, w))) this.penalty += 2;
    return true;
  }
}

/* ===== Các bộ đồ. Mỗi hàm nhận khung tường chính F, trả về điểm (hoặc -1 nếu không bày được món chính) ===== */
function living(B, F, R, cu) {
  const { L, P } = F;
  if (P < 2.4 || L < 2) return -1;
  const area = L * P;
  const sofaT = L >= 3.6 && P >= 3.8 && area >= 16 ? 'sofa_goc' : L >= 2.6 ? 'sofa' : null;
  let score = 0, seat = 0.9, sofaW = 0;
  if (sofaT) {
    const S = FURN[sofaT];
    if (!B.put(F, sofaT, cu, S.d / 2 + 0.02)) return -1;
    seat = sofaT === 'sofa_goc' ? 0.95 : 0.9; sofaW = S.w; score += 6;
  } else {
    if (!B.put(F, 'ghe_banh', cu - 0.5, 0.45) || !B.put(F, 'ghe_banh', cu + 0.5, 0.45)) return -1;
    seat = 0.85; sofaW = 2; score += 4;
  }
  const tT = sofaT === 'sofa_goc' ? 'ban_tra_tron' : 'ban_tra', T = FURN[tT];
  const tv = seat + 0.45 + T.d / 2;
  const tvRoom = P - 0.42 - (seat + 0.45 + T.d + 0.4) >= 0; // còn chỗ cho kệ tivi ở tường đối diện
  if (B.put(F, tT, cu, tv)) score += 3;
  if (B.put(F, 'tham', cu, tv, 0, { w: Math.min(2.6, sofaW + 0.2), d: Math.min(2, T.d + 1.2) })) score += 1;
  // ghế bành đặt chéo cạnh bàn trà, quay vào bàn
  const ax = T.w / 2 + 0.35 + 0.42;
  if (B.put(F, 'ghe_banh', cu + ax, tv, 90)) score += 2;
  else if (sofaT !== 'sofa_goc' && B.put(F, 'ghe_banh', cu - ax, tv, 270)) score += 2;
  // kệ tivi ở tường đối diện, khoảng nhìn ≥ 1,8 m
  if (tvRoom || P - seat >= 2.2) { const O = frame(R, OPP[F.side]); if (P - seat - 0.4 >= 1.8 && B.put(O, 'ke_tivi', O.L - cu, 0.22)) score += 3; }
  if (B.put(F, 'tranh', cu, 0.04)) score += 0.5;
  // cây và đèn cây đứng hai đầu sofa
  if (B.put(F, 'cay_canh', cu + sofaW / 2 + 0.3, 0.3) || B.put(F, 'cay_canh', cu - sofaW / 2 - 0.3, 0.3)) score += 1;
  if (B.put(F, 'den_cay', cu - sofaW / 2 - 0.25, 0.25) || B.put(F, 'den_cay', cu + sofaW / 2 + 0.25, 0.25)) score += 0.5;
  return score;
}

function kitchen(B, F, R, withCounter = true, cu = F.L / 2) {
  const { L, P } = F;
  if (P < 2.2 || L < 1.8) return -1;
  let score = 0, v0 = 0.3;
  if (withCounter) {
    // tủ lạnh ở đầu tường, tủ bếp chạy dọc tường chính
    const cw = Math.max(1.6, Math.min(3.6, L - 0.8));
    if (!B.put(F, 'tu_bep', 0.78 + cw / 2, 0.3, 0, { w: r2(cw) })) {
      if (!B.put(F, 'tu_bep', L / 2, 0.3, 0, { w: r2(Math.max(1.4, Math.min(3.6, L - 0.2))) })) return -1;
    } else if (B.put(F, 'tu_lanh', 0.37, 0.36)) score += 2;
    score += 5; v0 = 0.6 + 1.0; // lối đi trước tủ bếp ≥ 1 m
    // đảo bếp khi phòng sâu
    if (P >= 7 && L >= 3.4) {
      const iw = Math.min(2.2, L - 1.6);
      if (B.put(F, 'dao_bep', L / 2, v0 + 0.45, 0, { w: r2(iw) })) {
        score += 3; v0 += 0.9;
        const n = Math.max(1, Math.min(3, Math.floor(iw / 0.55)));
        for (let i = 0; i < n; i++) if (B.put(F, 'ghe_bar', L / 2 - ((n - 1) * 0.55) / 2 + i * 0.55, v0 + 0.25, 180)) score += 0.5;
        v0 += 0.5 + 0.9;
      }
    }
  }
  // bàn ăn ở phần còn lại, ghế hai bên, đèn chùm giữa bàn
  const freeP = P - v0;
  const big = L >= 4.4 && freeP >= 3.3;
  const tT = big ? 'ban_an_da' : 'ban_an', T = FURN[tT], cT = big ? 'ghe_an_boc' : 'ghe', C = FURN[cT];
  for (const along of [true, false]) {
    const tl = along ? T.w : T.d, td = along ? T.d : T.w; // chiều dọc tường / vào trong
    const need = td + 2 * (C.d + 0.25);
    if (freeP < need && !(along && freeP >= td + C.d + 0.4)) continue;
    const vc = v0 + Math.max(C.d + 0.25 + td / 2, freeP / 2);
    const table = B.put(F, tT, cu, vc, along ? 0 : 90);
    if (!table) continue;
    score += 4;
    const n = Math.max(1, Math.min(big ? 5 : 3, Math.floor((tl - 0.1) / 0.6)));
    for (const sgn of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = -((n - 1) * 0.6) / 2 + i * 0.6, b = sgn * (td / 2 + C.d / 2 + 0.03);
      // ghế quay mặt vào bàn: bàn dọc tường thì ghế ở hai phía trước/sau, bàn vuông góc thì ở hai bên
      const ok = along ? B.put(F, cT, cu + a, vc + b, sgn < 0 ? 0 : 180) : B.put(F, cT, cu + b, vc + a, sgn < 0 ? 270 : 90);
      if (ok) score += 0.6;
    }
    if (B.put(F, 'den_chum', cu, vc)) score += 0.5;
    break;
  }
  return score;
}

function bedroom(B, F, R, cu) {
  const { L, P } = F;
  if (P < 2.4 || L < 1.6) return -1;
  const bT = L >= 3.4 && P >= 3.8 ? 'giuong_boc' : L >= 2.4 && P >= 2.8 ? 'giuong_doi' : 'giuong_don', Bd = FURN[bT];
  if (!B.put(F, bT, cu, Bd.d / 2 + 0.02)) return -1;
  let score = 6 + (bT === 'giuong_boc' ? 3 : bT === 'giuong_doi' ? 2.5 : 0); // ưu tiên giường đôi khi vừa
  const tab = FURN.tab_dau_giuong;
  for (const sgn of [-1, 1]) if (B.put(F, 'tab_dau_giuong', cu + sgn * (Bd.w / 2 + 0.05 + tab.w / 2), tab.d / 2 + 0.02)) score += 1;
  // tủ áo: tường đối diện nếu còn ≥ 0,7 m lối đi, nếu không thì tường bên, sát góc xa đầu giường
  const tw = (len) => r2(Math.max(1, Math.min(2.2, len - 0.4)));
  const O = frame(R, OPP[F.side]);
  let wardrobe = P - Bd.d - 0.6 >= 0.75 && B.put(O, 'tu_ao', O.L / 2, 0.31, 0, { w: tw(O.L) });
  if (!wardrobe) for (const s of [SIDES[(SIDES.indexOf(F.side) + 1) % 4], SIDES[(SIDES.indexOf(F.side) + 3) % 4]]) {
    const S = frame(R, s), w = tw(Math.min(S.L, S.L - Bd.d - 0.1));
    if (w < 1) continue;
    for (const u of [S.L - w / 2 - 0.05, w / 2 + 0.05]) if ((wardrobe = B.put(S, 'tu_ao', u, 0.31, 0, { w }))) break;
    if (wardrobe) break;
  }
  if (wardrobe) score += 3;
  if (L * P >= 13) for (const s of SIDES) { const S = frame(R, s); if (B.put(S, 'ban_trang_diem', S.L / 2, 0.24)) { score += 1; break; } }
  if (B.put(F, 'tham', cu, Bd.d * 0.75, 0, { w: Math.min(L - 0.4, Bd.w + 0.8), d: 1.4 })) score += 0.3;
  return score;
}

// Đặt lần lượt các món sát tường theo thứ tự ưu tiên (WC, giặt, thờ, làm việc, xe)
function along(B, R, list) {
  let score = 0;
  for (const [type, need, opts = {}] of list) {
    let done = false;
    for (const s of opts.sides || SIDES) {
      const F = frame(R, s), T = FURN[type], w = opts.w ? Math.min(opts.w, F.L - 0.2) : T.w;
      const us = opts.center ? [F.L / 2] : Array.from({ length: Math.max(1, Math.floor((F.L - w) / 0.1) + 1) }, (_, i) => w / 2 + 0.02 + i * 0.1);
      for (const u of us) if (B.put(F, type, u, (opts.d || T.d) / 2 + 0.02, 0, opts.w ? { w: r2(w) } : {})) { done = true; break; }
      if (done) break;
    }
    if (done) score += need ? 3 : 1; else if (need) return -1;
  }
  return score;
}

const PLANS = {
  khach: (B, F, R, cu) => living(B, F, R, cu),
  bep: (B, F, R, cu) => kitchen(B, F, R, true, cu),
  an: (B, F, R, cu) => kitchen(B, F, R, false, cu),
  ngu: (B, F, R, cu) => bedroom(B, F, R, cu),
  wc: (B, F, R) => along(B, R, [['bon_cau', true], ['lavabo', false], ['khay_tam', false]].filter(([t]) => t !== 'khay_tam' || (R.x1 - R.x0) * (R.z1 - R.z0) >= 3.2)),
  giat: (B, F, R) => along(B, R, [['may_giat', true], ['may_giat', false]]),
  tho: (B, F, R) => along(B, R, [['ban_tho', true, { sides: [F.side], center: true }], ['cay_canh', false]]),
  lamviec: (B, F, R) => along(B, R, [['ban_lam_viec', true, { sides: [F.side] }], ['ke_sach', false], ['cay_canh', false]]),
  xe: (B, F, R) => {
    const L = F.L, P = F.P;
    if (L >= 2.6 && P >= 5.2 && B.put(F, 'o_to', L / 2, 4.5 / 2 + 0.3)) return 8;
    let n = 0;
    for (let u = 0.45; u + 0.35 <= L; u += 0.85) if (B.put(F, 'xe_may', u, 0.97)) n++;
    return n ? n : -1;
  },
};

// Bày đồ cho một phòng. ctx: { halfT, doors:[{x0,x1,z0,z1}], windows:[{x0,x1,z0,z1}], others: đồ đã có, uid }
export function arrangeRoom(room, ctx = {}) {
  const kind = roomKind(room.name);
  const plan = PLANS[kind];
  if (!plan) return [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of room.poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const m = (ctx.halfT ?? 0.1) + 0.03;
  const R = { x0: x0 + m, x1: x1 - m, z0: z0 + m, z1: z1 - m };
  if (R.x1 - R.x0 < 0.8 || R.z1 - R.z0 < 0.8) return [];
  let best = null;
  const centred = new Set(['khach', 'bep', 'an', 'ngu']).has(kind);
  for (const side of SIDES) {
    const F0 = frame(R, side);
    // vị trí tâm bộ đồ dọc tường chính: ưu tiên giữa tường, rồi dò dọc tường (phòng chữ L, cửa lệch)
    const cus = centred ? [F0.L / 2, ...Array.from({ length: Math.max(0, Math.floor((F0.L - 1) / 0.15) + 1) }, (_, i) => 0.5 + i * 0.15)] : [F0.L / 2];
    for (const cu of cus) {
      const B = new Board(room, { ...ctx, R, margin: m });
      const s = plan(B, frame(R, side), R, cu);
      if (s < 0) continue;
      const total = s - B.penalty + B.items.length * 0.01 - 0.05 * Math.abs(cu - F0.L / 2);
      if (!best || total > best.total) best = { total, items: B.items };
    }
  }
  const uid = ctx.uid || ((p) => p + Math.random().toString(36).slice(2, 9));
  return best ? best.items.map((it) => ({ id: uid('f'), ...it })) : [];
}

// Vùng cửa đi (không được đặt đồ, kể cả phía cánh mở) và cửa sổ, từ tường và ô cửa của mặt bằng
export function openingZones(plan) {
  const doors = [], windows = [];
  for (const o of plan.openings || []) {
    const w = (plan.walls || []).find((x) => x.id === o.wall);
    if (!w) continue;
    const L = Math.hypot(w.x2 - w.x1, w.z2 - w.z1) || 1, dx = (w.x2 - w.x1) / L, dz = (w.z2 - w.z1) / L;
    const cx = w.x1 + dx * o.u, cz = w.z1 + dz * o.u;
    const a = o.w / 2 + (o.type === 'door' ? 0.1 : 0), b = o.type === 'door' ? Math.min(1.2, o.w) + 0.1 : 0.45;
    const ex = Math.abs(dx) * a + Math.abs(dz) * b, ez = Math.abs(dz) * a + Math.abs(dx) * b;
    (o.type === 'door' ? doors : windows).push({ x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez });
  }
  return { doors, windows };
}
