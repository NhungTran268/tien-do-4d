// Thanh công trình dùng chung cho Mặt bằng, Tiến độ 4D, Dự toán + hộp chọn công trình.
import * as PR from './project.js';
import { esc } from './util.js';

const APPS = [
  ['matbang', 'Mặt bằng & 3D', '/mat-bang/#cong-trinh'],
  ['tiendo', 'Tiến độ 4D', '/tien-do-4d/#cong-trinh'],
  ['dutoan', 'Dự toán', '/du-toan/#cong-trinh'],
];

export function tabsHTML(active) {
  return `<nav class="pb-tabs" aria-label="Ứng dụng của công trình">${APPS.map(([k, t, h]) => `<a href="${h}"${k === active ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
}

// Gắn thanh vào phần tử el; trả về hàm cập nhật tên
export function mountBar(el, active, { onSwitch } = {}) {
  el.innerHTML = `<div class="pbar"><a class="pb-back" href="/tien-do-4d/">← Công trình</a><b class="pb-name" id="pbName"></b>${tabsHTML(active)}<button type="button" class="pb-switch">Đổi công trình</button></div>`;
  el.querySelector('.pb-switch').addEventListener('click', () => chooseProject({ onPick: onSwitch }));
  return (name) => { el.querySelector('.pb-name').textContent = name || ''; };
}

// Hộp chọn công trình (dùng khi mở thẳng một ứng dụng mà chưa chọn công trình)
export function chooseProject({ title = 'Chọn công trình', onPick, onNew, closable = true } = {}) {
  const list = PR.listAll();
  const d = document.createElement('div');
  d.className = 'dlg';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.innerHTML = `<div class="dlg-box"><h2>${esc(title)}</h2>
    <div class="pick">${list.length ? list.map((p) => `<button type="button" data-id="${esc(p.id)}">${p.thumb ? `<img src="${esc(p.thumb)}" alt="">` : '<span class="noimg"></span>'}<span><b>${esc(p.name)}</b><small>${p.stats ? `${p.stats.floors} tầng · ${p.stats.W} × ${p.stats.D} m` : ''}${p.plan ? ' · có mặt bằng' : ''}</small></span></button>`).join('') : '<p class="muted">Chưa có công trình nào.</p>'}</div>
    <div class="dlg-btns">${closable ? '<button type="button" class="x">Đóng</button>' : '<a class="btnlike" href="/tien-do-4d/">Danh sách công trình</a>'}${onNew ? '<button type="button" class="pri nw">+ Công trình mới</button>' : ''}</div></div>`;
  document.body.appendChild(d);
  const close = () => d.remove();
  d.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) { close(); PR.setCurrent(b.dataset.id); onPick && onPick(b.dataset.id); }
    if (b.classList.contains('x')) close();
    if (b.classList.contains('nw')) { close(); onNew(); }
  });
  d.addEventListener('keydown', (e) => { if (e.key === 'Escape' && closable) close(); });
  (d.querySelector('.pick button') || d.querySelector('button')).focus();
}

// Nghe thay đổi từ tab khác: gọi cb khi công trình id được lưu ở nơi khác
export function watchProject(getId, getStamp, cb) {
  addEventListener('storage', (e) => {
    if (e.key !== PR.STORE_KEY) return;
    const id = getId();
    if (!id) return;
    const p = PR.getById(id);
    if (p && p.savedAt !== getStamp()) cb(p);
  });
}
