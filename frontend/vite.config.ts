/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// En développement, PocketBase tourne sur localhost:8090 et Vite lui
// redirige l'API (temps réel compris) et l'interface d'admin.
const PB = 'http://127.0.0.1:8090'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': { target: PB },
      '/_/': { target: PB },
    },
  },
  test: {
    environment: 'node',
  },
})
