import type { Mini } from '.';
import { tr } from '../content';
import { h } from '../dom';
import { Gim, GIM_H, GIM_W } from '../gim';

export const neon: Mini = (w) => {
  const g = new Gim(false);
  const D = 2;
  const c = h('canvas', { width: GIM_W * D, height: GIM_H * D, tabindex: 0, role: 'img', 'aria-label': 'Neon Vortex' });
  const ctx = c.getContext('2d')!;
  let best = 0;
  try { best = Number(localStorage.getItem('neon')) || 0; } catch { /* abaikan */ }
  const skor = h('span'), nyawa = h('span'), rekor = h('span');
  const tombol = h('button', { type: 'button', class: 'utama' });
  const tirai = h('div', { class: 'tirai' }, tombol);
  let main = false, raf = 0, last = 0;
  const tekan = new Set<string>();
  const mulai = () => { g.ulang(); main = true; tirai.hidden = true; c.focus({ preventScroll: true }); };
  tombol.onclick = mulai;
  tombol.textContent = tr({ id: 'Mulai main', en: 'Start game' });

  const KUNCI: Record<string, [number, number]> = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const arah = () => {
    g.arah.x = g.arah.y = 0;
    for (const k of tekan) { g.arah.x += KUNCI[k][0]; g.arah.y += KUNCI[k][1]; }
  };
  c.addEventListener('keydown', (e) => {
    if (KUNCI[e.code]) { e.preventDefault(); tekan.add(e.code); arah(); }
    if (e.code === 'Space') { e.preventDefault(); if (main) g.lompat(); }
  });
  c.addEventListener('keyup', (e) => { if (KUNCI[e.code]) { tekan.delete(e.code); arah(); } });
  c.addEventListener('blur', () => { tekan.clear(); arah(); });
  let sentuh: { x: number; y: number } | null = null;
  const titik = (e: PointerEvent) => { const b = c.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * GIM_W, y: ((e.clientY - b.top) / b.height) * GIM_H }; };
  c.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') { if (main) g.lompat(); return; }
    c.setPointerCapture(e.pointerId); sentuh = titik(e); g.bidik = null;
  });
  c.addEventListener('pointermove', (e) => {
    const p = titik(e);
    if (e.pointerType === 'mouse') g.bidik = p;
    else if (sentuh) { g.arah.x = (p.x - sentuh.x) / 40; g.arah.y = (p.y - sentuh.y) / 40; }
  });
  const lepas = (e: PointerEvent) => { if (e.pointerType !== 'mouse') { sentuh = null; g.arah.x = g.arah.y = 0; } };
  c.addEventListener('pointerup', lepas);
  c.addEventListener('pointercancel', lepas);

  const loop = (t: number) => {
    raf = requestAnimationFrame(loop);
    const dt = (t - (last || t)) / 1000; last = t;
    if (main) g.langkah(dt);
    g.gambar(ctx, c.width, c.height);
    skor.textContent = `${tr({ id: 'Skor', en: 'Score' })} ${g.skor}${g.combo > 1 ? ` ×${g.combo}` : ''}`;
    nyawa.textContent = `${tr({ id: 'Nyawa', en: 'Lives' })} ${Math.max(0, g.nyawa)}`;
    rekor.textContent = `${tr({ id: 'Rekor', en: 'Best' })} ${best}`;
    if (main && g.mati) {
      main = false;
      if (g.skor > best) { best = g.skor; try { localStorage.setItem('neon', String(best)); } catch { /* abaikan */ } }
      tombol.textContent = tr({ id: `Skor ${g.skor}. Main lagi`, en: `Score ${g.skor}. Play again` });
      setTimeout(() => { tirai.hidden = false; tombol.focus({ preventScroll: true }); }, 500);
    }
  };
  raf = requestAnimationFrame(loop);
  const kasar = matchMedia('(pointer: coarse)').matches;
  w.append(
    h('div', { class: 'papan' }, skor, nyawa, rekor),
    h('div', { class: 'gim' }, c, tirai),
    h('p', { class: 'kecil' }, kasar
      ? tr({ id: 'Geser jari untuk bergerak. Tembakan otomatis ke musuh terdekat.', en: 'Drag to move. Shots go to the nearest enemy automatically.' })
      : tr({ id: 'WASD atau panah untuk bergerak, mouse untuk membidik, spasi atau klik untuk melesat.', en: 'WASD or arrows to move, mouse to aim, space or click to dash.' })),
  );
  return () => cancelAnimationFrame(raf);
};
