/** Suara dibuat langsung oleh browser, tanpa berkas audio. Mati sampai pengunjung menyalakannya. */
export class Suara {
  private c: AudioContext | null = null;
  private keluar!: GainNode; private derau!: AudioBuffer;
  private ruang!: GainNode; private angin!: GainNode; private saring!: BiquadFilterNode; private hujan!: GainNode; private dengung!: GainNode;
  private detik = -1;
  nyala = false;

  private siapkan() {
    const c = (this.c = new AudioContext());
    const rem = c.createDynamicsCompressor();
    this.keluar = c.createGain(); this.keluar.gain.value = 0; this.keluar.connect(rem).connect(c.destination);
    this.derau = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = this.derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const alir = (tipe: BiquadFilterType, f: number, q: number) => {
      const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
      s.buffer = this.derau; s.loop = true; b.type = tipe; b.frequency.value = f; b.Q.value = q; g.gain.value = 0;
      s.connect(b).connect(g).connect(this.keluar); s.start();
      return { b, g };
    };
    this.ruang = alir('lowpass', 190, 0.4).g; // dengung kipas
    const a = alir('bandpass', 700, 0.7); this.angin = a.g; this.saring = a.b;
    this.hujan = alir('highpass', 2400, 0.3).g;
    const o = c.createOscillator(), f = c.createBiquadFilter(); this.dengung = c.createGain(); this.dengung.gain.value = 0;
    o.type = 'sawtooth'; o.frequency.value = 50; f.type = 'lowpass'; f.frequency.value = 210; o.connect(f).connect(this.dengung).connect(this.keluar); o.start(); // dengung papan neon
  }
  ubah(b: boolean) {
    if (b && !this.c) this.siapkan();
    if (!this.c) return;
    this.nyala = b;
    void this.c.resume();
    this.keluar.gain.setTargetAtTime(b ? 0.8 : 0, this.c.currentTime, 0.08);
    if (b) this.radio();
  }
  private letup(f: number, q: number, lama: number, kuat: number, tunda = 0, tipe: BiquadFilterType = 'bandpass') {
    if (!this.nyala || !this.c) return;
    const c = this.c, t = c.currentTime + tunda, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.derau; b.type = tipe; b.frequency.value = f; b.Q.value = q;
    g.gain.setValueAtTime(kuat, t); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    s.connect(b).connect(g).connect(this.keluar); s.start(t, Math.random()); s.stop(t + lama + 0.02);
  }
  private nada(f0: number, f1: number, lama: number, kuat: number, tunda = 0) {
    if (!this.nyala || !this.c) return;
    const c = this.c, t = c.currentTime + tunda, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + lama);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(kuat, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + lama);
    o.connect(g).connect(this.keluar); o.start(t); o.stop(t + lama + 0.02);
  }
  /** radio komunikasi: kresek, lalu nada pendek */
  radio() { this.letup(1700, 1.2, 0.16, 0.6); this.nada(1150, 1150, 0.09, 0.07, 0.17); }
  lampu() { this.letup(3200, 2, 0.03, 0.5); this.letup(1800, 2, 0.04, 0.4, 0.07); }
  detak() { this.letup(3600, 5, 0.018, 0.35); }
  pindah() { this.nada(130, 52, 0.16, 0.32); }
  sapa() { [523, 659, 784].forEach((f, i) => this.nada(f, f, 0.5, 0.07, i * 0.09)); }
  /** dipanggil tiap bingkai: seberapa di dalam ruangan, seberapa cepat partikel bergerak, seberapa dekat dengan jam */
  langkah(ruang: number, laju: number, dekatJam: number, kota: number) {
    if (!this.nyala || !this.c) return;
    const t = this.c.currentTime;
    this.ruang.gain.setTargetAtTime(ruang * 0.5, t, 0.3);
    this.hujan.gain.setTargetAtTime(kota * 0.07, t, 0.4); this.dengung.gain.setTargetAtTime(kota * 0.05, t, 0.4);
    this.angin.gain.setTargetAtTime(Math.min(0.2, laju * 0.12), t, 0.09);
    this.saring.frequency.setTargetAtTime(420 + Math.min(1, laju) * 1900, t, 0.12);
    const s = new Date().getSeconds();
    if (s !== this.detik) { this.detik = s; if (dekatJam > 0.02) this.letup(4200, 6, 0.025, 0.5 * dekatJam); }
  }
}
