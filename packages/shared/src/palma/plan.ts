/** 37-qadam (37b): Palma orol uchastkalari (yon barglarda 1 qator, o'rtada 2 qator; yopiq), har villaning suvdagi joylari, keyingi joylar va eski rejaga qo'shilishi.
 *  Eski bosh reja (`masterplan.json`, qulf xeshi) O'ZGARMAYDI: lagunaga tushgan 195 ta villa uchastkasi faqat ko'rinmaydi va sotilmaydi
 *  (bazada `plots_removed`), yangi uchastkalar alohida ro'yxat (`palma.lock` bilan qulflangan). */
import type { MasterPlan, Road } from '../types.ts';
import { fromLocal } from '../masterplan/geometry.ts';
import { B_Y, CRESCENT_SEGMENTS as CRESCENT_ARCS, FRONDS, MAIN_Y, PALMA, SECTION, TRUNK_TOP, T_Y, frondDir, frondRoadOffset, inLagoon, palmaAngle, palmaToWorld, plotOffset, type Frond } from './geometry.ts';

export interface PalmaPlot {
  /** `PO-B03-12`: barg va undagi tartib raqami. */
  readonly id: string;
  readonly frond: number;
  readonly n: number;
  readonly x: number;
  readonly z: number;
  /** w — yo'l bo'ylab eni, d — chuqurligi. */
  readonly w: number;
  readonly d: number;
  /** w o'qining burilishi (radian, x → z). */
  readonly angle: number;
  /** Uy old tomoni (yo'lga) qaragan yo'nalish (radian, x → z). */
  readonly face: number;
}
const round = (v: number): number => Math.round(v * 100) / 100;
/** 37b: har barg (va tomon) bo'yicha villalar qatori — boshlanish (barg bo'ylab, m) va soni. Villalar suv ≥ 60 m bo'lgan joydan
 *  boshlanadi, suvdagi joylari boshqa quruqlikdan ≥ 20 m (`scripts/palma-villas.ts` hisoblaydi, test tekshiradi). Kalit: `barg:tomon`. */
export const FROND_VILLAS: Readonly<Record<string, readonly [number, number]>> = {
  '1:-1': [14, 5], '2:-1': [26, 12], '3:1': [15, 13], '4:1': [14, 14], '5:1': [16, 11], '6:-1': [97, 5],
  '7:1': [14, 5], '8:1': [26, 12], '9:-1': [15, 13], '10:-1': [14, 14], '11:-1': [16, 11], '12:1': [97, 5],
  '13:-1': [70, 2], '13:1': [70, 2],
};
const frondPlots = (f: Frond): PalmaPlot[] => {
  const { u, n } = frondDir(f);
  const angle = round(palmaAngle(u[0], u[1]));
  const sides: readonly (-1 | 1)[] = f.villaSide === 0 ? [-1, 1] : [f.villaSide];
  const spots = sides.flatMap((sg) => {
    const [from, count] = FROND_VILLAS[`${f.id}:${sg}`] ?? [0, 0];
    return Array.from({ length: count }, (_, i) => ({ sg, t: from + PALMA.plotW / 2 + i * PALMA.plotW }));
  }).sort((p, q) => p.t - q.t || p.sg - q.sg);
  return spots.map(({ sg, t }, i): PalmaPlot => {
    const off = plotOffset(f, sg);
    const [x, z] = palmaToWorld(f.base[0] + u[0] * t + n[0] * off, f.base[1] + u[1] * t + n[1] * off);
    return { id: `PO-B${String(f.id).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`, frond: f.id, n: i + 1, x: round(x), z: round(z), w: PALMA.plotW, d: PALMA.plotD, angle, face: round(palmaAngle(-sg * n[0], -sg * n[1])) };
  });
};
export const PALMA_PLOTS: readonly PalmaPlot[] = FRONDS.flatMap(frondPlots);

/** Aylangan to'rtburchak (shahar koordinatasida): markaz, eni `w` (`angle` o'qi bo'ylab), chuqurligi `d`. */
export interface PalmaRect { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly angle: number }
/** Villaning suvdagi joylari (hozircha faqat joy; model va sotuv keyin). Saytda faqat pristan chiziladi. */
export interface PalmaBerth { readonly plot: string; readonly pier: PalmaRect; readonly yacht: PalmaRect; readonly water: PalmaRect }
/** Plyaj chetidan (suv chizig'idan) o'lchanadi: u — qirg'oq bo'ylab (suvga qaraganda o'ngga +), v — suvga. */
export const BERTH = {
  pier: { u: 2.75, w: 2.5, v0: 0, v1: 12 },
  /** Yaxta pristan uchida, qirg'oqqa parallel (yon tomoni bilan bog'lanadi) — eng katta yaxta (22 m) sig'adi. */
  yacht: { u: 0, w: 22, v0: 12.5, v1: 18.5 },
  /** "Suvda" (gidrotsikl, platforma) — plyajning chap qismida. */
  water: { u: -7, w: 7, v0: 2.5, v1: 8.5 },
} as const;
const berthOf = (p: PalmaPlot): PalmaBerth => {
  // Suvga qarab: orqa (−face), o'ng — (−bz, bx).
  const [bx, bz] = [-Math.cos(p.face), -Math.sin(p.face)];
  const [rx, rz] = [-bz, bx];
  const shore = p.d / 2 + SECTION.beach;
  const rect = ({ u, w, v0, v1 }: { readonly u: number; readonly w: number; readonly v0: number; readonly v1: number }): PalmaRect => {
    const v = shore + (v0 + v1) / 2;
    return { x: round(p.x + rx * u + bx * v), z: round(p.z + rz * u + bz * v), w, d: v1 - v0, angle: round(Math.atan2(rz, rx)) };
  };
  return { plot: p.id, pier: rect(BERTH.pier), yacht: rect(BERTH.yacht), water: rect(BERTH.water) };
};
export const PALMA_BERTHS: readonly PalmaBerth[] = PALMA_PLOTS.map(berthOf);
/** Aylangan to'rtburchak burchaklari. */
export const rectCorners = (r: PalmaRect): readonly (readonly [number, number])[] => {
  const [c, s] = [Math.cos(r.angle), Math.sin(r.angle)];
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i = 0, j = 0]) => [r.x + c * i * (r.w / 2) - s * j * (r.d / 2), r.z + s * i * (r.w / 2) + c * j * (r.d / 2)] as const);
};
export const PALMA_PLOT_ID = /^PO-B\d{2}-\d{2}$/;
/** Har barg boshida bitta "Tez kunda" lavhasi (har uchastkada emas — telefon og'irlashmasin). */
export const FROND_SIGNS: readonly { readonly frond: number; readonly x: number; readonly z: number }[] = FRONDS.map((f) => {
  const { u, n } = frondDir(f);
  const first = Math.min(...[-1, 1].map((sg) => FROND_VILLAS[`${f.id}:${sg}`]?.[0] ?? Infinity));
  const t = Number.isFinite(first) ? Math.max(6, first - 4) : 6;
  const o = frondRoadOffset(f);
  const [x, z] = palmaToWorld(f.base[0] + u[0] * t + n[0] * o, f.base[1] + u[1] * t + n[1] * o);
  return { frond: f.id, x: round(x), z: round(z) };
});

export type PalmaSiteKind = 'mehmonxona' | 'aquapark' | 'plyaj' | 'golf' | 'sharshara';
export interface PalmaSite { readonly id: string; readonly kind: PalmaSiteKind; readonly x: number; readonly z: number; readonly yaw: number; readonly w: number; readonly d: number }
/** Yarim oyda keyin quriladigan joylar (gradus): qurilish maydoni, kran, "Tez orada" lavhasi. */
const SITE_SPOTS: readonly (readonly [string, PalmaSiteKind, number, number])[] = [
  ['mehmonxona', 'mehmonxona', 98, 48], ['aquapark', 'aquapark', 128, 40], ['plyaj', 'plyaj', 52, 36],
  ['mehmonxona2', 'mehmonxona', 200, 32], ['mehmonxona3', 'mehmonxona', -20, 32], ['golf', 'golf', 226, 40], ['sharshara', 'sharshara', -44, 36],
];
/** Yarim oy kesimi: ichki qirg'oq → yo'l (r = rc − 8) → tashqi tomonda joylar. */
export const CRESCENT_ROAD_R = PALMA.rc - 8;
const SITE_R = PALMA.rc + 9;
export const PALMA_SITES: readonly PalmaSite[] = SITE_SPOTS.map(([id, kind, a, w]) => {
  const t = (a * Math.PI) / 180;
  const [x, z] = palmaToWorld(SITE_R * Math.cos(t), SITE_R * Math.sin(t));
  return { id, kind, x: round(x), z: round(z), yaw: round(-palmaAngle(-Math.sin(t), Math.cos(t))), w, d: 20 };
});
/** 2 ochiq yo'lak yonida 2 mayoq — yarim oy uchlarida. */
export const LIGHTHOUSES: readonly (readonly [number, number])[] = [PALMA.gaps[0][1] + 4, PALMA.gaps[1][0] - 4].map((a) => {
  const t = (a * Math.PI) / 180;
  const [x, z] = palmaToWorld(PALMA.rc * Math.cos(t), PALMA.rc * Math.sin(t));
  return [round(x), round(z)] as const;
});
/** Eski villa uchastkalari: markazi kolboyi2.py dagi LAG (±10 m) ichida — 195 ta. Bazada `plots_removed`. */
const REMOVE_BOX = [680, 680, 1788.06, 1788.06] as const;
export const palmaRemoved = (plan: MasterPlan): readonly string[] =>
  plan.plots.filter((p) => p.x > REMOVE_BOX[0] && p.x < REMOVE_BOX[2] && p.z > REMOVE_BOX[1] && p.z < REMOVE_BOX[3]).map((p) => p.id);

const STEP_M = 1;
/** Yo'lning lagunadan tashqaridagi bo'laklari (yo'l laguna qirg'og'ida tugaydi). */
const clipRoad = (r: Road): readonly Road[] => {
  const isTilted = r.angle !== undefined;
  const len = isTilted || r.w > r.d ? r.w : r.d;
  const at = (u: number): readonly [number, number] => (isTilted ? fromLocal(r, u, 0) : r.w > r.d ? [r.x + u, r.z] : [r.x, r.z + u]);
  const n = Math.ceil(len / STEP_M);
  const dry = Array.from({ length: n + 1 }, (_, i) => -len / 2 + (len * i) / n).map((u) => ({ u, ok: !inLagoon(...at(u)) }));
  if (dry.every((s) => s.ok)) return [r];
  const runs: (readonly [number, number])[] = [];
  let start: number | null = null;
  for (const [i, s] of dry.entries()) {
    if (s.ok && start === null) start = s.u;
    if ((!s.ok || i === dry.length - 1) && start !== null) { runs.push([start, s.ok ? s.u : (dry[i - 1]?.u ?? start)]); start = null; }
  }
  return runs.filter(([a, b]) => b - a >= 4).map(([a, b]) => {
    const [x, z] = at((a + b) / 2);
    const piece = round(b - a);
    if (isTilted) return { ...r, x: round(x), z: round(z), w: piece };
    return r.w > r.d ? { ...r, x: round(x), w: piece } : { ...r, z: round(z), d: piece };
  });
};

/** Eski reja + Palma orol: lagunadagi uchastka, yo'l va boshqa narsalar olib tashlanadi (ID'lar o'zgarmaydi). */
export const applyPalma = (plan: MasterPlan): MasterPlan => {
  const removed = new Set(palmaRemoved(plan));
  const dry = <T extends { readonly x: number; readonly z: number }>(list: readonly T[]): T[] => list.filter((o) => !inLagoon(o.x, o.z));
  return {
    ...plan,
    plots: plan.plots.filter((p) => !removed.has(p.id)),
    expansions: plan.expansions.filter((e) => !removed.has(e.plotId) && !inLagoon(e.x, e.z)),
    commerce: dry(plan.commerce),
    buildings: dry(plan.buildings),
    greens: plan.greens.filter(([x, z]) => !inLagoon(x, z)),
    roads: plan.roads.flatMap(clipRoad),
  };
};

/** Orol yo'llari (ko'prik + tana, toj yo'li, barglar, yarim oy) — mashina shu yerda paydo bo'ladi (`roadSpot`).
 *  Chizish `world/palmaGround.ts` da; bu ro'yxat faqat joy topish uchun (shahar `plan.roads` ga qo'shilmaydi). */
const roadPiece = (a: readonly [number, number], b: readonly [number, number], width: number, kind: Road['kind']): Road => {
  const [x, z] = palmaToWorld((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  return { x, z, w: Math.hypot(b[0] - a[0], b[1] - a[1]), d: width, kind, angle: palmaAngle(b[0] - a[0], b[1] - a[1]) };
};
const ARC_STEP = 4;
export const PALMA_ROADS: readonly Road[] = [
  roadPiece([0, MAIN_Y - 12], [0, TRUNK_TOP], 15, 'halqa'),
  roadPiece([0, B_Y - 1], [0, T_Y - 24], 8, 'kocha'),
  ...FRONDS.map((f) => {
    const { len, u, n } = frondDir(f);
    const o = frondRoadOffset(f);
    const p = (t: number): readonly [number, number] => [f.base[0] + u[0] * t + n[0] * o, f.base[1] + u[1] * t + n[1] * o];
    return roadPiece(p(f.villaSide === 0 ? 0 : -14), p(len - 4), SECTION.road, 'kocha');
  }),
  ...crescentRoads(),
];
function crescentRoads(): Road[] {
  const pt = (deg: number): readonly [number, number] => [CRESCENT_ROAD_R * Math.cos((deg * Math.PI) / 180), CRESCENT_ROAD_R * Math.sin((deg * Math.PI) / 180)];
  return CRESCENT_ARCS.flatMap(([a0, a1]) => {
    const n = Math.max(1, Math.ceil((a1 - a0 - 2) / ARC_STEP));
    return Array.from({ length: n }, (_, i) => roadPiece(pt(a0 + 1 + ((a1 - a0 - 2) * i) / n), pt(a0 + 1 + ((a1 - a0 - 2) * (i + 1)) / n), 7, 'kocha'));
  });
}
