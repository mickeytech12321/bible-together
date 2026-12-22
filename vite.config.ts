import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          supabase: ['@supabase/supabase-js'],
          validation: ['zod', 'react-hook-form', '@hookform/resolvers/zod'],
          offline: ['dexie'],
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      // injectManifest (src/sw.ts) instead of generateSW so the service
      // worker can handle notificationclick (focus/open the target route)
      // and a future Web Push `push` event. src/sw.ts preserves the old
      // generateSW behavior: precache + autoUpdate + ebible mp3 CacheFirst
      // (60 entries) — see the header comment there.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
      },
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Bible Together',
        short_name: 'Bible Together',
        description: 'Read together. Grow together.',
        theme_color: '#f6f5ef',
        background_color: '#f6f5ef',
        display: 'standalone',
        start_url: '/',
        icons: [
          {src: '/pwa-192.svg', sizes: '192x192', type: 'image/svg+xml'},
          {src: '/pwa-512.svg', sizes: '512x512', type: 'image/svg+xml'},
        ],
      },
    }),
  ],
});
