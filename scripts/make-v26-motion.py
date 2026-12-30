"""Moving backdrop layers (v26): the v25 engraving split into parts that turn and drift on their own.
Run: python3 scripts/make-v26-motion.py <out-dir>  (writes SVG; render to transparent webp at 2x)."""
import importlib.util, math, os, sys

spec = importlib.util.spec_from_file_location('v25', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'make-v25-art.py'))
v25 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v25)

TILE, WAVE_H = 560, 230

def tile_waves(y0, amp, k, lines, gap, phase, steps=220):
    """Every term repeats a whole number of times per tile, so the strip loops without a seam."""
    w = 2 * math.pi / TILE
    out = []
    for i in range(lines):
        pts = []
        for s in range(steps + 1):
            x = TILE * s / steps
            a = amp * (0.55 + 0.45 * math.sin(w * x + i * 0.21 + phase))
            pts.append((x, y0 + i * gap + a * math.sin(k * w * x + i * phase * 0.16) + 8 * math.sin(3 * w * x + i * 0.5)))
        out.append(v25.path(pts))
    return out

def wrap(w, h, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{body}</svg>'

if __name__ == '__main__':
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for name, (_, _, di, _, _, li, lobes) in v25.TABS.items():
        if name == 'base':
            continue
        for ink, tag, k in ((di, '', 1.0), (li, '-light', 0.85)):
            big = v25.group(v25.rosette(200, 200, 172, 17, lobes, 15, math.pi / 7.5), ink, 0.5, 0.42 * k)
            core = v25.group(v25.rosette(100, 100, 78, 10, lobes + 5, 9, math.pi / 4.5, 300), ink, 0.5, 0.5 * k)
            low = v25.group(tile_waves(50, 26, 2, 15, 7.6, 1.1), ink, 0.5, 0.36 * k)
            low += v25.group(tile_waves(96, 20, 3, 12, 8.2, 2.7), ink, 0.45, 0.24 * k)
            open(f'{out}/{name}-ring{tag}.svg', 'w').write(wrap(400, 400, big))
            open(f'{out}/{name}-core{tag}.svg', 'w').write(wrap(200, 200, core))
            open(f'{out}/{name}-wave{tag}.svg', 'w').write(wrap(TILE, WAVE_H, low))
