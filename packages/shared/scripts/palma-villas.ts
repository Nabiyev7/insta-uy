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
/** Villaning suvdagi joylari (plyaj chetidan 18.5 m gacha, uchastka eni ±11 m) boshqa quruqlikdan (tana, qo'shni barg) har tomonga shuncha uzoq. */
export const MIN_CLEAR = 20;
const BERTH_OUT = 18.5;
const BERTH_HALF = 11;
const ownFrond = (f: Frond, lx: number, ly: number): boolean => {
  const [dx, dy] = [f.tip[0] - f.base[0], f.tip[1] - f.base[1]];
  const t = Math.max(0, Math.min(1, ((lx - f.base[0]) * dx + (ly - f.base[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(lx - f.base[0] - t * dx, ly - f.base[1] - t * dy) <= f.hw + 1;
};
/** Uchastka markazi `tc` dagi villaning suvdagi joylari atrofida (MIN_CLEAR) faqat suv yoki o'z bargi. */
export const berthClear = (f: Frond, tc: number, sg: -1 | 1): boolean => {
  const { u, n } = frondDir(f);
  for (let du = -BERTH_HALF; du <= BERTH_HALF; du += 2) for (const v of [0, BERTH_OUT / 2, BERTH_OUT]) {
    const [px, py] = [f.base[0] + u[0] * (tc + du) + n[0] * sg * (f.hw + v), f.base[1] + u[1] * (tc + du) + n[1] * sg * (f.hw + v)];
    for (let k = 0; k < 48; k += 1) for (let d = 1; d <= MIN_CLEAR; d += 1) {
      const [lx, ly] = [px + Math.cos((k * Math.PI) / 24) * d, py + Math.sin((k * Math.PI) / 24) * d];
      if (!isPalmaWater(...palmaToWorld(lx, ly)) && !ownFrond(f, lx, ly)) return false;
    }
  }
  return true;
};
const row = (f: Frond, sg: -1 | 1): readonly [number, number] => {
  const { len } = frondDir(f);
  const W = PALMA.plotW;
  const fits = (t: number): boolean => t + W <= len - TIP_ROOM && [t, t + W / 2, t + W].every((tt) => waterAhead(f, tt, sg) >= MIN_WATER) && berthClear(f, t + W / 2, sg);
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
