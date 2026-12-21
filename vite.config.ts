import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendOrigin = process.env.VITE_BACKEND_ORIGIN || env.VITE_BACKEND_ORIGIN || 'http://localhost:8080'
  if (mode === 'production' && process.env.NETLIFY === 'true' && !process.env.VITE_BACKEND_ORIGIN) {
    throw new Error('Configure VITE_BACKEND_ORIGIN in Netlify build environment variables.')
  }
  if (mode === 'production' && process.env.NETLIFY === 'true' && new URL(backendOrigin).protocol !== 'https:') {
    throw new Error('VITE_BACKEND_ORIGIN must use HTTPS for Netlify deployments.')
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target: backendOrigin, changeOrigin: true },
      },
    },
  }
})
