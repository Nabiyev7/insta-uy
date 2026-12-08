import { describe, expect, it } from 'vitest';
import { palmaToWorld } from '../../../packages/shared/src/index.ts';
import { floorAt, roofAt, TUBE } from '../src/logic/tunnel.ts';
import {
  isSceneId, s1Pose, s2Build, S2_STEPS, s3Placed, S3_DECOR, s4Bubble, s4Phase, s5Day, s5Pose, S5_PALMA_DAY, S5_SPLIT, s6Pose, s7Pose, SCENES,
} from '../src/logic/videoScenes.ts';

describe('46 — reklama kliplari (sayt qismi)', () => {
  it('7 klip, vaqtlari VIDEO-46-SAYT jadvalidek', () => {
    expect(Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, v.seconds]))).toEqual({ s1: 6, s2: 7, s3: 4, s4: 6, s5: 8, s6: 4, s7: 6 });
    expect(isSceneId('s3')).toBe(true);
    expect(isSceneId('s8')).toBe(false);
  });

  it('s1: minora tomon past uchadi (40 m atrofida), yaqinlashadi', () => {
    const [a, b] = [s1Pose(0), s1Pose(6)];
    expect(a.y).toBeGreaterThan(35);
    expect(a.y).toBeLessThan(50);
    expect(Math.hypot(b.x, b.z)).toBeLessThan(Math.hypot(a.x, a.z));
  });

  it('s2: birinchi uy oddiy tezlikda, keyin yana 3 tasi; klip oxirida hammasi tayyor', () => {
    expect(S2_STEPS[0]!.seconds).toBeCloseTo(2.7);
    expect(s2Build(0.1)).toEqual({ index: -1, progress: 0, done: 0 });
    expect(s2Build(1.75).index).toBe(0);
    expect(s2Build(1.75).progress).toBeCloseTo(0.5);
    expect(s2Build(3.5)).toMatchObject({ index: 1, done: 1 });
    expect(s2Build(SCENES.s2.seconds).done).toBe(S2_STEPS.length);
    const last = S2_STEPS[S2_STEPS.length - 1]!;
    expect(last.at + last.seconds).toBeLessThanOrEqual(SCENES.s2.seconds);
  });

  it('s3: bezaklar birin-ketin qo‘yiladi', () => {
    expect(s3Placed(0)).toEqual([]);
    expect(s3Placed(0.5)).toHaveLength(1);
    expect(s3Placed(1.3)).toHaveLength(2);
    expect(s3Placed(SCENES.s3.seconds)).toEqual(S3_DECOR);
  });

  it('s4: yurish (chat) → raqs → mashina', () => {
    expect(s4Phase(1)).toBe('walk');
    expect(s4Phase(3.5)).toBe('dance');
    expect(s4Phase(5)).toBe('drive');
    expect(s4Bubble(1.5)).toBe(1);
    expect(s4Bubble(0)).toBe(0);
    expect(s4Bubble(4)).toBe(0);
  });

  it('s5: avval tun tushadi (minora), keyin Palma — kechqurun, orol ustida, past', () => {
    expect(s5Day(0)).toBeLessThan(0.9);
    expect(s5Day(3)).toBeGreaterThan(0.92);
    expect(S5_PALMA_DAY).toBeGreaterThan(0.85);
    const tower = s5Pose(1);
    expect(Math.hypot(tower.tx, tower.tz)).toBe(0);
    const [px, pz] = palmaToWorld(0, 0);
    const island = s5Pose(S5_SPLIT + 2);
    expect(Math.hypot(island.x - px, island.z - pz)).toBeLessThan(Math.hypot(px, pz));
    expect(island.y).toBeLessThan(40);
  });

  it('s6: kamera shisha tunnel ichida (pol va tom orasida)', () => {
    for (const t of [0, 1, 2, 3, 4]) {
      const p = s6Pose(t);
      const ly = 384 + (12 * t) / SCENES.s6.seconds;
      const [x, z] = palmaToWorld(1.2, ly);
      expect(Math.hypot(p.x - x, p.z - z)).toBeLessThan(1e-6);
      expect(1.2).toBeLessThan(TUBE.r);
      expect(p.y).toBeGreaterThan(floorAt(ly));
      expect(p.y).toBeLessThan(roofAt(ly));
    }
  });

  it('s7: shahar ustiga ko‘tariladi, keng ko‘rinish bilan tugaydi', () => {
    expect(s7Pose(6).y).toBeGreaterThan(s7Pose(0).y * 10);
  });
});
