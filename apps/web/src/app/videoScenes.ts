/** 46-qadam (sayt qismi): reklama videosi sahnalari — faqat `?video=1` rejimida (saytning odatiy ishiga ta'sir qilmaydi).
 *  Kadr olish sekin bo'lsa ham animatsiyalar (qurilish, favvora, baliqlar, NPC) video vaqtida yursin — virtual soat:
 *  `performance.now` / `Date.now` sahna kadri vaqtiga bog'lanadi. Niklar, raqamlar, tugmalar kadrda yo'q (`director.isBare`). */
import { PerspectiveCamera, Vector3 } from 'three';
import { ANIM_CAR } from '../logic/drive.ts';
import { freshHouse } from '../logic/construction.ts';
import type { HouseState } from '../logic/placement.ts';
import {
  neighbours, s1Pose, s2Build, s2Pose, S2_STEPS, s3Placed, s3Pose, s4Along, s4Bubble, s4Phase, s5Day, s5Pose, S5_PALMA_DAY, S5_SPLIT, s6LifeTime, s6Pose, s7Pose, SCENES, type SceneId,
} from '../logic/videoScenes.ts';
import { BUILD_MS } from '../logic/construction.ts';
import { minoraDebug, minoraNicks } from './minoraNicks.ts';
import { city, director, remotes, type RemotePlayer } from './runtime.ts';
import { getApp, setApp } from './store.ts';
import { DEFAULT_AVATAR, type Plot } from '../../../../packages/shared/src/index.ts';
import { tunnelDebug } from '../world/Tunnel.tsx';

// ---------- Virtual soat ----------
const realPerf = performance.now.bind(performance);
const realDate = Date.now.bind(Date);
let virtualMs: number | null = null;
let perfBase = 0;
let dateBase = 0;
/** Sahnalar orasida vaqt orqaga ketmaydi (r3f soati manfiy qadam ko'rmasin). */
let sceneStartMs = 0;
const installClock = (): void => {
  if (virtualMs !== null) return;
  perfBase = realPerf();
  dateBase = realDate();
  virtualMs = 0;
  performance.now = () => perfBase + (virtualMs ?? 0);
  Date.now = () => dateBase + (virtualMs ?? 0);
};
const setSceneTime = (seconds: number): void => { virtualMs = sceneStartMs + seconds * 1000; };

// ---------- Sahna holati ----------
const VIDEO_FOV = 52;
interface Bubble { readonly text: string; readonly x: number; readonly y: number; readonly z: number; readonly alpha: number }
interface Running { readonly id: SceneId; readonly total: number; readonly step: (t: number) => Bubble | null }
let original: ReadonlyMap<string, HouseState> | null = null;
const originalHouses = (): ReadonlyMap<string, HouseState> => {
  original ??= getApp().houses;
  return original;
};
const housesWith = (base: ReadonlyMap<string, HouseState>, extra: readonly HouseState[]): Map<string, HouseState> => {
  const m = new Map(base);
  for (const h of extra) m.set(h.plot, h);
  return m;
};
const house = (plot: string, tier: number, decor: readonly string[] = []): HouseState => ({ ...freshHouse(plot), tier, wall: 1, roof: 2, decor });

/** Bo'sh, ochiq tumandagi, markazga yaqin hovli uchastkasi; yonida o'sha ko'chada yana 3 ta. */
const pickStreet = (): readonly Plot[] => {
  const s = getApp();
  const plots = s.plan?.plots ?? [];
  const open = new Set((s.boot?.districts ?? []).filter((d) => d.open).map((d) => d.id));
  const sorted = plots.filter((p) => p.type === 'hovli' && open.has(p.districtId)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  for (const p of sorted.slice(40)) {
    const row = neighbours(p, plots, 4);
    if (row.length === 4 && row.every((q) => Math.hypot(q.x - p.x, q.z - p.z) < 60)) return row;
  }
  throw new Error("ko‘cha topilmadi");
};
/** Egasi bor, ochiq tumandagi hovli (do'stlar shu uy oldidagi ko'chada yuradi). */
const pickHomeStreet = (): Plot => {
  const s = getApp();
  const owned = [...originalHouses().keys()].map((id) => s.plotById.get(id)).filter((p): p is Plot => p?.type === 'hovli');
  const p = owned.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[Math.min(5, owned.length - 1)] ?? pickStreet()[0];
  if (!p) throw new Error("uy topilmadi");
  return p;
};

const remote = (id: string, nick: string | null, x: number, z: number, yaw: number, anim: number): RemotePlayer =>
  ({ id, nick, look: DEFAULT_AVATAR, x, z, yaw, tx: x, tz: z, tyaw: yaw, anim });

const prepare = (id: SceneId): Running => {
  const total = SCENES[id].seconds;
  director.dayFraction = 0.42;
  minoraDebug.isShowForced = false;
  tunnelDebug.time = null;
  remotes.clear();
  city.view = { ...city.view, height: 70 };
  setApp({ building: null, houses: housesWith(originalHouses(), []) });
  if (id === 's1') {
    setApp({ houses: new Map() });
    return { id, total, step: (t) => { director.pose = s1Pose(t); return null; } };
  }
  if (id === 's2') {
    const row = pickStreet();
    setApp({ houses: new Map() });
    return {
      id, total, step: (t) => {
        const b = s2Build(t);
        const built = row.slice(0, b.done).map((p) => house(p.id, 3));
        const now = b.index >= 0 ? row[b.index] : undefined;
        const step = b.index >= 0 ? S2_STEPS[b.index] : undefined;
        setApp({ houses: housesWith(new Map(), now ? [...built, house(now.id, 3)] : built), building: now && step ? { plot: now.id, at: performance.now() - b.progress * BUILD_MS } : null });
        director.pose = s2Pose(t, row[0]!, row);
        return null;
      },
    };
  }
  if (id === 's3') {
    const p = pickStreet()[1]!;
    setApp({ houses: new Map() });
    return { id, total, step: (t) => { setApp({ houses: new Map([[p.id, house(p.id, 5, s3Placed(t))]]) }); director.pose = s3Pose(t, p); return null; } };
  }
  if (id === 's4') {
    const p = pickHomeStreet();
    const yaw = (p.rot * Math.PI) / 2;
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
    const [sx, sz] = [Math.cos(yaw), -Math.sin(yaw)];
    const base = { x: p.x + fx * (p.d / 2 + 5) - sx * 8, z: p.z + fz * (p.d / 2 + 5) - sz * 8 };
    const walkYaw = Math.atan2(sx, sz);
    city.view = { ...city.view, height: 20 };
    return {
      id, total, step: (t) => {
        const phase = s4Phase(t);
        const d = s4Along(t);
        const at = (side: number, back: number): { x: number; z: number } => ({ x: base.x + sx * (d - back) + fx * side, z: base.z + sz * (d - back) + fz * side });
        const me = at(-1.4, 0);
        const friend = at(1.4, 0);
        const third = at(0, 1.6);
        const anim = phase === 'walk' ? 1 : phase === 'dance' ? 4 : 0;
        remotes.set('siz', remote('siz', 'Siz', phase === 'drive' ? at(-1.6, 0).x : me.x, phase === 'drive' ? at(-1.6, 0).z : me.z, walkYaw, phase === 'drive' ? ANIM_CAR + 1 : anim));
        remotes.set('dost', remote('dost', 'Do‘stingiz', phase === 'drive' ? at(1.9, 4).x : friend.x, phase === 'drive' ? at(1.9, 4).z : friend.z, walkYaw, phase === 'drive' ? ANIM_CAR + 2 : anim));
        if (phase === 'drive') remotes.delete('uchinchi'); // uchinchisi mashinada ketganlar bilan (yo'lda turib qolmaydi)
        else remotes.set('uchinchi', remote('uchinchi', null, third.x, third.z, walkYaw, anim));
        const look = phase === 'drive' ? at(0, Math.max(0, d - 2.9 * 1.6 - 2) * 0.45) : at(0, 0);
        const far = phase === 'drive' ? 1.9 : 1; // mashinada kamera kengroq (ikkala mashina kadrda)
        director.pose = { x: look.x + (fx * 9.5 - sx * 5.5) * far, y: 3.6 * far, z: look.z + (fz * 9.5 - sz * 5.5) * far, tx: look.x + sx * 1.5, ty: 1.3, tz: look.z + sz * 1.5 };
        const a = s4Bubble(t);
        return a > 0 ? { text: 'Salom! Birga sayr qilamizmi?', x: friend.x, y: 2.85, z: friend.z, alpha: a } : null;
      },
    };
  }
  if (id === 's5') {
    return {
      id, total, step: (t) => {
        director.dayFraction = t < S5_SPLIT ? s5Day(t) : S5_PALMA_DAY;
        minoraDebug.isShowForced = t > 1.2 && t < S5_SPLIT;
        director.pose = s5Pose(t);
        return null;
      },
    };
  }
  if (id === 's6') return { id, total, step: (t) => { tunnelDebug.time = s6LifeTime(t); director.pose = s6Pose(t); return null; } };
  return { id, total, step: (t) => { director.dayFraction = 0.68; director.pose = s7Pose(t); return null; } };
};

// ---------- Chat pufakchasi (faqat videoda, 2D kadr ustida) ----------
const projector = new PerspectiveCamera(VIDEO_FOV, 1080 / 1920, 0.25, 5000);
const point = new Vector3();
export const drawBubble = (g: CanvasRenderingContext2D, b: Bubble, w: number, h: number): void => {
  const p = director.pose;
  if (!p) return;
  projector.aspect = w / h;
  projector.updateProjectionMatrix();
  projector.position.set(p.x, p.y, p.z);
  projector.lookAt(p.tx, p.ty, p.tz);
  projector.updateMatrixWorld();
  point.set(b.x, b.y, b.z).project(projector);
  if (point.z > 1) return;
  const x = (point.x * 0.5 + 0.5) * w;
  const y = (1 - (point.y * 0.5 + 0.5)) * h;
  g.save();
  g.globalAlpha = b.alpha;
  g.font = '600 44px "Golos Text Variable", system-ui';
  const tw = g.measureText(b.text).width;
  const [bw, bh] = [tw + 64, 96];
  const [bx, by] = [Math.min(w - bw - 30, Math.max(30, x - bw / 2)), y - bh - 34];
  g.shadowColor = 'rgba(10,45,52,0.35)';
  g.shadowBlur = 18;
  g.fillStyle = '#fdf6e6';
  g.beginPath();
  g.roundRect(bx, by, bw, bh, 40);
  g.moveTo(x - 18, by + bh - 1);
  g.lineTo(x, by + bh + 26);
  g.lineTo(x + 18, by + bh - 1);
  g.fill();
  g.shadowBlur = 0;
  g.fillStyle = '#14545f';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(b.text, bx + bw / 2, by + bh / 2 + 2);
  g.restore();
};

// ---------- API ----------
let running: Running | null = null;
export const startScene = (id: SceneId): { readonly total: number } => {
  installClock();
  sceneStartMs = (virtualMs ?? 0) + 2000;
  director.isBare = true;
  minoraNicks.setLed({ isOn: false, nicks: [] });
  running = prepare(id);
  return { total: running.total };
};
/** Sahnani t soniyaga qo'yadi (vaqt, kamera, holat); chat pufakchasi bo'lsa — qaytaradi. */
export const sceneAt = (t: number): Bubble | null => {
  if (!running) throw new Error('sahna yo‘q');
  setSceneTime(t);
  return running.step(t);
};
