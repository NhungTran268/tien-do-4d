// Đa ngôn ngữ cho toàn bộ web. Tiếng Việt là ngôn ngữ gốc trong mã; các thứ tiếng khác là từ điển
// src/i18n/<mã>.json với khoá là câu tiếng Việt. Chỉ tải từ điển của ngôn ngữ đang chọn.
//
// Cách dịch: mọi chữ hiện trên trang (nút, nhãn, thông báo, ô gợi ý, tiêu đề) được tra từ điển:
//  1. tra nguyên câu;
//  2. nếu không có, thay các con số và đoạn trong ngoặc kép “…” bằng {} rồi tra lại, sau đó điền số vào chỗ {}.
//     Trong bản dịch có thể viết {0}, {1}… để đổi thứ tự.
// Chữ người dùng tự gõ (tên công trình, tên phòng) không dịch: phần tử có data-no-i18n được bỏ qua.

export const LANGS = [['vi', 'Tiếng Việt'], ['en', 'English'], ['ko', '한국어'], ['ja', '日本語'], ['zh-CN', '简体中文'], ['fr', 'Français']];
const KEY = 'skyline.lang';
const loaders = import.meta.glob('./i18n/*.json', { import: 'default' });

function pick() {
  try {
    const q = new URLSearchParams(location.search).get('lang');
    const s = q || localStorage.getItem(KEY) || 'vi';
    return LANGS.some(([c]) => c === s) ? s : 'vi';
  } catch { return 'vi'; }
}
export const lang = pick();
let dict = null;
if (lang !== 'vi' && loaders[`./i18n/${lang}.json`]) {
  try { dict = await loaders[`./i18n/${lang}.json`](); } catch { dict = null; }
}

const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const PART = /“[^”]*”|"[^"\n]{1,80}"|\d+(?:[.,]\d+)*/g;
const memo = new Map();

// Dịch một câu; không có trong từ điển thì giữ nguyên tiếng Việt
export function t(s) {
  if (!dict || !s) return s;
  const hit = memo.get(s);
  if (hit !== undefined) return hit;
  const lead = s.match(/^\s*/)[0], tail = s.match(/\s*$/)[0], core = s.trim();
  let out = s;
  if (core) {
    if (dict[core] != null) out = lead + dict[core] + tail;
    else {
      const parts = [];
      const key = core.replace(PART, (m) => { parts.push(m); return '{}'; });
      const v = parts.length ? dict[key] : null;
      if (v != null) {
        let k = 0;
        out = lead + v.replace(/\{(\d*)\}/g, (m, i) => {
          const p = parts[i === '' ? k++ : +i] ?? '';
          // đoạn trong ngoặc kép có thể cũng là chữ giao diện
          return /^[“"]/.test(p) ? p[0] + t(p.slice(1, -1)) + p[p.length - 1] : p;
        }) + tail;
      }
    }
  }
  // Chưa có: thử từng đoạn ngăn bởi " · " (ví dụ tên việc · còn 3 ngày · găng), rồi tiền tố (ví dụ "Đơn giá " + tên hạng mục)
  if (out === s && core) {
    if (core.includes(' · ')) {
      const segs = core.split(' · '), tr = segs.map((x) => t(x));
      if (tr.some((x, i) => x !== segs[i])) out = lead + tr.join(' · ') + tail;
    }
    if (out === s && dict['@prefix']) for (const [a, b] of Object.entries(dict['@prefix'])) {
      if (core.startsWith(a) && core.length > a.length) { const rest = core.slice(a.length), r = t(rest); if (r !== rest) { out = lead + b + r + tail; break; } }
    }
  }
  if (memo.size > 20000) memo.clear();
  memo.set(s, out);
  return out;
}

const skipEl = (el) => !el || el.closest('[data-no-i18n]');
function doText(n) {
  const p = n.parentElement;
  if (!p || SKIP.has(p.tagName) || skipEl(p)) return;
  const v = n.nodeValue, r = t(v);
  if (r !== v) n.nodeValue = r;
}
function doAttrs(el) {
  if (skipEl(el)) return;
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (v) { const r = t(v); if (r !== v) el.setAttribute(a, r); }
  }
  // Nút dạng input và ô có giá trị mặc định đánh dấu data-i18n-value: dịch giá trị một lần, sau đó là chữ của người dùng
  if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit' || el.hasAttribute('data-i18n-value')) && el.value && !el.dataset.i18nDone) {
    el.dataset.i18nDone = '1';
    const r = t(el.value);
    if (r !== el.value) el.value = r;
  }
}
function walk(root) {
  if (root.nodeType === 3) { doText(root); return; }
  if (root.nodeType !== 1 || SKIP.has(root.tagName)) return;
  doAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (n.nodeType === 3) doText(n);
    else if (SKIP.has(n.tagName) || n.hasAttribute('data-no-i18n')) { /* các nút con vẫn được kiểm tra qua closest */ }
    else doAttrs(n);
  }
}

// Ô chọn ngôn ngữ, gắn vào đầu trang
function switcher() {
  if (document.querySelector('.lang-sel')) return;
  const host = document.querySelector('.apps, .appnav, header.nav .links, header.nav, header');
  if (!host) return;
  const s = document.createElement('select');
  s.className = 'lang-sel';
  s.setAttribute('aria-label', 'Ngôn ngữ / Language');
  s.setAttribute('data-no-i18n', '');
  s.innerHTML = LANGS.map(([c, n]) => `<option value="${c}"${c === lang ? ' selected' : ''}>${n}</option>`).join('');
  s.addEventListener('change', () => { try { localStorage.setItem(KEY, s.value); } catch {} const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); });
  host.appendChild(s);
  if (!document.getElementById('lang-css')) {
    const st = document.createElement('style');
    st.id = 'lang-css';
    st.textContent = '.lang-sel{margin-left:10px;height:34px;min-height:34px;padding:0 6px;font-size:13px;border:1px solid #d8dce2;border-radius:4px;background:#fff;color:#111;width:auto}';
    document.head.appendChild(st);
  }
}

function start() {
  switcher();
  document.documentElement.lang = lang;
  if (!dict) return;
  walk(document.documentElement);
  new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
