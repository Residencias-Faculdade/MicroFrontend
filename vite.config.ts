import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Expõe o dev server na LAN para o celular abrir o controle pelo QR.
    host: true,
    proxy: {
      '/mfe/members': { target: 'http://localhost:4201', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/members/, '') },
      '/mfe/projects': { target: 'http://localhost:4202', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/projects/, '') },
      '/mfe/tags': { target: 'http://localhost:4203', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/tags/, '') },
      '/mfe/posts': { target: 'http://localhost:4204', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/posts/, '') },
      '/mfe/gateway': { target: 'http://localhost:4205', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/gateway/, '') },
      '/kc-admin': { target: 'http://localhost:8080', changeOrigin: true, rewrite: (path) => path.replace(/^\/kc-admin/, '/admin') },
      '/kc-token': { target: 'http://localhost:8080', changeOrigin: true, rewrite: (path) => path.replace(/^\/kc-token/, '') },
    },
  },
  preview: {
    port: 3000,
    proxy: {
      '/mfe/members': { target: 'http://localhost:4201', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/members/, '') },
      '/mfe/projects': { target: 'http://localhost:4202', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/projects/, '') },
      '/mfe/tags': { target: 'http://localhost:4203', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/tags/, '') },
      '/mfe/posts': { target: 'http://localhost:4204', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/posts/, '') },
      '/mfe/gateway': { target: 'http://localhost:4205', changeOrigin: true, rewrite: (path) => path.replace(/^\/mfe\/gateway/, '') },
      '/kc-admin': { target: 'http://localhost:8080', changeOrigin: true, rewrite: (path) => path.replace(/^\/kc-admin/, '/admin') },
      '/kc-token': { target: 'http://localhost:8080', changeOrigin: true, rewrite: (path) => path.replace(/^\/kc-token/, '') },
    },
  },
  build: { outDir: 'dist' },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
