import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// 로컬 개발용 Vite 설정. (Figma Make 전용 플러그인과 .figma/make/site.json 은 제거했다)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173, // 백엔드 .env 의 CORS_ORIGIN=http://localhost:5173 과 맞춘다
  },
})
