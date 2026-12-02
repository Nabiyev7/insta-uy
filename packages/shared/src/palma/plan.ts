/** 37-qadam: Palma orol uchastkalari (246 ta, yopiq), keyingi joylar va eski rejaga qo'shilishi.
 *  Eski bosh reja (`masterplan.json`, qulf xeshi) O'ZGARMAYDI: lagunaga tushgan 195 ta villa uchastkasi faqat ko'rinmaydi va sotilmaydi
 *  (bazada `plots_removed`), yangi uchastkalar alohida ro'yxat (`palma.lock` bilan qulflangan). */
import type { MasterPlan, Road } from '../types.ts';
import { fromLocal } from '../masterplan/geometry.ts';
import { FRONDS, PALMA, frondDir, inLagoon, palmaAngle, palmaToWorld, type Frond } from './geometry.ts';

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
const frondPlots = (f: Frond): PalmaPlot[] => {
  const { len, u, n } = frondDir(f);
  const out: PalmaPlot[] = [];
  const angle = round(palmaAngle(u[0], u[1]));
  for (let tt = f.side ? 75 : 16; tt + PALMA.plotW / 2 < len - 10; tt += PALMA.plotW) {
    for (const sg of [-1, 1]) {
      const off = sg * (PALMA.road / 2 + PALMA.plotD / 2);
      const [x, z] = palmaToWorld(f.base[0] + u[0] * tt + n[0] * off, f.base[1] + u[1] * tt + n[1] * off);
      const id = `PO-B${String(f.id).padStart(2, '0')}-${String(out.length + 1).padStart(2, '0')}`;
      out.push({ id, frond: f.id, n: out.length + 1, x: round(x), z: round(z), w: PALMA.plotW, d: PALMA.plotD, angle, face: round(palmaAngle(-sg * n[0], -sg * n[1])) });
    }
  }
  return out;
};
/** Qo'shni barglar uchida orqa burchaklari tegsa (8 ta uchastka, ≤ 1,6 m) — chuqurligi 28 m, old tomoni yo'lda qoladi (SAVOLLAR 37). */
const TRIM = 2;
const local = (p: PalmaPlot, x: number, z: number): readonly [number, number] =>
  [(x - p.x) * Math.cos(p.angle) + (z - p.z) * Math.sin(p.angle), -(x - p.x) * Math.sin(p.angle) + (z - p.z) * Math.cos(p.angle)];
const overlaps = (a: PalmaPlot, b: PalmaPlot): boolean => [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([i = 0, j = 0]) => {
  const x = a.x + Math.cos(a.angle) * i * (a.w / 2) - Math.sin(a.angle) * j * (a.d / 2);
  const z = a.z + Math.sin(a.angle) * i * (a.w / 2) + Math.cos(a.angle) * j * (a.d / 2);
  const [u, v] = local(b, x, z);
  return Math.abs(u) < b.w / 2 && Math.abs(v) < b.d / 2;
});
const trimBacks = (list: readonly PalmaPlot[]): PalmaPlot[] => {
  const tight = new Set(list.filter((a) => list.some((b) => a.frond !== b.frond && Math.hypot(a.x - b.x, a.z - b.z) < 45 && (overlaps(a, b) || overlaps(b, a)))).map((p) => p.id));
  return list.map((p) => (tight.has(p.id) ? { ...p, d: p.d - TRIM, x: round(p.x + Math.cos(p.face) * (TRIM / 2)), z: round(p.z + Math.sin(p.face) * (TRIM / 2)) } : p));
};
export const PALMA_PLOTS: readonly PalmaPlot[] = trimBacks(FRONDS.flatMap(frondPlots));
export const PALMA_PLOT_ID = /^PO-B\d{2}-\d{2}$/;
/** Har barg boshida bitta "Tez kunda" lavhasi (har uchastkada emas — telefon og'irlashmasin). */
export const FROND_SIGNS: readonly { readonly frond: number; readonly x: number; readonly z: number }[] = FRONDS.map((f) => {
  const { u } = frondDir(f);
  const [x, z] = palmaToWorld(f.base[0] + u[0] * (f.side ? 58 : 6), f.base[1] + u[1] * (f.side ? 58 : 6));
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
