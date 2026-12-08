/** 31-qadam: 7 ta premium bezak (faqat Stars). Modellar — `blender/scripts/kit_pdecor.py` (`premium-kit.glb`, kerak bo'lganda yuklanadi),
 *  o'lcham va harakatli qismlar — `packages/shared/data/premium-decor.json`. Narx bazada (`decor_catalog.price_uzs` = ⭐ × starsRate). */
import data from '../data/premium-decor.json' with { type: 'json' };

export type PdecorCode = 'vertolyot' | 'kino' | 'raqs' | 'shar' | 'neon' | 'mushak' | 'prozhektor';
export type PdecorFxKind = 'rotor' | 'tail' | 'blink' | 'float' | 'fire' | 'heart' | 'beam' | 'screen' | 'disco' | 'tile' | 'burst';
/** Do'kondagi guruh: o'zini ko'rsatish ("Obro‘") yoki do'stlar bilan birga ("Do‘stlar bilan"). */
export type PdecorGroup = 'obro' | 'dost';
/** Harakatli qism: bezak markaziga nisbatan (x o'ng, z ko'cha tomon, y yuqori). */
export interface PdecorFx { readonly kind: PdecorFxKind; readonly model: string; readonly x: number; readonly y: number; readonly z: number }
export interface PdecorInfo {
  readonly id: `pb_${PdecorCode}`;
  readonly code: PdecorCode;
  readonly model: string;
  readonly uz: string;
  readonly ru: string;
  /** Sukut narxi, ⭐ (bazada `price_uzs` = stars × starsRate). */
  readonly stars: number;
  readonly group: PdecorGroup;
  /** Egallaydigan joy (harakatli qismlar bilan), m; markazi modelga nisbatan. */
  readonly size: { readonly w: number; readonly d: number };
  readonly center: { readonly x: number; readonly z: number };
  readonly height: number;
  readonly tris: number;
  readonly fx: readonly PdecorFx[];
  /** Katta bezak: hovli nuqtasi shundan kichik bo'lsa — "joy yetmaydi". */
  readonly isBig: boolean;
}
interface PdecorData { readonly size: PdecorInfo['size']; readonly center: PdecorInfo['center']; readonly height: number; readonly tris: number; readonly fx: readonly PdecorFx[] }
const RAW = data as Readonly<Record<PdecorCode, PdecorData>>;

/** Egasi tasdiqlagan narxlar (49-qadamdan: 30–60 ⭐), qimmatidan arzoniga. */
const NAMES: readonly (readonly [PdecorCode, string, string, number, PdecorGroup])[] = [
  ['vertolyot', 'Vertolyot va maydoncha', 'Вертолёт с площадкой', 60, 'obro'],
  ['kino', 'Ochiq havodagi kinoteatr', 'Кинотеатр под открытым небом', 55, 'dost'],
  ['raqs', 'Raqs maydonchasi va DJ', 'Танцпол с диджеем', 50, 'dost'],
  ['shar', 'Havo shari', 'Воздушный шар', 45, 'obro'],
  ['neon', 'Neon nik yozuvi', 'Неоновая вывеска с ником', 40, 'obro'],
  ['mushak', 'Mushakbozlik', 'Фейерверк', 35, 'dost'],
  ['prozhektor', 'Prozhektorlar', 'Прожекторы', 30, 'obro'],
];
const BIG: ReadonlySet<PdecorCode> = new Set(['vertolyot', 'kino']);
export const PDECOR: readonly PdecorInfo[] = NAMES.map(([code, uz, ru, stars, group]) => ({
  id: `pb_${code}`, code, model: `pb_${code}`, uz, ru, stars, group, ...RAW[code], isBig: BIG.has(code),
}));
export const pdecorById = (id: string | null | undefined): PdecorInfo | undefined => PDECOR.find((d) => d.id === id);
export const isPdecor = (id: string): boolean => id.startsWith('pb_');
export const PDECOR_MIN_STARS = 30;
export const PDECOR_MAX_STARS = 60;
/** Hovlidagi katta nuqta (old hovli, chapda) — premium bezaklar shu yerga; neon — tomga. */
export const PDECOR_SPOT = 'old_hovli_chap';
export const PDECOR_ROOF = 'roof';
/** Katta bezak (vertolyot, kino) shu o'lchamdan (m) kichik nuqtaga sig'maydi: kichik hovlida (24×34) nuqta ~6,9 m, villada ~8,6 m. */
export const BIG_SPOT_MIN = 8;
/** Mushakbozlik: necha soniya, kuniga necha marta (bazada ham). */
export const FIREWORKS_SECONDS = 5;
