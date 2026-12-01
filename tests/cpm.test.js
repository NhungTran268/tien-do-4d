import test from 'node:test';
import assert from 'node:assert/strict';
import { cpm } from '../src/cpm.js';
import { buildTasks } from '../src/wbs.js';
import { normalizeParams, layout, presetMask } from '../src/layout.js';

const task = (id, dur, preds = [], crew = 1) => ({ id, name: 'T' + id, dur, preds, crew });

test('FS nối tiếp: tổng thời gian = tổng các việc, tất cả găng', () => {
  const T = [task(0, 3), task(1, 4, [[0, 'FS', 0]]), task(2, 2, [[1, 'FS', 0]])];
  const { end } = cpm(T);
  assert.equal(end, 9);
  assert.ok(T.every((t) => t.crit));
});

test('Nhánh song song có dự trữ', () => {
  const T = [task(0, 2), task(1, 5, [[0, 'FS', 0]]), task(2, 2, [[0, 'FS', 0]]), task(3, 1, [[1, 'FS', 0], [2, 'FS', 0]])];
  cpm(T);
  assert.equal(T[2].fl, 3);
  assert.equal(T[1].crit, true);
  assert.equal(T[2].crit, false);
});

test('SS kèm lag', () => {
  const T = [task(0, 10), task(1, 4, [[0, 'SS', 2]])];
  const { end } = cpm(T);
  assert.equal(T[1].es, 2);
  assert.equal(end, 10);
  assert.equal(T[1].fl, 4);
});

test('FS kèm lag', () => {
  const T = [task(0, 3), task(1, 2, [[0, 'FS', 1]])];
  assert.equal(cpm(T).end, 6);
});

test('Nhân lực cộng đúng theo ngày', () => {
  const T = [task(0, 2, [], 5), task(1, 2, [[0, 'SS', 1]], 3)];
  assert.deepEqual(cpm(T).res, [5, 8, 3]);
});

test('WBS mẫu: không vòng lặp, có đường găng, dự trữ không âm', () => {
  for (const base of [0, 1, 2]) {
    const { T } = buildTasks(normalizeParams({ floors: 12, base, bx: 5, by: 4, span: 6, cyc: 7 }));
    T.forEach((t) => t.preds.forEach(([p]) => assert.ok(p < t.id)));
    cpm(T);
    assert.ok(T.some((t) => t.crit));
    assert.ok(T.every((t) => t.fl >= 0));
  }
});

test('Mặt bằng: dự án cũ (bx, by, shape) được chuyển sang nhịp + ô sàn', () => {
  const p = normalizeParams({ bx: 5, by: 4, span: 6, shape: 'U' });
  assert.deepEqual(p.sx, [6, 6, 6, 6, 6]);
  assert.equal(p.mask[3], '11011');
});

test('Mặt bằng: nhịp không đều, diện tích và biên', () => {
  const p = normalizeParams({ sx: [6, 8.4, 6], sy: [7.2, 7.2], mask: ['111', '111'] });
  const L = layout(p);
  assert.equal(L.W, 20.4);
  assert.equal(L.D, 14.4);
  assert.ok(Math.abs(L.area - 20.4 * 14.4) < 1e-9);
  assert.equal(L.runs.length, 4);
  assert.equal(L.points, 12);
});

test('Mặt bằng chữ L có 6 cạnh biên', () => {
  const L = layout(normalizeParams({ sx: [6, 6], sy: [6, 6], mask: presetMask('L', 2, 2) }));
  assert.equal(L.runs.length, 6);
});

test('Vùng phủ cẩu: tầm với nhỏ thì báo ô ngoài tầm', () => {
  const p = normalizeParams({ sx: [6, 6, 6, 6, 6], sy: [6, 6, 6], mask: presetMask('R', 5, 3), equip: { tc1: { x: 0, z: 0, r: 15 }, tc2: { x: 0, z: 0, r: 15 } } });
  assert.ok(layout(p).uncovered.length > 0);
  p.equip.tc1.r = 60;
  assert.equal(layout(p).uncovered.length, 0);
});

import { readFileSync } from 'node:fs';
import { dxfToPlan } from '../src/dxf.js';

test('DXF (mm, lớp TRUC, cột dạng block): nhịp không đều và mặt bằng chữ L', () => {
  const r = dxfToPlan(readFileSync(new URL('./fixtures/mat-bang-mm.dxf', import.meta.url), 'utf8'));
  assert.deepEqual(r.sx, [6, 8.4, 6, 8.4]);
  assert.deepEqual(r.sy, [7.2, 7.2, 7.2]);
  assert.equal(r.report.unit, 'mm');
  assert.deepEqual(r.mask, ['1110', '1111', '1111']);
});

test('DXF chỉ có cột (m): suy lưới trục từ vị trí cột', () => {
  const r = dxfToPlan(readFileSync(new URL('./fixtures/chi-co-cot-m.dxf', import.meta.url), 'utf8'));
  assert.deepEqual(r.sx, [6, 6, 6]);
  assert.deepEqual(r.sy, [8, 8]);
  assert.equal(r.report.source, 'vị trí cột');
});

import { samplePlan, sanitize, wallPieces } from '../src/floorplan/model.js';
import { planToDxf } from '../src/floorplan/dxfOut.js';

test('Mặt bằng mẫu: xuất DXF rồi đọc lại ra lưới cột 5 m × (6; 5; 3,5; 3,5)', () => {
  const r = dxfToPlan(planToDxf(samplePlan()));
  assert.deepEqual(r.sx, [5]);
  assert.deepEqual(r.sy, [6, 5, 3.5, 3.5]);
  assert.equal(r.report.matched, 10);
});

test('Tường có cửa sổ tách thành phần dưới bậu và trên lanh tô', () => {
  const p = samplePlan();
  const back = p.walls[0];
  const pcs = wallPieces(p, back, 3.3);
  assert.ok(pcs.some(([, , y0, y1]) => y0 === 0 && y1 === 0.9));
  assert.ok(pcs.some(([, , y0]) => Math.abs(y0 - 2.3) < 1e-9));
});

test('File mặt bằng: loại dữ liệu sai, giữ dữ liệu đúng', () => {
  const p = sanitize({ format: 'skyline4d-matbang', name: 'x', walls: [{ id: 'a', x1: 0, z1: 0, x2: 5, z2: 0 }, { id: 'b', x1: 1, z1: 1, x2: 1, z2: 1 }], openings: [{ id: 'o', wall: 'zz', type: 'door' }] });
  assert.equal(p.walls.length, 1);
  assert.equal(p.openings.length, 0);
  assert.throws(() => sanitize({ format: 'khac' }));
});

import { structQty, archQty, estimate, DEFAULT_PRICES } from '../src/qto/quantities.js';

test('Khối lượng kết cấu: khung 2 × 1 nhịp 6 m, 3 tầng, không hầm (tính tay)', () => {
  const P = normalizeParams({ sx: [6, 6], sy: [6], mask: ['11'], floors: 3, base: 0, fh: 3.6, cyc: 7 });
  const { items } = structQty(P);
  const q = (name) => items.find((i) => i.name.startsWith(name)).qty;
  assert.equal(q('Bê tông dầm'), 15.12); // 3 × 42 m × 0,3 × 0,4
  assert.equal(q('Bê tông cột 0.55'), 18.513); // 3 × 6 × 0,3025 × 3,4
  assert.equal(q('Bê tông sàn'), 21.6); // 3 × (72 − 36 lõi) × 0,2
  assert.equal(q('Ép cọc'), 336); // 6 đài × 4 × 14
  assert.ok(!items.some((i) => i.code === 'tuongvay'));
});

test('Khối lượng kiến trúc: tường trừ ô cửa, dự toán cộng đúng', () => {
  const plan = { wallH: 3, floors: 2, walls: [{ id: 'a', x1: 0, z1: 0, x2: 10, z2: 0, t: 0.2 }], openings: [{ id: 'o', wall: 'a', type: 'window', u: 5, w: 2, h: 1.5, sill: 0.9 }], cols: [], labels: [] };
  const { items } = archQty(plan);
  const xay = items.find((i) => i.code === 'xay');
  assert.equal(xay.qty, 10.8); // 2 × (30 − 3) × 0,2
  const e = estimate(items, DEFAULT_PRICES, { contingency: 10, vat: 0 });
  assert.ok(Math.abs(e.total - e.direct * 1.1) < 1e-6);
});

test('DXF lớn (≈ 600 nghìn nét) không tràn bộ nhớ gọi hàm', () => {
  const out = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
  const line = (l, x1, y1, x2, y2) => out.push('0', 'LINE', '8', l, '10', x1, '20', y1, '11', x2, '21', y2);
  for (const x of [0, 8000, 16000, 24000]) line('A-GRID', x, -2000, x, 18000);
  for (const y of [0, 8000, 16000]) line('A-GRID', -2000, y, 26000, y);
  for (let i = 0; i < 600000; i++) line('FURN', (i * 7) % 24000, (i * 13) % 16000, ((i * 7) % 24000) + 300, ((i * 13) % 16000) + 200);
  out.push('0', 'ENDSEC', '0', 'EOF');
  const r = dxfToPlan(out.join('\n'));
  assert.deepEqual(r.sx, [8, 8, 8]);
  assert.deepEqual(r.sy, [8, 8]);
});

test('File không phải DXF báo lỗi tiếng Việt, không treo', () => {
  assert.throws(() => dxfToPlan('AutoCAD Binary DXF\r\n\x1a\x00'), /nhị phân/);
  assert.throws(() => dxfToPlan('xin chao'), /DXF/);
});

test('DXF nội thất nhà phố: bỏ qua khung tên và đồ nội thất xoay, lấy lưới theo cột', () => {
  const r = dxfToPlan(readFileSync(new URL('./fixtures/noi-that-nha-pho.dxf', import.meta.url), 'utf8'));
  assert.deepEqual(r.sx, [4.2, 4.2, 4.2, 3.6]);
  assert.deepEqual(r.sy, [5.3, 5.3]);
  assert.equal(r.report.matched, 15);
  assert.deepEqual(r.mask, ['1111', '1111']);
});

test('DXF nội thất: lấy chiều dài tường để bóc xây, trát vào dự toán', () => {
  const r = dxfToPlan(readFileSync(new URL('./fixtures/noi-that-nha-pho.dxf', import.meta.url), 'utf8'));
  assert.ok(r.arch.wallLen > 50 && r.arch.wallLen < 70, 'tường ≈ chu vi 54 m + vách 6 m: ' + r.arch.wallLen);
  const P = normalizeParams({ sx: r.sx, sy: r.sy, mask: r.mask, floors: 4, base: 0, fh: 3.6, cyc: 7, arch: { ...r.arch, file: 'x.dxf' } });
  const { items } = structQty(P);
  const xay = items.find((i) => i.code === 'xay');
  assert.ok(xay && xay.qty > 0);
  assert.match(xay.note, /x\.dxf/);
});

test('DXF có lớp tường: trả đoạn tường để dựng 4D; nhà nhỏ chuyển chế độ nhà phố', () => {
  const r = dxfToPlan(readFileSync(new URL('./fixtures/noi-that-nha-pho.dxf', import.meta.url), 'utf8'));
  assert.ok(r.arch.walls.length >= 8);
  const P = normalizeParams({ sx: r.sx, sy: r.sy, mask: r.mask, floors: 4, base: 0, fh: 3.6, cyc: 10, arch: r.arch });
  assert.equal(P.arch.walls.length, r.arch.walls.length);
  assert.equal(layout(P).small, true);
  const { T } = buildTasks(P);
  assert.ok(T.some((t) => t.name.startsWith('Xây tường bao')));
  assert.ok(!T.some((t) => /cẩu tháp/.test(t.name)));
  assert.equal(layout(normalizeParams({ ...P, floors: 12 })).small, false);
});

import { renderBody, renderHead } from '../site/home.mjs';

test('Trang chủ dựng từ content/home.json; chữ nhập ở Quản trị được thoát ký tự', () => {
  const c = JSON.parse(readFileSync(new URL('../content/home.json', import.meta.url), 'utf8'));
  const html = renderBody(c);
  assert.match(html, /id="stage"/);
  assert.ok(c.products.every((p) => html.includes(p.title.replace(/&/g, '&amp;'))));
  const bad = renderBody({ ...c, hero: { ...c.hero, title: '<img src=x onerror=alert(1)>' }, products: [{ title: 'x', link: 'javascript:alert(1)', text: '' }] });
  assert.ok(!bad.includes('<img src=x'));
  assert.ok(!bad.includes('javascript:'));
  assert.match(renderHead(c), /<title>/);
});

test('file dự án giữ cả mặt bằng vẽ tay khi xuất rồi nhập lại', async () => {
  const PR = await import('../src/project.js');
  const { samplePlan } = await import('../src/floorplan/model.js');
  const plan = samplePlan();
  const back = PR.parseProject(JSON.stringify(PR.makeProject('Nhà thử', PR.DEFAULT_PARAMS, plan)));
  assert.equal(back.plan.walls.length, plan.walls.length);
  assert.equal(back.plan.openings.length, plan.openings.length);
  const old = PR.parseProject(JSON.stringify({ format: 'skyline4d', version: 2, name: 'Cũ', params: PR.DEFAULT_PARAMS }));
  assert.equal(old.plan, null);
});

import { resizeWallLength, wallLen } from '../src/floorplan/model.js';
test('Chỉnh chiều dài tường bằng số giữ điểm đầu và hướng', () => {
  const w = { id: 'w', x1: 2, z1: 3, x2: 5, z2: 3, t: 0.2 };
  assert.equal(resizeWallLength(w, 4.25), true);
  assert.equal(w.x1, 2); assert.equal(w.z1, 3); assert.equal(w.z2, 3);
  assert.ok(Math.abs(wallLen(w) - 4.25) < 1e-9);
  assert.equal(resizeWallLength(w, 0.01), false);
});

import { dxfToEditableWalls } from '../src/dxf.js';
test('DXF layer tường chuyển thành đối tượng tường có thể chỉnh sửa', () => {
  const dxf = ['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES','0','LINE','8','TUONG','10','0','20','0','11','5','21','0','0','LINE','8','TUONG','10','5','20','0','11','5','21','4','0','ENDSEC','0','EOF'].join('\n');
  const r=dxfToEditableWalls(dxf); assert.equal(r.count,2); assert.ok(r.width>=5); assert.ok(r.depth>=4);
});

test('DXF chuyển tường bỏ nét trùng, kể cả hướng ngược', () => {
  const dxf = ['0','SECTION','2','HEADER','9','$INSUNITS','70','6','0','ENDSEC','0','SECTION','2','ENTITIES',
    '0','LINE','8','WALL','10','0','20','0','11','5','21','0',
    '0','LINE','8','WALL','10','5','20','0','11','0','21','0',
    '0','LINE','8','WALL','10','5','20','0','11','5','21','4',
    '0','ENDSEC','0','EOF'].join('\n');
  const r = dxfToEditableWalls(dxf);
  assert.equal(r.count, 2);
});

test('DXF tường vẽ 2 nét được ghép thành 1 tường theo tim, chỗ ngắt thành cửa', async () => {
  const { dxfToEditableWalls: conv } = await import('../src/dxf.js');
  const { findRooms } = await import('../src/floorplan/model.js');
  const L = (a, b, c, d) => ['0', 'LINE', '8', 'TUONG', '10', a, '20', b, '11', c, '21', d];
  // phòng 4 × 5 m, tường 200, cửa 900 ở cạnh dưới
  const e = [
    ...L(0, 0, 1500, 0), ...L(2400, 0, 4000, 0), ...L(200, 200, 1500, 200), ...L(2400, 200, 3800, 200),
    ...L(4000, 0, 4000, 5000), ...L(3800, 200, 3800, 4800), ...L(4000, 5000, 0, 5000), ...L(3800, 4800, 200, 4800),
    ...L(0, 5000, 0, 0), ...L(200, 4800, 200, 200),
  ];
  const dxf = ['0', 'SECTION', '2', 'HEADER', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES', ...e, '0', 'ENDSEC', '0', 'EOF'].join('\n');
  const r = conv(dxf);
  assert.equal(r.count, 4, 'không bị nhân đôi tường');
  assert.ok(r.walls.every((w) => Math.abs(w.t - 0.2) < 0.011));
  assert.equal(r.doors, 1);
  assert.ok(Math.abs(r.openings[0].w - 0.9) < 0.011);
  const rooms = findRooms({ walls: r.walls, labels: [] });
  assert.equal(rooms.length, 1);
  assert.ok(Math.abs(rooms[0].area - 3.8 * 4.8) < 0.05);
});

test('Nhận phòng và diện tích từ tường, đặt tên theo Tên phòng', async () => {
  const { samplePlan, findRooms } = await import('../src/floorplan/model.js');
  const rooms = findRooms(samplePlan());
  const by = Object.fromEntries(rooms.map((r) => [r.name, r.area]));
  assert.equal(by['Bếp + ăn'], 30);
  assert.equal(by['WC'], 11.2);
  assert.equal(rooms.reduce((s, r) => s + r.area, 0), 90);
});

test('Chỉnh chiều dài tường kéo theo tường nối, chính xác tới mm', async () => {
  const { resizeWallLength } = await import('../src/floorplan/model.js');
  const a = { id: 'a', x1: 0, z1: 0, x2: 4, z2: 0, t: 0.2 }, b = { id: 'b', x1: 4, z1: 0, x2: 4, z2: 3, t: 0.2 };
  resizeWallLength(a, 4.125, [a, b]);
  assert.equal(a.x2, 4.125);
  assert.equal(b.x1, 4.125);
  assert.equal(b.x2, 4);
});

test('Tầng vẽ riêng: tầng không vẽ thì giống tầng dưới; dự toán cộng từng tầng', async () => {
  const M = await import('../src/floorplan/model.js');
  const { archQty } = await import('../src/qto/quantities.js');
  let p = M.samplePlan(); // 3 tầng
  assert.equal(M.levelSource(p, 3), 1);
  const base = archQty(p).items.find((x) => x.code === 'trat').qty;
  // tầng 2 bỏ bớt 1 tường ngăn
  const t2 = JSON.parse(JSON.stringify(M.levelOf(p, 2)));
  const drop = t2.walls.find((w) => w.t === 0.1);
  t2.walls = t2.walls.filter((w) => w !== drop);
  t2.openings = t2.openings.filter((o) => o.wall !== drop.id);
  p = M.setLevel(p, 2, t2);
  assert.equal(M.levelSource(p, 3), 2, 'tầng 3 giống tầng 2');
  const back = M.sanitize(JSON.parse(JSON.stringify(p)));
  assert.equal(back.levels[2].walls.length, t2.walls.length);
  const after = archQty(back).items.find((x) => x.code === 'trat').qty;
  assert.ok(after < base, 'bớt tường ở tầng 2, 3 thì trát giảm');
  assert.equal(M.levelSource(M.clearLevel(back, 2), 3), 1);
});

test('Dự toán nhà phố: cấu kiện nhỏ, không vách lõi, không kính bao quanh; dòng tiền cộng đủ tổng', async () => {
  const Q = await import('../src/qto/quantities.js');
  const { cashflow } = await import('../src/qto/cashflow.js');
  const { normalizeParams: np } = await import('../src/layout.js');
  const PR = await import('../src/project.js');
  const P = np({ ...PR.DEFAULT_PARAMS, sx: [5], sy: [6, 5, 3.5, 3.5], mask: null, floors: 3, base: 0, fh: 3.5, arch: null, core: null, equip: null });
  const A = Q.defaultAssume(P);
  assert.equal(A.col, 0.22);
  const s = Q.structQty(P, A, { hasWalls: true });
  assert.ok(!s.items.some((x) => x.code === 'be_vach'), 'nhà phố không có vách lõi BTCT');
  assert.ok(!s.items.some((x) => x.code === 'kinh'), 'đã có tường thì không tính kính bao quanh');
  const extra = { group: 'Bao che & hoàn thiện', code: 'tu_nhap_0', name: 'Điện nước', unit: 'm²', qty: 270, price: 350000 };
  const e = Q.estimate(s.items.concat([extra]), Q.DEFAULT_PRICES, {});
  assert.ok(e.groups.find((g) => g.name === 'Bao che & hoàn thiện').rows.some((x) => x.amount === 270 * 350000), 'dòng tự nhập dùng đơn giá riêng');
  const c = cashflow(P, e);
  assert.ok(Math.abs(c.months.at(-1).cum - e.total) < 1, 'luỹ kế dòng tiền bằng tổng dự toán');
  const big = np({ ...PR.DEFAULT_PARAMS });
  assert.equal(Q.defaultAssume(big).col, 0.55);
});

test('Nội thất: lưu theo tầng, gợi ý theo tên phòng, dự toán đếm theo loại (bỏ xe)', async () => {
  const M = await import('../src/floorplan/model.js');
  const { suggestFor, footprint } = await import('../src/floorplan/furniture.js');
  const { archQty } = await import('../src/qto/quantities.js');
  let p = M.samplePlan(); // 3 tầng, tầng 2–3 giống tầng 1
  const rooms = M.findRooms(p);
  const bep = rooms.find((r) => r.name === 'Bếp + ăn');
  const add = suggestFor(bep, M.uid, 0.1);
  assert.deepEqual(add.map((x) => x.type), ['tu_bep', 'tu_lanh', 'ban_an']);
  for (const f of add) { const q = footprint(f); assert.ok(q.x0 >= 0 && q.x1 <= 5 && q.z0 >= 0 && q.z1 <= 6, 'nằm trong phòng'); }
  p.furn = add.concat([{ id: 'x', type: 'xe_may', x: 2, z: 16, w: 0.7, d: 1.9, rot: 0 }]);
  const back = M.sanitize(JSON.parse(JSON.stringify(p)));
  assert.equal(back.furn.length, 4);
  assert.equal(M.levelOf(back, 3).furn.length, 4, 'tầng 3 giống tầng 1 thì có cùng đồ');
  const q = archQty(back).items.filter((x) => x.group === 'Nội thất');
  assert.equal(q.find((x) => x.code === 'nt_tu_bep').qty, 3, '3 tầng × 1 tủ bếp');
  assert.ok(!q.some((x) => x.code === 'nt_xe_may'), 'xe máy không vào dự toán');
});
