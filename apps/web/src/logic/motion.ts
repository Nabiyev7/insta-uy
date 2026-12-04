import { CITY_HALF, LAGOON, WORLD_MAX, isPalmaWater } from '../../../../packages/shared/src/index.ts';
import type { Solid } from './item.ts';
import { inMinoraWater } from './minora.ts';
import { inTube, keepInTunnel } from './tunnel.ts';

export const PLAYER_RADIUS = 0.45;
export const CITY_LIMIT = CITY_HALF + 60;
/** 37-qadam: janubi-sharqda Palma orol bilan shahar kengaygan. */
export const CITY_LIMIT_MAX = WORLD_MAX;
/** Kengaytma laguna yonidagi chiziqdan boshlanadi. */
const PALMA_SIDE = 60;

export interface Point { readonly x: number; readonly z: number }

/** To'siqdan sirpanib chiqaradi: eng qisqa o'q bo'ylab. */
const pushOut = (p: Point, s: Solid, radius: number): Point => {
  const dx = p.x - s.x;
  const dz = p.z - s.z;
  const ox = s.hx + radius - Math.abs(dx);
  const oz = s.hz + radius - Math.abs(dz);
  if (ox <= 0 || oz <= 0) return p;
  return ox < oz ? { x: p.x + (dx < 0 ? -ox : ox), z: p.z } : { x: p.x, z: p.z + (dz < 0 ? -oz : oz) };
};

/** 37-qadam: laguna suviga kirib bo'lmaydi (orol, ko'prik va qirg'oq — quruqlik); suvga tegsa o'q bo'ylab sirpanadi. */
/** 35-qadam: markazdagi minora ko'li ham (faqat ko'priklar va orolcha). */
/** 40-qadam: suv osti tunneli ichi — quruq (shisha ichida yuriladi). */
export const isWaterAt = (x: number, z: number): boolean => (isPalmaWater(x, z) && !inTube(x, z)) || inMinoraWater(x, z);
const keepOffWater = (from: Point, to: Point): Point => {
  if (!isWaterAt(to.x, to.z)) return to;
  if (!isWaterAt(to.x, from.z)) return { x: to.x, z: from.z };
  if (!isWaterAt(from.x, to.z)) return { x: from.x, z: to.z };
  return from;
};

/** `hasBridge` — eski ko'l ko'prigi loyihasi (ko'l endi laguna ichida; parametr moslik uchun qoldi). */
export const movePlayer = (from: Point, dx: number, dz: number, solids: readonly Solid[], _hasBridge = false, radius = PLAYER_RADIUS): Point => {
  const target = { x: from.x + dx, z: from.z + dz };
  const pushed = solids.reduce<Point>((p, s) => pushOut(p, s, radius), target);
  const dry = keepInTunnel(from, keepOffWater(from, pushed), radius);
  // Shahar chegarasidan faqat orol tomonda (janubi-sharq burchagi) tashqariga chiqiladi.
  const hi = (other: number): number => (other > LAGOON.z0 - PALMA_SIDE ? CITY_LIMIT_MAX : CITY_LIMIT);
  const clamp = (v: number, other: number): number => Math.max(-CITY_LIMIT, Math.min(hi(other), v));
  return { x: clamp(dry.x, dry.z), z: clamp(dry.z, dry.x) };
};

/** Kamera va odam orasida devor bo'lsa, masofani qisqartiradi. */
export const cameraDistance = (from: Point, dirX: number, dirZ: number, wanted: number, height: number, solids: readonly Solid[]): number => {
  for (let d = 1; d <= wanted; d += 0.5) {
    const x = from.x + dirX * d;
    const z = from.z + dirZ * d;
    if (solids.some((s) => height < s.h && Math.abs(x - s.x) < s.hx + 0.3 && Math.abs(z - s.z) < s.hz + 0.3)) return Math.max(1.2, d - 0.6);
  }
  return wanted;
};

export interface Ray { readonly ox: number; readonly oy: number; readonly oz: number; readonly dx: number; readonly dy: number; readonly dz: number }
export interface PickBox { readonly id: string; readonly x: number; readonly z: number; readonly hx: number; readonly hz: number; readonly y0: number; readonly y1: number }

const slab = (o: number, d: number, lo: number, hi: number): readonly [number, number] => {
  if (Math.abs(d) < 1e-9) return o < lo || o > hi ? [Infinity, -Infinity] : [-Infinity, Infinity];
  const a = (lo - o) / d;
  const b = (hi - o) / d;
  return a < b ? [a, b] : [b, a];
};
export const rayBox = (r: Ray, b: PickBox): number | null => {
  const sx = slab(r.ox, r.dx, b.x - b.hx, b.x + b.hx);
  const sy = slab(r.oy, r.dy, b.y0, b.y1);
  const sz = slab(r.oz, r.dz, b.z - b.hz, b.z + b.hz);
  const near = Math.max(sx[0], sy[0], sz[0]);
  const far = Math.min(sx[1], sy[1], sz[1]);
  return near <= far && far > 0 ? Math.max(0, near) : null;
};
/** Uyni bosish: nur bilan kesishgan eng yaqin quti. */
export const pickNearest = (r: Ray, boxes: readonly PickBox[]): string | null => {
  let best: string | null = null;
  let bestT = Infinity;
  for (const b of boxes) {
    const t = rayBox(r, b);
    if (t !== null && t < bestT) {
      bestT = t;
      best = b.id;
    }
  }
  return best;
};

export const lerpAngle = (a: number, b: number, t: number): number => {
  const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return a + d * t;
};
