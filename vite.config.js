import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api/getonbrd': {
        target: 'https://www.getonbrd.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/getonbrd/, '/api/v0')
      },
      '/api/remoteok': {
        target: 'https://remoteok.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/remoteok/, '/api')
      },
      '/api/arbeitnow': {
        target: 'https://www.arbeitnow.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/arbeitnow/, '/api')
      },
      '/api/remotive': {
        target: 'https://remotive.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/remotive/, '/api')
      },
      '/api/local': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/output/cv': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
});
