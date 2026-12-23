"""Siapkan foto untuk web: potong latar, ubah ukuran. Wajah dan badan tidak diubah.
python foto/siapkan.py"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A = Path(__file__).parent; K = A.parent / 'public' / 'foto'

def almamater():
    c = np.asarray(Image.open(A / '2.webp').convert('RGB')).astype(np.float32)
    H, W, _ = c.shape
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); y /= H; x /= W
    F = np.stack([np.ones_like(x), x, y, x*x, y*y, x*y], -1)
    latar = (c.min(-1) > 185) & (c.max(-1) - c.min(-1) < 30)
    bg = np.stack([F @ np.linalg.lstsq(F[latar][::50], c[..., i][latar][::50], rcond=None)[0] for i in range(3)], -1)
    d = np.clip(bg - c, 0, None).max(-1)
    inti = nd.binary_fill_holes(nd.binary_opening(d > 48, iterations=1))
    lab, n = nd.label(inti); inti = lab == 1 + np.argmax(nd.sum(inti, lab, range(1, n + 1)))
    inti = nd.binary_fill_holes(np.pad(inti, ((0, 1), (0, 0)), constant_values=False))[:-1]
    dekat = nd.binary_dilation(inti, iterations=9)
    puncak = nd.maximum_filter(d, 15)
    a = np.clip((d - 9) / np.maximum(puncak * .82 - 9, 30), 0, 1) * dekat
    a = np.where(nd.binary_erosion(inti, iterations=3, border_value=1), 1, a)
    a = nd.gaussian_filter(a, .5)
    e = np.maximum(a, .08)[..., None]
    f = np.clip((c - (1 - a[..., None]) * bg) / e, 0, 255)
    im = Image.fromarray(np.dstack([f, a * 255]).round().astype(np.uint8), 'RGBA')
    im = im.crop((340, 470, 1120, 2000)); im.save(K / 'almamater.webp', quality=86, method=6)
    return im

def koko():
    im = Image.open(A / '1.webp').convert('RGBA'); r = np.asarray(im).astype(np.float32).copy()
    a = r[..., 3] / 255
    r[..., 3] = np.clip((nd.gaussian_filter(nd.minimum_filter(a, 5), .8) - .1) / .9, 0, 1) * 255
    im = Image.fromarray(r.astype(np.uint8), 'RGBA').crop((150, 130, 1240, 2000)).resize((875, 1500), Image.LANCZOS)
    im.save(K / 'koko.webp', quality=84, method=6); return im

a, k = almamater(), koko()
Image.open(A / '3.jpg').convert('RGB').save(K / 'panggung.webp', quality=82, method=6)
if __import__('sys').argv[1:]:
    p = Image.new('RGB', (1700, 1530), '#cf3a24'); p.paste('#1d7a6c', (400, 0, 1700, 1530)); p.paste(a, (0, 0), a); p.paste(k, (800, 30), k); p.save(__import__('sys').argv[1])
