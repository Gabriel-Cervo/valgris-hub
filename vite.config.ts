/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // App instalável e offline: o app, as fontes e os versos ficam em cache; os modelos 3D entram
    // no cache na primeira vez que o mapa é aberto. Supabase nunca é cacheado (sempre rede).
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'Valgris Hub — França Medieval',
        short_name: 'Valgris',
        description: 'Fichas, cartas, castelo, mapa e escudo da campanha França Medieval (Ordem Paranormal 2).',
        lang: 'pt-BR',
        theme_color: '#14110f',
        background_color: '#14110f',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,webp,svg}', 'icons/*.png'],
        // O Three.js (~900 kB) só serve ao Mapa 3D: fora do precache para não pesar na 1ª visita (jogadores no celular)
        globIgnores: ['models/**', 'assets/three-vendor-*.js'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) => /^\/assets\/three-vendor-[^/]+\.js$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'valgris-three-vendor', expiration: { maxEntries: 3 } },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/models/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'valgris-models-3d',
              expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 90 },
            },
          },
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/assets/card-backs/') && url.pathname.endsWith('.png'),
            handler: 'CacheFirst',
            options: { cacheName: 'valgris-card-backs-png' },
          },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  resolve: {
    alias: {
      // Build publicado (`--mode public`): só a semente sanitizada. Dev e testes: snapshot completo do vault.
      '@campaign-seed': fileURLToPath(
        new URL(mode === 'public' ? './src/lib/seed-public.ts' : './src/lib/seed-campaign.ts', import.meta.url)
      ),
    },
  },
  server: {
    port: 5175,
  },
  build: {
    rollupOptions: {
      output: {
        // Forma de função: a forma de objeto puxava o React para dentro do three-vendor,
        // o que obrigava toda página a baixar o Three.js (~1 MB) mesmo sem abrir o Mapa 3D.
        manualChunks(id) {
          // Helpers internos do Vite/Rollup ficam junto do React, para nunca caírem no chunk do Three.js
          if (id.includes('vite/preload-helper') || id.includes('commonjsHelpers')) return 'react-vendor';
          if (!id.includes('node_modules')) return undefined;
          if (/node_modules\/(three|three-stdlib|@react-three|troika-[^/]+|camera-controls|maath|meshline|stats-gl|@monogrid)\//.test(id)) {
            return 'three-vendor';
          }
          if (/node_modules\/@supabase\//.test(id)) return 'supabase-vendor';
          if (/node_modules\/(react|react-dom|scheduler|@babel\/runtime)\//.test(id)) return 'react-vendor';
          if (/node_modules\/lucide-react\//.test(id)) return 'icons';
          return undefined;
        },
      },
    },
  },
  test: {
    // e2e/ é do Playwright (npm run e2e)
    include: ['src/**/*.test.{ts,tsx}'],
  },
}));
