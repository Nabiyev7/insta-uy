/** 41-qadam: Palma villalari (10 uy) va 39 bezak — `blender/palma-villa.glb` (skript `blender/scripts/palma_villa_kit.py`)
 *  → sayt kit formatiga (`apps/web/public/assets/palma-villa.glb`): har tugun = bitta primitiv (bitta draw call), materiallar
 *  vertex rangiga, `uv1` = (qatlam, niqob) — `world/kit.ts` shaderi bilan bir xil. Tunda: `pv_chiroq`, `pv_olov` — iliq yonadi,
 *  `pv_led`, `pv_shisha*` — o'z rangida yumshoq. Nomlar va extras (`nomi`, `joy`) saqlanadi.
 *  Ishga tushirish: npm run models:palma-villa */
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = path.join(root, 'blender/palma-villa.glb');
const out = path.join(root, 'apps/web/public/assets/palma-villa.glb');

/** kit_core.py bilan bir xil: PLAIN qatlam, niqoblar. */
const PLAIN = 0;
const M_NONE = 0;
const M_GLOW = 0.75;
const M_SOFT = 1;
const MASK = { pv_chiroq: M_GLOW, pv_olov: M_GLOW, pv_led: M_SOFT, pv_shisha: M_SOFT, pv_shisha_och: M_SOFT };

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
const buffer = doc.getRoot().listBuffers()[0];
let count = 0;
for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const pos = []; const nor = []; const col = []; const uv0 = []; const uv1 = []; const idx = [];
  for (const prim of mesh.listPrimitives()) {
    const p = prim.getAttribute('POSITION');
    const n = prim.getAttribute('NORMAL');
    const mat = prim.getMaterial();
    const name = mat?.getName() ?? '';
    const [r = 1, g = 1, b = 1] = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
    const mask = MASK[name] ?? M_NONE;
    const base = pos.length / 3;
    const v = [0, 0, 0];
    for (let i = 0; i < p.getCount(); i++) {
      pos.push(...p.getElement(i, v));
      nor.push(...(n ? n.getElement(i, v) : [0, 1, 0]));
      col.push(r, g, b);
      uv0.push(0, 0);
      uv1.push((PLAIN + 0.5) / 16, mask);
    }
    const ind = prim.getIndices();
    if (ind) for (let i = 0; i < ind.getCount(); i++) idx.push(base + ind.getScalar(i));
    else for (let i = 0; i < p.getCount(); i++) idx.push(base + i);
  }
  const acc = (type, arr) => doc.createAccessor().setType(type).setArray(new Float32Array(arr)).setBuffer(buffer);
  const prim = doc.createPrimitive()
    .setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('COLOR_0', acc('VEC3', col))
    .setAttribute('TEXCOORD_0', acc('VEC2', uv0)).setAttribute('TEXCOORD_1', acc('VEC2', uv1))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(pos.length / 3 > 65535 ? new Uint32Array(idx) : new Uint16Array(idx)).setBuffer(buffer));
  for (const old of mesh.listPrimitives()) { mesh.removePrimitive(old); old.dispose(); }
  mesh.addPrimitive(prim);
  mesh.setName(node.getName());
  count += 1;
}
for (const m of doc.getRoot().listMaterials()) m.dispose();
const names = doc.getRoot().listNodes().map((n) => n.getName());
const villas = names.filter((n) => /^villa_V\d{2}$/.test(n));
const decor = names.filter((n) => n.startsWith('vb_') && !n.startsWith('vb_vertolyot_maydon_'));
// Tomdagi vertolyot maydonchasi (V01, V08) — bezak emas, vertolyot tomga qo'yilganda chiziladi.
const pads = names.filter((n) => n.startsWith('vb_vertolyot_maydon_'));
if (pads.length !== 2) throw new Error(`palma-villa.glb: vertolyot maydonchasi ${pads.length} (2 kerak)`);
if (villas.length !== 10 || decor.length !== 39) throw new Error(`palma-villa.glb: ${villas.length} villa, ${decor.length} bezak (10 va 39 kerak)`);
await doc.transform(dedup(), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeTexcoord: 14, quantizeColor: 8, quantizePosition: 14 }));
await io.write(out, doc);
process.stdout.write(`${out}: ${count} model, ${(statSync(out).size / 1024).toFixed(0)} KB\n`);

// Do'kon rasmlari: bezaklar (`katalog/<id>.png` → `assets/decor/vb_<id>.webp`) va 10 villa (`V01.png` → `assets/palma/villa_V01.webp`).
const sharp = (await import('sharp')).default;
const { mkdirSync, readdirSync } = await import('node:fs');
const v3 = path.join(root, 'docs/palma-orol/villa-v3');
const pics = path.join(root, 'apps/web/public/assets/palma');
mkdirSync(pics, { recursive: true });
const webp = (from, to, size) => sharp(from).resize(size, size, { fit: 'cover' }).webp({ quality: 78 }).toFile(to);
const shots = readdirSync(path.join(v3, 'katalog')).filter((f) => f.endsWith('.png'));
for (const f of shots) await webp(path.join(v3, 'katalog', f), path.join(root, 'apps/web/public/assets/decor', `vb_${f.replace('.png', '')}.webp`), 256);
for (let i = 1; i <= 10; i++) { const id = `V${String(i).padStart(2, '0')}`; await sharp(path.join(v3, `${id}.png`)).resize(480, 320, { fit: 'cover' }).webp({ quality: 78 }).toFile(path.join(pics, `villa_${id}.webp`)); }
process.stdout.write(`rasmlar: ${shots.length} bezak, 10 villa\n`);
