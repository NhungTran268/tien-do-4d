export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// start: chuỗi 'YYYY-MM-DD'; d: số ngày kể từ khởi công
export function fmt(start, d) {
  const [y, m, dd] = start.split('-').map(Number);
  const x = new Date(y, m - 1, dd);
  x.setDate(x.getDate() + Math.floor(d));
  return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
}

// Lớn nhất / nhỏ nhất của mảng bằng vòng lặp (Math.max(...a) tràn bộ nhớ gọi hàm khi mảng lớn)
export function arrMax(a, init = -Infinity) { let m = init; for (let i = 0; i < a.length; i++) if (a[i] > m) m = a[i]; return m; }
export function arrMin(a, init = Infinity) { let m = init; for (let i = 0; i < a.length; i++) if (a[i] < m) m = a[i]; return m; }

// Báo lỗi không lường trước lên màn hình thay vì im lặng
export function installErrorReporter(show) {
  const seen = new Set();
  const report = (msg) => {
    const m = String(msg || 'Lỗi không xác định');
    if (seen.has(m)) return;
    seen.add(m);
    console.error(m);
    show('Có lỗi xảy ra: ' + m + '. Hãy tải lại trang; nếu lặp lại, gửi ảnh chụp này cho người phát triển.');
  };
  addEventListener('error', (e) => report(e.message));
  addEventListener('unhandledrejection', (e) => report(e.reason && e.reason.message ? e.reason.message : e.reason));
}

// Ô chọn file của trình duyệt hiện chữ tiếng Anh ("Choose File", "No file chosen").
// Thay bằng nút tiếng Việt; ô gốc vẫn giữ để chọn file và nhận sự kiện change.
export function vnFileInputs(root = document) {
  for (const inp of root.querySelectorAll('input[type=file]:not([hidden]):not([data-vn])')) {
    inp.dataset.vn = '1';
    inp.classList.add('vn-file-native');
    const box = document.createElement('span');
    box.className = 'vn-file';
    box.innerHTML = '<button type="button"></button><span class="vn-file-name">Chưa chọn file</span>';
    const btn = box.firstChild;
    btn.textContent = inp.getAttribute('aria-label') || 'Chọn file';
    btn.addEventListener('click', () => inp.click());
    inp.addEventListener('change', () => { box.lastChild.textContent = inp.files && inp.files[0] ? inp.files[0].name : 'Chưa chọn file'; });
    inp.after(box);
  }
  if (!document.getElementById('vn-file-css')) {
    const st = document.createElement('style');
    st.id = 'vn-file-css';
    st.textContent = '.vn-file-native{position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none}.vn-file{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.vn-file-name{color:#5b6470;font-size:14px;overflow-wrap:anywhere}';
    document.head.appendChild(st);
  }
}
