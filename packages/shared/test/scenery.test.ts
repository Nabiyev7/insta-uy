/** 26-qadam: manzara Blender'dan (scenery.json) — uchastka, yo'l yoki markaziy bino ustiga tushmaydi, model ma'lum. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { SCENERY_MODELS, checkScenery } from '../src/scenery.ts';
import { SCENERY } from '../src/sceneryData.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const models = new Set(SCENERY_MODELS);
const plot = plan.plots[0]!;
const road = plan.roads[0]!;

describe('scenery.json', () => {
  test('fayldagi hamma obyekt joyida (xato yo‘q)', () => {
    expect(checkScenery(plan, SCENERY, models)).toEqual([]);
  });
  test('uchastka va yo‘l ustiga, noma’lum model, noto‘g‘ri o‘lcham — rad', () => {
    const bad = checkScenery(plan, [
      { m: 'bench', x: plot.x, z: plot.z, r: 0, s: 1 },
      { m: 'bench', x: road.x, z: road.z, r: 0, s: 1 },
      { m: 'qasr', x: 30, z: 30, r: 0, s: 1 },
      { m: 'bench', x: 30, z: 30, r: 0, s: 9 },
      { m: 'bench', x: '30', z: 30, r: 0, s: 1 },
    ], models);
    expect(bad).toHaveLength(5);
    expect(bad[0]).toMatch(/ustiga tushdi/);
    expect(bad[2]).toMatch(/noma’lum model/);
  });
  test('ro‘yxat bo‘lmasa — xato', () => {
    expect(checkScenery(plan, { m: 'bench' }, models)).toHaveLength(1);
  });
});
