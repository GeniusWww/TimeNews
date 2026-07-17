import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      // 江苏政府网站
      '/api/jiangsu': {
        target: 'https://www.jiangsu.gov.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/jiangsu/, '/col/col33686/index.html'),
      },
      // 中央政府网站
      '/api/central': {
        target: 'https://www.gov.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/central/, '/'),
      },
      // 新华网时政
      '/api/xinhua': {
        target: 'https://www.news.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/xinhua/, '/politics/szlb/index.html'),
      },
      // DeepSeek API (CORS 回退)
      '/api/deepseek': {
        target: 'https://api.deepseek.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/deepseek/, '/v1/chat/completions'),
      },
    },
  },
  build: {
    target: 'es2020',
  },
});
