"""Builds the OS EMPIRE app icons: keeps the crown and frame of the old CE icons, draws chiselled gold "OS" letters.
Needs pillow, numpy, scipy and a bold serif font. Usage: python3 scripts/make-os-icons.py FONT.ttf
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage as nd

BRAND, ICONS, FONT = 'public/assets/brand/', 'public/icons/', sys.argv[1]
RAMP = [(0, '3a2006'), (.22, '7a4c12'), (.42, 'b98230'), (.6, 'dcae58'), (.78, 'f6dc98'), (.9, 'fff3cf'), (1, 'fffbe9')]


def letters(text, rim=14):
    font = ImageFont.truetype(FONT, 1400)
    m = Image.new('L', (12000, 1800))
    d = ImageDraw.Draw(m)
    d.text((200, 100), text, font=font, fill=255)
    x0, y0, x1, y1 = m.getbbox()
    a = np.asarray(m.crop((x0 - 20, y0 - 20, x1 + 20, y1 + 20))) / 255.0
    dist = nd.distance_transform_edt(a > .5)
    # A thin flat rim, then two facets meeting in a ridge, like the old monogram.
    h = nd.gaussian_filter(np.maximum(dist - rim, 0), 5)
    gy, gx = np.gradient(h)
    n = np.dstack([-gx, -gy, np.full_like(gx, .75)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    light = np.array([-.5, -.68, .54])
    v = np.clip(.5 + .5 * (n @ (light / np.linalg.norm(light))), 0, 1)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    v = np.clip(v * .92 + .07 * np.sin((xx * .6 + yy) / 170), 0, 1)
    v = np.where(dist < rim, .62 + .3 * (1 - yy / a.shape[0]), v)
    rgb = np.dstack([np.interp(v, [s for s, _ in RAMP], [int(c[i:i + 2], 16) for _, c in RAMP]) for i in (0, 2, 4)])
    return Image.fromarray(np.dstack([rgb, a * 255]).astype('uint8'), 'RGBA')


def build(src, box, cx, top, bottom, os_img):
    im = Image.open(BRAND + src).convert('RGB')
    px = im.load()
    x0, y0, x1, y1 = box
    for y in range(y0, y1):  # rebuild the plain backdrop behind the old letters, row by row
        a, b = px[x0, y], px[x1, y]
        for x in range(x0, x1):
            t = (x - x0) / (x1 - x0)
            px[x, y] = tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))
    h = bottom - top
    o = os_img.resize((round(os_img.width * h / os_img.height), h), Image.LANCZOS)
    at = (cx - o.width // 2, top)
    shadow = Image.new('RGBA', im.size)
    shadow.paste((0, 0, 0, 170), (at[0] + 3, top + 7), o.getchannel('A'))
    out = im.convert('RGBA')
    out.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(6)))
    out.alpha_composite(o, at)
    return out.convert('RGB')


os_img = letters('OS')
icon = build('ce-app-icon-512.png', (100, 210, 412, 424), 256, 216, 402, os_img)
for size in (512, 192, 180, 32):
    icon.resize((size, size), Image.LANCZOS).save(f'{BRAND}os-app-icon-{size}.png', optimize=True)
icon.crop((44, 48, 468, 464)).resize((192, 192), Image.LANCZOS).save(ICONS + 'os-mark-192.png', optimize=True)
build('ce-app-icon-maskable-512.png', (110, 214, 402, 412), 256, 222, 390, os_img).save(BRAND + 'os-app-icon-maskable-512.png', optimize=True)
build('ce-og-1200x630.png', (60, 226, 594, 336), 315, 248, 315, letters('OS EMPIRE', 40)).save(BRAND + 'os-og-1200x630.png', optimize=True)
