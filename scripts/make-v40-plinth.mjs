// Renders public/assets/ui/v40/plinth.webp from src/lib/scene3d.js. Run: node scripts/make-v40-plinth.mjs
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const { chromium } = createRequire('/opt/node-tools/node_modules/')('playwright');
writeFileSync('plinth-shot.html', `<!doctype html><body style="margin:0;background:transparent"><canvas id="c" style="width:640px;height:420px;display:block"></canvas>
<script type="module">
import { mountScene } from '/src/lib/scene3d.js';
window.matchMedia = () => ({ matches: true });
mountScene(c, { variant: 'plinth', data: {} });
setTimeout(() => { window.shot = true; }, 1500);
</script>`);
const server = await createServer({ server: { port: 0 }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  await page.goto(`${server.resolvedUrls.local[0]}plinth-shot.html`);
  await page.waitForFunction(() => window.shot, null, { timeout: 60000 });
  await page.locator('#c').screenshot({ path: 'public/assets/ui/v40/plinth.png', omitBackground: true });
  // The browser writes PNG; the app ships WebP.
  execFileSync('python3', ['-I', '-c', "from PIL import Image; p='public/assets/ui/v40/plinth'; Image.open(p+'.png').save(p+'.webp', quality=90, method=6)"]);
  rmSync('public/assets/ui/v40/plinth.png');
} finally {
  await browser.close();
  await server.close();
  rmSync('plinth-shot.html');
}
