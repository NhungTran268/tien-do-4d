import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        tiendo: resolve(__dirname, 'tien-do-4d/index.html'),
        matbang: resolve(__dirname, 'mat-bang/index.html'),
        dutoan: resolve(__dirname, 'du-toan/index.html'),
      },
    },
  },
});
