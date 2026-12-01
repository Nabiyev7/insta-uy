/** Amaldagi bezak katalogi: bazadan keladi, yuklanguncha (va sinovda) boshlang'ich ro'yxat ishlaydi. */
import { DECOR, type DecorItem, type DecorSlot, type SpotKind } from '../../../../packages/shared/src/index.ts';
import { PDECOR } from '../../../../packages/shared/src/premiumDecor.ts';

export interface CatalogRow {
  readonly id: string; readonly slot: DecorSlot; readonly model: string; readonly uz: string; readonly ru: string; readonly uzs: number; readonly coins: number; readonly left: number | null;
  readonly spots: readonly SpotKind[]; readonly min: number; readonly from: string | null; readonly to: string | null; readonly set: string | null; readonly isNew: boolean; readonly tint: string | null; readonly onSale: boolean;
  /** Admin sotuvga qo'ygan (mavsumi tugagan bo'lishi mumkin — u holda onSale = false). */
  readonly active: boolean;
  /** Faqat pulga sotiladi ("Premium" bo'limi), tangaga emas. */
  readonly premium?: boolean;
  /** 15-qadam: chegirma bo'lsa — foiz, tugash vaqti va eski narx (`coins` — chegirmali narx, serverda hisoblangan). */
  readonly sale?: number; readonly saleEnds?: string; readonly oldCoins?: number;
}
export interface SetRow { readonly id: string; readonly uz: string; readonly ru: string; readonly discount: number; readonly coins: number; readonly items: readonly string[] }
const toItem = (r: CatalogRow): DecorItem => ({ id: r.id, slot: r.slot, uz: r.uz, ru: r.ru, priceUzs: r.uzs, priceCoins: r.coins, stock: r.left, model: r.model, spots: r.spots, minLevel: r.min, tint: r.tint, isActive: r.onSale });

/** 31-qadam: premium bezaklar katalog yuklanguncha ham (narx bazada). */
const STARS_RATE = 200;
const PDECOR_ITEMS: readonly DecorItem[] = PDECOR.map((d) => ({
  id: d.id, slot: d.code === 'neon' ? 'roof' : 'yard', uz: d.uz, ru: d.ru, priceUzs: d.stars * STARS_RATE, priceCoins: 0, stock: null, model: d.model,
  spots: [d.code === 'neon' ? 'roof' : 'left'], minLevel: d.code === 'neon' ? 4 : 2, tint: null, isActive: true,
}));
let current: ReadonlyMap<string, DecorItem> = new Map([...DECOR, ...PDECOR_ITEMS].map((d) => [d.id, d]));
/** Bazada hali yo'q premium bezaklar (migratsiyadan oldin) — boshlang'ich ro'yxatdan. */
export const setCatalog = (rows: readonly CatalogRow[]): void => { current = new Map([...PDECOR_ITEMS.map((d): [string, DecorItem] => [d.id, d]), ...rows.map((r): [string, DecorItem] => [r.id, toItem(r)])]); };
export const decorOf = (id: string): DecorItem | undefined => current.get(id);
