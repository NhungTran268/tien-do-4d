import '../i18n.js';
import { createEditor } from './editor.js';
import * as V from './view3d.js';
import { planToDxf } from './dxfOut.js';
import { emptyPlan, samplePlan, sanitize, FORMAT, levelPlan, levelOf, levelSource, setLevel, clearLevel, findRooms, uid, pointInPoly } from './model.js';
import { mountAI } from './aiRender.js';
import { onTheme } from '../theme.js';
// AI vẽ phối cảnh tạm tắt (02/12/2026): mỗi ảnh tính tiền vào thẻ chủ dự án. Bật lại khi có ví điểm cho khách.
const AI_ON = false;
import { FURN, FURN_KEYS, WOODS, FABRICS, DEFAULT_WOOD, DEFAULT_FABRIC, usesWood, usesFabric, STYLES } from './furniture.js';
import { arrangeRoom, openingZones, roomKind } from './arrange.js';
import { dxfToPlan, dxfToLines, dxfToEditableWalls } from '../dxf.js';
import { esc, installErrorReporter, vnFileInputs } from '../util.js';
import * as PR from '../project.js';
import { normalizeParams, layout } from '../layout.js';
import { mountBar, chooseProject, watchProject } from '../projectBar.js';

const $ = (id) => document.getElementById(id);
// Kho mặt bằng cũ (trước v0.11), chỉ còn đọc để chuyển sang kho công trình chung
const OLD_KEY = 'skyline.matbang';
let dirty = false, t3d = null;

function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.style.opacity = 1;
  clearTimeout(toast.h);
  toast.h = setTimeout(() => (t.style.opacity = 0), 2600);
}
installErrorReporter(toast);
vnFileInputs();
const oldPlans = () => { try { return Object.values(JSON.parse(localStorage.getItem(OLD_KEY) || '{}')); } catch { return []; } };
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
const opts3d = (keepView) => ({ keepView, cutAbove: $('inside').checked ? lv : null });
function rebuild3d(keepView = true) { clearTimeout(t3d); t3d = setTimeout(() => full && V.build(full, opts3d(keepView)), 120); }

/* ---------- trình vẽ ---------- */
const ed = createEditor($('plan'), {
  onChange: () => { mergeView(); dirty = true; $('saved').textContent = 'Đang lưu…'; rebuild3d(); scheduleSave(); },
  onSelect: showProps,
  onStatus: (s) => { $('status').textContent = (full && full.floors > 1 ? `Tầng ${lv} · ` : '') + s; renderRooms(); },
});
ed.labelText = () => $('labelText').value.trim();

const HINT = {
  select: 'Bấm để chọn. Kéo cửa dọc theo tường, kéo cột và tên phòng để dời. Kéo nền để di chuyển bản vẽ, lăn chuột để phóng to.',
  wall: 'Bấm điểm đầu rồi bấm lần lượt các điểm tiếp theo. Bấm lại điểm đầu để khép kín, bấm đúp hoặc Esc để dừng.',
  door: 'Bấm lên tường để đặt cửa đi, sau đó sửa bề rộng ở mục Thuộc tính.',
  window: 'Bấm lên tường để đặt cửa sổ, sau đó sửa bề rộng, cao, độ cao bậu ở mục Thuộc tính.',
  col: 'Bấm để đặt cột. Cột tự bắt vào đầu tường và lưới 10 cm.',
  label: 'Gõ chữ ở ô "Chữ cho công cụ Tên phòng" rồi bấm vào vị trí trên bản vẽ.',
  furn: 'Chọn món đồ ở thẻ Nội thất rồi bấm vào bản vẽ để đặt. Kéo để dời, phím R để xoay 90°, Delete để xoá.',
};
function setTool(t) {
  ed.setTool(t);
  if (typeof renderFurn === 'function' && $('furnGrid')) setTimeout(renderFurn);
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
  if (s.kind === 'wall') box.innerHTML = '<p><b>Tường</b></p>' + num('Chiều dài (mm)', 'lengthMm', Math.round(Math.hypot(it.x2 - it.x1, it.z2 - it.z1) * 1000), 50, 1000000, 10) + num('Dày (m)', 't', it.t, 0.05, 1, 0.05);
  if (s.kind === 'op') box.innerHTML = `<p><b>${it.type === 'door' ? 'Cửa đi' : 'Cửa sổ'}</b></p><div class="row3">` + num('Rộng (m)', 'w', it.w, 0.4, 6, 0.1) + num('Cao (m)', 'h', it.h, 0.4, 4, 0.1) + num('Bậu (m)', 'sill', it.sill, 0, 3, 0.1) + '</div>';
  if (s.kind === 'col') box.innerHTML = '<p><b>Cột</b></p>' + num('Cạnh (m)', 's', it.s, 0.15, 2, 0.05);
  if (s.kind === 'furn') {
    const pick = (label, key, opts, cur) => `<label>${label}<select data-key="${key}">` + Object.entries(opts).map(([k, o]) => `<option value="${k}"${k === cur ? ' selected' : ''}>${esc(o.name)}</option>`).join('') + '</select></label>';
    box.innerHTML = `<p><b>${esc((FURN[it.type] || {}).name || 'Nội thất')}</b></p><div class="row3">` + num('Rộng (m)', 'w', it.w, 0.1, 10, 0.05) + num('Sâu (m)', 'd', it.d, 0.1, 10, 0.05) + '</div>' +
      (usesWood(it.type) ? pick('Màu gỗ', 'wood', WOODS, it.wood || DEFAULT_WOOD) : '') +
      (usesFabric(it.type) ? pick('Vải bọc', 'fabric', FABRICS, it.fabric || DEFAULT_FABRIC) : '') +
      (usesWood(it.type) || usesFabric(it.type) ? '<button id="finAll">Dùng màu này cho mọi đồ trong tầng</button>' : '') +
      '<button id="rotSel">Xoay 90° (R)</button>';
  }
  if (s.kind === 'label') box.innerHTML = `<p><b>Tên phòng</b></p><label>Chữ<input type="text" data-key="text" value="${esc(it.text)}" maxlength="40"></label>`;
  box.innerHTML += '<button id="delSel">Xoá đối tượng này</button>';
}
$('props').addEventListener('change', (e) => {
  const k = e.target.dataset.key;
  if (!k) return;
  if (k === 'wood' || k === 'fabric') { ed.updateSel({ [k]: e.target.value }); return; }
  const v = e.target.type === 'number' ? +e.target.value : e.target.value.slice(0, 40);
  if (e.target.type === 'number' && !(v >= +e.target.min && v <= +e.target.max)) { toast('Giá trị ngoài khoảng cho phép'); return; }
  ed.updateSel({ [k]: v });
});
$('props').addEventListener('click', (e) => {
  if (e.target.id === 'delSel') ed.deleteSel();
  if (e.target.id === 'rotSel') ed.rotateSel();
  if (e.target.id === 'finAll') {
    const s = ed.selected(), cur = s && (ed.getPlan().furn || []).find((f) => f.id === s.id);
    if (!cur) return;
    const wood = cur.wood || DEFAULT_WOOD, fabric = cur.fabric || DEFAULT_FABRIC;
    let n = 0;
    ed.commitPlan((p) => { for (const f of p.furn || []) { if (usesWood(f.type)) f.wood = wood; if (usesFabric(f.type)) f.fabric = fabric; n++; } });
    toast(`Đã đổi màu ${n} món đồ ở tầng ${lv}: ${WOODS[wood].name}, ${FABRICS[fabric].name}`);
  }
});

/* ---------- tầng: mỗi tầng vẽ riêng hoặc giống tầng dưới ---------- */
// full: mặt bằng đầy đủ (tầng 1 ở các trường gốc, tầng khác trong levels). Trình vẽ chỉ giữ tầng đang xem.
let full = null, lv = 1;
const PARTS = ['walls', 'openings', 'cols', 'labels', 'furn'];
function showLevel(n, { keepHistory = false } = {}) {
  lv = Math.max(1, Math.min(full.floors, n));
  ed.setPlan(JSON.parse(JSON.stringify(levelPlan(full, lv))), { keepHistory }); // bản sao: trình vẽ không được sửa thẳng vào tầng gốc
  refreshLevels();
}
// Gộp tầng đang vẽ vào mặt bằng đầy đủ. Sửa ở tầng đang "giống tầng dưới" thì tầng đó thành vẽ riêng.
function mergeView() {
  const v = ed.getPlan();
  if (!full || !v) return;
  let f = { ...full, name: v.name, floors: v.floors, wallH: v.wallH, wallT: v.wallT };
  const own = lv === 1 || levelSource(full, lv) === lv;
  const cur = levelOf(full, lv);
  const changed = PARTS.some((k) => JSON.stringify(cur[k]) !== JSON.stringify(v[k]));
  if (own || changed) f = setLevel(f, lv, v);
  if (!own && changed) toast(`Tầng ${lv} giờ được vẽ riêng. Muốn quay lại giống tầng dưới, bấm "Bỏ vẽ riêng".`);
  full = f;
  if (lv > full.floors) showLevel(full.floors, { keepHistory: true });
  refreshLevels();
}
function refreshLevels() {
  if (!full) return;
  const sel = $('level');
  let h = '';
  for (let n = 1; n <= full.floors; n++) {
    const src = levelSource(full, n);
    h += `<option value="${n}">Tầng ${n}${n === 1 ? '' : src === n ? ' · vẽ riêng' : ' · giống tầng ' + src}</option>`;
  }
  if (sel.innerHTML !== h) sel.innerHTML = h;
  sel.value = String(lv);
  const b = $('levelOwn');
  b.hidden = lv === 1;
  b.textContent = levelSource(full, lv) === lv ? 'Bỏ vẽ riêng (giống tầng dưới)' : 'Vẽ riêng tầng này';
  $('levelBar').hidden = full.floors < 2;
}
$('level').addEventListener('change', (e) => { showLevel(+e.target.value); ed.fit(); eyeIdx = -1; $('eye').textContent = 'Đứng trong phòng'; if ($('inside').checked) V.build(full, opts3d(true)); });
$('levelOwn').addEventListener('click', () => {
  if (lv === 1) return;
  if (levelSource(full, lv) === lv) {
    full = clearLevel(full, lv);
    toast(`Tầng ${lv} quay lại giống tầng ${levelSource(full, lv)}`);
  } else {
    full = setLevel(full, lv, JSON.parse(JSON.stringify(levelOf(full, lv))));
    toast(`Đã chép sang tầng ${lv}. Giờ sửa tầng này không ảnh hưởng tầng khác`);
  }
  showLevel(lv);
  dirty = true; rebuild3d(); scheduleSave();
});
// Danh sách phòng và diện tích (theo tim tường)
function renderRooms() {
  if (!full) return;
  const rs = ed.rooms(), A = rs.reduce((t, r) => t + r.area, 0);
  const f1 = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  let all = 0;
  for (let n = 1; n <= full.floors; n++) all += n === lv ? A : findRooms(levelOf(full, n)).reduce((t, r) => t + r.area, 0);
  $('rooms').innerHTML = rs.length
    ? `<table class="rooms-list"><tbody>${rs.map((r, i) => `<tr><td>${esc(r.name)}</td><td>${f1(r.area)} m²</td><td>${roomKind(r.name) ? `<button class="mini" data-bay="${i}" title="Bày lại đồ theo bộ cho phòng này">Bày đồ</button>` : ''}</td></tr>`).join('')}<tr class="tot"><td>Cộng tầng ${lv}</td><td>${f1(A)} m²</td><td></td></tr>${full.floors > 1 ? `<tr class="tot"><td>Cộng ${full.floors} tầng</td><td>${f1(all)} m²</td><td></td></tr>` : ''}</tbody></table><p class="muted">Diện tích tính theo tim tường. Phòng chỉ được nhận khi tường khép kín; đặt Tên phòng bên trong để đặt tên.</p>`
    : '<p class="muted">Chưa có phòng khép kín. Vẽ tường bao quanh thành vòng kín thì phòng và diện tích tự hiện.</p>';
}

/* ---------- công trình dùng chung ---------- */
let curId = '', stamp = '', saveT = null;
const setName = mountBar($('pbar'), 'matbang', { onSwitch: (id) => { saveNow(); openId(id); } });
// Mặt bằng → kết cấu: lưới trục, cột, tường, cửa, số tầng cho Tiến độ 4D và Dự toán
function syncParams(plan, prev) {
  const patch = { floors: Math.max(1, plan.floors), fh: Math.round((plan.wallH + 0.2) * 100) / 100 };
  let note = '';
  try {
    const p1 = levelPlan(plan, 1);
    if (!p1.walls.length && p1.cols.length < 4) throw new Error('trống');
    const r = dxfToPlan(planToDxf(p1));
    const same = prev && JSON.stringify([prev.sx, prev.sy]) === JSON.stringify([r.sx, r.sy]);
    Object.assign(patch, { sx: r.sx, sy: r.sy, mask: r.mask, arch: { ...r.arch, file: 'mặt bằng ' + plan.name } }, same ? {} : { core: null, equip: null });
    note = `Tiến độ 4D dùng lưới ${r.sx.length} × ${r.sy.length} nhịp, ${r.report.matched} cột`;
  } catch { note = 'Đặt cột ở các góc lưới để Tiến độ 4D dựng được kết cấu'; }
  return { patch, note };
}
function saveNow() {
  clearTimeout(saveT);
  if (!curId) return;
  const p = PR.getById(curId);
  if (!p) return;
  if (!full) return;
  const plan = full, { patch, note } = syncParams(plan, p.params);
  const params = normalizeParams({ ...PR.DEFAULT_PARAMS, ...p.params, ...patch });
  const L = layout(params);
  const ok = PR.updateProject(curId, { name: plan.name, plan, params, stats: { ...(p.stats || {}), floors: params.floors, base: params.base, W: Math.round(L.W * 10) / 10, D: Math.round(L.D * 10) / 10, area: Math.round(L.area) }, ...(p.thumb ? {} : { thumb: thumb() }) });
  stamp = (PR.getById(curId) || {}).savedAt;
  dirty = !ok;
  setName(plan.name);
  $('saved').textContent = ok ? 'Đã tự lưu ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' · ' + note : 'Bộ nhớ trình duyệt đầy, hãy Xuất file dự án';
}
function scheduleSave() { clearTimeout(saveT); saveT = setTimeout(saveNow, 800); }
function thumb() {
  try {
    const src = V.canvas ? V.canvas() : null;
    if (!src) return '';
    const c = document.createElement('canvas'); c.width = 400; c.height = 250;
    c.getContext('2d').drawImage(src, 0, 0, 400, 250);
    return c.toDataURL('image/jpeg', 0.7);
  } catch { return ''; }
}
function loadPlan(p, msg, keepLevel = false) {
  full = p;
  showLevel(keepLevel ? lv : 1);
  $('name').value = p.name;
  $('floors').value = p.floors;
  $('wallH').value = p.wallH;
  $('wallT').value = p.wallT;
  V.build(full, { keepView: false });
  dirty = false;
  $('saved').textContent = msg || '';
}
function openId(id) {
  const p = PR.getById(id);
  if (!p) { pick(); return; }
  curId = id;
  PR.setCurrent(id);
  stamp = p.savedAt;
  let plan;
  try { plan = p.plan ? sanitize(p.plan) : null; } catch { plan = null; }
  let made = false;
  if (!plan) { try { plan = planFromParams(p.params, p.name); made = true; } catch { plan = { ...emptyPlan(), name: p.name }; } }
  plan.name = p.name;
  loadPlan(plan, p.plan ? 'Đã mở mặt bằng của công trình' : made ? `Đã dựng sẵn ${plan.cols.length} cột và ${plan.walls.length} đoạn tường theo lưới trục của Tiến độ 4D. Thêm tường ngăn, cửa rồi tự lưu` : '');
  setName(p.name);
  document.title = p.name + ' · Dựng mặt bằng';
}
// Công trình tạo ở Tiến độ 4D chưa có mặt bằng: dựng sẵn cột theo lưới trục và tường (từ DXF, hoặc tường bao)
function planFromParams(P0, name) {
  const P = normalizeParams({ ...PR.DEFAULT_PARAMS, ...P0 }), L = layout(P), ox = L.W / 2, oz = L.D / 2;
  const plan = { ...emptyPlan(), name, floors: Math.min(10, P.floors), wallH: Math.max(2.2, Math.min(8, (P.fh || 3.5) - 0.2)) };
  const r = (v) => Math.round(v * 100) / 100;
  let k = 0;
  for (let i = 0; i <= L.nx; i++) for (let j = 0; j <= L.ny; j++) if (L.ptOn(i, j)) plan.cols.push({ id: 'c' + k++, x: r(L.gx[i] + ox), z: r(L.gz[j] + oz), s: L.small ? 0.22 : 0.4 });
  const W = P.arch && P.arch.walls && P.arch.walls.length ? P.arch.walls : [];
  if (W.length) for (const w of W) plan.walls.push({ id: 'w' + k++, x1: r(w[0] + ox), z1: r(w[1] + oz), x2: r(w[2] + ox), z2: r(w[3] + oz), t: plan.wallT });
  else for (let i = 0; i < L.nx; i++) for (let j = 0; j < L.ny; j++) {
    if (!L.on(i, j)) continue;
    const x0 = r(L.gx[i] + ox), x1 = r(L.gx[i + 1] + ox), z0 = r(L.gz[j] + oz), z1 = r(L.gz[j + 1] + oz);
    if (!L.on(i, j - 1)) plan.walls.push({ id: 'w' + k++, x1: x0, z1: z0, x2: x1, z2: z0, t: plan.wallT });
    if (!L.on(i, j + 1)) plan.walls.push({ id: 'w' + k++, x1: x0, z1: z1, x2: x1, z2: z1, t: plan.wallT });
    if (!L.on(i - 1, j)) plan.walls.push({ id: 'w' + k++, x1: x0, z1: z0, x2: x0, z2: z1, t: plan.wallT });
    if (!L.on(i + 1, j)) plan.walls.push({ id: 'w' + k++, x1: x1, z1: z0, x2: x1, z2: z1, t: plan.wallT });
  }
  return sanitize(plan);
}
function newProject() {
  const plan = emptyPlan();
  plan.name = 'Công trình mới';
  plan.floors = 3;
  const id = PR.createProject(plan.name, { ...PR.DEFAULT_PARAMS, sx: [5], sy: [6, 6, 6], mask: null, floors: 3, base: 0, cyc: 10 }, { plan });
  openId(id);
  setTool('wall');
}
function pick() { chooseProject({ title: 'Chọn công trình để vẽ mặt bằng', closable: false, onPick: openId, onNew: newProject }); }
watchProject(() => curId, () => stamp, (p) => {
  if (dirty || !p.plan) { stamp = p.savedAt; return; }
  if (full && p.name === full.name && JSON.stringify(p.plan) === JSON.stringify(full)) { stamp = p.savedAt; return; }
  stamp = p.savedAt;
  try { loadPlan(sanitize({ ...p.plan, name: p.name }), 'Đã cập nhật theo thay đổi ở tab khác', true); setName(p.name); } catch {}
});
const setting = (id, key, min, max) => $(id).addEventListener('change', (e) => {
  const v = +e.target.value;
  if (!(v >= min && v <= max)) { e.target.value = ed.getPlan()[key]; toast('Giá trị ngoài khoảng cho phép'); return; }
  ed.commitPlan((p) => { p[key] = key === 'floors' ? Math.round(v) : v; });
});
setting('floors', 'floors', 1, 10);
setting('wallH', 'wallH', 2.2, 8);
setting('wallT', 'wallT', 0.05, 1);
$('name').addEventListener('change', (e) => ed.commitPlan((p) => { p.name = e.target.value.trim().slice(0, 80) || 'Công trình'; }));
$('sample').addEventListener('click', () => {
  // nhà mẫu có sẵn đồ bày theo bộ, để mở 3D là thấy ngay
  const s = samplePlan(), rs = findRooms(s);
  for (const r of rs) s.furn = s.furn.concat(arrangeRoom(r, { halfT: (s.wallT || 0.2) / 2, ...openingZones(s), others: s.furn, uid }));
  ed.commitPlan((p) => { for (const k of PARTS) p[k] = s[k]; if (lv === 1 && p.floors < 3) p.floors = 3; });
  V.build(full, { keepView: false }); ed.fit(); toast(`Đã thay tầng ${lv} bằng nhà phố mẫu có sẵn nội thất, bấm Hoàn tác để quay lại`);
});
$('blank').addEventListener('click', () => { ed.commitPlan((p) => { for (const k of PARTS) p[k] = []; }); setTool('wall'); toast(`Đã xoá hết tầng ${lv}, bấm Hoàn tác để quay lại`); });

/* ---------- xuất / nhập ---------- */
$('dxf').addEventListener('click', () => {
  const p = ed.getPlan();
  if (!p.walls.length) { toast('Chưa có tường nào để xuất'); return; }
  download(new Blob([planToDxf(p)], { type: 'application/dxf' }), fileName(p.name) + (full.floors > 1 ? '-tang-' + lv : '') + '.dxf');
});
$('glb').addEventListener('click', async () => {
  try { download(await V.exportGLB(), fileName(ed.getPlan().name) + '.glb'); } catch { toast('Không xuất được GLB'); }
});
$('png').addEventListener('click', () => { const a = document.createElement('a'); a.href = V.snapshot(); a.download = fileName(ed.getPlan().name) + '-3d.png'; a.click(); });
$('json').addEventListener('click', () => download(new Blob([JSON.stringify({ ...full, format: FORMAT }, null, 2)], { type: 'application/json' }), fileName(full.name) + '.matbang.json'));
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  let d = null;
  try { d = JSON.parse(await f.text()); } catch { toast('File không phải mặt bằng Skyline 4D. Hãy chọn file .matbang.json đã xuất từ ứng dụng này.'); }
  if (d) { try { const p = sanitize(d); loadPlan({ ...p, name: full.name }, ''); ed.fit(); dirty = true; scheduleSave(); toast('Đã nhập mặt bằng (mọi tầng) vào công trình này'); } catch (err) { toast(err.message || 'File không đọc được'); } }
  e.target.value = '';
});
$('toSchedule').addEventListener('click', () => { saveNow(); location.href = '/tien-do-4d/#cong-trinh'; });
$('toQto').addEventListener('click', () => { saveNow(); location.href = '/du-toan/#cong-trinh'; });

/* ---------- bản vẽ nền ---------- */
let under = null;
function applyUnder(u) { under = u; ed.setUnderlay(u); V.setUnderlay(u); V.build(full, { keepView: false }); if (!ed.getPlan().walls.length) ed.fit(); }
let convertDxfWalls = false;
// PDF: giữ tài liệu đang mở để đổi tỉ lệ, đổi trang, chuyển thành tường mà không phải chọn lại file
let pdf = null; // { doc, name, res }
const fmt1 = (v) => (Math.round(v * 10) / 10).toLocaleString('vi-VN');
async function showPdf() {
  const msg = $('underMsg');
  const { readPdfPage, renderPage } = await import('../pdfPlan.js');
  const n = +$('pdfPage').value || 1, ratio = +$('pdfScale').value || 100;
  msg.textContent = `Đang đọc trang ${n} của ${pdf.name}…`;
  const r = await readPdfPage(pdf.doc, n, ratio);
  pdf.res = r;
  if (under && under.image && under.image.url.startsWith('blob:')) URL.revokeObjectURL(under.image.url);
  if (r.count >= 20) {
    applyUnder({ lines: r.lines, w: r.W, d: r.D });
    msg.textContent = `Đã đặt nền PDF ${pdf.name}, trang ${n}/${r.pages}, tỉ lệ 1:${ratio}: tờ giấy ${fmt1(r.W)} × ${fmt1(r.D)} m ngoài thực tế, ${r.count.toLocaleString('vi-VN')} nét. Kiểm tra một kích thước quen (bề rộng nhà, cửa đi ≈ 0,9 m); sai thì đổi tỉ lệ. Bấm “Chuyển nét tường (DXF, PDF) thành tường chỉnh sửa” để tự dựng tường.`;
  } else {
    // PDF scan: chỉ có ảnh, đặt ảnh trang làm nền đúng tỉ lệ để đồ lại
    const url = await renderPage(r.page);
    applyUnder({ image: { url, w: r.W, h: r.D, op: 0.6 }, w: r.W, d: r.D });
    msg.textContent = `PDF ${pdf.name} là bản scan (ảnh), không có nét vector. Đã đặt ảnh trang ${n} làm nền, tỉ lệ 1:${ratio} (${fmt1(r.W)} × ${fmt1(r.D)} m). Dùng công cụ Tường để đồ theo.`;
  }
}
async function pdfToWalls() {
  const msg = $('underMsg');
  const { pdfWalls } = await import('../pdfPlan.js');
  const r = pdfWalls(pdf.res);
  const had = ed.getPlan().walls.length;
  ed.commitPlan((p) => { p.walls = r.walls; p.openings = r.openings; p.cols = []; p.labels = []; });
  V.build(full, { keepView: false }); ed.fit();
  msg.textContent = `Đã ghép nét tường PDF (nét dày ${String(r.thrMm).replace('.', ',')} mm trở lên${r.fills ? ' và mảng tô' : ''}) thành ${r.count} tường theo tim (${r.paired} tường ghép từ 2 mặt` + (r.single ? `, ${r.single} nét lẻ giữ dày 100 mm, nên kiểm tra lại` : '') + `). Tự đặt ${r.doors} cửa đi ở chỗ tường bị ngắt.` + (had ? ` Đã thay mặt bằng cũ của tầng ${lv} (${had} tường), bấm Hoàn tác để quay lại.` : '') + ' Nét đậm của khung tên, ký hiệu có thể thành tường thừa: chọn và xoá. Đặt cột và tên phòng để Tiến độ 4D dựng kết cấu.';
  toast(msg.textContent);
}
async function loadUnder() {
  const f = $('underFile').files[0];
  if (!f) return;
  const msg = $('underMsg');
  msg.textContent = 'Đang đọc ' + f.name + '…';
  await new Promise((r) => setTimeout(r, 30));
  try {
    if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
      if (f.size > 60e6) throw new Error('File PDF lớn hơn 60 MB. Hãy in riêng trang mặt bằng ra PDF.');
      const { openPdf } = await import('../pdfPlan.js');
      const doc = await openPdf(new Uint8Array(await f.arrayBuffer()));
      if (pdf && pdf.doc) pdf.doc.close();
      pdf = { doc, name: f.name, res: null };
      $('pdfPage').innerHTML = Array.from({ length: doc.numPages }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
      $('pdfOpts').hidden = false; $('underWRow').hidden = true;
      await showPdf();
      if (convertDxfWalls) { convertDxfWalls = false; await pdfToWalls(); }
      return;
    }
    if (pdf) { pdf.doc.close(); pdf = null; $('pdfOpts').hidden = true; $('underWRow').hidden = false; }
    if (/\.dxf$/i.test(f.name)) {
      if (convertDxfWalls) {
        const r = dxfToEditableWalls(await f.text());
        const had = ed.getPlan().walls.length;
        ed.commitPlan((p) => { p.walls = r.walls; p.openings = r.openings; p.cols = []; p.labels = []; });
        V.build(full, { keepView: false }); ed.fit();
        msg.textContent = `Đã ghép ${r.faces} nét trên layer tường thành ${r.count} tường theo tim (${r.paired} tường ghép từ 2 mặt` + (r.single ? `, ${r.single} nét lẻ giữ dày 100 mm, nên kiểm tra lại` : '') + `). Tự đặt ${r.doors} cửa đi, ${r.windows} cửa sổ ở chỗ tường bị ngắt.` + (had ? ` Đã thay mặt bằng cũ của tầng ${lv} (${had} tường), bấm Hoàn tác để quay lại.` : '') + ' Đặt cột và tên phòng để Tiến độ 4D dựng kết cấu, dự toán gọi đúng tên phòng.';
        toast(msg.textContent);
        convertDxfWalls = false; $('underFile').value = ''; return;
      }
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
    } else throw new Error('Chỉ nhận file DXF, PDF hoặc ảnh PNG, JPG, WebP. File DWG hãy lưu sang DXF hoặc in ra PDF trong AutoCAD.');
  } catch (err) { convertDxfWalls = false; msg.textContent = /password/i.test(err && err.name + err.message) ? 'PDF có mật khẩu, hãy bỏ mật khẩu rồi chọn lại.' : err.message || 'Không đọc được file'; }
}
const pdfRetry = async () => { if (!pdf) return; try { await showPdf(); } catch (err) { $('underMsg').textContent = err.message || 'Không đọc được trang PDF'; } };
$('pdfScale').addEventListener('change', pdfRetry);
$('pdfPage').addEventListener('change', pdfRetry);
$('underFile').addEventListener('change', loadUnder);
$('underFile').addEventListener('cancel', () => { convertDxfWalls = false; });
$('dxfWalls').addEventListener('click', async () => {
  if (pdf && pdf.res) { try { await pdfToWalls(); } catch (err) { $('underMsg').textContent = err.message; toast(err.message); } return; }
  convertDxfWalls = true; $('underFile').click();
});
$('underW').addEventListener('change', () => { if (under && under.image && $('underFile').files[0]) loadUnder(); });
$('underClear').addEventListener('click', () => { if (under && under.image && under.image.url.startsWith('blob:')) URL.revokeObjectURL(under.image.url); if (pdf) { pdf.doc.close(); pdf = null; $('pdfOpts').hidden = true; $('underWRow').hidden = false; } $('underFile').value = ''; applyUnder(null); $('underMsg').textContent = 'Đã bỏ bản vẽ nền.'; });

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
$('night').addEventListener('change', (e) => { V.setNight(e.target.checked); V.build(full, opts3d(true)); });
onTheme((t) => V.setDark(t === 'dark'));
$('inside').addEventListener('change', () => { V.build(full, opts3d(false)); });
// Đứng trong phòng: mỗi lần bấm chuyển sang phòng tiếp theo của tầng đang vẽ
let eyeIdx = -1;
$('eye').addEventListener('click', () => {
  const rs = ed.rooms();
  if (!rs.length) { toast('Chưa có phòng khép kín ở tầng này'); return; }
  if (!$('inside').checked) { $('inside').checked = true; V.build(full, opts3d(true)); }
  eyeIdx = (eyeIdx + 1) % rs.length;
  const r = rs[eyeIdx];
  V.eyeView(r, lv, (ed.getPlan().furn || []).filter((f) => pointInPoly(f.x, f.z, r.poly)));
  $('eye').textContent = 'Đứng trong: ' + rs[eyeIdx].name + ' (bấm để sang phòng khác)';
});

// Góc chim bay: hiện mái và mọi tầng, nhìn chéo toàn công trình (cho phối cảnh ngoại thất)
$('bird').addEventListener('click', () => {
  eyeIdx = -1; $('eye').textContent = 'Đứng trong phòng';
  if ($('inside').checked) $('inside').checked = false;
  V.build(full, opts3d(true));
  V.birdView(full);
});
// AI vẽ phối cảnh từ góc nhìn 3D đang xem
if (!AI_ON) $('aiBtn').hidden = true;
mountAI({ snapshot: () => V.frame(), roomName: () => { const rs = ed.rooms(); return eyeIdx >= 0 && rs[eyeIdx] ? rs[eyeIdx].name : ''; }, toast });

/* ---------- nội thất ---------- */
let furnType = 'giuong_doi';
ed.furnType = () => furnType;
function renderFurn() {
  const groups = {};
  for (const k of FURN_KEYS) (groups[FURN[k].room] = groups[FURN[k].room] || []).push(k);
  $('furnGrid').innerHTML = Object.entries(groups).map(([g, ks]) => `<h3>${esc(g)}</h3>` + ks.map((k) => `<button data-furn="${k}" aria-pressed="${ed.getTool && ed.getTool() === 'furn' && k === furnType}">${esc(FURN[k].name)}<br><small class="muted">${FURN[k].w} × ${FURN[k].d} m</small></button>`).join('')).join('');
}
// Phong cách: áp màu gỗ, vải cho mọi đồ của tầng đang vẽ
$('styleBtns').innerHTML = Object.entries(STYLES).map(([k, st]) => `<button data-style="${k}"><b>${esc(st.name)}</b><br><small class="muted">${esc(st.note)}</small></button>`).join('');
$('styleBtns').addEventListener('click', (e) => {
  const b = e.target.closest('[data-style]');
  if (!b) return;
  const st = STYLES[b.dataset.style];
  if (!(ed.getPlan().furn || []).length) { toast('Tầng này chưa có đồ nội thất. Bấm Bày đồ theo bộ hoặc đặt đồ trước'); return; }
  let n = 0;
  ed.commitPlan((p) => { for (const f of p.furn || []) { if (usesWood(f.type)) f.wood = st.wood; if (usesFabric(f.type)) f.fabric = st.by[f.type] || st.fabric; n++; } });
  toast(`Đã áp phong cách ${st.name} cho ${n} món ở tầng ${lv}. Bấm Hoàn tác để quay lại`);
});
$('furnGrid').addEventListener('click', (e) => { const b = e.target.closest('[data-furn]'); if (!b) return; furnType = b.dataset.furn; setTool('furn'); renderFurn(); });
// Bày đồ theo bộ cho một phòng (tránh cửa đi, đồ cao không che cửa sổ)
function bayDo(plan, room, others) {
  return arrangeRoom(room, { halfT: (plan.wallT || 0.2) / 2, ...openingZones(plan), others, uid });
}
// Bày lại một phòng: bỏ đồ cũ trong phòng rồi bày theo bộ
function bayLaiPhong(i) {
  const r = ed.rooms()[i];
  if (!r) return;
  if (!roomKind(r.name)) { toast(`Chưa biết bày gì cho “${r.name}”. Đặt tên như Phòng khách, Phòng ngủ, Bếp + ăn, WC, Phòng thờ, Làm việc, Giặt, Để xe`); return; }
  const v = ed.getPlan(), keep = (v.furn || []).filter((f) => !pointInPoly(f.x, f.z, r.poly));
  const add = bayDo(v, r, keep);
  if (!add.length) { toast(`Phòng “${r.name}” chật quá, chưa bày được bộ đồ nào. Hãy đặt từng món bằng tay`); return; }
  ed.commitPlan((p) => { p.furn = keep.concat(add); });
  rebuild3d(); toast(`Đã bày ${add.length} món cho “${r.name}”. Kéo để chỉnh, bấm Hoàn tác để bỏ`);
}
$('rooms').addEventListener('click', (e) => { const b = e.target.closest('[data-bay]'); if (b) bayLaiPhong(+b.dataset.bay); });
$('furnSuggest').addEventListener('click', () => {
  const rs = ed.rooms();
  if (!rs.length) { toast('Chưa có phòng khép kín. Vẽ tường kín và đặt Tên phòng trước'); return; }
  const v = ed.getPlan(), add = [];
  for (const r of rs) {
    const has = (v.furn || []).some((f) => pointInPoly(f.x, f.z, r.poly));
    if (!has) add.push(...bayDo(v, r, (v.furn || []).concat(add)));
  }
  if (!add.length) { toast('Không có gợi ý: đặt Tên phòng như "Phòng ngủ", "Phòng khách", "Bếp", "WC" để được gợi ý (phòng đã có đồ thì bỏ qua)'); return; }
  ed.commitPlan((p) => { p.furn = (p.furn || []).concat(add); });
  rebuild3d(); toast(`Đã đặt ${add.length} món theo tên phòng ở tầng ${lv}. Kéo để chỉnh, bấm Hoàn tác để bỏ`);
});
$('furnClear').addEventListener('click', () => { if (!(ed.getPlan().furn || []).length) return; ed.commitPlan((p) => { p.furn = []; }); toast(`Đã xoá nội thất tầng ${lv}, bấm Hoàn tác để quay lại`); });
renderFurn();
addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea, select')) return;
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? ed.redo() : ed.undo(); return; }
  if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); ed.redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); ed.deleteSel(); return; }
  if (k === 'escape') { ed.escape(); return; }
  if (k === 'r' && ed.rotateSel()) return;
  const t = { v: 'select', w: 'wall', d: 'door', s: 'window', c: 'col', t: 'label', n: 'furn' }[k];
  if (t) setTool(t);
});
addEventListener('beforeunload', () => { if (dirty) saveNow(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && dirty) saveNow(); });

/* ---------- khởi động ---------- */
// Chuyển mặt bằng lưu theo cách cũ thành công trình (một lần)
try {
  if (!localStorage.getItem('skyline.matbang.migrated')) {
    for (const old of oldPlans()) {
      try { const plan = sanitize(old); const { patch } = syncParams(plan, null); PR.createProject(plan.name, { ...PR.DEFAULT_PARAMS, cyc: 10, base: 0, ...patch }, { plan }); } catch {}
    }
    localStorage.setItem('skyline.matbang.migrated', '1');
  }
} catch {}
setTool('select');
setMode(location.hash === '#3d' ? '3d' : 'both');
if (PR.getCurrent() && PR.getById(PR.getCurrent())) openId(PR.getCurrent()); else pick();
function loop() { V.render(); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
