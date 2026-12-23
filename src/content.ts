export type Lang = 'id' | 'en';
export type T = Record<Lang, string>;

export type Id =
  | 'aspects' | 'cephalo' | 'oralytic' | 'morgue' | 'neon'
  | 'medidoc' | 'tunanetra' | 'tumor' | 'pohon' | 'jam' | 'tentang';

export interface Karya {
  id: Id;
  /** node 3D yang membuka karya ini */
  nodes: string[];
  benda: T;
  judul: string | T;
  ringkas: T;
  isi: T[];
  fakta: [T, T][];
  repo?: string;
  demo?: string;
}

const t = (id: string, en: string): T => ({ id, en });
const same = (s: string): T => ({ id: s, en: s });

const PERAN = t('Peran', 'Role');
const TEK = t('Dibuat dengan', 'Built with');
const TAHUN = t('Terakhir diperbarui', 'Last updated');
const DATA = same('Data');
const GH = 'https://github.com/AlfaRezZ05/';

export const KARYA: Karya[] = [
  {
    id: 'aspects',
    nodes: ['laptop', 'screen_laptop'],
    benda: same('Laptop'),
    judul: 'Auto-ASPECTS',
    ringkas: t(
      'Menghitung skor kerusakan otak pada CT scan pasien stroke.',
      'Scores early brain damage on CT scans of stroke patients.',
    ),
    isi: [
      t(
        'Di IGD, dokter menilai CT scan stroke dengan skor 0 sampai 10. Tanda awalnya sangat samar, jadi dua dokter bisa memberi skor yang berbeda untuk pasien yang sama.',
        'In the emergency room, doctors rate stroke CT scans from 0 to 10. The early signs are so faint that two doctors can score the same patient differently.',
      ),
      t(
        'Program ini membuang tengkorak dari gambar, meluruskan kepala yang miring, memilih irisan yang tepat, lalu membandingkan sisi kiri dan kanan otak di 10 wilayah.',
        'This program strips the skull, straightens a tilted head, picks the right slices, then compares the left and right brain across 10 regions.',
      ),
    ],
    fakta: [
      [DATA, t('112 pasien, 10.165 irisan CT (CPAISD)', '112 patients, 10,165 CT slices (CPAISD)')],
      [TEK, same('Python, PyTorch, scikit-learn')],
      [TAHUN, t('Desember 2026', 'December 2026')],
    ],
    repo: GH + 'auto-aspects-ncct',
  },
  {
    id: 'cephalo',
    nodes: ['lightbox', 'screen_lightbox'],
    benda: t('Viewer rontgen', 'X-ray viewer'),
    judul: 'SIMRS Cephalo',
    ringkas: t(
      'Portal klinik yang mencari titik ukur pada rontgen kepala.',
      'A clinic portal that finds measurement points on skull X-rays.',
    ),
    isi: [
      t(
        'Sebelum memasang kawat gigi, ortodontis menandai titik-titik tulang pada rontgen samping kepala. Portal ini mengirim fotonya ke mesin AI, lalu menampilkan titik yang ditemukan.',
        'Before fitting braces, orthodontists mark bone landmarks on a side-view skull X-ray. This portal sends the image to an AI engine and shows the points it finds.',
      ),
      t(
        'Di portal yang sama ada modul Poli Paru untuk mencatat pasien TB dan memantau fase pengobatannya.',
        'The same portal has a lung clinic module for recording TB patients and following their treatment phases.',
      ),
    ],
    fakta: [
      [TEK, same('PHP, MySQL / PostgreSQL, Python, TensorFlow')],
      [TAHUN, t('Juni 2026', 'June 2026')],
    ],
    repo: GH + 'simrs-cephalo',
    demo: 'https://simrs-cephalo.vercel.app',
  },
  {
    id: 'oralytic',
    nodes: ['teeth', 'jaw_upper'],
    benda: t('Model gigi', 'Dental cast'),
    judul: 'Oralytic',
    ringkas: t(
      'Skrining mulut lewat foto, dengan dokter sebagai penentu.',
      'Photo-based oral screening where the clinician decides.',
    ),
    isi: [
      t(
        'Aplikasi web untuk skrining kesehatan mulut dan risiko stunting pada anak dan ibu hamil. Cukup foto dari ponsel, tanpa alat mahal.',
        'A web app for screening oral health and stunting risk in children and pregnant women. A phone photo is enough, no costly equipment.',
      ),
      t(
        'AI menunjukkan seberapa yakin ia pada tiap temuan. Laporan tidak bisa dikirim sebelum semua temuan disetujui atau dikoreksi oleh tenaga kesehatan.',
        'The AI shows how sure it is about each finding. A report cannot be sent until a health worker has approved or corrected every one.',
      ),
    ],
    fakta: [
      [PERAN, t('Antarmuka web', 'Front end')],
      [TEK, same('React, TypeScript, Tailwind CSS')],
      [TAHUN, t('November 2026', 'November 2026')],
    ],
    repo: GH + 'oralytic-frontend',
  },
  {
    id: 'neon',
    nodes: ['console', 'screen_console'],
    benda: t('Konsol gim', 'Game console'),
    judul: 'Neon Vortex',
    ringkas: t('Gim tembak arena yang ditulis dengan Rust.', 'An arena shooter written in Rust.'),
    isi: [
      t(
        'Gim aslinya berjalan 60 FPS di desktop, dengan enam jenis musuh, bos setiap lima gelombang, dan 12 peningkatan yang bisa ditumpuk. Yang di atas ini versi kecilnya untuk browser.',
        'The original runs at 60 FPS on desktop, with six enemy types, a boss every five waves and 12 stackable upgrades. The one above is a small browser version.',
      ),
      t(
        'Simulasinya terpisah dari tampilan, jadi satu seed selalu menghasilkan permainan yang sama dan aturannya bisa diuji tanpa membuka jendela.',
        'The simulation is separate from the graphics, so one seed always replays the same way and the rules can be tested without opening a window.',
      ),
    ],
    fakta: [
      [TEK, same('Rust, Macroquad, OpenGL')],
      [TAHUN, t('Desember 2026', 'December 2026')],
    ],
    repo: GH + 'neon-vortex',
  },
  {
    id: 'morgue',
    nodes: ['cabinet', 'drawer', 'screen_cabinet'],
    benda: t('Lemari pendingin', 'Cold cabinet'),
    judul: 'SIMRS Kamar Jenazah',
    ringkas: t(
      'Sistem harian untuk kamar jenazah rumah sakit.',
      'A daily operations system for a hospital mortuary.',
    ),
    isi: [
      t(
        'Bagian rumah sakit yang jarang dibuatkan perangkat lunak. Enam peran petugas bekerja di satu sistem, dari penerimaan sampai serah terima kepada keluarga.',
        'A part of the hospital that rarely gets software. Six staff roles share one system, from admission to handover to the family.',
      ),
      t(
        'Bagian saya: tampilan 3D ruangan dengan 10 ranjang dan 4 unit pendingin, antarmuka, jadwal ambulans, dan data yang tetap sama di semua tab.',
        'My part: the 3D view of 10 beds and 4 cooling units, the interface, ambulance scheduling, and keeping data in sync across tabs.',
      ),
    ],
    fakta: [
      [PERAN, t('Tim kuliah, antarmuka dan 3D', 'Student team, interface and 3D')],
      [TEK, same('React, TypeScript, Three.js')],
      [TAHUN, t('Desember 2026', 'December 2026')],
    ],
    repo: GH + 'simrs-morgue',
  },
  {
    id: 'medidoc',
    nodes: ['phone', 'screen_phone'],
    benda: t('Ponsel', 'Phone'),
    judul: 'MediDoc',
    ringkas: t(
      'Foto dan video medis tersusun per kasus, bukan tercecer di galeri.',
      'Medical photos and videos filed by case, not lost in a camera roll.',
    ),
    isi: [
      t(
        'Foto luka sering bercampur dengan foto pribadi di ponsel. MediDoc menyimpannya per kasus, lengkap dengan kategori dan catatan klinis, di belakang PIN atau sidik jari.',
        'Wound photos often end up next to personal ones. MediDoc files them by case, with a category and clinical notes, behind a PIN or fingerprint.',
      ),
    ],
    fakta: [
      [TEK, same('Flutter, Dart, SQLite')],
      [TAHUN, t('Maret 2026', 'March 2026')],
    ],
    repo: GH + 'MediDoc-App',
  },
  {
    id: 'tunanetra',
    nodes: ['speaker', 'speaker_cone'],
    benda: same('Speaker'),
    judul: 'Tunanetra Web',
    ringkas: t('Halaman yang membacakan apa yang kamu ketik.', 'A page that reads aloud what you type.'),
    isi: [
      t(
        'Orang yang tidak bisa melihat layar perlu tahu apakah ketikannya benar. Halaman ini mengucapkan tiap kata, langsung saat ditulis. Semuanya muat dalam satu file HTML.',
        'Someone who cannot see the screen still needs to know what they typed. This page speaks each word as it is written. It all fits in one HTML file.',
      ),
    ],
    fakta: [
      [TEK, same('HTML, JavaScript, Web Speech API')],
      [TAHUN, t('Juni 2025', 'June 2025')],
    ],
    repo: GH + 'Tunanetra-Web',
  },
  {
    id: 'tumor',
    nodes: ['film', 'screen_film'],
    benda: t('Film MRI', 'MRI film'),
    judul: t('Klasifikasi Tumor Otak', 'Brain Tumor Classification'),
    ringkas: t(
      'Melatih ResNet50 mengenali jenis tumor dari MRI.',
      'Training ResNet50 to tell brain tumors apart on MRI.',
    ),
    isi: [
      t(
        'Proyek tim. Pertanyaannya: apakah model jadi lebih baik kalau jumlah gambar tiap kelas diseimbangkan dulu? Dua skenario dilatih, lalu dibandingkan.',
        'A team project. The question: does the model improve if every class has the same number of images? Two versions were trained and compared.',
      ),
      t(
        'Grad-CAM dipakai untuk melihat bagian gambar yang menentukan jawaban model, supaya hasilnya bisa diperiksa dan tidak sekadar dipercaya.',
        'Grad-CAM shows which part of the image drove each answer, so the result can be checked instead of just trusted.',
      ),
    ],
    fakta: [
      [PERAN, t('Anggota tim', 'Team member')],
      [TEK, same('Python, PyTorch')],
      [TAHUN, t('Juni 2026', 'June 2026')],
    ],
    repo: GH + 'tumorclass_resnet50',
  },
  {
    id: 'pohon',
    nodes: ['notebook', 'screen_notebook'],
    benda: t('Buku catatan', 'Notebook'),
    judul: 'Decision Tree ID3',
    ringkas: t('Pohon keputusan yang dihitung dengan tangan dulu.', 'A decision tree worked out by hand first.'),
    isi: [
      t(
        'Tugas kuliah: menghitung entropy dan information gain di atas kertas, lalu menulis programnya dan mencocokkan hasilnya. Datanya hanya 15 baris, jadi ini latihan, bukan alat medis.',
        'Coursework: work out entropy and information gain on paper, then write the program and check that both agree. It uses only 15 rows, so it is an exercise, not a medical tool.',
      ),
    ],
    fakta: [
      [t('Akurasi data latih', 'Training accuracy'), t('11 dari 15', '11 of 15')],
      [TEK, same('Python, Graphviz, LaTeX')],
      [TAHUN, t('Desember 2026', 'December 2026')],
    ],
    repo: GH + 'tugas_decision_tree',
  },
  {
    id: 'jam',
    nodes: ['clock', 'screen_clock'],
    benda: t('Jam dinding', 'Wall clock'),
    judul: 'Portfolio (2024)',
    ringkas: t('Repo pertama saya di GitHub: sebuah jam.', 'My first GitHub repo: a clock.'),
    isi: [
      t(
        'Namanya "Portfolio", isinya hanya jam digital dari dua file. Diunggah Februari 2024. Sekarang jam itu tergantung di dinding ini dan masih menunjukkan waktu yang benar.',
        'It was called "Portfolio" but held only a digital clock made of two files. Uploaded in February 2024. Now it hangs on this wall and still tells the right time.',
      ),
    ],
    fakta: [
      [TEK, same('HTML, CSS, JavaScript')],
      [TAHUN, t('Februari 2024', 'February 2024')],
    ],
    repo: GH + 'Portfolio',
  },
];

export const TENTANG = {
  id: 'tentang' as const,
  nodes: ['name'],
  benda: t('Tentang saya', 'About me'),
  judul: 'Muhammad Alfarezel',
  ringkas: t(
    'Mahasiswa Teknologi Kedokteran, Institut Teknologi Sepuluh Nopember, angkatan 2024.',
    'Medical Technology student at Institut Teknologi Sepuluh Nopember, class of 2024.',
  ),
  isi: [
    t(
      'Saya Alfarezel, mahasiswa Teknologi Kedokteran di Institut Teknologi Sepuluh Nopember, angkatan 2024.',
      'I am Alfarezel, a Medical Technology student at Institut Teknologi Sepuluh Nopember, class of 2024.',
    ),
    t(
      'Saya membuat perangkat lunak untuk tempat orang dirawat: poli gigi, IGD, sampai kamar jenazah. Sebagian berupa sistem rumah sakit, sebagian lagi AI yang membaca gambar medis.',
      'I build software for the places where people are cared for: the dental clinic, the emergency room, even the mortuary. Some of it is hospital systems, some is AI that reads medical images.',
    ),
    t(
      'Di luar itu saya menulis gim dengan Rust dan mengutak-atik Linux.',
      'Outside of that I write games in Rust and tinker with Linux.',
    ),
  ],
};

export const KONTAK: [string, string, string][] = [
  ['Email', 'razerel05@gmail.com', 'mailto:razerel05@gmail.com'],
  ['Instagram', '@alfa_rezel00', 'https://instagram.com/alfa_rezel00'],
  ['GitHub', 'AlfaRezZ05', 'https://github.com/AlfaRezZ05'],
];

export const UI = {
  kenal: t(
    'Saya kuliah Teknologi Kedokteran di ITS, dan membuat perangkat lunak untuk rumah sakit.',
    'I study Medical Technology at ITS, and I build software for hospitals.',
  ),
  sabuk: t('Teknologi Kedokteran', 'Medical Technology'),
  menu: [['tentang', t('Tentang', 'About')], ['proyek', t('Proyek', 'Projects')], ['kontak', t('Kontak', 'Contact')]] as [string, T][],
  tentang: t('Tentang saya', 'About me'),
  fotoPembuka: t('Alfarezel memakai jas almamater ITS dengan tangan bersedekap', 'Alfarezel wearing the ITS university blazer, arms crossed'),
  fotoPanggung: t('Foto hitam putih Alfarezel berbicara lewat radio komunikasi', 'Black and white photo of Alfarezel speaking into a radio'),
  fotoKontak: t('Alfarezel memakai baju koko hitam', 'Alfarezel in a black collarless shirt'),
  meja: t('Meja kerja saya', 'My desk'),
  mejaIsi: t('Tiap benda di sini adalah satu proyek yang bisa dicoba.', 'Every object here is a project you can try.'),
  coba: t('Coba sendiri', 'Try it'),
  sisa: t('Empat lagi, yang lebih kecil', 'Four smaller ones'),
  jamPertama: t('Jam ini repo pertama saya di GitHub. Februari 2024.', 'This clock was my first GitHub repo. February 2024.'),
  suara: t('Suara', 'Sound'), suaraMati: t('Matikan', 'Mute'),
  namamu: t('Siapa namamu?', 'What is your name?'), ketik: t('ketik di sini', 'type it here'), sapa: t('Sapa', 'Say hi'), halo: t('Halo,', 'Hello,'),
  subjek: t('Halo Alfarezel, saya ', 'Hi Alfarezel, I am '),
  terakhir: t('Terakhir push', 'Last push'),
  siangP: t('Siang', 'Day'), malamP: t('Malam', 'Night'), bahasaP: t('EN', 'ID'),
  malam: t('Ganti ke malam', 'Switch to night'),
  siang: t('Ganti ke siang', 'Switch to day'),
  bahasa: t('English', 'Bahasa Indonesia'),
  tutup: t('Tutup', 'Close'),
  repo: t('Lihat kode di GitHub', 'View the code on GitHub'),
  demo: t('Buka portalnya', 'Open the portal'),
  berikut: t('Berikutnya', 'Next'),
  kontak: t('Mau bikin sesuatu bareng?', 'Want to build something?'),
  kipas: t('Kipas angin', 'Fan'),
  lampu: t('Lampu meja', 'Desk lamp'),
};

/* ---------- bahasa aktif ---------- */
let lang: Lang = 'id';
try {
  if (localStorage.getItem('bahasa') === 'en') lang = 'en';
} catch { /* penyimpanan diblokir */ }
const subs = new Set<() => void>();
export const getLang = () => lang;
export const tr = (x: T | string) => (typeof x === 'string' ? x : x[lang]);
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('bahasa', l); } catch { /* abaikan */ }
  subs.forEach((f) => f());
}
export const onLang = (f: () => void) => { subs.add(f); };
