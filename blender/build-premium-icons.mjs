/** 30–31-qadam: dizaynli uylar va premium bezaklar kartalari rasmlari (uchastka oynasi, do'kon) → apps/web/public/assets/premium/<id>.webp */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { findBlender } from './find-blender.mjs';

const WIDTH = 480;
const root = fileURLToPath(new URL('..', import.meta.url));
const out = path.join(root, 'apps/web/public/assets/premium');
const dir = mkdtempSync(path.join(tmpdir(), 'premium-icons-'));
const log = execFileSync(findBlender(), ['-b', '--factory-startup', '-P', path.join(root, 'blender/scripts/render_premium.py'), '--', dir], { encoding: 'utf8', maxBuffer: 1e8 });
process.stdout.write(`${log.split('\n').filter((l) => /^KIT|Error|Traceback|File "/.test(l)).join('\n')}\n`);
mkdirSync(out, { recursive: true });
// 31-qadam: premium bezaklar — kunduzi va tunda.
const PDECOR = ['vertolyot', 'kino', 'raqs', 'shar', 'neon', 'mushak', 'prozhektor'].flatMap((c) => [`pb_${c}`, `pb_${c}-tun`]);
for (const id of ['p_villa', 'p_shale', 'p_saroy', 'p_uy5', ...PDECOR]) {
  const info = await sharp(path.join(dir, `${id}.png`)).trim({ threshold: 1 }).resize(WIDTH).webp({ quality: 84, alphaQuality: 80 }).toFile(path.join(out, `${id}.webp`));
  process.stdout.write(`${id}.webp: ${info.width}×${info.height}, ${(info.size / 1024).toFixed(0)} KB\n`);
}
rmSync(dir, { recursive: true });
