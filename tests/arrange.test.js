import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePlan, findRooms } from '../src/floorplan/model.js';
import { arrangeRoom, openingZones, boxes, roomKind } from '../src/floorplan/arrange.js';

const rect = (w, d, name) => ({ name, poly: [[0, 0], [w, 0], [w, d], [0, d]], cx: w / 2, cz: d / 2, area: w * d });
const inside = (it, w, d) => boxes(it).every((b) => b.x0 >= 0 && b.z0 >= 0 && b.x1 <= w && b.z1 <= d);
const LOOSE = new Set(['den_chum', 'tham', 'tranh']);
const noOverlap = (items) => {
  const bx = items.filter((i) => !LOOSE.has(i.type)).flatMap((i) => boxes(i).map((b) => ({ b, i })));
  for (let a = 0; a < bx.length; a++) for (let c = a + 1; c < bx.length; c++) {
    if (bx[a].i === bx[c].i) continue;
    const p = bx[a].b, q = bx[c].b;
    if (p.x0 < q.x1 - 0.02 && p.x1 > q.x0 + 0.02 && p.z0 < q.z1 - 0.02 && p.z1 > q.z0 + 0.02) return false;
  }
  return true;
};

test('loại phòng theo tên', () => {
  assert.equal(roomKind('Phòng ngủ 2'), 'ngu');
  assert.equal(roomKind('Bếp + ăn'), 'bep');
  assert.equal(roomKind('WC'), 'wc');
  assert.equal(roomKind('Sảnh, để xe'), 'xe');
  assert.equal(roomKind('Kho'), '');
});

test('phòng ngủ: giường, 2 tab, tủ áo, không chồng nhau, nằm trong phòng', () => {
  const it = arrangeRoom(rect(3.6, 4, 'Phòng ngủ'), { halfT: 0.1, doors: [], windows: [] });
  const t = it.map((i) => i.type);
  assert.ok(t.includes('giuong_doi') || t.includes('giuong_boc'));
  assert.equal(t.filter((x) => x === 'tab_dau_giuong').length, 2);
  assert.ok(t.includes('tu_ao'));
  assert.ok(it.every((i) => inside(i, 3.6, 4)) && noOverlap(it));
});

test('bếp + ăn: tủ bếp, bàn ăn có ghế, đèn chùm giữa bàn', () => {
  const it = arrangeRoom(rect(3, 4, 'Bếp + ăn'), { halfT: 0.1, doors: [], windows: [] });
  const table = it.find((i) => i.type.startsWith('ban_an'));
  assert.ok(it.some((i) => i.type === 'tu_bep') && table);
  assert.ok(it.filter((i) => i.type.startsWith('ghe')).length >= 2);
  const lamp = it.find((i) => i.type === 'den_chum');
  assert.ok(lamp && lamp.x === table.x && lamp.z === table.z);
  assert.ok(noOverlap(it));
});

test('phòng khách: sofa nhìn về kệ tivi, bàn trà ở giữa', () => {
  const it = arrangeRoom(rect(4, 5, 'Phòng khách'), { halfT: 0.1, doors: [], windows: [] });
  const sofa = it.find((i) => i.type.startsWith('sofa')), tv = it.find((i) => i.type === 'ke_tivi'), tb = it.find((i) => i.type.startsWith('ban_tra'));
  assert.ok(sofa && tv && tb);
  assert.equal((sofa.rot + 180) % 360, tv.rot); // lưng áp hai tường đối diện
  assert.ok(noOverlap(it));
});

test('không đặt đồ chắn cửa đi', () => {
  const door = { x0: 1.2, x1: 2.4, z0: 3, z1: 5 };
  const it = arrangeRoom(rect(3.6, 4, 'Phòng ngủ'), { halfT: 0.1, doors: [door], windows: [] });
  for (const i of it.filter((x) => !LOOSE.has(x.type))) for (const b of boxes(i)) assert.ok(!(b.x0 < door.x1 && b.x1 > door.x0 && b.z0 < door.z1 && b.z1 > door.z0), i.type);
});

test('nhà phố mẫu: mọi phòng có đồ', () => {
  const p = samplePlan(), z = openingZones(p);
  let all = [];
  for (const r of findRooms(p)) { const it = arrangeRoom(r, { halfT: 0.1, ...z, others: all }); assert.ok(it.length > 0, r.name); all = all.concat(it); }
  assert.ok(noOverlap(all));
});
