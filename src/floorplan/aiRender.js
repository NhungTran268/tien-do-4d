// Hộp "AI vẽ phối cảnh": chụp góc nhìn 3D đang xem, chọn phong cách và ảnh mẫu, gửi lên hàm Netlify /api/phoi-canh.
import { STYLE_PHOTOS } from './furniture.js';
import { t } from '../i18n.js';

const STYLE_NAMES = [
  ['sang_trong', 'Hiện đại sang trọng (theo concept)'], ['toi_gian', 'Tối giản sáng'], ['am_cung', 'Ấm cúng'],
  ['indochine', 'Đông Dương (Indochine)'], ['japandi', 'Japandi'],
];
const PKEY = 'skyline.ai.pass';
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Thu ảnh về JPEG cạnh dài tối đa max px, trả { mime, data(base64), url }
function toJpeg(src, max = 1280, q = 0.85) {
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height, k = Math.min(1, max / Math.max(w0, h0));
  const c = document.createElement('canvas'); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height);
  const url = c.toDataURL('image/jpeg', q);
  return { mime: 'image/jpeg', data: url.split(',')[1], url };
}
const loadImg = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không mở được ảnh mẫu')); i.src = src; });

export function mountAI({ snapshot, roomName, toast }) {
  let shot = null, ref = { kind: 'photo', src: STYLE_PHOTOS[0][0] }, own = null, busy = false;
  $('aiStyle').innerHTML = STYLE_NAMES.map(([k, n]) => `<option value="${k}">${esc(t(n))}</option>`).join('');
  const refs = () => {
    $('aiRefs').innerHTML = `<button data-ref="" aria-pressed="${ref.kind === 'none'}"><span class="none">${esc(t('Không dùng'))}</span></button>` +
      STYLE_PHOTOS.map(([src, cap]) => `<button data-ref="${src}" aria-pressed="${ref.kind === 'photo' && ref.src === src}" title="${esc(t(cap))}"><img src="${src}" alt="${esc(t(cap))}"></button>`).join('') +
      (own ? `<button data-ref="own" aria-pressed="${ref.kind === 'own'}" title="${esc(t('Ảnh mẫu của bạn'))}"><img src="${own.url}" alt="${esc(t('Ảnh mẫu của bạn'))}"></button>` : '');
  };
  $('aiRefs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-ref]'); if (!b) return;
    const v = b.dataset.ref;
    ref = v === '' ? { kind: 'none' } : v === 'own' ? { kind: 'own' } : { kind: 'photo', src: v };
    refs();
  });
  $('aiRefFile').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 15e6) { toast('Ảnh mẫu quá lớn (tối đa 15 MB)'); return; }
    const url = URL.createObjectURL(f);
    try { own = toJpeg(await loadImg(url), 1024); ref = { kind: 'own' }; refs(); } catch (err) { toast(err.message); } finally { URL.revokeObjectURL(url); }
  });
  $('aiPassEye').addEventListener('click', () => {
    const on = $('aiPass').type === 'password';
    $('aiPass').type = on ? 'text' : 'password';
    $('aiPassEye').setAttribute('aria-pressed', on);
    $('aiPassEye').setAttribute('aria-label', t(on ? 'Ẩn mã' : 'Hiện mã'));
  });
  const close = () => { if (!busy) $('aiDlg').hidden = true; };
  $('aiClose').addEventListener('click', close);
  $('aiDlg').addEventListener('click', (e) => { if (e.target === $('aiDlg')) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('aiDlg').hidden) close(); });

  $('aiBtn').addEventListener('click', () => {
    shot = toJpeg(snapshot(), 1280, 0.88);
    $('aiSrc').src = shot.url;
    const rn = roomName();
    $('aiRoom').textContent = rn ? t('Góc nhìn 3D') + ' · ' + rn : t('Góc nhìn 3D');
    try { const p = localStorage.getItem(PKEY); if (p) { $('aiPass').value = p; $('aiRemember').checked = true; } } catch { /* bộ nhớ trình duyệt bị chặn */ }
    refs();
    $('aiMsg').textContent = '';
    $('aiDlg').hidden = false;
    $('aiStyle').focus();
  });

  $('aiGo').addEventListener('click', async () => {
    if (busy || !shot) return;
    const pass = $('aiPass').value.trim();
    if (!pass) { $('aiMsg').textContent = t('Nhập mã truy cập AI (đặt trong Netlify, biến SKYLINE_AI_PASS).'); $('aiPass').focus(); return; }
    try { if ($('aiRemember').checked) localStorage.setItem(PKEY, pass); else localStorage.removeItem(PKEY); } catch { /* bỏ qua */ }
    busy = true; $('aiGo').disabled = true;
    const t0 = Date.now();
    const tick = setInterval(() => { $('aiMsg').innerHTML = `<span class="ai-busy"><i></i>${esc(t('AI đang vẽ…'))} ${Math.round((Date.now() - t0) / 1000)} s</span>`; }, 500);
    try {
      let r = null;
      if (ref.kind === 'photo') r = toJpeg(await loadImg(ref.src), 1024);
      if (ref.kind === 'own') r = own;
      const body = { pass, image: { mime: shot.mime, data: shot.data }, ref: r && { mime: r.mime, data: r.data }, style: $('aiStyle').value, room: roomName(), note: $('aiNote').value.trim(), n: +$('aiN').value };
      const res = await fetch('/api/phoi-canh', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      const txt = (await res.text()).trim();
      let out;
      try { out = JSON.parse(txt.slice(txt.lastIndexOf('\n') + 1) || txt); } catch { throw new Error(res.status === 404 ? t('Chưa có hàm AI trên máy chủ. Tính năng chỉ chạy trên bản đã đưa lên Netlify.') : t('Máy chủ trả dữ liệu lạ') + ` (${res.status})`); }
      if (out.error) throw new Error(out.error);
      const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
      $('aiOut').insertAdjacentHTML('afterbegin', out.images.map((im, i) => {
        const url = `data:${im.mime};base64,${im.data}`;
        return `<figure><img src="${url}" alt="${esc(t('Phối cảnh AI'))} ${i + 1}"><figcaption><a href="${url}" download="phoi-canh-${stamp}-${i + 1}.${im.mime === 'image/png' ? 'png' : 'jpg'}">${esc(t('Tải ảnh'))}</a> · ${esc($('aiStyle').selectedOptions[0].text)}</figcaption></figure>`;
      }).join(''));
      $('aiMsg').textContent = t('Xong. Hôm nay đã dùng') + ` ${out.used}/${out.limit} ` + t('ảnh.') + (out.errors && out.errors.length ? ' ' + out.errors[0] : '');
    } catch (err) {
      $('aiMsg').textContent = err.message || String(err);
    } finally {
      clearInterval(tick); busy = false; $('aiGo').disabled = false;
    }
  });
}
