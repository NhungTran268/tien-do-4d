export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// start: chuỗi 'YYYY-MM-DD'; d: số ngày kể từ khởi công
export function fmt(start, d) {
  const [y, m, dd] = start.split('-').map(Number);
  const x = new Date(y, m - 1, dd);
  x.setDate(x.getDate() + Math.floor(d));
  return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`;
}
