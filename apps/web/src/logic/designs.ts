/** 30-qadam: dizaynli premium uylar — sotuvdagilar va narxi (bazadagi qoida bilan bir xil). Sof hisob. */
import { DESIGNS, DESIGN_PLOT_TYPE, type DesignInfo } from '../../../../packages/shared/src/premium.ts';
import { PALMA_PLOTS, type PalmaPlot, type Plot } from '../../../../packages/shared/src/index.ts';

/** settings.premium.designs elementi (adminda o'zgaradi). */
export interface DesignSetting {
  readonly id: string; readonly stars: number; readonly enabled?: boolean; readonly limit?: number | null;
  readonly bonusCoins?: number; readonly discountPct?: number; readonly discountUntil?: string | null;
}
export interface DesignOffer { readonly info: DesignInfo; readonly stars: number; readonly oldStars: number | null; readonly bonusCoins: number }

/** Chegirma: 1–90%, muddati o'tmagan (muddat yo'q — doimiy). */
const discountOf = (d: DesignSetting, now: number): number => {
  const pct = d.discountPct ?? 0;
  if (pct < 1 || pct > 90) return 0;
  return !d.discountUntil || Date.parse(d.discountUntil) > now ? pct : 0;
};
export const designStars = (d: DesignSetting, now = Date.now()): number => Math.max(1, Math.round((d.stars * (100 - discountOf(d, now))) / 100));

/** Sotuvdagi dizaynlar: umumiy bayroq yoqilgan bo'lsa (egasi-adminga — sinov uchun doim). O'chirilgani ko'rinmaydi.
 *  50-qadam: o'z sotuv bayrog'i bor dizayn (5 qavatli uy) — bayroq yoqilmaguncha hech kimga ko'rinmaydi (faqat admin sovg'asi; bazada ham). */
export const designOffers = (settings: readonly DesignSetting[] | undefined, isOn: boolean, isAdmin: boolean, now = Date.now(), isFlagOn: (key: string) => boolean = () => false): readonly DesignOffer[] => {
  if (!isOn && !isAdmin) return [];
  return DESIGNS.flatMap((info) => {
    if (info.saleFlag && !isFlagOn(info.saleFlag)) return [];
    const s = settings?.find((x) => x.id === info.id) ?? { id: info.id, stars: info.stars };
    if (s.enabled === false) return [];
    const stars = designStars(s, now);
    return [{ info, stars, oldStars: stars < s.stars ? s.stars : null, bonusCoins: s.bonusCoins ?? 0 }];
  });
};

/** Do'kondan: eng yaqin bo'sh villa uchastkasi (ochiq tumanda). */
export const nearestFreeVilla = (plots: Iterable<Plot>, taken: ReadonlySet<string> | ReadonlyMap<string, unknown>, open: ReadonlySet<number>, x: number, z: number): Plot | null => {
  let best: Plot | null = null;
  let bestD = Infinity;
  for (const p of plots) {
    if (p.type !== DESIGN_PLOT_TYPE || taken.has(p.id) || !open.has(p.districtId)) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
};

/** 42-qadam: do'kon "Palma villalari" → "Mos uchastkani ko'rsat": eng yaqin egasiz Palma uchastkasi. */
export const nearestFreePalma = (villas: ReadonlyMap<string, unknown>, x: number, z: number): PalmaPlot | null => {
  let best: PalmaPlot | null = null;
  let bestD = Infinity;
  for (const p of PALMA_PLOTS) {
    if (villas.has(p.id)) continue;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
};

/** 44-qadam: settings.premium.villas elementi — Palma villa narxi dizaynga qarab (adminda o'zgaradi). */
export interface VillaSetting { readonly id: string; readonly stars: number; readonly enabled?: boolean }
/** Villa narxi (Stars); sozlamada yo'q yoki o'chirilgan — null (sotilmaydi). */
export const villaStars = (settings: readonly VillaSetting[] | undefined, id: string): number | null => {
  const s = settings?.find((x) => x.id === id);
  return s && s.enabled !== false && s.stars >= 1 ? Math.round(s.stars) : null;
};
/** Villa sotuvi saytda ko'rinadimi: bayroq (production — o'chiq), lokal "Hammasi ochiq" yoki egasi-admin (sinov). */
export const isVillaSale = (isFlag: boolean, isAllOpen: boolean, isAdmin: boolean): boolean => isFlag || isAllOpen || isAdmin;
