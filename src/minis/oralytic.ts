import type { Mini } from '.';
import { tr, type T } from '../content';
import { h, s } from '../dom';

interface Temuan { gigi: number; atas: boolean; nama: T; yakin: number; warna: string }
const TEMUAN: Temuan[] = [
  { gigi: 2, atas: true, nama: { id: 'Gigi berlubang di geraham', en: 'Cavity in a molar' }, yakin: 91, warna: '#7a3b22' },
  { gigi: 6, atas: true, nama: { id: 'Gusi meradang', en: 'Inflamed gums' }, yakin: 74, warna: '#d6303a' },
  { gigi: 9, atas: false, nama: { id: 'Penumpukan plak', en: 'Plaque build-up' }, yakin: 38, warna: '#8a5bb5' },
];

function lengkung(atas: boolean) {
  const out: { x: number; y: number; a: number; w: number; h: number }[] = [];
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * (0.03 + (i / 13) * 0.94);
    const x = 150 - Math.cos(a) * 112, y = atas ? 122 - Math.sin(a) * 92 : 152 + Math.sin(a) * 92;
    const d = Math.abs(i - 6.5);
    out.push({ x, y, a: ((atas ? a - Math.PI / 2 : Math.PI / 2 - a) * 180) / Math.PI, w: d > 4 ? 25 : d > 2 ? 19 : 18, h: d > 4 ? 25 : d > 2 ? 21 : 15 });
  }
  return out;
}

export const oralytic: Mini = (w, ruang) => {
  const status: (null | 'setuju' | 'koreksi')[] = TEMUAN.map(() => null);
  const svg = s('svg', { viewBox: '0 0 300 274', class: 'gigi', 'aria-hidden': 'true' });
  const tanda: SVGElement[] = [];
  svg.append(s('rect', { width: 300, height: 274, fill: '#5e1d22' }));
  for (const atas of [true, false]) {
    const L = lengkung(atas);
    svg.append(s('path', { d: L.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(''), class: 'gusi' }));
    L.forEach((p, i) => {
      svg.append(s('rect', { x: -p.w / 2, y: -p.h / 2, width: p.w, height: p.h, rx: 6, class: 'mahkota', transform: `translate(${p.x} ${p.y}) rotate(${p.a})` }));
      const k = TEMUAN.findIndex((t) => t.atas === atas && t.gigi === i);
      if (k >= 0) {
        svg.append(s('ellipse', { cx: p.x, cy: p.y + (k === 1 ? -11 : 0), rx: k === 1 ? 13 : 5.5, ry: k === 1 ? 4 : 4.5, fill: TEMUAN[k].warna, opacity: 0.85 }));
        const g = s('g', { class: 'kotak-temuan' }, s('rect', { x: p.x - 19, y: p.y - 19, width: 38, height: 38 }), s('text', { x: p.x - 15, y: p.y - 23 }, `${TEMUAN[k].yakin}%`));
        tanda[k] = g;
      }
    });
  }
  svg.append(...tanda);

  const daftar = h('ul', { class: 'temuan' });
  const kirim = h('button', { type: 'button', class: 'utama', onclick: () => {
    kirim.disabled = true;
    kirim.textContent = tr({ id: 'Terkirim. Semua temuan sudah diperiksa manusia.', en: 'Sent. Every finding was checked by a person.' });
    if (ruang) ruang.rahang = 1;
  } });
  const segar = () => {
    const sisa = status.filter((x) => !x).length;
    kirim.disabled = sisa > 0;
    kirim.textContent = sisa ? tr({ id: `Kirim laporan (${sisa} temuan belum diperiksa)`, en: `Send report (${sisa} left to review)` }) : tr({ id: 'Kirim laporan', en: 'Send report' });
  };
  TEMUAN.forEach((t, i) => {
    const pilih = (v: 'setuju' | 'koreksi') => {
      status[i] = v;
      li.dataset.status = v;
      bs.setAttribute('aria-pressed', String(v === 'setuju'));
      bk.setAttribute('aria-pressed', String(v === 'koreksi'));
      tanda[i].dataset.status = v;
      if (ruang) { ruang.rahang = 0; setTimeout(() => (ruang.rahang = 0.6), 130); }
      segar();
    };
    const bs = h('button', { type: 'button', 'aria-pressed': false, onclick: () => pilih('setuju') }, tr({ id: 'Setuju', en: 'Approve' }));
    const bk = h('button', { type: 'button', 'aria-pressed': false, onclick: () => pilih('koreksi') }, tr({ id: 'Bukan ini', en: 'Reject' }));
    const li = h('li', {},
      h('div', {}, h('strong', {}, tr(t.nama)), h('span', {}, tr({ id: `AI ${t.yakin}% yakin`, en: `AI is ${t.yakin}% sure` }) + (t.yakin < 50 ? tr({ id: ', perlu dicek langsung', en: ', needs a closer look' }) : ''))),
      h('div', { class: 'pilih' }, bs, bk));
    daftar.append(li);
  });
  segar();
  w.append(
    h('p', { class: 'ajak' }, tr({ id: 'AI menemukan tiga hal. Kamu tenaga kesehatannya, kamu yang memutuskan.', en: 'The AI found three things. You are the clinician, so you decide.' })),
    svg, daftar, kirim,
    h('p', { class: 'kecil' }, tr({ id: 'Temuan dan angkanya hanya contoh.', en: 'Findings and percentages are examples.' })),
  );
  return () => { if (ruang) ruang.rahang = 0.5; };
};
