import type { Mini } from '.';
import { tr, type T } from '../content';
import { h } from '../dom';

const LANGKAH: { peran: T; aksi: T; selesai: T }[] = [
  { peran: { id: 'Perawat ruangan', en: 'Ward nurse' }, aksi: { id: 'Kirim permintaan pemindahan', en: 'Send transfer request' }, selesai: { id: 'Permintaan diterima, unit CH02 disiapkan', en: 'Request received, unit CH02 prepared' } },
  { peran: { id: 'Dokter', en: 'Doctor' }, aksi: { id: 'Setujui surat keterangan', en: 'Approve the certificate' }, selesai: { id: 'Surat keterangan disetujui', en: 'Certificate approved' } },
  { peran: { id: 'Kasir', en: 'Cashier' }, aksi: { id: 'Validasi pembayaran', en: 'Validate payment' }, selesai: { id: 'Administrasi selesai', en: 'Paperwork complete' } },
  { peran: { id: 'Petugas kamar jenazah', en: 'Mortuary staff' }, aksi: { id: 'Serahkan kepada keluarga', en: 'Hand over to the family' }, selesai: { id: 'Serah terima tercatat', en: 'Handover recorded' } },
];

export const morgue: Mini = (w, ruang) => {
  let n = 0;
  const ol = h('ol', { class: 'alur' });
  const pesan = h('p', { class: 'hasil', 'aria-live': 'polite' });
  const lukis = (fokus = false) => {
    ol.replaceChildren(...LANGKAH.map((l, i) => {
      const s = i < n ? 'selesai' : i === n ? 'giliran' : 'kunci';
      return h('li', { 'data-status': s }, h('strong', {}, tr(l.peran)),
        i < n ? h('span', {}, tr(l.selesai)) : h('button', { type: 'button', 'aria-disabled': i > n, onclick: () => tekan(i) }, tr(l.aksi)));
    }));
    if (n === LANGKAH.length) ol.append(h('li', { 'data-status': 'ulang' }, h('button', { type: 'button', onclick: () => { n = 0; if (ruang) ruang.laci = 0; pesan.textContent = ''; lukis(true); } }, tr({ id: 'Ulangi dari awal', en: 'Start over' }))));
    if (fokus) ol.querySelector<HTMLElement>('[data-status=giliran] button, [data-status=ulang] button')?.focus({ preventScroll: true });
  };
  const tekan = (i: number) => {
    if (i > n) {
      pesan.textContent = tr({ id: `Masih terkunci. Menunggu ${tr(LANGKAH[n].peran).toLowerCase()}.`, en: `Still locked. Waiting for the ${tr(LANGKAH[n].peran).toLowerCase()}.` });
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
    h('p', { class: 'ajak' }, tr({ id: 'Coba langsung tekan langkah terakhir. Sistem menahannya sampai semua peran selesai.', en: 'Try pressing the last step first. The system holds it until every role is done.' })),
    ol, pesan,
  );
  return () => { if (ruang) ruang.laci = 0; };
};
