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
