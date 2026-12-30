"""Draws the v25 backdrops: banknote-style engraved line-work (guilloche), one hue per tab.
Run: python3 scripts/make-v25-art.py <out-dir>  (writes SVG files; render them to webp with a browser)."""
import math, sys, os

W, H = 390, 844

def path(pts, close=False):
    d = 'M' + ' L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
    return d + (' Z' if close else '')

def rosette(cx, cy, R, amp, lobes, rings, twist, steps=420):
    out = []
    for i in range(rings):
        ph = i * twist
        r0 = R - i * 3.2
        pts = []
        for s in range(steps):
            t = 2 * math.pi * s / steps
            r = r0 + amp * math.sin(lobes * t + ph) + amp * 0.35 * math.sin((lobes * 2 + 1) * t - ph)
            pts.append((cx + r * math.cos(t), cy + r * math.sin(t)))
        out.append(path(pts, True))
    return out

def waves(y0, amp, period, lines, gap, phase, steps=150):
    out = []
    for i in range(lines):
        pts = []
        for s in range(steps + 1):
            x = -10 + (W + 20) * s / steps
            a = amp * (0.55 + 0.45 * math.sin(x / 130 + i * 0.21 + phase))
            y = y0 + i * gap + a * math.sin(x / period + i * phase * 0.16) + 9 * math.sin(x / 37 + i * 0.5)
            pts.append((x, y))
        out.append(path(pts))
    return out

def group(paths, color, width, opacity):
    body = ''.join(f'<path d="{p}"/>' for p in paths)
    return f'<g fill="none" stroke="{color}" stroke-width="{width}" opacity="{opacity}">{body}</g>'

# tab: (dark top, dark bottom, dark ink, light top, light bottom, light ink, lobes)
TABS = {
    'overview': ('#0a2338', '#040b17', '#57d6f5', '#e3f1f6', '#f2f6f9', '#0a7c98', 12),
    'wallets':  ('#09291f', '#04100c', '#52dca0', '#e3f2ea', '#f2f7f4', '#0b8a5c', 10),
    'goals':    ('#2a210c', '#0c0904', '#eccd6c', '#f7efd9', '#faf7ef', '#9a7110', 14),
    'ai':       ('#1d1338', '#090615', '#bb9aff', '#eee8fa', '#f6f4fb', '#7040c8', 9),
    'base':     ('#0c1c33', '#050d1b', '#d9bd72', '#eef1f5', '#f4f6f9', '#8a6a1c', 11),
}

def svg(top, bottom, ink, lobes, light):
    k = 1.0 if not light else 0.8
    big = rosette(318, 96, 172, 17, lobes, 15, math.pi / 7.5)
    core = rosette(318, 96, 74, 10, lobes + 5, 9, math.pi / 4.5, 300)
    low = waves(628, 30, 52, 17, 7.4, 1.1)
    low2 = waves(690, 24, 71, 13, 8.2, 2.7)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*3}" height="{H*3}">'
            f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="0.62" stop-color="{bottom}"/></linearGradient>'
            f'<radialGradient id="h" cx="0.82" cy="0.11" r="0.62"><stop offset="0" stop-color="{ink}" stop-opacity="{0.24 if not light else 0.16}"/><stop offset="1" stop-color="{ink}" stop-opacity="0"/></radialGradient></defs>'
            f'<rect width="{W}" height="{H}" fill="url(#g)"/><rect width="{W}" height="{H}" fill="url(#h)"/>'
            + group(big, ink, 0.45, 0.34 * k) + group(core, ink, 0.4, 0.42 * k)
            + group(low, ink, 0.45, 0.3 * k) + group(low2, ink, 0.4, 0.2 * k) + '</svg>')

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, (dt, db, di, lt, lb, li, lobes) in TABS.items():
        open(f'{out}/{name}.svg', 'w').write(svg(dt, db, di, lobes, False))
        open(f'{out}/{name}-light.svg', 'w').write(svg(lt, lb, li, lobes, True))
