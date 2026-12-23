import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { digit, gambarRegio, kanvas, kepala, otak, TITIK } from './gambar';
import { Gim } from './gim';
import { SIMPUL } from './pohon';

/** Isi layar benda-benda 3D. Tiap layar tahu kapan ia perlu digambar ulang. */
export interface Layar { tekstur: CanvasTexture; langkah?: (t: number, dt: number, dekat: boolean) => void }
const FONT = '"Atkinson Hyperlegible Next Variable", sans-serif';

function buat(w: number, h: number, gambar: (c: CanvasRenderingContext2D) => void): { l: Layar; ctx: CanvasRenderingContext2D } {
  const [c, ctx] = kanvas(w, h);
  gambar(ctx);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  return { l: { tekstur: t }, ctx };
}

const IRISAN = Array.from({ length: 6 }, (_, i) => [i % 2 ? 'SGL' : 'BGL', { mri: true, tengkorak: true, seed: 20 + i, tumor: i === 1 || i === 2 ? [0.34, -0.22, 0.2] : i === 3 ? [0.32, -0.2, 0.14] : null }, 1] as Parameters<typeof otak>);
/** Citra otak dihitung satu per satu dengan jeda, supaya guliran tidak tersendat. */
export async function siapkanLayar() {
  for (const a of [['BGL'] as Parameters<typeof otak>, ...IRISAN]) { otak(...a); await new Promise((r) => setTimeout(r, 16)); }
}

/** Berapa detik jam dinding melompat ke depan. Dipakai saat kamera menyelam ke jamnya. */
export const lompat = { detik: 0 };

export function buatLayar(tenang: boolean): Record<string, Layar> {
  const out: Record<string, Layar> = {};

  /* laptop: Auto-ASPECTS */
  {
    const W = 960, H = 600;
    const kasus: [string[], number][] = [[['M1', 'L', 'I'], 7], [['M1', 'L', 'I', 'M2'], 6], [[], 10], [['IC', 'M3'], 8]];
    const lukis = (ctx: CanvasRenderingContext2D, k: number) => {
      const [kena, skor] = kasus[k];
      ctx.fillStyle = '#0a1213'; ctx.fillRect(0, 0, W, H);
      const im = otak('BGL');
      ctx.save(); ctx.translate(26, 26); ctx.scale(1.95, 1.95);
      ctx.drawImage(im, 0, 0, 240, 280);
      gambarRegio(ctx, 'BGL', new Set(kena), 'kanan', 0.3);
      ctx.restore();
      ctx.fillStyle = '#e3ebdf'; ctx.fillRect(520, 0, W - 520, H);
      ctx.fillStyle = '#1d7a6c'; ctx.fillRect(520, 0, W - 520, 92);
      ctx.fillStyle = '#fff'; ctx.font = `700 40px ${FONT}`; ctx.fillText('Auto-ASPECTS', 552, 61);
      ctx.fillStyle = '#14302c'; ctx.font = `800 230px ${FONT}`; ctx.fillText(String(skor), 546, 330);
      const w = ctx.measureText(String(skor)).width;
      ctx.font = `600 64px ${FONT}`; ctx.fillText('/10', 560 + w, 330);
      ['M1', 'M2', 'M3', 'I', 'L', 'IC', 'C'].forEach((r, i) => {
        const x = 552 + (i % 4) * 96, y = 388 + Math.floor(i / 4) * 78;
        ctx.fillStyle = kena.includes(r) ? '#cf3a24' : '#c3d2c6'; ctx.fillRect(x, y, 84, 62);
        ctx.fillStyle = kena.includes(r) ? '#fff' : '#14302c'; ctx.font = `700 32px ${FONT}`; ctx.fillText(r, x + 16, y + 43);
      });
    };
    const { l, ctx } = buat(W, H, (c) => lukis(c, 0));
    let k = 0, last = 0;
    if (!tenang) l.langkah = (t) => { if (t - last > 2.8) { last = t; k = (k + 1) % kasus.length; lukis(ctx, k); l.tekstur.needsUpdate = true; } };
    out.screen_laptop = l;
  }

  /* viewer rontgen */
  {
    const W = 620, H = 768;
    const { l } = buat(W, H, (c) => {
      c.fillStyle = '#e4f1f8'; c.fillRect(0, 0, W, H);
      if (kepala.gambar.naturalWidth) c.drawImage(kepala.gambar, 22, 14, 576, 714);
      c.lineWidth = 2.5;
      for (const [x, y] of Object.values(TITIK)) {
        const px = 22 + x * 5.76, py = 14 + y * 5.76;
        c.strokeStyle = '#ffd23f'; c.beginPath(); c.arc(px, py, 7, 0, 6.3); c.stroke();
        c.fillStyle = '#cf3a24'; c.beginPath(); c.arc(px, py, 3, 0, 6.3); c.fill();
      }
    });
    out.screen_lightbox = l;
  }

  /* film MRI: enam irisan */
  {
    const W = 512, H = 620;
    const { l } = buat(W, H, (c) => {
      c.fillStyle = '#05080b'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) {
        const im = otak(...IRISAN[i]);
        c.drawImage(im, 14 + (i % 2) * 246, 10 + Math.floor(i / 2) * 202, 234, 196);
      }
    });
    out.screen_film = l;
  }

  /* jam dinding */
  {
    const W = 768, H = 250;
    const lukis = (c: CanvasRenderingContext2D) => {
      const d = new Date(Date.now() + lompat.detik * 1000);
      const s = [d.getHours(), d.getMinutes(), d.getSeconds()].map((v) => String(v).padStart(2, '0'));
      c.fillStyle = '#120908'; c.fillRect(0, 0, W, H);
      let x = 42;
      s.forEach((p, i) => {
        for (const ch of p) { digit(c, ch, x, 40, 92, 170, '#ff4326', '#2a100c'); x += 110; }
        if (i < 2) { c.fillStyle = '#ff4326'; c.fillRect(x + 1, 88, 15, 15); c.fillRect(x - 3, 146, 15, 15); x += 32; }
      });
    };
    const { l, ctx } = buat(W, H, lukis);
    let last = -1;
    l.langkah = () => { const s = Math.floor(Date.now() / 1000 + lompat.detik); if (s !== last) { last = s; lukis(ctx); l.tekstur.needsUpdate = true; } };
    out.screen_clock = l;
  }

  /* lemari pendingin */
  {
    const { l } = buat(512, 154, (c) => {
      c.fillStyle = '#07161b'; c.fillRect(0, 0, 512, 154);
      '20'.split('').forEach((ch, i) => digit(c, ch, 118 + i * 98, 26, 72, 104, '#7fe0ff', '#0f2c35'));
      c.fillStyle = '#7fe0ff'; c.fillRect(200, 116, 13, 13);
      c.font = `700 64px ${FONT}`; c.fillText('°C', 318, 90);
    });
    out.screen_cabinet = l;
  }

  /* konsol: gim memainkan dirinya sendiri */
  {
    const g = new Gim(true);
    for (let i = 0; i < 130; i++) g.langkah(0.03);
    const { l, ctx } = buat(480, 308, (c) => g.gambar(c, 480, 308));
    let acc = 0;
    if (!tenang) l.langkah = (_t, dt, dekat) => {
      g.langkah(dt); acc += dt;
      if (acc > (dekat ? 0.016 : 0.05)) { acc = 0; g.gambar(ctx, 480, 308); l.tekstur.needsUpdate = true; }
    };
    out.screen_console = l;
  }

  /* ponsel: MediDoc */
  {
    const W = 360, H = 768;
    const { l } = buat(W, H, (c) => {
      c.fillStyle = '#eef3f1'; c.fillRect(0, 0, W, H);
      c.fillStyle = '#0f6f86'; c.fillRect(0, 0, W, 190);
      c.fillStyle = '#fff'; c.font = `700 44px ${FONT}`; c.fillText('MediDoc', 26, 104);
      c.font = `500 26px ${FONT}`; c.fillText('6 cases, 23 photos', 26, 150);
      const w = ['#d98a77', '#7fa8a0', '#8d93b8', '#d6b36a', '#b9776c'];
      ['Left knee wound', 'Stitches check-up', 'Chest X-ray', 'Arm rash', 'Molar tooth'].forEach((s, i) => {
        const y = 212 + i * 108;
        c.fillStyle = '#fff'; c.fillRect(16, y, W - 32, 94);
        c.fillStyle = w[i]; c.fillRect(16, y, 94, 94);
        c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(63, y + 47, 26, 17, i, 0, 6.3); c.fill();
        c.fillStyle = '#14302c'; c.font = `700 25px ${FONT}`; c.fillText(s, 126, y + 42);
        c.fillStyle = '#c4d0cb'; c.fillRect(126, y + 58, 120, 10);
      });
    });
    out.screen_phone = l;
  }

  /* buku catatan: pohon keputusan */
  {
    const W = 600, H = 788;
    const { l } = buat(W, H, (c) => {
      c.fillStyle = '#f3efe2'; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#c9d6dc'; c.lineWidth = 1.5;
      for (let y = 60; y < H; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      c.strokeStyle = '#e0a59b'; c.beginPath(); c.moveTo(56, 0); c.lineTo(56, H); c.stroke();
      c.fillStyle = '#22408f'; c.font = `italic 700 32px ${FONT}`; c.fillText('Gain(Hypertension) = 0.0850', 84, 50);
      const P = (s: { x: number; y: number }) => [48 + s.x * 5.2, 96 + s.y * 5.6] as const;
      c.strokeStyle = '#22408f'; c.lineWidth = 3.4; c.lineCap = 'round';
      for (const s of SIMPUL) for (const [, k] of s.cabang ?? []) {
        const a = P(s), b = P(SIMPUL.find((q) => q.id === k)!);
        c.beginPath(); c.moveTo(a[0], a[1] + 14); c.quadraticCurveTo((a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2, b[0], b[1] - 14); c.stroke();
      }
      for (const s of SIMPUL) {
        const [x, y] = P(s);
        c.fillStyle = s.hasil === undefined ? '#f3efe2' : s.hasil ? '#e9b7ac' : '#bcdcc4';
        c.beginPath();
        if (s.hasil === undefined) c.ellipse(x, y, 47, 23, 0.03, 0, 6.3); else c.rect(x - 24, y - 17, 48, 34);
        c.fill(); c.stroke();
      }
      c.font = `italic 600 29px ${FONT}`; c.fillStyle = '#22408f';
      c.fillText('11 out of 15 right', 84, 716);
      c.strokeStyle = '#cf3a24'; c.lineWidth = 4; c.beginPath(); c.moveTo(82, 728); c.quadraticCurveTo(190, 740, 306, 725); c.stroke();
    });
    out.screen_notebook = l;
  }
  return out;
}
