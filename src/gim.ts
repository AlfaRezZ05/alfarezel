/* Versi kecil Neon Vortex. Satu kelas dipakai untuk panel (dimainkan) dan layar konsol 3D (demo otomatis). */
const W = 480, H = 308;
const CYAN = '#14f0ff', MAG = '#ff29c7', RED = '#ff3357', AMB = '#ffb81f', EM = '#24fa8f', VIO = '#b352ff';

interface Musuh { x: number; y: number; vx: number; vy: number; r: number; hp: number; jenis: 0 | 1 | 2; t: number }
interface Peluru { x: number; y: number; vx: number; vy: number; u: number }
interface Percik { x: number; y: number; vx: number; vy: number; u: number; c: string }

export class Gim {
  x = W / 2; y = H / 2; vx = 0; vy = 0; sudut = 0;
  nyawa = 3; skor = 0; combo = 1; comboT = 0; gelombang = 0; mati = false; kebal = 0; dash = 0;
  musuh: Musuh[] = []; peluru: Peluru[] = []; percik: Percik[] = [];
  private tembak = 0; private kisi = 0; private goyang = 0; private waktu = 0;
  arah = { x: 0, y: 0 };
  bidik: { x: number; y: number } | null = null;

  constructor(public otomatis = false) { this.lanjut(); }

  ulang() {
    Object.assign(this, { x: W / 2, y: H / 2, vx: 0, vy: 0, nyawa: 3, skor: 0, combo: 1, comboT: 0, gelombang: 0, mati: false, kebal: 1.5, dash: 0 });
    this.musuh = []; this.peluru = []; this.percik = [];
    this.lanjut();
  }

  private lanjut() {
    this.gelombang++;
    const n = 4 + this.gelombang * 2;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const jenis = (this.gelombang > 1 && i % 4 === 0 ? 1 : this.gelombang > 2 && i % 5 === 1 ? 2 : 0) as 0 | 1 | 2;
      this.musuh.push({ x: W / 2 + Math.cos(a) * (300 + i * 12), y: H / 2 + Math.sin(a) * (220 + i * 12), vx: 0, vy: 0, r: jenis === 1 ? 13 : 8, hp: jenis === 1 ? 3 : 1, jenis, t: Math.random() * 3 });
    }
  }

  lompat() {
    if (this.dash > 0 || this.mati) return;
    const a = this.arah.x || this.arah.y ? Math.atan2(this.arah.y, this.arah.x) : this.sudut;
    this.vx = Math.cos(a) * 620; this.vy = Math.sin(a) * 620;
    this.dash = 0.9; this.kebal = Math.max(this.kebal, 0.3); this.kisi = 1;
    this.ledak(this.x, this.y, CYAN, 12);
  }

  private ledak(x: number, y: number, c: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, s = 40 + Math.random() * 230;
      this.percik.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, u: 0.3 + Math.random() * 0.4, c });
    }
  }

  langkah(dt: number) {
    dt = Math.min(dt, 0.04);
    this.waktu += dt;
    this.kisi = Math.max(0, this.kisi - dt * 2);
    this.goyang = Math.max(0, this.goyang - dt * 3);
    for (const p of this.percik) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.u -= dt; }
    this.percik = this.percik.filter((p) => p.u > 0);
    if (this.mati) { if (this.otomatis) this.ulang(); return; }

    let dekat: Musuh | null = null, dd = 1e9;
    for (const m of this.musuh) { const d = Math.hypot(m.x - this.x, m.y - this.y); if (d < dd) { dd = d; dekat = m; } }

    if (this.otomatis) {
      this.arah.x = Math.cos(this.waktu * 0.9) * 0.8 + (dekat && dd < 90 ? (this.x - dekat.x) / dd : 0) + (W / 2 - this.x) / 200;
      this.arah.y = Math.sin(this.waktu * 1.25) * 0.8 + (dekat && dd < 90 ? (this.y - dekat.y) / dd : 0) + (H / 2 - this.y) / 130;
    }
    const l = Math.hypot(this.arah.x, this.arah.y) || 1, g = Math.min(1, l);
    this.vx += ((this.arah.x / l) * g * 190 - this.vx) * Math.min(1, dt * 9);
    this.vy += ((this.arah.y / l) * g * 190 - this.vy) * Math.min(1, dt * 9);
    this.x = Math.max(14, Math.min(W - 14, this.x + this.vx * dt));
    this.y = Math.max(14, Math.min(H - 14, this.y + this.vy * dt));
    this.kebal -= dt; this.dash -= dt;

    const target = this.bidik ?? dekat;
    if (target) this.sudut = Math.atan2(target.y - this.y, target.x - this.x);
    this.tembak -= dt;
    if (this.tembak <= 0 && target) {
      this.tembak = 0.13;
      this.peluru.push({ x: this.x + Math.cos(this.sudut) * 12, y: this.y + Math.sin(this.sudut) * 12, vx: Math.cos(this.sudut) * 520, vy: Math.sin(this.sudut) * 520, u: 0.9 });
    }
    for (const p of this.peluru) { p.x += p.vx * dt; p.y += p.vy * dt; p.u -= dt; }

    for (const m of this.musuh) {
      m.t += dt;
      const a = Math.atan2(this.y - m.y, this.x - m.x);
      const terjang = m.jenis === 2 && m.t % 3 > 2.4;
      const sp = m.jenis === 1 ? 42 : terjang ? 260 : 62 + this.gelombang * 4;
      m.vx += (Math.cos(a) * sp - m.vx) * dt * (terjang ? 2 : 3);
      m.vy += (Math.sin(a) * sp - m.vy) * dt * (terjang ? 2 : 3);
      m.x += m.vx * dt; m.y += m.vy * dt;
      for (const p of this.peluru) {
        if (p.u > 0 && Math.hypot(p.x - m.x, p.y - m.y) < m.r + 4) {
          p.u = 0; m.hp--;
          this.ledak(p.x, p.y, AMB, 3);
          if (m.hp <= 0) {
            this.skor += 10 * this.combo;
            this.combo = Math.min(12, this.combo + 1); this.comboT = 1.6;
            this.ledak(m.x, m.y, m.jenis === 1 ? VIO : m.jenis === 2 ? AMB : MAG, 16);
            this.kisi = Math.min(1, this.kisi + 0.3);
          }
        }
      }
      if (m.hp > 0 && this.kebal <= 0 && Math.hypot(m.x - this.x, m.y - this.y) < m.r + 7) {
        this.nyawa--; this.kebal = 1.6; this.combo = 1; this.goyang = 1; m.hp = 0;
        this.ledak(this.x, this.y, RED, 34);
        if (this.nyawa <= 0) this.mati = true;
      }
    }
    this.musuh = this.musuh.filter((m) => m.hp > 0);
    this.peluru = this.peluru.filter((p) => p.u > 0 && p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < H + 10);
    this.comboT -= dt;
    if (this.comboT <= 0) this.combo = 1;
    if (!this.musuh.length) this.lanjut();
  }

  gambar(ctx: CanvasRenderingContext2D, cw: number, ch: number) {
    ctx.setTransform(cw / W, 0, 0, ch / H, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#060811';
    ctx.fillRect(0, 0, W, H);
    if (this.goyang > 0) ctx.translate((Math.random() - 0.5) * 9 * this.goyang, (Math.random() - 0.5) * 9 * this.goyang);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 1;
    ctx.strokeStyle = `rgba(40,120,190,${0.2 + this.kisi * 0.3})`;
    const lengkung = (x: number, y: number): [number, number] => {
      const dx = x - this.x, dy = y - this.y, d = Math.hypot(dx, dy) + 1;
      const f = (14 + this.kisi * 26) * Math.exp(-d / 60);
      return [x + (dx / d) * f, y + (dy / d) * f];
    };
    ctx.beginPath();
    for (let gx = 0; gx <= W; gx += 30) for (let gy = 0; gy <= H; gy += 14) { const [a, b] = lengkung(gx, gy); gy ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }
    for (let gy = 4; gy <= H; gy += 30) for (let gx = 0; gx <= W; gx += 14) { const [a, b] = lengkung(gx, gy); gx ? ctx.lineTo(a, b) : ctx.moveTo(a, b); }
    ctx.stroke();

    const garis = (c: string, w: number, f: () => void) => {
      for (const [k, a] of [[3.6, 0.16], [2, 0.36], [1, 1]] as const) {
        ctx.globalAlpha = a; ctx.lineWidth = w * k; ctx.strokeStyle = c; ctx.beginPath(); f(); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    garis(MAG, 1.4, () => ctx.rect(4, 4, W - 8, H - 8));
    for (const p of this.percik) garis(p.c, 1.2, () => { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035); });
    for (const p of this.peluru) garis(CYAN, 1.7, () => { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.022, p.y - p.vy * 0.022); });
    for (const m of this.musuh) {
      const n = m.jenis === 1 ? 6 : m.jenis === 2 ? 3 : 4;
      const a0 = m.jenis === 2 ? Math.atan2(m.vy, m.vx) : m.t * 1.6;
      garis(m.jenis === 1 ? VIO : m.jenis === 2 ? AMB : MAG, 1.6, () => {
        for (let i = 0; i <= n; i++) {
          const a = a0 + (i / n) * 6.283, r = m.r * (m.jenis === 2 && i % 3 === 0 ? 1.5 : 1);
          i ? ctx.lineTo(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r) : ctx.moveTo(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r);
        }
      });
    }
    if (!this.mati && (this.kebal <= 0 || Math.floor(this.waktu * 16) % 2)) {
      const c = Math.cos(this.sudut), s = Math.sin(this.sudut);
      const P = (a: number, b: number) => [this.x + c * a - s * b, this.y + s * a + c * b] as const;
      garis(this.dash > 0.6 ? '#fff' : CYAN, 1.8, () => {
        ctx.moveTo(...P(13, 0)); ctx.lineTo(...P(-8, 9)); ctx.lineTo(...P(-3, 0)); ctx.lineTo(...P(-8, -9)); ctx.closePath();
      });
      garis(EM, 1.4, () => { ctx.moveTo(...P(-6, 0)); ctx.lineTo(...P(-12 - Math.random() * 8, 0)); });
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
}
export const GIM_W = W, GIM_H = H;
