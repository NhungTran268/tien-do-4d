import test from 'node:test';
import assert from 'node:assert/strict';
import { cpm } from '../src/cpm.js';
import { buildTasks } from '../src/wbs.js';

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
    const { T } = buildTasks({ floors: 12, base, bx: 5, by: 4, span: 6, cyc: 7 });
    T.forEach((t) => t.preds.forEach(([p]) => assert.ok(p < t.id)));
    cpm(T);
    assert.ok(T.some((t) => t.crit));
    assert.ok(T.every((t) => t.fl >= 0));
  }
});
