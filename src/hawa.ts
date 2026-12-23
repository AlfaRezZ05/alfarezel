import { AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Group, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3 } from 'three';

/** Udara di ruangan: uap kopi, debu di sorot lampu, dan kerucut cahayanya. Semuanya shader kecil, tanpa berkas tambahan. */
type N = { value: number };
const DERAU = `float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }`;

export function buatHawa(malam: N, nyala: N, lampu: Vector3, cangkir: Vector3) {
  const jam = { value: 0 }, dpr = { value: 1 }, g = new Group();
  const u = { uJam: jam, uMalam: malam, uNyala: nyala, uDpr: dpr };
  const dasar = { uniforms: u, transparent: true, depthWrite: false, blending: AdditiveBlending };

  const uap = new Mesh(new PlaneGeometry(0.15, 0.3, 1, 1), new ShaderMaterial({ ...dasar, side: DoubleSide,
    vertexShader: `varying vec2 v; void main(){ v = uv; vec4 c = modelViewMatrix * vec4(0., position.y, 0., 1.); c.x += position.x; gl_Position = projectionMatrix * c; }`,
    fragmentShader: `${DERAU} uniform float uJam, uMalam, uNyala; varying vec2 v;
void main(){ vec2 p = v; p.x += (nz(vec2(v.y * 3. - uJam * .35, 2.)) - .5) * .7 * v.y;
  float a = smoothstep(.42, .0, abs(p.x - .5) / (.28 + v.y * .5)), n = nz(vec2(p.x * 4., p.y * 4.5 - uJam * .6)) * nz(vec2(p.x * 7. + 4., p.y * 7. - uJam * .9));
  gl_FragColor = vec4(mix(vec3(.75), vec3(1., .78, .55), uMalam) * a * smoothstep(.12, .5, n) * smoothstep(0., .12, v.y) * smoothstep(1., .35, v.y) * .5 * uNyala, 1.); }` }));
  uap.position.copy(cangkir).add(new Vector3(0, 0.14, 0));

  const T = 0.4;
  const kerucut = new Mesh(new CylinderGeometry(0.045, 0.27, T, 40, 1, true), new ShaderMaterial({ ...dasar, side: DoubleSide,
    vertexShader: `varying vec2 v; varying vec3 n, e; void main(){ v = uv; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalize(normalMatrix * normal); e = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform float uMalam, uNyala; varying vec2 v; varying vec3 n, e; void main(){ float t = pow(abs(dot(normalize(n), normalize(e))), 2.6); gl_FragColor = vec4(vec3(1., .66, .34) * t * pow(v.y, 1.7) * .2 * uMalam * uNyala, 1.); }` }));
  kerucut.position.copy(lampu).add(new Vector3(0, -T / 2, 0));

  const M = 110, a = new Float32Array(M * 3);
  for (let i = 0; i < M; i++) {
    const t = Math.random(), r = Math.sqrt(Math.random()) * (0.05 + t * 0.27), s = Math.random() * 6.28;
    a[i * 3] = lampu.x + Math.cos(s) * r; a[i * 3 + 1] = lampu.y - t * T; a[i * 3 + 2] = lampu.z + Math.sin(s) * r;
  }
  const dg = new BufferGeometry(); dg.setAttribute('position', new BufferAttribute(a, 3));
  const debu = new Points(dg, new ShaderMaterial({ ...dasar,
    vertexShader: `uniform float uJam, uDpr; varying float k; void main(){ vec3 p = position; float s = p.x * 91. + p.z * 57.;
  p += .025 * vec3(sin(uJam * .3 + s), sin(uJam * .23 + s * 1.7), cos(uJam * .27 + s * 2.3)); k = .35 + .65 * pow(.5 + .5 * sin(uJam * .8 + s * 5.), 3.);
  vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; gl_PointSize = clamp(5.5 / -m.z, 1., 7.) * uDpr; }`,
    fragmentShader: `uniform float uMalam, uNyala; varying float k; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .8, .55) * smoothstep(.5, .1, d) * k * .5 * uMalam * uNyala, 1.); }` }));
  debu.frustumCulled = false;

  g.add(kerucut, debu, uap);
  return { g, langkah: (t: number, d: number) => { jam.value = t; dpr.value = d; } };
}
