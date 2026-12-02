// Giao diện sáng / tối cho mọi trang. Lưu lựa chọn trong localStorage khoá skyline.theme.
// Mặc định sáng (giữ như cũ); nút ☀/☾ đặt cạnh ô chọn ngôn ngữ.
import './theme.css';

const KEY = 'skyline.theme';
const get = () => { try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; } catch { return 'light'; } };
export let theme = get();
const subs = new Set();
export function onTheme(fn) { subs.add(fn); fn(theme); return () => subs.delete(fn); }

function apply(t) {
  theme = t;
  document.documentElement.dataset.theme = t;
  const b = document.querySelector('.theme-btn');
  if (b) {
    b.textContent = t === 'dark' ? '☀' : '☾';
    b.setAttribute('aria-label', t === 'dark' ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
    b.title = b.getAttribute('aria-label');
    b.setAttribute('aria-pressed', String(t === 'dark'));
  }
  for (const fn of subs) fn(t);
}
apply(theme);

export function themeButton(host) {
  if (!host || document.querySelector('.theme-btn')) return;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'theme-btn';
  b.addEventListener('click', () => { const t = theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem(KEY, t); } catch { /* bộ nhớ bị chặn */ } apply(t); });
  host.appendChild(b);
  apply(theme);
}
