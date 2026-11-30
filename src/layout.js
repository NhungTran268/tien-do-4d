// Mặt bằng công trình: lưới trục (nhịp không đều), ô sàn, lõi thang, vị trí thiết bị.
// Toạ độ tính bằng mét, gốc ở tâm khung bao công trình; +x sang phải (trục 1 → n), +z ra mặt tiền (trục A → …).

export const LIM = { span: [1.5, 15], nx: [1, 16], ny: [1, 12] };
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export function presetMask(shape, nx, ny) {
  const rows = [];
  for (let j = 0; j < ny; j++) {
    let r = '';
    for (let i = 0; i < nx; i++) {
      let on = true;
      if (shape === 'U' && nx >= 3 && ny >= 2) {
        const a = Math.floor((nx - 1) / 2), b = Math.ceil((nx - 1) / 2);
        if (j === ny - 1 && i >= a && i <= b) on = false;
      }
      if (shape === 'L' && nx >= 2 && ny >= 2 && i >= Math.ceil(nx / 2) && j >= Math.ceil(ny / 2)) on = false;
      r += on ? '1' : '0';
    }
    rows.push(r);
  }
  return rows;
}

// Đổi độ dài mảng nhịp nhưng giữ ô sàn đã vẽ.
export function resizeMask(mask, nx, ny) {
  const out = [];
  for (let j = 0; j < ny; j++) {
    let r = '';
    for (let i = 0; i < nx; i++) r += mask[j] && mask[j][i] !== undefined ? mask[j][i] : '1';
    out.push(r);
  }
  return out;
}

const okPt = (p) => p && Number.isFinite(+p.x) && Number.isFinite(+p.z) && Math.abs(p.x) < 500 && Math.abs(p.z) < 500;

// Chuẩn hoá thông số; đọc được cả dự án cũ (bx, by, span, shape).
export function normalizeParams(p) {
  const q = { ...p };
  const spans = (arr, n, lim) => {
    let a = Array.isArray(arr) ? arr.map(Number).filter(Number.isFinite) : Array(n).fill(q.span || 6);
    a = a.slice(0, lim[1]).map((v) => Math.round(clamp(v, ...LIM.span) * 100) / 100);
    while (a.length < lim[0]) a.push(6);
    return a;
  };
  q.sx = spans(q.sx, q.bx || 5, LIM.nx);
  q.sy = spans(q.sy, q.by || 4, LIM.ny);
  const nx = q.sx.length, ny = q.sy.length;
  const validMask = Array.isArray(q.mask) && q.mask.length === ny && q.mask.every((r) => typeof r === 'string' && r.length === nx && /^[01]+$/.test(r));
  q.mask = validMask ? q.mask : presetMask(q.shape || 'U', nx, ny);
  if (!q.mask.some((r) => r.includes('1'))) q.mask = presetMask('R', nx, ny);
  q.core = Array.isArray(q.core) && q.mask[q.core[1]] && q.mask[q.core[1]][q.core[0]] === '1' ? [q.core[0] | 0, q.core[1] | 0] : null;
  const e = q.equip || {};
  const eq = (v, withR) => (okPt(v) ? { x: +v.x, z: +v.z, ...(withR && Number.isFinite(+v.r) ? { r: clamp(+v.r, 15, 80) } : {}) } : null);
  q.equip = { tc1: eq(e.tc1, 1), tc2: eq(e.tc2, 1), hoist: eq(e.hoist) };
  const A = q.arch;
  q.arch = A && typeof A === 'object' ? { wallLen: Math.max(0, Math.min(1e5, +A.wallLen || 0)), doors: Math.max(0, Math.min(1e4, +A.doors | 0)), windows: Math.max(0, Math.min(1e4, +A.windows | 0)), layers: Array.isArray(A.layers) ? A.layers.slice(0, 6).map(String) : [], file: String(A.file || '').slice(0, 80), walls: Array.isArray(A.walls) ? A.walls.filter((w) => Array.isArray(w) && w.length === 4 && w.every((v) => Number.isFinite(+v) && Math.abs(v) < 500)).slice(0, 4000).map((w) => w.map(Number)) : [] } : null;
  q.bx = nx;
  q.by = ny;
  delete q.shape;
  delete q.span;
  return q;
}

export function layout(P) {
  const sx = P.sx, sy = P.sy, nx = sx.length, ny = sy.length;
  const W = sx.reduce((a, b) => a + b, 0), D = sy.reduce((a, b) => a + b, 0);
  const gx = [-W / 2], gz = [-D / 2];
  sx.forEach((s) => gx.push(gx[gx.length - 1] + s));
  sy.forEach((s) => gz.push(gz[gz.length - 1] + s));
  const on = (i, j) => i >= 0 && j >= 0 && i < nx && j < ny && P.mask[j][i] === '1';
  const ptOn = (i, j) => on(i - 1, j - 1) || on(i, j - 1) || on(i - 1, j) || on(i, j);
  const cellAt = (x, z) => {
    let i = -1, j = -1;
    for (let k = 0; k < nx; k++) if (x >= gx[k] && x < gx[k + 1]) i = k;
    for (let k = 0; k < ny; k++) if (z >= gz[k] && z < gz[k + 1]) j = k;
    return i < 0 || j < 0 ? null : [i, j];
  };

  // Biên ngoài: đoạn cạnh có đúng 1 phía là sàn; gộp các đoạn thẳng hàng liền nhau.
  const segs = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) {
    const A = on(i, j - 1), B = on(i, j);
    if (A !== B) segs.push({ o: 'h', c: gz[j], n: A ? 1 : -1, a: gx[i], b: gx[i + 1] });
  }
  for (let i = 0; i <= nx; i++) for (let j = 0; j < ny; j++) {
    const A = on(i - 1, j), B = on(i, j);
    if (A !== B) segs.push({ o: 'v', c: gx[i], n: A ? 1 : -1, a: gz[j], b: gz[j + 1] });
  }
  segs.sort((p, q) => (p.o < q.o ? -1 : p.o > q.o ? 1 : p.c - q.c || p.n - q.n || p.a - q.a));
  const runs = [];
  for (const g of segs) {
    const r = runs[runs.length - 1];
    if (r && r.o === g.o && r.c === g.c && r.n === g.n && Math.abs(r.b - g.a) < 1e-6) r.b = g.b;
    else runs.push({ ...g });
  }
  const longest = (o, n) => runs.filter((r) => r.o === o && r.n === n).sort((p, q) => q.b - q.a - (p.b - p.a) || q.n * q.c - p.n * p.c)[0];

  // Lõi thang
  let ci, cj;
  if (P.core) [ci, cj] = P.core;
  else {
    ci = Math.floor((nx - 1) / 2);
    cj = !on(ci, ny - 1) && ny >= 2 ? ny - 2 : Math.floor((ny - 1) / 2);
    if (!on(ci, cj)) {
      let best = null;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (on(i, j)) {
        const d = Math.hypot((gx[i] + gx[i + 1]) / 2, (gz[j] + gz[j + 1]) / 2);
        if (!best || d < best[2]) best = [i, j, d];
      }
      [ci, cj] = best;
    }
  }
  const core = { ci, cj, x: (gx[ci] + gx[ci + 1]) / 2, z: (gz[cj] + gz[cj + 1]) / 2, w: Math.min(5, Math.max(2.4, Math.min(sx[ci], sy[cj]) - 1.6)) };

  // Thiết bị: tự động hoặc theo vị trí người dùng kéo thả
  const o = 1.5, R = Math.max(W, D);
  const right = longest('v', 1), left = longest('v', -1);
  const auto = {
    tc1: { x: core.x, z: core.z, r: Math.round(R * 0.75 + 8) },
    tc2: { x: right ? right.c + o + 5.5 : W / 2 + o + 5.5, z: right ? right.a + (right.b - right.a) * 0.65 : 0, r: Math.round(R * 0.8 + 10) },
    hoist: { x: left ? left.c - (o + 2.8) : -W / 2 - o - 2.8, z: left ? (left.a + left.b) / 2 : 0 },
  };
  const e = P.equip || {};
  const equip = {
    tc1: { ...auto.tc1, ...(e.tc1 || {}) },
    tc2: { ...auto.tc2, ...(e.tc2 || {}) },
    hoist: { ...auto.hoist, ...(e.hoist || {}) },
  };

  // Ô sàn nằm ngoài tầm với của cả hai cẩu
  const uncovered = [];
  let cells = 0;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (on(i, j)) {
    cells++;
    const corners = [[gx[i], gz[j]], [gx[i + 1], gz[j]], [gx[i], gz[j + 1]], [gx[i + 1], gz[j + 1]]];
    const ok = corners.every(([x, z]) => [equip.tc1, equip.tc2].some((c) => Math.hypot(x - c.x, z - c.z) <= c.r));
    if (!ok) uncovered.push([i, j]);
  }
  const area = (() => { let a = 0; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) if (on(i, j)) a += sx[i] * sy[j]; return a; })();
  const inside = (x, z) => { const c = cellAt(x, z); return !!c && on(c[0], c[1]); };
  // Điểm gần nhất trên biên công trình (để vẽ giằng neo)
  const nearestEdge = (x, z) => {
    let best = null;
    for (const g of runs) {
      const u = clamp(g.o === 'h' ? x : z, g.a, g.b);
      const p = g.o === 'h' ? [u, g.c] : [g.c, u];
      const d = Math.hypot(p[0] - x, p[1] - z);
      if (!best || d < best.d) best = { x: p[0], z: p[1], d };
    }
    return best;
  };
  let points = 0;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) if (ptOn(i, j)) points++;

  const small = area <= 350 && (P.floors || 0) <= 6 && !(P.base > 0);
  return { small, sx, sy, nx, ny, W, D, gx, gz, on, ptOn, cellAt, runs, longest, core, equip, auto, uncovered, cells, area, inside, nearestEdge, points };
}
