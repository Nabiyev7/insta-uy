/** 37-qadam: Palma orol ro'yxatlari (olib tashlangan eski ID'lar + yangi uchastkalar) xeshi. Faqat egasining ruxsati bilan qayta yoziladi. */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { PALMA_PLOTS, palmaRemoved } from '../src/palma/index.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const json = JSON.stringify({ removed: palmaRemoved(plan), plots: PALMA_PLOTS });
const sha = createHash('sha256').update(json).digest('hex');
const file = new URL('../data/palma.lock', import.meta.url);
if (process.argv.includes('--write')) writeFileSync(file, `${sha}\n`);
console.log(sha, palmaRemoved(plan).length, PALMA_PLOTS.length);
