/** 36-qadam: binolar auksioni — lot (bino) joylari, holati va oltin yorliqlari. Faqat hisob (Three.js yo'q). */
import { CIVIC, MAHALLA_CENTERS, type Commerce, type Lang, type MasterPlan } from '../../../../packages/shared/src/index.ts';
import type { LabelInfo } from '../world/labels.ts';
import { toWorld } from './item.ts';
import { commerceSolid } from './placement.ts';

export interface LotAuction { readonly id: number; readonly endsAt: string; readonly start: number; readonly step: number; readonly min: number; readonly top: number | null; readonly leader: string | null }
export interface LotRow {
  readonly id: string; readonly grp: 'social' | 'commerce' | 'business' | 'state'; readonly uz: string; readonly ru: string; readonly forSale: boolean;
  readonly title: string | null; readonly instagram: string | null; readonly owner: string | null; readonly wonStars: number | null; readonly requests: number;
  readonly auction: LotAuction | null;
}
/** Bino joyi: markazi, yarim o'lchami, tepasi (yorliq) va kirishi (lavha). */
export interface LotSpot { readonly id: string; readonly x: number; readonly z: number; readonly hx: number; readonly hz: number; readonly top: number; readonly door: readonly [number, number] }

/** Mahalla markazlaridagi binolar (landscape.ts: CENTER_PARTS bilan bir xil): nom, markazdan joyi, yarim o'lchami, balandligi. */
export const CENTER_LOTS: readonly (readonly [part: string, x: number, z: number, hx: number, hz: number, h: number])[] = [
  ['maktab', -20, -24, 20, 8, 8], ['kafe', 30, -24, 8, 6, 4], ['shop', 32, 6, 7.6, 6.4, 5],
];
/** Kirish lavhasi binodan shuncha oldinda, m. */
const DOOR_OUT = 1.6;

const commerceSpot = (c: Commerce): LotSpot => {
  const solid = commerceSolid(c);
  const [hx, hz] = c.rot % 2 ? [c.d / 2, c.w / 2] : [c.w / 2, c.d / 2];
  return { id: c.id, x: c.x, z: c.z, hx, hz, top: solid?.h ?? 5, door: toWorld(c, 0, c.d / 2 + DOOR_OUT) };
};
const spotCache = new WeakMap<MasterPlan, ReadonlyMap<string, LotSpot>>();
export const lotSpots = (plan: MasterPlan): ReadonlyMap<string, LotSpot> => {
  const known = spotCache.get(plan);
  if (known) return known;
  const out = new Map<string, LotSpot>();
  spotCache.set(plan, out);
  for (const c of CIVIC) {
    const [hx, hz] = c.rot % 2 ? [c.d / 2, c.w / 2] : [c.w / 2, c.d / 2];
    out.set(c.id, { id: c.id, x: c.x, z: c.z, hx, hz, top: c.height, door: toWorld(c, 0, c.d / 2 + DOOR_OUT) });
  }
  MAHALLA_CENTERS.forEach(([cx, cz], i) => {
    for (const [part, x, z, hx, hz, h] of CENTER_LOTS) {
      const id = `M${i + 1}_${part}`;
      out.set(id, { id, x: cx + x, z: cz + z, hx, hz, top: h, door: [cx + x, cz + z + hz + DOOR_OUT] });
    }
  });
  for (const c of plan.commerce) if (c.type !== 'bilbord') out.set(c.id, commerceSpot(c));
  return out;
};

export const lotName = (l: Pick<LotRow, 'title' | 'uz' | 'ru'>, lang: Lang): string => l.title || l[lang];
/** Ochiq auksion hali tugamaganmi (soat bilan). */
export const isLive = (a: LotAuction | null, now = Date.now()): a is LotAuction => a !== null && new Date(a.endsAt).getTime() > now;
/** Qolgan vaqt: "5 soat 12 daq" / "12 daq" / "1 daqiqadan kam". */
export const timeLeft = (endsAt: string, lang: Lang, now = Date.now()): string => {
  const min = Math.max(0, Math.floor((new Date(endsAt).getTime() - now) / 60_000));
  const [h, m] = [Math.floor(min / 60), min % 60];
  const words = lang === 'ru' ? ['ч', 'мин', 'меньше минуты'] : ['soat', 'daq', '1 daqiqadan kam'];
  if (min === 0) return words[2]!;
  return h > 0 ? `${h} ${words[0]} ${m} ${words[1]}` : `${m} ${words[1]}`;
};

/** Yorliqlar shu masofagacha, m. */
export const LOT_LABEL_RANGE = 360;
const OWNER_TEXT: Readonly<Record<Lang, string>> = { uz: 'Egasi', ru: 'Владелец' };
const AUCTION_TEXT: Readonly<Record<Lang, string>> = { uz: 'Auksion', ru: 'Аукцион' };
/** Egali bino: tepada katta oltin nik, kirishda "Egasi: @nik" oltin lavha; auksiondagi bino — tepada "Auksion". */
export const lotLabels = (lots: ReadonlyMap<string, LotRow>, spots: ReadonlyMap<string, LotSpot>, x: number, z: number, lang: Lang, now = Date.now()): LabelInfo[] => {
  const out: LabelInfo[] = [];
  for (const l of lots.values()) {
    const s = spots.get(l.id);
    if (!s || Math.hypot(s.x - x, s.z - z) > LOT_LABEL_RANGE) continue;
    if (l.owner) {
      out.push({ key: `lot-${l.id}`, text: `@${l.owner}`, kind: 'gold', badge: null, icon: 'rank', x: s.x, y: s.top + 3, z: s.z, size: 1.6 });
      out.push({ key: `lotd-${l.id}`, text: `${OWNER_TEXT[lang]}: @${l.owner}`, kind: 'gold', badge: null, x: s.door[0], y: 2.4, z: s.door[1], size: 0.8 });
    } else if (isLive(l.auction, now)) {
      out.push({ key: `lota-${l.id}`, text: `${AUCTION_TEXT[lang]} · ${lotName(l, lang)}`, kind: 'plain', badge: null, icon: 'star', x: s.x, y: s.top + 3, z: s.z, size: 1.2 });
    }
  }
  return out;
};
