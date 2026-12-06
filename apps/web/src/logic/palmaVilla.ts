/** 41-qadam: Palma orol villalari saytda — 124 uchastkada uy (egasi tanlagan yoki `DEFAULT_VILLA`), joylardagi bezaklar va
 *  har villadagi tekin pristan. Uylar uzoqdan ko'rinadi, bezaklar yaqinda (`DECOR_RANGE`). Sof hisob (Three.js yo'q). */
import {
  PALMA_DECOR_BY_ID, PALMA_FREE_PIER, PALMA_PLOTS, hash01, palmaDecorKey, spotPose, villaOf, villaYaw, type PalmaPlot, type PalmaVillaId,
} from '../../../../packages/shared/src/index.ts';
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

/** Hamma 124 uchastka. */
export const palmaVillaItems = (villas: ReadonlyMap<string, PalmaVilla>): Item[] => PALMA_PLOTS.flatMap((p) => villaItems(p, villas.get(p.id) ?? null));
