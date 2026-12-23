"""Ubah foto radio menjadi gambar vektor siber: foto dipilah menjadi beberapa tingkat terang, tiap tingkat dijiplak
menjadi kurva, lalu diberi dua cahaya neon. Kacamata, strip, dan lampu radio digambar terpisah.
python foto/vektor.py"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
import potrace
A = Path(__file__).parent; K = A.parent / 'public' / 'foto'
SK = 0.62
im = Image.open(A / '3.jpg').convert('L'); W0, H0 = im.size
g = np.asarray(im.resize((int(W0 * SK), int(H0 * SK)), Image.LANCZOS)).astype(np.float32) / 255
# haluskan tanpa mengaburkan tepi
for _ in range(2): g = 0.5 * nd.median_filter(g, 5) + 0.5 * g
g = nd.gaussian_filter(g, 0.9)
wajah = np.zeros_like(g); yy, xx = np.mgrid[0:g.shape[0], 0:g.shape[1]] / SK
wajah = np.exp(-(((xx - 470) / 260) ** 2 + ((yy - 640) / 330) ** 2) ** 2)
g = np.clip(g * (1 + 0.55 * wajah), 0, 1)  # wajah sedikit diangkat supaya cirinya terbaca
TINGKAT = [0.045, 0.11, 0.2, 0.33, 0.5, 0.7, 0.86]

def jiplak(m, buang):
    h = m.shape[0]; d = []
    for c in potrace.Bitmap(~m).trace(turdsize=buang, alphamax=1.05, opttolerance=0.5):
        f = lambda p: f'{p.x / SK:.0f} {p.y / SK:.0f}'
        s = f'M{f(c.start_point)}'
        for q in c.segments:
            s += f'L{f(q.c)}L{f(q.end_point)}' if q.is_corner else f'C{f(q.c1)} {f(q.c2)} {f(q.end_point)}'
        d.append(s + 'Z')
    return ''.join(d)

# siluet utuh, termasuk rambut yang menyatu dengan latar, supaya gelombang di papan LED lewat di belakangnya
kecil = np.pad(g[::3, ::3] > 0.03, 40, mode='edge'); y, x = np.ogrid[-17:18, -17:18]; bulat = x * x + y * y <= 17 * 17
sil = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(kecil, iterations=1), bulat))[40:-40, 40:-40]
lab, n = nd.label(sil); sil = lab == 1 + np.argmax(nd.sum(sil, lab, range(1, n + 1)))
sil = nd.zoom(nd.gaussian_filter(sil.astype(np.float32), 1.2), (g.shape[0] / sil.shape[0], g.shape[1] / sil.shape[1]), order=1) > 0.5
siluet = jiplak(sil, 200)
# rambut belakang tidak terlihat di foto karena sehitam latarnya; lengkungnya diteruskan dari bagian yang terlihat
RAMBUT = 'M272 470C268 420 280 375 300 350C340 318 390 304 440 288C490 276 540 270 574 272C612 284 662 316 692 345C716 374 733 420 736 470C738 528 724 572 702 612L640 650L420 570L318 508Z'
TEPI = '<g fill="none" stroke-linecap="round"><path d="M640 306C682 332 716 372 730 430C742 490 732 546 708 592" stroke="#8a1822" stroke-width="7"/><path d="M664 330C694 354 712 390 719 432C724 470 720 506 710 540" stroke="#d32f22" stroke-width="3" stroke-opacity=".7"/></g>'
lapis = [jiplak(g > t, b) for t, b in zip(TINGKAT, [60, 40, 26, 20, 16, 14, 12])]
# (kiri, kanan): cahaya sian dari sisi radio, merah dari belakang
WARNA = [('#071a2e', '#1c0713'), ('#0a3557', '#4a0c1c'), ('#0b6a8c', '#8a1822'), ('#12a7bd', '#d32f22'), ('#6fe3dc', '#ff5a34'), ('#d6fff2', '#ffb27a'), ('#ffffff', '#fff0c9')]
grad = ''.join(f'<linearGradient id="g{i}" gradientUnits="userSpaceOnUse" x1="250" y1="700" x2="820" y2="900"><stop offset=".22" stop-color="{a}"/><stop offset=".78" stop-color="{b}"/></linearGradient>' for i, (a, b) in enumerate(WARNA))
badan = ''.join(f'<path fill="url(#g{i})" fill-rule="evenodd" d="{d}"/>' for i, d in enumerate(lapis))
KEPALA = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W0} {H0}" width="{W0}" height="{H0}">'
alat = '''<defs><linearGradient id="k" x1="0" x2="1"><stop offset="0" stop-color="#ff4326"/><stop offset=".55" stop-color="#ff7a2e"/><stop offset="1" stop-color="#b3150f"/></linearGradient></defs>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M312 566C360 552 470 548 560 566L664 606L668 654L560 652C480 660 400 662 336 652C316 640 308 600 312 566Z" fill="url(#k)" fill-opacity=".9" stroke="#ffd9b8" stroke-width="4"/>
<path d="M320 580C380 566 470 562 556 578" stroke="#fff4e0" stroke-width="5" stroke-opacity=".9"/>
<path d="M330 634C400 646 480 644 556 636" stroke="#5a0605" stroke-width="5"/>
<path d="M664 612L712 622M668 648L706 652" stroke="#ffd9b8" stroke-width="7"/>
<path d="M694 600C720 604 726 668 700 690C676 690 668 616 694 600Z" fill="#0a0f16" stroke="#46e6e0" stroke-width="5"/>
<path d="M702 690C706 742 690 770 668 800" stroke="#46e6e0" stroke-width="5"/>
<path d="M690 818C640 900 560 960 486 1046" stroke="#46e6e0" stroke-width="6"/>
<path d="M700 906C620 960 520 1050 470 1180C430 1290 372 1420 342 1476" stroke="#e8ff3a" stroke-width="7"/>
<path d="M896 1110C870 1200 760 1080 700 1092C650 1110 634 1180 640 1300C650 1420 700 1560 716 1700" stroke="#ff4326" stroke-width="5" stroke-opacity=".85"/>
<path d="M376 1332L596 1364L586 1590L472 1614L378 1548Z" stroke="#46e6e0" stroke-width="4" stroke-opacity=".8"/>
<path d="M248 1772L322 1766L300 1990L222 1996Z" fill="#46e6e0" fill-opacity=".35" stroke="#46e6e0" stroke-width="4"/>
<path d="M262 1800L306 1797M258 1826L302 1823M255 1852L284 1850" stroke="#e8ff3a" stroke-width="7"/>
</g>
<circle cx="248" cy="756" r="13" fill="#ff4326"/><rect x="246" y="1046" width="78" height="26" fill="#e8ff3a"/><rect x="246" y="1080" width="46" height="9" fill="#46e6e0"/>'''
(K / 'siber.svg').write_text(f'{KEPALA}<defs>{grad}</defs><path fill="#020509" d="{siluet}{RAMBUT}"/>{badan}{TEPI}</svg>', encoding='utf8')
(K / 'siber-alat.svg').write_text(f'{KEPALA}{alat}</svg>', encoding='utf8')
print([round(len(d) / 1024) for d in lapis], round((K / 'siber.svg').stat().st_size / 1024), 'KB')
