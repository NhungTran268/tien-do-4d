import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Kiểm tra từ điển ngôn ngữ: đủ câu, giữ đúng số chỗ điền số {}
const keys = JSON.parse(readFileSync(new URL('../tools/i18n/keys.json', import.meta.url)));
const dir = new URL('../src/i18n/', import.meta.url);
const holes = (s) => (s.match(/\{\d*\}/g) || []).length;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(new URL(f, dir)));
  test(`Từ điển ${f}: dịch ít nhất 90% câu, không mất chỗ điền số`, () => {
    const done = keys.filter((k) => d[k] != null).length;
    assert.ok(done / keys.length >= 0.9, `${f} mới dịch ${done}/${keys.length} câu`);
    for (const [k, v] of Object.entries(d)) {
      if (k.startsWith('@')) continue;
      assert.equal(holes(v), holes(k), `${f}: "${k}" → "${v}" khác số chỗ {}`);
      assert.ok(v.trim().length > 0, `${f}: "${k}" bản dịch rỗng`);
    }
  });
}
