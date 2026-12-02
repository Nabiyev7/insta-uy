/** 37b: har barg tomonida villalar qatori — suv (perpendikulyar) ≥ 60 m bo'lgan joydan boshlab, uchigacha.
 *  Natija `src/palma/plan.ts` dagi `FROND_VILLAS` ga qo'yiladi. Ishga tushirish: node packages/shared/scripts/palma-villas.ts */
import { FRONDS, PALMA, frondDir, isPalmaWater, palmaToWorld, type Frond } from '../src/palma/geometry.ts';

/** Villalar boshlanadigan joyda suv kengligi (m). */
export const MIN_WATER = 60;
const MAX_LOOK = 200;
/** Barg qirg'og'idagi nuqtadan `sg` tomonga suv qancha davom etadi. */
export const waterAhead = (f: Frond, t: number, sg: -1 | 1): number => {
  const { u, n } = frondDir(f);
  const [ox, oy] = [f.base[0] + u[0] * t + n[0] * sg * f.hw, f.base[1] + u[1] * t + n[1] * sg * f.hw];
  for (let d = 0.5; d < MAX_LOOK; d += 0.5) if (!isPalmaWater(...palmaToWorld(ox + n[0] * sg * d, oy + n[1] * sg * d))) return d;
  return MAX_LOOK;
};
const TIP_ROOM = 8;
const row = (f: Frond, sg: -1 | 1): readonly [number, number] => {
  const { len } = frondDir(f);
  const W = PALMA.plotW;
  const fits = (t: number): boolean => t + W <= len - TIP_ROOM && [t, t + W / 2, t + W].every((tt) => waterAhead(f, tt, sg) >= MIN_WATER);
  let from = 10;
  while (from + W <= len - TIP_ROOM && !fits(from)) from += 1;
  let count = 0;
  while (fits(from + count * W)) count += 1;
  return [from, count];
};

if (import.meta.url.endsWith(process.argv[1]?.replaceAll('\\', '/').split('/').pop() ?? '')) {
  const out: Record<string, readonly [number, number]> = {};
  for (const f of FRONDS) for (const sg of f.villaSide === 0 ? ([-1, 1] as const) : [f.villaSide as -1 | 1]) out[`${f.id}:${sg}`] = row(f, sg);
  const total = Object.values(out).reduce((a, [, c]) => a + c, 0);
  console.log(JSON.stringify(out));
  console.log('jami villa:', total);
}
