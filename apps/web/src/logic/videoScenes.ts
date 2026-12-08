/** 46-qadam (sayt qismi): reklama videosining 7 klipi — kamera yo'llari va vaqt jadvallari (sof hisob, test qilinadi).
 *  Sahna holati (uylar, o'yinchilar, qurilish) `app/videoScenes.ts` da; bu yerda faqat "t soniyada nima bo'ladi". */
import { padHeight, palmaToWorld, PALMA_PLOTS, type Plot } from '../../../../packages/shared/src/index.ts';
import type { Pose } from './cameraPath.ts';
import { floorAt } from './tunnel.ts';

export type SceneId = 's1' | 's2' | 's3' | 's4' | 's5' | 's6' | 's7';
export const SCENES: Readonly<Record<SceneId, { readonly file: string; readonly seconds: number }>> = {
  s1: { file: 's1-shahar', seconds: 6 }, s2: { file: 's2-qurilish', seconds: 7 }, s3: { file: 's3-bezash', seconds: 4 }, s4: { file: 's4-dostlar', seconds: 6 },
  s5: { file: 's5-minora-palma', seconds: 8 }, s6: { file: 's6-tunnel', seconds: 4 }, s7: { file: 's7-yakun', seconds: 6 },
};
export const isSceneId = (v: string): v is SceneId => v in SCENES;

export const clamp01 = (t: number): number => Math.max(0, Math.min(1, t));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Silliq boshlanib, silliq tugaydi. */
export const ease = (t: number): number => { const k = clamp01(t); return k * k * (3 - 2 * k); };
const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t), tx: lerp(a.tx, b.tx, t), ty: lerp(a.ty, b.ty, t), tz: lerp(a.tz, b.tz, t) });
/** Uchastkaning old tomoni (ko'chaga qaragan) yo'nalishi. */
const frontYaw = (p: Plot): number => (p.rot * Math.PI) / 2;

// ---------- 1. Shahar ustidan past uchish → minora ----------
/** Janubdan, ko'chalar ustidan 40 m balandlikda minora tomon; minora uzoqda, kadr markazida. */
export const s1Pose = (t: number): Pose => {
  const k = ease(t / SCENES.s1.seconds * 0.85 + 0.075);
  return { x: lerp(-60, -20, k), y: lerp(44, 40, k), z: lerp(1100, 600, k), tx: 0, ty: lerp(80, 70, k), tz: 0 };
};

// ---------- 2. Qurilish: birinchi uy oddiy tezlikda, keyin yonidagilar tezroq ----------
export interface BuildStep { readonly at: number; readonly seconds: number }
/** Har uy qachon boshlanadi va necha soniyada quriladi (BUILD_MS = 2,7 s — birinchisi aynan shunday). */
export const S2_STEPS: readonly BuildStep[] = [{ at: 0.4, seconds: 2.7 }, { at: 3.2, seconds: 1.15 }, { at: 4.4, seconds: 1.15 }, { at: 5.6, seconds: 1.15 }];
/** t paytida: qaysi uy qurilyapti (indeks) va qanchasi (0..1); undan oldingilari tayyor. */
export const s2Build = (t: number): { readonly index: number; readonly progress: number; readonly done: number } => {
  let done = 0;
  for (let i = 0; i < S2_STEPS.length; i++) {
    const s = S2_STEPS[i]!;
    if (t < s.at) return { index: -1, progress: 0, done };
    const p = (t - s.at) / s.seconds;
    if (p < 1) return { index: i, progress: p, done };
    done = i + 1;
  }
  return { index: -1, progress: 0, done };
};
/** Birinchi uy atrofida sekin aylanish; ketma-ket uylar ham kadrga sig'sin (nishon — ularning o'rtasi tomon siljiydi). */
export const s2Pose = (t: number, first: Plot, all: readonly Plot[]): Pose => {
  const k = t / SCENES.s2.seconds;
  const cx = all.reduce((s, p) => s + p.x, 0) / all.length;
  const cz = all.reduce((s, p) => s + p.z, 0) / all.length;
  const tx = lerp(first.x, cx, ease(k * 1.4 - 0.3));
  const tz = lerp(first.z, cz, ease(k * 1.4 - 0.3));
  const yaw = frontYaw(first) + lerp(-0.75, 0.35, k);
  const r = lerp(46, 70, ease(k));
  const y = padHeight(first);
  return { x: tx + Math.sin(yaw) * r, y: y + lerp(20, 34, ease(k)), z: tz + Math.cos(yaw) * r, tx, ty: y + 3, tz };
};
/** Bo'sh uchastka yonidagi uchastkalar: o'sha ko'cha va turi, eng yaqinidan (birinchisi — o'zi). */
export const neighbours = (first: Plot, plots: readonly Plot[], count: number): readonly Plot[] =>
  [first, ...plots.filter((p) => p.id !== first.id && p.type === first.type && p.streetId === first.streetId && p.rot === first.rot)
    .sort((a, b) => Math.hypot(a.x - first.x, a.z - first.z) - Math.hypot(b.x - first.x, b.z - first.z)).slice(0, count - 1)];

// ---------- 3. Bezash: hovliga birin-ketin ----------
/** "nuqta:bezak" — basseyn, mashina, daraxt (do'kondagi haqiqiy bezaklar; 5-level uy). */
export const S3_DECOR: readonly string[] = ['old_hovli_chap:dam_basseyn', 'garaj_oldi:avto_sedan', 'old_hovli_ong:tree_chinor', 'burchak_1:daraxt_olma'];
export const s3Placed = (t: number): readonly string[] => S3_DECOR.slice(0, Math.max(0, Math.min(S3_DECOR.length, Math.floor((t - 0.35) / 0.8) + 1)));
export const s3Pose = (t: number, p: Plot): Pose => {
  const k = ease(t / SCENES.s3.seconds);
  const yaw = frontYaw(p) + lerp(0.55, 0.15, k);
  const r = lerp(36, 31, k);
  const y = padHeight(p);
  return { x: p.x + Math.sin(yaw) * r, y: y + lerp(19, 15, k), z: p.z + Math.cos(yaw) * r, tx: p.x, ty: y + 1.5, tz: p.z };
};

// ---------- 4. Do'stlar: ko'chada yurish, chat, raqs, mashinada ----------
export type S4Phase = 'walk' | 'dance' | 'drive';
export const s4Phase = (t: number): S4Phase => (t < 2.9 ? 'walk' : t < 4.3 ? 'dance' : 'drive');
/** Ko'cha bo'ylab masofa (m) — yurish 1,6 m/s, mashina tezlashadi. Raqsda joyida. */
export const s4Along = (t: number): number => {
  if (t < 2.9) return t * 1.6;
  if (t < 4.3) return 2.9 * 1.6;
  const d = t - 4.3;
  return 2.9 * 1.6 + 2 + d * d * 4.5;
};
/** Chat pufakchasi ko'rinishi (0..1): yurish paytida. */
export const s4Bubble = (t: number): number => clamp01(Math.min((t - 0.5) / 0.25, (2.7 - t) / 0.25));

// ---------- 5. Tun: minora, keyin Palma orol ustidan ----------
export const S5_SPLIT = 4;
/** Kun → tun: chiroqlar yonadi (0,86 → 0,95). */
export const s5Day = (t: number): number => lerp(0.86, 0.95, ease(t / 2.2));
export const s5Pose = (t: number): Pose => {
  if (t < S5_SPLIT) {
    const a = lerp(0.55, 0.95, t / S5_SPLIT);
    const r = lerp(265, 235, t / S5_SPLIT);
    return { x: Math.sin(a) * r, y: lerp(26, 34, t / S5_SPLIT), z: Math.cos(a) * r, tx: 0, ty: 78, tz: 0 };
  }
  // Palma: 3-barg bo'ylab, suv tomondan, villalar (yaxta bilan) yonidan past uchib o'tadi.
  const k = ease((t - S5_SPLIT) / (SCENES.s5.seconds - S5_SPLIT) * 0.9 + 0.05);
  const [a, b] = [plotXZ('PO-B03-02'), plotXZ('PO-B03-11')];
  const [fx, fz] = [Math.sin(S5_FACE), Math.cos(S5_FACE)];
  const [cx, cz] = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
  return { x: cx + fx * 62 - (b[0] - a[0]) * 0.12, y: lerp(34, 24, k), z: cz + fz * 62 - (b[1] - a[1]) * 0.12, tx: cx + (b[0] - a[0]) * 0.1, ty: 3, tz: cz + (b[1] - a[1]) * 0.1 };
};
/** Palma qismi: oqshom (villalar ko'rinadi, chiroqlar yonadi). */
export const S5_PALMA_DAY = 0.885;
const S5_FACE = 0.96;
const plotXZ = (id: string): readonly [number, number] => {
  const p = PALMA_PLOTS.find((q) => q.id === id);
  if (!p) throw new Error(`Palma uchastkasi yo‘q: ${id}`);
  return [p.x, p.z];
};
/** Palma uchastkalari o'rtasi (sinov: kamera orol ustida). */
export const PALMA_MID: readonly [number, number] = [PALMA_PLOTS.reduce((s, p) => s + p.x, 0) / PALMA_PLOTS.length, PALMA_PLOTS.reduce((s, p) => s + p.z, 0) / PALMA_PLOTS.length];

// ---------- 6. Suv osti tunneli ----------
const EYE = 1.7;
/** Shisha qismda (ly 383–418) sekin yurish: odam bo'yida, oldinga-chapga qarab (baliqlar va manta shisha ortida). */
export const s6Pose = (t: number): Pose => {
  const ly = lerp(384, 396, t / SCENES.s6.seconds);
  const ahead = ly + 9; // tunnel oxiridagi devor kadrga kirmasin
  const [x, z] = palmaToWorld(1.2, ly);
  const [tx, tz] = palmaToWorld(lerp(-6, -8, t / SCENES.s6.seconds), ahead);
  return { x, y: floorAt(ly) + EYE, z, tx, ty: floorAt(ahead) + EYE + 0.4, tz };
};
/** Tunnel jonzotlari vaqti: manta (ly ≈ 400 da, 11 s) sahna o'rtasida kamera yonidan o'tadi. */
export const s6LifeTime = (t: number): number => 8.7 + t;

// ---------- 7. Yakun: shahar ustiga ko'tarilish ----------
export const s7Pose = (t: number): Pose => {
  const k = ease(t / SCENES.s7.seconds);
  const a: Pose = { x: 120, y: 30, z: 420, tx: 40, ty: 18, tz: 160 };
  const b: Pose = { x: 260, y: 520, z: 900, tx: 0, ty: 0, tz: 0 };
  return lerpPose(a, b, k);
};
