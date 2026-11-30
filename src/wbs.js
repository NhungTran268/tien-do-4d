import { layout } from './layout.js';

// Sinh danh sách công việc (WBS) từ thông số công trình.
// Mỗi công việc: { id, name, dur, preds:[[idTrước, 'FS'|'SS', lag]], crew, grp }
export function buildTasks(P) {
  const T = [];
  const K = {};
  const add = (name, dur, preds, crew, grp) => {
    T.push({ id: T.length, name, dur: Math.max(1, Math.round(dur)), preds, crew, grp });
    return T.length - 1;
  };
  const L = layout(P);
  const nP = L.points * 4;
  const B = P.base;

  const a = add('Chuẩn bị mặt bằng, rào chắn, lán trại', 4, [], 8, 'Chuẩn bị');
  if (B) K.dw = add('Thi công tường vây', Math.ceil((2 * (L.W + L.D)) / 6 / 1.2), [[a, 'FS', 0]], 14, 'Phần ngầm');
  K.pile = add(`Ép cọc BTCT (${nP} cọc)`, Math.ceil(nP / 10), B ? [[K.dw, 'SS', 3]] : [[a, 'FS', 0]], 10, 'Phần ngầm');
  K.dig = add(B ? 'Đào đất tầng hầm' : 'Đào đất hố móng', B ? 5 * B + 4 : 5, [[K.pile, 'FS', 0]].concat(B ? [[K.dw, 'FS', 0]] : []), 12, 'Phần ngầm');
  K.fnd = add(B ? 'Đài cọc & sàn đáy hầm' : 'Bê tông lót, đài & giằng móng', B ? 10 : 8, [[K.dig, 'FS', 0]], 22, 'Phần ngầm');
  K.crane = L.small ? add('Lắp tời nâng, giàn giáo chân công trình', 2, [[K.dig, 'SS', 2]], 4, 'Thiết bị') : add('Lắp dựng cẩu tháp TC-01, TC-02', 4, [[K.dig, 'SS', 2]], 6, 'Thiết bị');

  K.bas = {};
  let prev = K.fnd;
  for (let k = B; k >= 1; k--) {
    K.bas[k] = add(`Kết cấu tầng hầm B${k}`, P.cyc * 1.3, [[prev, 'FS', 0]], 24, 'Phần ngầm');
    prev = K.bas[k];
  }
  if (!B) {
    K.fill = add('Lấp đất, đổ bê tông nền tầng 1', 3, [[K.fnd, 'FS', 0]], 8, 'Phần ngầm');
    prev = K.fill;
  }

  K.col = [];
  K.slab = [];
  K.env = [];
  for (let i = 1; i <= P.floors; i++) {
    const pc = i === 1 ? [[prev, 'FS', 0], [K.crane, 'FS', 0]] : [[K.slab[i - 2], 'FS', 1]];
    K.col.push(add(`Cột, vách tầng ${i}`, P.cyc * 0.4, pc, 18, 'Phần thân'));
    K.slab.push(add(`Cốp pha, dầm, sàn tầng ${i}`, P.cyc * 0.6, [[K.col[i - 1], 'FS', 0]], 26, 'Phần thân'));
  }
  K.hoist = add(L.small ? 'Lắp vận thăng chở hàng' : 'Lắp vận thăng lồng', L.small ? 1 : 3, [[K.slab[Math.min(2, P.floors - 1)], 'FS', 0]], 5, 'Thiết bị');
  for (let i = 1; i <= P.floors; i++) {
    const pr = [[K.slab[Math.min(i + 4, P.floors - 1)], 'FS', 0], [K.hoist, 'FS', 0]];
    if (i > 1) pr.push([K.env[i - 2], 'SS', 3]);
    K.env.push(add(P.arch && P.arch.walls && P.arch.walls.length ? `Xây tường bao, tường ngăn tầng ${i}` : `Xây bao che, lắp kính tầng ${i}`, 5, pr, 14, 'Bao che'));
  }
  K.dc = add(L.small ? 'Tháo tời nâng' : 'Tháo dỡ cẩu tháp', L.small ? 1 : 3, [[K.slab[P.floors - 1], 'FS', 2]], 6, 'Thiết bị');
  K.fin = add('Tháo giàn giáo, hoàn thiện ngoài & nghiệm thu', 10, [[K.env[P.floors - 1], 'FS', 0], [K.dc, 'FS', 0]], 16, 'Hoàn thiện');
  return { T, K };
}
