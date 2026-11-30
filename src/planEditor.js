// Trình vẽ mặt bằng: lưới trục, ô sàn, lõi thang, kéo thả cẩu tháp & vận thăng, ảnh nền để đồ.
import { layout, presetMask, resizeMask, LIM } from './layout.js';
import { esc, arrMax } from './util.js';
import { dxfToPlan } from './dxf.js';

const AX = (j) => String.fromCharCode(65 + j);
const r1 = (v) => Math.round(v * 10) / 10;

export function createPlanEditor(root, { getParams, onChange, onUnderlay = () => {}, onImported = () => {} }) {
  root.innerHTML = `
  <div class="pe-canvas"><svg class="pe-svg" role="img" aria-label="Mặt bằng công trình"></svg></div>
  <div class="pe-side">
    <fieldset class="pe-under pe-dxf"><legend>Nhập bản vẽ mặt bằng kết cấu (DXF)</legend>
      <input type="file" class="pe-dxfin" accept=".dxf,.dwg,.pdf,image/*" aria-label="Chọn file bản vẽ DXF">
      <button type="button" class="pe-clrdxf">Ẩn nét bản vẽ</button>
      <p class="pe-dxfmsg pe-hint">AutoCAD: File → Save As → chọn kiểu <b>DXF</b>. Phần mềm tự đọc đường trục và cột để dựng mặt bằng. Đường trục nên nằm trên lớp tên có chữ TRUC / AXIS / GRID, cột trên lớp COT / COLUMN.</p>
    </fieldset>
    <p class="pe-sum" aria-live="polite"></p>
    <p class="pe-hint">Nhập các nhịp cách nhau bằng dấu chấm phẩy, ví dụ 6; 8,4; 6.</p>
    <label>Nhịp trục X, trục 1 → n (m)<input type="text" class="pe-sx" inputmode="decimal" placeholder="6; 6; 8,4; 6"></label>
    <label>Nhịp trục Y, trục A → … (m)<input type="text" class="pe-sy" inputmode="decimal" placeholder="7,2; 7,2; 6"></label>
    <div class="pe-row" role="group" aria-label="Chế độ chuột">
      <button type="button" data-mode="slab" aria-pressed="true">Bật/tắt ô sàn</button>
      <button type="button" data-mode="core" aria-pressed="false">Đặt lõi thang</button>
    </div>
    <div class="pe-row" role="group" aria-label="Hình mẫu">
      <span>Hình mẫu:</span><button type="button" data-preset="R">Chữ nhật</button><button type="button" data-preset="U">Chữ U</button><button type="button" data-preset="L">Chữ L</button>
    </div>
    <div class="pe-row">
      <label class="pe-mini">Tầm với TC-01 (m)<input type="number" class="pe-r1" min="15" max="80"></label>
      <label class="pe-mini">Tầm với TC-02 (m)<input type="number" class="pe-r2" min="15" max="80"></label>
    </div>
    <button type="button" class="pe-reset">Đặt lại cẩu, vận thăng tự động</button>
    <p class="pe-cover"></p>
    <fieldset class="pe-under"><legend>Ảnh mặt bằng để đồ theo</legend>
      <input type="file" class="pe-img" accept="image/png,image/jpeg,image/webp" aria-label="Chọn ảnh mặt bằng">
      <label class="pe-mini">Độ mờ<input type="range" class="pe-op" min="0.1" max="1" step="0.05" value="0.7"></label>
      <button type="button" class="pe-noimg">Bỏ ảnh</button>
      <p class="pe-hint">Ảnh được căng khớp từ trục đầu đến trục cuối. Nhập nhịp đúng theo bản vẽ rồi chỉnh cho các trục trùng nhau. Ảnh hiện cả trên mặt bằng và trên nền mô hình 3D/4D, chỉ trên máy này, không lưu vào dự án.</p>
    </fieldset>
    <p class="pe-hint">Kéo biểu tượng cẩu (vòng tròn là tầm với) và vận thăng để đổi vị trí. Mặt tiền, phía đường, ở dưới.</p>
  </div>`;
  const $ = (c) => root.querySelector(c);
  const svg = $('.pe-svg');
  let mode = 'slab', img = null, drag = null, dxfLines = null;

  const fmtSpans = (a) => a.map((v) => String(v).replace('.', ',')).join('; ');
  function parseSpans(txt, lim) {
    const a = txt.replace(/,(\d)/g, '.$1').split(/[;\s,]+/).map(Number).filter((v) => Number.isFinite(v) && v > 0);
    if (a.length < lim[0] || a.length > lim[1]) return null;
    return a.map((v) => Math.round(Math.min(LIM.span[1], Math.max(LIM.span[0], v)) * 100) / 100);
  }
  function commit(P) { onChange(P); render(); }

  function render() {
    const P = getParams(), L = layout(P), { gx, gz, nx, ny, W, D } = L, e = L.equip;
    if (document.activeElement !== $('.pe-sx')) $('.pe-sx').value = fmtSpans(P.sx);
    if (document.activeElement !== $('.pe-sy')) $('.pe-sy').value = fmtSpans(P.sy);
    $('.pe-r1').value = Math.round(e.tc1.r);
    $('.pe-r2').value = Math.round(e.tc2.r);
    root.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    $('.pe-sum').innerHTML = `<b>${r1(W)} × ${r1(D)} m</b> · ${nx} × ${ny} nhịp · sàn ${Math.round(L.area)} m²/tầng`;
    $('.pe-cover').textContent = L.small ? 'Nhà phố (≤ 350 m²/tầng, ≤ 6 tầng, không hầm): không dùng cẩu tháp; dùng tời, vận thăng chở hàng và giàn giáo bao quanh.' : L.uncovered.length ? `${L.uncovered.length}/${L.cells} ô sàn ngoài tầm với cẩu (tô đỏ). Kéo cẩu lại gần hoặc tăng tầm với.` : `Hai cẩu phủ hết ${L.cells}/${L.cells} ô sàn.`;
    $('.pe-cover').classList.toggle('bad', !L.small && L.uncovered.length > 0);

    const m = 9, ex = arrMax([e.tc1, e.tc2, e.hoist].map((p) => Math.abs(p.x))) + 4, ez = arrMax([e.tc1, e.tc2, e.hoist].map((p) => Math.abs(p.z))) + 4;
    const hw = Math.max(W / 2 + m, ex), hd = Math.max(D / 2 + m, ez);
    svg.setAttribute('viewBox', `${-hw} ${-hd} ${2 * hw} ${2 * hd + 3}`);
    const unc = new Set(L.uncovered.map(([i, j]) => i + ',' + j));
    let s = `<defs><pattern id="pe-h" width="1.2" height="1.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="1.2" fill="rgba(228,0,43,.15)"/><line x1="0" y1="0" x2="0" y2="1.2" stroke="#e4002b" stroke-width=".25"/></pattern></defs>`;
    s += `<rect x="${-hw}" y="${hd}" width="${2 * hw}" height="3" fill="#3c4046"/><text x="0" y="${hd + 2}" font-size="1.3" text-anchor="middle" fill="#fff">Đường, mặt tiền</text>`;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const isOn = L.on(i, j), isCore = i === L.core.ci && j === L.core.cj;
      const fill = isOn ? (isCore ? (dxfLines || img ? 'rgba(91,97,107,.35)' : 'var(--pe-core)') : unc.has(i + ',' + j) ? 'url(#pe-h)' : dxfLines || img ? 'var(--pe-slab-t)' : 'var(--pe-slab)') : 'transparent';
      s += `<rect class="pe-cell" data-i="${i}" data-j="${j}" x="${gx[i]}" y="${gz[j]}" width="${P.sx[i]}" height="${P.sy[j]}" fill="${fill}" stroke="var(--pe-grid)" stroke-width=".08" ${isOn ? '' : 'stroke-dasharray=".4 .4"'}><title>Ô ${i + 1}-${i + 2} / ${AX(j)}-${AX(j + 1)}: ${isOn ? 'có sàn' : 'không có sàn'}</title></rect>`;
      if (isCore) s += `<text x="${(gx[i] + gx[i + 1]) / 2}" y="${(gz[j] + gz[j + 1]) / 2 + 0.5}" font-size="1.4" text-anchor="middle" fill="#fff" pointer-events="none">Lõi</text>`;
    }
    if (img) s += `<image href="${img.url}" x="${gx[0]}" y="${gz[0]}" width="${W}" height="${D}" preserveAspectRatio="none" opacity="${img.op}"/>`;
    if (dxfLines) s += `<path d="${dxfLines}" stroke="var(--ink)" stroke-width=".06" fill="none" opacity=".9"/>`;
    for (const g of L.runs) s += g.o === 'h' ? `<line x1="${g.a}" x2="${g.b}" y1="${g.c}" y2="${g.c}" stroke="var(--ink)" stroke-width=".35"/>` : `<line x1="${g.c}" x2="${g.c}" y1="${g.a}" y2="${g.b}" stroke="var(--ink)" stroke-width=".35"/>`;
    const top = gz[0] - 3.2, lft = gx[0] - 3.2;
    gx.forEach((x, i) => { s += `<line x1="${x}" x2="${x}" y1="${top + 1.1}" y2="${gz[ny] + 1}" stroke="var(--pe-axis)" stroke-width=".06" stroke-dasharray="1 .4 .2 .4"/><circle cx="${x}" cy="${top}" r="1.1" fill="var(--bg)" stroke="var(--ink)" stroke-width=".12"/><text x="${x}" y="${top + 0.45}" font-size="1.2" text-anchor="middle" fill="var(--ink)">${i + 1}</text>`; });
    gz.forEach((z, j) => { s += `<line y1="${z}" y2="${z}" x1="${lft + 1.1}" x2="${gx[nx] + 1}" stroke="var(--pe-axis)" stroke-width=".06" stroke-dasharray="1 .4 .2 .4"/><circle cx="${lft}" cy="${z}" r="1.1" fill="var(--bg)" stroke="var(--ink)" stroke-width=".12"/><text x="${lft}" y="${z + 0.45}" font-size="1.2" text-anchor="middle" fill="var(--ink)">${AX(j)}</text>`; });
    P.sx.forEach((v, i) => { s += `<text x="${(gx[i] + gx[i + 1]) / 2}" y="${top - 1.6}" font-size="1" text-anchor="middle" fill="var(--mut)">${String(v).replace('.', ',')}</text>`; });
    P.sy.forEach((v, j) => { const y = (gz[j] + gz[j + 1]) / 2; s += `<text x="${lft - 1.6}" y="${y}" font-size="1" text-anchor="middle" fill="var(--mut)" transform="rotate(-90 ${lft - 1.6} ${y})">${String(v).replace('.', ',')}</text>`; });
    const crane = (k, name, p) => `<g class="pe-eq" data-k="${k}" transform="translate(${p.x} ${p.z})" tabindex="0" role="button" aria-label="${name}, kéo để đổi vị trí">
      <circle r="${p.r}" fill="none" stroke="#e4002b" stroke-width=".15" stroke-dasharray=".8 .5" pointer-events="none"/>
      <rect x="-1.2" y="-1.2" width="2.4" height="2.4" fill="${k === 'tc1' ? '#c8102e' : '#f2c200'}" stroke="#111" stroke-width=".15"/>
      <text y="-1.8" font-size="1.2" text-anchor="middle" fill="var(--ink)" font-weight="700">${name}</text></g>`;
    if (!L.small) s += crane('tc1', 'TC-01', e.tc1) + crane('tc2', 'TC-02', e.tc2);
    s += `<g class="pe-eq" data-k="hoist" transform="translate(${e.hoist.x} ${e.hoist.z})" tabindex="0" role="button" aria-label="Vận thăng, kéo để đổi vị trí"><rect x="-1.3" y="-1" width="2.6" height="2" fill="#30343a" stroke="#c8102e" stroke-width=".2"/><text y="-1.5" font-size="1.1" text-anchor="middle" fill="var(--ink)" font-weight="700">Vận thăng</text></g>`;
    svg.innerHTML = s;
  }

  const toLocal = (ev) => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };

  svg.addEventListener('pointerdown', (ev) => {
    const eq = ev.target.closest('.pe-eq');
    if (eq) {
      ev.preventDefault();
      const P = getParams(), L = layout(P), k = eq.dataset.k, q = toLocal(ev);
      drag = { k, el: eq, dx: L.equip[k].x - q.x, dz: L.equip[k].z - q.y, start: { ...L.equip[k] }, moved: false };
      svg.setPointerCapture(ev.pointerId);
      return;
    }
    const c = ev.target.closest('.pe-cell');
    if (!c) return;
    const P = getParams(), i = +c.dataset.i, j = +c.dataset.j;
    const mask = P.mask.map((r) => r.split(''));
    if (mode === 'core') {
      if (mask[j][i] !== '1') mask[j][i] = '1';
      commit({ ...P, mask: mask.map((r) => r.join('')), core: [i, j] });
    } else {
      mask[j][i] = mask[j][i] === '1' ? '0' : '1';
      const nm = mask.map((r) => r.join(''));
      if (!nm.some((r) => r.includes('1'))) return;
      const core = P.core && P.core[0] === i && P.core[1] === j ? null : P.core;
      commit({ ...P, mask: nm, core });
    }
  });
  svg.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const q = toLocal(ev), x = Math.round((q.x + drag.dx) * 2) / 2, z = Math.round((q.y + drag.dz) * 2) / 2;
    drag.pos = { x, z };
    drag.moved = true;
    drag.el.setAttribute('transform', `translate(${x} ${z})`);
  });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.moved) return;
    const P = getParams(), eq = { ...P.equip };
    eq[d.k] = { ...d.start, ...d.pos };
    commit({ ...P, equip: eq });
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);
  // Bàn phím: mũi tên dời thiết bị 0,5 m
  svg.addEventListener('keydown', (ev) => {
    const eq = ev.target.closest && ev.target.closest('.pe-eq');
    const dir = { ArrowLeft: [-0.5, 0], ArrowRight: [0.5, 0], ArrowUp: [0, -0.5], ArrowDown: [0, 0.5] }[ev.key];
    if (!eq || !dir) return;
    ev.preventDefault();
    const P = getParams(), L = layout(P), k = eq.dataset.k, cur = L.equip[k], eqp = { ...P.equip };
    eqp[k] = { ...cur, x: cur.x + dir[0], z: cur.z + dir[1] };
    commit({ ...P, equip: eqp });
    svg.querySelector(`.pe-eq[data-k="${k}"]`).focus();
  });

  root.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; render(); }));
  root.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
    const P = getParams();
    commit({ ...P, mask: presetMask(b.dataset.preset, P.sx.length, P.sy.length), core: null });
  }));
  const spanInput = (cls, key, lim, other) => $(cls).addEventListener('change', (ev) => {
    const P = getParams(), a = parseSpans(ev.target.value, lim);
    if (!a) { ev.target.setCustomValidity(`Nhập từ ${lim[0]} đến ${lim[1]} nhịp, mỗi nhịp ${LIM.span[0]}–${LIM.span[1]} m`); ev.target.reportValidity(); return; }
    ev.target.setCustomValidity('');
    const sx = key === 'sx' ? a : P.sx, sy = key === 'sy' ? a : P.sy;
    const core = P.core && P.core[0] < sx.length && P.core[1] < sy.length ? P.core : null;
    commit({ ...P, sx, sy, mask: resizeMask(P.mask, sx.length, sy.length), core });
    ev.target.value = fmtSpans(a);
  });
  spanInput('.pe-sx', 'sx', LIM.nx);
  spanInput('.pe-sy', 'sy', LIM.ny);
  const rInput = (cls, k) => $(cls).addEventListener('change', (ev) => {
    const v = +ev.target.value;
    if (!(v >= 15 && v <= 80)) { render(); return; }
    const P = getParams(), L = layout(P), eq = { ...P.equip };
    eq[k] = { ...(P.equip[k] || { x: L.equip[k].x, z: L.equip[k].z }), r: v };
    commit({ ...P, equip: eq });
  });
  rInput('.pe-r1', 'tc1');
  rInput('.pe-r2', 'tc2');
  $('.pe-reset').addEventListener('click', () => commit({ ...getParams(), equip: { tc1: null, tc2: null, hoist: null } }));
  $('.pe-img').addEventListener('change', (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    if (img) URL.revokeObjectURL(img.url);
    img = { url: URL.createObjectURL(f), op: +$('.pe-op').value, name: esc(f.name) };
    onUnderlay({ image: { url: img.url, op: img.op } });
    render();
  });
  $('.pe-op').addEventListener('input', (ev) => { if (img) { img.op = +ev.target.value; const im = svg.querySelector('image'); if (im) im.setAttribute('opacity', img.op); } });
  $('.pe-op').addEventListener('change', () => { if (img) onUnderlay({ image: { url: img.url, op: img.op } }); });
  $('.pe-noimg').addEventListener('click', () => { if (img) URL.revokeObjectURL(img.url); img = null; $('.pe-img').value = ''; onUnderlay({ image: null }); render(); });
  root.querySelector('.pe-clrdxf').addEventListener('click', () => { dxfLines = null; onUnderlay({ lines: null }); render(); });

  $('.pe-dxfin').addEventListener('change', async (ev) => {
    const f = ev.target.files[0], msg = $('.pe-dxfmsg');
    if (!f) return;
    msg.classList.remove('bad');
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    if (ext !== 'dxf') {
      msg.classList.add('bad');
      msg.textContent = ext === 'dwg' ? 'File DWG là định dạng đóng của AutoCAD, trình duyệt không đọc được. Mở bằng AutoCAD rồi Save As → DXF.'
        : 'Ảnh và PDF chưa tự nhận dạng được. Hãy dùng file DXF, hoặc tải ảnh vào ô "Ảnh mặt bằng để đồ theo" bên dưới rồi đồ lưới trục.';
      ev.target.value = '';
      return;
    }
    msg.textContent = 'Đang đọc bản vẽ ' + f.name + '…';
    await new Promise((res) => setTimeout(res, 30));
    try {
      if (f.size > 150 * 1024 * 1024) throw new Error('File lớn hơn 150 MB. Hãy chỉ giữ các lớp trục và cột rồi lưu DXF lại.');
      const r = dxfToPlan(await f.text(), { maxX: LIM.nx[1], maxY: LIM.ny[1] });
      dxfLines = r.lines.map(([a, b, c, d]) => `M${a.toFixed(2)} ${b.toFixed(2)}L${c.toFixed(2)} ${d.toFixed(2)}`).join('');
      onUnderlay({ lines: r.lines });
      const P = getParams();
      const A = r.arch, hasArch = A.wallLen > 0 || A.doors + A.windows > 0;
      commit({ ...P, sx: r.sx, sy: r.sy, mask: r.mask, core: null, equip: { tc1: null, tc2: null, hoist: null }, arch: hasArch ? { ...A, file: f.name.slice(0, 80) } : null });
      const R = r.report;
      msg.innerHTML = `<b>Đã dựng từ ${esc(f.name)}</b>: ${R.nx} × ${R.ny} nhịp (đơn vị ${R.unit}, lưới lấy theo ${R.source}), ${R.matched} cột nằm đúng giao điểm trục` + (R.columns > R.matched ? ` (bỏ qua ${R.columns - R.matched} hình nhỏ khác như đồ nội thất)` : '') + '. ' +
        'Nét bản vẽ hiện trên mặt bằng và trên nền mô hình 3D. Kiểm tra lại các ô sàn và bấm để sửa nếu cần.' +
        '';
      onImported({ name: f.name, area: layout(getParams()).area, W: layout(getParams()).W, D: layout(getParams()).D });
      msg.innerHTML += (hasArch ? `<br><b>Đưa vào bóc khối lượng:</b> tường ${A.wallLen.toLocaleString('vi-VN')} m (lớp ${A.layers.map(esc).join(', ') || '—'}), ${A.doors} cửa đi, ${A.windows} cửa sổ. Bấm “Bóc khối lượng →” để xem dự toán.` : '<br>Không thấy lớp tường (TUONG / WALL) hay block cửa nên chưa bóc được phần xây, trát, cửa từ bản vẽ này.') + (R.warn.length ? '<br>' + R.warn.map(esc).join('<br>') : '');
    } catch (err) {
      msg.classList.add('bad');
      msg.textContent = err.message || 'Không đọc được file.';
    }
    ev.target.value = '';
  });

  return { render };
}
