import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as pdfjs from '../node_modules/pdfjs-dist/legacy/build/pdf.mjs';
import { useLib, openPdf, readPdfPage, pdfWalls } from '../src/pdfPlan.js';

useLib(pdfjs);
const file = new URL('./fixtures/mat-bang-1-100.pdf', import.meta.url);

test('PDF 1:100: đúng khổ A3, đọc được nét', async () => {
  const r = await readPdfPage(await openPdf(fs.readFileSync(file)), 1, 100);
  assert.equal(r.pages, 1);
  assert.ok(Math.abs(r.W - 42) < 0.01 && Math.abs(r.D - 29.7) < 0.01); // A3 ở 1:100 = 42 × 29,7 m
  assert.ok(r.count >= 20);
});

test('PDF: nét đậm ghép thành tường theo tim, chỗ hở thành cửa', async () => {
  const r = await readPdfPage(await openPdf(fs.readFileSync(file)), 1, 100);
  const w = pdfWalls(r);
  assert.equal(w.count, 5);
  assert.equal(w.doors, 1);
  assert.equal(w.thrMm, 0.5);
  for (const x of w.walls) assert.ok(Math.abs(x.t - 0.2) < 0.01);
  // nhà 5 × 12 m đặt cách mép trái 60 mm trên giấy = 6 m
  const xs = w.walls.flatMap((x) => [x.x1, x.x2]);
  assert.ok(Math.abs(Math.min(...xs) - 6) < 0.05 && Math.abs(Math.max(...xs) - 11) < 0.05);
});

test('PDF: tỉ lệ 1:50 cho kích thước bằng nửa', async () => {
  const r = await readPdfPage(await openPdf(fs.readFileSync(file)), 1, 50);
  const w = pdfWalls(r);
  const xs = w.walls.flatMap((x) => [x.x1, x.x2]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 2.5) < 0.05);
});
