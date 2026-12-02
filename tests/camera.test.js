import test from 'node:test';
import assert from 'node:assert/strict';
import { samplePlan, findRooms } from '../src/floorplan/model.js';
import { arrangeRoom, openingZones } from '../src/floorplan/arrange.js';
import { pickEye } from '../src/floorplan/camera.js';

function pip(x, z, poly) {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
}

test('góc máy đứng trong phòng: trong phòng, nhìn thẳng tới cụm đồ không xuyên tường', () => {
  const p = samplePlan(), z = openingZones(p);
  let all = [];
  for (const r of findRooms(p)) {
    const it = arrangeRoom(r, { halfT: 0.1, ...z, others: all }); all = all.concat(it);
    for (const hfov of [35, 55]) {
      const e = pickEye(r, it, { hfov });
      assert.ok(pip(e.x, e.z, r.poly), r.name);
      for (let k = 1; k < 20; k++) assert.ok(pip(e.x + (e.tx - e.x) * k / 20, e.z + (e.tz - e.z) * k / 20, r.poly), r.name + ' tầm nhìn xuyên tường');
      assert.ok(Math.hypot(e.tx - e.x, e.tz - e.z) >= 1, r.name + ' quá gần');
    }
  }
});

test('phòng khách: thấy mặt trước sofa', () => {
  const p = samplePlan(), z = openingZones(p), r = findRooms(p).find((x) => x.name === 'Phòng khách');
  const it = arrangeRoom(r, { halfT: 0.1, ...z, others: [] }), s = it.find((i) => i.type.startsWith('sofa'));
  const e = pickEye(r, it, { hfov: 45 }), t = (s.rot * Math.PI) / 180;
  assert.ok((-Math.sin(t)) * (e.x - s.x) + Math.cos(t) * (e.z - s.z) > 0);
});
