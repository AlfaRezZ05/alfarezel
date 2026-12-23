import type { Mini } from '.';
import { h, s } from '../dom';
import { otak, REGIO, type Level } from '../gambar';

const NAMA: Record<string, string> = {
  C: 'Caudate', L: 'Lentiform', IC: 'Internal capsule', I: 'Insula', M1: 'Front cortex', M2: 'Side cortex', M3: 'Back cortex',
  M4: 'Above M1', M5: 'Above M2', M6: 'Above M3',
};

export const aspects: Mini = (w) => {
  const kena = new Set<string>(['M1', 'L', 'I']);
  let level: Level = 'BGL';
  const kotak = h('div', { class: 'ct' });
  const skor = h('output', { class: 'skor-angka' });
  const ket = h('p', { class: 'skor-ket', 'aria-live': 'polite' });
  const tombol = h('div', { class: 'pilih' });

  const nama = (k: string) => NAMA[k];
  const hitung = () => {
    const n = 10 - kena.size;
    skor.textContent = String(n);
    ket.textContent = (n >= 6
      ? 'The early damage is still limited. Treatment to reopen the vessel may be an option.'
      : 'There’s already a lot of early damage. The doctors would have to weigh the risks again.');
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
    }, (l === 'BGL' ? 'Lower slice' : 'Upper slice'))));
  };
  const ubah = (k: string, p: SVGElement) => {
    kena.has(k) ? kena.delete(k) : kena.add(k);
    p.setAttribute('aria-pressed', String(kena.has(k)));
    hitung();
  };
  lukis(); hitung();
  w.append(
    h('p', { class: 'ajak' }, 'Tap the damaged areas. Each one costs a point.'),
    h('div', { class: 'dua' }, kotak, h('div', { class: 'skor' }, h('div', { class: 'skor-baris' }, skor, h('span', {}, '/10')), ket, tombol)),
    h('p', { class: 'kecil' }, 'This brain is drawn in code, so it’s nobody’s scan.'),
  );
};
