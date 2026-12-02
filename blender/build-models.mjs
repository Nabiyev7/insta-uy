/** Blender → GLB → meshopt. */
import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { findBlender } from './find-blender.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
mkdirSync(path.join(root, 'assets'), { recursive: true });
mkdirSync(path.join(root, 'apps/web/public/assets'), { recursive: true });
const kits = [
  { raw: path.join(root, 'assets/city-kit.glb'), out: path.join(root, 'apps/web/public/assets/city-kit.glb') },
  // 30-qadam: dizaynli premium uylar — alohida fayl, sayt faqat kerak bo'lganda yuklaydi.
  { raw: path.join(root, 'assets/premium-kit.glb'), out: path.join(root, 'apps/web/public/assets/premium-kit.glb') },
];

// 37-qadam: Palma orol modellari — alohida fayl (sayt orolga yaqinlashganda yuklaydi). `--palma` — faqat shu fayl.
const palmaOnly = process.argv.includes('--palma');
const palma = { raw: path.join(root, 'assets/palma-kit.glb'), out: path.join(root, 'apps/web/public/assets/palma-kit.glb') };
const blender = (script, outs) => {
  const log = execFileSync(findBlender(), ['-b', '--factory-startup', '-P', path.join(root, 'blender/scripts', script), '--', ...outs], { encoding: 'utf8' });
  process.stdout.write(`${log.split('\n').filter((l) => /^KIT|Error|Traceback|File "/.test(l)).join('\n')}\n`);
};
if (!palmaOnly) blender('build_city_kit.py', kits.map((k) => k.raw));
blender('build_palma_kit.py', [palma.raw]);

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
for (const { raw, out } of palmaOnly ? [palma] : [...kits, palma]) {
  const doc = await io.read(raw);
  for (const mesh of doc.getRoot().listMeshes()) {
    const semantics = mesh.listPrimitives()[0]?.listSemantics() ?? [];
    for (const need of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'TEXCOORD_1', 'COLOR_0']) {
      if (!semantics.includes(need)) throw new Error(`${mesh.getName()}: ${need} yo'q (${semantics})`);
    }
  }
  await doc.transform(dedup(), weld(), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeTexcoord: 14, quantizeColor: 8, quantizePosition: 14 }));
  await io.write(out, doc);
  process.stdout.write(`${out}: ${(statSync(out).size / 1024).toFixed(0)} KB
`);
}
