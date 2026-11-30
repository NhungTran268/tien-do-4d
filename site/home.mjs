// Dựng HTML trang chủ từ content/home.json (file do trang Quản trị /admin chỉnh sửa).
// Mọi chữ đều được thoát ký tự HTML; đường dẫn chỉ nhận /…, #…, http(s)://, mailto:, tel:.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const url = (u) => { const s = String(u ?? '').trim(); return /^(\/|#|https?:\/\/|mailto:|tel:)/i.test(s) ? esc(s) : '#'; };
const list = (a) => (Array.isArray(a) ? a : []);

const ICONS = {
  nha: '<path d="M6 32V14l14-8 14 8v18z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M14 32V22h12v10M10 18h20" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  cau: '<path d="M4 34h32M8 34V10h4v24M10 10h22v3H10zM28 13v8" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  'mat-bang': '<path d="M4 30h32M6 30V18h10v12M20 30V12h14v18M6 8h6v4H6z" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  'nhat-ky': '<path d="M8 4h20l6 6v26H8zM14 16h14M14 22h14M14 28h8" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  'du-toan': '<path d="M8 6h24v28H8zM13 12h14M13 18h14M13 24h8" fill="none" stroke="currentColor" stroke-width="2.5"/>',
  khac: '<circle cx="20" cy="20" r="13" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M20 13v14M13 20h14" stroke="currentColor" stroke-width="2.5"/>',
};

export function renderHead(c) {
  const s = c.seo || {};
  return `<title>${esc(s.title)}</title>
<meta name="description" content="${esc(s.description)}">
<meta property="og:title" content="${esc(s.title)}">
<meta property="og:description" content="${esc(s.description)}">
<meta property="og:image" content="${url(s.image)}">`;
}

export function renderBody(c) {
  const h = c.hero || {};
  const btn = (b, big = true) => `<a class="btn${b.primary !== false ? ' pri' : ''}${big ? ' big' : ''}" href="${url(b.link)}">${esc(b.text)}</a>`;
  const tagClass = (t) => (/mới/i.test(t || '') ? 'tag new' : 'tag');
  const products = list(c.products).map((p) => `
  <a class="prod live" href="${url(p.link)}">
   ${p.image ? `<img src="${url(p.image)}" alt="${esc(p.image_alt)}" loading="lazy"${p.image_align === 'right' ? ' class="crop-r"' : ''}>` : '<div class="noimg"></div>'}
   ${p.tag ? `<span class="${tagClass(p.tag)}">${esc(p.tag)}</span>` : ''}<h3>${esc(p.title)}</h3>
   <p>${esc(p.text)}</p><span class="go">Mở ứng dụng →</span></a>`).join('');
  const soon = list(c.soon).map((s) => `
  <article><svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[s.icon] || ICONS.khac}</svg><h4>${esc(s.title)}</h4><p>${esc(s.text)}</p></article>`).join('');
  const flow = list(c.flow).map((f, i) => `
  <li${f.later ? ' class="later"' : ''}><span class="num">${i + 1}</span><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></li>`).join('');
  const feats = list(c.features).map((f, i) => `
 <div class="feat${i % 2 ? ' rev' : ''}">
  <figure>${f.image ? `<img src="${url(f.image)}" alt="${esc(f.image_alt)}" loading="lazy">` : ''}</figure>
  <div><h3>${esc(f.title)}</h3><p>${esc(f.text)}</p></div>
 </div>`).join('');
  const aud = list(c.audience).map((a) => `<article><h3>${esc(a.title)}</h3><p>${esc(a.text)}</p></article>`).join('\n  ');
  const why = list(c.why).map((w) => `<li><b>${esc(w.bold)}</b> ${esc(w.text)}</li>`).join('\n  ');
  const road = list(c.roadmap).map((r) => `<li${r.done ? ' class="done"' : ''}><span>${esc(r.label)}</span><b>${esc(r.text)}</b></li>`).join('\n  ');
  const ct = c.contact || {};
  const contact = ct.show ? `<span class="contact">${[
    ct.phone && `Điện thoại: <a href="tel:${esc(String(ct.phone).replace(/[^\d+]/g, ''))}">${esc(ct.phone)}</a>`,
    ct.zalo && `Zalo: ${esc(ct.zalo)}`,
    ct.email && `Email: <a href="mailto:${esc(ct.email)}">${esc(ct.email)}</a>`,
    ct.address && esc(ct.address),
  ].filter(Boolean).join(' · ')}</span>` : '';
  const nb = c.nav_button || { text: 'Chọn sản phẩm', link: '#san-pham' };

  return `<header class="nav">
 <a class="brand" href="/" aria-label="Skyline 4D">
  <svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="12" fill="#111"/><rect x="9" y="34" width="10" height="20" fill="#fff"/><rect x="21" y="18" width="12" height="36" fill="#fff"/><rect x="35" y="27" width="9" height="27" fill="#fff"/><rect x="46" y="38" width="9" height="16" fill="#fff"/><rect x="7" y="54" width="50" height="3" fill="#e4002b"/><rect x="26" y="8" width="2.5" height="10" fill="#f2c200"/><rect x="18" y="8" width="30" height="2.5" fill="#f2c200"/><path d="M44 10.5v5" stroke="#f2c200" stroke-width="1.2"/></svg>
  <b>Skyline <span>4D</span></b>
 </a>
 <nav class="links" aria-label="Mục lục">
  <a href="#san-pham">${esc(c.products_title || 'Sản phẩm')}</a><a href="#ket-noi">Cách kết nối</a><a href="#tinh-nang">Tiến độ 4D</a><a href="#doi-tuong">${esc(c.audience_title || 'Dành cho ai')}</a><a href="#lo-trinh">Lộ trình</a>
 </nav>
 <a class="btn pri" href="${url(nb.link)}">${esc(nb.text)}</a>
</header>

<section class="hero" aria-labelledby="h-hero">
 <div class="stage" id="stage" aria-label="Mô phỏng 3D công trường đang thi công theo tiến độ"></div>
 <div class="hero-copy">
  ${h.eyebrow ? `<p class="eyebrow">${esc(h.eyebrow)}</p>` : ''}
  <h1 id="h-hero">${esc(h.title)}</h1>
  <p class="lead">${esc(h.lead)}</p>
  <div class="ctas">${list(h.buttons).map((b) => btn(b)).join('')}</div>
  ${h.note ? `<p class="free">${esc(h.note)}</p>` : ''}
 </div>
 <div class="ticker" aria-live="off"><span class="dot"></span><b id="tkDay">Ngày 1</b><span id="tkTask">Chuẩn bị mặt bằng</span></div>
</section>

<section class="band" id="san-pham" aria-labelledby="h-sp">
 <h2 id="h-sp">${esc(c.products_title)}</h2>
 <div class="prods">${products}
 </div>
 ${list(c.soon).length ? `<h3 class="soon-h">${esc(c.soon_title)}</h3>\n <div class="soon">${soon}\n </div>` : ''}
</section>

<section class="band dark" id="ket-noi" aria-labelledby="h-kn">
 <h2 id="h-kn">${esc(c.flow_title)}</h2>
 <ol class="flow">${flow}
 </ol>
</section>

<section class="band" id="tinh-nang" aria-labelledby="h-tn">
 <h2 id="h-tn">${esc(c.features_title)}</h2>${feats}
</section>

<section class="band soft" id="doi-tuong" aria-labelledby="h-dt">
 <h2 id="h-dt">${esc(c.audience_title)}</h2>
 <div class="four">
  ${aud}
 </div>
</section>

<section class="band" aria-labelledby="h-vs">
 <h2 id="h-vs">${esc(c.why_title)}</h2>
 <ul class="why">
  ${why}
 </ul>
</section>

<section class="band dark" id="lo-trinh" aria-labelledby="h-lt">
 <h2 id="h-lt">${esc(c.roadmap_title)}</h2>
 <ol class="road">
  ${road}
 </ol>
</section>

<section class="cta" aria-labelledby="h-cta">
 <h2 id="h-cta">${esc((c.cta || {}).title)}</h2>
 <div class="ctas center-row">${list((c.cta || {}).buttons).map((b) => btn({ ...b, primary: true })).join('')}</div>
</section>

<footer class="foot">
 <span>${esc((c.footer || {}).copyright)}</span>
 ${contact}
 <span>${esc((c.footer || {}).note)}</span>
 <nav class="foot-links" aria-label="Sản phẩm"><a href="/tien-do-4d/">Tiến độ 4D</a><a href="/mat-bang/">Dựng mặt bằng & 3D</a><a href="/du-toan/">Dự toán</a></nav>
</footer>`;
}
