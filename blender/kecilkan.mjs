// node blender/kecilkan.mjs masuk.glb keluar.glb : buang normal (cahaya sudah di-bake), kuantisasi UV, kompresi meshopt.
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, quantize, reorder, simplifyPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
await MeshoptEncoder.ready;
const [, , a, b] = process.argv;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const doc = await io.read(a);
for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('NORMAL', null);
await doc.transform(weld());
await MeshoptSimplifier.ready;
// jeruji kipas makan separuh segitiga, padahal letaknya di tepi layar
for (const n of doc.getRoot().listNodes()) if (n.getName() === 'fan') for (const p of n.getMesh().listPrimitives()) simplifyPrimitive(p, { simplifier: MeshoptSimplifier, ratio: 0.35, error: 0.004 });
await doc.transform(dedup(), prune({ keepAttributes: true }), quantize({ pattern: /^TEXCOORD/, quantizeTexcoord: 14 }), reorder({ encoder: MeshoptEncoder }));
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
await io.write(b, doc);
console.log(doc.getRoot().listNodes().map((n) => n.getName()).join(' '));
