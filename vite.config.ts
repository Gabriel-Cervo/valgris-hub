import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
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
}));
