/** 37-qadam: `0052_palma.sql` dagi ro'yxatlar shu skriptdan; 37b: `--plots` — faqat yangi uchastkalar (`0053_palma_37b.sql`). */
import { readFileSync } from 'node:fs';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { PALMA_PLOTS, palmaRemoved } from '../src/palma/index.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const chunk = <T,>(a: readonly T[], n: number): T[][] => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));
const removed = chunk(palmaRemoved(plan).map((id) => `('${id}')`), 15).map((r) => `  ${r.join(', ')}`).join(',\n');
const plots = chunk(PALMA_PLOTS.map((p) => `('${p.id}',${p.frond},${p.n},${p.x},${p.z},${p.w},${p.d},${p.angle},${p.face})`), 4).map((r) => `  ${r.join(', ')}`).join(',\n');
if (process.argv.includes('--plots')) process.stdout.write(`${plots};\n`);
else process.stdout.write(`-- removed\n${removed};\n-- plots\n${plots};\n`);
