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

// Hình học đơn giản của một entity: các đoạn thẳng và "khối" (cột ứng viên).
function geom(e, blocks, tf = { x: 0, y: 0, sx: 1, sy: 1, depth: 0 }) {
  const segs = [], solids = [];
  const T = (x, y) => [tf.x + x * tf.sx, tf.y + y * tf.sy];
  if (e.type === 'LINE') {
    segs.push([...T(get(e, 10), get(e, 20)), ...T(get(e, 11), get(e, 21)), e.layer]);
  } else if (e.type === 'LWPOLYLINE') {
    const xs = all(e, 10), ys = all(e, 20), closed = (get(e, 70) & 1) === 1;
    const pts = xs.map((x, i) => T(x, ys[i]));
    for (let i = 0; i + 1 < pts.length; i++) segs.push([...pts[i], ...pts[i + 1], e.layer]);
    if (closed && pts.length >= 3) {
      segs.push([...pts[pts.length - 1], ...pts[0], e.layer]);
      const px = pts.map((p) => p[0]), py = pts.map((p) => p[1]);
      solids.push({ x0: arrMin(px), x1: arrMax(px), y0: arrMin(py), y1: arrMax(py), layer: e.layer });
    }
  } else if (e.type === 'CIRCLE') {
    const [x, y] = T(get(e, 10), get(e, 20)), r = get(e, 40) * Math.abs(tf.sx);
    solids.push({ x0: x - r, x1: x + r, y0: y - r, y1: y + r, layer: e.layer });
  } else if (e.type === 'INSERT' && tf.depth < 3) {
    const b = blocks[e.codes.find(([c]) => c === 2)?.[1]];
    if (b) {
      const sx = get(e, 41, 1) * tf.sx, sy = get(e, 42, 1) * tf.sy;
      const [ix, iy] = T(get(e, 10), get(e, 20));
      const sub = { x: ix - b.bx * sx, y: iy - b.by * sy, sx, sy, depth: tf.depth + 1 };
      const inner = { segs: [], solids: [] };
      for (const be of b.ents) { const g = geom(be, blocks, sub); append(inner.segs, g.segs); append(inner.solids, g.solids); }
      // Cả block nhỏ → coi là một cột
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (const s of inner.segs) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
      for (const s of inner.solids) { x0 = Math.min(x0, s.x0); x1 = Math.max(x1, s.x1); y0 = Math.min(y0, s.y0); y1 = Math.max(y1, s.y1); }
      if (x0 < Infinity) solids.push({ x0, x1, y0, y1, layer: e.layer, block: true });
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
  const ext = (() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of segs) { x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]); y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]); }
    for (const s of solids) { x0 = Math.min(x0, s.x0); x1 = Math.max(x1, s.x1); y0 = Math.min(y0, s.y0); y1 = Math.max(y1, s.y1); }
    return x0 < Infinity ? Math.max(x1 - x0, y1 - y0) : 0;
  })();
  const u = +header.$INSUNITS;
  let k = u === 4 ? 0.001 : u === 5 ? 0.01 : u === 6 ? 1 : ext > 1000 ? 0.001 : 1;
  const unitName = k === 0.001 ? 'mm' : k === 0.01 ? 'cm' : 'm';

  // Đường trục: đoạn thẳng đứng / nằm ngang, dài; ưu tiên lớp có tên trục.
  const ax = segs.map(([x1, y1, x2, y2, layer]) => ({ x1: x1 * k, y1: y1 * k, x2: x2 * k, y2: y2 * k, layer }))
    .map((s) => ({ ...s, len: Math.hypot(s.x2 - s.x1, s.y2 - s.y1), vert: Math.abs(s.x2 - s.x1) < 0.02, hor: Math.abs(s.y2 - s.y1) < 0.02 }))
    .filter((s) => (s.vert || s.hor) && s.len >= 3);
  const named = ax.filter((s) => AXIS_LAYER.test(s.layer));
  let src = named.length >= 4 ? named : ax;
  let maxLen = 0;
  for (const s of src) if (s.len > maxLen) maxLen = s.len;
  src = src.filter((s) => s.len >= maxLen * (named.length >= 4 ? 0.3 : 0.6));
  const tol = 0.15;
  let xs = cluster(src.filter((s) => s.vert).map((s) => (s.x1 + s.x2) / 2), tol).map((c) => c.v);
  let ys = cluster(src.filter((s) => s.hor).map((s) => (s.y1 + s.y2) / 2), tol).map((c) => c.v);

  // Cột: hình kín nhỏ 0,15–2 m; ưu tiên lớp có tên cột.
  let cols = solids.map((s) => ({ x: ((s.x0 + s.x1) / 2) * k, y: ((s.y0 + s.y1) / 2) * k, w: (s.x1 - s.x0) * k, h: (s.y1 - s.y0) * k, layer: s.layer }))
    .filter((c) => c.w >= 0.15 && c.w <= 2 && c.h >= 0.15 && c.h <= 2);
  const namedCols = cols.filter((c) => COL_LAYER.test(c.layer));
  if (namedCols.length >= 4) cols = namedCols;
  let source = 'đường trục';
  if ((xs.length < 2 || ys.length < 2) && cols.length >= 4) {
    xs = cluster(cols.map((c) => c.x), 0.4).filter((c) => c.n >= 2).map((c) => c.v);
    ys = cluster(cols.map((c) => c.y), 0.4).filter((c) => c.n >= 2).map((c) => c.v);
    source = 'vị trí cột';
  }
  if (xs.length < 2 || ys.length < 2) throw new Error('Không tìm thấy lưới trục. Hãy để đường trục trên lớp tên có chữ TRUC / AXIS / GRID, hoặc vẽ cột dạng hình chữ nhật kín.');

  // Bỏ nhịp quá nhỏ (đường trùng, trục phụ)
  const prune = (a) => a.filter((v, i) => i === 0 || v - a[i - 1] >= 1.5);
  xs = prune(xs);
  ys = prune(ys);
  const warn = [];
  if (xs.length - 1 > maxX) { warn.push(`Bản vẽ có ${xs.length - 1} nhịp X, chỉ lấy ${maxX} nhịp đầu.`); xs = xs.slice(0, maxX + 1); }
  if (ys.length - 1 > maxY) { warn.push(`Bản vẽ có ${ys.length - 1} nhịp Y, chỉ lấy ${maxY} nhịp đầu.`); ys = ys.slice(0, maxY + 1); }
  ys = ys.slice().reverse(); // trục A ở trên (y lớn nhất)
  const r2 = (v) => Math.round(v * 100) / 100;
  const sx = xs.slice(1).map((v, i) => r2(v - xs[i]));
  const sy = ys.slice(1).map((v, i) => r2(ys[i] - v));

  // Cột gắn vào giao điểm trục gần nhất
  const snap = Math.min(1, Math.min(arrMin(sx), arrMin(sy)) * 0.25);
  const has = new Set();
  let matched = 0;
  for (const c of cols) {
    const i = xs.findIndex((x) => Math.abs(x - c.x) <= snap), j = ys.findIndex((y) => Math.abs(y - c.y) <= snap);
    if (i >= 0 && j >= 0) { has.add(i + ',' + j); matched++; }
  }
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
  if (!has.size) warn.push('Không nhận ra cột nào, tạm coi tất cả các ô đều có sàn.');
  return {
    sx, sy, mask, lines,
    report: { unit: unitName, source, nx: sx.length, ny: sy.length, columns: cols.length, matched, entities: entities.length, warn },
  };
}
