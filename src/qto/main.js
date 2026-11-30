import { structQty, archQty, estimate, DEFAULT_ASSUME, DEFAULT_PRICES, GROUPS } from './quantities.js';
import { normalizeParams } from '../layout.js';
import { DEFAULT_PARAMS, listAll, getById, getCurrent, setCurrent } from '../project.js';
import { mountBar, watchProject } from '../projectBar.js';
import { samplePlan, sanitize } from '../floorplan/model.js';
import { esc, installErrorReporter } from '../util.js';

const $ = (id) => document.getElementById(id);
const SKEY = 'skyline.qto.settings', HANDOFF = 'skyline.qto.handoff';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

const saved = read(SKEY, {});
const st = {
  prices: { ...DEFAULT_PRICES, ...(saved.prices || {}) },
  assume: { ...DEFAULT_ASSUME, ...(saved.assume || {}), steel: { ...DEFAULT_ASSUME.steel, ...((saved.assume || {}).steel || {}) } },
  contingency: saved.contingency ?? 5,
  vat: saved.vat ?? 10,
  est: null, items: [], meta: {},
};
// Bỏ giá trị hỏng đã lưu từ trước
for (const [k, v] of Object.entries(st.assume)) if (k !== 'steel' && !(Number.isFinite(+v) && +v > 0)) st.assume[k] = DEFAULT_ASSUME[k];
for (const [k, v] of Object.entries(st.assume.steel)) if (!(Number.isFinite(+v) && +v >= 0)) st.assume.steel[k] = DEFAULT_ASSUME.steel[k];
for (const [k, v] of Object.entries(st.prices)) if (!(Number.isFinite(+v) && +v >= 0)) st.prices[k] = DEFAULT_PRICES[k] ?? 0;
if (!(st.contingency >= 0 && st.contingency <= 50)) st.contingency = 5;
if (!(st.vat >= 0 && st.vat <= 20)) st.vat = 10;
const persist = () => write(SKEY, { prices: st.prices, assume: st.assume, contingency: st.contingency, vat: st.vat });
const vnd = (v) => Math.round(v).toLocaleString('vi-VN');
const n2 = (v) => (Math.round(v * 100) / 100).toLocaleString('vi-VN');
const short = (v) => (v >= 1e9 ? (v / 1e9).toLocaleString('vi-VN', { maximumFractionDigits: 2 }) + ' tỷ' : (v / 1e6).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' triệu');
function toast(msg) { const t = $('toast'); t.textContent = msg; t.style.opacity = 1; clearTimeout(toast.h); toast.h = setTimeout(() => (t.style.opacity = 0), 2400); }

/* ---------- công trình: một nguồn duy nhất, không trộn hai nhà ---------- */
let stamp = '';
const setName = mountBar($('pbar'), 'dutoan', { onSwitch: (id) => { loadSources(id); compute(); } });
function loadSources(sel) {
  const list = listAll();
  const opts = list.map((p) => [p.id, p.name]).concat([['sample', 'Công trình mẫu 12 tầng, 1 hầm (minh hoạ)']]);
  $('srcP').innerHTML = opts.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  const want = sel || getCurrent();
  $('srcP').value = opts.some(([v]) => v === want) ? want : opts[0][0];
}
function compute() {
  const items = [], meta = { floorArea: 0, concrete: 0 }, names = [];
  const id = $('srcP').value, p = id === 'sample' ? { name: 'Công trình mẫu', params: DEFAULT_PARAMS, plan: null } : getById(id);
  if (p) {
    if (id !== 'sample') { setCurrent(id); stamp = p.savedAt; }
    setName(p.name);
    let plan = null;
    try { plan = p.plan && p.plan.walls && p.plan.walls.length ? sanitize(p.plan) : null; } catch { plan = null; }
    // Có mặt bằng vẽ tay: xây trát cửa lấy từ mặt bằng, không lấy thêm từ bản vẽ DXF để khỏi tính hai lần
    const P = normalizeParams({ ...DEFAULT_PARAMS, ...p.params, ...(plan ? { arch: null } : {}) });
    const s = structQty(P, st.assume);
    for (const it of s.items) items.push(it);
    meta.floorArea = s.meta.floorArea;
    meta.concrete = s.meta.concrete;
    names.push('Công trình: ' + p.name);
    if (plan) {
      const a = archQty(plan);
      for (const it of a.items) items.push(it);
      names.push('Xây, trát, cửa theo mặt bằng của công trình');
    }
    $('srcNote').textContent = plan ? 'Kết cấu, phần ngầm, biện pháp theo Tiến độ 4D; xây, trát, cửa theo Mặt bằng của cùng công trình.' : p.params && p.params.arch ? 'Kết cấu theo Tiến độ 4D; xây, trát, cửa theo bản vẽ DXF đã nhập.' : 'Công trình chưa có mặt bằng: chỉ có kết cấu, phần ngầm, biện pháp. Vẽ ở Mặt bằng & 3D để có xây, trát, cửa.';
  }
  st.items = items;
  st.meta = meta;
  st.names = names;
  st.est = estimate(items, st.prices, { contingency: st.contingency, vat: st.vat });
  render();
}
watchProject(() => $('srcP').value, () => stamp, () => { loadSources($('srcP').value); compute(); toast('Đã cập nhật theo thay đổi của công trình ở tab khác'); });

function render() {
  const e = st.est;
  let html = '', k = 0;
  e.groups.forEach((g, gi) => {
    html += `<tr class="gr"><td>${String.fromCharCode(65 + gi)}</td><td colspan="4">${esc(g.name)}</td><td class="n">${vnd(g.sum)}</td></tr>`;
    g.rows.forEach((x, i) => {
      k++;
      html += `<tr><td>${i + 1}</td><td><button class="nm" aria-expanded="false" data-i="${k}">${esc(x.name)}</button><div class="note" id="note${k}" hidden>${esc(x.note)}</div></td><td>${esc(x.unit)}</td><td class="n">${n2(x.qty)}</td>` +
        `<td class="n"><input type="number" class="price" data-code="${esc(x.code)}" value="${x.price}" min="0" step="1000" aria-label="Đơn giá ${esc(x.name)}"></td><td class="n">${vnd(x.amount)}</td></tr>`;
    });
  });
  if (!e.groups.length) html = '<tr><td colspan="6" class="empty">Chọn ít nhất một nguồn dữ liệu ở trên.</td></tr>';
  $('rows').innerHTML = html;
  $('foot').innerHTML =
    `<tr><td></td><td colspan="4">Cộng chi phí trực tiếp</td><td class="n">${vnd(e.direct)}</td></tr>` +
    `<tr><td></td><td colspan="3">Dự phòng</td><td class="n"><input type="number" id="cont" value="${st.contingency}" min="0" max="50" step="0.5" aria-label="Dự phòng phần trăm"> %</td><td class="n">${vnd(e.cont)}</td></tr>` +
    `<tr><td></td><td colspan="3">Thuế GTGT</td><td class="n"><input type="number" id="vat" value="${st.vat}" min="0" max="20" step="1" aria-label="Thuế GTGT phần trăm"> %</td><td class="n">${vnd(e.vat)}</td></tr>` +
    `<tr class="tot"><td></td><td colspan="4">TỔNG DỰ TOÁN</td><td class="n">${vnd(e.total)}</td></tr>`;
  const sumU = (codes) => st.items.filter((x) => codes.some((c) => x.code.startsWith(c))).reduce((s, x) => s + x.qty, 0);
  $('kTotal').textContent = short(e.total) + ' đ';
  $('kPer').textContent = st.meta.floorArea ? `≈ ${vnd(e.total / st.meta.floorArea)} đ/m² sàn · ${vnd(st.meta.floorArea)} m² sàn` : '';
  $('kDirect').textContent = short(e.direct) + ' đ';
  $('kConc').textContent = n2(sumU(['be_'])) + ' m³';
  $('kSteel').textContent = n2(sumU(['thep'])) + ' tấn';
  $('kForm').textContent = n2(sumU(['cp_'])) + ' m²';
  const colors = { 'Phần ngầm': '#5b616b', 'Phần thân': '#e4002b', 'Bao che & hoàn thiện': '#1f6fd1', 'Biện pháp thi công': '#f2c200' };
  $('mix').innerHTML = e.direct ? '<div class="bar100">' + e.groups.map((g) => `<i style="width:${(g.sum / e.direct) * 100}%;background:${colors[g.name]}" title="${esc(g.name)}"></i>`).join('') + '</div>' +
    '<ul>' + e.groups.map((g) => `<li><i style="background:${colors[g.name]}"></i>${esc(g.name)} <b>${Math.round((g.sum / e.direct) * 100)}%</b></li>`).join('') + '</ul>' : '';
}

/* ---------- giả thiết ---------- */
const AF = [['col', 'Cạnh cột (m)'], ['beamB', 'Bề rộng dầm (m)'], ['beamH', 'Chiều cao dầm (m)'], ['slabT', 'Chiều dày sàn (m)'], ['coreT', 'Chiều dày vách lõi (m)'], ['capA', 'Cạnh đài cọc (m)'], ['capH', 'Chiều cao đài (m)'], ['pileA', 'Cạnh cọc (m)'], ['pileL', 'Chiều dài cọc (m)'], ['pilesPerCap', 'Số cọc / đài'], ['dwT', 'Dày tường vây (m)'], ['raftT', 'Dày sàn đáy hầm (m)']];
const SF = [['col', 'Thép cột (kg/m³)'], ['beam', 'Thép dầm'], ['slab', 'Thép sàn'], ['core', 'Thép vách'], ['cap', 'Thép đài'], ['raft', 'Thép sàn đáy'], ['dw', 'Thép tường vây']];
function renderAssume() {
  $('assume').innerHTML = AF.map(([k, l]) => `<label>${l}<input type="number" data-a="${k}" value="${st.assume[k]}" min="0.05" step="0.05"></label>`).join('') +
    SF.map(([k, l]) => `<label>${l}<input type="number" data-s="${k}" value="${st.assume.steel[k]}" min="0" step="5"></label>`).join('');
}
$('assume').addEventListener('change', (e) => {
  const v = +e.target.value, min = +e.target.min || 0;
  if (!Number.isFinite(v) || v < min) { toast('Giá trị phải từ ' + min + ' trở lên'); renderAssume(); return; }
  if (e.target.dataset.a) st.assume[e.target.dataset.a] = v;
  if (e.target.dataset.s) st.assume.steel[e.target.dataset.s] = v;
  persist();
  compute();
});
$('resetA').addEventListener('click', () => { st.assume = structuredClone(DEFAULT_ASSUME); persist(); renderAssume(); compute(); toast('Đã khôi phục giả thiết mặc định'); });
$('resetP').addEventListener('click', () => { st.prices = { ...DEFAULT_PRICES }; persist(); compute(); toast('Đã khôi phục đơn giá mặc định'); });

/* ---------- sự kiện bảng ---------- */
$('qt').addEventListener('change', (e) => {
  const t = e.target;
  if (t.classList.contains('price')) { const v = +t.value; if (Number.isFinite(v) && v >= 0) { st.prices[t.dataset.code] = v; persist(); compute(); } else { toast('Đơn giá không được âm'); render(); } }
  if (t.id === 'cont') { const v = +t.value; if (v >= 0 && v <= 50) { st.contingency = v; persist(); compute(); } else { toast('Dự phòng từ 0 đến 50 %'); render(); } }
  if (t.id === 'vat') { const v = +t.value; if (v >= 0 && v <= 20) { st.vat = v; persist(); compute(); } else { toast('Thuế từ 0 đến 20 %'); render(); } }
});
$('qt').addEventListener('click', (e) => {
  const b = e.target.closest('.nm');
  if (!b) return;
  const n = $('note' + b.dataset.i), open = b.getAttribute('aria-expanded') === 'true';
  b.setAttribute('aria-expanded', !open);
  n.hidden = open;
});
$('srcP').addEventListener('change', compute);

/* ---------- xuất ---------- */
$('xlsx').addEventListener('click', async () => {
  if (!st.est.groups.length) { toast('Chưa có dữ liệu để xuất'); return; }
  $('xlsx').disabled = true;
  try {
    const { toXlsx } = await import('./xlsx.js');
    const assume = AF.map(([k, l]) => [l, st.assume[k]]).concat(SF.map(([k, l]) => [l + (k === 'col' ? '' : ' (kg/m³)'), st.assume.steel[k]]));
    const blob = await toXlsx({ title: 'BẢNG DỰ TOÁN SƠ BỘ', sources: st.names.join(' · '), est: st.est, contingency: st.contingency, vat: st.vat, assume });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'du-toan-skyline4d.xlsx';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch (err) { toast('Không xuất được Excel'); }
  $('xlsx').disabled = false;
});
$('copy').addEventListener('click', async () => {
  const lines = [['Nhóm', 'Hạng mục', 'Đơn vị', 'Khối lượng', 'Đơn giá', 'Thành tiền', 'Cách tính'].join('\t')];
  for (const g of st.est.groups) for (const x of g.rows) lines.push([g.name, x.name, x.unit, n2(x.qty), x.price, Math.round(x.amount), x.note].join('\t'));
  lines.push(['', 'TỔNG DỰ TOÁN', '', '', '', Math.round(st.est.total)].join('\t'));
  try { await navigator.clipboard.writeText(lines.join('\n')); toast('Đã sao chép, dán vào Excel được'); } catch { toast('Trình duyệt chặn sao chép'); }
});

loadSources();
renderAssume();
compute();
