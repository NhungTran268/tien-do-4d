import { normalizeParams } from './layout.js';

// Lưu / mở dự án. Hiện lưu trong trình duyệt (localStorage) và xuất/nhập file .json.
// Sau này thay phần lưu trình duyệt bằng API máy chủ (PostgreSQL) mà không đổi định dạng file.
export const FORMAT = 'skyline4d';
const OLD_FORMATS = ['tien-do-4d'];
export const VERSION = 2;
const KEY = 'td4d.projects';
const LAST = 'td4d.last';

export const DEFAULT_PARAMS = {
  shape: 'U', floors: 12, base: 1, bx: 5, by: 4, span: 6, fh: 3.6,
  sx: null, sy: null, mask: null, core: null, equip: null, bh: 3.3, cyc: 7, limit: 70, start: '2026-12-07',
};

export function makeProject(name, params) {
  return { format: FORMAT, version: VERSION, name, params: { ...params }, savedAt: new Date().toISOString() };
}

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; }
}
function writeAll(all) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
}

export const listProjects = () => Object.values(readAll()).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
export function saveProject(p) {
  const all = readAll();
  all[p.name] = p;
  const ok = writeAll(all);
  try { localStorage.setItem(LAST, p.name); } catch {}
  return ok;
}
export const getProject = (name) => readAll()[name] || null;
export function deleteProject(name) {
  const all = readAll();
  delete all[name];
  writeAll(all);
}
export function lastProject() {
  try { const n = localStorage.getItem(LAST); return n ? getProject(n) : null; } catch { return null; }
}

// Kiểm tra file nhập vào, chỉ nhận các thông số đã biết và trong giới hạn.
const LIMITS = { floors: [3, 30], base: [0, 2], bx: [1, 16], by: [1, 12], cyc: [4, 14], limit: [20, 200] };
export function parseProject(text) {
  let d;
  try { d = JSON.parse(text); } catch { throw new Error('File không phải dự án Skyline 4D. Hãy chọn file .skyline4d.json đã xuất từ ứng dụng; bản vẽ DXF thì nhập ở mục Mặt bằng công trình.'); }
  if (!d || !(d.format === FORMAT || OLD_FORMATS.includes(d.format)) || !d.params) throw new Error('File không phải dự án Skyline 4D');
  const p = { ...DEFAULT_PARAMS };
  for (const [k, [lo, hi]] of Object.entries(LIMITS)) {
    const v = Number(d.params[k]);
    if (Number.isFinite(v)) p[k] = Math.min(hi, Math.max(lo, Math.round(v)));
  }
  if (['U', 'R', 'L'].includes(d.params.shape)) p.shape = d.params.shape;
  if (/^\d{4}-\d{2}-\d{2}$/.test(d.params.start || '')) p.start = d.params.start;
  for (const k of ['sx', 'sy', 'mask', 'core', 'equip', 'arch']) if (d.params[k] != null) p[k] = d.params[k];
  return makeProject(String(d.name || 'Dự án nhập').slice(0, 80), normalizeParams(p));
}

export function downloadProject(p) {
  const blob = new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = (p.name || 'du-an').replace(/[^\p{L}\p{N}_-]+/gu, '-') + '.skyline4d.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
