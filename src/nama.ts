/** Nama selebar layar. Lebar tiap huruf mengikuti kursor, tetapi jumlahnya selalu pas satu layar. */
const LO = 62, MID = 100, HI = 125;
export class Nama {
  private el: HTMLElement[] = [];
  private m: number[][] = []; // lebar tiap huruf (em) pada 62, 100, 125
  private fs = 100; private W = 1; private x = 0.5; private tuju = 0.5; private kuat = 0;
  ada = false;
  constructor(private wadah: HTMLElement, teks: string, private tenang: boolean) {
    for (const c of teks) { const i = document.createElement('i'), b = document.createElement('b'); b.textContent = c; i.append(b); wadah.append(i); this.el.push(b); }
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.ada = true; this.tuju = e.clientX / innerWidth; } }, { passive: true });
    addEventListener('resize', () => this.ukur());
  }
  get huruf() { return this.el; }
  ukur() {
    const c = document.createElement('span');
    c.style.cssText = 'position:absolute;visibility:hidden;font-size:200px;line-height:1;white-space:pre';
    this.wadah.append(c);
    this.m = this.el.map((b) => [LO, MID, HI].map((w) => { c.textContent = b.textContent; c.style.fontVariationSettings = `'wdth' ${w}, 'wght' 850`; return c.getBoundingClientRect().width / 200; }));
    c.remove();
    this.W = this.wadah.clientWidth;
    this.fs = this.W / this.m.reduce((a, q) => a + this.lebar(q, innerWidth < 821 ? 80 : 88), 0);
    this.wadah.style.fontSize = `${this.fs}px`;
    this.langkah(0, 0);
  }
  private lebar(q: number[], w: number) { return w < MID ? q[0] + ((q[1] - q[0]) * (w - LO)) / (MID - LO) : q[1] + ((q[2] - q[1]) * (w - MID)) / (HI - MID); }
  langkah(t: number, dt: number) {
    if (!this.m.length) return;
    if (!this.ada) this.tuju = 0.5 + 0.5 * Math.sin(t * 0.8);
    this.x += (this.tuju - this.x) * (1 - Math.exp(-dt * 6));
    this.kuat += ((this.tenang ? 0 : 1) - this.kuat) * (1 - Math.exp(-dt * 1.5));
    const n = this.el.length, g = this.el.map((_, i) => Math.exp(-(((i + 0.5) / n - this.x) ** 2) / 0.03));
    let b = 88, w: number[] = [];
    for (let k = 0; k < 14; k++) {
      w = g.map((v) => Math.min(HI, Math.max(LO, b + v * 62 * this.kuat)));
      b += ((this.W / this.fs - w.reduce((a, v, i) => a + this.lebar(this.m[i], v), 0)) / n) * 90;
    }
    this.el.forEach((e, i) => { e.style.fontVariationSettings = `'wdth' ${w[i].toFixed(1)}, 'wght' 850`; });
  }
}
