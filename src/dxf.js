// Đọc bản vẽ mặt bằng kết cấu dạng DXF (AutoCAD: Save As → DXF) và suy ra:
//  - lưới trục (nhịp X, Y) từ các đường trục thẳng đứng / nằm ngang
//  - vị trí cột (hình chữ nhật kín, block, hình tròn nhỏ)
//  - ô có sàn: ô có ít nhất 3/4 góc có cột
// Không cần thư viện ngoài. Toạ độ DXF: y hướng lên; trong phần mềm z = -y (trục A ở trên).

import { arrMax, arrMin } from './util.js';

// Nối mảng bằng vòng lặp: push(...a) tràn bộ nhớ gọi hàm khi a có hàng trăm nghìn phần tử
const append = (dst, src) => { for (let i = 0; i < src.length; i++) dst.push(src[i]); };

const AXIS_LAYER = /(axis|grid|truc|trục|tim|luoi|lưới|s-grid|a-grid)/i;
const COL_LAYER = /(cot|cột|col|column|s-col)/i;
const WALL_LAYER = /(tuong|tường|wall|xay|xây)/i;
const WIN_RE = /(cua.?so|cửa.?sổ|window|win|^cs|^w\d)/i;
const DOOR_RE = /(cua|cửa|door|^d\d|^dr)/i;

function pairs(text) {
  const lines = text.split(/\r?\n/);
  const out = [];
  for (let i = 0; i + 1 < lines.length; i += 2) out.push([parseInt(lines[i].trim(), 10), lines[i + 1].trim()]);
  return out;
}

// Tách thành các entity { type, layer, codes: [[code, value], ...] } theo section/block.
export function parseDxf(text) {
  const P = pairs(text);
  const header = {};
  const blocks = {};
  const entities = [];
  let section = null, cur = null, block = null, lastVar = null;
  const flush = () => { if (cur) { (block ? block.ents : section === 'ENTITIES' ? entities : []).push(cur); cur = null; } };
  for (const [c, v] of P) {
    if (c === 0) {
      flush();
      if (v === 'SECTION') { section = '?'; continue; }
      if (v === 'ENDSEC') { section = null; continue; }
      if (section === 'BLOCKS' && v === 'BLOCK') { block = { name: '', bx: 0, by: 0, ents: [] }; continue; }
      if (section === 'BLOCKS' && v === 'ENDBLK') { if (block) blocks[block.name] = block; block = null; continue; }
      if (section === 'ENTITIES' || (section === 'BLOCKS' && block)) cur = { type: v, layer: '', codes: [] };
      continue;
    }
    if (section === '?' && c === 2) { section = v; continue; }
    if (section === 'HEADER') { if (c === 9) lastVar = v; else if (lastVar) header[lastVar] = v; continue; }
    if (block && !cur) { if (c === 2) block.name = v; if (c === 10) block.bx = +v; if (c === 20) block.by = +v; continue; }
    if (cur) { if (c === 8) cur.layer = v; cur.codes.push([c, v]); }
  }
  flush();
  for (const b of Object.values(blocks)) b.ents = mergePolylines(b.ents);
  return { header, blocks, entities: mergePolylines(entities) };
}

// Gộp POLYLINE + VERTEX… + SEQEND (DXF R12) thành một LWPOLYLINE
function mergePolylines(list) {
  const out = [];
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (e.type !== 'POLYLINE') { if (e.type !== 'VERTEX' && e.type !== 'SEQEND') out.push(e); continue; }
    const flag = e.codes.find(([c]) => c === 70);
    const codes = [[8, e.layer], [70, flag ? flag[1] : '0']];
    let j = i + 1;
    for (; j < list.length && list[j].type === 'VERTEX'; j++) {
      const v = list[j], x = v.codes.find(([c]) => c === 10), y = v.codes.find(([c]) => c === 20);
      if (x && y) codes.push([10, x[1]], [20, y[1]]);
    }
    if (list[j] && list[j].type === 'SEQEND') i = j; else i = j - 1;
    out.push({ type: 'LWPOLYLINE', layer: e.layer, codes });
  }
  return out;
}

const get = (e, code, d = 0) => { const f = e.codes.find(([c]) => c === code); return f ? +f[1] : d; };
const all = (e, code) => e.codes.filter(([c]) => c === code).map(([, v]) => +v);

// Ma trận biến đổi 2D [a, b, c, d, e, f]: x' = a·x + c·y + e, y' = b·x + d·y + f
const I = [1, 0, 0, 1, 0, 0];
const mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];

// Hình học đơn giản của một entity: các đoạn thẳng và "khối" (cột ứng viên). Block được xoay, co giãn, lồng nhau.
function geom(e, blocks, M = I, depth = 0) {
  const segs = [], solids = [];
  const T = (x, y) => [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]];
  const box = (pts, layer, extra) => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x0 < Infinity) solids.push({ x0, x1, y0, y1, layer, ...extra });
  };
  if (e.type === 'LINE') {
    const a = T(get(e, 10), get(e, 20)), b = T(get(e, 11), get(e, 21));
    segs.push([a[0], a[1], b[0], b[1], e.layer]);
  } else if (e.type === 'LWPOLYLINE') {
    const xs = all(e, 10), ys = all(e, 20), closed = (get(e, 70) & 1) === 1;
    const pts = xs.map((x, i) => T(x, ys[i]));
    for (let i = 0; i + 1 < pts.length; i++) segs.push([pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], e.layer]);
    const n = pts.length, shut = n >= 3 && (closed || Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-6);
    if (closed && n >= 3) segs.push([pts[n - 1][0], pts[n - 1][1], pts[0][0], pts[0][1], e.layer]);
    if (shut && n <= 8) box(pts, e.layer, { poly: n });
  } else if (e.type === 'CIRCLE') {
    const [x, y] = T(get(e, 10), get(e, 20)), r = get(e, 40) * Math.sqrt(Math.abs(M[0] * M[3] - M[1] * M[2]));
    solids.push({ x0: x - r, x1: x + r, y0: y - r, y1: y + r, layer: e.layer, circle: true });
  } else if (e.type === 'INSERT' && depth < 4) {
    const b = blocks[e.codes.find(([c]) => c === 2)?.[1]];
    if (b) {
      const rot = (get(e, 50, 0) * Math.PI) / 180, cs = Math.cos(rot), sn = Math.sin(rot);
      const local = mul(mul([1, 0, 0, 1, get(e, 10), get(e, 20)], [cs, sn, -sn, cs, 0, 0]), mul([get(e, 41, 1), 0, 0, get(e, 42, 1), 0, 0], [1, 0, 0, 1, -b.bx, -b.by]));
      const sub = mul(M, local);
      const inner = { segs: [], solids: [] };
      for (const be of b.ents) { const g = geom(be, blocks, sub, depth + 1); append(inner.segs, g.segs); append(inner.solids, g.solids); }
      // Cả block nhỏ → có thể là một cột
      const pts = [];
      for (const s of inner.segs) pts.push([s[0], s[1]], [s[2], s[3]]);
      for (const s of inner.solids) pts.push([s.x0, s.y0], [s.x1, s.y1]);
      if (inner.segs.length <= 40) box(pts, e.layer, { block: true });
      for (const s of inner.segs) segs.push([s[0], s[1], s[2], s[3], e.layer]);
    }
  }
  return { segs, solids };
}

const cluster = (vals, tol) => {
  const s = [...vals].sort((a, b) => a - b), out = [];
  for (const v of s) { const l = out[out.length - 1]; if (l && v - l.max <= tol) { l.max = v; l.sum += v; l.n++; } else out.push({ max: v, sum: v, n: 1 }); }
  return out.map((c) => ({ v: c.sum / c.n, n: c.n }));
};

// Chuyển DXF thành mặt bằng. Trả về { sx, sy, mask, report, lines } hoặc ném lỗi tiếng Việt.
// Chỉ lấy nét vẽ (mét) để làm nền: dùng cho trình vẽ mặt bằng và nền 3D
export function dxfToLines(text, max = 30000) {
  const { header, blocks, entities } = readAll(text);
  const segs = [];
  for (const e of entities) append(segs, geom(e, blocks).segs);
  if (!segs.length) throw new Error('Không có nét vẽ nào trong file.');
  const k = unitScale(header, segs, []);
  let x0 = Infinity, y1 = -Infinity;
  for (const s of segs) { x0 = Math.min(x0, s[0], s[2]); y1 = Math.max(y1, s[1], s[3]); }
  const step = Math.max(1, Math.ceil(segs.length / max)), lines = [];
  for (let i = 0; i < segs.length; i += step) { const s = segs[i]; lines.push([(s[0] - x0) * k, (y1 - s[1]) * k, (s[2] - x0) * k, (y1 - s[3]) * k]); }
  return { lines, count: segs.length };
}

function readAll(text) {
  if (text.startsWith('AutoCAD Binary DXF')) throw new Error('Đây là DXF dạng nhị phân. Trong AutoCAD chọn Save As → DXF, bấm Tools → Options → chọn ASCII rồi lưu lại.');
  if (!/\bSECTION\b/.test(text.slice(0, 5000)) && !/\bENTITIES\b/.test(text)) throw new Error('File không phải DXF hợp lệ.');
  const r = parseDxf(text);
  if (!r.entities.length) throw new Error('Không đọc được hình nào trong file. Hãy lưu bản vẽ dạng DXF (ASCII).');
  return r;
}

function unitScale(header, segs, solids) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const s of segs) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
  for (const s of solids) { x0 = Math.min(x0, s.x0); x1 = Math.max(x1, s.x1); y0 = Math.min(y0, s.y0); y1 = Math.max(y1, s.y1); }
  const ext = x0 < Infinity ? Math.max(x1 - x0, y1 - y0) : 0;
  const u = +header.$INSUNITS;
  return u === 4 ? 0.001 : u === 5 ? 0.01 : u === 6 ? 1 : ext > 1000 ? 0.001 : 1;
}

export function dxfToPlan(text, opts = {}) {
  if (text.startsWith('AutoCAD Binary DXF')) throw new Error('Đây là DXF dạng nhị phân. Trong AutoCAD chọn Save As → DXF, bấm Tools → Options → chọn ASCII rồi lưu lại.');
  if (!/\bSECTION\b/.test(text.slice(0, 5000)) && !/\bENTITIES\b/.test(text)) throw new Error('File không phải DXF hợp lệ.');
  const maxX = opts.maxX || 16, maxY = opts.maxY || 12;
  const { header, blocks, entities } = parseDxf(text);
  if (!entities.length) throw new Error('Không đọc được hình nào trong file. Hãy lưu bản vẽ dạng DXF (ASCII).');
  const segs = [], solids = [];
  for (const e of entities) { const g = geom(e, blocks); append(segs, g.segs); append(solids, g.solids); }
  if (segs.length > 3e6) throw new Error('Bản vẽ quá lớn. Hãy xoá bớt hoặc chỉ giữ các lớp trục và cột (lệnh LAYISO trong AutoCAD) rồi lưu DXF lại.');

  // Đơn vị: $INSUNITS 4 = mm, 5 = cm, 6 = m; không có thì đoán theo độ lớn bản vẽ.
  const k = unitScale(header, segs, solids);
  const unitName = k === 0.001 ? 'mm' : k === 0.01 ? 'cm' : 'm';

  const r2 = (v) => Math.round(v * 100) / 100;
  const warn = [];

  // Cột ứng viên: hình kín nhỏ, gần vuông; ưu tiên lớp có tên cột. Đồ nội thất thường dài, to hoặc không thẳng hàng.
  const all0 = solids.map((s) => ({ x: ((s.x0 + s.x1) / 2) * k, y: ((s.y0 + s.y1) / 2) * k, w: (s.x1 - s.x0) * k, h: (s.y1 - s.y0) * k, layer: s.layer }));
  let cols = all0.filter((c) => COL_LAYER.test(c.layer) && c.w >= 0.1 && c.w <= 2 && c.h >= 0.1 && c.h <= 2);
  const namedCols = cols.length >= 4;
  if (!namedCols) cols = all0.filter((c) => c.w >= 0.15 && c.w <= 1.2 && c.h >= 0.15 && c.h <= 1.2 && Math.max(c.w, c.h) / Math.min(c.w, c.h) <= 3);
  // bỏ trùng (cùng một cột vẽ cả khung + hatch + block)
  { const seen = new Set(); cols = cols.filter((c) => { const key = Math.round(c.x * 10) + ',' + Math.round(c.y * 10); if (seen.has(key)) return false; seen.add(key); return true; }); }

  // Phương án 1: lưới từ đường thẳng đứng / nằm ngang dài (ưu tiên lớp có tên trục)
  const ax = [];
  for (const [x1, y1, x2, y2, layer] of segs) {
    const X1 = x1 * k, Y1 = y1 * k, X2 = x2 * k, Y2 = y2 * k, len = Math.hypot(X2 - X1, Y2 - Y1);
    if (len < 3) continue;
    const vert = Math.abs(X2 - X1) < 0.02, hor = Math.abs(Y2 - Y1) < 0.02;
    if (vert || hor) ax.push({ x: (X1 + X2) / 2, y: (Y1 + Y2) / 2, len, vert, layer });
  }
  const named = ax.filter((s) => AXIS_LAYER.test(s.layer));
  let src = named.length >= 4 ? named : ax;
  let maxLen = 0;
  for (const s of src) if (s.len > maxLen) maxLen = s.len;
  src = src.filter((s) => s.len >= maxLen * (named.length >= 4 ? 0.3 : 0.6));
  const prune = (a) => a.filter((v, i) => i === 0 || v - a[i - 1] >= 1.5);
  const cands = [];
  const lx = prune(cluster(src.filter((s) => s.vert).map((s) => s.x), 0.15).map((c) => c.v));
  const ly = prune(cluster(src.filter((s) => !s.vert).map((s) => s.y), 0.15).map((c) => c.v));
  if (lx.length >= 2 && ly.length >= 2) cands.push({ xs: lx, ys: ly, source: named.length >= 4 ? 'lớp trục' : 'đường thẳng dài', pri: named.length >= 4 ? 2 : 0 });
  // Phương án 2: lưới từ vị trí cột. Cột thật thường cùng một cỡ và thẳng hàng; đồ nội thất thì lộn xộn.
  // Gom ứng viên theo kích thước (5 cm), mỗi nhóm thử dựng lưới, giữ nhóm có nhiều cột thẳng hàng nhất.
  const bySize = new Map();
  for (const c of cols) {
    const a = Math.round(Math.min(c.w, c.h) * 20), b = Math.round(Math.max(c.w, c.h) * 20), key = a + 'x' + b;
    if (!bySize.has(key)) bySize.set(key, []);
    bySize.get(key).push(c);
  }
  const groups = [...bySize.values()].filter((g) => g.length >= 4);
  if (groups.length > 1 && cols.length >= 4) groups.push(cols); // phòng khi cột có nhiều cỡ
  for (const g of groups) {
    const cx = prune(cluster(g.map((c) => c.x), 0.3).filter((c) => c.n >= 2).map((c) => c.v));
    const cy = prune(cluster(g.map((c) => c.y), 0.3).filter((c) => c.n >= 2).map((c) => c.v));
    if (cx.length >= 2 && cy.length >= 2) cands.push({ xs: cx, ys: cy, source: 'vị trí cột', pri: 1, members: g });
  }
  if (!cands.length) throw new Error('Không tìm thấy lưới trục. Hãy để đường trục trên lớp tên có chữ TRUC / AXIS / GRID, hoặc vẽ cột dạng hình chữ nhật kín.');

  // Chấm điểm: số cột rơi đúng giao điểm trục; chọn phương án khớp nhiều cột nhất
  const score = (g) => {
    const sp = [];
    for (let i = 1; i < g.xs.length; i++) sp.push(g.xs[i] - g.xs[i - 1]);
    for (let i = 1; i < g.ys.length; i++) sp.push(g.ys[i] - g.ys[i - 1]);
    const snap = Math.min(0.6, arrMin(sp) * 0.2);
    const has = new Set();
    let matched = 0;
    for (const c of g.members || cols) {
      const i = g.xs.findIndex((x) => Math.abs(x - c.x) <= snap), j = g.ys.findIndex((y) => Math.abs(y - c.y) <= snap);
      if (i >= 0 && j >= 0) { has.add(i + ',' + j); matched++; }
    }
    // Điểm: số giao điểm có cột × tỉ lệ giao điểm có cột (lưới thật thì gần như giao điểm nào cũng có cột)
    const fill = has.size / (g.xs.length * g.ys.length);
    return { ...g, has, matched, rank: has.size * fill + g.pri * 0.01 };
  };
  const scored = cands.map(score).sort((a, b) => b.rank - a.rank);
  let { xs, ys, has, matched, source } = scored[0];

  if (xs.length - 1 > maxX) { warn.push(`Bản vẽ có ${xs.length - 1} nhịp X, chỉ lấy ${maxX} nhịp đầu.`); xs = xs.slice(0, maxX + 1); }
  if (ys.length - 1 > maxY) { warn.push(`Bản vẽ có ${ys.length - 1} nhịp Y, chỉ lấy ${maxY} nhịp đầu.`); ys = ys.slice(0, maxY + 1); }
  // Đánh số lại giao điểm sau khi cắt bớt, trục A ở trên (y lớn nhất)
  const hasR = new Set();
  for (const key of has) { const [i, j] = key.split(',').map(Number); if (i < xs.length && j < ys.length) hasR.add(i + ',' + (ys.length - 1 - j)); }
  has = hasR;
  ys = ys.slice().reverse();
  const sx = xs.slice(1).map((v, i) => r2(v - xs[i]));
  const sy = ys.slice(1).map((v, i) => r2(ys[i] - v));

  const mask = [];
  for (let j = 0; j < sy.length; j++) {
    let r = '';
    for (let i = 0; i < sx.length; i++) {
      const n = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].filter(([a, b]) => has.has(a + ',' + b)).length;
      r += has.size ? (n >= 3 ? '1' : '0') : '1';
    }
    mask.push(r);
  }
  if (!mask.some((r) => r.includes('1'))) for (let j = 0; j < mask.length; j++) mask[j] = '1'.repeat(sx.length);

  // Nét bản vẽ để hiện làm nền (đổi về toạ độ phần mềm: gốc ở tâm, z = -y)
  const W = xs[xs.length - 1] - xs[0], D = ys[0] - ys[ys.length - 1];
  const ox = xs[0] + W / 2, oy = ys[ys.length - 1] + D / 2;
  const pad = Math.max(W, D) * 0.6;
  const lines = [];
  for (const [x1, y1, x2, y2] of segs) {
    const a = [x1 * k - ox, -(y1 * k - oy)], b = [x2 * k - ox, -(y2 * k - oy)];
    if (Math.max(Math.abs(a[0]), Math.abs(b[0])) > W / 2 + pad || Math.max(Math.abs(a[1]), Math.abs(b[1])) > D / 2 + pad) continue;
    lines.push([a[0], a[1], b[0], b[1]]);
    if (lines.length > 20000) break;
  }
  // Kiến trúc từ bản vẽ: chiều dài tường (2 mặt nét → chia 2), số cửa đi, cửa sổ (block)
  let wallFaces = 0;
  const wallLayers = new Set();
  for (const sg of segs) if (WALL_LAYER.test(sg[4] || '')) { wallFaces += Math.hypot(sg[2] - sg[0], sg[3] - sg[1]) * k; wallLayers.add(sg[4]); }
  let doors = 0, windows = 0;
  for (const e of entities) {
    if (e.type !== 'INSERT') continue;
    const nm = (e.codes.find(([c]) => c === 2) || [0, ''])[1];
    if (WIN_RE.test(nm) || WIN_RE.test(e.layer)) windows++;
    else if (DOOR_RE.test(nm) || DOOR_RE.test(e.layer)) doors++;
  }
  const arch = { wallLen: r2(wallFaces / 2), doors, windows, layers: [...wallLayers].slice(0, 6), walls: [] };
  for (const sg of segs) {
    if (!WALL_LAYER.test(sg[4] || '')) continue;
    const a = [sg[0] * k - ox, -(sg[1] * k - oy)], b = [sg[2] * k - ox, -(sg[3] * k - oy)];
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.3) continue;
    arch.walls.push([r2(a[0]), r2(a[1]), r2(b[0]), r2(b[1])]);
    if (arch.walls.length >= 4000) break;
  }
  if (!has.size) warn.push('Không nhận ra cột ở giao điểm trục nào, tạm coi tất cả các ô đều có sàn. Bản vẽ nội thất thường không vẽ cột rõ; nên dùng bản vẽ mặt bằng kết cấu hoặc định vị.');
  return {
    sx, sy, mask, lines,
    arch, report: { unit: unitName, source, nx: sx.length, ny: sy.length, columns: cols.length, matched, entities: entities.length, warn, alt: scored.length > 1 ? scored[1].source + ' khớp ' + scored[1].matched + ' cột' : '' },
  };
}


// Chuyển các nét DXF trên layer có tên tường thành các tường editable trong Skyline.
// Đây là phép chuyển có chọn lọc, không cố đoán tường từ mọi nét của bản vẽ.
export function dxfToEditableWalls(text) {
  const { header, blocks, entities } = readAll(text);
  const segs = [];
  for (const e of entities) append(segs, geom(e, blocks).segs);
  if (!segs.length) throw new Error('DXF không có nét vẽ để chuyển.');
  const k = unitScale(header, segs, []);
  const rawSelected = segs.filter(s => WALL_LAYER.test(s[4] || '') && Math.hypot(s[2]-s[0], s[3]-s[1]) * k >= 0.3);
  // Loại đoạn trùng hoàn toàn (DXF thường có nét chồng do copy hoặc layer phụ).
  const seen = new Set();
  const selected = rawSelected.filter(s => {
    const a = [Math.round(s[0]*k*100), Math.round(s[1]*k*100)], b = [Math.round(s[2]*k*100), Math.round(s[3]*k*100)];
    const p = a.join(',') + '|' + b.join(','), q = b.join(',') + '|' + a.join(',');
    const key = p < q ? p : q;
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  if (!selected.length) throw new Error('Không tìm thấy nét tường. Hãy đặt tên layer có chữ WALL / TUONG / TƯỜNG / XAY.');
  let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
  for(const s of selected){x0=Math.min(x0,s[0],s[2]);x1=Math.max(x1,s[0],s[2]);y0=Math.min(y0,s[1],s[3]);y1=Math.max(y1,s[1],s[3]);}
  // origin ở góc trái-trên vùng nét tường, Z hướng xuống.
  const walls=selected.map((s,i)=>({id:'dxfw'+i,x1:Math.round((s[0]-x0)*k*100)/100,z1:Math.round((y1-s[1])*k*100)/100,x2:Math.round((s[2]-x0)*k*100)/100,z2:Math.round((y1-s[3])*k*100)/100,t:0.2}));
  return {walls,count:walls.length,scale:k,unit:k===0.001?'mm':k===0.01?'cm':'m',width:(x1-x0)*k,depth:(y1-y0)*k};
}
