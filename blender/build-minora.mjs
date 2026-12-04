/** 35-qadam: markaziy minora (egasi tasdiqlagan `blender/minora.glb`) → siqilgan `apps/web/public/assets/minora.glb`.
 *  Materiallar nomi saqlanadi (`led`, `favvora`, `chiroq`, `gold`/`oltin`, `glass` …) — kodda boshqariladi.
 *  Ishga tushirish: npm run models:minora */
import { statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const root = fileURLToPath(new URL('..', import.meta.url));
const src = path.join(root, 'blender/minora.glb');
const out = path.join(root, 'apps/web/public/assets/minora.glb');

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
const need = ['led', 'favvora', 'chiroq', 'glass', 'suv'];
const names = doc.getRoot().listMaterials().map((m) => m.getName());
for (const n of need) if (!names.includes(n)) throw new Error(`minora.glb: "${n}" materiali yo'q (${names.join(', ')})`);
await doc.transform(dedup(), weld(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16 }));
await io.write(out, doc);
process.stdout.write(`${out}: ${(statSync(out).size / 1024).toFixed(0)} KB\n`);
