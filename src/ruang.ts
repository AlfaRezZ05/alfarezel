import {
  Box3, Color, ImageBitmapLoader, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SRGBColorSpace,
  Quaternion, Texture, Vector2, Vector3, WebGLRenderer, type BufferGeometry, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { KARYA, TENTANG, type Id } from './content';
import { kepala } from './gambar';
import { buatHawa } from './hawa';
import { buatLayar, lompat, siapkanLayar, type Layar } from './layar';

const B = (x: number, y: number, z: number) => new Vector3(x, z, -y); // koordinat Blender -> three

interface Pose { t: Vector3; arah: Vector3; muat: [number, number] }
const POSE: Record<Id, Pose> = {
  aspects: { t: B(-0.27, 0.3, 0.93), arah: B(0.12, -1, 0.3), muat: [0.62, 0.5] },
  cephalo: { t: B(0.8, 0.58, 1.66), arah: B(-0.12, -1, 0.02), muat: [0.68, 0.82] },
  oralytic: { t: B(0.335, 0.14, 0.84), arah: B(-0.3, -1, 0.26), muat: [0.36, 0.33] },
  neon: { t: B(0.6, -0.1, 0.8), arah: B(-0.16, -1, 0.85), muat: [0.42, 0.26] },
  morgue: { t: B(1.3, 0.0, 0.62), arah: B(0.72, -1, 0.3), muat: [0.9, 1.0] },
  medidoc: { t: B(0.88, 0.2, 0.9), arah: B(-0.3, -1, 0.18), muat: [0.3, 0.34] },
  tunanetra: { t: B(-0.7, 0.28, 0.89), arah: B(0.26, -1, 0.12), muat: [0.42, 0.36] },
  tumor: { t: B(1.335, 0.6, 1.52), arah: B(-0.14, -1, 0), muat: [0.42, 0.48] },
  pohon: { t: B(0.14, -0.12, 0.77), arah: B(0.05, -0.62, 1), muat: [0.5, 0.36] },
  jam: { t: B(1.36, 0.6, 1.97), arah: B(-0.1, -1, -0.03), muat: [0.66, 0.4] },
  tentang: { t: B(-0.55, 0.6, 1.72), arah: B(0.1, -1, 0), muat: [1.6, 0.85] },
};
const FOV = 32;
/** jam dinding, dan titik dua merah di antara jam dan menit: pintu keluar dari ruangan */
const JAM = new Vector3(1.36, 1.97, -0.5618), TITIK = new Vector3(1.292, 1.9877, -0.5618);
/** benda yang boleh terangkat dari meja saat jadi pusat perhatian */
const MELAYANG = new Set(['aspects', 'oralytic', 'neon', 'medidoc', 'tunanetra', 'pohon']);
const TEGAK = new Vector3(0, 1, 0), MENDATAR = new Vector3(1, 0, 0);
const jepit = (v: number) => Math.min(1, Math.max(0, v));
const halus = (v: number) => { const c = Math.min(1, Math.max(0, v)); return c * c * c * (c * (c * 6 - 15) + 10); };

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const FRAG = `uniform sampler2D uSiang; uniform sampler2D uMalam; uniform float uMalamK; uniform float uTerang; uniform float uCampur; uniform float uNyala; varying vec2 vUv;
void main(){
  vec3 a = texture2D(uSiang, vUv).rgb; vec3 b = texture2D(uMalam, vUv).rgb;
  gl_FragColor = vec4(mix(a, b, uMalamK * uCampur) * uTerang * uNyala, 1.);
  #include <colorspace_fragment>
}`;

export type Klik = { jenis: 'karya'; id: Id } | { jenis: 'lampu' } | { jenis: 'kipas' } | { jenis: 'cangkir' };

export class Ruang {
  private r: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(FOV, 1, 0.05, 30);
  private node = new Map<string, Mesh>();
  private dasar = new Map<string, Vector3>();
  private malam = { value: 0 };
  private malamTuju = 0;
  private peta: Record<'uSiang' | 'uMalam', Record<'ruang' | 'benda', { value: Texture | null }>> = {
    uSiang: { ruang: { value: null }, benda: { value: null } }, uMalam: { ruang: { value: null }, benda: { value: null } },
  };
  private layar: Record<string, Layar> = {};
  private ray = new Raycaster();
  private ptr = new Vector2(9, 9);
  private ptrAda = false;
  private geser = 0; private geserTuju = 0; private batas = 0;
  private pos = new Vector3(); private tuju = new Vector3(); private off = new Vector2();
  private fokus: Id | null = null;
  private sorot: string | null = null;
  private lebar = 1; private tinggi = 1;
  private angkat = new Map<string, number>();
  private lompatan = new Map<string, number>();
  private kipas = 1; private kipasV = 0;
  private latar = new Color(); private gelap = new Color('#0d111b');
  private waktu = 0; private akhir = 0;
  private siap = false;
  /** 0 tertutup .. 1 terbuka */
  laci = 0; private laciK = 0;
  rahang = 0.5; private rahangK = 0.5;
  bicara = 0;
  panel = { w: 0, h: 0 };
  /** 0 = lampu ruangan mati (layar tetap menyala) */
  nyala = { value: 1 };
  private hawa: ReturnType<typeof buatHawa> | null = null;
  private awal = 1; private awalK = 1; private akhirT = 0; private akhirK = 0;
  /** kemiringan HP, -1..1. Dipakai kalau tidak ada tetikus. */
  miring: { x: number; y: number } | null = null;
  private get arahX() { return this.tenang ? 0 : this.ptrAda ? this.ptr.x : (this.miring?.x ?? 0); }
  private get arahY() { return this.tenang ? 0 : this.ptrAda ? this.ptr.y : (this.miring?.y ?? 0); }
  private jalur = 0; private jalurK = 0; private urutan: Id[] = [];
  private guling = 0; private digeser = false;
  private pusat = new Map<string, Vector3>(); private asalQ = new Map<string, Quaternion>(); private naik = new Map<string, number>();
  onKlik: (k: Klik) => void = () => {};
  onSorot: (nama: string | null, x: number, y: number) => void = () => {};

  constructor(private canvas: HTMLCanvasElement, private wadah: HTMLElement, private tenang: boolean) {
    this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setClearColor(new Color('#dfe8dc'));
    const kasar = matchMedia('(pointer: coarse)').matches;
    this.r.setPixelRatio(Math.min(devicePixelRatio, kasar ? 2 : 1.75));
  }

  private sudah = new Map<string, Promise<void>>();
  /** Suasana diunduh hanya saat dibutuhkan. */
  siapkan(m: 'day' | 'night') {
    if (!this.sudah.has(m)) this.sudah.set(m, this.muatPeta(m).catch(() => { this.sudah.delete(m); }));
    return this.sudah.get(m)!;
  }
  private async muatPeta(m: 'day' | 'night') {
    const L = new ImageBitmapLoader().setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), k = m === 'day' ? 'uSiang' : 'uMalam';
    await Promise.all((['ruang', 'benda'] as const).map(async (a) => {
      const t = new Texture(await L.loadAsync(`${import.meta.env.BASE_URL}ruang/${a}_${m}_2.webp`));
      t.flipY = false;
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy());
      t.needsUpdate = true;
      this.r.initTexture(t);
      this.peta[k][a].value = t;
    }));
  }

  async mulai(malam: boolean) {
    this.malamTuju = this.malam.value = malam ? 1 : 0;
    const gl = new GLTFLoader();
    gl.setMeshoptDecoder(MeshoptDecoder);
    const utama = malam ? 'night' : 'day';
    const [g] = await Promise.all([gl.loadAsync(`${import.meta.env.BASE_URL}ruang/ruang.glb`), this.siapkan(utama), kepala.siap, siapkanLayar()]);
    const isi = this.peta[malam ? 'uMalam' : 'uSiang'], kosong = this.peta[malam ? 'uSiang' : 'uMalam'];
    kosong.ruang.value = isi.ruang.value;
    kosong.benda.value = isi.benda.value;
    this.layar = buatLayar(this.tenang);

    const milik = new Map<string, Klik>();
    for (const k of [...KARYA, TENTANG]) for (const n of k.nodes) milik.set(n, { jenis: 'karya', id: k.id });
    milik.set('lamp', { jenis: 'lampu' }).set('fan', { jenis: 'kipas' }).set('fan_blades', { jenis: 'kipas' }).set('mug', { jenis: 'cangkir' });

    const meshes: Mesh[] = [];
    g.scene.traverse((o: Object3D) => { if ((o as Mesh).isMesh) meshes.push(o as Mesh); });
    for (const m of meshes) {
      const nama = m.name || m.parent!.name;
      if (nama.startsWith('screen_')) {
        m.material = new MeshBasicMaterial({ map: this.layar[nama].tekstur, toneMapped: false });
      } else {
        const a = nama === 'room' || nama === 'name' ? 'ruang' : 'benda';
        m.material = new ShaderMaterial({
          vertexShader: VERT, fragmentShader: FRAG,
          uniforms: { uSiang: this.peta.uSiang[a], uMalam: this.peta.uMalam[a], uMalamK: this.malam, uTerang: { value: 1 }, uNyala: this.nyala, uCampur: { value: nama === 'name' ? 0.72 : 1 } },
        });
      }
      m.userData.klik = milik.get(nama) ?? null;
      m.userData.nama = nama;
      this.node.set(nama, m);
      this.dasar.set(nama, m.position.clone());
      (m.geometry as BufferGeometry).computeBoundingSphere();
    }
    this.scene.add(g.scene);
    if (!this.tenang) { this.hawa = buatHawa(this.malam, this.nyala, new Vector3(-0.744, 1.235, -0.237), new Vector3(-0.665, 0.855, -0.02)); this.scene.add(this.hawa.g); }
    g.scene.updateMatrixWorld(true);
    for (const [nama, m] of this.node) this.asalQ.set(nama, m.quaternion.clone());
    for (const k of KARYA) {
      const b = new Box3();
      for (const n of k.nodes) if (this.node.has(n)) b.expandByObject(this.node.get(n)!);
      this.pusat.set(k.id, b.getCenter(new Vector3()));
    }
    this.pasang();
    this.ukur();
    this.pos.copy(this.home().p); this.tuju.copy(this.home().t);
    this.siap = true;
    this.akhir = performance.now();
    this.bingkai(0);
    if (!this.diam) this.jeda(false);
  }

  /* ---------- masukan ---------- */
  private pasang() {
    new ResizeObserver(() => this.ukur()).observe(this.wadah);
    const c = this.canvas;
    let turun: { x: number; y: number; g: number } | null = null, seret = false;
    const set = (e: PointerEvent) => {
      const b = c.getBoundingClientRect();
      this.ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    };
    c.addEventListener('pointerdown', (e) => { set(e); turun = { x: e.clientX, y: e.clientY, g: this.geserTuju }; seret = false; });
    c.addEventListener('pointermove', (e) => {
      set(e);
      if (e.pointerType === 'mouse') { this.ptrAda = true; this.cekSorot(e); }
      if (turun && Math.hypot(e.clientX - turun.x, e.clientY - turun.y) > 7) seret = true;
      if (turun && seret && !this.fokus && this.batas > 0) {
        this.digeser = true;
        this.geserTuju = Math.max(-this.batas, Math.min(this.batas, turun.g - ((e.clientX - turun.x) / this.lebar) * 1.9));
      }
    });
    addEventListener('pointerup', () => { setTimeout(() => (turun = null)); });
    c.addEventListener('pointerleave', () => { this.ptrAda = false; this.sorot = null; this.onSorot(null, 0, 0); });
    c.addEventListener('click', (e) => {
      if (seret) return;
      const b = c.getBoundingClientRect();
      this.ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      const m = this.kena();
      if (m) this.onKlik(m.userData.klik as Klik);
    });
  }

  private kena(): Mesh | null {
    this.ray.setFromCamera(this.ptr, this.cam);
    const h = this.ray.intersectObjects([...this.node.values()].filter((m) => m.userData.nama !== 'room' && m.visible), false);
    for (const x of h) {
      const m = x.object as Mesh;
      return m.userData.klik ? m : null;
    }
    return null;
  }

  private cekSorot(e: PointerEvent) {
    const m = this.kena();
    const kunci = m ? this.kunci(m.userData.klik) : null;
    this.sorot = kunci;
    this.canvas.style.cursor = m ? 'pointer' : this.batas > 0 && !this.fokus ? 'grab' : 'default';
    this.onSorot(kunci, e.clientX, e.clientY);
  }
  private kunci(k: Klik) { return k.jenis === 'karya' ? k.id : k.jenis; }

  /* ---------- kendali dari luar ---------- */
  private diam = false;
  /** hentikan gambar saat ruangan tidak terlihat */
  jeda(b: boolean) {
    this.diam = b;
    if (this.siap) this.r.setAnimationLoop(b ? null : (t) => this.putar(t));
  }
  setMalam(b: boolean) { void this.siapkan(b ? 'night' : 'day').then(() => { if (this.mau === b) this.malamTuju = b ? 1 : 0; }); this.mau = b; }
  private mau = true;
  setFokus(id: Id | null) { this.fokus = id; }
  /** posisi kamera di sepanjang tur: 0 = seluruh ruangan, 1..n = benda, n+1 = seluruh ruangan lagi */
  setJalur(v: number, urutan: Id[]) { this.jalur = v; this.urutan = urutan; }
  /** 0 = tepat di depan jam dinding, 1 = seluruh ruangan */
  setAwal(v: number) { this.awal = this.tenang ? 1 : v; }
  /** 0 = seluruh ruangan, 1 = layar penuh oleh merahnya angka jam */
  setAkhir(v: number) { this.akhirT = this.tenang ? 0 : v; lompat.detik = v > 0.6 ? ((v - 0.6) / 0.4) ** 3 * 9e5 : 0; }
  private aktif(): Id | null { return this.fokus ?? this.urutan[Math.round(this.jalurK) - 1] ?? null; }
  /** sorotan dari daftar proyek di bawah */
  tandai(id: Id | null) { this.sorot = id; }
  putarKipas() { this.kipas = (this.kipas + 1) % 4; return this.kipas; }
  loncat(k: string, tunda = 0) { this.lompatan.set(k, -tunda); }
  sapa() {
    if (this.tenang) return;
    ['tunanetra', 'cangkir', 'aspects', 'pohon', 'oralytic', 'neon', 'medidoc'].forEach((k, i) => this.loncat(k, i * 0.09));
    setTimeout(() => (this.laci = 0.35), 750);
    setTimeout(() => { if (this.fokus !== 'morgue') this.laci = 0; }, 1500);
  }

  /* ---------- kamera ---------- */
  private ukur() {
    const w = this.wadah.clientWidth, h = this.wadah.clientHeight;
    if (!w || !h) return;
    this.lebar = w; this.tinggi = h;
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    const tegak = w / h < 1.25;
    const terlihat = 2.7 * (w / h);
    this.batas = tegak ? Math.max(0, (3.5 - terlihat) / 2) : 0;
    if (tegak && !this.siap) {
      this.geserTuju = Math.max(-this.batas, -0.68);
      this.geser = this.tenang ? this.geserTuju : this.batas;
    }
    this.geserTuju = Math.max(-this.batas, Math.min(this.batas, this.geserTuju));
  }

  private home() {
    const asp = this.lebar / this.tinggi, k = 2 * Math.tan((FOV * Math.PI) / 360);
    const tegak = asp < 1.25;
    const jarak = tegak ? 2.7 / k : Math.max(1.98 / k, Math.min(3.7, 1.98 * asp) / (k * asp));
    const x = 0.12 + this.geser;
    const px = this.arahX, py = this.arahY;
    return {
      p: new Vector3(x + px * 0.16, 1.42 + py * 0.07, -0.42 + jarak),
      t: new Vector3(x, tegak ? 1.16 : 1.21, -0.42),
    };
  }

  private pose(id: Id | null, w: number, h: number) {
    // di layar tegak judul menutupi bagian bawah, jadi meja digeser naik
    if (!id) return { ...this.home(), ox: 0, oy: this.lebar / this.tinggi < 1.25 ? this.tinggi * 0.13 : 0 };
    const P = POSE[id];
    const fx = Math.max(0.3, 1 - w / this.lebar), fy = Math.max(0.28, 1 - h / this.tinggi);
    const k = 2 * Math.tan((FOV * Math.PI) / 360), asp = this.lebar / this.tinggi;
    const d = Math.max(P.muat[1] / (k * fy), P.muat[0] / (k * asp * fx)) * 1.06;
    const a = P.arah.clone().normalize();
    a.x += this.arahX * 0.12; a.y += this.arahY * 0.06;
    return { p: P.t.clone().addScaledVector(a.normalize(), d), t: P.t, ox: w / 2, oy: h / 2 };
  }
  private mundur(v: number) {
    const H = this.pose(null, 0, 0), asp = this.lebar / this.tinggi, k = 2 * Math.tan((FOV * Math.PI) / 360);
    const mula = JAM.clone(); mula.z += Math.max(0.52 / (k * asp), 0.24 / k);
    // menjauh dengan laju yang terasa tetap di mata, bukan tetap dalam meter
    const e = halus(v), g = (Math.exp(e * 2.1) - 1) / (Math.exp(2.1) - 1), q = 1 - (1 - g) ** 1.5;
    this.guling = Math.sin(e * Math.PI) * -0.05;
    return { p: mula.lerp(H.p, g), t: JAM.clone().lerp(H.t, q), ox: 0, oy: H.oy * g };
  }
  private menyelam(v: number) {
    const H = this.pose(null, 0, 0), asp = this.lebar / this.tinggi, k = 2 * Math.tan((FOV * Math.PI) / 360);
    const arah = H.p.clone().sub(H.t), d0 = arah.length(), d1 = 0.006 / (k * Math.max(1, asp));
    // tiga babak: mendekat ke jam, menahan napas di depannya, lalu jatuh ke titik merahnya
    const dekat = Math.max(0.66 / (k * asp), 0.42 / k), a = halus(v / 0.36), b = jepit((v - 0.36) / 0.26), c = jepit((v - 0.62) / 0.38);
    const jarak = v < 0.36 ? d0 * (dekat / d0) ** a : v < 0.62 ? dekat * (1 - 0.16 * b) : dekat * 0.84 * (d1 / (dekat * 0.84)) ** (c * c * (1.6 - 0.6 * c));
    const t = H.t.clone().lerp(JAM, a).lerp(TITIK, halus(c / 0.5));
    arah.normalize().lerp(new Vector3(0, 0, 1), a).normalize();
    this.guling = Math.sin(a * Math.PI) * 0.06 + c * c * 0.5;
    return { p: t.clone().addScaledVector(arah, jarak), t, ox: 0, oy: H.oy * (1 - a) };
  }
  private sasaran() {
    this.guling = 0;
    if (this.fokus) return this.pose(this.fokus, this.panel.w, this.panel.h);
    if (this.akhirK > 0.0004) return this.menyelam(this.akhirK);
    if (this.awalK < 0.9996) return this.mundur(this.awalK);
    const i = Math.floor(this.jalurK), u = this.tenang ? Math.round(this.jalurK - i) : halus((this.jalurK - i - 0.22) / 0.56);
    const w = 0, h = this.panel.h;
    const A = this.pose(this.urutan[i - 1] ?? null, w, h);
    if (u === 0) return A;
    const Z = this.pose(this.urutan[i] ?? null, w, h), l = Math.sin(u * Math.PI);
    const jauh = Math.min(1, A.p.distanceTo(Z.p));
    const p = A.p.clone().lerp(Z.p, u); p.z += l * 0.55 * jauh; p.y += l * 0.16 * jauh;
    this.guling = l * 0.07 * jauh * Math.sign(A.t.x - Z.t.x || 1);
    return { p, t: A.t.clone().lerp(Z.t, u), ox: A.ox + (Z.ox - A.ox) * u, oy: A.oy + (Z.oy - A.oy) * u };
  }

  private bingkai(dt: number) {
    if (dt) this.geser += (this.geserTuju - this.geser) * (1 - Math.exp(-dt * (this.digeser ? 9 : 1.9)));
    this.jalurK += (this.jalur - this.jalurK) * (dt && !this.tenang ? 1 - Math.exp(-dt * 6) : 1);
    const ikut = dt && !this.tenang ? 1 - Math.exp(-dt * 11) : 1;
    this.awalK += (this.awal - this.awalK) * ikut; this.akhirK += (this.akhirT - this.akhirK) * ikut;
    const s = this.sasaran(), tepat = !this.fokus && (this.awalK < 0.9996 || this.akhirK > 0.0004);
    const k = !dt || this.tenang || tepat ? 1 : 1 - Math.exp(-dt * (this.fokus ? 3.6 : this.jalurK > 0.02 ? 9 : 4));
    this.pos.lerp(s.p, k); this.tuju.lerp(s.t, k);
    this.off.x += (s.ox - this.off.x) * k; this.off.y += (s.oy - this.off.y) * k;
    this.cam.position.copy(this.pos);
    this.cam.lookAt(this.tuju);
    this.cam.rotateZ(this.guling);
    this.cam.near = Math.min(0.05, this.pos.distanceTo(this.tuju) * 0.4);
    if (Math.abs(this.off.x) + Math.abs(this.off.y) > 0.5) this.cam.setViewOffset(this.lebar, this.tinggi, this.off.x, this.off.y, this.lebar, this.tinggi);
    else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }

  /* ---------- putaran utama ---------- */
  private putar(now: number) {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.akhir) / 1000));
    this.akhir = now; this.waktu += dt;
    const lembut = (v: number) => 1 - Math.exp(-dt * v);
    this.malam.value += (this.malamTuju * (this.aktif() === 'morgue' ? 0.72 : 1) - this.malam.value) * lembut(5);
    // di HP ruangan lebih lebar dari layar: kamera menyapu pelan sampai pengunjung menggesernya sendiri
    if (this.batas > 0 && !this.digeser && !this.tenang && !this.fokus && this.jalurK < 0.4 && this.akhirK < 0.01) this.geserTuju = -Math.cos(this.waktu * 0.32) * this.batas * 0.8;
    this.bingkai(dt);

    for (const n in this.layar) this.layar[n].langkah?.(this.waktu, dt, this.aktif() === 'neon' && n === 'screen_console');
    const n = this.malam.value;
    this.r.setClearColor(this.latar.set('#1a4a44').lerp(this.gelap, n));
    const ny = this.nyala.value;
    this.warna('screen_notebook', (1 - n * 0.3) * ny, (1 - n * 0.47) * ny, (1 - n * 0.6) * ny);
    this.warna('screen_film', (0.95 - n * 0.6) * ny, (0.95 - n * 0.58) * ny, (0.95 - n * 0.5) * ny);
    this.warna('screen_lightbox', 0.96 + n * 0.04, 0.98 + n * 0.02, 1);

    for (const [k, t] of this.lompatan) {
      const u = t + dt;
      if (u > 0.5) this.lompatan.delete(k); else this.lompatan.set(k, u);
    }
    for (const [nama, m] of this.node) {
      const klik = m.userData.klik as Klik | null;
      if (!klik) continue;
      const kunci = this.kunci(klik), aktif = this.sorot === kunci && this.fokus !== kunci;
      const a = (this.angkat.get(nama) ?? 0) + ((aktif ? 1 : 0) - (this.angkat.get(nama) ?? 0)) * lembut(14);
      this.angkat.set(nama, a);
      const u = (m.material as ShaderMaterial).uniforms;
      if (u) u.uTerang.value = (1 + a * 0.16);
      const d = this.dasar.get(nama)!;
      const diMeja = !['morgue', 'kipas', 'lampu', 'tentang', 'cephalo', 'tumor', 'jam'].includes(kunci);
      const l = this.lompatan.get(kunci) ?? -1;
      const y = diMeja ? a * 0.008 + (l > 0 ? Math.sin((l / 0.5) * Math.PI) * 0.028 : 0) : 0;
      const z = kunci === 'tumor' || kunci === 'cephalo' || kunci === 'jam' ? a * 0.012 : 0;
      const id = klik.jenis === 'karya' ? klik.id : null;
      const tampil = id && MELAYANG.has(id) && this.aktif() === id && !this.tenang ? 1 : 0;
      const nk = (this.naik.get(nama) ?? 0) + (tampil - (this.naik.get(nama) ?? 0)) * lembut(3.2);
      this.naik.set(nama, nk);
      if (nama === 'drawer') {
        const b = Math.max(this.laci, !this.fokus && this.aktif() === 'morgue' ? 0.75 : this.sorot === 'morgue' && !this.fokus ? 0.3 : 0);
        this.laciK += (b - this.laciK) * lembut(this.tenang ? 60 : 5);
        m.position.set(d.x, d.y, d.z + this.laciK * 0.34);
      } else if (nk > 0.001) {
        // seluruh bagian benda berputar mengelilingi pusat yang sama
        const c = this.pusat.get(id!)!, gy = nk * (Math.sin(this.waktu * 0.9) * 0.13 + this.arahX * 0.28), gx = nk * (Math.cos(this.waktu * 0.7) * 0.05 - this.arahY * 0.12);
        const q = new Quaternion().setFromAxisAngle(TEGAK, gy).multiply(new Quaternion().setFromAxisAngle(MENDATAR, gx));
        m.position.copy(d).sub(c).applyQuaternion(q).add(c);
        m.position.y += y + nk * (0.013 + Math.sin(this.waktu * 1.5) * 0.004);
        m.quaternion.copy(q).multiply(this.asalQ.get(nama)!);
        m.userData.putar = true;
      } else {
        m.position.set(d.x, d.y + y, d.z + z);
        if (m.userData.putar) { m.quaternion.copy(this.asalQ.get(nama)!); m.userData.putar = false; }
      }
    }
    const jaw = this.node.get('jaw_upper');
    if (jaw) {
      const mau = !this.fokus && !this.tenang && (this.sorot === 'oralytic' || this.aktif() === 'oralytic') ? 0.45 + Math.sin(this.waktu * (this.sorot === 'oralytic' ? 11 : 3)) * 0.35 : this.rahang;
      this.rahangK += (mau - this.rahangK) * lembut(18);
      if (!jaw.userData.putar) jaw.quaternion.copy(this.asalQ.get('jaw_upper')!);
      jaw.rotateX(0.3 - this.rahangK * 0.56);
    }
    const bl = this.node.get('fan_blades');
    if (bl) {
      this.kipasV += ((this.tenang ? 0 : [0, 5, 11, 22][this.kipas]) - this.kipasV) * lembut(1.6);
      bl.rotateY(this.kipasV * dt);
    }
    const sp = this.node.get('speaker_cone');
    if (sp && this.bicara > 0) sp.position.z += Math.sin(this.waktu * 90) * 0.0022;
    this.hawa?.langkah(this.waktu, this.r.getPixelRatio());
    this.r.render(this.scene, this.cam);
  }

  private warna(n: string, r: number, g: number, b: number) {
    ((this.node.get(n)?.material as MeshBasicMaterial | undefined)?.color)?.setRGB(r, g, b);
  }
}
