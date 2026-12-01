import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { renderHead, renderBody } from './site/home.mjs';

// Trang chủ dựng từ content/home.json (sửa ở /admin). Đọc lại mỗi lần build hoặc khi file đổi.
const homeContent = () => ({
  name: 'skyline-home-content',
  transformIndexHtml: {
    order: 'pre',
    handler(html, ctx) {
      if (!html.includes('<!--@body-->')) return html;
      const c = JSON.parse(readFileSync(resolve(__dirname, 'content/home.json'), 'utf8'));
      return html.replace('<!--@head-->', renderHead(c)).replace('<!--@body-->', renderBody(c));
    },
  },
  handleHotUpdate({ file, server }) {
    if (file.endsWith('content/home.json')) server.ws.send({ type: 'full-reload' });
  },
});

export default defineConfig({
  plugins: [homeContent()],
  build: {
    target: 'es2022', // cho phép await ở cấp module (tải từ điển ngôn ngữ trước khi chạy ứng dụng)
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        tiendo: resolve(__dirname, 'tien-do-4d/index.html'),
        matbang: resolve(__dirname, 'mat-bang/index.html'),
        dutoan: resolve(__dirname, 'du-toan/index.html'),
        quantri: resolve(__dirname, 'quan-tri/index.html'),
      },
    },
  },
});
