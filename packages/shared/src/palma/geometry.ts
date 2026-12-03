/** 37-qadam: "PALMA OROL" geometriyasi — `docs/palma-orol/konsept/kolboyi2.py` (tasdiqlangan `F-kolboyi2.png`) bo'yicha, metrda.
 *  Mahalliy o'qlar: `ly` — tana bo'ylab (shahar markazidan janubi-sharqqa), `lx` — unga tik. Shahar koordinatasiga `palmaToWorld`. */

const SQ = Math.SQRT1_2;
export const PALMA = {
  plotW: 24, plotD: 30, road: 6, beach: 3, spineW: 34,
  /** Barglar uchi va yarim oy radiusi. */
  rt: 350, rc: 465, cresW: 50,
  trunkW: 90, trunkL: 350, bridgeL: 75, bridgeW: 24,
  /** Yarim oy yoyi (gradus) va undagi 2 ochiq yo'lak. */
  arc: [-62, 242] as const, gaps: [[18, 24], [156, 162]] as const,
} as const;
/** Barglar boshi va toj. */
export const B_Y = -PALMA.rt * 0.98;
export const T_Y = PALMA.rt * 0.62;
export const TRUNK_TOP = B_Y;
export const TRUNK_BOT = B_Y - PALMA.trunkL;
/** Materik qirg'og'i (ko'prik boshi). */
export const MAIN_Y = TRUNK_BOT - PALMA.bridgeL;
/** Ko'prik boshi shahar diagonal prospektida (705, 705) — tana markazga qaragan. */
export const PALMA_O = 705 - MAIN_Y * SQ;

type P2 = readonly [number, number];
export const palmaToWorld = (lx: number, ly: number): P2 => [PALMA_O + SQ * ly - SQ * lx, PALMA_O + SQ * ly + SQ * lx];
export const worldToPalma = (x: number, z: number): P2 => {
  const [dx, dz] = [x - PALMA_O, z - PALMA_O];
  return [SQ * (dz - dx), SQ * (dx + dz)];
};
/** Mahalliy yo'nalish (dlx, dly) shahar burchagiga: x o'qidan z tomonga (radian). */
export const palmaAngle = (dlx: number, dly: number): number => Math.atan2(SQ * dly + SQ * dlx, SQ * dly - SQ * dlx);

/** 37b: yon barg kesimi (yo'l tomondan suvga): qum 2 · piyoda yo'lak 3 · yo'l 6 · villa uchastkasi 30 · xususiy plyaj 6 = 47 m.
 *  O'rta barg — yo'l o'rtada, ikki tomonda uchastka va plyaj (78 m). */
export const SECTION = { sand: 2, walk: 3, road: 6, plot: 30, beach: 6 } as const;
export const SIDE_HW = (SECTION.sand + SECTION.walk + SECTION.road + SECTION.plot + SECTION.beach) / 2;
export const CENTER_HW = SECTION.road / 2 + SECTION.plot + SECTION.beach;

export interface Frond {
  readonly id: number;
  readonly side: -1 | 0 | 1;
  readonly base: P2;
  readonly tip: P2;
  /** Yarim eni. */
  readonly hw: number;
  /** Villalar qaysi tomonda: `n` (frondDir) bo'yicha +1/−1; o'rta bargda 0 (ikki tomonda). */
  readonly villaSide: -1 | 0 | 1;
}
/** Yon barglar (bir tomon; ikkinchisi oynadek): uch burchagi (gradus, lx o'qidan), tanadagi boshi (ly), uchi radiusi, villalar tomoni
 *  (+1 — yuqori, +ly; −1 — pastki). 37b: har bargda to'liq 1 qator villa — villalar juft barglarda bir-biriga qaraydi (orasida suv ≥ 60 m),
 *  villasiz tomonlar orasida tor kanal (≥ 20 m). Hisoblash: `scripts/palma-villas.ts`. */
export const FROND_LAYOUT: readonly (readonly [number, number, number, -1 | 1])[] = [
  [-65.8, -319, 381, 1], [-25.5, -208, 372, 1], [-6.8, -100, 351, -1], [12.7, 10, 378, -1], [32.3, 118, 355, -1], [51, 177, 373, 1],
];
const frondNormal = (base: P2, tip: P2): P2 => { const [dx, dy] = [tip[0] - base[0], tip[1] - base[1]]; const l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
/** 13 barg: chapda 1–6, o'ngda 7–12, o'rtada 13. */
export const FRONDS: readonly Frond[] = [
  ...([-1, 1] as const).flatMap((side, s) => FROND_LAYOUT.map(([phiDeg, baseY, r, villaUp], k): Frond => {
    const phi = (phiDeg * Math.PI) / 180;
    const base: P2 = [(side * PALMA.spineW) / 2, baseY];
    const tip: P2 = [side * r * Math.cos(phi), r * Math.sin(phi)];
    const n = frondNormal(base, tip);
    const up = n[1] >= 0 ? 1 : -1;
    return { id: s * FROND_LAYOUT.length + k + 1, side, base, tip, hw: SIDE_HW, villaSide: (villaUp * up) as -1 | 1 };
  })),
  { id: 13, side: 0, base: [0, T_Y - 20], tip: [0, PALMA.rt - 6], hw: CENTER_HW, villaSide: 0 },
];
export const frondDir = (f: Frond): { readonly len: number; readonly u: P2; readonly n: P2 } => {
  const [dx, dy] = [f.tip[0] - f.base[0], f.tip[1] - f.base[1]];
  const len = Math.hypot(dx, dy);
  return { len, u: [dx / len, dy / len], n: [-dy / len, dx / len] };
};
/** Barg ko'ndalang kesimida: yo'l o'qi va uchastka markazi (`n` bo'yicha siljish), villa tomoni ishorasi `sg`. */
export const frondRoadOffset = (f: Frond): number => (f.villaSide === 0 ? 0 : f.villaSide * (-f.hw + SECTION.sand + SECTION.walk + SECTION.road / 2));
export const plotOffset = (f: Frond, sg: -1 | 1): number => sg * (f.hw - SECTION.beach - SECTION.plot / 2);

/** Laguna: eski Ko'l bo'yi o'rnida, burchaklari yumaloq; chetida qumli qirg'oq. */
export const LAGOON = { x0: 690, z0: 690, x1: PALMA_O + PALMA.rc + PALMA.cresW / 2 + 40, z1: PALMA_O + PALMA.rc + PALMA.cresW / 2 + 40, r: 60, shore: 8 } as const;
/** Orol va laguna bilan shahar janubi-sharqda kengaydi: xarita, kamera va yurish chegarasi. */
export const WORLD_MAX = Math.ceil(LAGOON.x1 + 22);

const segDist = (x: number, y: number, a: P2, b: P2): number => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t);
};
const deg = (lx: number, ly: number): number => (Math.atan2(ly, lx) * 180) / Math.PI;
/** Yarim oy bo'laklari (gradus): 2 ochiq yo'lak orasida. */
export const CRESCENT_SEGMENTS: readonly (readonly [number, number])[] = (() => {
  const out: (readonly [number, number])[] = [];
  let a: number = PALMA.arc[0];
  for (const [g0, g1] of PALMA.gaps) { out.push([a, g0]); a = g1; }
  out.push([a, PALMA.arc[1]]);
  return out;
})();
const onArc = (r: number, a0: number, a1: number, lx: number, ly: number, half: number): boolean => {
  const end = (a: number): P2 => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
  if (Math.hypot(lx - end(a0)[0], ly - end(a0)[1]) <= half || Math.hypot(lx - end(a1)[0], ly - end(a1)[1]) <= half) return true;
  if (Math.abs(Math.hypot(lx, ly) - r) > half) return false;
  let a = deg(lx, ly);
  while (a < a0) a += 360;
  return a <= a1;
};

/** Mahalliy nuqta orol quruqligidami (`margin` — qirg'oqdan ichkariga musbat). Ko'prik ham quruqlik. */
export const onPalmaLocal = (lx: number, ly: number, margin = 0): boolean => {
  if (Math.abs(lx) <= PALMA.bridgeW / 2 - margin && ly >= MAIN_Y - 12 && ly <= TRUNK_BOT + 1) return true;
  if (Math.abs(lx) <= PALMA.trunkW / 2 - margin && ly >= TRUNK_BOT && ly <= TRUNK_TOP + 1) return true;
  if (Math.abs(lx) <= PALMA.spineW / 2 - margin && ly >= B_Y && ly <= T_Y) return true;
  if (FRONDS.some((f) => segDist(lx, ly, f.base, f.tip) <= f.hw - margin)) return true;
  return CRESCENT_SEGMENTS.some(([a0, a1]) => onArc(PALMA.rc, a0, a1, lx, ly, PALMA.cresW / 2 - margin));
};
export const onPalma = (x: number, z: number, margin = 0): boolean => {
  const [lx, ly] = worldToPalma(x, z);
  return onPalmaLocal(lx, ly, margin);
};

const inRoundRect = (x: number, z: number, inset: number): boolean => {
  const [x0, z0, x1, z1, r] = [LAGOON.x0 + inset, LAGOON.z0 + inset, LAGOON.x1 - inset, LAGOON.z1 - inset, Math.max(1, LAGOON.r - inset)];
  if (x <= x0 || x >= x1 || z <= z0 || z >= z1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cz = Math.min(Math.max(z, z0 + r), z1 - r);
  return Math.hypot(x - cx, z - cz) < r;
};
/** Laguna chetidagi quruqlik "burunlari": eski reja binolari suvga tushmasin (mahalla markazi). */
export const LAGOON_CAPES: readonly (readonly [number, number, number, number])[] = [[636, 1007, 748, 1127]];
const inCape = (x: number, z: number, grow: number): boolean => LAGOON_CAPES.some(([a, b, c, d]) => x > a - grow && x < c + grow && z > b - grow && z < d + grow);
/** Laguna maydoni (qirg'oq bilan): eski shahar narsalari bu yerda chizilmaydi. */
export const inLagoon = (x: number, z: number, margin = 0): boolean => inRoundRect(x, z, -margin) && !inCape(x, z, -margin);
/** Suv: lagunada, qirg'oqdan ichkarida, orolda emas. */
export const isPalmaWater = (x: number, z: number): boolean => inRoundRect(x, z, LAGOON.shore) && !inCape(x, z, LAGOON.shore) && !onPalma(x, z);

/** Suv osti tunneli: o'rta barg uchidan yarim oyga (ichi chizilmaydi — portaldan portalga o'tiladi). */
export const TUNNEL = { a: [0, PALMA.rt + 24] as P2, b: [0, PALMA.rc - PALMA.cresW / 2 + 8] as P2, half: 5 } as const;
/** Darvoza-ark: ko'prikdan keyin, tana boshida. */
export const ARCH_LY = TRUNK_BOT + 14;
/** Monorels estakadasi tana bo'ylab (ark ortidan tojgacha — ko'prikda ustun arkni to'smaydi), hozircha poyezdsiz. */
export const MONORAIL = { lx: 0, from: ARCH_LY + 10, to: T_Y - 30, step: 40, height: 8 } as const;
