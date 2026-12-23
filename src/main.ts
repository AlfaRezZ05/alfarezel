import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/archivo/wdth.css';
import './gaya.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { KARYA, KONTAK, TENTANG, UI, type Id } from './content';
import { h, s as svg } from './dom';
import { Garis, GERAK } from './garis';
import { MINI } from './minis';
import { Nama } from './nama';
import type { Potret } from './potret';
import { digit } from './gambar';
import type { Kota } from './kota';
import type { Klik, Ruang } from './ruang';
import { Suara } from './suara';

gsap.registerPlugin(ScrollTrigger, SplitText);
const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!;
const akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sempit = matchMedia('(max-width: 820px)');
const lembar = $('#lembar'), tur = $('#tur'), wadah = $('#ruang'), tanda = $('#tanda'), daftar = $('#daftar');
const TUR: Id[] = ['aspects', 'cephalo', 'oralytic', 'neon', 'morgue', 'medidoc'];
const AKHIR = TUR.length + 1;
const SISA = KARYA.filter((k) => !TUR.includes(k.id));
const SEMUA = [...KARYA, TENTANG];
const karya = (id: Id) => KARYA.find((k) => k.id === id)!;

let ruang: Ruang | null = null;
let potret: Potret | null = null;
let kota: Kota | null = null;
let buka: Id | null = null;
let bersih: (() => void) | void;
let asal: HTMLElement | null = null;
let langkah = -1;

/* ---------- gulir halus ---------- */
const lenis = tenang ? null : new Lenis({ lerp: 0.095, wheelMultiplier: 0.95 });
lenis?.on('scroll', ScrollTrigger.update);
let lalu = 0;
gsap.ticker.add((t) => {
  const dt = Math.min(0.05, t - lalu); lalu = t;
  lenis?.raf(t * 1000);
  if (scrollY < innerHeight * 2) nama.langkah(t, dt);
  pantau(dt);
  geserSabuk(dt);
  potret?.gambar(t, dt);
  bukaKaca();
  gambarKota(t);
  gambarGerak(t);
});
gsap.ticker.lagSmoothing(0);
const lompat = (y: number, cepat = false) => { if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: cepat, force: true, duration: 1.6 }); } else scrollTo(0, y); };

/* ---------- siang / malam di ruangan ---------- */
const malam = () => akar.dataset.waktu === 'malam';
function setMalam(b: boolean) { akar.dataset.waktu = b ? 'malam' : 'siang'; ruang?.setMalam(b); }

/* ---------- teks ---------- */
const suara = new Suara();
const nama = new Nama($('#nama'), 'Alfarezel', tenang);
const pecahan: SplitText[] = [];
let konteks: gsap.Context | null = null;

function teks() {
  $('#menu').replaceChildren(...UI.menu.map(([id, n]) => h('a', { href: `#${id}`, 'data-teks': n }, h('span', {}, n))));
  $('#kenal').textContent = UI.kenal;
  [['#pembuka', UI.fotoPanggung], ['#tentang', UI.fotoPembuka], ['#kontak', UI.fotoKontak]].forEach(([q, x]) => { $<HTMLImageElement>(`${q} .statis`).alt = x as string; });
  tombolSuara();
  $('#jam-pertama').textContent = UI.jamPertama;
  $('#kal-maju').textContent = UI.maju;
  $('#kal-hujan').textContent = UI.hujan(MASA_DEPAN - SEKARANG);
  $('#kal-rumah-sakit').textContent = UI.rumahSakit;
  $('#kota-judul').replaceChildren(h('strong', { 'data-teks': UI.siber[0] }, UI.siber[0]), h('span', {}, UI.siber[1]));
  $<HTMLImageElement>('.kota-diam').alt = UI.fotoSiber;
  $('#sabuk').replaceChildren(h('div', {}, ...Array.from({ length: 4 }, () => h('span', {}, UI.sabuk))));
  $('#tentang-judul').textContent = UI.tentang;
  $('#cerita').replaceChildren(...TENTANG.isi.map((p) => h('p', {}, p)));
  tur.replaceChildren(
    h('div', { class: 'adegan' }, h('h2', { id: 'proyek-judul', class: 'judul', style: '--kata:6' }, UI.meja), h('div', { class: 'ket' }, h('p', {}, UI.mejaIsi))),
    ...TUR.map((id) => {
      const k = karya(id);
      const g = svg('svg', { class: 'grafis', viewBox: '0 0 160 56', 'aria-hidden': 'true' });
      g.innerHTML = GERAK[id] ?? '';
      return h('article', { class: 'adegan' }, h('h3', { class: 'judul', style: `--kata:${Math.max(...k.judul.split(' ').map((q) => q.length))}` }, k.judul), h('div', { class: 'ket' }, g, h('p', {}, k.ringkas),
        h('a', { class: 'tombol', href: `#${id}`, 'aria-label': `${UI.coba}: ${k.judul}` }, h('span', {}, UI.coba))));
    }),
    h('div', { class: 'adegan sisa' }, h('h3', {}, UI.sisa), h('ul', {}, ...SISA.map((k) => h('li', {}, h('a', {
      href: `#${k.id}`,
      onpointerenter: (e: PointerEvent) => { if (e.pointerType === 'mouse' && !buka) { ruang?.setFokus(k.id); if (ruang) ruang.panel = { w: 0, h: innerHeight * 0.52 }; } },
      onpointerleave: () => { if (!buka) arahkan(); },
    }, h('strong', {}, k.judul), h('span', {}, k.ringkas)))))),
  );
  daftar.replaceChildren(...TUR.map((id, i) => h('button', { type: 'button', onclick: () => keLangkah(i + 1) }, h('span', {}, karya(id).judul))));
  $('#kontak-judul').replaceChildren(UI.kontak[0], h('br'), UI.kontak[1]);
  const nama0 = $<HTMLInputElement>('#namamu')?.value ?? '';
  $('#hubungi').replaceChildren(
    h('form', { id: 'salam', onsubmit: menyapa }, h('label', { for: 'namamu' }, UI.namamu),
      h('input', { id: 'namamu', type: 'text', maxlength: 24, autocomplete: 'given-name', enterkeyhint: 'go', placeholder: UI.ketik, value: nama0 }), h('button', { type: 'submit' }, UI.sapa)),
    h('ul', {}, ...KONTAK.map(([a, b, u]) => h('li', {}, h('a', { href: u, 'data-ke': a, ...(u.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) },
      h('span', {}, a), h('strong', { 'data-teks': b }, h('b', {}, b)), a === 'GitHub' && h('small', { id: 'push' }))))));
  tulisPush();
  langkah = -1;
  gerakkan();
}

/* ---------- sabuk teks: jalan sendiri, ikut cepat saat digulir ---------- */
let sabukX = 0;
function geserSabuk(dt: number) {
  if (akar.dataset.adegan !== 'tentang' && akar.dataset.adegan !== 'pembuka') return;
  const d = $('#sabuk').firstElementChild as HTMLElement | null;
  if (!d || tenang) return;
  const v = lenis?.velocity ?? 0, satu = d.scrollWidth / 4;
  sabukX = (sabukX + dt * 90 + v * 1.4) % satu;
  if (sabukX < 0) sabukX += satu;
  d.style.transform = `translate3d(${-sabukX}px,0,0) skewX(${Math.max(-14, Math.min(14, -v * 0.35))}deg)`;
}

/* ---------- semua gerak yang terikat gulir ---------- */
const S = { t1: 0, t2: 0, t3: 0, geserB: 0, perbesar: 1, bentuk: 0, muncul: 0, zoom: 0, awal: 0, akhir: 0, kota: 0 };
const garis = new Garis($('#garis'));
const ukur = $('#ukur');
function gambarGerak(t: number) {
  if (akar.dataset.adegan === 'tentang' && S.muncul > 0) garis.gambar(S.bentuk, S.muncul, tenang ? 0 : t);
  // garis ukur wajah menempel pada foto pembuka
  if (potret && akar.classList.contains('mengukur')) {
    const v = potret.slotPembuka;
    ukur.style.cssText = `width:${v.z}px;height:${v.w}px;transform:translate(${akar.clientWidth / 2 + v.x - v.z / 2}px,${$('#potret').clientHeight / 2 - v.y - v.w / 2}px)`;
    if (S.t1 > 0) akar.classList.remove('mengukur');
  }
}
/** Ukuran teks di HP menentukan letak foto, bukan sebaliknya. */
function ukurTata() {
  const hp = sempit.matches, bawah = (q: string) => { const e = $(q); return e.offsetTop + e.offsetHeight; };
  if (potret) potret.tata = hp ? { kenal: bawah('#kenal'), kontak: bawah('#hubungi') } : { kenal: 0, kontak: 0 };
  const p = [...$('#cerita').children] as HTMLElement[];
  if (hp && p.length) akar.style.setProperty('--batas-teks', `${Math.min(...p.map((e) => e.offsetTop)) + 6}px`);
}

/* ---------- perjalanan lewat jam ----------
   Panjang tiap babak dalam tinggi layar: masuk ke kaca jam tangan, mundur dari jam dinding, tur, jeda, lalu menyelam ke angka merah. */
const BABAK = { masuk: 1.5, mundur: 1, tur: 8.4, tahan: 0.5, keluar: 1.8 };
const JUMLAH = Object.values(BABAK).reduce((a, b) => a + b, 0);
const proyek = $('#proyek'), kaca = $('#proyek .lekat'), merah = $('#merah');
proyek.style.height = `${(JUMLAH + 1) * 100}svh`;
proyek.style.marginTop = `${-(BABAK.masuk + 1) * 100}svh`;
$('#tentang').style.height = `${(4.2 + BABAK.masuk + 1) * 100}svh`;
/* sesudah ruangan: kota di masa depan */
const PANJANG_KOTA = 10;
const rumahKota = $('#kota'), kacaKota = $('#kota .lekat'), merahKota = $('#merah-kota');
rumahKota.style.height = `${(PANJANG_KOTA + 1) * 100}svh`;
const Y = { kota: 1e9, kotaHabis: 1e9, proyek: 1e9, mundur: 1e9, tur: 1e9, turPanjang: 1, keluar: 1e9, habis: 1e9, tentang: 1e9, layar: 1 };
function ukurPosisi() {
  const v = proyek.offsetHeight / (JUMLAH + 1), p = proyek.offsetTop;
  Y.layar = v; Y.tentang = $('#tentang').offsetTop; Y.proyek = p; Y.mundur = p + BABAK.masuk * v; Y.tur = Y.mundur + BABAK.mundur * v; Y.turPanjang = BABAK.tur * v;
  Y.keluar = Y.tur + Y.turPanjang + BABAK.tahan * v;
  Y.habis = p + proyek.offsetHeight - kaca.offsetHeight; // titik ruangan berhenti menempel
  Y.kota = rumahKota.offsetTop; Y.kotaHabis = Y.kota + rumahKota.offsetHeight - kacaKota.offsetHeight;
}
const jepit = (v: number) => Math.min(1, Math.max(0, v));
const turKini = () => jepit((scrollY - Y.tur) / Y.turPanjang);
let hidup = false, lampuNyala: boolean | null = null;
const dulu = { kota: 0, t1: 0, t2: 0, t3: 0, zoom: 0, akhir: 0 };
function pantau(dt: number) {
  const y = scrollY, ikut = tenang || !dt ? 1 : 1 - Math.exp(-dt * 8.5);
  const dekati = (k: 'zoom' | 'awal' | 'akhir' | 'kota', v: number) => { S[k] += (v - S[k]) * ikut; if (Math.abs(v - S[k]) < 0.0006) S[k] = v; };
  dekati('zoom', jepit((y - Y.proyek) / (Y.mundur - Y.proyek)));
  dekati('awal', jepit((y - Y.mundur) / (Y.tur - Y.mundur)));
  dekati('akhir', jepit((y - Y.keluar) / (Y.habis - Y.keluar)));
  dekati('kota', jepit((y - Y.kota) / (Y.kotaHabis - Y.kota)));
  const tp = turKini(), diDalam = S.zoom > 0.0005 && S.akhir < 0.998;

  if (potret) {
    Object.assign(potret.s, { zoom: S.zoom, t3: S.t3 });
    potret.diam = S.zoom >= 0.9995 && S.kota < 0.985;
    potret.s.pasang = y > Y.tur + Y.layar * 2 ? (S.t3 > 0 ? 2 : 1) : 0;
  }
  const jauh = y > Y.tur + Y.layar * 2;
  akar.classList.toggle('merah', jauh);
  if (jauh) void tanyaGitHub();
  akar.classList.toggle('bercerita', S.geserB > 0.4 && S.zoom < 0.001);
  if (ruang) {
    ruang.setAwal(S.awal); ruang.setJalur(tp * AKHIR, TUR); ruang.setAkhir(S.akhir);
    if (diDalam !== hidup) ruang.jeda(!(hidup = diDalam));
    const nyala = S.awal > 0.6 && S.akhir < 0.14;
    if (nyala !== lampuNyala) { lampuNyala = nyala; nyalakan(nyala); }
  }
  merah.style.opacity = String(tenang ? S.akhir : jepit((S.akhir - 0.95) / 0.035));
  kaca.classList.toggle('menyelam', S.akhir > 0.6);
  $('#jam-pertama').classList.toggle('ada', S.akhir > 0.3 && S.akhir < 0.68);

  const n = S.zoom < 1 || (S.awal < 0.74 && !buka) ? -1 : S.akhir > 0.02 ? -2 : Math.round(tp * AKHIR);
  gantiLangkah(n);
  const a = S.kota >= 0.9985 ? 'kontak' : S.akhir >= 0.998 ? 'kota' : S.zoom > 0.55 ? 'proyek' : y > Y.tentang - Y.layar * 0.6 ? 'tentang' : 'pembuka';
  if (akar.dataset.adegan !== a) akar.dataset.adegan = a;

  if (suara.nyala && dt) {
    const laju = (Math.abs(S.t1 - dulu.t1) + Math.abs(S.t2 - dulu.t2) + Math.abs(S.t3 - dulu.t3) + Math.abs(S.zoom - dulu.zoom) * 1.3 + Math.abs(S.akhir - dulu.akhir) * 1.3 + Math.abs(S.kota - dulu.kota) * 4) / dt;
    suara.langkah(S.zoom * (1 - S.akhir), laju, Math.max(S.zoom * (1 - S.awal), Math.sin(S.akhir * Math.PI)) * 0.8, jepit((S.kota - 0.12) * 8) * jepit((0.99 - S.kota) * 12));
  }
  dulu.kota = S.kota; dulu.t1 = S.t1; dulu.t2 = S.t2; dulu.t3 = S.t3; dulu.zoom = S.zoom; dulu.akhir = S.akhir;
}
/* ---------- kota di masa depan ---------- */
const SEKARANG = new Date().getFullYear(), MASA_DEPAN = 2099;
const kalimat: [HTMLElement, number, number][] = [[$('#kal-maju'), 0.004, 0.115], [$('#kal-hujan'), 0.27, 0.405], [$('#kal-rumah-sakit'), 0.44, 0.585], [$('#kota-judul'), 0.735, 0.875]];
const papanTahun = $<HTMLCanvasElement>('#tahun'), ctxTahun = papanTahun.getContext('2d')!;
let tahunLalu = -1, mulaiKotaSudah = false;
async function mulaiKota() {
  if (mulaiKotaSudah) return;
  mulaiKotaSudah = true;
  try {
    const { Kota } = await import('./kota');
    const k = new Kota($<HTMLCanvasElement>('#kota-kanvas'), kacaKota, tenang), B = import.meta.env.BASE_URL;
    k.miring = miring;
    await k.mulai([`${B}foto/siber.svg`, `${B}foto/siber-alat.svg`]);
    kota = k;
    akar.classList.add('berkota');
  } catch (e) { console.warn('Kota 3D tidak tersedia:', e); }
}
function gambarKota(t: number) {
  if (scrollY > Y.tur + Y.turPanjang * 0.3) void mulaiKota();
  const p = S.kota, tampak = S.akhir >= 0.998 && p < 0.9985;
  kacaKota.style.visibility = tampak ? 'visible' : 'hidden';
  if (!tampak) return;
  if (kota) { kota.setKemajuan(p); kota.gambar(t); }
  kacaKota.classList.toggle('tanpa-kota', !kota && p > 0.13);
  merahKota.style.opacity = String(jepit((p - (tenang || !kota ? 0.93 : 0.978)) / (tenang || !kota ? 0.05 : 0.014)));
  for (const [e, a, b] of kalimat) e.classList.toggle('ada', p >= a && p < b);
  // tahun berputar maju di atas merah
  const m = jepit((p - 0.012) / 0.125), th = Math.round(SEKARANG + (MASA_DEPAN - SEKARANG) * m * m * (3 - 2 * m));
  papanTahun.style.opacity = String(jepit((0.165 - p) / 0.03));
  if (th !== tahunLalu) {
    tahunLalu = th;
    ctxTahun.clearRect(0, 0, 640, 250);
    [...String(th)].forEach((c, i) => digit(ctxTahun, c, 24 + i * 156, 14, 124, 222, '#0c0c0e', 'rgba(12,12,14,.07)'));
    if (m > 0 && m < 1) suara.detak();
  }
}

/** Ruangan hanya terlihat lewat kaca jam tangan. Bentuk lubangnya dihitung dari foto, jadi keduanya selalu menempel. */
let bentukKaca = '';
function bukaKaca() {
  const z = S.zoom, tampak = z > 0.0005 && S.akhir < 0.998, pudar = tenang || !potret; // tanpa foto jam, ruangan cukup memudar masuk
  let c = 'none', geser = 'none';
  if (tampak && z < 0.9995 && !pudar) {
    const j = potret!.jendela;
    const a = j.w / 2, b = j.h / 2, q = Math.min(a, b) * j.potong * 2, cs = Math.cos(j.miring), sn = Math.sin(j.miring);
    c = `polygon(${[[-a + q, -b], [a - q, -b], [a, -b + q], [a, b - q], [a - q, b], [-a + q, b], [-a, b - q], [-a, -b + q]].map(([x, y]) => `${(j.x + x * cs - y * sn).toFixed(1)}px ${(j.y + x * sn + y * cs).toFixed(1)}px`).join(',')})`;
    // isi ruangan ikut mengecil ke dalam kaca, jadi angka jamnya utuh sejak awal
    const W = akar.clientWidth, H = kaca.offsetHeight;
    geser = `translate(${(j.x - W / 2).toFixed(1)}px, ${(j.y - H / 2).toFixed(1)}px) rotate(${j.miring.toFixed(4)}rad) scale(${Math.min(1, Math.max(j.w / W, j.h / H) * 1.01).toFixed(4)})`;
  }
  const kunci = `${tampak}|${c}|${z < 0.1 || pudar ? z.toFixed(3) : 1}`;
  if (kunci === bentukKaca) return;
  bentukKaca = kunci;
  kaca.style.visibility = tampak ? 'visible' : 'hidden';
  kaca.style.clipPath = c;
  wadah.style.transform = geser;
  kaca.style.opacity = String(pudar ? z : jepit(z / 0.07));
}
function gerakkan() {
  konteks?.revert();
  pecahan.splice(0).forEach((p) => p.revert());
  konteks = gsap.context(() => {
    const kirim = () => { if (potret) Object.assign(potret.s, { t1: S.t1, t2: S.t2, geserB: S.geserB, perbesar: S.perbesar }); };
    Object.assign(S, { t1: 0, t2: 0, geserB: 0, perbesar: 1, bentuk: 0, muncul: 0 });

    /* 1. nama terlempar, foto hancur dan tersusun ulang */
    const a = gsap.timeline({ onUpdate: kirim, scrollTrigger: { trigger: '#pembuka', start: 'top top', end: 'bottom bottom', scrub: tenang ? true : 0.7 } });
    a.to(S, { perbesar: 1.14, duration: 0.5, ease: 'none' }, 0)
      .to('#pembuka .depan, #kenal', { yPercent: -160, autoAlpha: 0, duration: 0.16, ease: 'power2.in' }, 0.05)
      .to(nama.huruf, { yPercent: (i) => -520 - ((i * 37) % 120), rotation: (i) => (i % 2 ? 1 : -1) * (8 + ((i * 13) % 17)), duration: 0.34, stagger: 0.016, ease: 'power3.in' }, 0.08)
      .to(S, { t1: 1, duration: 0.74, ease: 'none' }, 0.26)
      .fromTo('#sabuk', { xPercent: 100 }, { xPercent: 0, duration: 0.3, ease: 'power2.out' }, 0.62);

    /* 2. orangnya di tengah, lalu bergeser memberi tempat untuk cerita */
    const p = [...$('#cerita').children] as HTMLElement[];
    const b = gsap.timeline({ onUpdate: kirim, scrollTrigger: { trigger: '#tentang', start: 'top top', end: () => proyek.offsetTop, scrub: tenang ? true : 0.6 } });
    b.to(S, { geserB: 1, duration: 0.16, ease: 'power2.inOut' }, 0.12).to('#sabuk', { yPercent: -60, autoAlpha: 0, duration: 0.14, ease: 'power2.in' }, 0.13);
    const mulai = 0.24, jatah = (1 - mulai) / p.length;
    b.to(S, { muncul: 1, duration: jatah * 0.5, ease: 'none' }, mulai)
      .to(S, { bentuk: 1, duration: jatah * 0.3, ease: 'none' }, mulai + jatah * 0.9)
      .to(S, { bentuk: 2, duration: jatah * 0.3, ease: 'none' }, mulai + jatah * 1.45)
      .to(S, { bentuk: 3, duration: jatah * 0.3, ease: 'none' }, mulai + jatah * 1.9)
      .to('#garis', { x: () => innerWidth * 0.7, rotation: -8, autoAlpha: 0, duration: jatah * 0.12, ease: 'power2.in' }, mulai + jatah * 2.86);
    p.forEach((e, i) => {
      const x = SplitText.create(e, { type: 'words', wordsClass: 'kata' }); pecahan.push(x);
      const t = mulai + i * jatah;
      b.fromTo(e, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, t)
        .fromTo(x.words, { opacity: 0.1, y: tenang ? 0 : 26, filter: tenang ? 'none' : 'blur(7px)' }, { opacity: 1, y: 0, filter: 'blur(0px)', duration: jatah * 0.22, stagger: { amount: jatah * 0.42 }, ease: 'power1.out' }, t);
      b.to(x.words, { opacity: 0, y: tenang ? 0 : -34, duration: jatah * 0.12, stagger: { amount: jatah * 0.05 }, ease: 'power1.in' }, t + jatah * 0.82);
    });

    /* 3. jam tangan, ruangan, dan jam dinding diatur di pantau() */

    /* 4. penutup merah */
    const j = SplitText.create('#kontak-judul', { type: 'lines,chars', linesClass: 'baris-judul' }); pecahan.push(j);
    const k = gsap.timeline({ onUpdate: kirim, scrollTrigger: { trigger: '#kontak', start: 'top top', end: 'bottom bottom', scrub: tenang ? true : 0.6 } });
    k.to(S, { t2: 1, duration: 0.86, ease: 'none' }, 0)
      .from(j.chars, { yPercent: tenang ? 0 : 115, rotation: tenang ? 0 : 7, duration: 0.3, stagger: { amount: 0.3 }, ease: 'power3.out' }, 0.2)
      .from('#hubungi form, #hubungi li', { autoAlpha: 0, x: tenang ? 0 : -60, duration: 0.18, stagger: 0.06, ease: 'power2.out' }, 0.62);

  });
  ScrollTrigger.refresh();
  ukurPosisi();
  ukurTata();
}

/* ---------- tur ruangan ---------- */
let kedip: gsap.core.Timeline | null = null;
function nyalakan(b: boolean) {
  if (!ruang) return;
  kedip?.kill();
  if (S.zoom === 1) suara.lampu();
  if (tenang) { ruang.nyala.value = 1; return; }
  kedip = gsap.timeline();
  if (b) [[0.9, 0.05], [0.12, 0.09], [0.7, 0.04], [0.1, 0.16], [1, 0.5]].forEach(([v, d]) => kedip!.to(ruang!.nyala, { value: v, duration: d }));
  else kedip.to(ruang.nyala, { value: 0.07, duration: 0.3 });
}

function gantiLangkah(n: number) {
  if (n === langkah) return;
  const dulu = tur.children[langkah] as HTMLElement | undefined, kini = tur.children[n] as HTMLElement | undefined;
  langkah = n;
  for (const e of tur.children) e.classList.toggle('kini', e === kini);
  [...daftar.children].forEach((e, i) => (i === n - 1 ? e.setAttribute('aria-current', 'true') : e.removeAttribute('aria-current')));
  daftar.classList.toggle('ada', n > 0 && n < AKHIR);
  $('.bayang').classList.toggle('pekat', n === AKHIR);
  $('.bayang').classList.toggle('padam', n < 0);
  for (const e of tur.children) if (e !== kini && e !== dulu) { gsap.killTweensOf(e); gsap.set(e, { autoAlpha: 0 }); }
  if (dulu) { gsap.killTweensOf(dulu); gsap.to(dulu, { autoAlpha: 0, yPercent: tenang ? 0 : -6, duration: tenang ? 0 : 0.25, ease: 'power2.in' }); }
  if (kini) masuk(kini, dulu ? 0.12 : 0);
  if (n >= -1) setMalam(n < AKHIR);
  if (n > 0) suara.pindah();
  if (n >= 4) void ruang?.siapkan('day'); // siang baru dipakai di akhir tur
  if (!buka) arahkan();
}

const hurufJudul = new WeakMap<HTMLElement, SplitText>();
function masuk(e: HTMLElement, tunda: number) {
  gsap.killTweensOf(e);
  gsap.set(e, { autoAlpha: 1, yPercent: 0 });
  if (tenang) return;
  const j = e.querySelector<HTMLElement>('.judul');
  if (j) {
    let x = hurufJudul.get(j);
    if (!x) { x = SplitText.create(j, { type: 'words,chars', wordsClass: 'topeng' }); hurufJudul.set(j, x); }
    gsap.fromTo(j, { '--lebar': 62 }, { '--lebar': 100, duration: 1.3, delay: tunda, ease: 'expo.out', overwrite: true });
    gsap.fromTo(x.chars, { yPercent: 118, rotation: 9 }, { yPercent: 0, rotation: 0, duration: 0.95, delay: tunda, stagger: 0.022, ease: 'expo.out', overwrite: true });
    gsap.fromTo(e.querySelectorAll('.ket > *'), { y: 34, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.8, delay: tunda + 0.25, stagger: 0.09, ease: 'power3.out', overwrite: true });
  } else gsap.fromTo(e.querySelectorAll('h3, li'), { y: 70, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, delay: tunda, stagger: 0.07, ease: 'expo.out', overwrite: true });
}
const yLangkah = (i: number) => Y.tur + (Y.turPanjang * i) / AKHIR;
const keLangkah = (i: number, cepat = false) => lompat(yLangkah(i), cepat);

function arahkan() {
  if (!ruang) return;
  ruang.setFokus(buka);
  ruang.panel = buka ? (sempit.matches ? { w: 0, h: lembar.offsetHeight } : { w: lembar.offsetWidth, h: 0 }) : { w: 0, h: wadah.clientHeight * (sempit.matches ? 0.42 : 0.3) };
}

/* ---------- lembar proyek ---------- */
function isiLembar(id: Id) {
  bersih?.(); bersih = undefined;
  const k = KARYA.find((q) => q.id === id)!;
  const i = KARYA.findIndex((q) => q.id === id);
  const kotak = h('div', { class: `mini mini-${id}` });
  const tutup = h('button', { type: 'button', class: 'tutup', onclick: () => tutupLembar() }, UI.tutup);
  const kepala = h('header', {}, h('div', {}, h('h2', { id: 'lembar-judul', tabindex: -1 }, k.judul), h('p', {}, k.ringkas)), tutup);
  const badan = h('div', { class: 'badan' });
  if (MINI[id]) badan.append(kotak);
  badan.append(h('div', { class: 'cerita' }, ...k.isi.map((p) => h('p', {}, p))));
  badan.append(
    h('dl', {}, ...k.fakta.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)])),
    h('p', { class: 'tautan' },
      k.demo && h('a', { href: k.demo, target: '_blank', rel: 'noopener' }, UI.demo),
      k.repo && h('a', { href: k.repo, target: '_blank', rel: 'noopener' }, UI.repo)),
  );
  const lanjut = KARYA[(i + 1) % KARYA.length];
  badan.append(h('a', { class: 'lanjut', href: `#${lanjut.id}` }, h('span', {}, UI.berikut), h('strong', {}, lanjut.judul)));
  lembar.replaceChildren(kepala, badan);
  if (MINI[id]) bersih = MINI[id]!(kotak, ruang);
}

function bukaLembar(id: Id) {
  if (!buka) asal = document.activeElement as HTMLElement;
  buka = id;
  isiLembar(id);
  lembar.hidden = false;
  akar.dataset.buka = id;
  tanda.classList.remove('ada');
  requestAnimationFrame(() => {
    lembar.classList.add('masuk'); lembar.querySelector('.badan')!.scrollTop = 0;
    if (!tenang) gsap.fromTo(lembar.querySelectorAll('header > *, .badan > *'), { y: 46, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, delay: 0.16, stagger: 0.055, ease: 'expo.out', clearProps: 'transform,opacity' });
  });
  const i = TUR.indexOf(id);
  keLangkah(i < 0 ? AKHIR : i + 1, true);
  lenis?.stop();
  arahkan();
  $('#lembar-judul').focus({ preventScroll: true });
}
function tutupLembar() { if (location.hash) history.pushState(null, '', location.pathname + location.search); rute(); }
function rute() {
  const id = location.hash.slice(1) as Id;
  if (KARYA.some((k) => k.id === id)) { if (id !== buka) bukaLembar(id); return; }
  if (!buka) return;
  bersih?.(); bersih = undefined;
  buka = null;
  delete akar.dataset.buka;
  lembar.classList.remove('masuk');
  lenis?.start();
  arahkan();
  setTimeout(() => { if (!buka) { lembar.hidden = true; lembar.replaceChildren(); } }, tenang ? 0 : 620);
  if (asal?.isConnected) asal.focus({ preventScroll: true });
}
addEventListener('hashchange', rute);
addEventListener('popstate', rute);
addEventListener('keydown', (e) => { if (e.key === 'Escape' && buka) tutupLembar(); });
addEventListener('resize', () => { arahkan(); ukurPosisi(); ukurTata(); });
$('#menu').addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest('a')?.hash;
  if (!id) return;
  e.preventDefault();
  if (buka) tutupLembar();
  lompat(id === '#kontak' ? document.body.scrollHeight - innerHeight : id === '#tentang' ? Y.tentang + innerHeight * 0.1 : Y.tur + 2);
});

/* ---------- suara ---------- */
const tombol = $<HTMLButtonElement>('#suara');
function tombolSuara() { tombol.textContent = (suara.nyala ? UI.suaraMati : UI.suara); tombol.setAttribute('aria-pressed', String(suara.nyala)); }
tombol.onclick = () => { suara.ubah(!suara.nyala); tombolSuara(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && suara.nyala) { suara.ubah(false); tombolSuara(); } });

/* ---------- memiringkan HP menggerakkan cahaya dan kamera ---------- */
const miring = { x: 0, y: 0 };
if (!tenang && matchMedia('(pointer: coarse)').matches) {
  let g0: number | null = null, b0 = 0;
  addEventListener('deviceorientation', (e) => {
    if (e.gamma === null || e.beta === null) return;
    if (g0 === null) { g0 = e.gamma; b0 = e.beta; }
    // titik nol pelan-pelan mengikuti cara HP dipegang
    g0 += (e.gamma - g0) * 0.006; b0 += (e.beta - b0) * 0.006;
    miring.x = Math.max(-1, Math.min(1, (e.gamma - g0) / 20)); miring.y = Math.max(-1, Math.min(1, -(e.beta - b0) / 20));
  }, { passive: true });
}

/* ---------- pengunjung menulis namanya, partikel yang menyusunnya ---------- */
let menyusun: gsap.core.Timeline | null = null;
function menyapa(e: Event) {
  e.preventDefault();
  const isian = $<HTMLInputElement>('#namamu'), n = isian.value.trim().replace(/\s+/g, ' ');
  if (!n) { isian.focus(); return; }
  isian.blur();
  const baris = [UI.halo];
  for (const k of n.split(' ')) { const a = baris[baris.length - 1]; if (baris.length > 1 && (a + k).length < 10) baris[baris.length - 1] = `${a} ${k}`; else baris.push(k); }
  $('#balasan').textContent = `${UI.halo} ${n}!`;
  $<HTMLAnchorElement>('[data-ke=Email]').href = `${KONTAK[0][2]}?subject=${encodeURIComponent(UI.subjek + n)}`;
  if (!potret) return;
  potret.tulis(baris.slice(0, 4));
  suara.sapa();
  menyusun?.kill();
  S.t3 = Math.max(0.001, S.t3);
  menyusun = gsap.timeline().to(S, { t3: 1, duration: 2.1, ease: 'power1.inOut' }).to(S, { t3: 0, duration: 2, ease: 'power1.inOut' }, '+=2.8');
}

/* ---------- kabar terakhir dari GitHub ---------- */
let push: { repo: string; pada: number } | null = null, sudahTanya = false;
async function tanyaGitHub() {
  if (sudahTanya) return;
  sudahTanya = true;
  try {
    const d = (await (await fetch('https://api.github.com/users/AlfaRezZ05/events/public?per_page=40')).json()) as { type: string; created_at: string; repo: { name: string } }[];
    const p = d.filter((q) => q.type === 'PushEvent'), k = p.find((q) => !q.repo.name.endsWith('/alfarezel')) ?? p[0];
    if (k) { push = { repo: k.repo.name.split('/')[1], pada: Date.parse(k.created_at) }; tulisPush(); }
  } catch { /* tidak apa-apa, baris ini hanya tambahan */ }
}
function tulisPush() {
  const e = document.querySelector('#push');
  if (!e || !push) return;
  const m = (push.pada - Date.now()) / 6e4, f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  const lama = m > -60 ? f.format(Math.round(m), 'minute') : m > -1440 ? f.format(Math.round(m / 60), 'hour') : f.format(Math.round(m / 1440), 'day');
  e.textContent = `${UI.terakhir} ${push.repo} ${lama}`;
  ukurTata();
}

/* ---------- ruang 3D ---------- */
function klik(k: Klik) {
  if (k.jenis === 'karya' && k.id === 'tentang') lompat($('#tentang').offsetTop + innerHeight * 0.1);
  else if (k.jenis === 'karya') location.hash = k.id;
  else if (k.jenis === 'lampu') setMalam(!malam());
  else if (k.jenis === 'kipas') ruang!.putarKipas();
  else ruang!.loncat('cangkir');
}
function sorot(nama: string | null, x: number, y: number) {
  const k = SEMUA.find((q) => q.id === nama);
  const t = k ? [k.benda, k.id === 'tentang' ? '' : k.judul] : nama === 'lampu' ? [UI.lampu, (malam() ? UI.siang : UI.malam)] : nama === 'kipas' ? [UI.kipas, ''] : null;
  if (!t || nama === buka) { tanda.classList.remove('ada'); return; }
  tanda.replaceChildren(h('span', {}, t[0]), t[1] ? h('strong', {}, t[1]) : '');
  tanda.classList.add('ada');
  const w = tanda.offsetWidth;
  tanda.style.transform = `translate(${Math.min(innerWidth - w - 12, x + 18)}px, ${y + 20}px)`;
}

let mulaiSudah = false;
async function mulai3D() {
  if (mulaiSudah) return;
  mulaiSudah = true;
  try {
    const { Ruang } = await import('./ruang');
    const r = new Ruang($<HTMLCanvasElement>('#kanvas'), wadah, tenang);
    r.onKlik = klik;
    r.onSorot = sorot;
    await r.mulai(malam());
    ruang = r;
    r.miring = miring;
    r.nyala.value = tenang || S.awal > 0.6 ? 1 : 0.07;
    if (S.zoom > 0) r.setMalam(malam());
    r.jeda(true);
    akar.classList.add('siap');
    arahkan();
    if (buka) isiLembar(buka);
  } catch (e) {
    // tanpa WebGL halaman tetap berfungsi dengan gambar diam
    console.warn('Ruang 3D tidak tersedia:', e);
    akar.classList.add('tanpa3d');
  }
}

/* ---------- foto partikel dan pembuka ---------- */
const modulPotret = import('./potret'); // unduh sejak awal, jangan menunggu huruf
modulPotret.catch(() => {});
async function mulaiPotret() {
  try {
    const { Potret } = await modulPotret;
    const p = new Potret($<HTMLCanvasElement>('#potret'), tenang);
    const B = import.meta.env.BASE_URL;
    await p.muat([`${B}foto/panggung.webp`, `${B}foto/almamater.webp`, `${B}foto/koko.webp`], () => {
      const pindai = !tenang && scrollY < innerHeight;
      Object.assign(p.s, S, { pindai: pindai ? -0.05 : 1.2 });
      p.miring = miring;
      potret = p;
      akar.classList.add('berpotret');
      ukurTata();
      if (pindai) {
        gsap.to(p.s, { pindai: 1.12, duration: 1.7, ease: 'power2.inOut' });
        setTimeout(() => akar.classList.add('mengukur'), 700);
        setTimeout(() => akar.classList.remove('mengukur'), 5600);
      }
    });
  } catch (e) {
    console.warn('Foto partikel tidak tersedia:', e);
    akar.classList.add('tanpa-potret');
  }
}

async function mulai() {
  const huruf = Promise.all([document.fonts.load("850 100px 'Archivo Variable'"), document.fonts.load("700 40px 'Atkinson Hyperlegible Next Variable'")]).then(() => nama.ukur()).catch(() => {});
  await Promise.race([huruf, new Promise((r) => setTimeout(r, 1500))]);
  nama.ukur();
  teks();
  akar.classList.add('mulai');
  if (location.hash) rute();
  if (!tenang && scrollY < innerHeight) {
    gsap.fromTo('#nama i', { yPercent: 105 }, { yPercent: 0, duration: 1.1, stagger: 0.035, ease: 'expo.out' });
    gsap.fromTo('#pembuka .depan, #kenal', { opacity: 0 }, { opacity: 1, duration: 0.7, delay: 0.35, stagger: 0.1 });
  }
  akar.classList.add('tampil');
  // ruangan 3D diunduh belakangan: saat mulai menggulir, atau ketika halaman sudah tenang
  if (buka || scrollY > innerHeight * 0.2) void mulai3D();
  else addEventListener('scroll', () => void mulai3D(), { once: true, passive: true });
  await mulaiPotret();
  const hemat = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!hemat) setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(() => void mulai3D(), { timeout: 3000 }) : void mulai3D()), 2500);
}
mulai();
