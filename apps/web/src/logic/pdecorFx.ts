/** 31-qadam: premium bezaklarning harakatli qismlari — parrak, shar, neon yurak, prozhektor nuri, kino ekrani, raqs kataklari, salyut.
 *  Faqat hisob (Three.js yo'q). Kuchsiz telefonda t = 0 — harakatsiz (tunda nur va ekran turadi, miltillash yo'q). */
import { hash01 } from '../../../../packages/shared/src/index.ts';
import { FIREWORKS_SECONDS, type PdecorFx } from '../../../../packages/shared/src/premiumDecor.ts';
import { item, type Item } from './item.ts';
import type { PdecorFrame } from './placement.ts';

/** Tun shu darajadan oshsa (0 kun … 1 tun) nurlar ko'rinadi, chiroqlar miltillaydi. */
export const NIGHT_ON = 0.5;
const ROTOR_SPEED = 14;
const TAIL_SPEED = 22;
const FLOAT_AMPLITUDE = 0.3;
const FLOAT_PERIOD = 6;
const HEART_PERIOD = 4;
const BEAM_SPEED = 0.45;
const DISCO_SPEED = 1.2;
/** Raqs kataklari rangi sekundiga shuncha almashadi; kimdir raqsga tushsa — `DANCE_BOOST` baravar tezroq. */
const TILE_RATE = 1.2;
export const DANCE_BOOST = 3;
const TILE_COLORS = ['#ff4fa3', '#41d9ff', '#ffd23f', '#7cff6b'] as const;
const SCREEN_COLORS = ['#cfe3ff', '#ffd9b8', '#d9ffd6', '#f2d4ff'] as const;
const SCREEN_PERIOD = 5;
/** Kunduzi ekran — och havorang (o'chiq). */
const SCREEN_DAY = '#bfe3ff';
/** Salyut: har portlash shuncha soniya o'sadi va so'nadi, navbat bilan. */
const BURST_LIFE = 1.8;
const BURST_GAP = 0.6;

export interface FxState {
  /** Sekund (kuchsiz telefonda 0). */
  readonly t: number;
  readonly night: number;
  /** Raqs maydonchasida kimdir raqsga tushyaptimi. */
  readonly isDancing: boolean;
  /** Mushak otilganidan beri o'tgan vaqt, s (yo'q bo'lsa null). */
  readonly fireworksAge: number | null;
}

interface Pose { readonly dy: number; readonly yaw: number; readonly sx: number; readonly sy: number; readonly sz: number; readonly tint?: string }
const REST: Pose = { dy: 0, yaw: 0, sx: 1, sy: 1, sz: 1 };
const pick = <T>(list: readonly T[], i: number): T => list[((i % list.length) + list.length) % list.length]!;

/** Shu qism shu paytda qanday turadi (null — ko'rinmaydi). */
export const fxPose = (fx: PdecorFx, index: number, s: FxState): Pose | null => {
  const isNight = s.night >= NIGHT_ON;
  const isMoving = s.t !== 0;
  const seed = hash01(`${fx.model}${index}`);
  switch (fx.kind) {
    case 'rotor': return { ...REST, yaw: s.t * ROTOR_SPEED };
    case 'tail': { const a = s.t * TAIL_SPEED; return isMoving ? { ...REST, sy: 0.2 + 0.8 * Math.abs(Math.cos(a)), sz: 0.2 + 0.8 * Math.abs(Math.sin(a)) } : REST; }
    case 'blink': return isNight && isMoving && Math.floor(s.t * 2 + index * 0.25) % 2 === 1 ? null : REST;
    case 'float': return { ...REST, dy: FLOAT_AMPLITUDE * Math.sin((2 * Math.PI * s.t) / FLOAT_PERIOD) };
    case 'fire': return isMoving ? { ...REST, sx: 1 + 0.08 * Math.sin(s.t * 9 + seed * 6), sz: 1 + 0.08 * Math.sin(s.t * 9 + seed * 6), sy: 1 + 0.25 * Math.sin(s.t * 13) } : REST;
    case 'heart': {
      if (!isNight || !isMoving) return REST;
      const k = 1 + 0.35 * Math.exp(-((s.t % HEART_PERIOD) * 5));
      return { ...REST, sx: k, sy: k, sz: k };
    }
    case 'beam': return isNight ? { ...REST, yaw: Math.sin(s.t * BEAM_SPEED + index * Math.PI) * 0.9 } : null;
    case 'screen': return { ...REST, tint: isNight ? pick(SCREEN_COLORS, Math.floor(s.t / SCREEN_PERIOD)) : SCREEN_DAY };
    case 'disco': return { ...REST, yaw: s.t * DISCO_SPEED };
    case 'tile': return { ...REST, tint: pick(TILE_COLORS, Math.floor(s.t * TILE_RATE * (s.isDancing ? DANCE_BOOST : 1)) + index) };
    case 'burst': {
      if (s.fireworksAge === null || s.fireworksAge > FIREWORKS_SECONDS) return null;
      // Har portlash o'z vaqtida: o'sadi, keyin so'nadi; 5 s ichida takrorlanadi.
      const local = (s.fireworksAge - index * BURST_GAP) % (BURST_LIFE + BURST_GAP * 2);
      if (local < 0 || local > BURST_LIFE) return null;
      const k = 0.25 + 0.75 * Math.sin((local / BURST_LIFE) * Math.PI * 0.5);
      return { ...REST, sx: k, sy: k, sz: k };
    }
  }
};

/** Bitta bezakning harakatli qismlari dunyoda. */
export const pdecorFxItems = (f: PdecorFrame, s: FxState): Item[] => f.d.fx.flatMap((fx, i) => {
  const pose = fxPose(fx, i, s);
  if (!pose) return [];
  const [c, sn] = [Math.cos(f.yaw), Math.sin(f.yaw)];
  const [lx, lz] = [fx.x * f.k, fx.z * f.k];
  const x = f.x + lx * c + lz * sn;
  const z = f.z - lx * sn + lz * c;
  return [item(fx.model, x, z, { y: f.y + (fx.y + pose.dy) * f.k, yaw: f.yaw + pose.yaw, sx: pose.sx * f.k, sy: pose.sy * f.k, sz: pose.sz * f.k, tint: pose.tint ?? null })];
});

/** Neon taxtadagi yozuv — egasining Instagram niki (avtomatik). */
export const neonText = (nick: string): string => `@${nick}`;
