// Dòng tiền theo tiến độ: chia chi phí từng nhóm cho các công việc cùng nhóm của Tiến độ 4D,
// theo khối lượng công (số ngày × nhân lực), rồi cộng theo tháng dương lịch từ ngày khởi công.
import { buildTasks } from '../wbs.js';
import { cpm } from '../cpm.js';

// Nhóm dự toán → nhóm công việc trong WBS. null: rải đều suốt thời gian thi công.
export const GROUP_TASKS = {
  'Phần ngầm': ['Phần ngầm'],
  'Phần thân': ['Phần thân'],
  'Bao che & hoàn thiện': ['Bao che', 'Hoàn thiện'],
  'Nội thất': ['Hoàn thiện'],
  'Biện pháp thi công': null,
};

export function cashflow(P, est) {
  const { T } = buildTasks(P);
  const { end } = cpm(T);
  const daily = new Float64Array(Math.max(1, end));
  const factor = est.direct > 0 ? est.total / est.direct : 1; // dự phòng và thuế chia theo tỉ lệ
  for (const g of est.groups) {
    const want = GROUP_TASKS[g.name];
    const ts = want ? T.filter((t) => want.includes(t.grp)) : [];
    const work = ts.reduce((s, t) => s + t.dur * t.crew, 0);
    if (!ts.length || !work) { for (let d = 0; d < daily.length; d++) daily[d] += g.sum / daily.length; continue; }
    for (const t of ts) { const perDay = (g.sum * t.crew) / work; for (let d = t.es; d < t.ef; d++) daily[d] += perDay; }
  }
  const [y, m, dd] = String(P.start || '2026-12-07').split('-').map(Number);
  const months = [];
  let cur = null, cum = 0;
  for (let d = 0; d < daily.length; d++) {
    const x = new Date(y, m - 1, dd + d);
    const key = x.getFullYear() * 100 + x.getMonth() + 1;
    if (!cur || cur.key !== key) { cur = { key, label: `${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`, amount: 0, from: d }; months.push(cur); }
    cur.amount += daily[d] * factor;
  }
  for (const mo of months) { cum += mo.amount; mo.cum = cum; mo.pct = est.total > 0 ? cum / est.total : 0; }
  return { months, days: end, total: est.total };
}
