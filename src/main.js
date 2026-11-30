import { buildTasks } from './wbs.js';
import { cpm } from './cpm.js';
import * as V from './scene3d.js';
import { drawGantt, drawHist, hitGantt } from './gantt.js';
import { fmt, esc, arrMax, installErrorReporter } from './util.js';
import * as PR from './project.js';
import { normalizeParams, layout } from './layout.js';
import { createPlanEditor } from './planEditor.js';
import { record, pickType, drawBand } from './recorder.js';

const $ = (id) => document.getElementById(id);
const IDS = ['floors', 'base', 'cyc', 'limit'];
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
}
function setCut() {
  const v = +$('cut').value;
  st.cut = v >= st.P.floors ? 99 : v - 1;
  $('cutv').textContent = v >= st.P.floors ? 'Toàn bộ' : 'T' + v;
}

/* ---------- dự án ---------- */
function refreshList(sel) {
  const list = PR.listProjects();
  $('plist').innerHTML = list.length
    ? list.map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`).join('')
    : '<option value="">Chưa có dự án đã lưu</option>';
  if (sel) $('plist').value = sel;
}
function markDirty(v = true) {
  st.dirty = v;
  $('saved').textContent = v ? 'Chưa lưu thay đổi' : 'Đã lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}
function loadProject(p) {
  st.P = normalizeParams({ ...PR.DEFAULT_PARAMS, ...p.params });
  $('pname').value = p.name;
  $('title').textContent = p.name;
  paramsToUI();
  rebuild();
  markDirty(false);
}
$('save').addEventListener('click', () => {
  const name = $('pname').value.trim() || 'Dự án chưa đặt tên';
  $('pname').value = name;
  $('title').textContent = name;
  if (PR.saveProject(PR.makeProject(name, st.P))) { refreshList(name); markDirty(false); toast('Đã lưu dự án “' + name + '”'); }
  else toast('Trình duyệt không cho lưu, hãy dùng Xuất file');
});
$('open').addEventListener('click', () => {
  const p = PR.getProject($('plist').value);
  if (p) { loadProject(p); toast('Đã mở “' + p.name + '”'); }
});
$('del').addEventListener('click', () => {
  const n = $('plist').value;
  if (!n) return;
  if ($('del').dataset.confirm !== n) { $('del').dataset.confirm = n; $('del').textContent = 'Bấm lần nữa để xoá'; setTimeout(() => { $('del').textContent = 'Xoá'; delete $('del').dataset.confirm; }, 3000); return; }
  PR.deleteProject(n); refreshList(); $('del').textContent = 'Xoá'; delete $('del').dataset.confirm; toast('Đã xoá “' + n + '”');
});
$('export').addEventListener('click', () => PR.downloadProject(PR.makeProject($('pname').value.trim() || 'du-an', st.P)));
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  try { const p = PR.parseProject(await f.text()); loadProject(p); markDirty(true); toast('Đã nhập “' + p.name + '”, bấm Lưu để giữ lại'); }
  catch (err) { toast(err.message || 'File không đọc được'); }
  e.target.value = '';
});
$('pname').addEventListener('input', () => { $('title').textContent = $('pname').value || 'Dự án chưa đặt tên'; markDirty(); });
window.addEventListener('beforeunload', (e) => { if (st.dirty) e.preventDefault(); });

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
  if (!b) return;
  V.setView(b.dataset.v);
  for (const x of $('views').children) x.setAttribute('aria-pressed', x === b);
});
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
  try { localStorage.setItem('skyline.qto.handoff', JSON.stringify({ kind: 'struct', name: $('pname').value.trim() || 'Dự án', params: st.P })); } catch {}
  location.href = '/du-toan/';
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
const last = PR.lastProject();
refreshList(last && last.name);
let handoff = null;
if (location.hash === '#nhap-mat-bang') {
  try { handoff = JSON.parse(localStorage.getItem('skyline.handoff') || 'null'); localStorage.removeItem('skyline.handoff'); } catch {}
  history.replaceState(null, '', location.pathname);
}
if (handoff && Array.isArray(handoff.sx)) {
  const base = last ? last.params : PR.DEFAULT_PARAMS;
  loadProject(PR.makeProject(String(handoff.name || 'Mặt bằng').slice(0, 80), normalizeParams({ ...PR.DEFAULT_PARAMS, ...base, sx: handoff.sx, sy: handoff.sy, mask: handoff.mask, core: null, equip: null, floors: Math.min(30, Math.max(3, handoff.floors | 0)) })));
  markDirty(true);
  toast('Đã nhận mặt bằng “' + handoff.name + '” và dựng 4D, bấm Lưu để giữ lại');
  setDay(0);
  st.play = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('play').textContent = st.play ? '❚❚ Tạm dừng' : '▶ Phát 4D';
  setTimeout(() => $('view').scrollIntoView({ block: 'center' }), 300);
} else if (last) loadProject(last);
else {
  paramsToUI();
  rebuild();
  const s5 = st.T[st.K.slab[Math.min(5, st.P.floors - 1)]];
  setDay(s5.es + s5.dur * 0.7);
  $('saved').textContent = 'Dự án mẫu, chưa lưu';
}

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
  st.P = normalizeParams({ ...st.P, floors: v('impFloors', 3, 30, st.P.floors), base: v('impBase', 0, 2, st.P.base), cyc: v('impCyc', 4, 14, st.P.cyc), start: $('impStart').value || st.P.start });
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
  if (rec.on) { requestAnimationFrame(loop); return; }
  if (st.play) {
    let d = st.day + dt * st.speed * 5;
    if (d >= st.end) { d = st.end; st.play = false; $('play').textContent = '▶ Phát 4D'; }
    setDay(d);
  }
  V.render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
