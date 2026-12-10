import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
    open: false,
    // 개발 중 /api 요청을 server/ (Express) 로 전달한다. `vite preview` 도 이 설정을 그대로 쓴다.
    proxy: {
      '/api': {
        target: process.env.VITE_DEV_API_TARGET ?? 'http://localhost:4000',
        changeOrigin: true,
        // 접속자 IP 를 X-Forwarded-For 로 넘긴다. 서버를 TRUST_PROXY=1 로 띄우면
        // 요청 제한이 사용자별로 동작한다 (없으면 모두 127.0.0.1 하나로 집계됨).
        xfwd: true,
      },
    },
  },
})
