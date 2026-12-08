/** Qaysi model qayerda turadi. Faqat hisob — Three.js yo'q. */
import {
  DECOR_LEVEL, FREE_ANCHOR, HILL, LAKE, LEVEL_DRIVE, LEVEL_FENCE, LEVEL_GATE, REF_YARD, ROOF_COLORS, TOWERS, TOWER_BASE, TOWER_HALF, WALL_COLORS, WALL_MATERIALS,
  anchorById, frameIndex, hash01, levelYard, padHeight, parsePlaced, roofColor,
  type Anchor, type Building, type Commerce, type DecorItem, type Expansion, type Plot, type SpotKind,
} from '../../../../packages/shared/src/index.ts';
import { DESIGN_ANCHORS, designById, type DesignInfo } from '../../../../packages/shared/src/premium.ts';
import { BIG_SPOT_MIN, PDECOR_ROOF, pdecorById, type PdecorInfo } from '../../../../packages/shared/src/premiumDecor.ts';
import { decorOf } from './decorCatalog.ts';
import { WHITE, item, toWorld, yawOf, type Item, type Solid } from './item.ts';
import { STADIUM } from './paving.ts';

export interface HouseState {
  readonly plot: string;
  readonly nick: string | null;
  readonly tier: number;
  readonly wall: number;
  readonly roof: number;
  /** "nuqta:bezak" ko'rinishida. */
  readonly decor: readonly string[];
  readonly material: number;
  readonly frame: number;
  readonly door: number;
  readonly label: 'plain' | 'silver' | 'gold';
  readonly badge: string | null;
  readonly status: 'pending' | 'owned';
  readonly expanded: boolean;
  /** Yuraklar soni (yorliqda). */
  readonly hearts?: number;
  /** 30-qadam: dizaynli premium uy (p_villa, p_shale, p_saroy) — uy va hovli tayyor model. */
  readonly design?: string | null;
}
/** Dizaynli uy modellari villa uchastkasiga (30×42) chizilgan. */
const DESIGN_PLOT = { w: 30, d: 42 } as const;
const designOf = (s: HouseState | undefined): DesignInfo | undefined => (s?.design ? designById(s.design) : undefined);
const DESIGN_GLOW = 0.35;
/** Deraza tunda yonadi, agar seed < 0.78 (kit shaderi) — dizaynli uyda doim yonsin. */
const DESIGN_LIT = 0.7;
/** Dizaynli uy: butun uchastka bitta model (markazda), uzoqda sodda shakli. */
const designItem = (p: Plot, d: DesignInfo, isFar: boolean): Item =>
  item(isFar ? d.lod : d.model, p.x, p.z, { y: padHeight(p), yaw: yawOf(p.rot), sx: p.w / DESIGN_PLOT.w, sz: p.d / DESIGN_PLOT.d, glow: DESIGN_GLOW, seed: hash01(p.id) * DESIGN_LIT });
/** Uy modellari 25×34 m hovliga chizilgan: villa va qasrda uchastka o'lchamiga qarab kattalashadi. */
const HOUSE_BACK = 7.5;
const houseScale = (p: Plot, _tier?: number): number => (p.type === 'hovli' || p.type === 'kvartira' ? 1 : Math.min(p.w / REF_YARD.w, p.d / REF_YARD.d));
/** Uy markazi uchastka markazidan orqaga shuncha suriladi. */
const houseBack = (p: Plot): number => (p.type === 'kvartira' ? 0 : HOUSE_BACK * (p.type === 'hovli' ? 1 : p.d / REF_YARD.d));
/** Panjara va bezaklar shu o'lchamdagi uchastkaga chizilgan, boshqalariga masshtablanadi. */
/** 1–4-levelda orqa chap daraxt uy yonidagi hovlida: bu uylar orqa burchakka juda yaqin. */
const LOW_SPOT: Readonly<Record<string, readonly [number, number]>> = { tree_tall: [-10.4, 3.8] };
const freeSpot = (id: string, tier: number): readonly [number, number] => { const low = tier < DECOR_LEVEL ? LOW_SPOT[id] : undefined; if (low) return low; const a = anchorById(FREE_ANCHOR[id] ?? ''); return a ? [a.x, a.z] : [0, 6]; };
export const REF_PLOT = REF_YARD;
/** Uy bo'yiga deyarli o'smaydi; hovlida umuman o'smaydi. */
const houseGrow = (p: Plot, scale: number): number => (p.type === 'hovli' ? 1 : 1 + (scale - 1) * 0.6);
/** Hovliga sig'ishi uchun kichraytiriladigan daraxtlar. */
const YARD_SCALE: Readonly<Record<string, number>> = { tree_chinor: 0.5, tree_archa: 0.8 };
const PALACE_GROW = 1.5;
/** Lyuks bezak nuqtasiga qarab: keng chap hovlida kattaroq, eshik oldida kichikroq. */
const SPOT_SCALE: Readonly<Record<string, Partial<Record<SpotKind, number>>>> = { lux_favvora: { left: 1.6 }, lux_bog: { left: 1.8 }, lux_daraxt: { pet: 0.6 } };

const yardItem = (p: Plot, model: string, at: readonly [number, number], y: number, tint: string | null, spotScale = 1): Item => {
  const fz = p.d / REF_PLOT.d;
  const [x, z] = toWorld(p, at[0] * (p.w / REF_PLOT.w), at[1] * fz);
  const isGrown = p.type === 'qasr' && (model.startsWith('tree_') || model.startsWith('water_'));
  const k = (YARD_SCALE[model] ?? 1) * (isGrown ? PALACE_GROW : 1) * spotScale;
  const base = { y, yaw: yawOf(p.rot), tint };
  return item(model, x, z, model === 'path_stone' ? { ...base, sz: fz } : { ...base, sx: k, sy: k, sz: k });
};
/** Uy atrofidagi yer chiroqlari uy bilan birga kattalashadi. */
const luxeItem = (p: Plot, model: string, y: number): Item => {
  const scale = houseScale(p);
  const [x, z] = toWorld(p, 0, -houseBack(p));
  return item(model, x, z, { y, yaw: yawOf(p.rot), sx: scale, sz: scale });
};
const LUXE = 'light_luxe';
/** Darvoza soyaboni ham uchastka ichida qolsin. */
const GATE_INSET = 0.65;
/** Tomdagi joy (indeks = level): model o'lchamida x, balandlik, z (old +). */
const ROOF_MOUNT: readonly (readonly [number, number, number])[] = [[0, 4, 1.2], [0, 4.4, 2], [1, 4.4, -1], [0, 4.9, -2.4], [-2.5, 4.85, 3.4], [-2.5, 8.05, 4]];
const roofItem = (p: Plot, tier: number, model: string, y: number, tint: string | null): Item => {
  const [rx, ry, rz] = ROOF_MOUNT[tier] ?? [0, 4, 0];
  const scale = houseScale(p, tier);
  const [x, z] = toWorld(p, rx * scale, rz * scale - houseBack(p));
  return item(model, x, z, { y: y + ry * houseGrow(p, scale), yaw: yawOf(p.rot), tint });
};
const anchorItem = (p: Plot, s: HouseState, anchor: Anchor, d: DecorItem, y: number, tier: number): Item | null => {
  const pd = pdecorById(d.id);
  if (pd) { const f = pdecorFrame(p, s, anchor, pd); return item(pd.model, f.x, f.z, { y: f.y, yaw: f.yaw, sx: f.k, sy: f.k, sz: f.k }); }
  if (anchor.kind === 'roof') return roofItem(p, tier, d.model, y, d.tint);
  if (anchor.kind === 'fence' || anchor.kind === 'gate') return null;
  if (anchor.kind === 'luxe') return luxeItem(p, d.model, y);
  return yardItem(p, d.model, [anchor.x, anchor.z], y, d.tint, SPOT_SCALE[d.model]?.[anchor.kind]);
};

/** Tungi yoritish: indeks = level. */
const LEVEL_GLOW = [0, 0, 0.05, 0.12, 0.22, 0.35] as const;
const houseGlow = (s: HouseState): number => (LEVEL_GLOW[s.tier] ?? 0) + (s.decor.some((x) => x.endsWith(`:${LUXE}`)) ? 0.3 : 0);
/** Kuchsiz telefonda shakli o'xshash qo'shni levellar bitta uzoq shaklda (draw call kamayadi). 3–5 bir-biriga o'xshamaydi. */
const SIMPLE_LOD: Readonly<Record<number, number>> = { 2: 1 };
const lodOf = (tier: number, isSimple: boolean): string => `house${(isSimple ? SIMPLE_LOD[tier] : undefined) ?? tier}_lod`;

const FRAME_STRIDE = 16;
/** 34-qadam: qo'shni uylar bir xil ko'rinmasin — tanlangan rangning yorqinligi uyga qarab ±6% (rang o'zi o'zgarmaydi). */
const SHADE = 0.06;
export const shadeOf = (hex: string, k: number): string => {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (v: number): string => Math.max(0, Math.min(255, Math.round(v * (1 + k)))).toString(16).padStart(2, '0');
  return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
};
export const houseJitter = (id: string, salt: string): number => (hash01(`${salt}${id}`) * 2 - 1) * SHADE;
export const houseItem = (p: Plot, s: HouseState, isFar: boolean, isSimple = false): Item => {
  const design = designOf(s);
  if (design) return designItem(p, design, isFar);
  const scale = houseScale(p, s.tier);
  const [x, z] = toWorld(p, 0, -houseBack(p));
  return item(isFar ? lodOf(s.tier, isSimple) : `house${s.tier}`, x, z, {
    y: padHeight(p), yaw: yawOf(p.rot), sx: scale, sy: houseGrow(p, scale), sz: scale,
    wall: shadeOf(WALL_COLORS[s.wall] ?? WALL_COLORS[0], houseJitter(p.id, 'w')), roof: shadeOf(roofColor(s.tier, s.roof), houseJitter(p.id, 'r')), glow: Math.min(1, houseGlow(s)), seed: hash01(p.id), mat: (WALL_MATERIALS[s.material]?.layer ?? 1) + FRAME_STRIDE * frameIndex(s.tier, s.frame), door: s.door,
  });
};

const FOUNDATION_SHARE = 0.22;
const BARRIER_SHARE = 0.4;
/** Yopiq tumandagi uchastka: ba'zisida poydevor, ba'zisining oldida to'siq. */
const closedPlot = (p: Plot, y: number): Item[] => {
  const h = hash01(`f${p.id}`);
  if (h < FOUNDATION_SHARE) return [item('foundation', p.x, p.z, { y, yaw: yawOf(p.rot), sx: p.w / 18, sz: p.w / 18 })];
  if (h > BARRIER_SHARE) return [];
  const [x, z] = toWorld(p, 0, p.d / 2 - 1);
  return [item('barrier', x, z, { y, yaw: yawOf(p.rot) })];
};

/** Bo'sh uchastka taxtachasi va daraxti. Yozuvi `Boards` da bitta umumiy tekstura bilan chiziladi. */
export const BOARD = 'forsale';
export const EMPTY_TREE = 'tree_round';
const SECOND_TREE_SHARE = 0.45;
const BOARD_FROM_STREET = 1.6;
export const BOARD_SIZE = 1.35;
/** Daraxt (1–2 ta) oldin, taxtacha oxirida: uzoqdan faqat daraxtlari ko'rinadi. Taxtacha faqat bepul beriladigan hovlilarda. */
const emptyPlot = (p: Plot, y: number): Item[] => {
  const yaw = yawOf(p.rot);
  const tree = (k: string, lx: number, lz: number): Item => {
    const [x, z] = toWorld(p, lx * p.w, lz * p.d);
    const size = 0.75 + hash01(`${k}s${p.id}`) * 0.3;
    return item(EMPTY_TREE, x, z, { y, yaw: hash01(`${k}y${p.id}`) * Math.PI * 2, sx: size, sy: size, sz: size });
  };
  const trees = [tree('a', 0.34 - hash01(`ax${p.id}`) * 0.12, -0.3 - hash01(`az${p.id}`) * 0.08), ...(hash01(`n${p.id}`) < SECOND_TREE_SHARE ? [tree('b', -0.32 + hash01(`bx${p.id}`) * 0.12, -0.1 + hash01(`bz${p.id}`) * 0.2)] : [])];
  if (p.type !== 'hovli') return trees;
  const [x, z] = toWorld(p, 0, p.d / 2 - BOARD_FROM_STREET);
  return [...trees, item(BOARD, x, z, { y, yaw, sx: BOARD_SIZE, sy: BOARD_SIZE, sz: BOARD_SIZE })];
};

/** Dizaynli hovlida: dizayn nuqtalari (panjara, darvoza, lavha; 5 qavatli uyda yana old o'ng burchak) va tomda neon (bazada ham shunday). */
export const designAllows = (anchor: string, decor: string, design?: DesignInfo): boolean =>
  (design?.anchors ?? DESIGN_ANCHORS).has(anchor) || ((design?.roofNeon ?? true) && anchor === PDECOR_ROOF && decor === 'pb_neon');

/** 31-qadam: premium bezak turgan joy — dunyo koordinatasi, burilish va masshtab (harakatli qismlar ham shundan). */
export interface PdecorFrame { readonly d: PdecorInfo; readonly x: number; readonly y: number; readonly z: number; readonly yaw: number; readonly k: number }
/** Neon taxtasi uy enining shuncha qismidan oshmaydi. */
const NEON_SHARE = 0.85;
/** Neon tom cho'qqisiga shuncha botib turadi, m. */
const NEON_SINK = 0.35;
const houseHalfWidth = (p: Plot, s: HouseState): number => {
  const design = designOf(s);
  if (design) return design.solid.hx;
  return (HALF[s.tier]?.[0] ?? 6) * houseScale(p, s.tier);
};
export const pdecorFrame = (p: Plot, s: HouseState, a: Anchor, d: PdecorInfo): PdecorFrame => {
  const yaw = yawOf(p.rot);
  if (a.kind === 'roof') {
    const top = houseTop(p, s);
    const k = Math.min(1, (houseHalfWidth(p, s) * 2 * NEON_SHARE) / d.size.w);
    return { d, x: top.x, y: top.y - NEON_SINK, z: top.z, yaw, k };
  }
  const [aw, ad] = [a.w * (p.w / REF_PLOT.w), a.d * (p.d / REF_PLOT.d)];
  const k = Math.min(1, aw / d.size.w, ad / d.size.d);
  const [x, z] = toWorld(p, a.x * (p.w / REF_PLOT.w) - d.center.x * k, a.z * (p.d / REF_PLOT.d) - d.center.z * k);
  return { d, x, y: padHeight(p), z, yaw, k };
};
/** Uydagi barcha premium bezaklar. */
export const pdecorFrames = (p: Plot, s: HouseState): PdecorFrame[] => {
  const design = designOf(s);
  return parsePlaced(s.decor).flatMap(({ anchor, decor }) => {
    const a = anchorById(anchor);
    const d = pdecorById(decor);
    return a && d && (!design || designAllows(anchor, decor, design)) ? [pdecorFrame(p, s, a, d)] : [];
  });
};
/** Vertolyot va kino uchun nuqta yetarlimi (kichik hovlida — yo'q; bazada `no_room`). */
export const pdecorFits = (p: Plot, a: Anchor, d: PdecorInfo): boolean =>
  !d.isBig || Math.min(a.w * (p.w / REF_PLOT.w), a.d * (p.d / REF_PLOT.d)) >= BIG_SPOT_MIN;

/** Bitta uchastkaning barcha modellari. `isOpen` — tuman ochiqmi. */
export const plotItems = (p: Plot, s: HouseState | undefined, isOpen: boolean): Item[] => {
  if (p.type === 'kvartira') return [];
  const y = padHeight(p);
  const yaw = yawOf(p.rot);
  if (!s) {
    return isOpen ? emptyPlot(p, y) : closedPlot(p, y);
  }
  const fx = p.w / REF_PLOT.w;
  const design = designOf(s);
  const placed = parsePlaced(s.decor).filter(({ anchor, decor }) => !design || designAllows(anchor, decor, design)).flatMap(({ anchor, decor }) => { const a = anchorById(anchor); const d = decorOf(decor); return a && d ? [{ a, d }] : []; });
  const own = (kind: SpotKind): DecorItem | undefined => placed.find((x) => x.a.kind === kind)?.d;
  const [gx, gz] = toWorld(p, 0, p.d / 2 - GATE_INSET);
  const wall = WALL_COLORS[s.wall] ?? WHITE;
  const [fence, gate] = [own('fence'), own('gate')];
  // Egasi nuqtaga qo'ygan bezak leveldan tekin kelganini almashtiradi.
  const taken = new Set(placed.map((x) => x.a.id));
  const free = design ? [] : levelYard(s.tier).filter((id) => !taken.has(FREE_ANCHOR[id] ?? '')).map((id) => (id === LUXE ? luxeItem(p, id, y) : yardItem(p, id, freeSpot(id, s.tier), y, null)));
  const sz = p.d / REF_PLOT.d;
  const drive = design ? undefined : LEVEL_DRIVE[s.tier];
  return [
    houseItem(p, s, false),
    item(fence?.model ?? LEVEL_FENCE[s.tier] ?? 'fence_basic', p.x, p.z, { y, yaw, sx: fx, sz, wall, roof: roofColor(s.tier, s.roof), tint: fence?.tint ?? null }),
    item(gate?.model ?? LEVEL_GATE[s.tier] ?? 'gate_basic', gx, gz, { y, yaw, sx: fx, tint: gate?.tint ?? null }),
    ...(drive ? [item(drive, p.x, p.z, { y, yaw, sx: fx, sz })] : []), ...free, ...placed.map(({ a, d }) => anchorItem(p, s, a, d, y, s.tier)).filter((i): i is Item => i !== null),
  ];
};
/** plotItems boshidagi uy, panjara, darvoza (va avtomobil yo'li) — qolgani mayda bezak (faqat yaqindan ko'rinadi). */
export const shellSize = (tier: number): number => (LEVEL_DRIVE[tier] ? 4 : 3);

export const expansionItems = (e: Expansion): Item[] => {
  const yaw = yawOf(e.rot);
  const at = (lx: number, lz: number): readonly [number, number] => toWorld(e, lx, lz);
  const tree = (model: string, lx: number, lz: number): Item => item(model, ...at(lx, lz), { yaw });
  return [
    item('fence_basic', e.x, e.z, { yaw, sx: e.w / REF_PLOT.w, sz: e.d / REF_PLOT.d }), tree('tree_round', -6, 9), tree('tree_tall', 6, 9), tree('tree_wide', 0, -8), tree('yard_flowers', -5, 0), tree('yard_flowers', 5, 1),
  ];
};

export const buildingItem = (b: Building, isFar: boolean): Item =>
  item(`apt${b.floors}${isFar ? '_lod' : ''}`, b.x, b.z, { yaw: yawOf(b.rot), wall: WALL_COLORS[b.id % WALL_COLORS.length] ?? WHITE, roof: ROOF_COLORS[b.id % ROOF_COLORS.length] ?? WHITE, seed: hash01(`b${b.id}`) });

export const commerceItem = (c: Commerce): Item => {
  const yaw = yawOf(c.rot);
  const h = hash01(c.id);
  if (c.type === 'bilbord') return item('billboard', c.x, c.z, { yaw });
  if (c.type === 'dokon') return item('shop', c.x, c.z, { yaw, wall: WALL_COLORS[Math.floor(h * 8)] ?? WHITE, roof: ROOF_COLORS[Math.floor(h * 6)] ?? WHITE });
  if (c.w > 30) return item('office_low', c.x, c.z, { yaw });
  const tower = TOWERS[c.id];
  if (!tower) return item('office', c.x, c.z, { yaw, seed: h });
  return item(tower.look, c.x, c.z, { yaw, sy: tower.height / TOWER_BASE[tower.look], wall: tower.tint, seed: h });
};

/** Umumiy loyiha bog'i: dam olish bog'ining shimoli-sharqida. */
const GARDEN_SPOT = { x: -1100, z: -190 } as const;
const GARDEN_TREES = 60;
/** Ko'prik modelining yarim uzunligi (zaxirasiz). */
const BRIDGE_HALF = 105;

export interface ProjectInfo { readonly id: number; readonly kind: 'bog' | 'stadion' | 'koprik'; readonly goal: number; readonly raised: number; readonly status: string }
/** Umumiy loyihalar: yig'ilgan ulushga qarab quriladi. */
export const projectItems = (projects: readonly ProjectInfo[]): Item[] => projects.flatMap((p) => {
  const done = Math.min(1, p.raised / p.goal);
  if (p.kind === 'bog') {
    return Array.from({ length: Math.floor(GARDEN_TREES * done) }, (_, i) => {
      const a = i * 2.4;
      const r = 4 + Math.sqrt(i) * 5;
      return item(['tree_chinor', 'tree_round', 'tree_archa'][i % 3] ?? 'tree_round', GARDEN_SPOT.x + Math.cos(a) * r, GARDEN_SPOT.z + Math.sin(a) * r, { yaw: a });
    });
  }
  const [model, x, z] = p.kind === 'stadion' ? ['stadium', STADIUM.x, STADIUM.z] as const : ['bridge', LAKE.x, LAKE.z] as const;
  if (done >= 1) return [item(model, x, z, { sz: p.kind === 'koprik' ? LAKE.rz / BRIDGE_HALF : 1 })];
  const site = p.kind === 'stadion' ? [x, z] as const : [x, z + LAKE.rz + 20] as const;
  return done > 0 ? [item('crane', site[0], site[1]), item('foundation', site[0] + 12, site[1], { sx: 2, sz: 2 })] : [];
});

/** Devorlar: yarim eni, yarim chuqurligi va (garajli uylarda) o'rtasining yon siljishi. */
const HALF: Readonly<Record<number, readonly [number, number, number?]>> = { 1: [5.3, 4.4], 2: [7.5, 6.5, -1.6], 3: [10.1, 7], 4: [9.5, 6.5, 0.8], 5: [10.2, 5.9, 0.7] };
export const houseSolid = (p: Plot, s: HouseState): Solid | null => {
  if (p.type === 'kvartira') return null;
  const design = designOf(s);
  if (design) {
    const { x: sx, z: sz, hx, hz } = design.solid;
    const [x, z] = toWorld(p, sx, sz);
    return { x, z, hx: p.rot % 2 === 0 ? hx : hz, hz: p.rot % 2 === 0 ? hz : hx, h: design.height };
  }
  const scale = houseScale(p, s.tier);
  const [a, b, shift = 0] = HALF[s.tier] ?? [6, 5];
  const [x, z] = toWorld(p, shift * scale, -houseBack(p));
  const [hx, hz] = p.rot % 2 === 0 ? [a * scale, b * scale] : [b * scale, a * scale];
  return { x, z, hx, hz, h: 5 };
};
/** Bosish qutisining balandligi: indeks = level (bo'sh uchastka — belgi bo'yi). */
const TIER_HEIGHT = [1.2, 5.5, 5.8, 6, 6.4, 9.3] as const;
export const pickHeight = (p: Plot, s: HouseState | undefined): number => designOf(s)?.height ?? (TIER_HEIGHT[s?.tier ?? 0] ?? 6) * (s ? houseGrow(p, houseScale(p)) : 1);
/** Uy tomining ustki nuqtasi: nik yorlig'i shu yerda turadi. */
export const houseTop = (p: Plot, s: HouseState): { readonly x: number; readonly y: number; readonly z: number } => {
  const design = designOf(s);
  const [x, z] = design ? toWorld(p, design.solid.x, design.solid.z) : toWorld(p, 0, -houseBack(p));
  return { x, y: padHeight(p) + pickHeight(p, s), z };
};
export const buildingSolid = (b: Building): Solid => ({ x: b.x, z: b.z, hx: 22.2, hz: 8.2, h: b.floors * 3 + 2 });
export const commerceSolid = (c: Commerce): Solid | null => {
  if (c.type === 'bilbord') return null;
  const tower = TOWERS[c.id];
  const [a, b, h] = tower ? [...TOWER_HALF[tower.look], tower.height] as const : c.type === 'dokon' ? [7.6, 6.1, 5] : c.w > 30 ? [15, 8, 14] : [12, 12, 38];
  return { x: c.x, z: c.z, hx: c.rot % 2 ? b : a, hz: c.rot % 2 ? a : b, h };
};
export const CITY_HILL = HILL;
