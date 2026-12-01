// Bóc khối lượng từ dự án Tiến độ 4D (kết cấu, phần ngầm, biện pháp) và từ Mặt bằng (xây, trát, cửa).
// Mỗi dòng có diễn giải cách tính để kỹ sư kiểm tra. Đơn vị: m, m², m³, tấn.
import { layout } from '../layout.js';
import { wallLen, bounds, levelOf, findRooms } from '../floorplan/model.js';
import { FURN } from '../floorplan/furniture.js';

export const GROUPS = ['Phần ngầm', 'Phần thân', 'Bao che & hoàn thiện', 'Nội thất', 'Biện pháp thi công'];

export const DEFAULT_ASSUME = {
  col: 0.55, beamB: 0.3, beamH: 0.6, slabT: 0.2, coreT: 0.3,
  capA: 2.4, capH: 1.0, pileA: 0.4, pileL: 14, pilesPerCap: 4, dwT: 0.8, raftT: 0.6, leanT: 0.1,
  steel: { col: 180, beam: 160, slab: 100, core: 150, cap: 90, raft: 110, pile: 150, dw: 120 },
};
// Nhà phố (≤ 6 tầng, sàn ≤ 350 m², không hầm): cột, dầm, sàn nhỏ; cọc 250; không có vách lõi BTCT (thang xây).
export const DEFAULT_ASSUME_SMALL = {
  ...DEFAULT_ASSUME,
  col: 0.22, beamB: 0.22, beamH: 0.4, slabT: 0.12, coreT: 0,
  capA: 1.2, capH: 0.6, pileA: 0.25, pileL: 12, pilesPerCap: 2,
  steel: { ...DEFAULT_ASSUME.steel, col: 160, beam: 140, slab: 90 },
};
export const defaultAssume = (P) => structuredClone(layout(P).small ? DEFAULT_ASSUME_SMALL : DEFAULT_ASSUME);

// Đơn giá giả định để minh hoạ (đồng, đã gồm vật liệu + nhân công + máy). Người dùng sửa theo báo giá thực tế.
export const DEFAULT_PRICES = {
  coc: 520000, tuongvay: 6500000, dao: 160000, lot: 1250000,
  be_mong: 1650000, be_cot: 1750000, be_vach: 1750000, be_dam: 1700000, be_san: 1650000,
  cp_mong: 180000, cp_cot: 230000, cp_vach: 230000, cp_dam: 250000, cp_san: 220000,
  thep: 22000000, xay: 1850000, trat: 120000, son: 75000, kinh: 2600000, cua_di: 3200000, cua_so: 2200000, lat: 380000,
  gian_giao: 65000, luoi: 28000, chong: 9000,
  // Nội thất: giá một bộ/cái, mức phổ thông, minh hoạ
  nt_giuong_doi: 8000000, nt_giuong_don: 5000000, nt_tu_ao: 9000000, nt_ban_trang_diem: 3500000, nt_sofa: 15000000, nt_ban_tra: 3000000,
  nt_ke_tivi: 5000000, nt_ban_an: 6000000, nt_ghe: 1200000, nt_tu_bep: 30000000, nt_tu_lanh: 15000000, nt_bon_cau: 4500000, nt_lavabo: 4000000,
  nt_khay_tam: 6000000, nt_bon_tam: 12000000, nt_may_giat: 9000000, nt_ban_lam_viec: 3500000, nt_ke_sach: 3000000, nt_ban_tho: 12000000,
  nt_cay_canh: 800000, nt_tham: 2000000, nt_ghe_banh: 4500000, nt_den_cay: 1500000, nt_tu_giay: 3000000,
  nt_sofa_goc: 35000000, nt_don: 4000000, nt_ban_tra_tron: 9000000, nt_tranh: 3000000, nt_ban_an_da: 25000000, nt_ghe_an_boc: 3500000,
  nt_dao_bep: 30000000, nt_ghe_bar: 2500000, nt_den_chum: 8000000, nt_giuong_boc: 18000000, nt_tab_dau_giuong: 3000000,
};
// Đồ chỉ để minh hoạ bố trí, không đưa vào dự toán
const NOT_COSTED = new Set(['xe_may', 'o_to']);

const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const fmt = (v) => r(v, 2).toLocaleString('vi-VN');

// hasWalls: công trình đã có tường (mặt bằng vẽ tay hoặc DXF) thì không tính kính mặt dựng bao quanh nữa
export function structQty(P, A = DEFAULT_ASSUME, { hasWalls = false } = {}) {
  const A0 = A;
  const L = layout(P), items = [], B = P.base | 0, nF = P.floors, fh = P.fh || 3.6, bh = P.bh || 3.3;
  const add = (group, code, name, unit, qty, note, conc) => { if (qty > 0) items.push({ group, code, name, unit, qty: r(qty, 3), note, conc }); };
  const W = L.W, D = L.D, depth = B ? B * bh + 1 : 1.5;
  const allPts = (L.nx + 1) * (L.ny + 1);
  const caps = B ? allPts : L.points;
  const perim = 2 * (W + 5 + D + 5);

  /* Phần ngầm */
  const pileM = caps * A.pilesPerCap * A.pileL;
  add('Phần ngầm', 'coc', `Ép cọc BTCT ${A.pileA * 1000}×${A.pileA * 1000}`, 'm', pileM, `${caps} đài × ${A.pilesPerCap} cọc × ${A.pileL} m`);
  if (B) add('Phần ngầm', 'tuongvay', `Tường vây BTCT dày ${A.dwT} m`, 'm³', perim * (depth + 6) * A.dwT, `chu vi ${fmt(perim)} m × sâu ${fmt(depth + 6)} m × ${A.dwT} m`, ['dw', perim * (depth + 6) * A.dwT]);
  const digV = (W + 5) * (D + 5) * depth;
  add('Phần ngầm', 'dao', 'Đào đất hố móng bằng máy, vận chuyển', 'm³', digV, `${fmt(W + 5)} × ${fmt(D + 5)} × sâu ${fmt(depth)} m`);
  add('Phần ngầm', 'lot', `Bê tông lót móng dày ${A.leanT} m`, 'm³', (W + 2) * (D + 2) * A.leanT, `${fmt(W + 2)} × ${fmt(D + 2)} × ${A.leanT}`);
  const capV = caps * A.capA * A.capA * A.capH;
  add('Phần ngầm', 'be_mong', 'Bê tông đài cọc', 'm³', capV, `${caps} đài × ${A.capA}×${A.capA}×${A.capH} m`, ['cap', capV]);
  add('Phần ngầm', 'cp_mong', 'Cốp pha đài cọc', 'm²', caps * 4 * A.capA * A.capH, `${caps} đài × chu vi ${4 * A.capA} m × cao ${A.capH} m`);
  if (B) {
    const raftV = (W + 2) * (D + 2) * A.raftT;
    add('Phần ngầm', 'be_mong', `Bê tông sàn đáy hầm dày ${A.raftT} m`, 'm³', raftV, `${fmt(W + 2)} × ${fmt(D + 2)} × ${A.raftT}`, ['raft', raftV]);
  }

  /* Hình học một tầng */
  const coreArea = L.sx[L.core.ci] * L.sy[L.core.cj];
  let beamLen = 0;
  for (let j = 0; j <= L.ny; j++) for (let i = 0; i < L.nx; i++) if (L.on(i, j - 1) || L.on(i, j)) beamLen += L.sx[i];
  for (let i = 0; i <= L.nx; i++) for (let j = 0; j < L.ny; j++) if (L.on(i - 1, j) || L.on(i, j)) beamLen += L.sy[j];
  const slabA = L.area - coreArea;
  const coreLen = 5 * L.core.w; // 4 vách bao + 1 vách ngăn
  const facade = L.runs.reduce((s, g) => s + (g.b - g.a), 0);
  const netBeamH = A.beamH - A.slabT;

  /* Tầng hầm (toàn bộ khung bao) */
  if (B) {
    let bBeam = 0;
    for (let j = 0; j <= L.ny; j++) bBeam += W;
    for (let i = 0; i <= L.nx; i++) bBeam += D;
    const hc = bh - A.slabT;
    add('Phần ngầm', 'be_cot', `Bê tông cột tầng hầm ${A.col}×${A.col}`, 'm³', B * allPts * A.col * A.col * hc, `${B} tầng × ${allPts} cột × ${A.col}² × ${fmt(hc)} m`, ['col', B * allPts * A.col * A.col * hc]);
    add('Phần ngầm', 'cp_cot', 'Cốp pha cột tầng hầm', 'm²', B * allPts * 4 * A.col * hc, `${B} × ${allPts} × chu vi ${fmt(4 * A.col)} × ${fmt(hc)}`);
    add('Phần ngầm', 'be_dam', 'Bê tông dầm tầng hầm', 'm³', B * bBeam * A.beamB * netBeamH, `${B} × dài ${fmt(bBeam)} m × ${A.beamB} × ${fmt(netBeamH)}`, ['beam', B * bBeam * A.beamB * netBeamH]);
    add('Phần ngầm', 'cp_dam', 'Cốp pha dầm tầng hầm', 'm²', B * bBeam * (A.beamB + 2 * netBeamH), `${B} × ${fmt(bBeam)} × (${A.beamB} + 2×${fmt(netBeamH)})`);
    add('Phần ngầm', 'be_san', 'Bê tông sàn tầng hầm', 'm³', B * W * D * A.slabT, `${B} × ${fmt(W)} × ${fmt(D)} × ${A.slabT}`, ['slab', B * W * D * A.slabT]);
    add('Phần ngầm', 'cp_san', 'Cốp pha sàn tầng hầm', 'm²', B * W * D, `${B} × ${fmt(W)} × ${fmt(D)}`);
  }

  /* Phần thân */
  const hc = fh - A.slabT, np = L.points;
  const colV = nF * np * A.col * A.col * hc;
  add('Phần thân', 'be_cot', `Bê tông cột ${A.col}×${A.col}`, 'm³', colV, `${nF} tầng × ${np} cột × ${A.col}² × ${fmt(hc)} m`, ['col', colV]);
  const coreV = A.coreT > 0 ? nF * coreLen * A.coreT * fh : 0;
  add('Phần thân', 'be_vach', `Bê tông vách lõi thang dày ${A.coreT} m`, 'm³', coreV, `${nF} × dài ${fmt(coreLen)} m × ${A.coreT} × ${fh}`, ['core', coreV]);
  const beamV = nF * beamLen * A.beamB * netBeamH;
  add('Phần thân', 'be_dam', `Bê tông dầm ${A.beamB}×${A.beamH}`, 'm³', beamV, `${nF} × dài ${fmt(beamLen)} m × ${A.beamB} × ${fmt(netBeamH)} (trừ chiều dày sàn)`, ['beam', beamV]);
  const slabV = nF * slabA * A.slabT;
  add('Phần thân', 'be_san', `Bê tông sàn dày ${A.slabT} m`, 'm³', slabV, `${nF} × ${fmt(slabA)} m² (trừ ô lõi) × ${A.slabT}`, ['slab', slabV]);
  add('Phần thân', 'cp_cot', 'Cốp pha cột', 'm²', nF * np * 4 * A.col * hc, `${nF} × ${np} × ${fmt(4 * A.col)} × ${fmt(hc)}`);
  add('Phần thân', 'cp_vach', 'Cốp pha vách lõi (2 mặt)', 'm²', coreV ? nF * coreLen * 2 * fh : 0, `${nF} × ${fmt(coreLen)} × 2 × ${fh}`);
  add('Phần thân', 'cp_dam', 'Cốp pha dầm', 'm²', nF * beamLen * (A.beamB + 2 * netBeamH), `${nF} × ${fmt(beamLen)} × (${A.beamB} + 2×${fmt(netBeamH)})`);
  add('Phần thân', 'cp_san', 'Cốp pha sàn', 'm²', nF * slabA, `${nF} × ${fmt(slabA)}`);

  /* Cốt thép theo hàm lượng */
  const by = {};
  for (const it of items) if (it.conc) by[it.conc[0]] = (by[it.conc[0]] || 0) + it.conc[1];
  const names = { col: 'cột', beam: 'dầm', slab: 'sàn', core: 'vách', cap: 'đài', raft: 'sàn đáy', dw: 'tường vây' };
  let t = 0;
  const parts = [];
  for (const [k, v] of Object.entries(by)) { const kg = v * (A.steel[k] || 100); t += kg; parts.push(`${names[k]} ${fmt(v)} m³ × ${A.steel[k]} kg`); }
  const pileSteel = pileM * A.pileA * A.pileA * A.steel.pile;
  add('Phần thân', 'thep', 'Cốt thép các loại (ước tính theo hàm lượng)', 'tấn', t / 1000, parts.join('; ') + ' (không gồm thép cọc mua sẵn)');

  /* Xây, trát, cửa từ bản vẽ DXF đã nhập (mặt bằng điển hình × số tầng) */
  const AR = P.arch;
  if (AR && (AR.wallLen > 0 || AR.doors + AR.windows > 0)) {
    const src = AR.file ? `theo bản vẽ ${AR.file}` : 'theo bản vẽ đã nhập';
    const hw = fh - A0.beamH, doorA = AR.doors * 0.9 * 2.2, winA = AR.windows * 1.2 * 1.4;
    const net = Math.max(0, AR.wallLen * hw - doorA - winA);
    add('Bao che & hoàn thiện', 'xay', 'Xây tường gạch dày 200 mm (từ bản vẽ)', 'm³', nF * net * 0.2, `${src}: tường ${fmt(AR.wallLen)} m × cao ${fmt(hw)} m − ô cửa ${fmt(doorA + winA)} m² = ${fmt(net)} m²/tầng × ${nF} tầng × 0,2 m`);
    add('Bao che & hoàn thiện', 'trat', 'Trát tường 2 mặt (từ bản vẽ)', 'm²', nF * net * 2, `${fmt(net)} m²/tầng × 2 mặt × ${nF} tầng`);
    add('Bao che & hoàn thiện', 'son', 'Sơn tường 2 mặt (từ bản vẽ)', 'm²', nF * net * 2, `${fmt(net)} m²/tầng × 2 mặt × ${nF} tầng`);
    add('Bao che & hoàn thiện', 'cua_di', 'Cửa đi (từ bản vẽ, 0,9 × 2,2 m/bộ)', 'm²', nF * doorA, `${AR.doors} cửa/tầng × 1,98 m² × ${nF} tầng`);
    add('Bao che & hoàn thiện', 'cua_so', 'Cửa sổ (từ bản vẽ, 1,2 × 1,4 m/bộ)', 'm²', nF * winA, `${AR.windows} cửa sổ/tầng × 1,68 m² × ${nF} tầng`);
  }

  /* Bao che */
  const wallsKnown = hasWalls || (AR && AR.wallLen > 0);
  if (!wallsKnown && L.small) add('Bao che & hoàn thiện', 'kinh', 'Kính mặt tiền', 'm²', nF * W * (fh - 0.45) * 0.6, `${nF} tầng × mặt tiền ${fmt(W)} m × cao ${fmt(fh - 0.45)} m × 60% là kính (giả định; vẽ mặt bằng để tính tường, cửa thật)`);
  else if (!wallsKnown) add('Bao che & hoàn thiện', 'kinh', 'Kính mặt dựng', 'm²', nF * facade * (fh - 0.45), `${nF} tầng × chu vi ${fmt(facade)} m × cao ${fmt(fh - 0.45)} m (chưa có tường từ bản vẽ)`);

  /* Biện pháp thi công */
  const scaffH = Math.min(3, nF) * fh, scaffP = facade + 8 * 1.5 * 2;
  add('Biện pháp thi công', 'gian_giao', 'Giàn giáo bao che 3 tầng dưới (thuê trọn gói)', 'm²', scaffP * scaffH, `chu vi ngoài ${fmt(scaffP)} m × cao ${fmt(scaffH)} m`);
  add('Biện pháp thi công', 'luoi', 'Lưới bao che, lưới leo', 'm²', scaffP * (scaffH + 3 * fh + 1.5), `chu vi ${fmt(scaffP)} m × (${fmt(scaffH)} + lưới leo ${fmt(3 * fh + 1.5)}) m`);
  const props = Math.floor(W / 1.5) * Math.floor(D / 1.5);
  add('Biện pháp thi công', 'chong', 'Cây chống sàn luân chuyển 3 tầng (thuê theo cây·tháng)', 'cây·tháng', props * 3 * Math.max(1, Math.ceil((nF * (P.cyc || 7)) / 30)), `${props} cây/tầng × 3 tầng × ${Math.max(1, Math.ceil((nF * (P.cyc || 7)) / 30))} tháng`);
  return { items, meta: { W, D, area: L.area, floorArea: L.area * nF + (B ? W * D * B : 0), floors: nF, base: B, concrete: Object.values(by).reduce((a, b) => a + b, 0), pileSteel } };
}

// Cấu kiện kết cấu của một tầng (fl: -b là hầm b, 0..n-1 là tầng 1..n), cùng giả định với structQty
// để số ở Xem từng tầng khớp với Dự toán. Trả về { rows:[{ name, qty, unit, note }], conc, steel, area, W, D, h }.
export function floorQty(P, A = defaultAssume(P), fl = 0) {
  const L = layout(P), fh = P.fh || 3.6, bh = P.bh || 3.3, W = L.W, D = L.D, base = fl < 0;
  const h = base ? bh : fh, hc = h - A.slabT, netBeamH = A.beamH - A.slabT;
  const rows = [], st = A.steel || {};
  let conc = 0, steel = 0;
  const add = (name, qty, unit, note, vol, key) => {
    if (!(qty > 0)) return;
    rows.push({ name, qty: r(qty, 2), unit, note });
    if (vol) { conc += vol; steel += vol * (st[key] || 100); }
  };
  let nCol, beamLen, slabA, coreV = 0;
  if (base) {
    nCol = (L.nx + 1) * (L.ny + 1);
    beamLen = (L.ny + 1) * W + (L.nx + 1) * D;
    slabA = W * D;
  } else {
    nCol = L.points;
    beamLen = 0;
    for (let j = 0; j <= L.ny; j++) for (let i = 0; i < L.nx; i++) if (L.on(i, j - 1) || L.on(i, j)) beamLen += L.sx[i];
    for (let i = 0; i <= L.nx; i++) for (let j = 0; j < L.ny; j++) if (L.on(i - 1, j) || L.on(i, j)) beamLen += L.sy[j];
    slabA = L.area - L.sx[L.core.ci] * L.sy[L.core.cj];
    coreV = A.coreT > 0 ? 5 * L.core.w * A.coreT * fh : 0;
  }
  const colV = nCol * A.col * A.col * hc, beamV = beamLen * A.beamB * netBeamH, slabV = slabA * A.slabT;
  add(`Cột ${fmt(A.col)}×${fmt(A.col)} m`, nCol, 'cột', `${fmt(colV)} m³ bê tông, cao ${fmt(hc)} m`, colV, 'col');
  add(`Dầm ${fmt(A.beamB)}×${fmt(A.beamH)} m`, beamLen, 'm', `${fmt(beamV)} m³ bê tông`, beamV, 'beam');
  add(`Sàn dày ${fmt(A.slabT)} m`, slabA, 'm²', `${fmt(slabV)} m³ bê tông${base ? '' : ', trừ ô lõi'}`, slabV, 'slab');
  if (coreV) add(`Vách lõi dày ${fmt(A.coreT)} m`, coreV, 'm³', `dài ${fmt(5 * L.core.w)} m × cao ${fmt(fh)} m`, coreV, 'core');
  add('Cốp pha (cột, dầm, sàn' + (coreV ? ', vách' : '') + ')', nCol * 4 * A.col * hc + beamLen * (A.beamB + 2 * netBeamH) + slabA + (coreV ? 5 * L.core.w * 2 * fh : 0), 'm²', 'diện tích mặt tiếp xúc bê tông');
  return { rows, conc: r(conc, 2), steel: r(steel / 1000, 2), area: r(base ? W * D : L.area, 1), W: r(W, 2), D: r(D, 2), h };
}

// Xây, trát, sơn, cửa, lát nền từ mặt bằng vẽ tay. Cộng từng tầng (tầng vẽ riêng hoặc giống tầng dưới).
export function archQty(plan) {
  const items = [], H = plan.wallH, nF = plan.floors;
  const add = (code, name, unit, qty, note) => { if (qty > 0) items.push({ group: 'Bao che & hoàn thiện', code, name, unit, qty: r(qty, 3), note }); };
  const byT = {};
  let wallA = 0, doorA = 0, winA = 0, nDoor = 0, nWin = 0, floorA = 0, roomFloors = 0, bboxFloors = 0;
  for (let f = 1; f <= nF; f++) {
    const q = levelOf(plan, f);
    for (const w of q.walls) {
      const ops = q.openings.filter((o) => o.wall === w.id).reduce((s, o) => s + o.w * Math.min(o.h, H - o.sill), 0);
      const a = Math.max(0, wallLen(w) * H - ops);
      const k = Math.round(w.t * 1000);
      byT[k] = (byT[k] || 0) + a;
      wallA += a;
    }
    for (const o of q.openings) {
      if (o.type === 'door') { doorA += o.w * o.h; nDoor++; } else { winA += o.w * o.h; nWin++; }
    }
    const rooms = findRooms(q);
    if (rooms.length) { floorA += rooms.reduce((s, x) => s + x.area, 0); roomFloors++; }
    else { const b = bounds(q); if (!b.empty) { floorA += b.w * b.d; bboxFloors++; } }
  }
  const per = nF > 1 ? `cộng ${nF} tầng` : '1 tầng';
  for (const [k, a] of Object.entries(byT).sort((p, q) => q[0] - p[0])) add('xay', `Xây tường gạch dày ${k} mm`, 'm³', a * (k / 1000), `${fmt(a)} m² tường (đã trừ ô cửa, ${per}) × ${k / 1000} m`);
  add('trat', 'Trát tường 2 mặt', 'm²', wallA * 2, `${fmt(wallA)} m² × 2 mặt, ${per}`);
  add('son', 'Sơn tường 2 mặt', 'm²', wallA * 2, `${fmt(wallA)} m² × 2 mặt, ${per}`);
  add('cua_di', 'Cửa đi (khung + cánh)', 'm²', doorA, `${nDoor} cửa, ${per}`);
  add('cua_so', 'Cửa sổ (khung + kính)', 'm²', winA, `${nWin} cửa sổ, ${per}`);
  const how = bboxFloors ? (roomFloors ? `${roomFloors} tầng theo phòng (tim tường), ${bboxFloors} tầng theo khung bao` : 'theo khung bao (chưa có phòng khép kín)') : 'theo diện tích phòng, tim tường';
  add('lat', 'Lát nền gạch', 'm²', floorA, `${fmt(floorA)} m², ${per}, ${how}`);
  // Nội thất: đếm theo loại, ghi rõ từng tầng
  const cnt = {};
  for (let f = 1; f <= nF; f++) for (const it of levelOf(plan, f).furn || []) {
    if (NOT_COSTED.has(it.type) || !FURN[it.type]) continue;
    const c = (cnt[it.type] = cnt[it.type] || { n: 0, by: {} });
    c.n++; c.by[f] = (c.by[f] || 0) + 1;
  }
  for (const [k, c] of Object.entries(cnt)) items.push({ group: 'Nội thất', code: 'nt_' + k, name: FURN[k].name, unit: 'bộ', qty: c.n, note: Object.entries(c.by).map(([f, n]) => `tầng ${f}: ${n}`).join(', ') + ' (đặt ở Mặt bằng & 3D)' });
  return { items, meta: { floorArea: floorA, floors: nF } };
}

export function estimate(items, prices, { contingency = 5, vat = 10 } = {}) {
  const rows = items.map((it) => { const price = it.price ?? prices[it.code] ?? 0; return { ...it, price, amount: it.qty * price }; });
  const groups = GROUPS.map((g) => ({ name: g, rows: rows.filter((x) => x.group === g) })).filter((g) => g.rows.length).map((g) => ({ ...g, sum: g.rows.reduce((s, x) => s + x.amount, 0) }));
  const direct = groups.reduce((s, g) => s + g.sum, 0);
  const cont = (direct * contingency) / 100;
  const vatV = ((direct + cont) * vat) / 100;
  return { groups, direct, cont, vat: vatV, total: direct + cont + vatV };
}
