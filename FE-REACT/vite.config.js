import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/login': 'http://localhost:3000',
      '/register': 'http://localhost:3000',
      '/reports': 'http://localhost:3000',
      '/attendance': 'http://localhost:3000',
      '/profile': 'http://localhost:3000',
      '/time': 'http://localhost:3000',
      '/admin': 'http://localhost:3000',
      '/mentor': 'http://localhost:3000',
    },
  },
})
