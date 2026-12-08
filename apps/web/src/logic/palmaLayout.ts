/** 37-qadam: "PALMA OROL" — orol ustidagi narsalar (ark, ko'prik, fonarlar, palmalar, mayoq, monorels, tunnel, qurilish maydonlari),
 *  yorliqlar ("Tez kunda"), uchastkani topish. 40-qadam: tunnel teleportsiz — ichidan yuriladi (`tunnel.ts`). Sof hisob (Three.js yo'q). */
import {
  ARCH_LY, CRESCENT_ROAD_R, CRESCENT_SEGMENTS, FRONDS, FROND_SIGNS, LIGHTHOUSES, MAIN_Y, MONORAIL, PALMA, PALMA_PLOTS, PALMA_SITES, TRUNK_BOT, TRUNK_TOP, T_Y, B_Y,
  FROND_VILLAS, SECTION, frondDir, frondRoadOffset, plotOffset, isPalmaWater, palmaAngle, palmaToWorld, worldToPalma, type Lang, type PalmaPlot, type PalmaSiteKind,
} from '../../../../packages/shared/src/index.ts';
import { item, type Item } from './item.ts';
import { AQUA, PATH, TUBE, floorAt, inTunnelFootprint, isUnderwater, sandAt } from './tunnel.ts';

/** Lagunadagi suv sathi (orol va qirg'oq 0 da). */
export const WATER_Y = -1.3;
/** Model old tomoni (+z) shu mahalliy yo'nalishga qarasin. */
const faceYaw = (dlx: number, dly: number): number => Math.PI / 2 - palmaAngle(dlx, dly);
/** Modelning x o'qi shu mahalliy yo'nalish bo'ylab yotsin. */
const alongYaw = (dlx: number, dly: number): number => -palmaAngle(dlx, dly);
const at = (model: string, lx: number, ly: number, over: Partial<Item> = {}): Item => {
  const [x, z] = palmaToWorld(lx, ly);
  return item(model, x, z, { y: 0, ...over });
};
const range = (from: number, to: number, step: number): number[] => Array.from({ length: Math.max(0, Math.floor((to - from) / step) + 1) }, (_, i) => from + i * step);

const bridgeItems = (): Item[] => {
  const half = PALMA.bridgeW / 2;
  const along = alongYaw(0, 1);
  return [
    ...[-1, 1].flatMap((s) => range(MAIN_Y - 7, TRUNK_BOT - 5, 10).map((ly) => at('palma_panjara', s * (half - 0.4), ly, { yaw: along }))),
    ...[-1, 1].flatMap((s) => range(MAIN_Y - 2, TRUNK_BOT, 20).map((ly) => at('palma_fonar', s * (half - 1.3), ly, { yaw: along }))),
  ];
};
const trunkItems = (): Item[] => [
  at('palma_ark', 0, ARCH_LY, { yaw: alongYaw(1, 0) }),
  // Bulvar: yo'l chetida oltin fonarlar, ikki qator palma.
  ...[-1, 1].flatMap((s) => range(ARCH_LY + 20, TRUNK_TOP - 10, 30).map((ly) => at('palma_fonar', s * 10.5, ly, { yaw: alongYaw(0, 1) }))),
  ...[-1, 1].flatMap((s) => [18, 32].flatMap((lx) => range(ARCH_LY + 12, TRUNK_TOP - 6, 16).map((ly) => at('daraxt_palma', s * lx, ly, { yaw: ly * 0.37 })))),
  // Arkning ikki yonidagi gulzorlar ortida palmalar.
  ...[-1, 1].flatMap((s) => [26, 34, 40].map((lx) => at('daraxt_palma', s * lx, ARCH_LY - 6, { yaw: lx }))),
];
const spineItems = (): Item[] => [
  ...[-1, 1].flatMap((s) => range(B_Y + 12, T_Y - 30, 22).map((ly) => at('daraxt_palma', s * 12, ly, { yaw: ly }))),
  ...range(B_Y + 20, T_Y - 30, 40).map((ly) => at('street_lamp', 7, ly, { yaw: faceYaw(-1, 0) })),
  // Toj: favvorali maydon.
  at('plaza_fountain', 0, T_Y, { sx: 0.7, sy: 0.7, sz: 0.7 }),
  ...range(0, 7, 1).map((k) => { const a = (k / 8) * Math.PI * 2; return at('daraxt_palma', Math.cos(a) * 19, T_Y + Math.sin(a) * 19, { yaw: a }); }),
];
/** Barg boshidagi villasiz maysada palmalar (o'rta yo'lakdan keyin, har 12 m). */
const LAWN_FROM = 22;
const LAWN_STEP = 12;
const LAWN_FROM_CENTER = 40;
const frondItems = (): Item[] => FRONDS.flatMap((f) => {
  const { len, u, n } = frondDir(f);
  const p = (t: number, o: number): readonly [number, number] => [f.base[0] + u[0] * t + n[0] * o, f.base[1] + u[1] * t + n[1] * o];
  // 37b: fonarlar yo'lning piyoda yo'lak tomonida (o'rta bargda — yo'l chetida), yo'lga qarab.
  const sg = f.villaSide === 0 ? 1 : f.villaSide;
  const lampO = frondRoadOffset(f) - sg * (SECTION.road / 2 + 0.6);
  const lamps = range(f.side ? 24 : 14, len - 14, 48).map((t) => at('street_lamp', ...p(t, lampO), { yaw: faceYaw(sg * n[0], sg * n[1]) }));
  const tip = [-12, 12].map((o) => at('daraxt_palma', ...p(len + 6, o), { yaw: o + f.id }));
  // Villasiz maysa (villalar qatoridan oldin va keyin): ikki qator palma. O'rta bargda toj maydonidan keyin boshlanadi.
  const sides: readonly (-1 | 1)[] = f.villaSide === 0 ? [-1, 1] : [f.villaSide];
  const lawn = sides.flatMap((vs) => {
    const [from, count] = FROND_VILLAS[`${f.id}:${vs}`] ?? [len, 0];
    const end = from + PALMA.plotW * count;
    const spans = [[f.side ? LAWN_FROM : LAWN_FROM_CENTER, from - 6], [end + 6, len - 10]] as const;
    return spans.flatMap(([a, b]) => [-8, 8].flatMap((d) => range(a, b, LAWN_STEP).map((t) => at('daraxt_palma', ...p(t, plotOffset(f, vs) + d), { yaw: t + d }))));
  });
  return [...lamps, ...tip, ...lawn, at('daraxt_palma', ...p(len + 16, 0), { yaw: f.id })];
});
const crescentItems = (): Item[] => CRESCENT_SEGMENTS.flatMap(([a0, a1]) => {
  const pt = (r: number, a: number): readonly [number, number] => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
  const palms = range(a0 + 2, a1 - 1, 3.2).map((a) => at('daraxt_palma', ...pt(PALMA.rc - 21, a), { yaw: a }));
  const lamps = range(a0 + 3, a1 - 2, 5).map((a) => at('street_lamp', ...pt(CRESCENT_ROAD_R + 5, a), { yaw: faceYaw(-Math.cos((a * Math.PI) / 180), -Math.sin((a * Math.PI) / 180)) }));
  return [...palms, ...lamps];
});
/** Monorels: ustunlar har 40 m da, to'sin ustun markazida. */
const monorailItems = (): Item[] => range(MONORAIL.from + MONORAIL.step / 2, MONORAIL.to - MONORAIL.step / 2, MONORAIL.step).map((ly) => at('monorels', MONORAIL.lx, ly, { yaw: faceYaw(0, 1) }));
/** 40-qadam: shisha tunnel — har 6 m da oltin halqa (rampada ayvon qovurg'asi), ikki kirishda "PALMA OROL" ayvoni,
 *  yonida palmalar va fonarlar; suv ostida marjonlar (qum ustida). Shisha, devorlar va jonzotlar — `world/Tunnel.tsx`. */
export const RING_STEP = 6;
const RING_R = 6.6;
const tunnelItems = (): Item[] => {
  const rings = range(PATH.a0 + 7, PATH.b1 - 2, RING_STEP).map((ly) => {
    const isWet = isUnderwater(ly);
    const k = isWet ? TUBE.r / RING_R : TUBE.canopyR / RING_R;
    return at('tunnel_halqa', 0, ly, { y: isWet ? floorAt(ly) : TUBE.canopyY, yaw: faceYaw(0, 1), sx: k, sy: k, sz: 1 });
  });
  const gates = [at('tunnel_ayvon', 0, PATH.a0 + 4, { y: TUBE.canopyY, yaw: faceYaw(0, -1) }), at('tunnel_ayvon', 0, PATH.b1 - 1.5, { y: TUBE.canopyY, yaw: faceYaw(0, 1) })];
  const sides = [-1, 1].flatMap((s) => [
    at('daraxt_palma', s * 11, PATH.a0 + 2, { yaw: s }), at('daraxt_palma', s * 11, PATH.a0 + 22, { yaw: s * 2 }), at('daraxt_palma', s * 11, PATH.a0 + 42, { yaw: s * 3 }),
    at('palma_fonar', s * 9.5, PATH.a0 - 4, { yaw: faceYaw(0, -1) }), at('palma_fonar', s * 9.5, PATH.a0 + 32, { yaw: faceYaw(-s, 0) }),
    at('palma_fonar', s * 9.5, PATH.b1 + 1, { yaw: faceYaw(0, 1) }), at('daraxt_palma', s * 12, PATH.b1 - 6, { yaw: s * 4 }),
  ]);
  const corals = range(0, 27, 1).map((i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const lx = side * (TUBE.r + 3 + ((i * 7.3) % 26));
    const ly = AQUA.from + 4 + ((i * 13.7) % (AQUA.to - AQUA.from - 8));
    const s = 0.8 + ((i * 3.1) % 7) / 10;
    return at(`marjon_${'abc'[i % 3]}`, lx, ly, { y: sandAt(lx, ly) - 0.2, yaw: i * 1.3, sx: s, sy: s, sz: s });
  });
  return [...rings, ...gates, ...sides, ...corals];
};
const lighthouseItems = (): Item[] => LIGHTHOUSES.map(([x, z]) => item('mayoq', x, z, { y: 0 }));

/** Qurilish maydoni: to'siq (8 m bo'laklar) va bitta kran (kran — `PALMA_CRANES`, sekin aylanadi). */
const FENCE = 8;
const siteItems = (): Item[] => PALMA_SITES.flatMap((s) => {
  const [c, sn] = [Math.cos(-s.yaw), Math.sin(-s.yaw)];
  const w = (u: number, v: number): readonly [number, number] => [s.x + u * c - v * sn, s.z + u * sn + v * c];
  const side = (len: number, fixed: number, isU: boolean): Item[] => range(-len / 2 + FENCE / 2, len / 2 - FENCE / 2, FENCE).map((t) => {
    const [x, z] = isU ? w(t, fixed) : w(fixed, t);
    return item('barrier', x, z, { y: 0, yaw: isU ? s.yaw : s.yaw + Math.PI / 2 });
  });
  const [hw, hd] = [Math.floor(s.w / FENCE) * FENCE, Math.floor(s.d / FENCE) * FENCE + FENCE];
  return [...side(hw, -hd / 2, true), ...side(hw, hd / 2, true), ...side(hd, -hw / 2, false), ...side(hd, hw / 2, false), item('foundation', ...w(-hw / 4, 0), { y: 0, yaw: s.yaw, sx: 1.6, sz: 1.6 })];
});
export const PALMA_CRANES: readonly Item[] = PALMA_SITES.map((s) => item('crane', s.x, s.z, { y: 0, yaw: s.yaw }));

let cached: readonly Item[] | null = null;
/** Orolning qo'zg'almas narsalari (bir marta hisoblanadi). */
export const palmaItems = (): readonly Item[] => {
  // Tunnel izida (rampa va devorlar) orolning boshqa narsalari turmaydi.
  cached ??= [
    ...[...bridgeItems(), ...trunkItems(), ...spineItems(), ...frondItems(), ...crescentItems(), ...monorailItems(), ...lighthouseItems(), ...siteItems()]
      .filter((i) => !inTunnelFootprint(...worldToPalma(i.x, i.z))),
    ...tunnelItems(),
  ];
  return cached;
};
/** Palma-kit modellari (shular bo'lsa — palma-kit.glb kerak). */
export const PALMA_MODELS: ReadonlySet<string> = new Set(['palma_ark', 'palma_ark_lod', 'palma_fonar', 'palma_panjara', 'mayoq', 'monorels', 'tunnel_ayvon', 'tunnel_halqa', 'marjon_a', 'marjon_b', 'marjon_c']);
/** Ko'prik fonarlarining suvdagi aksi (tunda yorug' dog'lar). */
export const BRIDGE_REFLECTIONS: readonly (readonly [number, number])[] = [-1, 1].flatMap((s) => range(MAIN_Y - 2, TRUNK_BOT, 20).map((ly) => palmaToWorld(s * (PALMA.bridgeW / 2 + 4), ly))).filter(([x, z]) => isPalmaWater(x, z));

const SITE_NAMES: Readonly<Record<PalmaSiteKind, Readonly<Record<Lang, string>>>> = {
  mehmonxona: { uz: 'Mehmonxona', ru: 'Отель' }, aquapark: { uz: 'Aquapark', ru: 'Аквапарк' }, plyaj: { uz: 'Plyaj klubi', ru: 'Пляжный клуб' },
  golf: { uz: 'Golf va klub', ru: 'Гольф-клуб' }, sharshara: { uz: 'Sharshara va tepaliklar', ru: 'Водопад и холмы' },
};
const SOON: Readonly<Record<Lang, string>> = { uz: 'Tez kunda', ru: 'Скоро' };
const SOON_SITE: Readonly<Record<Lang, string>> = { uz: 'Tez orada', ru: 'Скоро' };
export interface PalmaLabel { readonly key: string; readonly text: string; readonly x: number; readonly z: number; readonly y: number; readonly isSite: boolean }
const VILLAS: Readonly<Record<Lang, string>> = { uz: 'Villalar', ru: 'Виллы' };
const BUILD: Readonly<Record<Lang, string>> = { uz: 'Qurilish', ru: 'Стройка' };
/** Har barg boshida "Tez kunda", qurilish maydonlarida "Tez orada: Mehmonxona".
 *  38b: `isOpen` — lokal "Hammasi ochiq": "Villalar" va "Qurilish: Mehmonxona" ("Tez kunda" yo'q). */
/** `isOpen` — lokal "Hammasi ochiq" (qurilish joylari ham ochiq); `isVillaOpen` — villa sotuvi (45: saytda `palma_villas_open`). */
export const palmaLabels = (lang: Lang, isOpen = false, isVillaOpen = isOpen): readonly PalmaLabel[] => [
  ...FROND_SIGNS.map((s) => ({ key: `palma-b${s.frond}`, text: isVillaOpen ? VILLAS[lang] : `${SOON[lang]} · ${lang === 'ru' ? 'виллы' : 'villalar'}`, x: s.x, z: s.z, y: 3.2, isSite: false })),
  ...PALMA_SITES.map((s) => ({ key: `palma-${s.id}`, text: `${isOpen ? BUILD[lang] : SOON_SITE[lang]}: ${SITE_NAMES[s.kind][lang]}`, x: s.x, z: s.z, y: 9, isSite: true })),
];

/** Bosilgan nuqtadagi orol uchastkasi. */
export const palmaPlotAt = (x: number, z: number): PalmaPlot | null => PALMA_PLOTS.find((p) => {
  const [dx, dz] = [x - p.x, z - p.z];
  return Math.abs(dx * Math.cos(p.angle) + dz * Math.sin(p.angle)) <= p.w / 2 && Math.abs(-dx * Math.sin(p.angle) + dz * Math.cos(p.angle)) <= p.d / 2;
}) ?? null;

export interface Jump { readonly x: number; readonly z: number; readonly yaw: number }
/** Teleport ro'yxatidagi "PALMA OROL": ko'prik boshi, arkka qarab. */
export const PALMA_GATE: Jump = (() => {
  const [x, z] = palmaToWorld(0, MAIN_Y + 4);
  return { x, z, yaw: faceYaw(0, 1) };
})();
/** 40-qadam: teleport ro'yxatidagi "Tunnel": o'rta barg yo'lida, rampa boshiga qarab. */
export const PALMA_TUNNEL: Jump = (() => {
  const [x, z] = palmaToWorld(0, PATH.a0 - 18);
  return { x, z, yaw: faceYaw(0, 1) };
})();
