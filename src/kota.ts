import {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, DoubleSide, Group,
  InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter, LineSegments, Mesh, PerspectiveCamera, PlaneGeometry,
  Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderer, type IUniform, type Object3D,
} from 'three';

/**
 * Kota di masa depan. Semua bentuk, jendela, papan, hujan, dan genangan dibuat oleh kode; satu-satunya berkas yang diunduh
 * adalah dua gambar vektor untuk papan LED raksasa di ujung jalan.
 */
const jepit = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mulus = (a: number, b: number, v: number) => { const t = jepit((v - a) / (b - a)); return t * t * (3 - 2 * t); };
function pengacak(s: number) { return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- papan LED ---------- */
const PAPAN = { x: 10, y: 29, z: -238, t: 52, l: (52 * 929) / 2000 };
const KISI = new Vector2(232, 500);
/** lampu merah di ujung antena radio: titik LED yang jadi pintu keluar */
const LAMPU = { u: (Math.floor((248 / 929) * KISI.x) + 0.5) / KISI.x, v: (Math.floor((1 - 756 / 2000) * KISI.y) + 0.5) / KISI.y };
const BULAN = new Vector3(-88, 88, -430);

const UMUM = /* glsl */ `
precision highp float;
uniform float uJam, uMerah, uListrik, uPantul; uniform vec3 uArahBulan;
float ac(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(ac(i), ac(i+vec2(1,0)), f.x), mix(ac(i+vec2(0,1)), ac(i+vec2(1,1)), f.x), f.y); }
const vec3 MERAH = vec3(1., .263, .149);
vec3 kabut(vec3 d){ vec3 c = mix(vec3(.012, .026, .042), vec3(.045, .1, .125), exp(-abs(d.y) * 4.5));
  c += MERAH * (pow(max(dot(d, uArahBulan), 0.), 9.) * .34 + pow(max(dot(d, uArahBulan), 0.), 60.) * .3); return mix(c, MERAH, uMerah); }
vec3 berkabut(vec3 c, vec3 p, float k){ vec3 v = p - cameraPosition; float j = length(v); return mix(c, kabut(v / j), 1. - exp(-pow(j * .0088 * k, 1.25))); }
float nyala(float b){ float hidup = step(b, uListrik); float kedip = b > .86 ? .55 + .45 * step(.35, ac(vec2(floor(uJam * 11.), b * 91.))) : 1.; return hidup * kedip; }
`;

type U = Record<string, IUniform>;

/* ---------- gedung ---------- */
const VERT_GEDUNG = `${UMUM} attribute vec3 iPos, iUkur; attribute vec2 iSifat; uniform float uNaik; varying vec3 vP, vN, vL; varying vec2 vS; varying vec3 vU;
void main(){ float n = clamp(uNaik * 1.7 - iSifat.x * .7, 0., 1.); n = 1. - pow(1. - n, 3.);
  vec3 l = position * iUkur; l.y = (position.y + .5) * iUkur.y; vec3 p = l + iPos; p.y = l.y * n + iPos.y * n - (1. - n) * 2.;
  vL = l; vN = normal; vS = iSifat; vU = iUkur; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG_GEDUNG = `${UMUM} varying vec3 vP, vN, vL; varying vec2 vS; varying vec3 vU;
void main(){
  float s = vS.x, jenis = vS.y; bool sisi = abs(vN.x) > .5; vec2 q = vec2(sisi ? vL.z : vL.x, vL.y); float lebar = sisi ? vU.z : vU.x;
  vec3 c = vec3(.013, .021, .03) * (.7 + .8 * ac(vec2(s, 3.))); float tinggi = abs(vP.y);
  c *= .7 + .5 * ns(vec2(q.x * .6, q.y * .09) + s * 40.);
  if (jenis < .5 && abs(vN.y) < .5) {
    vec2 sel = vec2(1.35 + floor(s * 4.) * .42, 2.9 + fract(s * 7.) * .7); vec2 g = vec2(q.x + lebar * .5, q.y) / sel, id = floor(g), f = fract(g), fw = fwidth(g) + .001;
    float lb = .2 + .16 * fract(s * 13.), bw = .3;
    float m = smoothstep(lb - fw.x, lb + fw.x, f.x) * smoothstep(lb - fw.x, lb + fw.x, 1. - f.x) * smoothstep(bw - fw.y, bw + fw.y, f.y) * smoothstep(.14 - fw.y, .14 + fw.y, 1. - f.y);
    m = mix(m, (1. - 2. * lb) * .56, clamp(max(fw.x, fw.y) * 1.4 - .3, 0., 1.));
    float a = ac(id + s * 71.), b = ac(id * 1.7 + s * 19.);
    float hidup = step(.7 - .12 * s, a) * step(b * .92, uListrik);
    vec3 w = b < .52 ? vec3(1., .6, .26) : b < .8 ? vec3(.42, .82, .92) : b < .93 ? vec3(1., .9, .72) : MERAH;
    w *= .35 + .65 * ac(id + 9.); w *= .75 + .5 * f.y;
    float dekat = clamp(1. - max(fw.x, fw.y) * 14., 0., 1.); float tirai = ac(id + 41.);
    if (tirai < .4) w *= 1. - dekat * .5 * step(.5, fract(f.y * 13.)); else if (tirai < .6) w *= 1. - dekat * .75 * step(f.x, .3 + .3 * tirai);
    w *= 1. - dekat * .85 * step(abs(f.x - .5), .018); w *= 1. - dekat * .6 * step(abs(f.y - .52), .01);
    if (a > .985) w *= .6 + .4 * sin(uJam * 7. + a * 900.);
    c += m * (hidup * w * .95 + (1. - hidup) * vec3(.012, .024, .034));
    float tepi = min(q.x + lebar * .5, lebar * .5 - q.x);
    if (fract(s * 5.3) > .62) { vec3 k = fract(s * 9.1) > .5 ? vec3(.2, .95, .95) : fract(s * 9.1) > .22 ? MERAH : vec3(.92, 1., .2);
      c += k * (smoothstep(.16, .06, abs(tepi - .22)) + .16 * exp(-abs(tepi - .22) * 1.6)) * step(4., vL.y) * nyala(fract(s * 3.7)); }
    if (vL.y < 3.7) { float t = floor((q.x + lebar * .5) / 3.6), h = ac(vec2(t, s * 33.)); float x = fract((q.x + lebar * .5) / 3.6);
      vec3 k = h < .35 ? vec3(1., .72, .38) : h < .6 ? vec3(.6, .95, .95) : vec3(.02, .03, .04); float r = h < .6 ? 1. : .4 + .6 * step(.5, fract(vL.y * 5.));
      float rapat = clamp(1. - (fw.x + fw.y) * 9., 0., 1.); if (h < .6) { float rak = floor(vL.y / .62); float brg = ac(vec2(floor(x * 17. + ac(vec2(rak, t)) * 5.), rak + t * 7.));
        vec3 isi = .35 + .65 * cos(6.283 * (brg + vec3(0., .33, .67))); k = mix(k, k * isi * .55, rapat * step(.3, brg) * step(fract(vL.y / .62), .72)); k *= 1. - rapat * .8 * step(fract(vL.y / .62), .07); }
      c = mix(c, k * r * (.35 + .5 * smoothstep(0., 3., vL.y)) * step(h * .8, uListrik), step(.05, x) * step(x, .95) * step(vL.y, 3.1)); }
    c += (MERAH * ns(vec2(vP.z * .045, 1.)) * .8 + vec3(.1, .8, .85) * ns(vec2(vP.z * .05, 7.)) * .7) * exp(-vL.y * .085) * .1 * uListrik * (sisi ? 1. : .5);
  } else if (jenis < 1.5) c *= .55; else c = mix(vec3(.9, .3, .1), vec3(.1, .35, .6), step(.5, s)) * .13;
  c += vec3(.35, .1, .06) * max(vN.y, 0.) * .12;
  if (uPantul > .5) c *= (.42 + .5 * ns(vec2(vP.x * .7, vP.y * 1.3 + uJam * .6))) * exp(vP.y * .012);
  gl_FragColor = vec4(berkabut(c, vP, 1.), 1.);
}`;

/* ---------- papan nama ---------- */
interface Papan { t: string; l: number; h: number; g: 'neon' | 'kotak' | 'spanduk'; w: string; w2?: string; tegak?: boolean; kecil?: string }
const NAMA: Papan[] = [
  { t: 'KLINIK', l: 1.7, h: 7.4, g: 'neon', w: '#46f0ea', tegak: true }, { t: 'KOPI', l: 2, h: 6.2, g: 'neon', w: '#ff4326', tegak: true },
  { t: 'APOTEK', l: 1.6, h: 7.4, g: 'kotak', w: '#17b978', w2: '#f4fff8', tegak: true }, { t: 'KOST', l: 1.7, h: 5.4, g: 'kotak', w: '#e8ff3a', w2: '#0c0f12', tegak: true },
  { t: 'KARAOKE', l: 1.6, h: 8, g: 'neon', w: '#ff5fa2', tegak: true }, { t: 'BAKSO', l: 1.9, h: 6.8, g: 'kotak', w: '#ff4326', w2: '#fff3d6', tegak: true },
  { t: 'TAMBAL BAN', l: 3.8, h: 1.5, g: 'kotak', w: '#e8ff3a', w2: '#0c0f12', kecil: '24 JAM' }, { t: 'SERVIS HP', l: 3.8, h: 1.9, g: 'neon', w: '#46f0ea', kecil: '+ OTAK' },
  { t: 'ORALYTIC', l: 3.8, h: 1.5, g: 'kotak', w: '#f2fbff', w2: '#0b6a8c', kecil: 'DENTAL' }, { t: 'NEON VORTEX', l: 3.9, h: 1.6, g: 'neon', w: '#ff5fa2', kecil: 'ARCADE' },
  { t: 'MEDIDOC', l: 3.6, h: 1.4, g: 'kotak', w: '#0f6f86', w2: '#e9ffff' }, { t: 'SIMRS', l: 3, h: 1.6, g: 'neon', w: '#ffb347', kecil: 'MORGUE' },
  { t: 'ES TEH', l: 3.2, h: 1.5, g: 'neon', w: '#ffb347' }, { t: 'FOTOKOPI', l: 3.6, h: 1.3, g: 'kotak', w: '#1d4aa8', w2: '#ffffff' },
  { t: 'PECEL LELE', l: 4.4, h: 1.5, g: 'spanduk', w: '#ffd60a', w2: '#c81d11', kecil: 'ayam · bebek · tahu tempe' }, { t: 'WARUNG KOPI', l: 4.4, h: 1.4, g: 'spanduk', w: '#c81d11', w2: '#ffe9a8', kecil: 'wifi gratis' },
  { t: 'NASI GORENG', l: 4.4, h: 1.4, g: 'spanduk', w: '#0d6b3a', w2: '#ffe45e', kecil: 'gila · biasa' },
];
/** beri giliran ke browser supaya guliran tidak tersendat selama kota disiapkan */
const giliran = () => new Promise<void>((r) => setTimeout(r, 24));
async function buatAtlas() {
  const S = 2048, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d')!; const uv: [number, number, number, number][] = [];
  let px = 6, py = 6, baris = 0;
  for (const p of NAMA) {
    const k = p.tegak ? 108 : 118, w = Math.round(p.l * k), h = Math.round(p.h * k);
    if (px + w + 6 > S) { px = 6; py += baris + 10; baris = 0; }
    baris = Math.max(baris, h);
    x.save(); x.translate(px, py); x.beginPath(); x.rect(0, 0, w, h); x.clip();
    const neon = p.g === 'neon';
    x.fillStyle = neon ? '#05080c' : p.w; x.fillRect(0, 0, w, h);
    if (!neon && p.g === 'kotak') { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); x.fillStyle = g; x.fillRect(0, 0, w, h); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = neon ? '#fff' : p.w2!; x.strokeStyle = p.w;
    const tulis = (t: string, cx: number, cy: number, uk: number, maks: number) => {
      x.font = `850 ${uk}px 'Archivo Variable', 'Arial Black', sans-serif`;
      const l = x.measureText(t).width, sk = Math.min(1.25, maks / l);
      x.save(); x.translate(cx, cy); x.scale(sk, 1);
      if (neon) { x.shadowColor = p.w; x.lineWidth = uk * 0.11; x.lineJoin = 'round'; for (const b of [uk * 0.7, uk * 0.3, uk * 0.12]) { x.shadowBlur = b; x.strokeText(t, 0, 0); } x.shadowBlur = 0; }
      x.fillText(t, 0, 0); x.restore();
    };
    if (p.tegak) { const n = p.t.length, a = (h - w * 0.3) / n; [...p.t].forEach((q, i) => tulis(q, w / 2, w * 0.15 + a * (i + 0.53), a * 0.92, w * 0.66)); }
    else { const ada = !!p.kecil; tulis(p.t, w / 2, h * (ada ? 0.4 : 0.53), h * (ada ? 0.52 : 0.66), w * 0.9); if (ada) tulis(p.kecil!, w / 2, h * 0.8, h * 0.23, w * 0.8); }
    x.lineWidth = 7; x.strokeStyle = neon ? p.w : 'rgba(0,0,0,.35)'; if (neon) { x.shadowColor = p.w; x.shadowBlur = 16; } x.strokeRect(9, 9, w - 18, h - 18);
    x.restore();
    uv.push([px / S, 1 - (py + h) / S, w / S, h / S]);
    px += w + 10;
    await giliran();
  }
  const t = new CanvasTexture(c); t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8;
  return { t, uv };
}
const VERT_PAPAN = `${UMUM} attribute vec3 iPos; attribute vec4 iBentuk, iUv; attribute vec3 iWarna; uniform float uBesar, uNaik; varying vec2 v, vU; varying vec3 vP, vW; varying float vB;
void main(){ v = uv; vU = iUv.xy + uv * iUv.zw; vW = iWarna; vB = iBentuk.w; float n = smoothstep(.35, 1., uNaik); vec2 q = position.xy * iBentuk.xy; if (uBesar > .5) q = position.xy * (iBentuk.xy + 5.5); q *= n;
  float a = iBentuk.z; vec3 p = iPos + vec3(q.x * cos(a), q.y, -q.x * sin(a)); p.y -= iPos.y * (1. - n); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG_PAPAN = `${UMUM} uniform sampler2D uAtlas; varying vec2 v, vU; varying vec3 vP; varying float vB;
void main(){ vec3 c = texture2D(uAtlas, vU).rgb; float n = nyala(vB); c = c * (n * 1.12 + .05); if (uPantul > .5) c *= .5 + .5 * ns(vec2(vP.x, vP.y * 2. + uJam)); gl_FragColor = vec4(berkabut(c, vP, .62), 1.); }`;
const FRAG_PENDAR = `${UMUM} varying vec2 v; varying vec3 vP, vW; varying float vB;
void main(){ vec2 d = abs(v - .5) * 2.; float a = pow(max(0., 1. - length(d)), 2.2); float j = length(vP - cameraPosition); gl_FragColor = vec4(vW * a * .34 * nyala(vB) * exp(-j * .006) * smoothstep(2., 9., j) * (1. - uMerah), 1.); }`;

/* ---------- kendaraan terbang ---------- */
const VERT_LAJU = `${UMUM} attribute vec3 iPos; attribute vec2 iArah; uniform float uJejak, uNaik; varying vec2 v; varying vec3 vP; varying float vA;
void main(){ v = uv; vA = iArah.x; float z = mod(iPos.z + iArah.x * iArah.y * uJam, 300.) - 235.; vec3 q = position; vec3 p;
  if (uJejak > .5) p = vec3(iPos.x + q.x * .5, iPos.y, z - iArah.x * (1.2 + (q.y + .5) * iArah.y * .32));
  else p = vec3(iPos.x, iPos.y, z) + q * vec3(1.7, .75, 3.6);
  p.y += sin(uJam * .7 + iPos.x * 9.) * .25 + (1. - uNaik) * 120.; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG_LAJU = `${UMUM} uniform float uJejak; varying vec2 v; varying vec3 vP; varying float vA;
void main(){ vec3 lampu = vA > 0. ? vec3(1., .93, .75) : MERAH; if (uJejak > .5) { float a = pow(1. - v.y, 2.) * (1. - pow(abs(v.x - .5) * 2., 2.)); gl_FragColor = vec4(lampu * a * .8 * exp(-length(vP - cameraPosition) * .006) * (1. - uMerah), 1.); }
  else { vec2 d = abs(v - vec2(.5, .4)); float l = step(.26, d.x) * step(d.x, .44) * step(d.y, .16); gl_FragColor = vec4(berkabut(vec3(.012, .016, .022) + lampu * l * 1.1, vP, .8), 1.); } }`;

const FRAG_TANAH = `${UMUM} varying vec3 vP;
void main(){ float d = ns(vP.xz * .22) * .65 + ns(vP.xz * .9) * .35, basah = smoothstep(.36, .62, d); vec3 c = vec3(.008, .012, .018) * (.7 + ns(vP.xz * 7.) * .6);
  float garis = step(abs(vP.x), .09) * step(.45, fract(vP.z * .16)); c += vec3(.22, .2, .12) * garis * (1. - basah);
  vec2 g = vP.xz * 1.6, id = floor(g), f = fract(g) - .5; float t = fract(uJam * 1.4 + ac(id)), r = length(f - (vec2(ac(id + 3.), ac(id + 7.)) - .5) * .5);
  c += vec3(.2, .34, .38) * smoothstep(.05, .0, abs(r - t * .45)) * (1. - t) * basah * .5 * exp(-length(vP - cameraPosition) * .05);
  gl_FragColor = vec4(berkabut(c, vP, 1.), mix(.93, .5, basah)); }`;

const FRAG_LANGIT = `${UMUM} varying vec3 vP; void main(){ vec3 d = normalize(vP - cameraPosition); vec3 c = kabut(d); vec2 q = d.xz / (abs(d.y) + .22);
  float a = ns(q * 1.6 + uJam * .012) * .6 + ns(q * 4.3 - uJam * .02) * .4; c *= .75 + .65 * a; c += MERAH * pow(max(dot(d, uArahBulan), 0.), 5.) * smoothstep(.45, .8, a) * .2; gl_FragColor = vec4(c, 1.); }`;
const VERT_POLOS = `varying vec2 v; varying vec3 vP; void main(){ v = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;

/* ---------- papan LED raksasa ---------- */
const FRAG_LED = `${UMUM} uniform sampler2D uGbr; uniform vec2 uKisi; uniform float uMuncul, uLapis; varying vec2 v; varying vec3 vP;
void main(){
  float t = floor(uJam * 10.), b = floor(v.y * 46.); float rusak = step(.987 - .5 * (1. - uMuncul), ac(vec2(b, t))) * (1. - uPantul); vec2 u = v; u.x += rusak * (ac(vec2(t, b)) - .5) * .09;
  vec2 c = u * uKisi; vec2 w = fwidth(v * uKisi); float px = max(w.x, w.y), rinci = smoothstep(.32, .13, px); vec2 s = mix(u, (floor(c) + .5) / uKisi, rinci);
  float g = .0016 + rusak * .008; g *= smoothstep(.004, .03, px);
  vec4 k = texture2D(uGbr, s); k.r = texture2D(uGbr, s + vec2(g, 0.)).r; k.b = texture2D(uGbr, s - vec2(g, 0.)).b;
  if (uLapis < .5) { vec2 a = (s - vec2(.267, .622)) * vec2(1., 2.1529); float jr = length(a), gel = fract(jr * 5.2 - uJam * .55), n = jr * 5.2 - gel;
    float cincin = smoothstep(.34, .3, gel) * smoothstep(.0, .04, gel); vec3 wr = mod(floor(jr * 5.2 - uJam * .55), 3.) < .5 ? vec3(.1, .62, .66) : MERAH;
    k.rgb = mix(wr * cincin * (.62 * exp(-jr * 1.15)), k.rgb, k.a); }
  float r = length(fract(c) - .5), bulat = smoothstep(.47, .47 - max(px * 1.3, .015), r);
  vec3 e = k.rgb * mix(1.02, bulat, rinci); float nyalaBaris = smoothstep(0., .05, uMuncul * 1.15 - (1. - v.y) * .95 - ac(vec2(b, 4.)) * .1);
  e *= nyalaBaris * (1. + .16 * smoothstep(.03, .0, abs(fract(v.y + uJam * .11) - .5)));
  if (uLapis < .5) { e += vec3(.012, .02, .026) * mix(.5, bulat, rinci); gl_FragColor = vec4(uPantul > .5 ? e * .35 : e, 1.); }
  else gl_FragColor = vec4(e, k.a * nyalaBaris * mix(1., bulat, rinci));
}`;

/* ---------- jalur kamera: [saat, posisi, arah pandang] ---------- */
type Kunci = [number, [number, number, number], [number, number, number]];
const JALUR: Kunci[] = [
  [0, [0, 50, 96], [-46, 150, -430]], [0.13, [0, 49, 92], [-46, 138, -430]], [0.23, [2, 43, 70], [-16, 58, -300]], [0.34, [4, 24, 22], [-1, 14, -100]],
  [0.44, [-2.6, 7.5, -32], [0.6, 7, -120]], [0.54, [2.4, 3.4, -88], [-1.4, 7, -170]], [0.63, [-2.4, 6.5, -140], [5, 22, -238]],
];

export class Kota {
  private r: WebGLRenderer; private scene = new Scene(); private cam = new PerspectiveCamera(55, 1, 0.1, 1600);
  private u: U = {
    uJam: { value: 0 }, uMerah: { value: 1 }, uListrik: { value: 0 }, uPantul: { value: 0 }, uNaik: { value: 0 }, uArahBulan: { value: BULAN.clone().normalize() },
    uMuncul: { value: 0 }, uHujan: { value: 0 }, uKam: { value: new Vector3() },
  };
  private bulan!: Mesh; private led: Mesh[] = []; private lebar = 1; private tinggi = 1; private dpr: number;
  private p = 0; private ptr = new Vector2(); private ptrT = new Vector2(); private akhir = 0; private waktu = 0;
  private a = new Vector3(); private b = new Vector3(); private xLama = 0; private guling = 0;
  miring: { x: number; y: number } | null = null;
  siap = false;

  constructor(canvas: HTMLCanvasElement, private wadah: HTMLElement, private tenang: boolean) {
    this.r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.setClearColor(new Color(0x03070b));
    this.dpr = Math.min(devicePixelRatio, 1.5);
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.ptrT.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2); }, { passive: true });
    new ResizeObserver(() => this.ukur()).observe(wadah);
  }

  async mulai(svg: string[]) {
    const gambar: CanvasTexture[] = [];
    for (const s of svg) {
      const im = new Image(); im.src = s; await im.decode();
      const c = document.createElement('canvas'); c.width = 951; c.height = 2048; c.getContext('2d')!.drawImage(im, 0, 0, c.width, c.height);
      const t = new CanvasTexture(c); t.premultiplyAlpha = false; t.anisotropy = 4; await giliran(); this.r.initTexture(t); await giliran(); gambar.push(t);
    }
    const nyata = new Group(), pantul = new Group(); pantul.scale.y = -1;
    this.scene.add(pantul, nyata);
    const dua = (buat: (u: U) => Object3D | Object3D[]) => {
      for (const [g, k] of [[nyata, 0], [pantul, 1]] as const) g.add(...[buat({ ...this.u, uPantul: { value: k } })].flat());
    };

    /* gedung */
    const R = pengacak(20260), pos: number[] = [], ukur: number[] = [], sifat: number[] = [];
    const kotak = (x: number, y: number, z: number, l: number, t: number, d: number, s: number, j: number) => { pos.push(x, y, z); ukur.push(l, t, d); sifat.push(s, j); };
    for (const sisi of [-1, 1]) {
      let z = 48;
      while (z > -204) {
        const d = 9 + R() * 10, l = 11 + R() * 7, t = 13 + R() * R() * 58 + (z < -110 ? 8 : 0), s = R(), x = sisi * (8 + l / 2);
        kotak(x, 0, z - d / 2, l, t, d - 0.5, s, 0);
        if (R() > 0.45) kotak(x + sisi * 1.5, t, z - d / 2, l - 5, 5 + R() * 12, d - 4, R(), 0);
        for (let i = 0; i < 5; i++) kotak(sisi * (7.62 - R() * 0.25), 4.5 + R() * Math.min(t - 6, 30), z - 1.2 - R() * (d - 2.4), 0.9, 0.7 + R() * 0.5, 1 + R() * 0.7, R(), 1); // mesin AC
        if (R() > 0.35) { kotak(x - sisi * (l / 2 - 1.8), t + 0.9, z - d / 2 + R() * 3, 1.7, 2.1, 1.7, R(), 2); kotak(x - sisi * (l / 2 - 1.8), t, z - d / 2 + R() * 3, 1.3, 0.9, 1.3, R(), 1); } // toren air
        kotak(x + (R() - 0.5) * 5, t, z - d / 2, 0.14, 4 + R() * 9, 0.14, R(), 1); // antena
        if (R() > 0.5) kotak(sisi * 7.1, 2.9, z - d / 2, 2.2, 0.16, d * 0.6, R(), 1); // kanopi
        z -= d;
      }
      for (let i = 0; i < 34; i++) { const l = 14 + R() * 18; kotak(sisi * (34 + R() * 90), 0, 40 - R() * 330, l, 26 + R() * R() * 105, 12 + R() * 16, R(), 0); }
      for (let q = 40; q > -205; q -= 21) { kotak(sisi * 6.5, 0, q, 0.24, 10.5, 0.24, 0.1, 1); kotak(sisi * 6.1, 9.2, q, 2, 0.14, 0.14, 0.1, 1); kotak(sisi * 6.35, 7.6, q, 0.7, 1.1, 0.7, 0.1, 1); }
    }
    kotak(PAPAN.x, 0, -252, 44, 118, 22, 0.31, 0); kotak(PAPAN.x + 30, 0, -262, 22, 82, 20, 0.52, 0); kotak(PAPAN.x - 36, 0, -285, 24, 46, 18, 0.77, 0);
    kotak(PAPAN.x, PAPAN.y - PAPAN.t / 2 - 1, PAPAN.z - 1, PAPAN.l + 1.6, PAPAN.t + 2, 1.2, 0.2, 1);
    const gg = this.bagi(new BoxGeometry(1, 1, 1), { iPos: [pos, 3], iUkur: [ukur, 3], iSifat: [sifat, 2] });
    dua((u) => this.jala(gg, VERT_GEDUNG, FRAG_GEDUNG, u));

    /* papan nama */
    await giliran(); const at = await buatAtlas(), pp: number[] = [], pb: number[] = [], pu: number[] = [], pw: number[] = [];
    const pasang = (i: number, x: number, y: number, z: number, a: number, b: number) => { const n = NAMA[i], w = new Color(n.w); pp.push(x, y, z); pb.push(n.l, n.h, a, b); pu.push(...at.uv[i]); pw.push(w.r, w.g, w.b); };
    const tegak = NAMA.map((n, i) => (n.tegak ? i : -1)).filter((i) => i >= 0), datar = NAMA.map((n, i) => (!n.tegak && n.g !== 'spanduk' ? i : -1)).filter((i) => i >= 0), sp = NAMA.map((n, i) => (n.g === 'spanduk' ? i : -1)).filter((i) => i >= 0);
    let nt = 0, nd = 0, ns = 0;
    for (let z = 34, k = 0; z > -198; z -= 6.4 + R() * 3.4, k++) {
      const sisi = k % 2 ? 1 : -1, i = tegak[nt++ % tegak.length], j = datar[nd++ % datar.length];
      pasang(i, sisi * (7.55 - NAMA[i].l / 2), 7.5 + R() * 15, z, 0, R());
      pasang(j, -sisi * 6.35, 5.4 + R() * (R() > 0.5 ? 17 : 4), z - 2, sisi * 0.62, R());
      if (k % 3 === 0) { const m = sp[ns++ % sp.length]; pasang(m, sisi * 6.5, 2.2, z - 3, -sisi * 1.02, R() * 0.7); }
    }
    const pg = this.bagi(new PlaneGeometry(1, 1), { iPos: [pp, 3], iBentuk: [pb, 4], iUv: [pu, 4], iWarna: [pw, 3] });
    dua((u) => {
      const m = this.jala(pg, VERT_PAPAN, FRAG_PAPAN, { ...u, uAtlas: { value: at.t }, uBesar: { value: 0 } }, { side: DoubleSide });
      const p = this.jala(pg, VERT_PAPAN, FRAG_PENDAR, { ...u, uBesar: { value: 1 } }, { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide });
      p.renderOrder = 5; return [m, p];
    });

    this.r.initTexture(at.t); await giliran();
    /* kendaraan */
    const vp: number[] = [], va: number[] = [];
    for (let i = 0; i < 30; i++) { const a = R() > 0.5 ? 1 : -1; vp.push(a * (1 + R() * 3), 11.5 + Math.floor(R() * 5) * 5 + R(), R() * 300); va.push(a, 15 + R() * 26); }
    const vb = this.bagi(new BoxGeometry(1, 1, 1), { iPos: [vp, 3], iArah: [va, 2] }), vj = this.bagi(new PlaneGeometry(1, 1), { iPos: [vp, 3], iArah: [va, 2] });
    dua((u) => { const j = this.jala(vj, VERT_LAJU, FRAG_LAJU, { ...u, uJejak: { value: 1 } }, { transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide }); j.renderOrder = 5; return [this.jala(vb, VERT_LAJU, FRAG_LAJU, { ...u, uJejak: { value: 0 } }), j]; });

    /* kabel semrawut */
    const kb: number[] = [];
    const kabel = (A: Vector3, Z: Vector3, turun: number) => { for (let i = 0; i < 12; i++) for (const t of [i / 12, (i + 1) / 12]) kb.push(A.x + (Z.x - A.x) * t, A.y + (Z.y - A.y) * t - Math.sin(t * Math.PI) * turun, A.z + (Z.z - A.z) * t); };
    for (const s of [-1, 1]) for (let q = 40; q > -184; q -= 21) for (let i = 0; i < 6; i++) { const x = s * (5.3 + i * 0.3); kabel(new Vector3(x, 9.3 - (i % 2) * 0.9, q), new Vector3(x, 9.3 - (i % 2) * 0.9, q - 21), 0.7 + R() * 1.3); }
    for (let i = 0; i < 64; i++) { const z = 38 - R() * 236; kabel(new Vector3(-7.6, 7 + R() * 14, z), new Vector3(7.6, 7 + R() * 14, z - (R() - 0.3) * 16), 0.8 + R() * 2.2); }
    const kg = new BufferGeometry(); kg.setAttribute('position', new BufferAttribute(new Float32Array(kb), 3));
    dua((u) => { const l = new LineSegments(kg, new ShaderMaterial({ uniforms: u, vertexShader: `uniform float uNaik; ${VERT_POLOS.replace('attribute vec2 uv;', '').replace('v = uv;', 'v = vec2(0.);').replace('vec4(position, 1.)', 'vec4(position * vec3(1., smoothstep(.35, 1., uNaik), 1.), 1.)')}`, fragmentShader: `${UMUM} varying vec3 vP; void main(){ gl_FragColor = vec4(berkabut(vec3(.004, .006, .009), vP, .7), 1.); }` })); l.frustumCulled = false; return l; });

    /* papan LED: gambar vektor, lalu perlengkapannya sedikit di depan supaya terasa berlapis */
    dua((u) => [0, 1].map((i) => {
      const m = this.jala(new PlaneGeometry(PAPAN.l, PAPAN.t), VERT_POLOS, FRAG_LED, { ...u, uGbr: { value: gambar[i] }, uKisi: { value: KISI }, uLapis: { value: i } }, i ? { transparent: true, depthWrite: false } : {});
      m.position.set(PAPAN.x, PAPAN.y, PAPAN.z + i * 0.9); m.renderOrder = i ? 3 : 0; this.led.push(m); return m;
    }));

    /* tanah, bulan, langit, hujan */
    const tanah = this.jala(new PlaneGeometry(420, 520), VERT_POLOS, FRAG_TANAH, this.u, { transparent: true, depthWrite: false }); tanah.rotation.x = -Math.PI / 2; tanah.position.z = -150; tanah.renderOrder = 2; pantul.renderOrder = 0;
    nyata.add(tanah);
    this.bulan = this.jala(new CircleGeometry(1, 128), VERT_POLOS, `void main(){ gl_FragColor = vec4(1., .263, .149, 1.); }`, {}, { depthTest: false, depthWrite: false });
    this.bulan.position.copy(BULAN); this.bulan.renderOrder = -1;
    const langit = this.jala(new SphereGeometry(900, 24, 16), VERT_POLOS, FRAG_LANGIT, this.u, { side: BackSide, depthTest: false, depthWrite: false }); langit.renderOrder = -2;
    this.scene.add(langit, this.bulan);
    const hj: number[] = []; const H = innerWidth < 821 ? 420 : 900;
    for (let i = 0; i < H; i++) { const x = R() * 44, y = R() * 26, z = R() * 44; hj.push(x, y, z, 0, x, y, z, 1); }
    const hg = new BufferGeometry(); hg.setAttribute('position', new BufferAttribute(new Float32Array(hj.filter((_, i) => i % 4 !== 3)), 3)); hg.setAttribute('uj', new BufferAttribute(new Float32Array(hj.filter((_, i) => i % 4 === 3)), 1));
    const hujan = new LineSegments(hg, new ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: AdditiveBlending,
      vertexShader: `attribute float uj; uniform float uJam; uniform vec3 uKam; varying float a; void main(){ vec3 B = vec3(44., 26., 44.); vec3 p = mod(position + vec3(uJam * 1.5, -uJam * 24., 0.) - uKam, B) - B * .5 + uKam; p.y += uj * .62; p.x -= uj * .04; a = uj; vec4 m = viewMatrix * vec4(p, 1.); a *= smoothstep(1., 4., -m.z) * smoothstep(24., 9., -m.z); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `uniform float uHujan; varying float a; void main(){ gl_FragColor = vec4(vec3(.5, .75, .82) * a * .34 * uHujan, 1.); }` }));
    hujan.frustumCulled = false; hujan.renderOrder = 6; this.scene.add(hujan);
    // tanah tembus pandang harus digambar setelah semua pantulan
    pantul.traverse((o) => { if (o.renderOrder >= 3) o.renderOrder = 1; });

    this.ukur();
    await this.r.compileAsync(this.scene, this.cam); await giliran();
    this.r.render(this.scene, this.cam);
    this.siap = true;
  }

  private bagi(g: BufferGeometry, a: Record<string, [number[], number]>) {
    const i = new InstancedBufferGeometry(); i.index = g.index; for (const k in g.attributes) i.setAttribute(k, g.attributes[k]);
    for (const k in a) i.setAttribute(k, new InstancedBufferAttribute(new Float32Array(a[k][0]), a[k][1]));
    return i;
  }
  private jala(g: BufferGeometry, vertexShader: string, fragmentShader: string, uniforms: U, o: object = {}) {
    const m = new Mesh(g, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...o })); m.frustumCulled = false; return m;
  }

  private ukur() {
    this.lebar = this.wadah.clientWidth || 1; this.tinggi = this.wadah.clientHeight || 1;
    this.r.setPixelRatio(this.dpr); this.r.setSize(this.lebar, this.tinggi, false);
    this.cam.aspect = this.lebar / this.tinggi; this.cam.fov = this.cam.aspect < 1 ? 66 : 55; this.cam.updateProjectionMatrix();
  }
  setKemajuan(p: number) { this.p = p; }

  private kamera(p: number) {
    const asp = this.cam.aspect, k = 2 * Math.tan((this.cam.fov * Math.PI) / 360), tegak = asp < 1;
    const jarak = tegak ? Math.max((PAPAN.l * 0.96) / (k * asp), PAPAN.t * 0.78 / k) : (PAPAN.t * 0.8) / k, yy = PAPAN.y + (tegak ? 3 : 6.5);
    const J: Kunci[] = [...JALUR, [0.74, [PAPAN.x, yy, PAPAN.z + jarak], [PAPAN.x, yy, PAPAN.z]], [0.87, [PAPAN.x, yy, PAPAN.z + jarak * 0.93], [PAPAN.x, yy, PAPAN.z]]];
    const n = J.length; let i = 0; while (i < n - 2 && p > J[i + 1][0]) i++;
    const q = jepit((p - J[i][0]) / (J[i + 1][0] - J[i][0]));
    const lengkung = (j: 1 | 2, o: Vector3) => o.fromArray([0, 1, 2].map((d) => {
      const v = (m: number) => J[Math.min(n - 1, Math.max(0, m))][j][d], t = (m: number) => J[Math.min(n - 1, Math.max(0, m))][0], h = J[i + 1][0] - J[i][0];
      const singgung = (m: number) => (m <= 0 || m >= n - 2 ? 0 : (v(m + 1) - v(m - 1)) / (t(m + 1) - t(m - 1))) * h;
      const q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * v(i) + (q3 - 2 * q2 + q) * singgung(i) + (-2 * q3 + 3 * q2) * v(i + 1) + (q3 - q2) * singgung(i + 1);
    }));
    lengkung(1, this.a); lengkung(2, this.b);
    const pas = mulus(0.62, 0.75, p), selam = jepit((p - 0.87) / 0.12);
    let geser = pas * (1 - mulus(0, 0.45, selam));
    if (selam > 0) {
      const L = new Vector3(PAPAN.x + (LAMPU.u - 0.5) * PAPAN.l, PAPAN.y + (LAMPU.v - 0.5) * PAPAN.t, PAPAN.z + 0.9), d0 = jarak * 0.93, d1 = 0.05 / (k * Math.max(1, asp));
      this.b.lerp(L, mulus(0, 0.45, selam)); this.a.copy(this.b); this.a.z = L.z + d0 * (d1 / d0) ** (selam * selam * (1.7 - 0.7 * selam));
    } else {
      const x = this.miring && !this.ptrT.x ? this.miring.x : this.ptr.x, y = this.miring && !this.ptrT.y ? this.miring.y : this.ptr.y, e = mulus(0.16, 0.3, p) * (this.tenang ? 0 : 1);
      this.a.x += x * (0.9 + pas * 5) * e; this.a.y += y * (0.5 + pas * 3) * e; if (this.a.y < 1.6) this.a.y = 1.6;
    }
    this.cam.position.copy(this.a);
    this.cam.near = Math.min(0.3, this.a.distanceTo(this.b) * 0.35);
    this.cam.up.set(0, 1, 0); this.cam.lookAt(this.b);
    const vx = (this.a.x - this.xLama) * (selam > 0 ? 0 : 1); this.xLama = this.a.x;
    this.guling += (jepit(-vx * 0.9, -0.16, 0.16) - this.guling) * 0.08;
    this.cam.rotateZ(this.tenang ? 0 : this.guling * (1 - selam) + selam * selam * 0.35);
    const ox = tegak ? 0 : -0.2 * this.lebar * geser, oy = tegak ? this.tinggi * 0.13 * geser : 0;
    if (Math.abs(ox) + Math.abs(oy) > 0.5) this.cam.setViewOffset(this.lebar, this.tinggi, ox, oy, this.lebar, this.tinggi); else this.cam.clearViewOffset();
    this.cam.updateProjectionMatrix();
  }

  gambar(now: number) {
    if (!this.siap) return;
    const dt = Math.min(0.05, now - this.akhir || 0.016), nyata = now - this.akhir; this.akhir = now; if (!this.tenang) this.waktu += dt;
    this.ptr.lerp(this.ptrT, 1 - Math.exp(-dt * 4));
    const p = this.p, u = this.u;
    u.uJam.value = this.waktu + 20;
    const kecil = mulus(0.045, 0.2, p);
    this.bulan.scale.setScalar(Math.exp(Math.log(7000) * (1 - kecil) + Math.log(58) * kecil));
    u.uMerah.value = 1 - mulus(0.07, 0.19, p); u.uNaik.value = mulus(0.05, 0.27, p); u.uListrik.value = mulus(0.15, 0.31, p); u.uHujan.value = mulus(0.2, 0.32, p) * (this.tenang ? 0 : 1);
    u.uMuncul.value = mulus(0.46, 0.64, p);
    const tumbuh = Math.max(0.001, 1 - (1 - jepit(u.uNaik.value * 1.4)) ** 3); for (const m of this.led) { m.scale.y = tumbuh; m.position.y = PAPAN.y * tumbuh; }
    this.kamera(p);
    u.uKam.value.copy(this.cam.position);
    u.uArahBulan.value.copy(BULAN).sub(this.cam.position).normalize();
    this.r.render(this.scene, this.cam);
    this.sesuaikan(nyata);
  }
  /** Perangkat yang kewalahan mendapat resolusi lebih rendah. Kalau ternyata tidak menolong (misalnya HP dibatasi 30 fps), kembalikan. */
  private contoh: number[] = []; private sebelum = 0; private berhenti = false;
  private sesuaikan(dt: number) {
    if (this.berhenti || document.hidden || dt > 0.2) return;
    this.contoh.push(dt);
    if (this.contoh.length < 50) return;
    const m = this.contoh.sort((x, y) => x - y)[25]; this.contoh = [];
    if (this.sebelum && m > this.sebelum * 0.88) { this.dpr /= 0.75; this.berhenti = true; this.ukur(); return; }
    if (m > 0.024 && this.dpr > 0.75) { this.sebelum = m; this.dpr *= 0.75; this.ukur(); } else this.sebelum = 0;
  }
}
