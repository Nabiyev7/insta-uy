/** 30-qadam: dizaynli uylarning harakatli qismlari — mo'ri tutuni, jakuzi bug'i, gulxan olovi, favvora, basseyn suvi.
 *  Faqat hisob (Three.js yo'q): vaqtga qarab joy va o'lcham. Kuchsiz telefonda harakatsiz (t = 0). */
import { hash01, padHeight, type Plot } from '../../../../packages/shared/src/index.ts';
import type { DesignFx, DesignInfo } from '../../../../packages/shared/src/premium.ts';
import { item, toWorld, yawOf, type Item } from './item.ts';

/** Bir vaqtda harakatlanadigan uylar soni (eng yaqinlari). */
export const FX_HOUSES = 6;
/** Effektlar shu masofagacha chiziladi, m. */
export const FX_RANGE = 140;

interface Motion { readonly dy: number; readonly sx: number; readonly sy: number }
const STILL: Motion = { dy: 0, sx: 1, sy: 1 };
/** Tutun/bug': ko'tarilib kattalashadi, oxirida yo'qoladi (kichrayadi), keyin qaytadan. */
const rise = (t: number, seed: number, speed: number, height: number, grow: number): Motion => {
  const phase = (t * speed + seed) % 1;
  const k = (1 + phase * grow) * (1 - phase ** 4);
  return { dy: phase * height, sx: k, sy: k };
};
const motionOf = (fx: DesignFx, t: number, seed: number): Motion => {
  if (t === 0) return STILL;
  switch (fx.kind) {
    case 'smoke': return rise(t, seed, 0.22, 2.6, 0.9);
    case 'steam': return rise(t, seed, 0.3, 1.1, 0.6);
    case 'fire': return { dy: 0, sx: 1 + 0.07 * Math.sin(t * 9 + seed * 6), sy: 1 + 0.2 * Math.sin(t * 11 + seed * 9) + 0.08 * Math.sin(t * 17) };
    case 'jet': return { dy: 0, sx: 1, sy: 0.8 + 0.25 * Math.sin(t * 3 + seed * 6) };
    case 'water': return { dy: 0.025 * Math.sin(t * 1.4 + seed * 6), sx: 1, sy: 1 };
  }
};

/** Bitta uyning effekt modellari (uy burilishi va uchastka balandligi bilan). */
export const designFxItems = (p: Plot, d: DesignInfo, t: number): Item[] => {
  const y = padHeight(p);
  const yaw = yawOf(p.rot);
  return d.fx.map((fx, i) => {
    const seed = hash01(`${p.id}${i}`);
    const m = motionOf(fx, t, seed);
    const [x, z] = toWorld(p, fx.x, fx.z);
    return item(fx.model, x, z, { y: y + fx.y + m.dy, yaw, sx: m.sx, sy: m.sy, sz: m.sx, seed });
  });
};
