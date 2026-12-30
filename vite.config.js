import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const target = loadEnv(mode, process.cwd(), '').API_PROXY_TARGET || 'http://localhost:8080'
  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    // Proxy menjaga frontend dan API tetap satu origin sehingga cookie sesi dan CSRF bekerja tanpa CORS.
    server: { port: 5174, strictPort: true, proxy: { '/api': target, '/sanctum': target } },
  }
})
