import type { Mini } from '.';
import { h } from '../dom';

const LANGKAH: { peran: string; aksi: string; selesai: string }[] = [
  { peran: 'Ward nurse', aksi: 'Send transfer request', selesai: 'Request received, unit CH02 prepared' },
  { peran: 'Doctor', aksi: 'Approve the certificate', selesai: 'Certificate approved' },
  { peran: 'Cashier', aksi: 'Validate payment', selesai: 'Paperwork complete' },
  { peran: 'Morgue staff', aksi: 'Hand over to the family', selesai: 'Handover recorded' },
];

export const morgue: Mini = (w, ruang) => {
  let n = 0;
  const ol = h('ol', { class: 'alur' });
  const pesan = h('p', { class: 'hasil', 'aria-live': 'polite' });
  const lukis = (fokus = false) => {
    ol.replaceChildren(...LANGKAH.map((l, i) => {
      const s = i < n ? 'selesai' : i === n ? 'giliran' : 'kunci';
      return h('li', { 'data-status': s }, h('strong', {}, l.peran),
        i < n ? h('span', {}, l.selesai) : h('button', { type: 'button', 'aria-disabled': i > n, onclick: () => tekan(i) }, l.aksi));
    }));
    if (n === LANGKAH.length) ol.append(h('li', { 'data-status': 'ulang' }, h('button', { type: 'button', onclick: () => { n = 0; if (ruang) ruang.laci = 0; pesan.textContent = ''; lukis(true); } }, 'Start over')));
    if (fokus) ol.querySelector<HTMLElement>('[data-status=giliran] button, [data-status=ulang] button')?.focus({ preventScroll: true });
  };
  const tekan = (i: number) => {
    if (i > n) {
      pesan.textContent = `Still locked. Waiting for the ${LANGKAH[n].peran.toLowerCase()}.`;
      return;
    }
    n++;
    pesan.textContent = '';
    if (ruang) ruang.laci = n === 1 ? 1 : n === 4 ? 1 : 0;
    if (n === 1) setTimeout(() => { if (ruang && n < 4) ruang.laci = 0; }, 1500);
    lukis(true);
  };
  lukis();
  w.append(
    h('p', { class: 'ajak' }, 'Try the last step first. It won’t let you until everyone else is done.'),
    ol, pesan,
  );
  return () => { if (ruang) ruang.laci = 0; };
};
