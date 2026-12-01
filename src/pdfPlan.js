// Đọc bản vẽ PDF (xuất từ AutoCAD, Revit, ArchiCAD…) để làm nền và chuyển thành tường.
// PDF không có đơn vị thật: toạ độ là point (1/72 inch) trên tờ giấy. Biết tỉ lệ bản vẽ (1:100…) thì
// 1 pt trên giấy = 25,4 / 72 mm × tỉ lệ ngoài thực tế.
// PDF vector: lấy từng nét (kèm bề dày nét, nét tô hay nét viền). PDF scan: chỉ có ảnh, dùng làm nền để đồ.
import { wallsFromFaces } from './dxf.js';

export const PT_MM = 25.4 / 72;
const OPS = { save: 10, restore: 11, transform: 12, setLineWidth: 2, stroke: 20, closeStroke: 21, fill: 22, eoFill: 23, fillStroke: 24, eoFillStroke: 25, closeFillStroke: 26, closeEOFillStroke: 27, endPath: 28, constructPath: 91, paintFormXObjectBegin: 74, paintFormXObjectEnd: 75, paintImageXObject: 85, paintInlineImageXObject: 86, paintImageMaskXObject: 83 };
const FILL = new Set([OPS.fill, OPS.eoFill, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);
const STROKE = new Set([OPS.stroke, OPS.closeStroke, OPS.fillStroke, OPS.eoFillStroke, OPS.closeFillStroke, OPS.closeEOFillStroke]);

let lib = null;
// Nạp pdf.js khi cần (thư viện nặng, chỉ tải lúc người dùng chọn PDF)
async function pdfjs() {
  if (lib) return lib;
  const [m, w] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  m.GlobalWorkerOptions.workerSrc = w.default;
  return (lib = m);
}
export function useLib(m) { lib = m; } // cho bài kiểm tra chạy trong Node

export async function openPdf(data) {
  const m = await pdfjs();
  const task = m.getDocument({ data: typeof Buffer !== 'undefined' && Buffer.isBuffer(data) ? new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.length)) : data instanceof Uint8Array ? data : new Uint8Array(data), isEvalSupported: false });
  const doc = await task.promise;
  doc.close = () => task.destroy(); // giải phóng bộ nhớ và luồng phụ khi đổi file
  return doc;
}

const mul = (a, b) => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]];

// Tất cả nét thẳng của một trang, toạ độ point trên giấy (gốc góc dưới trái, y hướng lên).
// Mỗi nét: [x1, y1, x2, y2, bề dày nét (pt), loại: 's' viền | 'f' tô | 'c' đoạn cong]
export async function pageSegments(page, max = 120000) {
  const list = await page.getOperatorList();
  const segs = [];
  let ctm = [1, 0, 0, 1, 0, 0], lw = 1, images = 0;
  const stack = [];
  const fn = list.fnArray, args = list.argsArray;
  for (let i = 0; i < fn.length && segs.length < max; i++) {
    const f = fn[i], a = args[i];
    if (f === OPS.save) stack.push([ctm, lw]);
    else if (f === OPS.restore) { const s = stack.pop(); if (s) [ctm, lw] = s; }
    else if (f === OPS.transform) ctm = mul(ctm, a);
    else if (f === OPS.paintFormXObjectBegin) { stack.push([ctm, lw]); if (a && a[0]) ctm = mul(ctm, a[0]); }
    else if (f === OPS.paintFormXObjectEnd) { const s = stack.pop(); if (s) [ctm, lw] = s; }
    else if (f === OPS.setLineWidth) lw = a[0];
    else if (f === OPS.paintImageXObject || f === OPS.paintInlineImageXObject || f === OPS.paintImageMaskXObject) images++;
    else if (f === OPS.constructPath) {
      const op = a[0], d = a[1] && a[1][0];
      if (!d || op === OPS.endPath) continue; // đường cắt (clip), không vẽ
      const fill = FILL.has(op), stroke = STROKE.has(op);
      if (!fill && !stroke) continue;
      const scale = Math.sqrt(Math.abs(ctm[0] * ctm[3] - ctm[1] * ctm[2])) || 1;
      const w = lw * scale, kind = stroke ? 's' : 'f';
      const T = (x, y) => [ctm[0] * x + ctm[2] * y + ctm[4], ctm[1] * x + ctm[3] * y + ctm[5]];
      let cx = 0, cy = 0, sx = 0, sy = 0;
      for (let j = 0; j < d.length && segs.length < max;) {
        const c = d[j++];
        if (c === 0) { [cx, cy] = T(d[j++], d[j++]); sx = cx; sy = cy; }
        else if (c === 1) { const [x, y] = T(d[j++], d[j++]); segs.push([cx, cy, x, y, w, kind]); cx = x; cy = y; }
        else if (c === 2) { j += 4; const [x, y] = T(d[j++], d[j++]); segs.push([cx, cy, x, y, w, 'c']); cx = x; cy = y; }
        else if (c === 3) { j += 2; const [x, y] = T(d[j++], d[j++]); segs.push([cx, cy, x, y, w, 'c']); cx = x; cy = y; }
        else if (c === 4) { if (cx !== sx || cy !== sy) segs.push([cx, cy, sx, sy, w, kind]); cx = sx; cy = sy; }
        else break;
      }
    }
  }
  return { segs, images };
}

// Chọn nét là mặt tường: mảng tô (tường tô đặc) và nét viền đậm nhất chiếm ≥ 15% tổng chiều dài nét.
export function wallFaces(segs, k) {
  const len = (s) => Math.hypot(s[2] - s[0], s[3] - s[1]);
  const strokes = segs.filter((s) => s[5] === 's' && len(s) * k > 0.05);
  const fills = segs.filter((s) => s[5] === 'f' && len(s) * k > 0.05);
  const byW = new Map();
  let total = 0;
  for (const s of strokes) { const w = Math.round(s[4] * 100) / 100, L = len(s); byW.set(w, (byW.get(w) || 0) + L); total += L; }
  const ws = [...byW.keys()].sort((a, b) => b - a);
  let thr = Infinity, acc = 0;
  for (const w of ws) { acc += byW.get(w); if (acc >= 0.15 * total) { thr = w; break; } }
  const minW = ws.length ? ws[ws.length - 1] : 0;
  const thick = thr > minW * 1.3 ? strokes.filter((s) => Math.round(s[4] * 100) / 100 >= thr) : [];
  // mảng tô quá to (nền phòng, khung tên tô màu) hoặc rất nhiều cạnh nhỏ (chữ) bị loại theo độ dài cạnh
  const f2 = fills.filter((s) => len(s) * k < 30);
  return { faces: thick.concat(f2), thr: thick.length ? thr : 0, fills: f2.length };
}

// Đọc một trang: nét nền (mét, gốc góc trên trái tờ giấy, z hướng xuống) và thử chuyển thành tường.
// ratio: tỉ lệ bản vẽ, ví dụ 100 cho 1:100.
export async function readPdfPage(doc, n = 1, ratio = 100, { maxLines = 30000 } = {}) {
  const page = await doc.getPage(n);
  const vp = page.getViewport({ scale: 1 }); // đã tính cả góc xoay trang (/Rotate), toạ độ hiển thị y hướng xuống
  const t = vp.transform, k = (PT_MM * ratio) / 1000; // pt → m ngoài thực tế
  const { segs: raw, images } = await pageSegments(page);
  const segs = raw.map(([x1, y1, x2, y2, w, kind]) => [t[0] * x1 + t[2] * y1 + t[4], t[1] * x1 + t[3] * y1 + t[5], t[0] * x2 + t[2] * y2 + t[4], t[1] * x2 + t[3] * y2 + t[5], w, kind]);
  const W = vp.width * k, D = vp.height * k;
  const step = Math.max(1, Math.ceil(segs.length / maxLines));
  const lines = [];
  for (let i = 0; i < segs.length; i += step) { const s = segs[i]; lines.push([s[0] * k, s[1] * k, s[2] * k, s[3] * k]); }
  return { page, n, pages: doc.numPages, k, W, D, H: vp.height, lines, count: segs.length, images, segs };
}

// Chuyển nét đậm / mảng tô của trang thành tường sửa được (toạ độ khớp với nền của readPdfPage)
export function pdfWalls(r) {
  const { faces, thr, fills } = wallFaces(r.segs, r.k);
  if (faces.length < 4) throw new Error('Không nhận ra nét tường trong PDF (tường cần vẽ nét đậm hơn hoặc tô đặc). Hãy dùng công cụ Tường đồ theo nền.');
  const raw = faces.map((s) => [s[0] * r.k, (r.H - s[1]) * r.k, s[2] * r.k, (r.H - s[3]) * r.k]); // trục y hướng lên
  const out = wallsFromFaces(raw.slice(0, 6000), []);
  if (!out.walls.length) throw new Error('Không ghép được tường từ PDF. Hãy dùng công cụ Tường đồ theo nền.');
  // đưa về cùng gốc với nền (góc trên trái tờ giấy)
  const dx = out.x0, dz = r.H * r.k - out.y1;
  for (const w of out.walls) { w.x1 = +(w.x1 + dx).toFixed(3); w.x2 = +(w.x2 + dx).toFixed(3); w.z1 = +(w.z1 + dz).toFixed(3); w.z2 = +(w.z2 + dz).toFixed(3); }
  return { ...out, thr, fills, thrMm: Math.round(thr * PT_MM * 100) / 100 };
}

// Ảnh của trang (cho PDF scan, hoặc xem trước). Trả về data URL PNG.
export async function renderPage(page, maxPx = 2400) {
  const v0 = page.getViewport({ scale: 1 });
  const scale = Math.min(4, maxPx / Math.max(v0.width, v0.height));
  const v = page.getViewport({ scale });
  const c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  await page.render({ canvasContext: ctx, viewport: v, canvas: c }).promise;
  return c.toDataURL('image/png');
}
