import {
  BufferAttribute, BufferGeometry, ClampToEdgeWrapping, LinearFilter, Mesh, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial,
  CanvasTexture, Texture, TextureLoader, Vector2, Vector3, Vector4, WebGLRenderer, DataTexture, type IUniform,
} from 'three';

/**
 * Panggung foto: satu kanvas tetap di belakang teks.
 * Foto hancur menjadi kotak-kotak kecil, terbang, lalu tersusun menjadi foto berikutnya.
 * Satuan dunia sama dengan piksel layar pada z = 0.
 */
const FOV = 38;
const UMUM = /* glsl */ `
precision highp float;
uniform vec2 uRes, uGrid; uniform vec4 uSX, uSY; uniform float uT, uJam;
float acak(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float nois(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(acak(i), acak(i+vec2(1,0)), f.x), mix(acak(i+vec2(0,1)), acak(i+vec2(1,1)), f.x), f.y); }
// kapan sebuah titik di layar mulai lepas (0 .. 0.64)
float lepas(vec2 pos, vec2 sel){ vec2 q = pos / uRes;
  return .6 * clamp(.62 * nois(q * vec2(5., 4.) + 3.7) + .5 * (.5 - q.x) * .9, 0.01, 1.) + .035 * acak(sel); }
float laju(vec2 uv){ vec2 s = floor(uv * uGrid); vec2 c = (s + .5) / uGrid;
  return clamp((uT - lepas(uSX.xy + (c - .5) * uSX.zw, s)) / .355, 0., 1.); }
`;

const VERT_BIDANG = `${UMUM} uniform vec4 uSlot; uniform vec3 uPutar; varying vec2 vUv; varying vec2 vPos;
void main(){ vUv = uv; vec2 p = uSlot.xy + (uv - .5) * uSlot.zw, r = p - uPutar.xy; float c = cos(uPutar.z), s = sin(uPutar.z);
  p = uPutar.xy + vec2(c * r.x - s * r.y, s * r.x + c * r.y); vPos = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 0., 1.); }`;

const FRAG_BIDANG = `${UMUM}
uniform sampler2D uFoto; uniform float uDatang, uPembuka, uPindai, uTerang; uniform vec2 uTikus, uGerak; uniform vec4 uSlot;
varying vec2 vUv; varying vec2 vPos;
void main(){
  float l = laju(vUv);
  if (uDatang > .5 ? l < .999 : l > .0001) discard;
  vec2 d = vPos - uTikus; float g = exp(-dot(d, d) / (190. * 190.));
  float yy = .5 - vPos.y / uRes.y;
  float dekat = exp(-abs(yy - uPindai) * 26.) * uPembuka * step(uPindai, 1.05);
  vec2 geser = -uGerak * g / uSlot.zw * 1.5;
  geser.x += dekat * (acak(vec2(floor(vPos.y / 5.), floor(uJam * 24.))) - .5) * .07;
  float pecah = (length(uGerak) * g * .22 + dekat * 14.) / uSlot.z;
  vec4 c = texture2D(uFoto, vUv + geser);
  c.r = texture2D(uFoto, vUv + geser + vec2(pecah, 0.)).r;
  c.b = texture2D(uFoto, vUv + geser - vec2(pecah, 0.)).b;
  if (uPembuka > .5) {
    // lampu sorot mengikuti kursor
    float s = exp(-dot(d, d) / (uRes.y * uRes.y * .16));
    c.rgb = max(c.rgb - .022, 0.) * mix(.42, 1.32, s);
    c.rgb *= mix(.2, 1., smoothstep(.8, .56, yy)); // nama harus terbaca di atas kemeja
    float belum = smoothstep(uPindai - .002, uPindai + .002, yy);
    vec2 k = fract(vPos / 7.) - .5; float lum = dot(c.rgb, vec3(.333));
    vec3 titik = vec3(1., .26, .15) * step(length(k), sqrt(lum) * .62) * .55;
    c.rgb = mix(c.rgb, titik, belum);
    c.rgb += vec3(1., .3, .17) * exp(-abs(yy - uPindai) * 420.) * step(uPindai, 1.05);
  } else c.rgb *= uTerang;
  gl_FragColor = c;
}`;

const FRAG_TIRAI = `${UMUM} uniform float uPindai; varying vec2 vPos;
void main(){
  vec2 s = floor(vPos / 11.), c = (s + .5) * 11.;
  if (uT > lepas(c, s)) discard;
  float yy = .5 - vPos.y / uRes.y;
  vec3 w = vec3(.016) + vec3(1., .3, .17) * exp(-abs(yy - uPindai) * 420.) * step(uPindai, 1.05) * .8;
  gl_FragColor = vec4(w, 1.);
}`;

const VERT_TITIK = `${UMUM} uniform sampler2D uX, uY; uniform float uD, uDpr, uTerang, uAdaX; varying vec4 vC;
void main(){
  vec2 uv = position.xy; float l = laju(uv); vec2 s = floor(uv * uGrid);
  if (l <= 0. || l >= 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
  vec3 r = vec3(acak(s), acak(s + 17.3), acak(s + 41.9));
  float e = l*l*(3. - 2.*l), p = sin(l * 3.14159);
  vec2 a = uSX.xy + (uv - .5) * uSX.zw, b = uSY.xy + (uv - .5) * uSY.zw;
  if (uAdaX < .5) a = b + vec2((r.x - .5) * uRes.x * .9, -uRes.y * (.35 + r.y * .5));
  vec2 q = mix(a, b, e);
  float w = uJam * .25;
  vec2 alir = vec2(nois(q / 260. + w) - .5, nois(q / 260. + 31. - w) - .5);
  q += p * (alir * uRes.y * .85 + (r.xy - .5) * vec2(uRes.x * .22, uRes.y * .3));
  float z = p * (r.z * r.z * 760. - 160.);
  vec4 cx = texture2D(uX, uv) * uAdaX, cy = texture2D(uY, uv); cy.rgb *= uTerang;
  vC = mix(cx, cy, smoothstep(.3, .8, l));
  vec4 mv = modelViewMatrix * vec4(q, z, 1.);
  gl_Position = projectionMatrix * mv;
  float sel = mix(uSX.w, uSY.w, e) / uGrid.y;
  gl_PointSize = sel * uDpr * mix(1.25, .45 + r.y * 1.1, p) * uD / -mv.z;
}`;
const FRAG_TITIK = `precision highp float; varying vec4 vC; void main(){ if (vC.a < .02) discard; gl_FragColor = vC; }`;

export interface Keadaan { pasang: 0 | 1 | 2; t1: number; t2: number; t3: number; zoom: number; geserB: number; perbesar: number; pindai: number }

/** Letak kaca jam tangan di foto almamater (0..1), ukurannya terhadap foto, dan kemiringannya. */
const KACA = { u: 0.4006, v: 0.5454, w: 0.064, h: 0.0222, miring: 0.206 };
/** Lubang di kaca jam, dalam piksel layar. Lewat lubang inilah ruangan terlihat. */
export interface Jendela { x: number; y: number; w: number; h: number; miring: number; potong: number }

export class Potret {
  private r: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(FOV, 1, 10, 6000);
  private foto: Texture[] = [];
  private kosong = new DataTexture(new Uint8Array(4), 1, 1);
  private u: Record<string, IUniform>;
  private bidang: Mesh[] = [];
  private tirai!: Mesh; private titik!: Points;
  private slot = [new Vector4(), new Vector4(), new Vector4(), new Vector4()];
  private putarB = new Vector3();
  private tulisan!: CanvasTexture; private kertas = document.createElement('canvas');
  jendela: Jendela = { x: 0, y: 0, w: 0, h: 0, miring: 0, potong: 0 };
  /** kemiringan HP, -1..1 */
  miring: { x: number; y: number } | null = null;
  private w = 1; private h = 1;
  private tikus = new Vector2(); private tikusTuju = new Vector2(); private gerak = new Vector2(); private adaTikus = false;
  s: Keadaan = { pasang: 0, t1: 0, t2: 0, t3: 0, zoom: 0, geserB: 0, perbesar: 1, pindai: -0.05 };
  diam = false;
  /** batas bawah teks di HP (piksel), supaya foto tidak menabraknya */
  tata = { kenal: 0, kontak: 0 };
  get slotPembuka() { return this.slot[0]; }

  constructor(canvas: HTMLCanvasElement, private tenang: boolean) {
    this.r = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.r.setClearColor(0, 0);
    const sempit = innerWidth < 821;
    const grid = sempit ? new Vector2(104, 210) : new Vector2(168, 340);
    this.u = {
      uRes: { value: new Vector2() }, uGrid: { value: grid }, uSX: { value: this.slot[0] }, uSY: { value: this.slot[1] }, uT: { value: 0 }, uJam: { value: 0 },
      uPindai: { value: -0.05 }, uTikus: { value: this.tikus }, uGerak: { value: this.gerak }, uTerang: { value: 1.1 },
      uX: { value: null }, uY: { value: null }, uD: { value: 1 }, uDpr: { value: 1 }, uAdaX: { value: 1 },
    };
    addEventListener('pointermove', (e) => { this.tikusTuju.set(e.clientX - this.w / 2, this.h / 2 - e.clientY); if (!this.adaTikus) this.tikus.copy(this.tikusTuju); this.adaTikus = e.pointerType === 'mouse'; }, { passive: true });
    new ResizeObserver(() => this.ukur()).observe(canvas);
  }

  async muat(url: string[], siap: () => void) {
    const L = new TextureLoader();
    const satu = async (i: number) => {
      const t = await L.loadAsync(url[i]);
      t.premultiplyAlpha = true; t.generateMipmaps = true; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.magFilter = LinearFilter;
      this.r.initTexture(t);
      this.foto[i] = t;
    };
    await satu(0); // foto pembuka saja; yang lain menyusul
    const g = new PlaneGeometry(1, 1);
    const buat = (frag: string, u: Record<string, IUniform>) => {
      const m = new Mesh(g, new ShaderMaterial({ vertexShader: VERT_BIDANG, fragmentShader: frag, uniforms: { ...this.u, ...u }, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
      m.frustumCulled = false; this.scene.add(m); return m;
    };
    this.tirai = buat(FRAG_TIRAI, { uSlot: { value: new Vector4() }, uPutar: { value: new Vector3() } });
    this.kertas.width = 512; this.kertas.height = 1040;
    this.tulisan = new CanvasTexture(this.kertas); this.tulisan.premultiplyAlpha = true;
    this.foto[3] = this.tulisan;
    for (let i = 0; i < 4; i++) this.bidang.push(buat(FRAG_BIDANG, { uFoto: { value: this.foto[i] ?? this.kosong }, uSlot: { value: this.slot[i] }, uDatang: { value: i ? 1 : 0 }, uPembuka: { value: i ? 0 : 1 }, uPutar: { value: i === 1 ? this.putarB : new Vector3() } }));
    const { x: gx, y: gy } = this.u.uGrid.value as Vector2, a = new Float32Array(gx * gy * 3);
    for (let i = 0, k = 0; i < gx * gy; i++) { a[k++] = ((i % gx) + 0.5) / gx; a[k++] = (Math.floor(i / gx) + 0.5) / gy; a[k++] = 0; }
    const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(a, 3));
    this.titik = new Points(pg, new ShaderMaterial({ vertexShader: VERT_TITIK, fragmentShader: FRAG_TITIK, uniforms: this.u, transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false }));
    this.titik.frustumCulled = false; this.scene.add(this.titik);
    this.ukur();
    this.gambar(0, 0);
    siap();
    for (const i of [1, 2]) await satu(i).then(() => { (this.bidang[i].material as ShaderMaterial).uniforms.uFoto.value = this.foto[i]; }).catch(() => {});
  }

  private ukur() {
    const w = document.documentElement.clientWidth, h = this.r.domElement.clientHeight || innerHeight;
    this.w = w; this.h = h;
    const dpr = Math.min(devicePixelRatio, w < 821 ? 2 : 1.5);
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    const D = h / (2 * Math.tan((FOV * Math.PI) / 360));
    this.cam.aspect = w / h; this.cam.position.z = D; this.cam.far = D * 3; this.cam.updateProjectionMatrix();
    this.u.uRes.value.set(w, h); this.u.uD.value = D; this.u.uDpr.value = dpr;
    if (this.tirai) ((this.tirai.material as ShaderMaterial).uniforms.uSlot.value as Vector4).set(0, 0, w, h);
  }

  private susun() {
    const { w, h, s } = this, tegak = w < 821;
    const pas = (v: Vector4, W: number, rasio: number, cx: number, atas: number) => { const H = W * rasio; v.set(cx, h / 2 - atas - H / 2, W, H); };
    { const W = (tegak ? w * 1.22 : Math.max(w * 0.47, h * 0.7)) * s.perbesar, H = W * (2000 / 929);
      pas(this.slot[0], W, 2000 / 929, w / 2 - W / 2 + (tegak ? W * 0.1 : (s.perbesar - 1) * W * 0.5), (tegak ? Math.max(h * 0.12, this.tata.kenal + 6) : h * 0.1) - H * 0.14); }
    { const H = h * (tegak ? 0.98 + s.geserB * 0.14 : 1.3); pas(this.slot[1], (H * 780) / 1530, 1530 / 780, tegak ? 0 : s.geserB * w * 0.25, h * (tegak ? 0.1 : 0.12)); }
    { const atas = Math.max(h * 0.46, this.tata.kontak + 18), H = tegak ? Math.max((h - atas) * 1.5, w * 1.35) : h * 1.22; pas(this.slot[2], (H * 875) / 1500, 1500 / 875, tegak ? w * 0.04 : w * 0.235, tegak ? atas : h * 0.12);
      const L = tegak ? w * 0.92 : w * 0.46;
      this.slot[3].set(tegak ? 0 : w * 0.24, tegak ? -atas / 2 : 0, L, L * (1040 / 512)); this.ruangTulis = (tegak ? h - atas : h * 0.8) / L * 512 * 0.92; }
    this.dekatiJam();
  }

  private ruangTulis = 900;

  /** Dorong foto almamater ke arah kaca jam tangan sampai kacanya selebar layar. */
  private dekatiJam() {
    const { w, h } = this, b = this.slot[1], z = this.tenang ? 0 : this.s.zoom;
    const px = b.x + (KACA.u - 0.5) * b.z, py = b.y + (0.5 - KACA.v) * b.w, gw = KACA.w * b.z, gh = KACA.h * b.w;
    const maks = Math.max(w / gw, h / gh) * 1.02, skala = Math.exp(Math.log(maks) * z);
    const c = Math.min(1, z / 0.62), sisa = 1 - c * c * (3 - 2 * c), x = px * sisa, y = py * sisa;
    const m = Math.min(1, z * 1.25), lurus = m * m * (3 - 2 * m);
    b.set(x - (KACA.u - 0.5) * b.z * skala, y - (0.5 - KACA.v) * b.w * skala, b.z * skala, b.w * skala);
    this.putarB.set(x, y, KACA.miring * lurus);
    this.jendela = { x: w / 2 + x, y: h / 2 - y, w: gw * skala, h: gh * skala, miring: KACA.miring * (1 - lurus), potong: 0.24 * (1 - Math.max(0, (z - 0.8) / 0.2)) };
  }

  /** Tulis sapaan di kertas yang nanti disusun oleh partikel. Teksnya hanya digambar, tidak pernah dibaca sebagai kode. */
  tulis(baris: string[]) {
    const c = this.kertas.getContext('2d')!, W = 512, H = 1040;
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = "850 100px 'Archivo Variable', sans-serif";
    const lebar = Math.max(...baris.map((q) => c.measureText(q).width)), uk = Math.min((W * 0.96) / lebar * 100, this.ruangTulis / (baris.length * 0.92), 210);
    c.font = `850 ${uk}px 'Archivo Variable', sans-serif`;
    baris.forEach((q, i) => c.fillText(q, W / 2, H / 2 + (i - (baris.length - 1) / 2) * uk * 0.92));
    this.tulisan.needsUpdate = true;
  }

  gambar(t: number, dt: number) {
    if (this.diam || !this.titik) return;
    const { s, u } = this, k = 1 - Math.exp(-dt * 7);
    this.susun();
    if (!this.adaTikus && this.miring) this.tikusTuju.set(this.miring.x * this.w * 0.5, this.h * 0.12 + this.miring.y * this.h * 0.3);
    else if (!this.adaTikus) this.tikusTuju.set(this.w * (0.2 + 0.16 * Math.sin(t * 0.5)), this.h * (0.14 + 0.16 * Math.cos(t * 0.37)));
    const lx = this.tikus.x, ly = this.tikus.y;
    this.tikus.lerp(this.tikusTuju, k);
    this.gerak.lerp(new Vector2(this.tenang || !this.adaTikus ? 0 : (this.tikus.x - lx) * 3, this.tenang || !this.adaTikus ? 0 : (this.tikus.y - ly) * 3), 0.25);
    u.uJam.value = t; u.uPindai.value = s.pindai;
    const dua = s.pasang === 1, tiga = s.pasang === 2;
    let v = tiga ? s.t3 : dua ? s.t2 : s.t1; if (this.tenang) v = v > 0.5 ? 1 : 0;
    u.uT.value = v; u.uAdaX.value = dua ? 0 : 1;
    const x = tiga || dua ? 2 : 0, y = tiga ? 3 : dua ? 2 : 1;
    u.uSX.value = this.slot[x]; u.uSY.value = this.slot[y];
    u.uX.value = (dua ? this.kosong : this.foto[x]) ?? this.kosong; u.uY.value = this.foto[y] ?? this.kosong;
    const satu = !dua && !tiga;
    this.tirai.visible = this.bidang[0].visible = satu && v < 0.7;
    this.bidang[1].visible = satu && v > 0.3;
    this.bidang[2].visible = !!this.foto[2] && (dua ? v > 0.3 : tiga && v < 0.7);
    (this.bidang[2].material as ShaderMaterial).uniforms.uDatang.value = tiga ? 0 : 1;
    this.bidang[3].visible = tiga && v > 0.3;
    this.titik.visible = v > 0 && v < 1;
    this.r.render(this.scene, this.cam);
  }
}
