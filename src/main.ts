import '@fontsource-variable/atkinson-hyperlegible-next/wght.css';
import '@fontsource-variable/archivo/wdth.css';
import './gaya.css';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { getLang, KARYA, KONTAK, onLang, setLang, TENTANG, tr, UI, type Id } from './content';
import { h, s as svg } from './dom';
import { Garis, GERAK } from './garis';
import { MINI } from './minis';
import { Nama } from './nama';
import type { Potret } from './potret';
import type { Klik, Ruang } from './ruang';

gsap.registerPlugin(ScrollTrigger, SplitText);
const $ = <E extends HTMLElement>(q: string) => document.querySelector<E>(q)!;
const akar = document.documentElement;
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sempit = matchMedia('(max-width: 820px)');
const lembar = $('#lembar'), tur = $('#tur'), wadah = $('#ruang'), tanda = $('#tanda'), daftar = $('#daftar'), bahasa = $<HTMLButtonElement>('#bahasa');
const TUR: Id[] = ['aspects', 'cephalo', 'oralytic', 'neon', 'morgue', 'medidoc'];
const AKHIR = TUR.length + 1;
const SISA = KARYA.filter((k) => !TUR.includes(k.id));
const SEMUA = [...KARYA, TENTANG];
const karya = (id: Id) => KARYA.find((k) => k.id === id)!;

let ruang: Ruang | null = null;
let potret: Potret | null = null;
let buka: Id | null = null;
let bersih: (() => void) | void;
let asal: HTMLElement | null = null;
let langkah = -1;
let picu: ScrollTrigger | null = null; // pemicu gulir ruangan

/* ---------- gulir halus ---------- */
const lenis = tenang ? null : new Lenis({ lerp: 0.095, wheelMultiplier: 0.95 });
lenis?.on('scroll', ScrollTrigger.update);
let lalu = 0;
gsap.ticker.add((t) => {
  const dt = Math.min(0.05, t - lalu); lalu = t;
  lenis?.raf(t * 1000);
  if (scrollY < innerHeight * 2) nama.langkah(t, dt);
  geserSabuk(dt);
  potret?.gambar(t, dt);
  gambarGerak(t);
});
gsap.ticker.lagSmoothing(0);
const lompat = (y: number, cepat = false) => { if (lenis) lenis.scrollTo(y, { immediate: cepat, force: true, duration: 1.6 }); else scrollTo(0, y); };

/* ---------- siang / malam di ruangan ---------- */
const malam = () => akar.dataset.waktu === 'malam';
function setMalam(b: boolean) { akar.dataset.waktu = b ? 'malam' : 'siang'; ruang?.setMalam(b); }

/* ---------- teks ---------- */
const nama = new Nama($('#nama'), 'Alfarezel', tenang);
const pecahan: SplitText[] = [];
let konteks: gsap.Context | null = null;

function teks() {
  $('#menu').replaceChildren(...UI.menu.map(([id, n]) => h('a', { href: `#${id}`, 'data-teks': tr(n) }, h('span', {}, tr(n)))));
  $('#kenal').textContent = tr(UI.kenal);
  [['#pembuka', UI.fotoPanggung], ['#tentang', UI.fotoPembuka], ['#kontak', UI.fotoKontak]].forEach(([q, x]) => { $<HTMLImageElement>(`${q} .statis`).alt = tr(x as string); });
  bahasa.textContent = tr(UI.bahasaP);
  bahasa.setAttribute('aria-label', tr(UI.bahasa));
  $('#sabuk').replaceChildren(h('div', {}, ...Array.from({ length: 4 }, () => h('span', {}, tr(UI.sabuk)))));
  $('#tentang-judul').textContent = tr(UI.tentang);
  $('#cerita').replaceChildren(...TENTANG.isi.map((p) => h('p', {}, tr(p))));
  tur.replaceChildren(
    h('div', { class: 'adegan' }, h('h2', { id: 'proyek-judul', class: 'judul', style: '--kata:6' }, tr(UI.meja)), h('div', { class: 'ket' }, h('p', {}, tr(UI.mejaIsi)))),
    ...TUR.map((id) => {
      const k = karya(id);
      const g = svg('svg', { class: 'grafis', viewBox: '0 0 160 56', 'aria-hidden': 'true' });
      g.innerHTML = GERAK[id] ?? '';
      return h('article', { class: 'adegan' }, h('h3', { class: 'judul', style: `--kata:${Math.max(...tr(k.judul).split(' ').map((q) => q.length))}` }, tr(k.judul)), h('div', { class: 'ket' }, g, h('p', {}, tr(k.ringkas)),
        h('a', { class: 'tombol', href: `#${id}`, 'aria-label': `${tr(UI.coba)}: ${tr(k.judul)}` }, h('span', {}, tr(UI.coba)))));
    }),
    h('div', { class: 'adegan sisa' }, h('h3', {}, tr(UI.sisa)), h('ul', {}, ...SISA.map((k) => h('li', {}, h('a', {
      href: `#${k.id}`,
      onpointerenter: (e: PointerEvent) => { if (e.pointerType === 'mouse' && !buka) { ruang?.setFokus(k.id); if (ruang) ruang.panel = { w: 0, h: innerHeight * 0.52 }; } },
      onpointerleave: () => { if (!buka) arahkan(); },
    }, h('strong', {}, tr(k.judul)), h('span', {}, tr(k.ringkas))))))),
  );
  daftar.replaceChildren(...TUR.map((id, i) => h('button', { type: 'button', onclick: () => keLangkah(i + 1) }, h('span', {}, tr(karya(id).judul)))));
  $('#kontak-judul').textContent = tr(UI.kontak);
  $('#hubungi').replaceChildren(...KONTAK.map(([a, b, u]) => h('li', {}, h('a', { href: u, ...(u.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) },
    h('span', {}, a), h('strong', { 'data-teks': b }, h('b', {}, b))))));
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
const S = { t1: 0, t2: 0, geserB: 0, perbesar: 1, bentuk: 0, muncul: 0 };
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
const adegan = (a: string) => { akar.dataset.adegan = a; };
function gerakkan() {
  konteks?.revert();
  pecahan.splice(0).forEach((p) => p.revert());
  picu = null;
  konteks = gsap.context(() => {
    const kirim = () => { akar.classList.toggle('bercerita', S.geserB > 0.4); if (potret) Object.assign(potret.s, { t1: S.t1, t2: S.t2, geserB: S.geserB, perbesar: S.perbesar }); };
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
    const b = gsap.timeline({ onUpdate: kirim, scrollTrigger: { trigger: '#tentang', start: 'top top', end: 'bottom bottom', scrub: tenang ? true : 0.6 } });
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

    /* 3. ruangan membuka dari celah, lampu menyala, kamera terbang */
    if (!tenang) {
      gsap.fromTo('#proyek .lekat', { clipPath: 'inset(16% 30% 34% 30% round 18px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power1.inOut', scrollTrigger: { trigger: '#proyek', start: 'top 92%', end: 'top top', scrub: true } });
      gsap.fromTo('#ruang', { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '#proyek', start: 'top bottom', end: 'top top', scrub: true } });
    }
    picu = ScrollTrigger.create({
      trigger: '#proyek', start: 'top top', end: 'bottom bottom',
      onUpdate: (s) => { ruang?.setJalur(s.progress * AKHIR, TUR); gantiLangkah(Math.round(s.progress * AKHIR)); },
      onEnter: (s) => { nyalakan(true); gantiLangkah(Math.round(s.progress * AKHIR)); }, onLeaveBack: () => { nyalakan(false); gantiLangkah(-1); },
    });
    ScrollTrigger.create({ trigger: '#proyek', start: 'top top', end: 'bottom bottom', onToggle: (s) => { if (potret) potret.diam = s.isActive; } });
    ScrollTrigger.create({ trigger: '#proyek', start: '40% center', onEnter: () => { if (potret) potret.s.pasang = 1; akar.classList.add('merah'); }, onLeaveBack: () => { if (potret) potret.s.pasang = 0; akar.classList.remove('merah'); } });

    /* 4. penutup merah */
    const j = SplitText.create('#kontak-judul', { type: 'lines,chars', linesClass: 'baris-judul' }); pecahan.push(j);
    const k = gsap.timeline({ onUpdate: kirim, scrollTrigger: { trigger: '#kontak', start: 'top 75%', end: 'bottom bottom', scrub: tenang ? true : 0.6 } });
    k.to(S, { t2: 1, duration: 0.86, ease: 'none' }, 0)
      .from(j.chars, { yPercent: tenang ? 0 : 115, rotation: tenang ? 0 : 7, duration: 0.3, stagger: { amount: 0.3 }, ease: 'power3.out' }, 0.2)
      .from('#hubungi li', { autoAlpha: 0, x: tenang ? 0 : -60, duration: 0.18, stagger: 0.06, ease: 'power2.out' }, 0.62);

    for (const [id, st] of [['pembuka', 'top top'], ['tentang', 'top 60%'], ['proyek', 'top 8%'], ['kontak', 'top 5%']] as const) {
      ScrollTrigger.create({ trigger: `#${id}`, start: st, end: 'bottom 5%', onToggle: (s) => { if (s.isActive) adegan(id); } });
    }
  });
  ScrollTrigger.refresh();
  ukurTata();
}

/* ---------- tur ruangan ---------- */
let kedip: gsap.core.Timeline | null = null;
function nyalakan(b: boolean) {
  if (!ruang) return;
  kedip?.kill();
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
  for (const e of tur.children) if (e !== kini && e !== dulu) { gsap.killTweensOf(e); gsap.set(e, { autoAlpha: 0 }); }
  if (dulu) { gsap.killTweensOf(dulu); gsap.to(dulu, { autoAlpha: 0, yPercent: tenang ? 0 : -6, duration: tenang ? 0 : 0.25, ease: 'power2.in' }); }
  if (kini) masuk(kini, dulu ? 0.12 : 0);
  if (n >= 0) setMalam(n < AKHIR);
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
const yLangkah = (i: number) => (picu ? picu.start + ((picu.end - picu.start) * i) / AKHIR : 0);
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
  const tutup = h('button', { type: 'button', class: 'tutup', onclick: () => tutupLembar() }, tr(UI.tutup));
  const kepala = h('header', {}, h('div', {}, h('h2', { id: 'lembar-judul', tabindex: -1 }, tr(k.judul)), h('p', {}, tr(k.ringkas))), tutup);
  const badan = h('div', { class: 'badan' });
  if (MINI[id]) badan.append(kotak);
  badan.append(h('div', { class: 'cerita' }, ...k.isi.map((p) => h('p', {}, tr(p)))));
  badan.append(
    h('dl', {}, ...k.fakta.flatMap(([a, b]) => [h('dt', {}, tr(a)), h('dd', {}, tr(b))])),
    h('p', { class: 'tautan' },
      k.demo && h('a', { href: k.demo, target: '_blank', rel: 'noopener' }, tr(UI.demo)),
      k.repo && h('a', { href: k.repo, target: '_blank', rel: 'noopener' }, tr(UI.repo))),
  );
  const lanjut = KARYA[(i + 1) % KARYA.length];
  badan.append(h('a', { class: 'lanjut', href: `#${lanjut.id}` }, h('span', {}, tr(UI.berikut)), h('strong', {}, tr(lanjut.judul))));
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
addEventListener('resize', () => { arahkan(); ukurTata(); });
$('#menu').addEventListener('click', (e) => {
  const id = (e.target as HTMLElement).closest('a')?.hash;
  if (!id) return;
  e.preventDefault();
  if (buka) tutupLembar();
  const y = $(id).getBoundingClientRect().top + scrollY;
  lompat(id === '#kontak' ? document.body.scrollHeight - innerHeight : id === '#tentang' ? y + innerHeight * 0.1 : y + 2);
});
bahasa.onclick = () => setLang(getLang() === 'id' ? 'en' : 'id');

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
  const t = k ? [tr(k.benda), k.id === 'tentang' ? '' : tr(k.judul)] : nama === 'lampu' ? [tr(UI.lampu), tr(malam() ? UI.siang : UI.malam)] : nama === 'kipas' ? [tr(UI.kipas), ''] : null;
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
    if (picu?.isActive) r.setMalam(malam());
    if (picu) r.setJalur(picu.progress * AKHIR, TUR);
    r.nyala.value = tenang || (picu && picu.progress > 0) ? 1 : 0.07;
    akar.classList.add('siap');
    arahkan();
    if (buka) isiLembar(buka);
    new IntersectionObserver(([e]) => r.jeda(!e.isIntersecting)).observe(wadah);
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
      Object.assign(p.s, S, { pasang: akar.classList.contains('merah') ? 1 : 0, pindai: pindai ? -0.05 : 1.2 });
      p.diam = !!picu?.isActive;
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
  onLang(() => { teks(); if (buka) isiLembar(buka); });
  setLang(getLang());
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
