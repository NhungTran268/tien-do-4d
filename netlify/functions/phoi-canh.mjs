// Hàm Netlify: AI vẽ phối cảnh nội thất bằng Google Gemini.
// Biến môi trường (đặt trong Netlify → Project configuration → Environment variables):
//   GEMINI_API_KEY   khoá Gemini API (bắt buộc, bí mật)
//   SKYLINE_AI_PASS  mã truy cập để chỉ chủ dự án dùng được (bắt buộc, bí mật)
//   AI_DAILY_LIMIT   số ảnh tối đa mỗi ngày (mặc định 30)
//   GEMINI_MODEL     mô hình (mặc định gemini-3.1-flash-image)
// Trả về theo kiểu truyền dần: gửi dấu cách giữ kết nối trong lúc chờ, cuối cùng là một dòng JSON.
import { getStore } from '@netlify/blobs';
import { buildPrompt, buildBody, findImages, okImage, samePass } from '../../src/ai/gemini.js';

export const config = { path: '/api/phoi-canh' };

const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // ngày theo giờ Việt Nam

async function counter() {
  try {
    const store = getStore('skyline-ai');
    const key = 'dem-' + today();
    return {
      async get() { return +(await store.get(key)) || 0; },
      async add(n) { const v = (+(await store.get(key)) || 0) + n; await store.set(key, String(v)); return v; },
    };
  } catch { return null; }
}

export default async (req) => {
  if (req.method !== 'POST') return json({ error: 'Chỉ nhận POST' }, 405);
  const KEY = process.env.GEMINI_API_KEY, PASS = process.env.SKYLINE_AI_PASS;
  if (!KEY || !PASS) return json({ error: 'Chưa cài khoá AI trên Netlify (GEMINI_API_KEY, SKYLINE_AI_PASS). Xem hướng dẫn trong docs/AI-PHOI-CANH.md.' }, 503);
  let b;
  try { b = await req.json(); } catch { return json({ error: 'Dữ liệu gửi lên không hợp lệ' }, 400); }
  if (!samePass(b.pass, PASS)) return json({ error: 'Sai mã truy cập AI' }, 401);
  if (!okImage(b.image)) return json({ error: 'Ảnh 3D không hợp lệ hoặc quá lớn' }, 400);
  const ref = b.ref && okImage(b.ref) ? b.ref : null;
  const n = Math.max(1, Math.min(2, b.n | 0 || 1));
  const LIMIT = Math.max(1, +process.env.AI_DAILY_LIMIT || 30);
  const c = await counter();
  const used = c ? await c.get() : 0;
  if (used + n > LIMIT) return json({ error: `Đã dùng hết ${LIMIT} ảnh hôm nay. Mai dùng tiếp, hoặc tăng AI_DAILY_LIMIT trên Netlify.`, used, limit: LIMIT }, 429);
  if (c) await c.add(n);

  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-image';
  const prompt = buildPrompt({ style: b.style, room: b.room, note: b.note, hasRef: !!ref });
  const body = JSON.stringify(buildBody({ model, prompt, image: b.image, ref }));
  const call = async () => {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': KEY }, body,
    });
    const t = await r.text();
    let j = null; try { j = JSON.parse(t); } catch { /* không phải JSON */ }
    if (!r.ok) throw new Error((j && j.error && j.error.message) || `Gemini báo lỗi ${r.status}`);
    const imgs = findImages(j);
    if (!imgs.length) throw new Error('Gemini không trả ảnh (có thể ảnh bị bộ lọc an toàn chặn). Thử lại hoặc đổi góc nhìn.');
    return imgs[imgs.length - 1];
  };

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(ctrl) {
      const tick = setInterval(() => ctrl.enqueue(enc.encode(' ')), 4000);
      let out;
      try {
        const rs = await Promise.allSettled(Array.from({ length: n }, call));
        const images = rs.filter((x) => x.status === 'fulfilled').map((x) => x.value);
        const errs = rs.filter((x) => x.status === 'rejected').map((x) => String(x.reason && x.reason.message || x.reason));
        if (c && images.length < n) await c.add(images.length - n); // ảnh lỗi không tính vào giới hạn
        out = images.length ? { images, used: used + images.length, limit: LIMIT, errors: errs } : { error: errs[0] || 'AI không vẽ được ảnh', used, limit: LIMIT };
      } catch (e) {
        out = { error: String(e && e.message || e) };
      }
      clearInterval(tick);
      ctrl.enqueue(enc.encode('\n' + JSON.stringify(out)));
      ctrl.close();
    },
  });
  return new Response(stream, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
};
