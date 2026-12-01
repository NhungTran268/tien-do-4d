import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, buildBody, findImages, okImage, samePass, roomEn } from '../src/ai/gemini.js';
import handler from '../netlify/functions/phoi-canh.mjs';

const IMG = { mime: 'image/jpeg', data: 'A'.repeat(400) };

test('lời nhắc giữ bố cục và theo phòng', () => {
  const p = buildPrompt({ style: 'sang_trong', room: 'Phòng khách', hasRef: true, note: 'thêm tranh' });
  assert.match(p, /living room/);
  assert.match(p, /same camera position/);
  assert.match(p, /style reference/);
  assert.equal(roomEn('Bếp + ăn'), 'kitchen and dining room');
});

test('thân yêu cầu có 2 ảnh khi có ảnh mẫu', () => {
  const b = buildBody({ model: 'm', prompt: 'p', image: IMG, ref: IMG });
  assert.equal(b.input.filter((x) => x.type === 'image').length, 2);
  assert.equal(b.response_format.type, 'image');
});

test('đọc ảnh từ cả hai kiểu phản hồi, bỏ trùng', () => {
  const d = 'B'.repeat(300);
  const a = findImages({ output_image: { type: 'image', mime_type: 'image/png', data: d }, steps: [{ type: 'model_output', content: [{ type: 'image', mime_type: 'image/png', data: d }] }] });
  assert.equal(a.length, 1);
  const g = findImages({ candidates: [{ content: { parts: [{ text: 'x' }, { inlineData: { mimeType: 'image/png', data: d } }] } }] });
  assert.equal(g.length, 1);
});

test('kiểm tra ảnh và mã truy cập', () => {
  assert.ok(okImage(IMG));
  assert.ok(!okImage({ mime: 'text/html', data: 'AAAA' }));
  assert.ok(samePass('abc', 'abc'));
  assert.ok(!samePass('abd', 'abc'));
  assert.ok(!samePass('', ''));
});

test('hàm Netlify: thiếu khoá, sai mã, chạy được với Gemini giả', async () => {
  const req = (o) => new Request('http://x/api/phoi-canh', { method: 'POST', body: JSON.stringify(o) });
  delete process.env.GEMINI_API_KEY;
  assert.equal((await handler(req({}))).status, 503);
  process.env.GEMINI_API_KEY = 'k'; process.env.SKYLINE_AI_PASS = 'mat-ma';
  assert.equal((await handler(req({ pass: 'sai', image: IMG }))).status, 401);
  const real = globalThis.fetch;
  let sent = null;
  globalThis.fetch = async (url, o) => { sent = JSON.parse(o.body); return new Response(JSON.stringify({ output_image: { type: 'image', mime_type: 'image/png', data: 'C'.repeat(500) } })); };
  try {
    const r = await handler(req({ pass: 'mat-ma', image: IMG, style: 'toi_gian', room: 'Phòng ngủ', n: 2 }));
    assert.equal(r.status, 200);
    const out = JSON.parse((await r.text()).trim());
    assert.equal(out.images.length, 2);
    assert.match(sent.input[0].text, /bedroom/);
  } finally { globalThis.fetch = real; }
});
