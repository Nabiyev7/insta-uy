/** 40-qadam: Palma orol shisha tunneli — teleport yo'q: piyoda, mashina va NPC tunnel ichidan o'tadi; rampa, kamera, suv osti. */
import { describe, expect, test } from 'vitest';
import { isPalmaWater, onPalma, palmaToWorld, worldToPalma } from '../../../packages/shared/src/index.ts';
import * as layout from '../src/logic/palmaLayout.ts';
import { RING_STEP, palmaItems } from '../src/logic/palmaLayout.ts';
import { carById, stepCar, type CarState } from '../src/logic/drive.ts';
import { isWaterAt, movePlayer } from '../src/logic/motion.ts';
import {
  AQUA, FISH_KEEP, FLOOR, MANTA_EVERY, PATH, TUBE, TUNNEL_WALK, floorAt, inTunnelFootprint, mantaAt, roofAt, sandAt, schoolAt, tunnelCamera, tunnelFloor, whaleAt,
} from '../src/logic/tunnel.ts';
import { groundHeight } from '../src/world/ground.ts';

const SQ = Math.SQRT1_2;
/** +ly yo'nalishi (shaharda). */
const FORWARD = { x: SQ, z: SQ };
const at = (lx: number, ly: number): { x: number; z: number } => { const [x, z] = palmaToWorld(lx, ly); return { x, z }; };

describe('profil', () => {
  test('rampa A pastga, tagida −8 m, yarim oy tomonda ko‘tariladi; uchlarida 0; sakrash yo‘q', () => {
    expect(floorAt(PATH.a0 - 5)).toBe(0);
    expect(floorAt(PATH.b1 + 5)).toBe(0);
    expect(floorAt((PATH.a1 + PATH.glassB) / 2)).toBe(FLOOR);
    expect(floorAt(PATH.shoreA)).toBe(FLOOR);
    for (let ly = PATH.a0 - 2; ly < PATH.b1 + 2; ly += 0.5) expect(Math.abs(floorAt(ly + 0.5) - floorAt(ly))).toBeLessThan(0.2);
    // Rampa A ≤ 17%, yarim oy (eni 50 m) tomonda qisqaroq va tikroq.
    expect(Math.abs(FLOOR) / (PATH.a1 - PATH.a0)).toBeLessThan(0.17);
    expect(Math.abs(floorAt(PATH.glassB)) / (PATH.b1 - PATH.glassB)).toBeLessThan(0.3);
  });
  test('tunnel suv ostida (orasi laguna), rampalar quruqlikda; tunnel ichi suv emas', () => {
    expect(onPalma(...palmaToWorld(0, PATH.a0 + 5))).toBe(true);
    expect(onPalma(...palmaToWorld(0, PATH.b1 - 2))).toBe(true);
    const mid = at(0, (PATH.shoreA + PATH.glassB) / 2);
    expect(isPalmaWater(mid.x, mid.z)).toBe(true);
    expect(isWaterAt(mid.x, mid.z)).toBe(false);
    const outside = at(TUBE.r + 3, (PATH.shoreA + PATH.glassB) / 2);
    expect(isWaterAt(outside.x, outside.z)).toBe(true);
    // Shisha va halqa (+0,5 m) tepasi butun suv osti qismida suv sathidan (−1,3) pastda.
    for (let ly = PATH.shoreA + 0.5; ly < PATH.glassB; ly += 0.5) expect(floorAt(ly) + TUBE.r + 0.5).toBeLessThanOrEqual(-1.3);
  });
});

describe('yurish (teleportsiz)', () => {
  test('teleport yo‘q', () => {
    expect('tunnelJump' in layout).toBe(false);
  });
  test('piyoda: rampadan tushadi, tunnel ichidan o‘tadi, yarim oyga chiqadi; balandlik yo‘l bo‘yicha', () => {
    let p = at(0, PATH.a0 - 10);
    let lowest = 0;
    for (let i = 0; i < 400; i++) {
      p = movePlayer(p, FORWARD.x * 0.5, FORWARD.z * 0.5, []);
      lowest = Math.min(lowest, groundHeight(p.x, p.z, []));
    }
    const [lx, ly] = worldToPalma(p.x, p.z);
    expect(ly).toBeGreaterThan(PATH.b1);
    expect(Math.abs(lx)).toBeLessThan(0.5);
    expect(lowest).toBeCloseTo(FLOOR);
    expect(groundHeight(...Object.values(at(0, 400)) as [number, number], [])).toBe(FLOOR);
  });
  test('chuqurda devordan chiqib bo‘lmaydi; tepadan (devor ustidan) tushib bo‘lmaydi', () => {
    const inside = at(0, 400);
    let p = inside;
    for (let i = 0; i < 40; i++) p = movePlayer(p, SQ * -0.5, SQ * 0.5, []);
    expect(Math.abs(worldToPalma(p.x, p.z)[0])).toBeLessThan(TUBE.r - 0.9);
    let q = at(TUBE.outer + 1, 360);
    for (let i = 0; i < 20; i++) q = movePlayer(q, SQ * 0.5, SQ * -0.5, []);
    expect(Math.abs(worldToPalma(q.x, q.z)[0])).toBeGreaterThanOrEqual(TUBE.r - 0.5);
    expect(tunnelFloor(q.x, q.z) ?? 0).toBeGreaterThan(-0.6);
  });
  test('mashina ham tunnel orqali o‘tadi (teleportsiz), devorga urilmaydi', () => {
    let s: CarState = { ...at(0, PATH.a0 - 20), yaw: Math.atan2(SQ, SQ), speed: 8 };
    for (let i = 0; i < 600; i++) s = stepCar(s, { gas: 0.6, steer: 0, isBraking: false }, 1 / 30, carById('oddiy'), []);
    expect(worldToPalma(s.x, s.z)[1]).toBeGreaterThan(PATH.b1);
  });
  test('NPC yo‘lagi tunnel bo‘ylab (ikki yonda yo‘lak)', () => {
    const [lx, ly] = worldToPalma(TUNNEL_WALK.x, TUNNEL_WALK.z);
    expect(Math.abs(lx)).toBeLessThan(0.01);
    expect(ly).toBeCloseTo((PATH.a0 + PATH.b1) / 2);
    expect(TUNNEL_WALK.w).toBeGreaterThan(PATH.b1 - PATH.a0);
    expect(TUNNEL_WALK.d / 2).toBeLessThan(TUBE.r);
  });
});

describe('kamera', () => {
  test('tunnel ichida kamera shiftdan va shishadan chiqmaydi; tashqarida o‘zgarmaydi', () => {
    const t = at(0, 405);
    const c = at(9, 395);
    const pose = tunnelCamera({ x: c.x, y: 6, z: c.z, tx: t.x, ty: FLOOR + 1.5, tz: t.z });
    const [lx, ly] = worldToPalma(pose.x, pose.z);
    expect(Math.abs(lx)).toBeLessThan(TUBE.r - 1);
    expect(pose.y).toBeLessThan(roofAt(ly));
    expect(pose.y).toBeGreaterThan(floorAt(ly));
    const far = { x: 0, y: 30, z: 0, tx: 10, ty: 0, tz: 10 };
    expect(tunnelCamera(far)).toEqual(far);
  });
});

describe('suv osti va narsalar', () => {
  test('baliqlar va manta shishaga kirmaydi; manta vaqti-vaqti bilan; kit uzoqda', () => {
    for (let t = 0; t < 200; t += 3.7) for (let k = 0; k < 4; k++) {
      const s = schoolAt(k, t);
      expect(Math.abs(s.lx)).toBeGreaterThanOrEqual(FISH_KEEP);
      expect(s.y).toBeLessThan(-1.3);
      expect(s.y).toBeGreaterThan(sandAt(s.lx, s.ly));
    }
    const seen = Array.from({ length: MANTA_EVERY * 2 }, (_, t) => mantaAt(t));
    expect(seen.some((m) => m === null)).toBe(true);
    expect(seen.filter((m) => m !== null).every((m) => Math.abs(m!.lx) >= FISH_KEEP)).toBe(true);
    expect(Math.abs(whaleAt(10).lx)).toBeGreaterThan(30);
  });
  test('halqalar har 6 m (suv ostida yo‘l sathida), 2 ayvon; tunnel izida orolning boshqa narsalari yo‘q', () => {
    const items = palmaItems();
    const rings = items.filter((i) => i.model === 'tunnel_halqa').map((i) => ({ ly: worldToPalma(i.x, i.z)[1], y: i.y }));
    expect(rings.length).toBeGreaterThan(15);
    expect(rings.slice(1).every((r, i) => Math.abs(r.ly - rings[i]!.ly - RING_STEP) < 0.01)).toBe(true);
    expect(rings.filter((r) => r.ly > PATH.shoreA && r.ly < PATH.glassB).every((r) => Math.abs(r.y - floorAt(r.ly)) < 0.01)).toBe(true);
    const tunnelModels = new Set(['tunnel_halqa', 'tunnel_ayvon']);
    expect(items.filter((i) => !tunnelModels.has(i.model) && inTunnelFootprint(...worldToPalma(i.x, i.z))).map((i) => i.model)).toEqual([]);
    const corals = items.filter((i) => i.model.startsWith('marjon_'));
    expect(corals.length).toBeGreaterThan(10);
    expect(corals.every((i) => { const [lx, ly] = worldToPalma(i.x, i.z); return Math.abs(lx) > TUBE.r && ly > AQUA.from && ly < AQUA.to && i.y < -3; })).toBe(true);
  });
});
