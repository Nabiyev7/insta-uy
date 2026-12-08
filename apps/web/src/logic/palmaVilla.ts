/** 41-qadam: Palma orol villalari saytda — 124 uchastkada uy (egasi tanlagan yoki `DEFAULT_VILLA`), joylardagi bezaklar va
 *  har villadagi tekin pristan. Uylar uzoqdan ko'rinadi, bezaklar yaqinda (`DECOR_RANGE`). Sof hisob (Three.js yo'q). */
import {
  PALMA_DECOR, PALMA_DECOR_BY_ID, PALMA_FREE_PIER, PALMA_PLOTS, PALMA_SPOT_IDS, hasSpot, hash01, palmaDecorKey, spotPose, villaOf, villaYaw, type PalmaPlot, type PalmaVillaId,
} from '../../../../packages/shared/src/index.ts';
import { BOARD, BOARD_SIZE } from './placement.ts';
import { item, type Item } from './item.ts';
import { WATER_Y } from './palmaLayout.ts';

/** Bazadagi villa (`api_palma`): egasi, dizayn, joylardagi bezaklar (`joy → vb_<id>`). */
export interface PalmaVilla { readonly plot: string; readonly design: PalmaVillaId; readonly places: Readonly<Record<string, string>>; readonly nick: string | null; readonly isMine?: boolean }
/** Bezaklar shu masofadan yaqinda chiziladi (kuchsiz telefonda — kamroq, `collect.ts`). */
export const DECOR_RANGE = 300;
/** Suvdagi bezaklar (yaxta, qayiq, gidrotsikl, platforma) suv sathida. */
const FLOATING_SPOTS = new Set(['yaxta', 'suvda']);
const FLOAT_Y = WATER_Y + 0.35;

const decorItem = (p: PalmaPlot, design: PalmaVillaId, spot: string, id: string): Item | null => {
  const pose = spotPose(p, spot, design);
  if (!pose) return null;
  const y = FLOATING_SPOTS.has(spot) ? FLOAT_Y : pose.y;
  return item(palmaDecorKey(id), pose.x, pose.z, { y, yaw: pose.yaw, sz: pose.sz, seed: hash01(`${p.id}:${spot}`) });
};

/** Bitta villa: uy + o'z joyidagi bezaklar (joyga mos kelmagani tashlanadi) + pristan (chiroqlisi bo'lmasa — tekin oddiysi). */
export const villaItems = (p: PalmaPlot, villa: PalmaVilla | null): Item[] => {
  const design = villaOf(p.id, villa?.design);
  const house = item(`villa_${design}`, p.x, p.z, { y: 0, yaw: villaYaw(p), seed: hash01(`villa:${p.id}`) });
  const places = villa?.places ?? {};
  // Bazada `vb_<id>` (katalog ID si).
  const decor = Object.entries(places).flatMap(([spot, key]) => {
    const id = key.replace(/^vb_/, '');
    return PALMA_DECOR_BY_ID.get(id)?.spot === spot ? [decorItem(p, design, spot, id)] : [];
  });
  const pier = places.pristan ? [] : [decorItem(p, design, 'pristan', PALMA_FREE_PIER)];
  return [house, ...[...decor, ...pier].filter((i): i is Item => i !== null)];
};

/** 2026-12-06 (egasi): egasi yo'q uchastkalarning faqat yarmida namuna villa turadi — mos bezaklar bilan (har joyga ~60%,
 *  o'z joyiga mos, tekinlaridan tashqari; tasodifiy, lekin har safar bir xil). Qolgan yarmi — bo'sh joy ("Sotuvda" taxtasi). */
export const SHOWCASE_SHARE = 0.5;
const DECOR_CHANCE = 0.6;
/** Namuna villada nik lavhasi yo'q (egasi va niki yo'q). */
const NICK_SPOT = 'nik_lavha';
export const isShowcase = (plotId: string): boolean => hash01(`namuna:${plotId}`) < SHOWCASE_SHARE;
export const showcaseVilla = (p: PalmaPlot): PalmaVilla => {
  const design = villaOf(p.id);
  const places = Object.fromEntries(PALMA_SPOT_IDS.filter((spot) => spot !== NICK_SPOT && hasSpot(design, spot) && hash01(`nb:${p.id}:${spot}`) < DECOR_CHANCE).flatMap((spot) => {
    const options = PALMA_DECOR.filter((d) => d.spot === spot && !d.isFree);
    const pick = options[Math.floor(hash01(`nd:${p.id}:${spot}`) * options.length)];
    return pick ? [[spot, palmaDecorKey(pick.id)]] : [];
  }));
  return { plot: p.id, design, places, nick: null };
};
/** Bo'sh uchastka: yo'l tomonda "Sotuvda" taxtasi. */
const emptyItems = (p: PalmaPlot): Item[] => {
  const pose = spotPose(p, 'nik_lavha', villaOf(p.id));
  return pose ? [item(BOARD, pose.x, pose.z, { y: pose.y, yaw: pose.yaw, sx: BOARD_SIZE, sy: BOARD_SIZE, sz: BOARD_SIZE })] : [];
};

/** 124 uchastka: egasi borida — o'z villasi; egasi yo'qlarining yarmida namuna villa (`hasShowcase` — 45: faqat lokal
 *  "Hammasi ochiq"; saytda yo'q), qolgani bo'sh ("Sotuvda" taxtasi). */
export const palmaVillaItems = (villas: ReadonlyMap<string, PalmaVilla>, hasShowcase = false): Item[] => PALMA_PLOTS.flatMap((p) => {
  const own = villas.get(p.id);
  if (own) return villaItems(p, own);
  return hasShowcase && isShowcase(p.id) ? villaItems(p, showcaseVilla(p)) : emptyItems(p);
});
