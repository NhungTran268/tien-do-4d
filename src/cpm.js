// Tính tiến độ theo phương pháp đường găng (CPM).
// Yêu cầu: công việc trước luôn có id nhỏ hơn công việc sau (thứ tự topo).
// Ghi vào mỗi công việc: es, ef, ls, lf, fl (dự trữ), crit (găng).
// Trả về { end, res } với res[d] = tổng nhân lực ngày d.
export function cpm(T) {
  for (const t of T) {
    t.es = 0;
    for (const [p, ty, l] of t.preds) {
      const q = T[p];
      t.es = Math.max(t.es, ty === 'FS' ? q.ef + l : q.es + l);
    }
    t.ef = t.es + t.dur;
  }
  let end = 0;
  for (const t of T) if (t.ef > end) end = t.ef;
  for (const t of T) t.lf = end;
  for (let i = T.length - 1; i >= 0; i--) {
    const t = T[i];
    t.ls = t.lf - t.dur;
    for (const [p, ty, l] of t.preds) {
      const q = T[p];
      q.lf = Math.min(q.lf, ty === 'FS' ? t.ls - l : t.ls - l + q.dur);
    }
  }
  for (const t of T) {
    t.fl = t.ls - t.es;
    t.crit = t.fl <= 0;
  }
  const res = Array(end).fill(0);
  for (const t of T) for (let d = t.es; d < t.ef; d++) res[d] += t.crew;
  return { end, res };
}
