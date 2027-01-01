import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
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
    const empireTarget = fileURLToPath(new URL('./public/assets/ui/empire-base/', import.meta.url));
    fs.mkdirSync(empireTarget, { recursive: true });
    for (const name of empireBaseFiles()) {
      fs.writeFileSync(path.join(empireTarget, name.slice(0, -4)), Buffer.from(fs.readFileSync(path.join(empireBaseSource, name), 'utf8'), 'base64'));
    }
    const loadingTarget = fileURLToPath(new URL('./public/assets/ui/loading/', import.meta.url));
    fs.mkdirSync(loadingTarget, { recursive: true });
    for (const name of loadingFiles()) {
      fs.writeFileSync(path.join(loadingTarget, name.slice(0, -4)), Buffer.from(fs.readFileSync(path.join(loadingSource, name), 'utf8'), 'base64'));
    }
    // Empire Base v4 layers, action frames and mascot poses (flat names use "__" as the folder separator).
    for (const name of empireV4Files()) {
      const parts = name.slice(0, -4).split('__');
      const out = path.join(empireV4Target, ...parts);
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, Buffer.from(fs.readFileSync(path.join(empireV4Source, name), 'utf8'), 'base64'));
    }
    const pageBackgroundTarget = fileURLToPath(new URL('./public/assets/ui/page-backgrounds/', import.meta.url));
    const pageBackgrounds = pageBackgroundFiles();
    if (pageBackgrounds.length) fs.mkdirSync(pageBackgroundTarget, { recursive: true });
    for (const name of pageBackgrounds) {
      fs.writeFileSync(path.join(pageBackgroundTarget, name.slice(0, -4)), Buffer.from(fs.readFileSync(path.join(pageBackgroundSource, name), 'utf8'), 'base64'));
    }
  },
};


const empireBaseSource = fileURLToPath(new URL('./scripts/island-media/empire-base/', import.meta.url));
const empireBaseFiles = () => fs.existsSync(empireBaseSource)
  ? fs.readdirSync(empireBaseSource).filter((name) => name.endsWith('.b64')).sort()
  : [];
const empireBaseVersion = () => {
  const hash = createHash('sha256');
  for (const name of empireBaseFiles()) {
    hash.update(name);
    hash.update(fs.readFileSync(path.join(empireBaseSource, name)));
  }
  return hash.digest('hex').slice(0, 10);
};

const empireV4Source = fileURLToPath(new URL('./scripts/island-media/empire-v4/', import.meta.url));
const empireV4Target = fileURLToPath(new URL('./public/assets/ui/empire-v4/', import.meta.url));
const empireV4Files = () => fs.existsSync(empireV4Source)
  ? fs.readdirSync(empireV4Source).filter((name) => name.endsWith('.b64')).sort()
  : [];
// /assets is cached as immutable; change v4 image URLs whenever the artwork changes.
const empireV4Version = () => {
  const hash = createHash('sha256');
  for (const name of empireV4Files()) {
    hash.update(name);
    hash.update(fs.readFileSync(path.join(empireV4Source, name)));
  }
  return hash.digest('hex').slice(0, 10);
};

const pageBackgroundSource = fileURLToPath(new URL('./scripts/island-media/page-backgrounds/', import.meta.url));
const pageBackgroundFiles = () => fs.existsSync(pageBackgroundSource)
  ? fs.readdirSync(pageBackgroundSource).filter((name) => name.endsWith('.b64')).sort()
  : [];
// /assets is cached as immutable; change page background URLs whenever the artwork changes.
const pageBackgroundVersion = () => {
  const hash = createHash('sha256');
  for (const name of pageBackgroundFiles()) {
    hash.update(name);
    hash.update(fs.readFileSync(path.join(pageBackgroundSource, name)));
  }
  return hash.digest('hex').slice(0, 10);
};

const loadingSource = fileURLToPath(new URL('./scripts/island-media/loading/', import.meta.url));
const loadingFiles = () => fs.existsSync(loadingSource)
  ? fs.readdirSync(loadingSource).filter((name) => name.endsWith('.b64')).sort()
  : [];

// /assets is cached as immutable; change loading image URLs whenever the artwork changes.
const loadingVersion = () => {
  const hash = createHash('sha256');
  for (const name of loadingFiles()) {
    hash.update(name);
    hash.update(fs.readFileSync(path.join(loadingSource, name)));
  }
  return hash.digest('hex').slice(0, 10);
};

const empireLoadingHtml = {
  name: 'empire-loading-html',
  async transformIndexHtml(html) {
    const require = createRequire(import.meta.url);
    const esbuild = require('esbuild');
    const React = require('react');
    const { renderToStaticMarkup } = require('react-dom/server');
    const version = loadingVersion();
    const result = await esbuild.build({
      entryPoints: [fileURLToPath(new URL('./src/components/EmpireLoadingScreen.jsx', import.meta.url))],
      bundle: true,
      write: false,
      format: 'cjs',
      platform: 'node',
      packages: 'external',
      jsx: 'automatic',
      define: { __EMPIRE_LOADING_ASSET_VERSION__: JSON.stringify(version) },
    });
    const mod = { exports: {} };
    new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, mod, mod.exports);
    const markup = renderToStaticMarkup(React.createElement(mod.exports.default, { progress: 0, deferred: true }));
    const css = fs.readFileSync(new URL('./src/components/EmpireLoadingScreen.css', import.meta.url), 'utf8');
    const progress = fs.readFileSync(new URL('./src/components/empireLoadingProgress.js', import.meta.url), 'utf8');
    const theme = fs.readFileSync(new URL('./src/components/empireLoadingTheme.js', import.meta.url), 'utf8');
    const shared = [];
    const themedAssets = { day: [], night: [] };
    for (const name of loadingFiles()) {
      const file = name.slice(0, -4);
      const url = '/assets/ui/loading/' + file + '?v=' + version;
      if (file.includes('day')) themedAssets.day.push(url);
      else if (file.includes('night') || file === 'progress-track.png') themedAssets.night.push(url);
      else shared.push(url);
    }
    const preloads = '<script>\n' + theme + '</script>\n    <script>' + `
(() => {
  const assets = ${JSON.stringify(themedAssets)};
  const shared = ${JSON.stringify(shared)};
  const theme = document.documentElement.dataset.bootTheme === 'day' ? 'day' : 'night';
  for (const href of assets[theme].concat(shared)) {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = href;
    document.head.appendChild(link);
  }
})();
</script>`;
    return html
      .replace('<!-- EMPIRE LOADING CSS -->', () => '<style>\n' + css + '</style>')
      .replace('<!-- EMPIRE LOADING PRELOAD -->', () => preloads)
      .replace('<!-- EMPIRE LOADING SCREEN -->', () => markup + '<script>\n' + progress + '</script>');
  },
  handleHotUpdate({ file, server }) {
    if (/EmpireLoadingScreen\.(jsx|css)$/.test(file)) {
      server.ws.send({ type: 'full-reload' });
      return [];
    }
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [restoreIslandMedia, empireLoadingHtml, react(), tailwindcss(), mode === 'store' && storeHtml],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  base: './',
  define: {
    __EMPIRE_LOADING_ASSET_VERSION__: JSON.stringify(loadingVersion()),
    __EMPIRE_BASE_ASSET_VERSION__: JSON.stringify(empireBaseVersion()),
    __EMPIRE_V4_ASSET_VERSION__: JSON.stringify(empireV4Version()),
    __PAGE_BACKGROUND_ASSET_VERSION__: JSON.stringify(pageBackgroundVersion()),
  },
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
