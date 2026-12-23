/* Semua citra medis di situs ini digambar prosedural. Tidak ada gambar pasien. */

type Ctx = CanvasRenderingContext2D;

/* ---------- derau ---------- */
function hash(x: number, y: number, s: number) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const f = x - xi, g = y - yi;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, s = 0) {
  return noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 7) * 0.3 + noise(x * 4.3, y * 4.3, s + 13) * 0.15;
}
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function kanvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: false })!];
}

/* ---------- irisan otak ---------- */
export type Level = 'BGL' | 'SGL';
export interface OpsiOtak { tengkorak?: boolean; tumor?: [number, number, number] | null; seed?: number; mri?: boolean }

const cacheOtak = new Map<string, HTMLCanvasElement>();

/** Bidang 240x280. Garis tengah di x=120, frontal di atas. */
export function otak(level: Level, o: OpsiOtak = {}, skala = 2): HTMLCanvasElement {
  const key = level + JSON.stringify(o) + skala;
  const ada = cacheOtak.get(key);
  if (ada) return ada;
  const W = 240 * skala, H = 280 * skala;
  const [c, ctx] = kanvas(W, H);
  const im = ctx.createImageData(W, H);
  const seed = o.seed ?? 3;
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const x = (px / skala - 120) / 100, y = (py / skala - 140) / 124;
      const ax = Math.abs(x);
      const w = 0.86 + 0.1 * smooth(-0.9, 0.5, y) - 0.05 * smooth(0.45, 1, y);
      const r = Math.hypot(x / w, y);
      const wob = (fbm(x * 5 + 9, y * 5, seed) - 0.5) * 0.06;
      const d = r + wob;
      let v = 0;
      if (d < 0.93) {
        const asym = noise(x * 3 + 40, y * 3, seed) * 0.05;
        v = 0.47 + (fbm(x * 9, y * 9, seed + 1) - 0.5) * 0.16 + asym;
        // materi putih sedikit lebih gelap (CT) atau terang (MRI T1)
        const wm = smooth(0.8, 0.5, d + (fbm(x * 7, y * 7, seed + 2) - 0.5) * 0.35);
        v += wm * (o.mri ? 0.14 : -0.055);
        // sulkus
        const sul = Math.abs(noise(x * 8.5, y * 8.5, seed + 4) - 0.5);
        v -= smooth(0.055, 0, sul) * smooth(0.55, 0.88, d) * (o.mri ? 0.36 : 0.26);
        // fisura interhemisfer
        const gap = smooth(0.022, 0.004, ax) * (smooth(-0.42, -0.62, y) + smooth(0.42, 0.62, y));
        v -= gap * 0.2;
        // ventrikel
        let ven: number;
        if (level === 'BGL') {
          const f1 = Math.hypot((ax - 0.085 - (y + 0.34) * -0.12) / 0.055, (y + 0.3) / 0.15);
          const f2 = Math.hypot((ax - 0.2 - (y - 0.3) * 0.35) / 0.07, (y - 0.32) / 0.17);
          const f3 = Math.hypot(x / 0.022, (y - 0.02) / 0.13);
          ven = Math.min(f1, f2, f3);
          const syl = Math.hypot((ax - 0.62) / 0.13, (y + 0.02 - (ax - 0.62) * 0.4) / 0.028);
          v -= smooth(1.2, 0.7, syl) * 0.2;
        } else {
          ven = Math.hypot((ax - 0.13 - Math.pow(Math.abs(y), 2) * 0.18) / 0.075, (y - 0.03) / 0.4);
        }
        v -= smooth(1.15, 0.85, ven) * (o.mri ? 0.42 : 0.34);
        if (o.tumor) {
          const [tx, ty, tr] = o.tumor;
          const td = Math.hypot(x - tx, y - ty) / tr + (fbm(x * 12, y * 12, 90) - 0.5) * 0.5;
          v += smooth(1.05, 0.75, td) * 0.42 - smooth(0.6, 0.3, td) * 0.22;
          v -= smooth(1.7, 1.05, td) * (td > 1 ? 0.12 : 0);
        }
        v *= smooth(0.93, 0.915, d);
        v += (hash(px, py, seed) - 0.5) * 0.07;
      } else if (o.tengkorak) {
        const k = Math.hypot(x / (w + 0.02), y);
        if (k > 0.95 && k < 1.0) v = o.mri ? 0.1 : 0.95;
        if (k >= 1.0 && k < 1.055) v = o.mri ? 0.75 : 0.3;
      }
      v = clamp(v);
      const i = (py * W + px) * 4;
      im.data[i] = v * 238;
      im.data[i + 1] = v * 246;
      im.data[i + 2] = v * 250;
      im.data[i + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  cacheOtak.set(key, c);
  return c;
}

/** Sepuluh regio ASPECTS untuk sisi kanan gambar; sisi lain dicerminkan pada x=120. */
export const REGIO: { k: string; level: Level; warna: string; d: string; tx: number; ty: number }[] = [
  { k: 'C', level: 'BGL', warna: '#5a62e8', d: 'M134 92c7-5 15-2 16 6s-3 16-9 17-10-6-11-12 0-8 4-11z', tx: 140, ty: 104 },
  { k: 'IC', level: 'BGL', warna: '#18a0a0', d: 'M151 101c3 6 0 13-5 19s-7 10-3 15l13 19-4 6-16-22c-5-7-3-14 2-20s7-10 8-16z', tx: 139, ty: 138 },
  { k: 'L', level: 'BGL', warna: '#2f9bf0', d: 'M155 101c10 6 15 17 14 29s-6 22-12 24l-13-21c-2-5 1-8 5-14s7-11 6-18z', tx: 157, ty: 131 },
  { k: 'I', level: 'BGL', warna: '#27c05a', d: 'M164 92c9 7 15 20 15 36s-6 29-13 33l-4-4c6-7 11-16 11-28s-5-25-13-33z', tx: 176, ty: 116 },
  { k: 'M1', level: 'BGL', warna: '#cfd6d4', d: 'M152 42c18 6 33 21 41 41l-22 11c-7-9-13-13-21-16-4-12-4-26 2-36z', tx: 171, ty: 68 },
  { k: 'M2', level: 'BGL', warna: '#ef4a35', d: 'M195 88c7 17 9 38 6 60l-26 2c5-8 8-16 8-26 0-9-2-18-7-26z', tx: 190, ty: 122 },
  { k: 'M3', level: 'BGL', warna: '#f0cb2e', d: 'M200 153c-4 21-13 39-27 54l-16-16c5-11 9-20 13-36z', tx: 181, ty: 177 },
  { k: 'M4', level: 'SGL', warna: '#cfd6d4', d: 'M147 36c22 7 38 23 47 46l-34 14c-5-10-13-16-19-19-3-15-1-30 6-41z', tx: 167, ty: 68 },
  { k: 'M5', level: 'SGL', warna: '#ef4a35', d: 'M196 87c7 19 8 41 4 62l-38 2c4-17 4-34-1-50z', tx: 181, ty: 121 },
  { k: 'M6', level: 'SGL', warna: '#f0cb2e', d: 'M199 154c-5 24-17 44-35 59l-17-31c6-8 11-17 14-27z', tx: 173, ty: 184 },
];

const pathCache = new Map<string, Path2D>();
const P2 = (d: string) => {
  let p = pathCache.get(d);
  if (!p) pathCache.set(d, (p = new Path2D(d)));
  return p;
};

export function gambarRegio(ctx: Ctx, level: Level, kena: Set<string>, sisi: 'kiri' | 'kanan', alfa = 0.34) {
  for (const s of ['kanan', 'kiri'] as const) {
    ctx.save();
    // konvensi radiologi: sisi kanan pasien ada di kiri gambar
    if (s === 'kanan') { ctx.translate(240, 0); ctx.scale(-1, 1); }
    for (const r of REGIO) {
      if (r.level !== level) continue;
      const on = s === sisi && kena.has(r.k);
      ctx.globalAlpha = on ? 0.85 : alfa;
      ctx.fillStyle = r.warna;
      ctx.fill(P2(r.d));
      if (on) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        ctx.stroke(P2(r.d));
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ---------- rontgen kepala dari samping ---------- */
type V = [number, number];
function seg(px: number, py: number, a: V, b: V) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy || 1));
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
}
function garis(px: number, py: number, pts: V[]) {
  let m = 1e9;
  for (let i = 1; i < pts.length; i++) m = Math.min(m, seg(px, py, pts[i - 1], pts[i]));
  return m;
}
/** panjang lintasan sinar lewat tabung padat berjari-jari r */
const batang = (d: number, r: number) => (d < r ? Math.sqrt(r * r - d * d) / r : 0);

function kurva(pts: V[], n = 8): V[] {
  const out: V[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2
        + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)) as V);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const PROFIL: V[] = [
  [70, 8], [79, 18], [84, 30], [86, 41], [85, 47], [88, 53], [95, 61], [94, 65], [88, 67], [90, 71], [90.5, 74],
  [87.5, 76], [90, 79], [88.5, 83], [86, 85], [88, 90], [86, 96], [79, 99.5], [68, 101], [61, 105], [59, 114], [60, 126],
];
const LEHER: V[] = [[20, 126], [21, 104], [17, 90], [9, 74], [3, 56], [3, 36], [12, 17], [30, 4], [52, 1], [70, 8]];

export const TITIK: Record<string, V> = {
  Nasion: [82, 46.5], Sella: [51, 52], Orbitale: [74, 59], Porion: [37.5, 57.5], 'A-point': [83, 70.5],
  'B-point': [80.5, 86], Pogonion: [82.5, 92], Menton: [78.5, 96], Gonion: [49.5, 86.5], 'Anterior Nasal Spine': [86, 66],
};
/** 1 satuan gambar setara 2 mm pada kepala sungguhan (kira-kira) */
export const MM = 2;

/** Rontgen kepala yang sudah jadi. Menghitungnya langsung di browser makan waktu empat detik. */
let foto: HTMLImageElement | null = null;
export const kepala = {
  lebar: 600, tinggi: 744,
  /** baru diunduh saat pertama kali dipakai */
  get gambar() { if (!foto) { foto = new Image(); foto.src = `${import.meta.env.BASE_URL}ruang/sefalo.webp`; } return foto; },
  get siap(): Promise<void> { return this.gambar.decode().catch(() => {}); },
};

/** Pembuat ruang/sefalo.webp. Tidak ikut ke situs karena tidak dipanggil di mana pun. */
export function lukisKepala(): HTMLCanvasElement {
  const S = 6, W = 100 * S, H = 124 * S;
  const [c, ctx] = kanvas(W, H);

  // siluet jaringan lunak
  const [, mc] = kanvas(W, H);
  mc.scale(S, S);
  mc.beginPath();
  [...kurva(PROFIL), ...kurva(LEHER)].forEach(([x, y], i) => (i ? mc.lineTo(x, y) : mc.moveTo(x, y)));
  mc.fill();
  const md = mc.getImageData(0, 0, W, H).data;

  const dasar = kurva([[82, 46], [74, 46], [64, 46.5], [56, 47.5], [53.5, 49], [53.8, 52.5], [51, 54.6], [48, 53], [47.5, 49.5], [45.5, 54], [42, 63], [39.5, 70]]);
  const ramus = kurva([[42.5, 60], [45, 68], [47, 77], [51, 84], [60, 89], [70, 92.5], [78, 93]]);
  const ramus2 = kurva([[54, 64], [54, 72], [56, 80], [64, 85], [74, 87], [79, 87]]);
  const palatum = kurva([[62, 67.5], [70, 67], [79, 66.6], [86, 66]]);
  const zigoma = kurva([[74, 59.5], [70, 62], [66, 60], [58, 59], [48, 58.5]]);
  const hidung = kurva([[82, 46], [85, 50], [88, 55.5]]);
  const ruas: [V, number][] = [[[36, 73], -0.05], [[37.5, 82], 0], [[39.5, 91], 0.06], [[41, 100], 0.08], [[42, 109], 0.08], [[43, 118], 0.08]];

  const im = ctx.createImageData(W, H);
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const x = i / S, y = j / S;
      let d = md[(j * W + i) * 4 + 3] > 127 ? 0.2 : 0;
      const soft = d;
      // tempurung: selisih dua elipsoid
      const rot = 0.12, cx = x - 43.5, cy = y - 36;
      const ex = cx * Math.cos(rot) + cy * Math.sin(rot), ey = -cx * Math.sin(rot) + cy * Math.cos(rot);
      const o1 = 1 - (ex / 39.5) ** 2 - (ey / 32.5) ** 2;
      const thick = 2.1 + 0.9 * smooth(10, -35, ex);
      const o2 = 1 - (ex / (39.5 - thick)) ** 2 - (ey / (32.5 - thick)) ** 2;
      if (o1 > 0) d += (Math.sqrt(o1) - Math.sqrt(Math.max(0, o2))) * 2.7 * (y > 56 ? smooth(72, 56, y) : 1);
      d += batang(garis(x, y, dasar), 1.3) * 0.62;
      d += batang(Math.hypot((x - 38) / 1.25, y - 62), 8) * 0.75;
      d -= batang(Math.hypot(x - 37.5, y - 59.5), 1.9) * 0.5;
      const mand = garis(x, y, ramus);
      d += batang(mand, 5.2) * 0.4 + batang(Math.abs(mand - 4.3), 1.1) * 0.34;
      d += batang(garis(x, y, ramus2), 4) * 0.26;
      d += batang(garis(x, y, palatum), 1.3) * 0.5;
      d += batang(garis(x, y, zigoma), 1.5) * 0.3;
      d += batang(garis(x, y, hidung), 1.1) * 0.35;
      // rahang atas & sinus maksila
      d += batang(seg(x, y, [66, 70.5], [82, 70]), 3.6) * 0.38;
      d -= batang(Math.hypot((x - 71) / 1.35, y - 62), 4.6) * 0.14;
      // orbita
      const or = Math.hypot((x - 75.5) / 1.1, y - 51.5);
      d += batang(Math.abs(or - 7), 1.1) * (x < 80 ? 0.34 : 0.1);
      d -= batang(or, 6) * 0.05;
      // gigi
      for (let g = 0; g < 7; g++) {
        const gx = 65 + g * 2.95 + (g > 4 ? 0.4 : 0), wg = g < 3 ? 1.6 : g < 5 ? 1.25 : 1.05;
        const mir = g > 4 ? 1.4 : 0;
        d += batang(seg(x, y, [gx - mir, 69.5], [gx + mir, 75.4]), wg) * 0.52;
        d += batang(seg(x, y, [gx - mir * 0.8, 83.5], [gx + mir * 0.6, 77.6]), wg) * 0.52;
      }
      // ruas leher
      for (const [[vx, vy], a] of ruas) {
        const qx = (x - vx) * Math.cos(a) + (y - vy) * Math.sin(a), qy = -(x - vx) * Math.sin(a) + (y - vy) * Math.cos(a);
        const b = Math.max(Math.abs(qx) - 6, Math.abs(qy) - 3.4);
        d += smooth(0.7, -0.5, b) * 0.3 + batang(Math.abs(b), 0.7) * 0.2;
        const sp = seg(qx, qy, [-7, 0.5], [-16, 3.5]);
        d += batang(sp, 2) * 0.22;
      }
      // jalan napas
      d -= batang(seg(x, y, [59, 72], [54, 108]), 3.2) * 0.12 * (soft ? 1 : 0);
      d *= 0.9 + fbm(x * 0.35, y * 0.35, 5) * 0.2;
      const v = clamp(1 - Math.exp(-Math.max(0, d) * 1.35)) + (hash(i, j, 2) - 0.5) * 0.035;
      const k = (j * W + i) * 4;
      im.data[k] = 6 + v * 206;
      im.data[k + 1] = 14 + v * 222;
      im.data[k + 2] = 24 + v * 226;
      im.data[k + 3] = 255;
    }
  }
  ctx.putImageData(im, 0, 0);
  ctx.fillStyle = 'rgba(222,238,244,.8)';
  ctx.font = `700 ${5 * S}px "Atkinson Hyperlegible Next Variable", sans-serif`;
  ctx.fillText('R', 5 * S, 121 * S);
  return c;
}

/* ---------- angka tujuh ruas untuk jam ---------- */
const RUAS7: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
};
export function digit(ctx: Ctx, ch: string, x: number, y: number, w: number, h: number, on: string, off: string) {
  const t = w * 0.17, g = t * 0.16, m = h / 2;
  const hz = (yy: number): number[][] => [[g + t / 2, yy], [t + g, yy - t / 2], [w - t - g, yy - t / 2], [w - g - t / 2, yy], [w - t - g, yy + t / 2], [t + g, yy + t / 2]];
  const vt = (xx: number, a: number, b: number): number[][] => [[xx, a + g + t / 2], [xx + t / 2, a + t + g], [xx + t / 2, b - t - g], [xx, b - g - t / 2], [xx - t / 2, b - t - g], [xx - t / 2, a + t + g]];
  const s: Record<string, number[][]> = {
    a: hz(t / 2), g: hz(m), d: hz(h - t / 2),
    f: vt(t / 2, 0, m), b: vt(w - t / 2, 0, m), e: vt(t / 2, m, h), c: vt(w - t / 2, m, h),
  };
  for (const k in s) {
    ctx.fillStyle = RUAS7[ch]?.includes(k) ? on : off;
    ctx.beginPath();
    s[k].forEach(([a, b], i) => (i ? ctx.lineTo(x + a - (b - m) * 0.08, y + b) : ctx.moveTo(x + a - (b - m) * 0.08, y + b)));
    ctx.fill();
  }
}
