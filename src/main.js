import './i18n.js';
import { buildTasks } from './wbs.js';
import { cpm } from './cpm.js';
import * as V from './scene3d.js';
import { drawGantt, drawHist, hitGantt } from './gantt.js';
import { fmt, esc, arrMax, installErrorReporter, vnFileInputs } from './util.js';
import * as PR from './project.js';
import { normalizeParams, layout } from './layout.js';
import { createPlanEditor } from './planEditor.js';
import { record, pickType, drawBand } from './recorder.js';
import { mountBar, watchProject } from './projectBar.js';
import { floorQty, defaultAssume } from './qto/quantities.js';

const $ = (id) => document.getElementById(id);
const IDS = ['floors', 'base', 'cyc', 'limit'];
const fxs = { open: false, mode: 'all', sel: 0, hidden: new Set(), axis: 'z', pos: 0.5 }; // xem từng tầng
const st = { P: normalizeParams(PR.DEFAULT_PARAMS), T: [], K: {}, end: 1, res: [], day: 0, cut: 99, play: false, speed: 1, dirty: false };

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.opacity = 0), 2200);
}
installErrorReporter(toast);

/* ---------- thông số <-> giao diện ---------- */
function paramsToUI() {
  for (const k of IDS) $(k).value = st.P[k];
  $('start').value = st.P.start;
}
function uiToParams() {
  for (const k of IDS) {
    const el = $(k), v = +el.value;
    if (v >= +el.min && v <= +el.max) st.P[k] = v;
    else el.value = st.P[k];
  }
  if ($('start').value) st.P.start = $('start').value;
}

/* ---------- tính và vẽ ---------- */
function rebuild() {
  const c = $('cut');
  const wasMax = +c.value >= +c.max;
  c.max = st.P.floors;
  if (wasMax || +c.value > st.P.floors) c.value = st.P.floors;
  setCut();
  ({ T: st.T, K: st.K } = buildTasks(st.P));
  ({ end: st.end, res: st.res } = cpm(st.T));
  V.build(st.P, st.T, st.K);
  V.setUnderlay({});
  if (fxs.open) fxApply(false);
  const L = layout(st.P);
  $('planSum').textContent = `${Math.round(L.W * 10) / 10} × ${Math.round(L.D * 10) / 10} m · ${Math.round(L.area)} m²/tầng${L.uncovered.length ? ' · ' + L.uncovered.length + ' ô ngoài tầm cẩu' : ''}`;
  if (plan) plan.render();
  $('slider').max = st.end;
  kpis();
  setDay(Math.min(st.day, st.end));
}
function kpis() {
  const pk = arrMax(st.res, 0), over = st.res.filter((v) => v > st.P.limit).length, nc = st.T.filter((t) => t.crit).length;
  $('kpi').innerHTML =
    `<div><b>${st.end} ngày</b><span>Tổng thời gian</span></div>` +
    `<div><b>${fmt(st.P.start, st.end)}</b><span>Dự kiến hoàn thành</span></div>` +
    `<div><b>${nc}/${st.T.length}</b><span>Việc găng</span></div>` +
    `<div><b class="${over ? 'bad' : ''}">${pk} người</b><span>${over ? over + ' ngày vượt giới hạn' : 'Không vượt giới hạn'}</span></div>`;
}
function nowPanel() {
  const d = st.day, a = st.T.filter((t) => d >= t.es && d < t.ef);
  $('now').innerHTML =
    `<b>Ngày ${Math.floor(d) + 1}: ${a.length} việc đang thi công</b>` +
    (a.length
      ? a.map((t) => `<div style="color:${t.crit ? '#e4002b' : 'inherit'}">${esc(t.name)} · còn ${Math.ceil(t.ef - d)} ngày${t.crit ? ' · găng' : ` · dự trữ ${t.fl} ngày`}</div>`).join('')
      : d >= st.end ? '<div>Đã hoàn thành công trình.</div>' : '');
}
function drawCharts() {
  drawGantt($('gantt'), st.T, st.end, st.day, st.P.start);
  drawHist($('hist'), st.res, st.end, st.P.limit, st.day, $('gantt'));
}
function setDay(d) {
  st.day = Math.max(0, Math.min(st.end, d));
  $('slider').value = st.day;
  $('date').textContent = fmt(st.P.start, st.day);
  V.update(st.day, st.cut);
  drawCharts();
  nowPanel();
  fxRender();
}
function setCut() {
  const v = +$('cut').value;
  st.cut = v >= st.P.floors ? 99 : v - 1;
  $('cutv').textContent = v >= st.P.floors ? 'Toàn bộ' : 'T' + v;
}

/* ---------- công trình: danh sách, mở, tự lưu, bản lưu ---------- */
let curId = '', saveT = null, stamp = '';
const setBarName = mountBar($('pbar'), 'tiendo', { onSwitch: (id) => { saveNow(true); openProject(id); } });
$('pbar').querySelector('.pb-back').addEventListener('click', (e) => { e.preventDefault(); showHub(); });
const vnTime = (iso) => { try { const d = new Date(iso); return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
function stats() { const L = layout(st.P); return { end: st.end, finish: fmt(st.P.start, st.end), floors: st.P.floors, base: st.P.base, W: Math.round(L.W * 10) / 10, D: Math.round(L.D * 10) / 10, area: Math.round(L.area) }; }
function thumb() {
  try {
    const src = V.canvas(), c = document.createElement('canvas');
    c.width = 400; c.height = 250;
    const sr = src.width / src.height, dr = 1.6;
    let sw = src.width, sh = src.height, sx = 0, sy = 0;
    if (sr > dr) { sw = src.height * dr; sx = (src.width - sw) / 2; } else { sh = src.width / dr; sy = (src.height - sh) / 2; }
    c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, 400, 250);
    return c.toDataURL('image/jpeg', 0.72);
  } catch { return ''; }
}
function saveNow(withThumb) {
  if (!curId) return;
  clearTimeout(saveT);
  const ok = PR.updateProject(curId, { name: $('pname').value.trim() || 'Công trình', params: st.P, stats: stats(), ...(withThumb ? { thumb: thumb() } : {}) });
  st.dirty = !ok;
  stamp = (PR.getById(curId) || {}).savedAt;
  $('saved').textContent = ok ? 'Đã tự lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Bộ nhớ trình duyệt đầy, hãy Xuất file';
}
function markDirty(v = true) {
  st.dirty = v;
  if (!v) return;
  $('saved').textContent = 'Đang lưu…';
  clearTimeout(saveT);
  saveT = setTimeout(() => saveNow(false), 700);
}
function refreshVersions() {
  const p = PR.getById(curId), vs = p && p.versions ? p.versions.slice().reverse() : [];
  $('vlist').innerHTML = vs.length ? vs.map((v, i) => `<option value="${vs.length - 1 - i}">${esc(vnTime(v.at))}${v.label ? ' · ' + esc(v.label) : ''}</option>`).join('') : '<option value="">Chưa có bản lưu</option>';
  $('restore').disabled = !vs.length;
}
function renderHub() {
  const list = PR.listAll();
  const card = (p) => {
    const s = p.stats;
    return `<article class="card"><button class="open" data-open="${esc(p.id)}" aria-label="Mở ${esc(p.name)}">
      <div class="thumb">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : 'Chưa có ảnh, mở để tạo'}</div>
      <h3>${esc(p.name)}</h3>
      <p class="meta">${s ? `${s.floors} tầng${s.base ? ' + ' + s.base + ' hầm' : ''} · ${s.W} × ${s.D} m${s.end != null ? ` · ${s.end} ngày` : `` }` : 'Chưa tính tiến độ'}</p>
      <p class="meta">Sửa lần cuối ${esc(vnTime(p.savedAt))}${p.versions && p.versions.length ? ' · ' + p.versions.length + ' bản lưu' : ''}</p></button>
      <div class="acts"><button data-go="/mat-bang/#cong-trinh" data-id="${esc(p.id)}">Mặt bằng</button><button data-go="/du-toan/#cong-trinh" data-id="${esc(p.id)}">Dự toán</button><button data-dup="${esc(p.id)}">Nhân bản</button><button data-exp="${esc(p.id)}">Xuất file</button><button data-del="${esc(p.id)}">Xoá</button></div></article>`;
  };
  $('cards').innerHTML = '<button class="card new" id="newCard">+ Công trình mới</button>' + list.map(card).join('');
}
function showHub() {
  if (curId) saveNow(true);
  st.play = false;
  $('play').textContent = '▶ Phát 4D';
  curId = '';
  PR.setCurrent('');
  $('ws').hidden = true; $('projBar').hidden = true; $('pbar').hidden = true; $('hub').hidden = false;
  if (location.hash) history.replaceState(null, '', location.pathname);
  renderHub();
  document.title = 'Công trình của tôi · Skyline 4D';
}
function openProject(id, { play = false } = {}) {
  const p = PR.getById(id);
  if (!p) { toast('Không tìm thấy công trình'); showHub(); return; }
  curId = id;
  PR.setCurrent(id);
  $('hub').hidden = true; $('ws').hidden = false; $('projBar').hidden = false; $('pbar').hidden = false;
  stamp = p.savedAt;
  setBarName(p.name);
  if (location.hash !== '#cong-trinh') history.pushState(null, '', '#cong-trinh');
  st.P = normalizeParams({ ...PR.DEFAULT_PARAMS, ...p.params });
  $('pname').value = p.name;
  $('title').textContent = p.name;
  document.title = p.name + ' · Tiến độ 4D';
  paramsToUI();
  V.resize();
  rebuild();
  refreshVersions();
  $('saved').textContent = 'Đã mở, mọi thay đổi tự lưu';
  st.dirty = false;
  if (play) { setDay(0); st.play = !matchMedia('(prefers-reduced-motion: reduce)').matches; $('play').textContent = st.play ? '❚❚ Tạm dừng' : '▶ Phát 4D'; }
  else { const s5 = st.T[st.K.slab[Math.min(3, st.P.floors - 1)]]; setDay(s5 ? s5.ef : 0); }
  setTimeout(() => { if (curId === id && !p.thumb) saveNow(true); }, 1500);
}
const PRESETS = {
  pho: { sx: [5], sy: [6, 5, 3.5, 3.5], mask: null, floors: 4, base: 0, cyc: 10, core: null, equip: null, arch: null },
  cao: { sx: [6, 6, 6, 6, 6], sy: [6, 6, 6, 6], mask: null, shape: 'U', floors: 12, base: 1, cyc: 7, core: null, equip: null, arch: null },
};
$('cards').addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  if (t.id === 'newCard') { $('newBtn').click(); return; }
  if (t.dataset.open) openProject(t.dataset.open);
  if (t.dataset.go) { PR.setCurrent(t.dataset.id); location.href = t.dataset.go; return; }
  if (t.dataset.dup) { PR.duplicateProject(t.dataset.dup); renderHub(); toast('Đã nhân bản'); }
  if (t.dataset.exp) { const p = PR.getById(t.dataset.exp); if (p) PR.downloadProject(PR.makeProject(p.name, p.params, p.plan)); }
  if (t.dataset.del) {
    if (t.dataset.confirm) { const p = PR.getById(t.dataset.del); PR.removeProject(t.dataset.del); renderHub(); toast('Đã xoá “' + (p ? p.name : '') + '”'); return; }
    t.dataset.confirm = '1'; t.textContent = 'Bấm lần nữa để xoá';
    setTimeout(() => { if (t.isConnected) { delete t.dataset.confirm; t.textContent = 'Xoá'; } }, 3000);
  }
});
$('newBtn').addEventListener('click', () => { $('newName').value = 'Công trình mới'; $('newDlg').hidden = false; $('newName').select(); });
$('newCancel').addEventListener('click', () => { $('newDlg').hidden = true; });
$('newDlg').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('newDlg').hidden = true; });
$('newGo').addEventListener('click', () => {
  const type = document.querySelector('input[name=ntype]:checked').value;
  const name = $('newName').value.trim() || 'Công trình mới';
  const id = PR.createProject(name, { ...PR.DEFAULT_PARAMS, ...(PRESETS[type] || PRESETS.pho) });
  $('newDlg').hidden = true;
  openProject(id, { play: type !== 'dxf' });
  if (type === 'dxf') {
    $('planBox').open = true;
    $('planBox').scrollIntoView({ block: 'start' });
    setTimeout(() => document.querySelector('.pe-dxfin').click(), 200);
  }
});
watchProject(() => curId, () => stamp, (p) => {
  stamp = p.savedAt;
  if (st.dirty) return;
  if (JSON.stringify(normalizeParams({ ...PR.DEFAULT_PARAMS, ...p.params })) === JSON.stringify(st.P) && p.name === $('pname').value) return; // chỉ Dự toán đổi đơn giá: không cần dựng lại
  const d = st.day;
  st.P = normalizeParams({ ...PR.DEFAULT_PARAMS, ...p.params });
  $('pname').value = p.name; $('title').textContent = p.name; setBarName(p.name);
  paramsToUI(); rebuild(); setDay(Math.min(d, st.end));
  toast('Đã cập nhật theo thay đổi ở Mặt bằng (tab khác)');
});
addEventListener('popstate', () => { if (location.hash !== '#cong-trinh' && curId) showHub(); else if (location.hash === '#cong-trinh' && !curId && PR.getCurrent()) openProject(PR.getCurrent()); });
$('save').addEventListener('click', () => {
  saveNow(true);
  PR.addVersion(curId, `${st.P.floors} tầng, ${st.end} ngày`);
  refreshVersions();
  toast('Đã lưu bản ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }));
});
$('restore').addEventListener('click', () => {
  const p = PR.getById(curId), v = p && p.versions[+$('vlist').value];
  if (!v) return;
  PR.addVersion(curId, 'trước khi khôi phục');
  if ('plan' in v) PR.updateProject(curId, { plan: v.plan });
  st.P = normalizeParams({ ...PR.DEFAULT_PARAMS, ...v.params });
  paramsToUI();
  rebuild();
  saveNow(true);
  refreshVersions();
  toast('Đã khôi phục bản ' + vnTime(v.at));
});
$('export').addEventListener('click', () => { const p = PR.getById(curId); PR.downloadProject(PR.makeProject($('pname').value.trim() || 'cong-trinh', st.P, p && p.plan)); });
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try { const p = PR.parseProject(await f.text()); const id = PR.createProject(p.name, p.params, { plan: p.plan }); openProject(id); toast('Đã nhập “' + p.name + '” thành công trình mới'); }
  catch (err) { toast(err.message || 'File không đọc được'); }
  e.target.value = '';
});
$('pname').addEventListener('input', () => { $('title').textContent = $('pname').value || 'Công trình'; setBarName($('pname').value); markDirty(); });
window.addEventListener('beforeunload', () => { if (curId && st.dirty) saveNow(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && curId) saveNow(true); });

/* ---------- điều khiển ---------- */
IDS.forEach((k) => $(k).addEventListener('change', () => { uiToParams(); rebuild(); markDirty(); }));
['start'].forEach((k) => $(k).addEventListener('change', () => { uiToParams(); rebuild(); markDirty(); }));
$('cut').addEventListener('input', () => { setCut(); V.update(st.day, st.cut); });
$('slider').addEventListener('input', (e) => { st.play = false; $('play').textContent = '▶ Phát 4D'; setDay(+e.target.value); });
$('play').addEventListener('click', () => {
  st.play = !st.play;
  if (st.play && st.day >= st.end) st.day = 0;
  $('play').textContent = st.play ? '❚❚ Tạm dừng' : '▶ Phát 4D';
});
$('speed').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  st.speed = +b.dataset.s;
  for (const x of $('speed').children) x.setAttribute('aria-pressed', x === b);
});
$('views').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b || b.id === 'fxBtn') return;
  V.setView(b.dataset.v);
  for (const x of $('views').children) x.setAttribute('aria-pressed', x === b);
});
/* ---------- Xem từng tầng: chỉ đổi cách hiển thị ---------- */
// Trạng thái thi công của tầng ở ngày đang xem
function fxStatus(fl) {
  const d = st.day, K = st.K, T = st.T;
  const ids = fl < 0 ? [K.bas[-fl]] : [K.col[fl], K.slab[fl], K.env[fl]];
  const ts = ids.filter((i) => i != null).map((i) => T[i]);
  if (!ts.length) return ['', ''];
  if (d < ts[0].es) return ['Chưa làm', ''];
  if (d >= ts[ts.length - 1].ef) return ['Xong', 'st-done'];
  const now = ts.find((t) => d >= t.es && d < t.ef);
  if (now) return [fl < 0 ? 'Đang làm' : now === ts[0] ? 'Đang làm cột, vách' : now === ts[1] ? 'Đang làm dầm, sàn' : 'Đang xây bao che', 'st-doing'];
  return [d >= ts[1].ef ? 'Xong kết cấu' : 'Chờ đổ sàn', 'st-wait'];
}
function fxRender() {
  if (!fxs.open) return;
  const list = V.floors().slice().reverse();
  const html = list.map((z) => {
    const [txt, cls] = fxStatus(z.fl), shown = !fxs.hidden.has(z.fl);
    return `<li class="${cls}"><button class="fl" data-fl="${z.fl}" aria-pressed="${z.fl === fxs.sel}"><span>${z.name} <small>${z.y0 >= 0 ? '+' : ''}${(Math.round(z.y0 * 10) / 10).toLocaleString('vi-VN')} m</small></span><small>${txt}</small></button><button class="eye" data-eye="${z.fl}" aria-pressed="${shown}" aria-label="${shown ? 'Ẩn' : 'Hiện'} ${z.name}" title="${shown ? 'Ẩn tầng' : 'Hiện tầng'}">👁</button></li>`;
  }).join('');
  if ($('fxList').innerHTML !== html) {
    $('fxList').innerHTML = html;
    const cur = $('fxList').querySelector('.fl[aria-pressed=true]');
    const ul = $('fxList'), li = cur && cur.parentElement;
    if (li && (li.offsetTop < ul.scrollTop || li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight)) ul.scrollTop = li.offsetTop - ul.clientHeight / 2;
  }
  fxInfo();
  for (const b of document.querySelectorAll('.fx-mode button')) b.setAttribute('aria-pressed', b.dataset.m === fxs.mode);
}
// Thông tin và bảng cấu kiện của tầng đang chọn (giả định lấy từ Dự toán của công trình nếu đã có)
const n1 = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('vi-VN');
function fxInfo() {
  const z = V.floors().find((x) => x.fl === fxs.sel);
  if (!z) { $('fxInfo').innerHTML = ''; return; }
  const p = curId && PR.getById(curId), A0 = defaultAssume(st.P), qa = p && p.qto && p.qto.assume;
  const A = qa ? { ...A0, ...qa, steel: { ...A0.steel, ...(qa.steel || {}) } } : A0;
  const q = floorQty(st.P, A, z.fl), K = st.K, T = st.T;
  const ids = (z.fl < 0 ? [K.bas[-z.fl]] : [K.col[z.fl], K.slab[z.fl], K.env[z.fl]]).filter((i) => i != null).map((i) => T[i]);
  const when = ids.length ? `${fmt(st.P.start, ids[0].es)} → ${fmt(st.P.start, ids[ids.length - 1].ef - 1)}` : '';
  const [txt] = fxStatus(z.fl);
  const rows = q.rows.map((r) => `<tr><td>${esc(r.name)}<small>${esc(r.note)}</small></td><td class="num">${n1(r.qty)} ${esc(r.unit)}</td></tr>`).join('');
  const html = `<h3>${esc(z.name)}</h3>
<dl><dt>Cao độ sàn</dt><dd>${z.y0 >= 0 ? '+' : ''}${n1(z.y0)} m</dd><dt>Chiều cao tầng</dt><dd>${n1(q.h)} m</dd>
<dt>Kích thước</dt><dd>${n1(q.W)} × ${n1(q.D)} m</dd><dt>Diện tích sàn</dt><dd>${n1(q.area, 1)} m²</dd>
${when ? `<dt>Thi công</dt><dd>${when}</dd>` : ''}${txt ? `<dt>Ngày đang xem</dt><dd>${esc(txt)}</dd>` : ''}</dl>
<table><caption>Cấu kiện kết cấu</caption><tbody>${rows}</tbody>
<tfoot><tr><td>Bê tông cả tầng</td><td class="num">${n1(q.conc)} m³</td></tr><tr><td>Cốt thép ước tính</td><td class="num">${n1(q.steel)} tấn</td></tr></tfoot></table>
<p class="fx-note">Theo tiết diện và hàm lượng thép ở Dự toán${qa ? ' của công trình' : ' (mặc định)'}.</p>`;
  if ($('fxInfo').innerHTML !== html) $('fxInfo').innerHTML = html;
}
function fxApply(focus) {
  $('fxSec').hidden = !(fxs.open && fxs.mode === 'section');
  const r = V.setExplorer({ mode: fxs.open ? fxs.mode : 'off', sel: fxs.sel, hidden: fxs.hidden, axis: fxs.axis, pos: fxs.pos, focus: focus && fxs.open, padLeft: $('fx').offsetWidth + 20 });
  fxs.sel = r.sel;
  fxRender();
}
function fxOpen(on) {
  fxs.open = on;
  $('fx').hidden = !on;
  $('fxBtn').setAttribute('aria-expanded', on);
  $('fxBtn').setAttribute('aria-pressed', on);
  if (!on) { fxs.hidden.clear(); fxApply(false); V.setView('all'); for (const x of $('views').children) x.setAttribute('aria-pressed', x.dataset.v === 'all'); return; }
  for (const x of $('views').children) if (x.id !== 'fxBtn') x.setAttribute('aria-pressed', false);
  // mặc định chọn tầng đang thi công
  const fl = V.floors().map((z) => z.fl).filter((f) => fxStatus(f)[1] !== '' && fxStatus(f)[0] !== 'Chưa làm' && fxStatus(f)[1] !== 'st-done');
  if (fl.length) fxs.sel = fl[fl.length - 1];
  fxApply(true);
}
$('fxBtn').addEventListener('click', () => fxOpen(!fxs.open));
$('fxClose').addEventListener('click', () => fxOpen(false));
document.querySelector('.fx-mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; fxs.mode = b.dataset.m; fxApply(true); });
$('fxList').addEventListener('click', (e) => {
  const eye = e.target.closest('[data-eye]');
  if (eye) { const f = +eye.dataset.eye; fxs.hidden.has(f) ? fxs.hidden.delete(f) : fxs.hidden.add(f); fxApply(false); return; }
  const b = e.target.closest('[data-fl]');
  if (b) { fxs.sel = +b.dataset.fl; fxs.hidden.delete(fxs.sel); fxApply(fxs.mode !== 'all'); }
});
$('fxList').addEventListener('dblclick', (e) => { const b = e.target.closest('[data-fl]'); if (b) { fxs.sel = +b.dataset.fl; fxApply(true); } });
const fxStep = (k) => { const fl = V.floors().map((z) => z.fl), i = fl.indexOf(fxs.sel); fxs.sel = fl[Math.max(0, Math.min(fl.length - 1, i + k))]; fxApply(true); };
$('fxSec').addEventListener('click', (e) => {
  const b = e.target.closest('[data-ax]');
  if (!b) return;
  fxs.axis = b.dataset.ax;
  for (const x of $('fxSec').querySelectorAll('[data-ax]')) x.setAttribute('aria-pressed', x === b);
  fxApply(true);
});
$('fxPos').addEventListener('input', () => { fxs.pos = +$('fxPos').value / 100; fxApply(false); });
$('fxUp').addEventListener('click', () => fxStep(1));
$('fxDown').addEventListener('click', () => fxStep(-1));
$('fxAll').addEventListener('click', () => { fxs.hidden.clear(); fxs.mode = 'all'; fxApply(false); });
$('fxHome').addEventListener('click', () => { V.setView('all'); });
$('gantt').addEventListener('click', (e) => { const d = hitGantt($('gantt'), e, st.T, st.end); if (d != null) setDay(d); });
$('copy').addEventListener('click', async () => {
  const rows = [['STT', 'Công việc', 'Nhóm', 'Thời gian', 'Bắt đầu', 'Kết thúc', 'Dự trữ', 'Găng', 'Nhân lực', 'Liên kết']].concat(
    st.T.map((t) => [t.id + 1, t.name, t.grp, t.dur, fmt(st.P.start, t.es), fmt(st.P.start, t.ef - 1), t.fl, t.crit ? 'x' : '', t.crew,
      t.preds.map(([p, ty, l]) => `${p + 1}${ty}${l ? '+' + l : ''}`).join(' ')]));
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  try { await navigator.clipboard.writeText(csv); toast('Đã sao chép ' + st.T.length + ' dòng, dán vào Excel được'); }
  catch { toast('Trình duyệt chặn sao chép'); }
});
$('png').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = V.snapshot();
  a.download = `skyline4d-ngay-${Math.floor(st.day) + 1}.png`;
  a.click();
});
$('toQto').addEventListener('click', () => {
  saveNow(true);
  PR.setCurrent(curId);
  location.href = '/du-toan/#cong-trinh';
});
new ResizeObserver(drawCharts).observe($('gantt'));
new ResizeObserver(drawCharts).observe($('hist'));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', V.bgColor);

/* ---------- khởi động ---------- */
let plan = null;
V.init($('view'));
plan = createPlanEditor($('planEditor'), {
  getParams: () => st.P,
  onChange: (P) => { st.P = normalizeParams(P); rebuild(); markDirty(); },
  onImported: (info) => openImport(info),
  onUnderlay: (u) => { V.setUnderlay(u); if (u.lines || u.image) V.setView('top'); for (const x of $('views').children) x.setAttribute('aria-pressed', x.dataset.v === 'top'); },
});
V.bgColor();
vnFileInputs();
if (location.hash === '#cong-trinh' && PR.getCurrent() && PR.getById(PR.getCurrent())) openProject(PR.getCurrent());
else showHub();

/* ---------- sau khi nhập bản vẽ: hỏi số tầng rồi dựng 4D ---------- */
function openImport(info) {
  const small = info.area < 300, mid = info.area < 900;
  $('impInfo').textContent = `Bản vẽ ${info.name}: ${Math.round(info.W * 10) / 10} × ${Math.round(info.D * 10) / 10} m, sàn khoảng ${Math.round(info.area)} m²/tầng. Bản vẽ mặt bằng không ghi số tầng, bạn nhập giúp. ` + (small ? 'Diện tích nhỏ, gợi ý nhà phố: 4 tầng, không hầm.' : mid ? 'Gợi ý: 7 tầng, 1 hầm.' : '');
  $('impFloors').value = small ? 4 : mid ? 7 : st.P.floors;
  $('impBase').value = small ? 0 : mid ? 1 : st.P.base;
  $('impCyc').value = small ? 10 : st.P.cyc;
  $('impStart').value = st.P.start;
  $('impDlg').hidden = false;
  $('impFloors').focus();
}
$('impSkip').addEventListener('click', () => { $('impDlg').hidden = true; });
$('impDlg').addEventListener('keydown', (e) => { if (e.key === 'Escape') $('impDlg').hidden = true; });
$('impGo').addEventListener('click', () => {
  const v = (id, lo, hi, d) => { const x = +$(id).value; return Number.isFinite(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : d; };
  st.P = normalizeParams({ ...st.P, floors: v('impFloors', 1, 30, st.P.floors), base: v('impBase', 0, 2, st.P.base), cyc: v('impCyc', 4, 14, st.P.cyc), start: $('impStart').value || st.P.start });
  paramsToUI();
  $('impDlg').hidden = true;
  rebuild();
  markDirty();
  V.setView('all');
  for (const x of $('views').children) x.setAttribute('aria-pressed', x.dataset.v === 'all');
  setDay(0);
  $('view').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  st.play = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('play').textContent = st.play ? '❚❚ Tạm dừng' : '▶ Phát 4D';
  toast(`Đã dựng 4D: ${st.P.floors} tầng${st.P.base ? ', ' + st.P.base + ' hầm' : ''}, ${st.end} ngày`);
});

/* ---------- quay video ---------- */
const rec = { on: false, signal: null };
function openRec() {
  $('recTo').max = $('recFrom').max = st.end;
  $('recTo').value = st.end;
  const type = pickType();
  $('recNote').textContent = type ? `Video sẽ lưu dạng ${type.startsWith('video/mp4') ? 'MP4' : 'WebM (mở bằng Chrome, VLC; muốn MP4 có thể đổi đuôi bằng công cụ chuyển đổi miễn phí)'}. Giữ tab này mở trong lúc quay.` : 'Trình duyệt này không hỗ trợ quay video. Hãy dùng Chrome, Edge hoặc Firefox bản mới.';
  $('recGo').disabled = !type;
  $('recDlg').hidden = false;
  $('recGo').focus();
}
$('recBtn').addEventListener('click', openRec);
$('recCancel').addEventListener('click', () => { if (rec.on) { rec.signal.stop = true; return; } $('recDlg').hidden = true; });
$('recDlg').addEventListener('keydown', (e) => { if (e.key === 'Escape' && !rec.on) $('recDlg').hidden = true; });
$('recGo').addEventListener('click', async () => {
  const from = Math.max(0, (+$('recFrom').value || 1) - 1), to = Math.min(st.end, +$('recTo').value || st.end);
  if (!(to > from)) { toast('“Đến ngày” phải sau “Từ ngày”'); return; }
  const [w, h] = $('recSize').value.split('x').map(Number), seconds = +$('recLen').value, orbit = $('recCam').value === 'orbit';
  rec.on = true; rec.signal = { stop: false }; st.play = false; $('play').textContent = '▶ Phát 4D';
  $('recGo').disabled = true; $('recCancel').textContent = 'Dừng quay'; document.querySelector('.dlg-prog').hidden = false;
  V.forceSize([w, h]);
  if (orbit) { V.setView('all'); V.dolly(h > w ? 1.9 : h === w ? 1.35 : 1.05); V.setAutoRotate(true, 60 / seconds); }
  const name = $('pname').value.trim() || 'Công trình';
  try {
    const out = await record({
      source: V.canvas(), width: w, height: h, seconds, fps: 30, signal: rec.signal,
      step: (p, dt) => { st.day = from + (to - from) * p; V.update(st.day, st.cut); V.render(dt); if (p >= 1 || Math.floor(p * 20) !== rec.k) { rec.k = Math.floor(p * 20); setDay(st.day); } },
      overlay: (ctx, W, H, p) => {
        const a = st.T.filter((t) => st.day >= t.es && st.day < t.ef), t = a.find((x) => x.crit) || a[0];
        drawBand(ctx, W, H, { title: 'Skyline 4D · ' + name, line1: fmt(st.P.start, st.day), line2: `Ngày ${Math.min(st.end, Math.floor(st.day) + 1)}/${st.end} · ` + (t ? t.name : st.day >= st.end - 0.01 ? 'Hoàn thành công trình' : ''), p, crit: t && t.crit });
      },
      onProgress: (p) => { $('recBar').style.width = Math.round(p * 100) + '%'; $('recPct').textContent = Math.round(p * 100) + '%'; },
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(out.blob);
    a.download = `skyline4d-${name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').toLowerCase()}.${out.ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    toast(`Đã xuất video ${out.ext.toUpperCase()} (${(out.blob.size / 1048576).toFixed(1)} MB)`);
  } catch (err) { toast(err.message || 'Không quay được video'); }
  V.setAutoRotate(false); V.forceSize(null);
  rec.on = false; $('recGo').disabled = false; $('recCancel').textContent = 'Đóng'; document.querySelector('.dlg-prog').hidden = true; $('recDlg').hidden = true;
});


let lastT = performance.now();
function loop(t) {
  const dt = Math.min(0.1, (t - lastT) / 1000);
  lastT = t;
  if (rec.on || !curId) { requestAnimationFrame(loop); return; }
  if (st.play) {
    let d = st.day + dt * st.speed * 5;
    if (d >= st.end) { d = st.end; st.play = false; $('play').textContent = '▶ Phát 4D'; }
    setDay(d);
  }
  V.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
