import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// The Google Play and App Store build (npm run build:store) carries no code from other sites.
const storeHtml = {
  name: 'store-html',
  transformIndexHtml: (html) => html.replace(/\s*<script[^>]*telegram\.org[^>]*><\/script>/, '').replace(/\s*<link rel="manifest"[^>]*>/, ''),
};

// Restore binary island media stored as base64 for text-only repository uploads.
const restoreIslandMedia = {
  name: 'restore-island-media',
  buildStart() {
    const source = fileURLToPath(new URL('./scripts/island-media/', import.meta.url));
    if (!fs.existsSync(source)) return;
    const target = fileURLToPath(new URL('./public/assets/ui/city/', import.meta.url));
    fs.mkdirSync(target, { recursive: true });
    for (const name of fs.readdirSync(source)) {
      if (!name.endsWith('.b64')) continue;
      const data = fs.readFileSync(path.join(source, name), 'utf8');
      fs.writeFileSync(path.join(target, name.slice(0, -4)), Buffer.from(data, 'base64'));
    }
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [restoreIslandMedia, react(), tailwindcss(), mode === 'store' && storeHtml],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  base: './',
  build: {
    rollupOptions: {
      output: {
        // Slip reader language files keep their own names in one versioned folder (see src/lib/slipOcr.js).
        assetFileNames: ({ names }) =>
          names?.some((n) => n.endsWith('.traineddata.gz')) ? 'assets/tessdata-4.0.0-best-int/[name][extname]' : 'assets/[name]-[hash][extname]',
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: {
      '/api': 'http://localhost:4173',
    },
  },
  preview: { host: true, port: 4173, allowedHosts: true },
}));
