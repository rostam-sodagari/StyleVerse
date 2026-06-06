import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'StyleVerse',
        short_name: 'StyleVerse',
        description: 'Shop with friends. Try on together. Buy in real time.',
        theme_color: '#00825F',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,jpg,svg,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB — allow large outfit PNGs
      }
    })
  ],
  server: {
    host: true,
    port: 5173,
    allowedHosts: ['camila-preobvious-corrin.ngrok-free.dev'],
    proxy: {
      '/api/daily': {
        target: 'https://api.daily.co',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/daily/, ''),
      },
      '/api/fal': {
        target: 'https://rest.fal.ai',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/fal/, ''),
      }
    }
  }
});
