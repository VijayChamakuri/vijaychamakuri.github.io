import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Relative base so the build works from any folder: GitHub Pages, a subpath, or a file preview.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        plain: resolve(import.meta.dirname, 'plain/index.html'),
        notfound: resolve(import.meta.dirname, '404.html'),
      },
    },
  },
});
