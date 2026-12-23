import type { Mini } from '.';
import { h, s } from '../dom';
import { kanvas, otak } from '../gambar';
import { NAMA, SIMPUL, telusur } from '../pohon';

/* ---------- MediDoc ---------- */
const KASUS: { n: string; k: string; j: number; w: string }[] = [
  { n: 'Left knee wound', k: 'luka', j: 8, w: '#d98a77' },
  { n: 'Stitches check-up', k: 'luka', j: 5, w: '#b9776c' },
  { n: 'Arm rash', k: 'kulit', j: 3, w: '#d6b36a' },
  { n: 'Chest X-ray', k: 'radiologi', j: 2, w: '#8d93b8' },
  { n: 'Molar tooth', k: 'gigi', j: 4, w: '#7fa8a0' },
  { n: 'Mole on the back', k: 'kulit', j: 1, w: '#a98462' },
];
const KAT: Record<string, string> = {
  semua: 'All', luka: 'Wounds', kulit: 'Skin', radiologi: 'Radiology', gigi: 'Dental',
};
export const medidoc: Mini = (w) => {
  let pin = '';
  const titik = h('div', { class: 'pin-titik', 'aria-live': 'polite' });
  const kunci = h('div', { class: 'pin' });
  const lukisPin = () => {
    titik.replaceChildren(...[0, 1, 2, 3].map((i) => h('i', { class: i < pin.length ? 'isi' : '' })));
    titik.setAttribute('aria-label', `${pin.length}/4`);
  };
  const buka = () => {
    let kat = 'semua';
    const filter = h('div', { class: 'pilih' }), ul = h('ul', { class: 'kasus' });
    const isi = () => {
      filter.replaceChildren(...Object.entries(KAT).map(([k, t]) => h('button', { type: 'button', 'aria-pressed': k === kat, onclick: () => { kat = k; isi(); filter.querySelector<HTMLElement>('[aria-pressed=true]')?.focus(); } }, t)));
      ul.replaceChildren(...KASUS.filter((q) => kat === 'semua' || q.k === kat).map((q) => h('li', {}, h('i', { style: `background:${q.w}` }), h('strong', {}, q.n), h('span', {}, `${KAT[q.k]}, ${q.j} ${(q.j > 1 ? 'photos' : 'photo')}`))));
    };
    isi();
    w.replaceChildren(h('p', { class: 'ajak' }, 'You’re in. Filter by category if you like.'), filter, ul, h('p', { class: 'kecil' }, 'Made-up cases. No real patients in here.'));
    filter.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  };
  const tekan = (d: string) => {
    if (d === '⌫') pin = pin.slice(0, -1); else if (pin.length < 4) pin += d;
    lukisPin();
    if (pin.length === 4) setTimeout(buka, 260);
  };
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']) {
    kunci.append(d ? h('button', { type: 'button', 'aria-label': d === '⌫' ? 'Delete' : d, onclick: () => tekan(d) }, d) : h('span'));
  }
  lukisPin();
  w.append(h('p', { class: 'ajak' }, 'Medical photos shouldn’t open for just anyone. Type any four digits.'), titik, kunci);
};

/* ---------- Tunanetra Web ---------- */
export const tunanetra: Mini = (w, ruang) => {
  const ada = 'speechSynthesis' in window;
  let mati = 0;
  const ucap = (t: string) => {
    if (!ada || !t.trim()) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'en-US';
    if (ruang) { ruang.bicara = 1; clearTimeout(mati); mati = window.setTimeout(() => (ruang.bicara = 0), 2500); }
    u.onend = () => { if (ruang) ruang.bicara = 0; };
    speechSynthesis.speak(u);
  };
  const area = h('textarea', { rows: 3, id: 'ketik', placeholder: 'Good morning, doctor' });
  area.addEventListener('input', (e) => {
    const ie = e as InputEvent;
    if (ie.inputType?.startsWith('delete')) return;
    if (/[\s.,!?]$/.test(area.value)) { const k = area.value.trim().split(/\s+/); ucap(k[k.length - 1]); }
  });
  w.append(
    h('label', { class: 'ajak', for: 'ketik' }, ada
      ? 'Type something, then close your eyes. It says each word when you hit space.'
      : 'Your browser doesn’t have a voice for this. Try Chrome, Edge or Safari.'),
    area,
    h('button', { type: 'button', class: 'utama', disabled: !ada, onclick: () => { speechSynthesis.cancel(); ucap(area.value || area.placeholder); } }, 'Read it all'),
  );
  return () => { clearTimeout(mati); if (ada) speechSynthesis.cancel(); if (ruang) ruang.bicara = 0; };
};

/* ---------- Tumor ---------- */
export const tumor: Mini = (w) => {
  const im = otak('BGL', { mri: true, tengkorak: true, seed: 22, tumor: [0.34, -0.22, 0.2] });
  const c = h('canvas', { width: im.width, height: im.height, class: 'mri' });
  const ctx = c.getContext('2d')!;
  const [panas, pc] = kanvas(im.width, im.height);
  pc.drawImage(im, 0, 0);
  pc.globalCompositeOperation = 'hard-light';
  const sx = im.width / 240;
  const g = pc.createRadialGradient(154 * sx, 113 * sx, 4, 154 * sx, 113 * sx, 105 * sx);
  [['0', '#ff2a00'], ['.22', '#ff7a00'], ['.4', '#ffe100'], ['.58', '#21c98b'], ['.78', '#1767c4'], ['1', '#13246e']].forEach(([o, k]) => g.addColorStop(Number(o), k));
  pc.fillStyle = g; pc.globalAlpha = 0.82; pc.fillRect(0, 0, im.width, im.height);
  let x = 0.57, y = 0.45;
  const lukis = () => {
    ctx.drawImage(im, 0, 0);
    ctx.save(); ctx.beginPath(); ctx.arc(x * c.width, y * c.height, 46 * sx, 0, 6.3); ctx.clip(); ctx.drawImage(panas, 0, 0); ctx.restore();
    ctx.lineWidth = 2 * sx; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(x * c.width, y * c.height, 46 * sx, 0, 6.3); ctx.stroke();
  };
  c.addEventListener('pointermove', (e) => { const b = c.getBoundingClientRect(); x = (e.clientX - b.left) / b.width; y = (e.clientY - b.top) / b.height; lukis(); });
  lukis();
  w.append(
    h('p', { class: 'ajak' }, 'Move the lens around. Red is what the model cared about most.'),
    c, h('p', { class: 'kecil' }, 'Just an illustration of how Grad-CAM works. The picture is drawn in code.'),
  );
};

/* ---------- Decision tree ---------- */
export const pohon: Mini = (w) => {
  const j: Record<string, string> = { hipertensi: 'ya', umur: 'tua', diabetes: 'positif' };
  const PIL: Record<string, string[]> = { hipertensi: ['ya', 'tidak'], umur: ['muda', 'dewasa', 'tua'], diabetes: ['positif', 'negatif'] };
  const svg = s('svg', { viewBox: '0 0 300 214', class: 'pohon', role: 'img', 'aria-label': 'Decision tree' });
  const jawaban = h('p', { class: 'hasil', 'aria-live': 'polite' });
  const form = h('div', { class: 'tanya' });
  const lukis = () => {
    const { jalur, hasil } = telusur(j);
    svg.replaceChildren();
    const X = (n: number) => n * 3, Y = (n: number) => n * 2.1 + 2;
    for (const q of SIMPUL) for (const [k, id] of q.cabang ?? []) {
      const b = SIMPUL.find((z) => z.id === id)!, on = jalur.includes(q.id) && jalur.includes(id);
      svg.append(s('path', { d: `M${X(q.x)} ${Y(q.y)}L${X(b.x)} ${Y(b.y)}`, class: on ? 'cabang on' : 'cabang' }));
      if (on) svg.append(s('text', { x: (X(q.x) + X(b.x)) / 2 + 4, y: (Y(q.y) + Y(b.y)) / 2 + 3, class: 'cabang-nama' }, NAMA[k]));
    }
    for (const q of SIMPUL) {
      const on = jalur.includes(q.id), lb = q.tanya ? 68 : 34;
      svg.append(s('g', { class: `simpul ${q.tanya ? '' : q.hasil ? 'ya' : 'tidak'} ${on ? 'on' : ''}` },
        s('rect', { x: X(q.x) - lb / 2, y: Y(q.y) - 9, width: lb, height: 18 }),
        s('text', { x: X(q.x), y: Y(q.y) + 3.4 }, q.tanya ? NAMA[q.tanya] : (q.hasil ? NAMA.ya : NAMA.tidak))));
    }
    jawaban.textContent = hasil === null
      ? 'None of the 15 rows look like this, so the tree has no idea.'
      : (hasil ? 'The tree says: stroke.' : 'The tree says: no stroke.');
  };
  for (const [k, opsi] of Object.entries(PIL)) {
    const grup = h('div', { class: 'pilih' }, ...opsi.map((o) => h('button', { type: 'button', 'aria-pressed': j[k] === o, onclick: (e: Event) => {
      j[k] = o;
      grup.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget)));
      lukis();
    } }, NAMA[o])));
    form.append(h('div', { role: 'group', 'aria-label': NAMA[k] }, h('span', {}, NAMA[k]), grup));
  }
  lukis();
  w.append(h('p', { class: 'ajak' }, 'Change the answers and watch the path.'), form, svg, jawaban);
};

/* ---------- Jam ---------- */
export const jam: Mini = (w) => {
  const j = h('div', { class: 'jam', role: 'timer' });
  const detak = () => { const d = new Date(); j.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0')).join(':'); };
  detak();
  const i = setInterval(detak, 1000);
  w.append(j);
  return () => clearInterval(i);
};
