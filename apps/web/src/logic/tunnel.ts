/** 40-qadam: Palma orol suv osti shisha tunneli — o'rta barg uchidan (rampa pastga) laguna tagidan yarim oyga (rampa yuqoriga).
 *  Teleport yo'q: yer balandligi rampada pasayadi, tunnel tagida −8,5 m. Sof hisob (Three.js yo'q) — test qilinadi. */
import { palmaToWorld, worldToPalma, type Road } from '../../../../packages/shared/src/index.ts';

/** Kesim: ichki radius (shisha), devor tashqi cheti, yo'l va yo'lak. Tunnel o'qi `lx = 0` (o'rta barg yo'li). */
export const TUBE = { r: 6.5, outer: 7.5, road: 3.5, canopyR: 7, canopyY: 1, parapet: 1 } as const;
/** Yo'l bo'ylab (ly) asosiy nuqtalar: rampa A boshi/oxiri, qirg'oq A (shisha boshlanadi), shisha tugaydi (glassB), rampa B oxiri (yarim oy yo'li chetida).
 *  Yarim oy tor (eni 50 m), shuning uchun rampa B lagunada boshlanadi: glassB (418) dan yarim oy qirg'og'igacha (≈ 440) devorli rampa suvdan chiqib turadi
 *  (krem devor, parapet, ayvon) — shisha va halqalar hech qayerda suv yuzasidan chiqmaydi. */
export const PATH = { a0: 327, a1: 378, shoreA: 383, glassB: 418, b1: 454 } as const;
/** Shisha tepasi va halqalar suv sathidan (−1,3 m) pastda qolsin. */
export const FLOOR = -8.5;
/** Rampa B (yarim oy tomonda) qisqa va tikroq (≈ 24%). */
const KNOTS: readonly (readonly [number, number])[] = [[PATH.a0, 0], [PATH.a1, FLOOR], [PATH.glassB, FLOOR], [PATH.b1, 0]];

/** Tunnel yo'li balandligi (ly bo'yicha); tashqarida 0. */
export const floorAt = (ly: number): number => {
  if (ly <= PATH.a0 || ly >= PATH.b1) return 0;
  for (let i = 1; i < KNOTS.length; i++) {
    const [y0, h0] = KNOTS[i - 1]!;
    const [y1, h1] = KNOTS[i]!;
    if (ly <= y1) return h0 + ((h1 - h0) * (ly - y0)) / (y1 - y0);
  }
  return 0;
};
/** Shisha yoy asosi: suv ostida — yo'l sathida; rampalarda — parapet ustida (ayvon). */
export const isUnderwater = (ly: number): boolean => ly > PATH.shoreA && ly < PATH.glassB;

/** Nuqta tunnel (yoki rampa) ichidami: shisha/devorlar orasida. */
export const inTube = (x: number, z: number, margin = 0): boolean => {
  const [lx, ly] = worldToPalma(x, z);
  return Math.abs(lx) < TUBE.r - margin && ly > PATH.a0 && ly < PATH.b1;
};
/** Tunnel izi (devorlar bilan): orol yeri shu yerda chizilmaydi (o'rniga rampa/tunnel). */
export const inTunnelFootprint = (lx: number, ly: number): boolean => Math.abs(lx) < TUBE.outer && ly > PATH.a0 && ly < PATH.b1;
const EDGE = 0.45;
/** Odam/mashina turgan joy balandligi tunnelda (tashqarida — null). */
export const tunnelFloor = (x: number, z: number): number | null => {
  const [lx, ly] = worldToPalma(x, z);
  // Devor yonida (odam yarim eni) — devor ustidagi yer (pastga tushib ketmaydi).
  if (Math.abs(lx) >= TUBE.r - EDGE || ly <= PATH.a0 || ly >= PATH.b1) return null;
  return floorAt(ly);
};

/** Chuqurroq joyda devordan chiqib bo'lmaydi va tepadan tushib bo'lmaydi (faqat rampa boshidan kiriladi). */
const DEEP = -0.6;
const WALL_GAP = 0.9;
export interface Pt { readonly x: number; readonly z: number }
export const keepInTunnel = (from: Pt, to: Pt, radius: number): Pt => {
  const [fx, fy] = worldToPalma(from.x, from.z);
  const [tx, ty] = worldToPalma(to.x, to.z);
  const wasInside = Math.abs(fx) < TUBE.r - radius && floorAt(fy) < DEEP;
  if (wasInside) {
    const half = TUBE.r - WALL_GAP - radius;
    if (Math.abs(tx) <= half) return to;
    const [x, z] = palmaToWorld(Math.sign(tx) * half, ty);
    return { x, z };
  }
  // Rampa boshidan (yo'l bo'ylab) kirish mumkin; yon tomondan (devor ustidan) chuqurga tushib bo'lmaydi.
  // Devor ustida yurish mumkin (qotib qolmaydi); faqat devordan ichkariga — chuqurga — qadam qo'yilmaydi.
  const isFalling = Math.abs(fx) >= TUBE.r - radius && Math.abs(tx) < TUBE.r - radius && floorAt(ty) < DEEP;
  return isFalling ? from : to;
};

// ---------- Kamera: tunnel ichida shiftdan va shishadan chiqmaydi ----------
export interface CamPose { readonly x: number; readonly y: number; readonly z: number; readonly tx: number; readonly ty: number; readonly tz: number }
const CAM_SIDE = TUBE.r - 1.6;
const CAM_ROOF = 1.1;
/** Kamera shifti (ly bo'yicha): suv ostida yo'l + r; rampada ayvon tepasi. */
export const roofAt = (ly: number): number => (isUnderwater(ly) ? floorAt(ly) + TUBE.r : TUBE.canopyY + TUBE.canopyR);
export const tunnelCamera = (p: CamPose): CamPose => {
  const [plx, ply] = worldToPalma(p.tx, p.tz);
  if (Math.abs(plx) >= TUBE.r || floorAt(ply) > DEEP) return p;
  const [clx, cly] = worldToPalma(p.x, p.z);
  const lx = Math.max(-CAM_SIDE, Math.min(CAM_SIDE, clx));
  const isInside = cly > PATH.a0 && cly < PATH.b1;
  const y = isInside ? Math.max(floorAt(cly) + 0.6, Math.min(p.y, roofAt(cly) - CAM_ROOF)) : p.y;
  const [x, z] = palmaToWorld(lx, cly);
  return { ...p, x, y, z };
};

/** NPC yo'lagi: tunnel bo'ylab (ikki yonda piyoda yo'lak). */
const ALONG = Math.atan2(Math.SQRT1_2, Math.SQRT1_2);
export const TUNNEL_WALK: Road = (() => {
  const [x, z] = palmaToWorld(0, (PATH.a0 + PATH.b1) / 2);
  return { x, z, w: PATH.b1 - PATH.a0 + 6, d: TUBE.r * 2 - 1.4, angle: ALONG, kind: 'kocha' } as Road;
})();

// ---------- Suv osti ----------
/** "Akvarium" hajmi: laguna tagi tunnel atrofida (eni ±60 m), qirg'oqdan qirg'oqqa. */
/** Uchlari qirg'oq yuzasidan biroz tashqarida (yuzalar ustma-ust tushib miltillamasin). */
export const AQUA = { half: 60, from: PATH.shoreA - 0.4, to: PATH.glassB + 0.4 } as const;
/** Qum tagi: tunnel ostidan chetga qarab chuqurlashadi, yengil to'lqinli. */
export const sandAt = (lx: number, ly: number): number => {
  const base = Math.min(floorAt(Math.min(Math.max(ly, AQUA.from + 1), AQUA.to - 1)), -5) - 1.4;
  const side = Math.min(1, Math.abs(lx) / AQUA.half);
  return base - 3 * side * side + 0.35 * Math.sin(lx * 0.31 + ly * 0.17) * Math.min(1, Math.abs(lx) / 10);
};
/** Baliqlar shishaga kirmaydi: o'qdan kamida shuncha. */
export const FISH_KEEP = TUBE.r + 1.6;
export interface Swim { readonly x: number; readonly y: number; readonly z: number; readonly yaw: number }
/** Baliq to'dasi markazi (mahalliy lx, y, ly): tunnel bo'ylab borib-keladi, yon tomonda. */
export const schoolAt = (k: number, seconds: number): { readonly lx: number; readonly y: number; readonly ly: number; readonly dir: number } => {
  const side = k % 2 === 0 ? 1 : -1;
  const span = (AQUA.to - AQUA.from) / 2 - 6;
  const mid = (AQUA.from + AQUA.to) / 2;
  const w = 0.07 + 0.015 * k;
  const ph = seconds * w + k * 1.7;
  const lx = side * (FISH_KEEP + 4 + 6 * (0.5 + 0.5 * Math.sin(ph * 0.6 + k)));
  return { lx, y: -3.2 - 1.6 * (0.5 + 0.5 * Math.sin(ph * 0.8 + k * 2)), ly: mid + span * Math.sin(ph), dir: Math.cos(ph) >= 0 ? 1 : -1 };
};
/** Manta: har `MANTA_EVERY` s da bir marta tunnel yonidan o'tadi (yarim oydan bargga yoki aksincha). */
export const MANTA_EVERY = 45;
const MANTA_PASS = 22;
export const mantaAt = (seconds: number): { readonly lx: number; readonly y: number; readonly ly: number; readonly dir: number } | null => {
  const t = seconds % MANTA_EVERY;
  if (t > MANTA_PASS) return null;
  const n = Math.floor(seconds / MANTA_EVERY);
  const dir = n % 2 === 0 ? 1 : -1;
  const k = t / MANTA_PASS;
  const from = AQUA.from - 4;
  const to = AQUA.to + 4;
  return { lx: (n % 3 === 0 ? -1 : 1) * (FISH_KEEP + 3.5), y: -4.6 + Math.sin(k * Math.PI * 2) * 0.6, ly: dir > 0 ? from + (to - from) * k : to - (to - from) * k, dir };
};
/** Kit: uzoqda, sekin suzadi. */
export const whaleAt = (seconds: number): { readonly lx: number; readonly y: number; readonly ly: number; readonly dir: number } => {
  const ph = seconds * 0.035;
  return { lx: -AQUA.half + 14, y: -6.5, ly: (AQUA.from + AQUA.to) / 2 + 18 * Math.sin(ph), dir: Math.cos(ph) >= 0 ? 1 : -1 };
};
/** Baliqlar soni sifatga qarab (kuchsiz telefonda ≤ 40). */
export const FISH_PER_SCHOOL = { low: 10, mid: 20, high: 30 } as const;
export const SCHOOLS = 4;
/** Tunnelga yaqinlik: ichki qism va jonzotlar faqat shu masofada chiziladi. */
export const INNER_RANGE = 250;
export const TUNNEL_MID: readonly [number, number] = palmaToWorld(0, (PATH.a0 + PATH.b1) / 2);
