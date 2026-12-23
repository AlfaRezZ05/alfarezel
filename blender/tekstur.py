"""Ubah hasil bake PNG menjadi WebP 4096 dan 2048. python tekstur.py <folder_bake> <public/ruang>"""
import os
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1:3]
os.makedirs(dst, exist_ok=True)


def lebarkan(a, m, n):
    """Isi celah antar pulau UV dengan warna terdekat supaya tidak ada garis gelap saat diperkecil."""
    a, m = a.copy(), m.copy()
    for _ in range(n):
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            mm = np.roll(m, s, ax) & ~m
            a[mm] = np.roll(a, s, ax)[mm]
            m |= mm
    return a


for a in ("ruang", "benda"):
    mask = np.load(os.path.join(src, a + "_mask.npy"))
    for m in ("day", "night"):
        p = os.path.join(src, f"{a}_{m}.png")
        if not os.path.exists(p):
            continue
        im = Image.fromarray(lebarkan(np.asarray(Image.open(p).convert("RGB")), mask, 6))
        for tag, s in (("4", 4096), ("2", 2048)):
            im.resize((s, s), Image.LANCZOS).save(os.path.join(dst, f"{a}_{m}_{tag}.webp"),
                                                  quality=84 if tag == "4" else 82, method=4)
