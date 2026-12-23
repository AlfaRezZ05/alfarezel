# Portofolio Alfarezel

Lihat langsung: https://alfarezel.vercel.app

Portofolio Muhammad Alfarezel: foto yang pecah jadi partikel, lalu tur kamera di ruangan 3D yang bendanya membuka versi mini tiap proyek.

## Menjalankan

```bash
npm install
npm run dev
npm run build
```

## Menerbitkan

Setiap push ke `main` otomatis diterbitkan oleh Vercel ke alamat di atas. Push ke cabang lain hanya membuat pratinjau.

## Mengubah isi

- Teks, tautan, dan proyek (bahasa Inggris): `src/content.ts`
- Foto: ganti berkas di `foto/`, lalu jalankan `python foto/siapkan.py` (perlu numpy, pillow, scipy)
- Urutan gerak saat digulir: `BABAK`, `pantau()`, dan `gerakkan()` di `src/main.ts`; foto partikel dan kaca jam: `src/potret.ts`
- Kota siber (gedung, papan nama, papan LED): `src/kota.ts`; potret vektornya dibuat oleh `foto/vektor.py` (perlu potracer)
- Uap, debu, dan cahaya lampu: `src/hawa.ts`; suara: `src/suara.ts` (dibuat browser, tanpa berkas audio)
- Mini interaktif: `src/minis/`
- Isi layar benda 3D: `src/layar.ts`
- Warna dan tata letak: `src/gaya.css`

## Ruangan 3D

Ruangan dimodelkan dan diberi cahaya dengan Blender lewat Python, lalu cahayanya di-bake menjadi tekstur siang dan malam. Hanya perlu diulang kalau bentuk ruangannya berubah.

```bash
py -3.11 -m venv blenv
blenv/Scripts/python -m pip install bpy numpy pillow
blenv/Scripts/python blender/preview.py day uji.png        # render uji
blenv/Scripts/python blender/bake.py hasil 4096 80         # bake penuh, butuh GPU
blenv/Scripts/python blender/tekstur.py hasil public/ruang # ke WebP
node blender/kecilkan.mjs hasil/ruang.glb public/ruang/ruang.glb
```

## Catatan

Semua citra medis (CT, MRI, rontgen) digambar oleh kode. Tidak ada gambar pasien di repo ini.
