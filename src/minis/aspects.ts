import type { Mini } from '.';
import { getLang, tr } from '../content';
import { h, s } from '../dom';
import { otak, REGIO, type Level } from '../gambar';

const NAMA: Record<string, [string, string]> = {
  C: ['Kaudatus', 'Caudate'], L: ['Lentiform', 'Lentiform'], IC: ['Kapsula interna', 'Internal capsule'], I: ['Insula', 'Insula'],
  M1: ['Korteks depan', 'Front cortex'], M2: ['Korteks samping', 'Side cortex'], M3: ['Korteks belakang', 'Back cortex'],
  M4: ['Di atas M1', 'Above M1'], M5: ['Di atas M2', 'Above M2'], M6: ['Di atas M3', 'Above M3'],
};

export const aspects: Mini = (w) => {
  const kena = new Set<string>(['M1', 'L', 'I']);
  let level: Level = 'BGL';
  const kotak = h('div', { class: 'ct' });
  const skor = h('output', { class: 'skor-angka' });
  const ket = h('p', { class: 'skor-ket', 'aria-live': 'polite' });
  const tombol = h('div', { class: 'pilih' });

  const nama = (k: string) => NAMA[k][getLang() === 'id' ? 0 : 1];
  const hitung = () => {
    const n = 10 - kena.size;
    skor.textContent = String(n);
    ket.textContent = tr(n >= 6
      ? { id: 'Kerusakan awal masih terbatas. Pasien mungkin cocok untuk terapi membuka sumbatan.', en: 'Early damage is still limited. The patient may be suitable for treatment that reopens the vessel.' }
      : { id: 'Kerusakan awal sudah luas. Dokter perlu menimbang ulang risiko terapi.', en: 'Early damage is already extensive. Doctors need to weigh the risks of treatment again.' });
  };
  const lukis = () => {
    kotak.replaceChildren();
    const im = otak(level);
    const c = h('canvas', { width: im.width, height: im.height });
    c.getContext('2d')!.drawImage(im, 0, 0);
    const svg = s('svg', { viewBox: '0 0 240 280' });
    const sisi = s('g', { transform: 'translate(240 0) scale(-1 1)' });
    const kunci: SVGElement[] = [];
    for (const r of REGIO.filter((q) => q.level === level)) {
      svg.append(s('path', { d: r.d, fill: r.warna, 'fill-opacity': 0.16 }));
      const p = s('path', {
        d: r.d, fill: r.warna, class: 'regio', tabindex: 0, role: 'button', 'aria-pressed': kena.has(r.k), 'aria-label': `${r.k}, ${nama(r.k)}`,
        onclick: () => ubah(r.k, p), onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ubah(r.k, p); } },
      });
      p.append(s('title', {}, `${r.k}: ${nama(r.k)}`));
      sisi.append(p);
      kunci.push(s('text', { x: 240 - r.tx, y: r.ty + 3, class: 'regio-nama' }, r.k));
    }
    svg.append(sisi, ...kunci);
    kotak.append(c, svg);
    tombol.replaceChildren(...(['BGL', 'SGL'] as const).map((l) => h('button', {
      type: 'button', 'aria-pressed': level === l, onclick: () => { level = l; lukis(); (tombol.children[l === 'BGL' ? 0 : 1] as HTMLElement).focus(); },
    }, tr(l === 'BGL' ? { id: 'Irisan bawah', en: 'Lower slice' } : { id: 'Irisan atas', en: 'Upper slice' }))));
  };
  const ubah = (k: string, p: SVGElement) => {
    kena.has(k) ? kena.delete(k) : kena.add(k);
    p.setAttribute('aria-pressed', String(kena.has(k)));
    hitung();
  };
  lukis(); hitung();
  w.append(
    h('p', { class: 'ajak' }, tr({ id: 'Ketuk wilayah yang rusak. Setiap wilayah mengurangi satu poin.', en: 'Tap the damaged regions. Each one takes off a point.' })),
    h('div', { class: 'dua' }, kotak, h('div', { class: 'skor' }, h('div', { class: 'skor-baris' }, skor, h('span', {}, '/10')), ket, tombol)),
    h('p', { class: 'kecil' }, tr({ id: 'Gambar otak ini digambar oleh kode, bukan milik pasien. Hanya untuk mencoba, bukan untuk diagnosis.', en: 'This brain is drawn by code, not taken from a patient. For trying out only, not for diagnosis.' })),
  );
};
