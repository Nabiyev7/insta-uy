/** Shahar manzarasi (daraxt, haykal, choyxona…) — 26-qadamdan buyon admin muharriri emas, Blender'da yasaladi:
 *  `blender/scripts/scenery_export.py` → `packages/shared/data/scenery.json` → sayt shu fayldan chizadi. */
import { footprint } from './city.ts';
import { CIVIC, civicRect } from './center.ts';
import { boxHitsTilted } from './masterplan/geometry.ts';
import type { MasterPlan } from './types.ts';

/** Bitta obyekt: model id, joy (m), burilish (radian), o'lcham. */
export interface SceneryItem { readonly m: string; readonly x: number; readonly z: number; readonly r: number; readonly s: number }
interface Solid { readonly x: number; readonly z: number; readonly hx: number; readonly hz: number }

export const SCENERY_SCALE = { min: 0.3, max: 4 } as const;
/** Obyekt atrofidagi bo'sh joy (m) — o'lcham 1 da. */
const PAD = 0.6;

/** Uchastka, kengaytirish, tijorat joyi va markaziy binolar — ustiga manzara qo'yilmaydi. */
export const solidsOf = (plan: MasterPlan): readonly Solid[] => [
  ...plan.plots.filter((p) => p.unit <= 1).map(footprint), ...plan.expansions.map(footprint), ...plan.commerce.map(footprint), ...CIVIC.map(civicRect),
];

/** Shu nuqtaga (o'lcham s bilan) obyekt qo'ysa bo'ladimi: uchastka, bino yoki yo'l ustiga tushmaydi. */
export const isFree = (solids: readonly Solid[], plan: Pick<MasterPlan, 'roads'>, x: number, z: number, s: number): boolean =>
  !solids.some((b) => Math.abs(b.x - x) < b.hx + PAD * s && Math.abs(b.z - z) < b.hz + PAD * s) && !plan.roads.some((r) => boxHitsTilted(x, z, PAD * s, PAD * s, r));

/** Fayl ichidagini tekshiradi: [] — hammasi joyida; aks holda har xato uchun bitta qator. */
export const checkScenery = (plan: MasterPlan, items: unknown, models: ReadonlySet<string>): readonly string[] => {
  if (!Array.isArray(items)) return ['scenery.json — ro‘yxat emas'];
  const solids = solidsOf(plan);
  return items.flatMap((raw, i): string[] => {
    const o = raw as Partial<SceneryItem>;
    const at = `#${i} ${String(o?.m)}`;
    if (typeof o?.m !== 'string' || !models.has(o.m)) return [`${at}: noma’lum model`];
    if (![o.x, o.z, o.r, o.s].every((v) => typeof v === 'number' && Number.isFinite(v))) return [`${at}: x, z, r, s — son bo‘lishi kerak`];
    const s = o.s as number;
    if (s < SCENERY_SCALE.min || s > SCENERY_SCALE.max) return [`${at}: o‘lcham ${s} (${SCENERY_SCALE.min}–${SCENERY_SCALE.max})`];
    if (!isFree(solids, plan, o.x as number, o.z as number, s)) return [`${at}: uchastka, yo‘l yoki bino ustiga tushdi (${o.x}, ${o.z})`];
    return [];
  });
};

/** Manzara uchun ruxsat etilgan modellar (Blender kolleksiyasidagi obyekt nomi = shu id). Yangi model — shu ro'yxatga qo'shiladi. */
export const SCENERY_MODELS: readonly string[] = [
  'tree_round', 'tree_wide', 'tree_tall', 'tree_chinor', 'tree_terak', 'hedge', 'flower_ring', 'tree_archa', 'tree_anor', 'bench', 'street_lamp', 'yard_flowers', 'yard_sori', 'yard_tok', 'water_fountain',
  'special_statue', 'special_yurt', 'choyxona', 'bozor_stall', 'maktab', 'billboard', 'car_van', 'car_sedan', 'crane', 'foundation', 'barrier',
];
