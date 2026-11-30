/** Manzara faylini tekshiradi (Blender eksportidan keyin): obyekt uchastka, yo'l yoki markaziy bino ustiga tushsa — xato bilan to'xtaydi.
 *  node packages/shared/scripts/check-scenery.ts [fayl]   (sukut: packages/shared/data/scenery.json) */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { SCENERY_MODELS, checkScenery } from '../src/scenery.ts';

const file = process.argv[2] ?? fileURLToPath(new URL('../data/scenery.json', import.meta.url));
const plan = decodePlan(JSON.parse(readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const items: unknown = JSON.parse(readFileSync(file, 'utf8'));
const errors = checkScenery(plan, items, new Set(SCENERY_MODELS));
if (errors.length > 0) {
  console.error(`Manzara xato (${errors.length}):\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`Manzara joyida: ${Array.isArray(items) ? items.length : 0} ta obyekt`);
