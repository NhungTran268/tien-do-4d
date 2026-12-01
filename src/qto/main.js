import '../i18n.js';
import { structQty, archQty, estimate, DEFAULT_ASSUME, DEFAULT_PRICES, GROUPS, defaultAssume } from './quantities.js';
import { cashflow } from './cashflow.js';
import { normalizeParams } from '../layout.js';
import { DEFAULT_PARAMS, listAll, getById, getCurrent, setCurrent, updateProject } from '../project.js';
import { mountBar, watchProject } from '../projectBar.js';
import { samplePlan, sanitize } from '../floorplan/model.js';
import { esc, installErrorReporter } from '../util.js';

const $ = (id) => document.getElementById(id);
const SKEY = 'skyline.qto.settings';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// Đơn giá, giả thiết, dự phòng, thuế, hạng mục tự nhập, thông tin công trình: lưu riêng cho từng công trình
// (project.qto). skyline.qto.settings chỉ còn là đơn giá mặc định cho công trình chưa có bảng riêng.
const st = { prices: {}, assume: {}, contingency: 5, vat: 10, extra: [], info: {}, est: null, items: [], meta: {}, P: null, cf: null };
const INFO = [['owner', 'Chủ đầu tư'], ['location', 'Địa điểm xây dựng'], ['maker', 'Đơn vị lập'], ['author', 'Người lập'], ['date', 'Ngày lập'], ['note', 'Ghi chú']];
const num = (v, lo, hi, d) => (Number.isFinite(+v) && +v >= lo && +v <= hi ? +v : d);
function loadSettings(p, P) {
  const g = read(SKEY, {}), q = (p && p.qto) || {};
  st.prices = { ...DEFAULT_PRICES, ...(g.prices || {}), ...(q.prices || {}) };
  for (const [k, v] of Object.entries(st.prices)) if (!(Number.isFinite(+v) && +v >= 0)) st.prices[k] = DEFAULT_PRICES[k] ?? 0;
  const base = defaultAssume(P), A = q.assume || {};
  st.assume = { ...base, ...A, steel: { ...base.steel, ...(A.steel || {}) } };
  for (const [k, v] of Object.entries(st.assume)) if (k !== 'steel' && !(Number.isFinite(+v) && +v >= 0)) st.assume[k] = base[k];
  for (const [k, v] of Object.entries(st.assume.steel)) if (!(Number.isFinite(+v) && +v >= 0)) st.assume.steel[k] = base.steel[k];
  st.contingency = num(q.contingency ?? g.contingency, 0, 50, 5);
  st.vat = num(q.vat ?? g.vat, 0, 20, 10);
  st.extra = Array.isArray(q.extra) ? q.extra.slice(0, 200).map((x) => ({ group: GROUPS.includes(x.group) ? x.group : GROUPS[2], name: String(x.name || '').slice(0, 120), unit: String(x.unit || '').slice(0, 20), qty: num(x.qty, 0, 1e9, 0), price: num(x.price, 0, 1e12, 0) })) : [];
  st.info = {};
  for (const [k] of INFO) st.info[k] = String((q.info || {})[k] || '').slice(0, 200);
  renderAssume();
  renderInfo();
  renderExtra();
}
// Ghi vào công trình đang chọn (công trình mẫu thì không lưu)
function persist() {
  const id = $('srcP').value;
  if (id === 'sample') return;
  const ok = updateProject(id, { qto: { prices: st.prices, assume: st.assume, contingency: st.contingency, vat: st.vat, extra: st.extra, info: st.info } });
  stamp = (getById(id) || {}).savedAt;
  if (!ok) toast('Bộ nhớ trình duyệt đầy, chưa lưu được');
}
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
let loadedFor = null;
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
    if (loadedFor !== id) { loadedFor = id; loadSettings(p, P); }
    st.P = P;
    st.name = p.name;
    const s = structQty(P, st.assume, { hasWalls: !!plan });
    for (const it of s.items) items.push(it);
    meta.floorArea = s.meta.floorArea;
    meta.concrete = s.meta.concrete;
    names.push('Công trình: ' + p.name);
    if (plan) {
      const a = archQty(plan);
      for (const it of a.items) items.push(it);
      names.push('Xây, trát, cửa theo mặt bằng của công trình');
    }
    st.extra.forEach((x, i) => { if (x.name && x.qty > 0) items.push({ group: x.group, code: 'tu_nhap_' + i, name: x.name, unit: x.unit, qty: x.qty, price: x.price, note: 'Hạng mục tự nhập', custom: true }); });
    $('srcNote').textContent = plan ? 'Kết cấu, phần ngầm, biện pháp theo Tiến độ 4D; xây, trát, cửa, lát nền theo Mặt bằng của cùng công trình.' : p.params && p.params.arch ? 'Kết cấu theo Tiến độ 4D; xây, trát, cửa theo bản vẽ DXF đã nhập.' : 'Công trình chưa có mặt bằng: chỉ có kết cấu, phần ngầm, biện pháp. Vẽ ở Mặt bằng & 3D để có xây, trát, cửa.';
  }
  st.items = items;
  st.meta = meta;
  st.names = names;
  st.est = estimate(items, st.prices, { contingency: st.contingency, vat: st.vat });
  try { st.cf = st.P ? cashflow(st.P, st.est) : null; } catch { st.cf = null; }
  render();
  renderCash();
}
watchProject(() => $('srcP').value, () => stamp, (p) => { loadedFor = null; loadSources($('srcP').value); compute(); toast('Đã cập nhật theo thay đổi của công trình ở tab khác'); });

function render() {
  const e = st.est;
  let html = '', k = 0;
  e.groups.forEach((g, gi) => {
    html += `<tr class="gr"><td>${String.fromCharCode(65 + gi)}</td><td colspan="4">${esc(g.name)}</td><td class="n">${vnd(g.sum)}</td></tr>`;
    g.rows.forEach((x, i) => {
      k++;
      html += `<tr><td>${i + 1}</td><td><button class="nm" aria-expanded="false" data-i="${k}">${esc(x.name)}</button><div class="note" id="note${k}" hidden>${esc(x.note)}</div></td><td>${esc(x.unit)}</td><td class="n">${n2(x.qty)}</td>` +
        (x.custom ? `<td class="n">${vnd(x.price)}<br><small class="muted">tự nhập</small></td>` : `<td class="n"><input type="number" class="price" data-code="${esc(x.code)}" value="${x.price}" min="0" step="1000" aria-label="Đơn giá ${esc(x.name)}"></td>`) + `<td class="n">${vnd(x.amount)}</td></tr>`;
    });
  });
  if (!e.groups.length) html = '<tr><td colspan="6" class="empty">Chưa có hạng mục nào.</td></tr>';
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
  const colors = { 'Phần ngầm': '#5b616b', 'Phần thân': '#e4002b', 'Bao che & hoàn thiện': '#1f6fd1', 'Nội thất': '#b07a4a', 'Biện pháp thi công': '#f2c200' };
  $('mix').innerHTML = e.direct ? '<div class="bar100">' + e.groups.map((g) => `<i style="width:${(g.sum / e.direct) * 100}%;background:${colors[g.name]}" title="${esc(g.name)}"></i>`).join('') + '</div>' +
    '<ul>' + e.groups.map((g) => `<li><i style="background:${colors[g.name]}"></i>${esc(g.name)} <b>${Math.round((g.sum / e.direct) * 100)}%</b></li>`).join('') + '</ul>' : '';
}

/* ---------- giả thiết ---------- */
const AF = [['col', 'Cạnh cột (m)'], ['beamB', 'Bề rộng dầm (m)'], ['beamH', 'Chiều cao dầm (m)'], ['slabT', 'Chiều dày sàn (m)'], ['coreT', 'Chiều dày vách lõi (m)'], ['capA', 'Cạnh đài cọc (m)'], ['capH', 'Chiều cao đài (m)'], ['pileA', 'Cạnh cọc (m)'], ['pileL', 'Chiều dài cọc (m)'], ['pilesPerCap', 'Số cọc / đài'], ['dwT', 'Dày tường vây (m)'], ['raftT', 'Dày sàn đáy hầm (m)']];
const SF = [['col', 'Thép cột (kg/m³)'], ['beam', 'Thép dầm'], ['slab', 'Thép sàn'], ['core', 'Thép vách'], ['cap', 'Thép đài'], ['raft', 'Thép sàn đáy'], ['dw', 'Thép tường vây']];
function renderAssume() {
  $('assume').innerHTML = AF.map(([k, l]) => `<label>${l}${k === 'coreT' ? ' (0 = không có vách)' : ''}<input type="number" data-a="${k}" value="${st.assume[k]}" min="${k === 'coreT' ? 0 : 0.05}" step="0.05"></label>`).join('') +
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
$('resetA').addEventListener('click', () => { st.assume = defaultAssume(st.P); persist(); renderAssume(); compute(); toast('Đã khôi phục giả thiết mặc định cho loại công trình này'); });
$('resetP').addEventListener('click', () => { const g = read(SKEY, {}); st.prices = { ...DEFAULT_PRICES, ...(g.prices || {}) }; persist(); compute(); toast('Đã lấy lại bảng đơn giá mặc định'); });
$('saveP').addEventListener('click', () => { const g = read(SKEY, {}); write(SKEY, { ...g, prices: st.prices, contingency: st.contingency, vat: st.vat }); toast('Đã lưu làm đơn giá mặc định cho công trình mới'); });
$('origP').addEventListener('click', () => { st.prices = { ...DEFAULT_PRICES }; persist(); compute(); toast('Đã về đơn giá gốc của phần mềm (số minh hoạ)'); });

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
    const info = INFO.map(([k, l]) => [l, st.info[k]]).filter(([, v]) => v);
    const blob = await toXlsx({ title: 'BẢNG DỰ TOÁN SƠ BỘ', sources: st.names.join(' · '), est: st.est, contingency: st.contingency, vat: st.vat, assume, info, cash: st.cf });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'du-toan-' + (st.name || 'skyline4d').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^\w-]+/g, '-').toLowerCase() + '.xlsx';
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

/* ---------- thông tin công trình ---------- */
function renderInfo() {
  $('info').innerHTML = INFO.map(([k, l]) => k === 'note'
    ? `<label class="wide">${l}<textarea data-info="${k}" rows="2" maxlength="200">${esc(st.info[k])}</textarea></label>`
    : `<label>${l}<input type="${k === 'date' ? 'date' : 'text'}" data-info="${k}" value="${esc(st.info[k])}" maxlength="200"></label>`).join('');
}
$('info').addEventListener('change', (e) => { const k = e.target.dataset.info; if (!k) return; st.info[k] = e.target.value.slice(0, 200); persist(); });

/* ---------- hạng mục tự nhập ---------- */
function renderExtra() {
  const opt = (g) => GROUPS.map((x) => `<option${x === g ? ' selected' : ''}>${esc(x)}</option>`).join('');
  $('extra').innerHTML = st.extra.length
    ? st.extra.map((x, i) => `<tr data-i="${i}"><td><select data-f="group" aria-label="Nhóm">${opt(x.group)}</select></td><td><input data-f="name" value="${esc(x.name)}" maxlength="120" placeholder="Tên hạng mục" aria-label="Tên hạng mục"></td><td><input data-f="unit" value="${esc(x.unit)}" maxlength="20" placeholder="m², bộ…" aria-label="Đơn vị"></td><td><input type="number" data-f="qty" value="${x.qty}" min="0" step="0.01" aria-label="Khối lượng"></td><td><input type="number" data-f="price" value="${x.price}" min="0" step="1000" aria-label="Đơn giá"></td><td class="n">${vnd(x.qty * x.price)}</td><td><button data-del="${i}" aria-label="Xoá dòng">Xoá</button></td></tr>`).join('')
    : '<tr><td colspan="7" class="empty">Chưa có hạng mục tự nhập. Ví dụ: điện nước, thiết bị vệ sinh, cổng, chống thấm mái.</td></tr>';
}
$('addRow').addEventListener('click', () => {
  if (st.extra.length >= 200) { toast('Tối đa 200 dòng tự nhập'); return; }
  st.extra.push({ group: 'Bao che & hoàn thiện', name: '', unit: 'bộ', qty: 1, price: 0 });
  renderExtra();
  const ins = $('extra').querySelectorAll('input[data-f="name"]');
  ins[ins.length - 1].focus();
});
$('extra').addEventListener('change', (e) => {
  const tr = e.target.closest('tr[data-i]'), f = e.target.dataset.f;
  if (!tr || !f) return;
  const x = st.extra[+tr.dataset.i];
  if (f === 'qty' || f === 'price') { const v = +e.target.value; if (!(Number.isFinite(v) && v >= 0)) { toast('Số không được âm'); renderExtra(); return; } x[f] = v; }
  else x[f] = e.target.value;
  persist(); renderExtra(); compute();
});
$('extra').addEventListener('click', (e) => { const i = e.target.dataset.del; if (i == null) return; st.extra.splice(+i, 1); persist(); renderExtra(); compute(); });

/* ---------- dòng tiền theo tiến độ ---------- */
function renderCash() {
  const c = st.cf;
  if (!c || !c.months.length || !st.est.total) { $('cash').innerHTML = '<p class="muted">Chưa đủ dữ liệu.</p>'; return; }
  const max = c.months.reduce((m, x) => Math.max(m, x.amount), 0) || 1;
  $('cashNote').textContent = `Khởi công ${st.P.start.split('-').reverse().join('/')}, thi công ${c.days} ngày theo Tiến độ 4D. Chi phí từng nhóm chia cho các công việc cùng nhóm theo ngày công; biện pháp thi công rải đều; dự phòng và thuế chia theo tỉ lệ.`;
  $('cash').innerHTML = `<table class="cf"><thead><tr><th>Tháng</th><th class="n">Chi trong tháng (đ)</th><th class="bar"></th><th class="n">Luỹ kế (đ)</th><th class="n">%</th></tr></thead><tbody>` +
    c.months.map((m) => `<tr><td>${m.label}</td><td class="n">${vnd(m.amount)}</td><td class="bar"><i style="width:${(m.amount / max) * 100}%"></i></td><td class="n">${vnd(m.cum)}</td><td class="n">${Math.round(m.pct * 100)}%</td></tr>`).join('') + '</tbody></table>';
}

/* ---------- in / lưu PDF ---------- */
$('print').addEventListener('click', () => {
  const e = st.est, inf = st.info;
  if (!e || !e.groups.length) { toast('Chưa có dữ liệu để in'); return; }
  const row = (a, b) => (b ? `<tr><th>${a}</th><td>${esc(b)}</td></tr>` : '');
  let rows = '';
  e.groups.forEach((g, gi) => {
    rows += `<tr class="gr"><td>${String.fromCharCode(65 + gi)}</td><td colspan="4">${esc(g.name)}</td><td class="n">${vnd(g.sum)}</td></tr>`;
    g.rows.forEach((x, i) => { rows += `<tr><td>${i + 1}</td><td>${esc(x.name)}<div class="pn">${esc(x.note)}</div></td><td>${esc(x.unit)}</td><td class="n">${n2(x.qty)}</td><td class="n">${vnd(x.price)}</td><td class="n">${vnd(x.amount)}</td></tr>`; });
  });
  const cf = st.cf && st.cf.months.length ? `<h2>Dòng tiền theo tiến độ</h2><table class="pt"><thead><tr><th>Tháng</th><th class="n">Chi trong tháng (đ)</th><th class="n">Luỹ kế (đ)</th><th class="n">%</th></tr></thead><tbody>${st.cf.months.map((m) => `<tr><td>${m.label}</td><td class="n">${vnd(m.amount)}</td><td class="n">${vnd(m.cum)}</td><td class="n">${Math.round(m.pct * 100)}%</td></tr>`).join('')}</tbody></table>` : '';
  const d = inf.date ? inf.date.split('-').reverse().join('/') : new Date().toLocaleDateString('vi-VN');
  $('printDoc').innerHTML = `<h1>BẢNG DỰ TOÁN SƠ BỘ</h1><p class="pc">${esc(st.name || '')}</p>
    <table class="pi">${row('Chủ đầu tư', inf.owner)}${row('Địa điểm', inf.location)}${row('Đơn vị lập', inf.maker)}${row('Quy mô', st.P ? `${st.P.floors} tầng nổi${st.P.base ? ', ' + st.P.base + ' tầng hầm' : ''}, ${vnd(st.meta.floorArea)} m² sàn` : '')}${row('Ngày lập', d)}${row('Ghi chú', inf.note)}</table>
    <table class="pt"><thead><tr><th>STT</th><th>Hạng mục</th><th>Đơn vị</th><th class="n">Khối lượng</th><th class="n">Đơn giá (đ)</th><th class="n">Thành tiền (đ)</th></tr></thead><tbody>${rows}
    <tr class="sumr"><td></td><td colspan="4">Cộng chi phí trực tiếp</td><td class="n">${vnd(e.direct)}</td></tr><tr class="sumr"><td></td><td colspan="4">Dự phòng ${st.contingency}%</td><td class="n">${vnd(e.cont)}</td></tr><tr class="sumr"><td></td><td colspan="4">Thuế GTGT ${st.vat}%</td><td class="n">${vnd(e.vat)}</td></tr><tr class="tot sumr"><td></td><td colspan="4">TỔNG DỰ TOÁN</td><td class="n">${vnd(e.total)}</td></tr></tbody></table>
    <p class="pn">Khối lượng ước tính sơ bộ từ mô hình; đơn giá do người lập nhập, cần đối chiếu báo giá và định mức hiện hành. Lập bằng Skyline 4D.</p>
    ${cf}
    <div class="sign"><div><b>Người lập</b><span>${esc(inf.author || '')}</span></div><div><b>Chủ đầu tư</b><span>${esc(inf.owner || '')}</span></div></div>`;
  document.title = 'Du toan - ' + (st.name || '');
  window.print();
});

loadSources();
compute();
