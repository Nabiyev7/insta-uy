/** 41-qadam: Palma orol villalari — 10 dizayn, 22 bezak joyi va 39 bezak (hammasi tangaga; oddiy pristan — tekin, har villada).
 *  Manba: `docs/palma-orol/villa-v3/bezak-joylar.json` (test bir xilligini tekshiradi), model `blender/palma-villa.glb`.
 *  Uchastka koordinatasi (Blender): x — dengizga qaraganda o'ngga, y — yo'ldan dengizga; `x0..y1` — yo'l chetidan (0..30),
 *  `cx, cy` — uchastka markaziga nisbatan. Suv guruhi (pristan, yaxta, suvda) — saytdagi `PALMA_BERTHS` joylarida. */
import { hash01 } from '../city.ts';
import { PALMA_BERTHS, PALMA_PLOTS, type PalmaPlot, type PalmaRect } from './plan.ts';

export type PalmaVillaId = 'V01' | 'V02' | 'V03' | 'V04' | 'V05' | 'V06' | 'V07' | 'V08' | 'V09' | 'V10';
export interface PalmaRoof { readonly x: number; readonly y: number; readonly z: number; readonly w: number; readonly d: number }
export interface PalmaVillaDesign { readonly id: PalmaVillaId; readonly uz: string; readonly ru: string; readonly roof: PalmaRoof | null }
export type PalmaSpotGroup = 'kirish' | 'uy' | 'hovli' | 'katta' | 'plyaj' | 'suv';
export interface PalmaSpot {
  readonly id: string; readonly group: PalmaSpotGroup; readonly uz: string; readonly ru: string;
  readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number; readonly z: number; readonly cx: number; readonly cy: number;
}
export interface PalmaDecor { readonly id: string; readonly spot: string; readonly coins: number; readonly uz: string; readonly ru: string; readonly isFree?: boolean }

export const PALMA_VILLA_DESIGNS: readonly PalmaVillaDesign[] = [
  { id: 'V01', uz: 'Oq kub', ru: 'Белый куб', roof: { x: -0.2, y: -0.1, z: 8.05, w: 16, d: 11 } },
  { id: 'V02', uz: 'Shisha pavilyon', ru: 'Стеклянный павильон', roof: { x: 0, y: 0, z: 8, w: 10, d: 8 } },
  { id: 'V03', uz: 'Yapon Zen', ru: 'Японский дзен', roof: { x: -0.5, y: -0.5, z: 7.35, w: 10, d: 7 } },
  { id: 'V04', uz: 'Dubay zamonaviy', ru: 'Дубайский модерн', roof: { x: -1, y: -1.8, z: 8.08, w: 14, d: 6 } },
  { id: 'V05', uz: 'Dumaloq futuristik', ru: 'Круглый футуризм', roof: null },
  { id: 'V06', uz: 'Minimalist beton', ru: 'Минималистичный бетон', roof: { x: 2, y: 1.7, z: 6.9, w: 14, d: 8 } },
  { id: 'V07', uz: 'Ikki blok + ko‘prik', ru: 'Два блока и мост', roof: { x: -6.5, y: -0.5, z: 7.8, w: 6, d: 10 } },
  { id: 'V08', uz: 'Qora-oltin lyuks', ru: 'Чёрно-золотой люкс', roof: { x: 0.5, y: -0.25, z: 7.65, w: 15, d: 11 } },
  { id: 'V09', uz: 'Eko', ru: 'Эко', roof: { x: -1, y: -0.5, z: 7.1, w: 16, d: 10 } },
  { id: 'V10', uz: 'Kapalak tom', ru: 'Крыша-бабочка', roof: null },
];
export const PALMA_SPOTS: readonly PalmaSpot[] = [
  { id: 'darvoza', group: 'kirish', uz: 'Darvoza', ru: 'Ворота', x0: -2.2, y0: -0.6, x1: 2.2, y1: 0.6, z: 0.15, cx: 0, cy: -15 },
  { id: 'devor', group: 'kirish', uz: 'Devor / panjara', ru: 'Ограда', x0: -12, y0: 0, x1: 12, y1: 30, z: 0.15, cx: 0, cy: 0 },
  { id: 'nik_lavha', group: 'kirish', uz: 'Nik lavhasi', ru: 'Табличка с ником', x0: -4.8, y0: 0.3, x1: -2.6, y1: 1.3, z: 0.15, cx: -3.7, cy: -14.2 },
  { id: 'mashina', group: 'kirish', uz: 'Mashina', ru: 'Машина', x0: 6.5, y0: 0.8, x1: 10.5, y1: 7.4, z: 0.19, cx: 8.5, cy: -10.9 },
  { id: 'yolak', group: 'kirish', uz: 'Yo‘lak + chiroq', ru: 'Дорожка с фонарями', x0: -1.5, y0: 1.2, x1: 1.5, y1: 8, z: 0.18, cx: 0, cy: -10.4 },
  { id: 'old_bog', group: 'kirish', uz: 'Old bog‘', ru: 'Передний сад', x0: -11.5, y0: 1.2, x1: -4.5, y1: 7.6, z: 0.15, cx: -8, cy: -10.6 },
  { id: 'old_burchak', group: 'kirish', uz: 'Old burchak', ru: 'Передний угол', x0: 2.5, y0: 1.2, x1: 5.6, y1: 6, z: 0.15, cx: 4.05, cy: -11.4 },
  { id: 'eshik_chap', group: 'uy', uz: 'Eshik oldi (chap)', ru: 'У двери (слева)', x0: -4, y0: 6.8, x1: -2, y1: 8.2, z: 0.15, cx: -3, cy: -7.5 },
  { id: 'eshik_ong', group: 'uy', uz: 'Eshik oldi (o‘ng)', ru: 'У двери (справа)', x0: 2, y0: 6.8, x1: 4, y1: 8.2, z: 0.15, cx: 3, cy: -7.5 },
  { id: 'yon_chap', group: 'hovli', uz: 'Yon hovli (chap)', ru: 'Боковой двор (слева)', x0: -12, y0: 8.5, x1: -10.3, y1: 21.2, z: 0.15, cx: -11.15, cy: -0.15 },
  { id: 'yon_ong', group: 'hovli', uz: 'Yon hovli (o‘ng)', ru: 'Боковой двор (справа)', x0: 10.3, y0: 8.5, x1: 12, y1: 21.2, z: 0.15, cx: 11.15, cy: -0.15 },
  { id: 'basseyn', group: 'hovli', uz: 'Basseyn', ru: 'Бассейн', x0: -10, y0: 22.2, x1: 2.5, y1: 27.2, z: 0.2, cx: -3.75, cy: 9.7 },
  { id: 'basseyn_yoni', group: 'hovli', uz: 'Basseyn yoni', ru: 'У бассейна', x0: 3.5, y0: 22.2, x1: 10.5, y1: 25.2, z: 0.2, cx: 7, cy: 8.7 },
  { id: 'shezlong', group: 'hovli', uz: 'Shezlonglar', ru: 'Шезлонги', x0: -10, y0: 27.6, x1: 2.5, y1: 29.7, z: 0.2, cx: -3.75, cy: 13.65 },
  { id: 'lounge', group: 'katta', uz: 'Lounge (katta)', ru: 'Лаунж (большой)', x0: 3.5, y0: 25.8, x1: 11.5, y1: 29.8, z: 0.2, cx: 7.5, cy: 12.8 },
  { id: 'plyaj_chap', group: 'plyaj', uz: 'Plyaj (chap)', ru: 'Пляж (слева)', x0: -12, y0: 30.6, x1: -6.5, y1: 35.6, z: 0.08, cx: -9.25, cy: 18.1 },
  { id: 'plyaj_markaz', group: 'katta', uz: 'Plyaj markazi (katta)', ru: 'Центр пляжа (большой)', x0: -5.5, y0: 30.6, x1: 4.5, y1: 35.8, z: 0.08, cx: -0.5, cy: 18.2 },
  { id: 'plyaj_ong', group: 'plyaj', uz: 'Plyaj (o‘ng)', ru: 'Пляж (справа)', x0: 9, y0: 30.6, x1: 12.5, y1: 35.4, z: 0.08, cx: 10.75, cy: 18 },
  { id: 'pristan', group: 'suv', uz: 'Pristan', ru: 'Причал', x0: 5.8, y0: 34, x1: 8.4, y1: 46, z: 0, cx: 7.1, cy: 25 },
  { id: 'yaxta', group: 'suv', uz: 'Yaxta joyi', ru: 'Яхта', x0: 9, y0: 37, x1: 13.8, y1: 50, z: 0, cx: 11.4, cy: 28.5 },
  { id: 'suvda', group: 'suv', uz: 'Suvda', ru: 'На воде', x0: -11, y0: 38.5, x1: -3.5, y1: 45, z: 0, cx: -7.25, cy: 26.75 },
];
/** Narxlar (tanga) — 49-qadamdan dizayn jadvalidagining yarmi (`bezak-joylar.json` → `halfPrice`). */
export const PALMA_DECOR: readonly PalmaDecor[] = [
  { id: 'darvoza_oltin', spot: 'darvoza', coins: 750, uz: 'Oltin darvoza', ru: 'Золотые ворота' },
  { id: 'darvoza_yogoch', spot: 'darvoza', coins: 200, uz: 'Yog‘och darvoza', ru: 'Деревянные ворота' },
  { id: 'devor_buta', spot: 'devor', coins: 300, uz: 'Tirik devor (buta)', ru: 'Живая изгородь' },
  { id: 'devor_shisha', spot: 'devor', coins: 750, uz: 'Shisha panjara', ru: 'Стеклянное ограждение' },
  { id: 'lavha_oltin', spot: 'nik_lavha', coins: 150, uz: 'Oltin nik lavhasi', ru: 'Золотая табличка с ником' },
  { id: 'mashina_sedan', spot: 'mashina', coins: 750, uz: 'Sedan', ru: 'Седан' },
  { id: 'mashina_jip', spot: 'mashina', coins: 2500, uz: 'Jip', ru: 'Джип' },
  { id: 'mashina_superkar', spot: 'mashina', coins: 3750, uz: 'Superkar', ru: 'Суперкар' },
  { id: 'yolak_chiroq', spot: 'yolak', coins: 200, uz: 'Yo‘lak chiroqlari', ru: 'Фонари вдоль дорожки' },
  { id: 'old_palma', spot: 'old_bog', coins: 300, uz: 'Palma + gulzor', ru: 'Пальма с клумбой' },
  { id: 'old_gulzor', spot: 'old_bog', coins: 150, uz: 'Gulzorlar', ru: 'Клумбы' },
  { id: 'burchak_daraxt', spot: 'old_burchak', coins: 100, uz: 'Daraxt', ru: 'Дерево' },
  { id: 'tuvak', spot: 'eshik_chap', coins: 80, uz: 'Gul tuvaklari', ru: 'Цветочные горшки' },
  { id: 'it', spot: 'eshik_ong', coins: 150, uz: 'It', ru: 'Собака' },
  { id: 'tom_quyosh', spot: 'tom', coins: 400, uz: 'Quyosh panellari', ru: 'Солнечные панели' },
  { id: 'tom_jakuzi', spot: 'tom', coins: 1500, uz: 'Tomda jakuzi', ru: 'Джакузи на крыше' },
  { id: 'yon_meva', spot: 'yon_chap', coins: 200, uz: 'Mevali daraxtlar', ru: 'Фруктовые деревья' },
  { id: 'yon_sport', spot: 'yon_ong', coins: 150, uz: 'Velosiped + basketbol', ru: 'Велосипед и баскетбол' },
  { id: 'basseyn_togri', spot: 'basseyn', coins: 1000, uz: 'To‘g‘ri basseyn', ru: 'Прямоугольный бассейн' },
  { id: 'basseyn_infinity', spot: 'basseyn', coins: 2500, uz: 'Infinity basseyn', ru: 'Инфинити-бассейн' },
  { id: 'basseyn_oval', spot: 'basseyn', coins: 1500, uz: 'Oval basseyn', ru: 'Овальный бассейн' },
  { id: 'basseyn_koi', spot: 'basseyn', coins: 1750, uz: 'Koi hovuz', ru: 'Пруд с карпами кои' },
  { id: 'jakuzi', spot: 'basseyn_yoni', coins: 1000, uz: 'Jakuzi', ru: 'Джакузи' },
  { id: 'bar', spot: 'basseyn_yoni', coins: 1250, uz: 'Bar', ru: 'Бар' },
  { id: 'shezlong', spot: 'shezlong', coins: 400, uz: 'Shezlonglar', ru: 'Шезлонги' },
  { id: 'lounge_besedka', spot: 'lounge', coins: 1250, uz: 'Besedka', ru: 'Беседка' },
  { id: 'lounge_gril', spot: 'lounge', coins: 1000, uz: 'Gril va stol', ru: 'Гриль и стол' },
  { id: 'lounge_kabana', spot: 'lounge', coins: 1500, uz: 'Kabana', ru: 'Кабана' },
  { id: 'plyaj_soyabon', spot: 'plyaj_chap', coins: 250, uz: 'Plyaj soyabonlari', ru: 'Пляжные зонты' },
  { id: 'plyaj_gamak', spot: 'plyaj_ong', coins: 200, uz: 'Gamak', ru: 'Гамак' },
  { id: 'plyaj_voleybol', spot: 'plyaj_markaz', coins: 300, uz: 'Voleybol', ru: 'Волейбол' },
  { id: 'gulxan', spot: 'plyaj_markaz', coins: 250, uz: 'Gulxan', ru: 'Костёр' },
  { id: 'pristan_oddiy', spot: 'pristan', coins: 0, uz: 'Oddiy pristan (tekin)', ru: 'Простой причал (бесплатно)', isFree: true },
  { id: 'pristan_chiroqli', spot: 'pristan', coins: 1250, uz: 'Chiroqli pristan', ru: 'Причал с подсветкой' },
  { id: 'yaxta', spot: 'yaxta', coins: 5000, uz: 'Yaxta', ru: 'Яхта' },
  { id: 'qayiq', spot: 'yaxta', coins: 2000, uz: 'Motorli qayiq', ru: 'Моторная лодка' },
  { id: 'katamaran', spot: 'yaxta', coins: 3500, uz: 'Katamaran', ru: 'Катамаран' },
  { id: 'gidrotsikl', spot: 'suvda', coins: 1500, uz: 'Gidrotsikl', ru: 'Гидроцикл' },
  { id: 'platforma', spot: 'suvda', coins: 1000, uz: 'Suzuvchi platforma', ru: 'Плавучая платформа' },
];
/** Tom — villaga qarab (V05, V10 da yo'q); `PALMA_SPOTS` dagi 21 joy + tom = 22. */
export const ROOF_SPOT = { id: 'tom', group: 'uy', uz: 'Tom', ru: 'Крыша' } as const;
export const PALMA_SPOT_IDS: readonly string[] = [...PALMA_SPOTS.map((s) => s.id), ROOF_SPOT.id];
export const PALMA_DECOR_BY_ID: ReadonlyMap<string, PalmaDecor> = new Map(PALMA_DECOR.map((d) => [d.id, d]));
/** Sayt va bazadagi tovar ID si (`vb_` — oddiy bezaklar bilan aralashmaydi); model nomi ham shu. */
export const palmaDecorKey = (id: string): string => `vb_${id}`;
export const PALMA_FREE_PIER = 'pristan_oddiy';
export const isVillaId = (v: unknown): v is PalmaVillaId => typeof v === 'string' && PALMA_VILLA_DESIGNS.some((d) => d.id === v);
export const villaDesign = (id: PalmaVillaId): PalmaVillaDesign => PALMA_VILLA_DESIGNS.find((d) => d.id === id) ?? PALMA_VILLA_DESIGNS[0]!;
/** Shu villada joy bormi (tom — faqat tomi tekis villalarda). */
export const hasSpot = (design: PalmaVillaId, spot: string): boolean => (spot === ROOF_SPOT.id ? villaDesign(design).roof !== null : PALMA_SPOTS.some((s) => s.id === spot));

/** Qo'shni: bir barg, bir tomonga qaragan, markazlari < 30 m. */
const isNeighbour = (a: PalmaPlot, b: PalmaPlot): boolean => a.id !== b.id && a.frond === b.frond && a.face === b.face && Math.hypot(a.x - b.x, a.z - b.z) < 30;
/** Egasi tanlamaguncha: `hash(plot.id) % 10`, qo'shnisi bilan bir xil bo'lsa — keyingisi. */
export const DEFAULT_VILLA: ReadonlyMap<string, PalmaVillaId> = (() => {
  const out = new Map<string, PalmaVillaId>();
  for (const p of PALMA_PLOTS) {
    const taken = new Set(PALMA_PLOTS.filter((q) => isNeighbour(p, q)).map((q) => out.get(q.id)));
    let k = Math.floor(hash01(`villa:${p.id}`) * 10) % 10;
    for (let i = 0; i < 10 && taken.has(PALMA_VILLA_DESIGNS[k]!.id); i++) k = (k + 1) % 10;
    out.set(p.id, PALMA_VILLA_DESIGNS[k]!.id);
  }
  return out;
})();
export const villaOf = (plotId: string, chosen?: string | null): PalmaVillaId => (isVillaId(chosen) ? chosen : DEFAULT_VILLA.get(plotId) ?? 'V01');

// ---------- Shaharga joylash ----------
export interface PalmaPose { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly sz: number }
/** Model (three.js) burilishi: modelning old tomoni (Blender −Y) uchastkaning `face` iga qaraydi. */
export const villaYaw = (p: PalmaPlot): number => Math.PI / 2 - p.face;
const HOUSE_HALF = 6.5;
/** Uchastka markaziga nisbatan nuqta → shahar. Chuqurligi 30 dan kam uchastkada old va orqa joylar uy tomonga suriladi. */
export const plotPoint = (p: PalmaPlot, cx: number, cy: number): readonly [number, number] => {
  const shift = (30 - p.d) / 2;
  const y = cy < -HOUSE_HALF ? cy + shift : cy > HOUSE_HALF ? cy - shift : cy;
  const [rx, rz, bx, bz] = [Math.sin(p.face), -Math.cos(p.face), -Math.cos(p.face), -Math.sin(p.face)];
  return [p.x + rx * cx + bx * y, p.z + rz * cx + bz * y];
};
const BERTHS: ReadonlyMap<string, { readonly pier: PalmaRect; readonly yacht: PalmaRect; readonly water: PalmaRect }> = new Map(PALMA_BERTHS.map((b) => [b.plot, b]));
/** Bezak joyining shahardagi o'rni (model origin — joy markazi). Suv guruhi — `PALMA_BERTHS`; yaxta qirg'oqqa parallel. */
export const spotPose = (p: PalmaPlot, spot: string, design: PalmaVillaId): PalmaPose | null => {
  const yaw = villaYaw(p);
  const berth = BERTHS.get(p.id);
  if (berth && (spot === 'pristan' || spot === 'yaxta' || spot === 'suvda')) {
    const r = spot === 'pristan' ? berth.pier : spot === 'yaxta' ? berth.yacht : berth.water;
    return { x: r.x, y: 0, z: r.z, yaw: spot === 'yaxta' ? yaw + Math.PI / 2 : yaw, sz: 1 };
  }
  if (spot === ROOF_SPOT.id) {
    const roof = villaDesign(design).roof;
    if (!roof) return null;
    const [x, z] = plotPoint(p, roof.x, roof.y);
    return { x, y: roof.z, z, yaw, sz: 1 };
  }
  const s = PALMA_SPOTS.find((q) => q.id === spot);
  if (!s) return null;
  const [x, z] = plotPoint(p, s.cx, s.cy);
  return { x, y: 0, z, yaw, sz: spot === 'devor' ? p.d / 30 : 1 };
};
