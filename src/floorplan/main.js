import { createEditor } from './editor.js';
import * as V from './view3d.js';
import { planToDxf } from './dxfOut.js';
import { emptyPlan, samplePlan, sanitize, FORMAT } from './model.js';
import { dxfToPlan, dxfToLines } from '../dxf.js';
import { esc, installErrorReporter } from '../util.js';

const $ = (id) => document.getElementById(id);
const KEY = 'skyline.matbang', LAST = 'skyline.matbang.last', HANDOFF = 'skyline.handoff';
let dirty = false, t3d = null;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.opacity = 0), 2600);
}
installErrorReporter(toast);
const store = {
  all() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } },
  put(p) { try { const a = store.all(); a[p.name] = { ...p, savedAt: new Date().toISOString() }; localStorage.setItem(KEY, JSON.stringify(a)); localStorage.setItem(LAST, p.name); return true; } catch { return false; } },
};
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const fileName = (s) => (s || 'mat-bang').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'mat-bang';

/* ---------- 3D ---------- */
V.init($('view3d'));
function rebuild3d(keepView = true) { clearTimeout(t3d); t3d = setTimeout(() => V.build(ed.getPlan(), { keepView }), 120); }

/* ---------- trình vẽ ---------- */
const ed = createEditor($('plan'), {
  onChange: () => { dirty = true; $('saved').textContent = 'Chưa lưu thay đổi'; rebuild3d(); },
  onSelect: showProps,
  onStatus: (s) => ($('status').textContent = s),
});
ed.labelText = () => $('labelText').value.trim();

const HINT = {
  select: 'Bấm để chọn. Kéo cửa dọc theo tường, kéo cột và tên phòng để dời. Kéo nền để di chuyển bản vẽ, lăn chuột để phóng to.',
  wall: 'Bấm điểm đầu rồi bấm lần lượt các điểm tiếp theo. Bấm lại điểm đầu để khép kín, bấm đúp hoặc Esc để dừng.',
  door: 'Bấm lên tường để đặt cửa đi, sau đó sửa bề rộng ở mục Thuộc tính.',
  window: 'Bấm lên tường để đặt cửa sổ, sau đó sửa bề rộng, cao, độ cao bậu ở mục Thuộc tính.',
  col: 'Bấm để đặt cột. Cột tự bắt vào đầu tường và lưới 10 cm.',
  label: 'Gõ chữ ở ô "Chữ cho công cụ Tên phòng" rồi bấm vào vị trí trên bản vẽ.',
};
function setTool(t) {
  ed.setTool(t);
  for (const b of $('toolBtns').children) b.setAttribute('aria-pressed', b.dataset.tool === t);
  $('hint').textContent = HINT[t];
}
$('toolBtns').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setTool(b.dataset.tool); });

function num(label, key, val, min, max, step) {
  return `<label>${label}<input type="number" data-key="${key}" value="${val}" min="${min}" max="${max}" step="${step}"></label>`;
}
function showProps(s) {
  const box = $('props');
  if (!s) { box.innerHTML = '<p class="muted">Chọn một tường, cửa, cột hoặc tên phòng để sửa.</p>'; return; }
  const it = s.item;
  if (s.kind === 'wall') box.innerHTML = `<p><b>Tường</b> dài ${Math.round(Math.hypot(it.x2 - it.x1, it.z2 - it.z1) * 1000)} mm</p>` + num('Dày (m)', 't', it.t, 0.05, 1, 0.05);
  if (s.kind === 'op') box.innerHTML = `<p><b>${it.type === 'door' ? 'Cửa đi' : 'Cửa sổ'}</b></p><div class="row3">` + num('Rộng (m)', 'w', it.w, 0.4, 6, 0.1) + num('Cao (m)', 'h', it.h, 0.4, 4, 0.1) + num('Bậu (m)', 'sill', it.sill, 0, 3, 0.1) + '</div>';
  if (s.kind === 'col') box.innerHTML = '<p><b>Cột</b></p>' + num('Cạnh (m)', 's', it.s, 0.15, 2, 0.05);
  if (s.kind === 'label') box.innerHTML = `<p><b>Tên phòng</b></p><label>Chữ<input type="text" data-key="text" value="${esc(it.text)}" maxlength="40"></label>`;
  box.innerHTML += '<button id="delSel">Xoá đối tượng này</button>';
}
$('props').addEventListener('change', (e) => {
  const k = e.target.dataset.key;
  if (!k) return;
  const v = e.target.type === 'number' ? +e.target.value : e.target.value.slice(0, 40);
  if (e.target.type === 'number' && !(v >= +e.target.min && v <= +e.target.max)) { toast('Giá trị ngoài khoảng cho phép'); return; }
  ed.updateSel({ [k]: v });
});
$('props').addEventListener('click', (e) => { if (e.target.id === 'delSel') ed.deleteSel(); });

/* ---------- dự án ---------- */
function loadPlan(p, msg) {
  ed.setPlan(p);
  $('name').value = p.name;
  $('floors').value = p.floors;
  $('wallH').value = p.wallH;
  $('wallT').value = p.wallT;
  V.build(p, { keepView: false });
  dirty = false;
  $('saved').textContent = msg || '';
}
function refreshList(sel) {
  const list = Object.values(store.all()).sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || ''));
  $('list').innerHTML = list.length ? list.map((p) => `<option value="${esc(p.name)}">${esc(p.name)}</option>`).join('') : '<option value="">Chưa có mặt bằng đã lưu</option>';
  if (sel) $('list').value = sel;
}
const setting = (id, key, min, max) => $(id).addEventListener('change', (e) => {
  const v = +e.target.value;
  if (!(v >= min && v <= max)) { e.target.value = ed.getPlan()[key]; toast('Giá trị ngoài khoảng cho phép'); return; }
  ed.commitPlan((p) => { p[key] = key === 'floors' ? Math.round(v) : v; });
});
setting('floors', 'floors', 1, 10);
setting('wallH', 'wallH', 2.2, 8);
setting('wallT', 'wallT', 0.05, 1);
$('name').addEventListener('change', (e) => ed.commitPlan((p) => { p.name = e.target.value.trim().slice(0, 80) || 'Mặt bằng'; }));
$('save').addEventListener('click', () => {
  const p = ed.getPlan();
  p.name = $('name').value.trim() || 'Mặt bằng';
  if (store.put(p)) { dirty = false; refreshList(p.name); $('saved').textContent = 'Đã lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); toast('Đã lưu “' + p.name + '”'); }
  else toast('Trình duyệt không cho lưu, hãy dùng Xuất file dự án');
});
$('open').addEventListener('click', () => { const p = store.all()[$('list').value]; if (p) loadPlan(sanitize(p), 'Đã mở'); });
$('sample').addEventListener('click', () => loadPlan(samplePlan(), 'Mẫu nhà phố, chưa lưu'));
$('blank').addEventListener('click', () => { loadPlan(emptyPlan(), 'Bản trống, chưa lưu'); setTool('wall'); });

/* ---------- xuất / nhập ---------- */
$('dxf').addEventListener('click', () => {
  const p = ed.getPlan();
  if (!p.walls.length) { toast('Chưa có tường nào để xuất'); return; }
  download(new Blob([planToDxf(p)], { type: 'application/dxf' }), fileName(p.name) + '.dxf');
});
$('glb').addEventListener('click', async () => {
  try { download(await V.exportGLB(), fileName(ed.getPlan().name) + '.glb'); } catch { toast('Không xuất được GLB'); }
});
$('png').addEventListener('click', () => { const a = document.createElement('a'); a.href = V.snapshot(); a.download = fileName(ed.getPlan().name) + '-3d.png'; a.click(); });
$('json').addEventListener('click', () => download(new Blob([JSON.stringify({ ...ed.getPlan(), format: FORMAT }, null, 2)], { type: 'application/json' }), fileName(ed.getPlan().name) + '.matbang.json'));
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  let d = null;
  try { d = JSON.parse(await f.text()); } catch { toast('File không phải mặt bằng Skyline 4D. Hãy chọn file .matbang.json đã xuất từ ứng dụng này.'); }
  if (d) { try { loadPlan(sanitize(d), 'Đã nhập, bấm Lưu để giữ lại'); } catch (err) { toast(err.message || 'File không đọc được'); } }
  e.target.value = '';
});
$('toSchedule').addEventListener('click', () => {
  const p = ed.getPlan();
  if (!p.walls.length && p.cols.length < 4) { toast('Chưa đủ để lập tiến độ: hãy vẽ tường và đặt cột ở các góc lưới.'); return; }
  try {
    const r = dxfToPlan(planToDxf(p));
    localStorage.setItem(HANDOFF, JSON.stringify({ from: 'mat-bang', name: p.name, floors: Math.max(3, p.floors), fh: p.wallH + 0.2, sx: r.sx, sy: r.sy, mask: r.mask, at: Date.now() }));
    location.href = '/tien-do-4d/#nhap-mat-bang';
  } catch (err) {
    toast('Chưa nhận ra lưới cột. Hãy đặt cột ở các giao điểm lưới (tối thiểu 2 × 2 cột) rồi thử lại.');
  }
});

$('toQto').addEventListener('click', () => {
  const p = ed.getPlan();
  try { localStorage.setItem('skyline.qto.handoff', JSON.stringify({ kind: 'arch', name: p.name, plan: { ...p, format: FORMAT } })); } catch {}
  location.href = '/du-toan/';
});

/* ---------- bản vẽ nền ---------- */
let under = null;
function applyUnder(u) { under = u; ed.setUnderlay(u); V.setUnderlay(u); V.build(ed.getPlan(), { keepView: false }); if (!ed.getPlan().walls.length) ed.fit(); }
async function loadUnder() {
  const f = $('underFile').files[0];
  if (!f) return;
  const msg = $('underMsg');
  msg.textContent = 'Đang đọc ' + f.name + '…';
  await new Promise((r) => setTimeout(r, 30));
  try {
    if (/\.dxf$/i.test(f.name)) {
      const r = dxfToLines(await f.text());
      let w = 0, d = 0;
      for (const [a, b, c, e] of r.lines) { w = Math.max(w, a, c); d = Math.max(d, b, e); }
      applyUnder({ lines: r.lines, w, d });
      msg.textContent = `Đã đặt nền ${f.name}: ${Math.round(w * 10) / 10} × ${Math.round(d * 10) / 10} m, ${r.count.toLocaleString('vi-VN')} nét${r.count > r.lines.length ? ' (hiện bớt ' + r.lines.length.toLocaleString('vi-VN') + ' nét cho nhẹ)' : ''}. Chọn công cụ Tường để đồ theo.`;
    } else if (/^image\//.test(f.type)) {
      const url = URL.createObjectURL(f);
      const im = new Image();
      await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = url; });
      const w = Math.min(300, Math.max(2, +$('underW').value || 20)), h = (w * im.naturalHeight) / im.naturalWidth;
      if (under && under.image) URL.revokeObjectURL(under.image.url);
      applyUnder({ image: { url, w, h, op: 0.6 }, w, d: h });
      msg.textContent = `Đã đặt ảnh nền ${f.name}: ${w} × ${Math.round(h * 10) / 10} m. Sai tỉ lệ thì sửa bề rộng rồi chọn lại ảnh.`;
    } else throw new Error('Chỉ nhận file DXF hoặc ảnh PNG, JPG, WebP. File DWG hãy lưu sang DXF trong AutoCAD.');
  } catch (err) { msg.textContent = err.message || 'Không đọc được file'; }
}
$('underFile').addEventListener('change', loadUnder);
$('underW').addEventListener('change', () => { if (under && under.image && $('underFile').files[0]) loadUnder(); });
$('underClear').addEventListener('click', () => { if (under && under.image) URL.revokeObjectURL(under.image.url); $('underFile').value = ''; applyUnder(null); $('underMsg').textContent = 'Đã bỏ bản vẽ nền.'; });

/* ---------- chế độ xem, phím tắt ---------- */
function setMode(m) {
  $('work').dataset.mode = m;
  for (const b of document.querySelectorAll('[data-mode]')) if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', b.dataset.mode === m);
  setTimeout(() => { V.resize(); ed.fit(); }, 30);
}
document.querySelector('.mode').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
$('undo').addEventListener('click', () => ed.undo());
$('redo').addEventListener('click', () => ed.redo());
$('del').addEventListener('click', () => ed.deleteSel());
$('ortho').addEventListener('change', (e) => ed.setOrtho(e.target.checked));
$('zin').addEventListener('click', () => ed.zoom(0.8));
$('zout').addEventListener('click', () => ed.zoom(1.25));
$('fit').addEventListener('click', () => ed.fit());
$('spin').addEventListener('change', (e) => V.setAuto(e.target.checked));
addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? ed.redo() : ed.undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); ed.redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); ed.deleteSel(); return; }
  if (k === 'escape') { ed.escape(); return; }
  const t = { v: 'select', w: 'wall', d: 'door', s: 'window', c: 'col', t: 'label' }[k];
  if (t) setTool(t);
});
addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

/* ---------- khởi động ---------- */
let last = null;
try { const n = localStorage.getItem(LAST); if (n) last = store.all()[n]; } catch {}
refreshList(last && last.name);
if (last) { try { loadPlan(sanitize(last), 'Đã mở bản lưu gần nhất'); } catch { loadPlan(samplePlan()); } }
else loadPlan(samplePlan(), 'Mẫu nhà phố, chưa lưu');
setTool('select');
setMode(location.hash === '#3d' ? '3d' : 'both');
function loop() { V.render(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
