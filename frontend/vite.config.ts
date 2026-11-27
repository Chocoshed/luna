/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// En développement, PocketBase tourne sur localhost:8090 et Vite lui
// redirige l'API (temps réel compris) et l'interface d'admin.
const PB = 'http://127.0.0.1:8090'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // injectManifest : notre propre service worker (src/sw.ts), prêt à recevoir
      // un gestionnaire `push` en V2.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['favicon.svg'],
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
      },
      manifest: {
        name: 'LuNa',
        short_name: 'LuNa',
        description: "L'album de poses de Lumi et Navet.",
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF4E4',
        theme_color: '#FFF4E4',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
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
