import test from 'node:test';
import assert from 'node:assert/strict';
import { structQty, floorQty, defaultAssume } from '../src/qto/quantities.js';
import { normalizeParams } from '../src/layout.js';
import { DEFAULT_PARAMS } from '../src/project.js';

test('tổng bê tông các tầng nổi khớp với Dự toán', () => {
  const P = normalizeParams({ ...DEFAULT_PARAMS });
  const A = defaultAssume(P);
  const q = structQty(P, A);
  const body = q.items.filter((i) => i.group === 'Phần thân' && i.conc).reduce((s, i) => s + i.conc[1], 0);
  let sum = 0;
  for (let f = 0; f < P.floors; f++) sum += floorQty(P, A, f).conc;
  assert.ok(Math.abs(sum - body) < 0.05 * P.floors, `${sum} ≠ ${body}`);
});

test('tầng hầm có cột, dầm, sàn', () => {
  const P = normalizeParams({ ...DEFAULT_PARAMS, base: 1 });
  const z = floorQty(P, defaultAssume(P), -1);
  assert.ok(z.rows.length >= 3 && z.conc > 0 && z.steel > 0);
});
