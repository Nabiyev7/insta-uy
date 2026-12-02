import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { CENTER_BOXES, SITES } from '../src/masterplan/zones.ts';
import { footprint } from '../src/city.ts';
import {
  FRONDS, FROND_SIGNS, LAGOON, LIGHTHOUSES, PALMA_PLOTS, PALMA_PLOT_ID, PALMA_SITES, TUNNEL, WORLD_MAX, applyPalma, inLagoon, isPalmaWater, onPalma, onPalmaLocal,
  palmaRemoved, palmaToWorld, worldToPalma, MAIN_Y, TRUNK_BOT,
} from '../src/palma/index.ts';

const raw = readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8');
const plan = decodePlan(JSON.parse(raw) as EncodedPlan);
const lock = readFileSync(new URL('../data/palma.lock', import.meta.url), 'utf8').trim();
const merged = applyPalma(plan);
const corners = (p: { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly angle: number }, k = 0.5): (readonly [number, number])[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a = 0, b = 0]) => [p.x + Math.cos(p.angle) * a * p.w * k - Math.sin(p.angle) * b * p.d * k, p.z + Math.sin(p.angle) * a * p.w * k + Math.cos(p.angle) * b * p.d * k]);

describe('Palma orol — reja', () => {
  test('qulf: eski bosh reja va Palma ro‘yxatlari o‘zgarmaydi', () => {
    expect(createHash('sha256').update(raw).digest('hex')).toBe(readFileSync(new URL('../data/masterplan.lock', import.meta.url), 'utf8').trim());
    const json = JSON.stringify({ removed: palmaRemoved(plan), plots: PALMA_PLOTS });
    expect(createHash('sha256').update(json).digest('hex')).toBe(lock);
  });

  test('lagunaga 195 ta eski villa uchastkasi tushadi, ID’lar o‘zgarmaydi', () => {
    const removed = palmaRemoved(plan);
    expect(removed).toHaveLength(195);
    const byId = new Map(plan.plots.map((p) => [p.id, p]));
    expect(removed.every((id) => byId.get(id)?.type === 'villa')).toBe(true);
    expect(merged.plots).toHaveLength(5000 - 195);
    // Qolgan uchastkalar aynan o'sha obyektlar (ID, koordinata, ko'cha).
    expect(merged.plots.every((p) => byId.get(p.id) === p)).toBe(true);
    expect(plan.plots.filter((p) => p.type === 'villa')).toHaveLength(400);
  });

  test('246 ta villa uchastkasi, 13 barg, ID formati PO-Bxx-nn, takrorlanmaydi', () => {
    expect(FRONDS).toHaveLength(13);
    expect(PALMA_PLOTS).toHaveLength(246);
    expect(PALMA_PLOTS.every((p) => PALMA_PLOT_ID.test(p.id) && p.w === 24 && (p.d === 30 || p.d === 28))).toBe(true);
    expect(PALMA_PLOTS.filter((p) => p.d === 28).map((p) => p.id)).toEqual(['PO-B01-15', 'PO-B01-17', 'PO-B02-14', 'PO-B02-16', 'PO-B07-16', 'PO-B07-18', 'PO-B08-13', 'PO-B08-15']);
    expect(new Set(PALMA_PLOTS.map((p) => p.id)).size).toBe(246);
    expect(new Set(PALMA_PLOTS.map((p) => p.frond)).size).toBe(13);
    expect(PALMA_PLOTS.some((p) => plan.plots.some((q) => q.id === p.id))).toBe(false);
  });

  test('orol uchastkalari quruqlikda, suvga tegmaydi va bir-biriga tegmaydi', () => {
    expect(PALMA_PLOTS.flatMap((p) => corners(p).filter(([x, z]) => !onPalma(x, z, 2)).map(() => p.id))).toEqual([]);
    const hits: string[] = [];
    for (const a of PALMA_PLOTS) for (const b of PALMA_PLOTS) {
      if (a.id >= b.id || Math.hypot(a.x - b.x, a.z - b.z) > 40) continue;
      if (corners(a, 0.49).some(([x, z]) => Math.abs((x - b.x) * Math.cos(b.angle) + (z - b.z) * Math.sin(b.angle)) < b.w / 2 && Math.abs(-(x - b.x) * Math.sin(b.angle) + (z - b.z) * Math.cos(b.angle)) < b.d / 2)) hits.push(`${a.id}-${b.id}`);
    }
    expect(hits).toEqual([]);
  });

  test('qolgan eski narsalar suvga tushmaydi (mahalla markazi burunda)', () => {
    const wet = merged.plots.filter((p) => { const f = footprint(p); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([a = 0, b = 0]) => isPalmaWater(f.x + a * f.hx, f.z + b * f.hz)); });
    expect(wet.map((p) => p.id)).toEqual([]);
    for (const b of [...CENTER_BOXES, ...Object.values(SITES)]) for (const [x, z] of [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]] as const) expect(isPalmaWater(x, z)).toBe(false);
    expect(merged.roads.filter((r) => inLagoon(r.x, r.z, 2)).map((r) => `${r.kind}@${r.x},${r.z}`)).toEqual([]);
  });

  test('ko‘prik materikdagi diagonal prospektdan boshlanadi, orol shahar chegarasidan chiqadi', () => {
    const [x, z] = palmaToWorld(0, MAIN_Y);
    expect(x).toBeCloseTo(705, 3);
    expect(z).toBeCloseTo(705, 3);
    expect(merged.roads.some((r) => r.kind === 'diagonal' && Math.hypot(r.x - x, r.z - z) < r.w / 2 + 30)).toBe(true);
    expect(onPalma(...palmaToWorld(0, (MAIN_Y + TRUNK_BOT) / 2))).toBe(true);
    expect(isPalmaWater(...palmaToWorld(30, (MAIN_Y + TRUNK_BOT) / 2))).toBe(true);
    expect(LAGOON.x1).toBeGreaterThan(1500);
    expect(WORLD_MAX).toBeGreaterThan(LAGOON.x1);
    const [lx, ly] = worldToPalma(1000, 1200);
    expect(palmaToWorld(lx, ly).map((v) => Math.round(v))).toEqual([1000, 1200]);
  });

  test('tunnel portallari quruqlikda, orasi suv; mayoq, lavha va joylar quruqlikda', () => {
    expect(onPalmaLocal(...TUNNEL.a)).toBe(true);
    expect(onPalmaLocal(...TUNNEL.b)).toBe(true);
    expect(onPalmaLocal(0, (TUNNEL.a[1] + TUNNEL.b[1]) / 2)).toBe(false);
    for (const [x, z] of [...LIGHTHOUSES, ...FROND_SIGNS.map((s) => [s.x, s.z] as const), ...PALMA_SITES.map((s) => [s.x, s.z] as const)]) expect(onPalma(x, z, 2)).toBe(true);
    expect(PALMA_SITES.map((s) => s.kind).sort()).toEqual(['aquapark', 'golf', 'mehmonxona', 'mehmonxona', 'mehmonxona', 'plyaj', 'sharshara']);
  });
});
