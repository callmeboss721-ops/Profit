"""Writes the boot splash into index.html between the BOOT markers. Run: python3 scripts/make-v25-splash.py"""
import math, re

def rosette(R, amp, lobes, rings, twist, steps):
    out = []
    for i in range(rings):
        ph, r0 = i * twist, R - i * 2.6
        pts = []
        for s in range(steps):
            t = 2 * math.pi * s / steps
            r = r0 + amp * math.sin(lobes * t + ph) + amp * 0.35 * math.sin((lobes * 2 + 1) * t - ph)
            pts.append(f'{r * math.cos(t):.1f} {r * math.sin(t):.1f}')
        out.append(f'<path pathLength="1" style="--i:{i}" d="M' + 'L'.join(pts) + 'Z"/>')
    return ''.join(out)

block = f'''<div id="boot" role="status" aria-label="กำลังเปิดแอป">
      <div class="boot-seal">
        <svg viewBox="-130 -130 260 260" aria-hidden="true">
          <g class="boot-outer">{rosette(116, 9, 12, 5, math.pi / 2.5, 180)}</g>
          <g class="boot-inner">{rosette(80, 6, 17, 3, math.pi / 1.5, 180)}</g>
        </svg>
        <span class="boot-mark"><img src="/assets/brand/ce-app-icon-192.png" alt="" width="112" height="112" /></span>
      </div>
      <p class="boot-name">CE EMPIRE</p>
      <p class="boot-sub">การเงินส่วนตัว</p>
      <span class="boot-bar" aria-hidden="true"><i></i></span>
    </div>'''

s = open('index.html').read()
s = re.sub(r'<!-- BOOT -->.*?<!-- /BOOT -->', lambda m: f'<!-- BOOT -->\n    {block}\n    <!-- /BOOT -->', s, flags=re.S)
open('index.html', 'w').write(s)
