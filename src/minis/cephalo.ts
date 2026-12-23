import type { Mini } from '.';
import { h, s } from '../dom';
import { kepala, MM, TITIK } from '../gambar';

const SOAL: [string, string][] = [
  ['Menton', 'the lowest point of the chin'],
  ['Nasion', 'where the forehead meets the nose bone'],
  ['Gonion', 'the corner of the lower jaw'],
  ['Orbitale', 'the lower edge of the eye socket'],
  ['Sella', 'the small dip in the base of the skull'],
];

export const cephalo: Mini = (w) => {
  let i = 0, jawab = false;
  const galat: number[] = [];
  const soal = h('p', { class: 'ajak', 'aria-live': 'polite' });
  const c = h('img', { src: kepala.gambar.src, width: kepala.lebar, height: kepala.tinggi, alt: '', draggable: 'false' });
  const svg = s('svg', { viewBox: '0 0 100 124' });
  const foto = h('div', { class: 'foto-kepala' }, c, svg);
  const lanjut = h('button', { type: 'button', class: 'utama', onclick: () => { i++; i < SOAL.length ? tanya() : selesai(); } });
  const hasil = h('p', { class: 'hasil', 'aria-live': 'polite' });

  const tanya = () => {
    jawab = false;
    svg.replaceChildren();
    const [n, d] = SOAL[i];
    soal.replaceChildren('Tap the ', h('strong', {}, n), `, ${d}.`);
    hasil.textContent = `Point ${i + 1} of ${SOAL.length}`;
    lanjut.hidden = true;
  };
  const selesai = () => {
    svg.replaceChildren();
    for (const [n, [x, y]] of Object.entries(TITIK)) {
      svg.append(s('circle', { cx: x, cy: y, r: 1.3, class: 'benar' }), s('text', { x: x - 2.4, y: y + 1.2, class: 'titik-nama' }, n));
    }
    const r = galat.reduce((a, b) => a + b, 0) / galat.length;
    soal.textContent = `On average you were off by ${r.toFixed(1)} mm.`;
    hasil.textContent = 'Orthodontists do this by hand, point by point, on every image. That’s the part the AI helps with.';
    lanjut.hidden = false;
    lanjut.textContent = 'Try again';
    i = -1; galat.length = 0; jawab = true;
  };
  svg.addEventListener('click', (e) => {
    if (jawab) return;
    jawab = true;
    const b = svg.getBoundingClientRect();
    const x = (((e as MouseEvent).clientX - b.left) / b.width) * 100, y = (((e as MouseEvent).clientY - b.top) / b.height) * 124;
    const [n] = SOAL[i], [bx, by] = TITIK[n];
    const mm = Math.hypot(x - bx, y - by) * MM;
    galat.push(mm);
    svg.append(
      s('line', { x1: x, y1: y, x2: bx, y2: by, class: 'jarak' }), s('circle', { cx: x, cy: y, r: 1.6, class: 'tebak' }),
      s('circle', { cx: bx, cy: by, r: 1.6, class: 'benar' }), s('text', { x: bx - 3, y: by + 1.2, class: 'titik-nama' }, n),
    );
    const t = mm.toFixed(1);
    hasil.textContent = (mm < 4 ? `Spot on, only ${t} mm away.` : `Off by ${t} mm.`);
    lanjut.hidden = false;
    lanjut.textContent = i === SOAL.length - 1 ? 'See result' : 'Next point';
    lanjut.focus({ preventScroll: true });
  });
  tanya();
  w.append(soal, foto, h('div', { class: 'baris' }, hasil, lanjut));
};
