// Biểu đồ Gantt và biểu đồ nhân lực, vẽ bằng SVG.
import { fmt, esc, arrMax } from './util.js';

export const RH = 22;
export const HD = 30;
export const nameW = (svg) => (svg.clientWidth < 520 ? 150 : 240);
const X = (svg, d, end) => {
  const nw = nameW(svg);
  return nw + (d * (svg.clientWidth - nw - 10)) / end;
};

export function drawGantt(svg, T, end, day, start) {
  const w = svg.clientWidth;
  if (!w || !T.length) return;
  const nw = nameW(svg);
  const h = HD + T.length * RH + 8;
  const cap = nw < 200 ? 19 : 35;
  svg.setAttribute('height', h);
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  let s = '';
  const pxDay = (w - nw - 10) / end;
  const step = Math.max(7, Math.ceil(56 / pxDay / 7) * 7);
  for (let d = 0; d <= end; d += step) {
    const x = X(svg, d, end);
    s += `<line x1="${x}" x2="${x}" y1="${HD - 6}" y2="${h}" stroke="var(--line)"/>`;
    if (x < w - 40) s += `<text x="${x + 3}" y="16" font-size="12" fill="var(--mut)">${fmt(start, d).slice(0, 5)}</text>`;
  }
  T.forEach((t, i) => {
    const y = HD + i * RH;
    const x1 = X(svg, t.es, end);
    const x2 = X(svg, t.ef, end);
    const c = t.crit ? '#e4002b' : 'var(--bar)';
    const done = Math.max(0, Math.min(1, (day - t.es) / t.dur));
    if (i % 2) s += `<rect x="0" y="${y}" width="${w}" height="${RH}" fill="var(--soft)"/>`;
    const nm = t.name.length > cap ? t.name.slice(0, cap - 1) + '…' : t.name;
    s += `<text x="6" y="${y + 15}" font-size="12.5" fill="var(--ink)" font-weight="${t.crit ? 700 : 400}">${esc(nm)}</text>`;
    if (t.fl > 0) s += `<line x1="${x2}" x2="${X(svg, t.lf, end)}" y1="${y + 11}" y2="${y + 11}" stroke="var(--mut)" stroke-dasharray="2 3"/>`;
    s += `<rect x="${x1}" y="${y + 5}" width="${Math.max(2, x2 - x1)}" height="12" rx="2" fill="${c}" opacity=".35"/>`;
    s += `<rect x="${x1}" y="${y + 5}" width="${Math.max(0, (x2 - x1) * done)}" height="12" rx="2" fill="${c}"/>`;
  });
  const xd = X(svg, day, end);
  s += `<line x1="${xd}" x2="${xd}" y1="${HD - 8}" y2="${h}" stroke="#e4002b" stroke-width="1.5" stroke-dasharray="5 3"/>`;
  svg.innerHTML = s;
}

export function drawHist(svg, res, end, limit, day, refSvg) {
  const w = svg.clientWidth;
  const h = svg.clientHeight;
  if (!w || !res.length) return;
  const nw = nameW(refSvg);
  const mx = arrMax(res, limit) * 1.15;
  const bw = (w - nw - 10) / end;
  const Y = (v) => h - 18 - (v / mx) * (h - 28);
  const XX = (d) => nw + (d * (w - nw - 10)) / end;
  let s = `<text x="6" y="${Y(limit) - 4}" font-size="12" fill="#e4002b">Giới hạn ${limit} người</text>`;
  s += `<line x1="${nw}" x2="${w}" y1="${Y(limit)}" y2="${Y(limit)}" stroke="#e4002b" stroke-dasharray="5 4"/>`;
  res.forEach((v, d) => {
    s += `<rect x="${XX(d)}" y="${Y(v)}" width="${Math.max(1, bw - 0.5)}" height="${h - 18 - Y(v)}" fill="${v > limit ? '#e4002b' : 'var(--bar)'}"/>`;
  });
  s += `<text x="6" y="${Y(0)}" font-size="12" fill="var(--mut)">Đỉnh ${arrMax(res, 0)} người</text>`;
  const xd = XX(day);
  const today = res[Math.min(end - 1, Math.floor(day))] || 0;
  s += `<line x1="${xd}" x2="${xd}" y1="0" y2="${h - 18}" stroke="var(--ink)"/>`;
  s += `<text x="${Math.min(xd + 4, w - 70)}" y="${h - 3}" font-size="12" fill="var(--ink)">${today} người</text>`;
  svg.innerHTML = s;
}

// Đổi vị trí click trên Gantt thành ngày hoặc công việc.
export function hitGantt(svg, e, T, end) {
  const r = svg.getBoundingClientRect();
  const nw = nameW(svg);
  const x = e.clientX - r.left;
  if (x < nw) {
    const i = Math.floor((e.clientY - r.top - HD) / RH);
    return T[i] ? T[i].es + T[i].dur * 0.5 : null;
  }
  return ((x - nw) / (svg.clientWidth - nw - 10)) * end;
}
