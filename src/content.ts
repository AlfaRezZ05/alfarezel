export type Id =
  | 'aspects' | 'cephalo' | 'oralytic' | 'morgue' | 'neon'
  | 'medidoc' | 'tunanetra' | 'tumor' | 'pohon' | 'jam' | 'tentang';

export interface Karya {
  id: Id;
  /** node 3D yang membuka karya ini */
  nodes: string[];
  benda: string;
  judul: string;
  ringkas: string;
  isi: string[];
  fakta: [string, string][];
  repo?: string;
  demo?: string;
}

const PART = 'My part', TOOLS = 'Built with', WHEN = 'Last updated', DATA = 'Data';
const GH = 'https://github.com/AlfaRezZ05/';

export const KARYA: Karya[] = [
  {
    id: 'aspects', nodes: ['laptop', 'screen_laptop'], benda: 'Laptop',
    judul: 'Auto-ASPECTS',
    ringkas: 'Scores stroke damage on a CT scan, from 0 to 10.',
    isi: [
      'ER doctors score stroke scans from 0 to 10. The early signs are really faint, so two doctors can look at the same scan and come up with different numbers.',
      'My program strips out the skull, straightens the head, finds the right slices, then compares the left and right side of the brain in ten areas.',
    ],
    fakta: [[DATA, '112 patients, 10,165 CT slices (CPAISD)'], [TOOLS, 'Python, PyTorch, scikit-learn'], [WHEN, 'December 2026']],
    repo: GH + 'auto-aspects-ncct',
  },
  {
    id: 'cephalo', nodes: ['lightbox', 'screen_lightbox'], benda: 'X-ray viewer',
    judul: 'SIMRS Cephalo',
    ringkas: 'Finds the points orthodontists measure on a skull X-ray.',
    isi: [
      'Before you get braces, someone marks a set of points on a side X-ray of your head, one at a time. This portal sends the image to an AI model and shows you the points it finds.',
      'It also has a lung clinic module that keeps track of TB patients and how far along they are in treatment.',
    ],
    fakta: [[TOOLS, 'PHP, MySQL / PostgreSQL, Python, TensorFlow'], [WHEN, 'June 2026']],
    repo: GH + 'simrs-cephalo',
    demo: 'https://simrs-cephalo.vercel.app',
  },
  {
    id: 'oralytic', nodes: ['teeth', 'jaw_upper'], benda: 'Dental cast',
    judul: 'Oralytic',
    ringkas: 'Checks teeth from a phone photo. A clinician gets the last word.',
    isi: [
      'A web app that screens children and pregnant women for mouth problems and stunting risk. All it needs is a phone photo.',
      'The AI says how sure it is about each thing it spots. The report stays locked until a health worker has approved or corrected every one.',
    ],
    fakta: [[PART, 'Front end'], [TOOLS, 'React, TypeScript, Tailwind CSS'], [WHEN, 'November 2026']],
    repo: GH + 'oralytic-frontend',
  },
  {
    id: 'neon', nodes: ['console', 'screen_console'], benda: 'Game console',
    judul: 'Neon Vortex',
    ringkas: 'An arena shooter I wrote in Rust.',
    isi: [
      'The full game runs at 60 FPS on desktop, with six kinds of enemies, a boss every five waves and twelve upgrades you can stack. The one above is a small version for the browser.',
      'The game logic runs separately from the graphics, so the same seed always plays out the same way. That makes it a lot easier to test.',
    ],
    fakta: [[TOOLS, 'Rust, Macroquad, OpenGL'], [WHEN, 'December 2026']],
    repo: GH + 'neon-vortex',
  },
  {
    id: 'morgue', nodes: ['cabinet', 'drawer', 'screen_cabinet'], benda: 'Cold cabinet',
    judul: 'SIMRS Morgue',
    ringkas: 'Software for running a hospital morgue.',
    isi: [
      'Six staff roles share one system here, from the moment someone is brought in until their family takes them home.',
      'I did the 3D view of the 10 beds and 4 cooling units, the interface, the ambulance schedule, and the part that keeps every open tab in sync.',
    ],
    fakta: [[PART, 'Interface and 3D, in a student team'], [TOOLS, 'React, TypeScript, Three.js'], [WHEN, 'December 2026']],
    repo: GH + 'simrs-morgue',
  },
  {
    id: 'medidoc', nodes: ['phone', 'screen_phone'], benda: 'Phone',
    judul: 'MediDoc',
    ringkas: 'Keeps medical photos out of your camera roll.',
    isi: [
      'Wound photos tend to end up right next to your holiday pictures. MediDoc sorts them by case, with a category and notes, and locks them behind a PIN or fingerprint.',
    ],
    fakta: [[TOOLS, 'Flutter, Dart, SQLite'], [WHEN, 'March 2026']],
    repo: GH + 'MediDoc-App',
  },
  {
    id: 'tunanetra', nodes: ['speaker', 'speaker_cone'], benda: 'Speaker',
    judul: 'Tunanetra Web',
    ringkas: 'Reads out loud whatever you type.',
    isi: [
      'Tunanetra is Indonesian for blind. If you can’t see the screen, you still want to know what you just typed, so this page says every word as you write it. The whole thing is one HTML file.',
    ],
    fakta: [[TOOLS, 'HTML, JavaScript, Web Speech API'], [WHEN, 'June 2025']],
    repo: GH + 'Tunanetra-Web',
  },
  {
    id: 'tumor', nodes: ['film', 'screen_film'], benda: 'MRI film',
    judul: 'Brain Tumor Classification',
    ringkas: 'Teaching ResNet50 to tell brain tumors apart.',
    isi: [
      'A team project. We wanted to know if the model gets better when every tumor type has the same number of images, so we trained it both ways and compared.',
      'Grad-CAM shows which part of the scan the model was looking at, so you can check its answer yourself.',
    ],
    fakta: [[PART, 'Team member'], [TOOLS, 'Python, PyTorch'], [WHEN, 'June 2026']],
    repo: GH + 'tumorclass_resnet50',
  },
  {
    id: 'pohon', nodes: ['notebook', 'screen_notebook'], benda: 'Notebook',
    judul: 'Decision Tree ID3',
    ringkas: 'A decision tree I worked out on paper first.',
    isi: [
      'Homework. I did the entropy and information gain by hand, then wrote the program to see if it grew the same tree. There are only 15 rows of data, so please don’t diagnose anyone with it.',
    ],
    fakta: [['Training accuracy', '11 out of 15'], [TOOLS, 'Python, Graphviz, LaTeX'], [WHEN, 'December 2026']],
    repo: GH + 'tugas_decision_tree',
  },
  {
    id: 'jam', nodes: ['clock', 'screen_clock'], benda: 'Wall clock',
    judul: 'Portfolio (2024)',
    ringkas: 'My first repo. It’s a clock.',
    isi: [
      'I called it Portfolio, but it was two files and a digital clock. I put it up in February 2024. Now it hangs on this wall, and it still tells the right time.',
    ],
    fakta: [[TOOLS, 'HTML, CSS, JavaScript'], [WHEN, 'February 2024']],
    repo: GH + 'Portfolio',
  },
];

export const TENTANG = {
  id: 'tentang' as const,
  nodes: ['name'],
  benda: 'About me',
  judul: 'Muhammad Alfarezel',
  isi: [
    'Hi, I’m Alfarezel. I’ve been studying Medical Technology at ITS in Surabaya since 2024.',
    'So far I’ve built things for a dental clinic, an emergency room and a morgue. Some of it handles the paperwork. Some of it is AI that reads scans.',
    'The rest of the time I make games in Rust and mess around with Linux.',
  ],
};

export const KONTAK: [string, string, string][] = [
  ['Email', 'razerel05@gmail.com', 'mailto:razerel05@gmail.com'],
  ['Instagram', '@alfa_rezel00', 'https://instagram.com/alfa_rezel00'],
  ['GitHub', 'AlfaRezZ05', 'https://github.com/AlfaRezZ05'],
];

export const UI = {
  kenal: 'I study Medical Technology in Surabaya, and I build software for hospitals.',
  sabuk: 'Medical Technology',
  menu: [['tentang', 'About'], ['proyek', 'Projects'], ['kontak', 'Contact']] as [string, string][],
  tentang: 'About me',
  fotoPembuka: 'Alfarezel in his ITS university blazer, arms crossed',
  fotoPanggung: 'Black and white photo of Alfarezel speaking into a radio',
  fotoKontak: 'Alfarezel in a black collarless shirt',
  meja: 'My desk',
  mejaIsi: 'Most things on it are projects. Click one and it opens.',
  coba: 'Try it',
  sisa: 'And four smaller ones',
  jamPertama: 'That clock was my first GitHub repo, back in February 2024.',
  maju: 'Okay, let’s fast forward.',
  hujan: (n: number) => `${n} years later, and it’s still raining.`,
  rumahSakit: 'Hospitals still run on software. Someone still has to fix it.',
  siber: ['Still on call.', 'Same me, better glasses.'],
  fotoSiber: 'Neon vector illustration of Alfarezel wearing a glowing visor and speaking into a radio',
  suara: 'Sound', suaraMati: 'Mute',
  namamu: 'What’s your name?', ketik: 'type it here', sapa: 'Say hi', halo: 'Hi,',
  subjek: 'Hi Alfarezel, it’s ',
  terakhir: 'Last pushed to',
  malam: 'Lights off', siang: 'Let the sun in',
  tutup: 'Close',
  repo: 'See the code on GitHub',
  demo: 'Open the live portal',
  berikut: 'Next',
  kontak: ['Got an idea?', 'Tell me.'],
  kipas: 'Fan', lampu: 'Desk lamp',
};
