/** 30-qadam: dizaynli premium uylar — kottejlar (42-qadamdan nomi; kodlari villa, shale, saroy). Modellar — `blender/scripts/kit_premium.py` (alohida `premium-kit.glb`),
 *  joylashuv va effektlar — `packages/shared/data/premium.json` (eksport skripti yozadi). Narx va yoqish — bazada (settings.premium.designs). */
import data from '../data/premium.json' with { type: 'json' };

export type DesignId = 'p_villa' | 'p_shale' | 'p_saroy' | 'p_uy5';
export type DesignCode = 'villa' | 'shale' | 'saroy' | 'uy5';
export type DesignFxKind = 'smoke' | 'steam' | 'fire' | 'jet' | 'water';
/** Harakatli qism: uchastka markaziga nisbatan (x o'ng, z ko'cha tomon, y yuqori), uy burilishi qo'llanadi. */
export interface DesignFx { readonly kind: DesignFxKind; readonly model: string; readonly x: number; readonly y: number; readonly z: number }
export interface DesignInfo {
  readonly id: DesignId;
  readonly code: DesignCode;
  readonly model: string;
  readonly lod: string;
  /** Eng baland nuqta, m (nik yorlig'i shundan yuqorida). */
  readonly height: number;
  /** Uyning asosiy qismi: markazi (x, z) va yarim o'lchamlari — uchastka markaziga nisbatan (to'qnashish, nik joyi). */
  readonly solid: DesignSolid;
  readonly fx: readonly DesignFx[];
  readonly uz: string;
  readonly ru: string;
  /** Sukut narxi (bazadagi sozlama ustun). */
  readonly stars: number;
  /** Bezak qo'yiladigan hovli nuqtalari (bazada ham — private.design_spot_ok). */
  readonly anchors: ReadonlySet<string>;
  /** Tomga neon (pb_neon) qo'yilsa bo'ladimi (tomda hovuz bo'lsa — yo'q). */
  readonly roofNeon: boolean;
  /** Sotuv shu bayroq (settings) yoqilgandagina — aks holda faqat admin sovg'asi. */
  readonly saleFlag?: string;
}
export interface DesignSolid { readonly x: number; readonly z: number; readonly hx: number; readonly hz: number }
interface DesignData { readonly height: number; readonly solid: DesignSolid; readonly fx: readonly DesignFx[] }
const RAW = data as Readonly<Record<DesignCode, DesignData>>;

/** 42-qadam: bu uchtasi — "kottej" ("villa" nomi faqat Palma orol uylariga). ID/kodlar (`p_villa`, `hd_*`) o'zgarmaydi. */
const NAMES: Readonly<Record<DesignCode, readonly [string, string, number]>> = {
  villa: ['Zamonaviy kottej', 'Современный коттедж', 75],
  shale: ['Tog‘ kotteji', 'Горный коттедж', 75],
  saroy: ['Ichki hovlili kottej', 'Коттедж с внутренним двором', 50],
  uy5: ['Pog‘onali villa — 5 qavat', 'Террасная вилла — 5 этажей', 150],
};
/** Dizaynli hovlida bezak faqat shu nuqtalarga (basseyn, gulxan, favvora joylari band; bazada ham shunday). */
export const DESIGN_ANCHORS: ReadonlySet<string> = new Set(['fence', 'gate', 'sign']);
/** 50-qadam: 5 qavatli uyda yana old o'ng burchak bo'sh (yo'lak, chiroqlar va hovuz modelning o'zida); tomda hovuz — neon yo'q. */
const UY5_ANCHORS: ReadonlySet<string> = new Set(['fence', 'gate', 'sign', 'burchak_2']);
/** 50-qadam: 5 qavatli uy sotuvi shu bayroq bilan (sukut — o'chiq, faqat admin sovg'asi). */
export const UY5_SALE_FLAG = 'uy5_sale_enabled';
export const DESIGNS: readonly DesignInfo[] = (['villa', 'shale', 'saroy', 'uy5'] as const).map((code) => ({
  id: `p_${code}`, code, model: `premium_${code}`, lod: `premium_${code}_lod`, height: RAW[code].height, solid: RAW[code].solid, fx: RAW[code].fx,
  uz: NAMES[code][0], ru: NAMES[code][1], stars: NAMES[code][2],
  anchors: code === 'uy5' ? UY5_ANCHORS : DESIGN_ANCHORS, roofNeon: code !== 'uy5', ...(code === 'uy5' ? { saleFlag: UY5_SALE_FLAG } : {}),
}));
export const designById = (id: string | null | undefined): DesignInfo | undefined => DESIGNS.find((d) => d.id === id);
/** Kottej (dizaynli uy) faqat shu turdagi uchastkaga (30×42) — shaharda; Palma orolga emas (bazada ham). */
export const DESIGN_PLOT_TYPE = 'villa';
/** Bot to'lov kodi (server/src/shop.ts → parseProduct). */
export const designBuyCode = (plot: string, d: DesignInfo): string => `hd_${plot}_${d.code}`;
/** Dizaynli uylar modellari shu faylda (kerak bo'lganda yuklanadi). */
export const PREMIUM_KIT_URL = '/assets/premium-kit.glb';
