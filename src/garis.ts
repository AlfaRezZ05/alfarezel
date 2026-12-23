/** Satu garis yang tidak pernah putus: stetoskop, lalu gigi, lalu otak, lalu kapal Neon Vortex. */
const BENTUK = [
  'M30 10C20 8 19 20 21 32C24 46 34 52 41 52C48 52 58 46 61 32C63 20 62 8 52 10C62 8 63 20 61 32C58 46 48 52 41 52C41 78 48 91 62 91C77 91 80 80 80 68C70 67 70 51 80 51C90 51 90 67 80 68',
  'M50 22C42 14 22 12 20 32C19 46 28 52 30 66C32 82 34 92 40 92C47 92 44 66 50 66C56 66 53 92 60 92C66 92 68 82 70 66C72 52 81 46 80 32C78 12 58 14 50 22',
  'M50 10C74 6 88 28 86 52C84 78 68 94 50 90C32 94 16 78 14 52C12 28 26 6 50 10C46 20 54 28 50 36C40 30 28 34 28 44C28 54 42 50 44 58C46 68 32 66 34 76C38 82 46 78 50 72C54 78 62 82 66 76C68 66 54 68 56 58C58 50 72 54 72 44C72 34 60 30 50 36',
  'M88 50L16 16L34 50L16 84L88 50L34 50',
];
const N = 170;
const NS = 'http://www.w3.org/2000/svg';
export class Garis {
  private titik: Float32Array[];
  private p: SVGPathElement;
  private lama = '';
  constructor(svg: Element) {
    const ukur = document.createElementNS(NS, 'path');
    this.titik = BENTUK.map((d) => {
      ukur.setAttribute('d', d);
      const L = ukur.getTotalLength(), a = new Float32Array(N * 2);
      for (let i = 0; i < N; i++) { const q = ukur.getPointAtLength((L * i) / (N - 1)); a[i * 2] = q.x; a[i * 2 + 1] = q.y; }
      return a;
    });
    this.p = document.createElementNS(NS, 'path');
    this.p.setAttribute('pathLength', '1');
    svg.append(this.p);
  }
  /** bentuk 0..3, muncul 0..1 */
  gambar(bentuk: number, muncul: number, t: number) {
    const i = Math.min(2, Math.floor(bentuk)), f = bentuk - i, A = this.titik[i], Z = this.titik[i + 1];
    let d = '';
    for (let k = 0; k < N; k++) {
      // ujung depan garis berubah lebih dulu, sisanya mengalir mengikuti
      const u = Math.min(1, Math.max(0, f * 1.7 - (k / N) * 0.7)), e = u * u * (3 - 2 * u), l = Math.sin(e * Math.PI);
      const x = A[k * 2] + (Z[k * 2] - A[k * 2]) * e + l * Math.sin(k * 0.13 + t) * 9 + Math.sin(t * 1.3 + k * 0.09) * 0.45;
      const y = A[k * 2 + 1] + (Z[k * 2 + 1] - A[k * 2 + 1]) * e + l * Math.cos(k * 0.11 + t) * 9 + Math.cos(t * 1.1 + k * 0.07) * 0.45;
      d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    if (d !== this.lama) this.p.setAttribute('d', (this.lama = d));
    this.p.setAttribute('stroke-dasharray', `${muncul} 1`);
  }
}

/** Gambar gerak kecil di atas judul proyek. Digerakkan CSS saat adegannya aktif. */
const ulang = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
export const GERAK: Record<string, string> = {
  // sepuluh wilayah otak, tiga di antaranya rusak
  aspects: ulang(10, (i) => `<rect class="batang ${[1, 4, 5].includes(i) ? 'rusak' : ''}" style="--i:${i}" x="${i * 16}" y="4" width="10" height="48"/>`),
  // titik ukur yang disambung
  cephalo: `<path class="tarik" pathLength="1" d="M6 14L52 8L78 34L58 50L112 46L150 20"/>${[[6, 14], [52, 8], [78, 34], [58, 50], [112, 46], [150, 20]].map(([x, y], i) => `<circle class="titik" style="--i:${i}" cx="${x}" cy="${y}" r="4.5"/>`).join('')}`,
  // tingkat keyakinan AI pada tiga temuan
  oralytic: [150, 118, 62].map((w, i) => `<rect class="rel" x="0" y="${6 + i * 18}" width="156" height="8"/><rect class="isi ${i === 2 ? 'rusak' : ''}" style="--i:${i}" x="0" y="${6 + i * 18}" width="${w}" height="8"/>`).join(''),
  // kapal menembak musuh
  neon: `<path class="kapal" d="M4 14L40 28L4 42L12 28Z"/>${ulang(3, (i) => `<rect class="peluru" style="--i:${i}" x="46" y="26" width="12" height="4"/>`)}<path class="musuh" d="M138 12L152 20V36L138 44L124 36V20Z"/>`,
  // empat peran, satu per satu
  morgue: `<path class="rel-garis" d="M10 28H150"/><path class="tarik" pathLength="1" d="M10 28H150"/>${ulang(4, (i) => `<circle class="titik besar" style="--i:${i * 1.6}" cx="${10 + i * 46.6}" cy="28" r="9"/>`)}`,
  // foto tercecer yang akhirnya tersusun
  medidoc: ulang(8, (i) => `<rect class="foto ${i === 2 ? 'rusak' : ''}" style="--i:${i};--x:${[60, -30, 40, -70, 20, -50, 30, -60][i]}px;--y:${[-30, 24, -18, 30, 26, -34, 20, -22][i]}px;--r:${[40, -60, 80, -30, 55, -80, 35, -50][i]}deg" x="${(i % 4) * 30}" y="${i < 4 ? 2 : 30}" width="24" height="22"/>`),
};
