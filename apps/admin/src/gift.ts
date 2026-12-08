/** 51-qadam: sovg'a oynasining sof hisoblari (testlanadi) — tablar, kartalar ro'yxati, qidiruv, rasm manzili, joy xaritasi. */
/** Sayt manzili (rasmlar u yerda) — api.ts bilan bir xil, lekin brauzersiz testlanadi. */
const SITE_URL: string = import.meta.env.VITE_SITE_URL || 'http://localhost:5173';

export type GiftTab = 'houses' | 'decor' | 'cars' | 'coins' | 'salute' | 'lots';
export const GIFT_TABS: readonly (readonly [GiftTab, string])[] = [['houses', 'Uylar'], ['decor', 'Bezaklar'], ['cars', 'Mashinalar'], ['coins', 'Tanga'], ['salute', 'Salyut'], ['lots', 'Lotlar']];
export type GiftKind = 'coins' | 'decor' | 'set' | 'salute' | 'house' | 'tier' | 'design' | 'villa' | 'lot';
export type PlaceKind = 'house' | 'tier' | 'design' | 'villa';

export interface CatDecor { readonly id: string; readonly slot: string; readonly model: string; readonly uz: string; readonly ru: string; readonly coins: number; readonly premium: boolean; readonly season: boolean; readonly set: string | null; readonly active: boolean; readonly left: number | null }
export interface CatNamed { readonly id: string; readonly uz?: string; readonly ru?: string }
export interface CatLot extends CatNamed { readonly grp: string; readonly owner: string | null; readonly auction: boolean }
export interface CatPack { readonly coins: number; readonly bonus?: number; readonly stars?: number }
export interface GiftCatalog {
  readonly decor: readonly CatDecor[]; readonly sets: readonly (CatNamed & { readonly items: readonly string[] })[]; readonly designs: readonly (CatNamed & { readonly enabled?: boolean })[];
  readonly villas: readonly CatNamed[]; readonly packs: readonly CatPack[]; readonly lots: readonly CatLot[]; readonly maxTier: number;
}

/** Oynadagi bitta karta: nima sovg'a qilinadi va joy kerakmi. */
export interface GiftItem {
  readonly key: string; readonly kind: GiftKind; readonly title: string; readonly note: string; readonly image: string | null;
  readonly payload: Readonly<Record<string, unknown>>; readonly place: PlaceKind | null; readonly isDisabled?: boolean;
}

export const decorImage = (model: string): string => (model.startsWith('pb_') ? `${SITE_URL}/assets/premium/${model}.webp` : `${SITE_URL}/assets/decor/${model}.webp`);
const designImage = (id: string): string => `${SITE_URL}/assets/premium/${id}.webp`;
const villaImage = (id: string): string => `${SITE_URL}/assets/palma/villa_${id}.webp`;

const decorNote = (d: CatDecor): string => [d.slot === 'palma' ? 'Palma' : '', d.premium ? '⭐ Premium' : '', d.season ? 'Mavsumiy' : '', d.set ? 'To‘plamdan' : '', d.left !== null ? `qoldi ${d.left}` : '', d.active ? '' : 'sotuvda emas'].filter(Boolean).join(' · ');
const decorItem = (d: CatDecor): GiftItem => ({ key: `decor:${d.id}`, kind: 'decor', title: d.uz || d.id, note: decorNote(d) || `${d.coins} tanga`, image: decorImage(d.model), payload: { id: d.id }, place: null, isDisabled: d.left === 0 });

/** Tab kartalari (do'kondagi hamma narsa; yangi tovar katalogga qo'shilsa — shu yerda ham chiqadi). */
export const tabItems = (cat: GiftCatalog, tab: GiftTab): readonly GiftItem[] => {
  switch (tab) {
    case 'houses': return [
      { key: 'house', kind: 'house', title: 'Bepul / qo‘shimcha uy', note: 'Bo‘sh uchastka + level', image: null, payload: {}, place: 'house' },
      { key: 'tier', kind: 'tier', title: 'Levelni oshirish', note: `Istalgan levelgacha (${cat.maxTier})`, image: null, payload: {}, place: 'tier' },
      ...cat.designs.map((d): GiftItem => ({ key: `design:${d.id}`, kind: 'design', title: d.uz ?? d.id, note: d.enabled === false ? 'Kottej · sotuvda emas' : 'Kottej (30×42)', image: designImage(d.id), payload: { design: d.id }, place: 'design' })),
      ...cat.villas.map((v): GiftItem => ({ key: `villa:${v.id}`, kind: 'villa', title: `Palma villasi ${v.id}`, note: 'Bo‘sh villa joyi', image: villaImage(v.id), payload: { design: v.id }, place: 'villa' })),
    ];
    case 'decor': return [
      ...cat.sets.map((s): GiftItem => ({ key: `set:${s.id}`, kind: 'set', title: s.uz ?? s.id, note: `To‘plam · ${s.items.length} ta`, image: decorImage(cat.decor.find((d) => d.id === s.items[0])?.model ?? ''), payload: { set: s.id }, place: null })),
      ...cat.decor.filter((d) => d.slot !== 'car').map(decorItem),
    ];
    case 'cars': return cat.decor.filter((d) => d.slot === 'car').map(decorItem);
    case 'coins': return cat.packs.map((p, i): GiftItem => ({ key: `pack:${i + 1}`, kind: 'coins', title: `${p.coins + (p.bonus ?? 0)} tanga`, note: `${i + 1}-paket${p.bonus ? ` (+${p.bonus} bonus)` : ''}`, image: null, payload: { pack: i + 1 }, place: null }));
    case 'salute': return [{ key: 'salute', kind: 'salute', title: 'Salyut', note: 'Uyi ustida otashin va uchqunli nik — 1 soat', image: null, payload: {}, place: null }];
    case 'lots': return cat.lots.map((l): GiftItem => ({ key: `lot:${l.id}`, kind: 'lot', title: l.uz ?? l.id, note: l.owner ? `egasi: ${l.owner}` : l.auction ? 'auksionda' : 'egasiz', image: null, payload: { lot: l.id }, place: null, isDisabled: l.owner !== null || l.auction }));
  }
};

export const searchItems = (items: readonly GiftItem[], q: string): readonly GiftItem[] => {
  const s = q.trim().toLowerCase();
  return s ? items.filter((i) => i.title.toLowerCase().includes(s) || i.key.toLowerCase().includes(s) || i.note.toLowerCase().includes(s)) : items;
};

/** Joy: odamning o'z uyi (mine) yoki bo'sh joy; xarita uchun koordinata. */
export interface Place { readonly id: string; readonly x: number; readonly z: number; readonly label: string; readonly mine?: boolean; readonly open?: boolean; readonly tier?: number | null; readonly design?: string | null; readonly type?: string }
/** SVG xarita: joylar kvadratga sig'adi (markaz 0,0 ham ko'rinadi). */
export const mapView = (places: readonly Place[], size = 260, pad = 14): { readonly toXY: (p: { x: number; z: number }) => readonly [number, number] } => {
  const xs = [0, ...places.map((p) => p.x)];
  const zs = [0, ...places.map((p) => p.z)];
  const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const span = Math.max(maxX - minX, maxZ - minZ, 1);
  const k = (size - pad * 2) / span;
  return { toXY: (p) => [pad + (p.x - minX) * k, pad + (p.z - minZ) * k] as const };
};

/** Server xato kodlari (sovg'a) — o'zbekcha. */
export const GIFT_ERRORS: Readonly<Record<string, string>> = {
  not_free: 'Joy band', not_owner: 'Bu uy unga tegishli emas', premium_design: 'Kottejda level yo‘q (u allaqachon 5)', no_yard: 'Kvartirada level yo‘q', wrong_type: 'Kottej faqat 30×42 uchastkaga',
  in_auction: 'Lot auksionda', used: 'Ishlatilgan — bekor qilib bo‘lmaydi', not_cancellable: 'Bu turdagi sovg‘a bekor qilinmaydi', cancelled: 'Allaqachon bekor qilingan', too_long: 'Matn 120 belgidan uzun', sold_out: 'Tugagan',
};
