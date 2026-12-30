// Nong Aom (น้องออม), the CE EMPIRE mascot: a small white elephant with the crown from the logo.
// Each moving part is its own <svg> so the browser can move it on the compositor without repainting.
// Run: node scripts/make-v26-mascot.mjs  -> writes src/components/mascotParts.js and the splash in index.html
import { readFileSync, writeFileSync } from 'node:fs';

const defs = (p) => ({
  skin: `<radialGradient id="${p}s" cx=".38" cy=".26" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#e6ecf7"/><stop offset="1" stop-color="#a9b8d6"/></radialGradient>`,
  gold: `<linearGradient id="${p}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b4"/><stop offset=".45" stop-color="#edc558"/><stop offset="1" stop-color="#b07d1c"/></linearGradient>`,
  rose: `<radialGradient id="${p}r" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffc9cf"/><stop offset="1" stop-color="#e79aac"/></radialGradient>`,
  navy: `<linearGradient id="${p}n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d63b4"/><stop offset="1" stop-color="#143163"/></linearGradient>`,
  trunk: `<linearGradient id="${p}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#e3eaf6"/><stop offset="1" stop-color="#a9b8d6"/></linearGradient>`,
});
const LINE = 'stroke="#7f91b8" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';

const parts = (p) => {
  const d = defs(p);
  const svg = (need, body) => `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>${need.map((k) => d[k]).join('')}</defs>${body}</svg>`;
  const ear = '<path d="M62 66C40 40 8 48 6 82c-2 32 20 58 46 52 12-3 18-14 18-28z"';
  const earIn = '<path d="M56 74C42 58 20 62 18 86c-1 22 13 38 30 35 9-2 13-10 13-20z"';
  return {
    earL: svg(['skin', 'rose'], `${ear} fill="url(#${p}s)" ${LINE}/>${earIn} fill="url(#${p}r)"/>`),
    earR: svg(['skin', 'rose'], `<g transform="matrix(-1 0 0 1 200 0)">${ear} fill="url(#${p}s)" ${LINE}/>${earIn} fill="url(#${p}r)"/></g>`),
    body: svg(['skin', 'navy', 'gold'], `<path d="M58 150c0-24 18-34 42-34s42 10 42 34c0 28-14 42-42 42s-42-14-42-42z" fill="url(#${p}s)" ${LINE}/><ellipse cx="74" cy="184" rx="20" ry="12" fill="url(#${p}s)" ${LINE}/><ellipse cx="126" cy="184" rx="20" ry="12" fill="url(#${p}s)" ${LINE}/><path d="M66 187h3M74 189h3M82 187h2M118 187h3M126 189h3M134 187h2" ${LINE} fill="none"/><path d="M60 138c14 14 66 14 80 0l2 11c-18 15-66 15-84 0z" fill="url(#${p}n)"/><path d="M60 138c14 14 66 14 80 0" fill="none" stroke="url(#${p}g)" stroke-width="3"/>`),
    head: svg(['skin', 'rose'], `<path d="M100 34c36 0 56 22 56 52 0 32-24 52-56 52S44 118 44 86c0-30 20-52 56-52z" fill="url(#${p}s)" ${LINE}/><ellipse cx="66" cy="107" rx="10" ry="6.5" fill="#f7a9b4" opacity=".75"/><ellipse cx="134" cy="107" rx="10" ry="6.5" fill="#f7a9b4" opacity=".75"/><path d="M68 72c4-4 9-5 13-3M119 69c4-2 9-1 13 3" fill="none" stroke="#7f91b8" stroke-width="3" stroke-linecap="round"/>`),
    eyes: svg([], '<ellipse cx="75" cy="90" rx="7.6" ry="9.6" fill="#13213f"/><ellipse cx="125" cy="90" rx="7.6" ry="9.6" fill="#13213f"/><circle cx="77.8" cy="86" r="3" fill="#fff"/><circle cx="127.8" cy="86" r="3" fill="#fff"/><circle cx="72.6" cy="94" r="1.5" fill="#8fc7ff"/><circle cx="122.6" cy="94" r="1.5" fill="#8fc7ff"/>'),
    lids: svg([], '<path d="M66 91c4 6 14 6 18 0M116 91c4 6 14 6 18 0" fill="none" stroke="#13213f" stroke-width="4" stroke-linecap="round"/>'),
    trunk: svg(['trunk', 'gold'], `<circle cx="146" cy="126" r="15" fill="url(#${p}g)" stroke="#8f6414" stroke-width="2"/><circle cx="146" cy="126" r="10" fill="none" stroke="#a87820" stroke-width="1.6"/><path d="M142 120v12M142 120h5a3 3 0 0 1 0 6h-5h6a3 3 0 0 1 0 6h-6M145.500 117v18" fill="none" stroke="#7c560f" stroke-width="2"/><path d="M86 98c0-7 6-11 14-11s14 4 14 11c0 14-3 24 0 32 2 6 8 7 11 3 2-3 1-7 4-9 5-3 11 1 11 8 0 13-11 22-24 21-18-1-27-14-29-30-1-9-1-17-1-25z" fill="url(#${p}t)" ${LINE}/><path d="M91 108c5 3 12 3 17 0M91 118c5 3 11 3 16 0M94 129c5 2 10 1 14-2" fill="none" stroke="#9aabcc" stroke-width="2" stroke-linecap="round"/>`),
    crown: svg(['gold'], `<path d="M70 42 64 12l20 14L100 4l16 22 20-14-6 30c-18 7-42 7-60 0z" fill="url(#${p}g)" stroke="#8f6414" stroke-width="2.2" stroke-linejoin="round"/><path d="M71 40c18 6 40 6 58 0" fill="none" stroke="#fff3c4" stroke-width="2"/><circle cx="100" cy="31" r="5" fill="#2fb7e6" stroke="#8f6414" stroke-width="1.500"/><circle cx="82" cy="33" r="3" fill="#e4506d"/><circle cx="118" cy="33" r="3" fill="#e4506d"/><circle cx="64" cy="11" r="4" fill="url(#${p}g)" stroke="#8f6414" stroke-width="1.500"/><circle cx="100" cy="5" r="4.500" fill="url(#${p}g)" stroke="#8f6414" stroke-width="1.500"/><circle cx="136" cy="11" r="4" fill="url(#${p}g)" stroke="#8f6414" stroke-width="1.500"/>`),
  };
};
const ORDER = ['earL', 'earR', 'body', 'head', 'eyes', 'lids', 'trunk', 'crown'];
const markup = (p, keys = ORDER) => { const all = parts(p); return keys.map((k) => `<i class="ms-${k}">${all[k]}</i>`).join(''); };

writeFileSync('src/components/mascotParts.js', `// Generated by scripts/make-v26-mascot.mjs. Do not edit by hand.\nexport const MASCOT_HTML = ${JSON.stringify(markup('m'))};\n`);

const ring = (R, amp, lobes, rings, twist, gap) => {
  let out = '';
  for (let i = 0; i < rings; i += 1) {
    const pts = [];
    for (let s = 0; s < 180; s += 1) {
      const t = (2 * Math.PI * s) / 180;
      const r = R - i * gap + amp * Math.sin(lobes * t + i * twist) + amp * 0.35 * Math.sin((lobes * 2 + 1) * t - i * twist);
      pts.push(`${(r * Math.cos(t)).toFixed(1)} ${(r * Math.sin(t)).toFixed(1)}`);
    }
    out += `<path d="M${pts.join('L')}Z"/>`;
  }
  return out;
};
const boot = `<!-- BOOT -->
    <div id="boot" role="status" aria-label="กำลังเปิดแอป">
      <div class="boot-seal">
        <svg class="boot-outer" viewBox="-130 -130 260 260" aria-hidden="true">${ring(116, 9, 12, 5, Math.PI / 2.5, 2.6)}</svg>
        <svg class="boot-inner" viewBox="-130 -130 260 260" aria-hidden="true">${ring(92, 6, 17, 3, Math.PI / 1.5, 2.6)}</svg>
        <span class="ms boot-ms" aria-hidden="true">${markup('b', ORDER.filter((k) => k !== 'lids'))}</span>
      </div>
      <p class="boot-name">CE EMPIRE</p>
      <p class="boot-sub">การเงินส่วนตัว</p>
      <span class="boot-bar" aria-hidden="true"><i></i></span>
    </div>
    <!-- /BOOT -->`;
const html = readFileSync('index.html', 'utf8');
writeFileSync('index.html', html.replace(/<!-- BOOT -->[\s\S]*?<!-- \/BOOT -->/, () => boot));
