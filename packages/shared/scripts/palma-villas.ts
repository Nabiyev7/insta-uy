/** 37b: har barg tomonida villalar qatori — suv (perpendikulyar) ≥ 60 m bo'lgan joydan boshlab, uchigacha.
 *  Natija `src/palma/plan.ts` dagi `FROND_VILLAS` ga qo'yiladi. Ishga tushirish: node packages/shared/scripts/palma-villas.ts */
import { FRONDS, PALMA, frondDir, isPalmaWater, palmaToWorld, type Frond } from '../src/palma/geometry.ts';

/** Villalar boshlanadigan joyda suv kengligi (m). */
export const MIN_WATER = 60;
const MAX_LOOK = 200;
const segDistTo = (f: Frond, lx: number, ly: number): number => {
  const [dx, dy] = [f.tip[0] - f.base[0], f.tip[1] - f.base[1]];
  const t = Math.max(0, Math.min(1, ((lx - f.base[0]) * dx + (ly - f.base[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(lx - f.base[0] - t * dx, ly - f.base[1] - t * dy);
};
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
const ownFrond = (f: Frond, lx: number, ly: number): boolean => segDistTo(f, lx, ly) <= f.hw + 1;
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
const row = (f: Frond, sg: -1 | 1, minFrom = 10): readonly [number, number] => {
  const { len } = frondDir(f);
  const W = PALMA.plotW;
  const fits = (t: number): boolean => t + W <= len - TIP_ROOM && [t, t + W / 2, t + W].every((tt) => waterAhead(f, tt, sg) >= MIN_WATER) && berthClear(f, t + W / 2, sg);
  let from = minFrom;
  while (from + W <= len - TIP_ROOM && !fits(from)) from += 1;
  let count = 0;
  while (fits(from + count * W)) count += 1;
  return [from, count];
};

/** Villaning suvdagi joylari (pristan, yaxta, "Suvda" birgalikda): mahalliy to'rtburchak. */
interface Zone { readonly f: Frond; readonly sg: -1 | 1; readonly tc: number }
const zonePoint = (z: Zone, du: number, v: number): readonly [number, number] => {
  const { u, n } = frondDir(z.f);
  return [z.f.base[0] + u[0] * (z.tc + du) + n[0] * z.sg * (z.f.hw + v), z.f.base[1] + u[1] * (z.tc + du) + n[1] * z.sg * (z.f.hw + v)];
};
const inZone = (z: Zone, lx: number, ly: number): boolean => {
  const { u, n } = frondDir(z.f);
  const [dx, dy] = [lx - z.f.base[0], ly - z.f.base[1]];
  const along = dx * u[0] + dy * u[1] - z.tc;
  const out = (dx * n[0] + dy * n[1]) * z.sg - z.f.hw;
  return Math.abs(along) <= BERTH_HALF && out >= 0 && out <= BERTH_OUT;
};
/** Suv yo'li: villa orqasidagi suvning o'rtasidagi 20 m da boshqa villalarning joylari yo'q. */
const fairwayFree = (z: Zone, all: readonly Zone[]): boolean => [-BERTH_HALF, 0, BERTH_HALF].every((du) => {
  const gap = waterAhead(z.f, z.tc + du, z.sg);
  for (let v = gap / 2 - 10; v <= gap / 2 + 10; v += 1) {
    const [lx, ly] = zonePoint(z, du, v);
    if (all.some((o) => o !== z && inZone(o, lx, ly))) return false;
  }
  return true;
});
/** Hamma barglar: avval har qator alohida, keyin suv yo'li buzilsa — o'sha qator boshi suriladi. */
export const villaRows = (): Record<string, readonly [number, number]> => {
  const keys = FRONDS.flatMap((f) => (f.villaSide === 0 ? ([-1, 1] as const) : [f.villaSide as -1 | 1]).map((sg) => ({ f, sg, key: `${f.id}:${sg}` })));
  const out: Record<string, readonly [number, number]> = Object.fromEntries(keys.map(({ f, sg, key }) => [key, row(f, sg)]));
  for (let pass = 0; pass < 200; pass += 1) {
    const zones = keys.flatMap(({ f, sg, key }) => { const [from, c] = out[key]!; return Array.from({ length: c }, (_, i): Zone & { key: string } => ({ f, sg, tc: from + PALMA.plotW / 2 + i * PALMA.plotW, key })); });
    const bad = zones.find((z) => !fairwayFree(z, zones));
    if (!bad) return out;
    const k = keys.find((q) => q.key === bad.key)!;
    out[bad.key] = row(k.f, k.sg, out[bad.key]![0] + 1);
  }
  throw new Error('suv yo‘li: qatorlar barqaror emas');
};

if (import.meta.url.endsWith(process.argv[1]?.replaceAll('\\', '/').split('/').pop() ?? '')) {
  const out = villaRows();
  const total = Object.values(out).reduce((a, [, c]) => a + c, 0);
  console.log(JSON.stringify(out));
  console.log('jami villa:', total);
}
