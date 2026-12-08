/** 37-qadam: Palma orol — narsalar orolda, uchastkani topish, yorliqlar, teleport (tunnel — `tunnel.test.ts`, 40-qadam). */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ARCH_LY, FRONDS, PALMA_PLOTS, frondDir, frondRoadOffset, PALMA_SITES, applyPalma, decodePlan, inLagoon, isPalmaWater, onPalma, palmaToWorld, worldToPalma, type EncodedPlan } from '../../../packages/shared/src/index.ts';
import { BRIDGE_REFLECTIONS, PALMA_CRANES, PALMA_GATE, palmaItems, palmaLabels, palmaPlotAt } from '../src/logic/palmaLayout.ts';
import { worldIndex } from '../src/logic/worldIndex.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);

describe('Palma orol (sayt)', () => {
  test('orol narsalari quruqlikda (suvda emas; tunnel halqalari va marjonlar — suv ostida); ark, mayoq, monorels, tunnel bor', () => {
    const items = palmaItems();
    const underwater = new Set(['monorels', 'tunnel_halqa', 'marjon_a', 'marjon_b', 'marjon_c']);
    expect(items.filter((i) => isPalmaWater(i.x, i.z) && !underwater.has(i.model)).map((i) => `${i.model}@${i.x.toFixed(0)},${i.z.toFixed(0)}`)).toEqual([]);
    const count = (m: string): number => items.filter((i) => i.model === m).length;
    expect(count('palma_ark')).toBe(1);
    expect(count('mayoq')).toBe(2);
    expect(count('tunnel_portal')).toBe(0);
    expect(count('tunnel_ayvon')).toBe(2);
    expect(count('monorels')).toBeGreaterThan(15);
    // Monorels ko'prikda emas — ark ortidan boshlanadi (ustun ark yozuvini to'smaydi).
    expect(items.filter((i) => i.model === 'monorels').every((i) => worldToPalma(i.x, i.z)[1] > ARCH_LY + 5)).toBe(true);
    expect(count('palma_fonar')).toBeGreaterThanOrEqual(16);
    expect(PALMA_CRANES).toHaveLength(PALMA_SITES.length);
    expect(BRIDGE_REFLECTIONS.every(([x, z]) => isPalmaWater(x, z))).toBe(true);
  });

  test('ko‘prik fonarlari har 20 m da, ikki tomonda', () => {
    const lamps = palmaItems().filter((i) => i.model === 'palma_fonar').map((i) => worldToPalma(i.x, i.z)).filter(([, ly]) => ly < -690);
    const left = lamps.filter(([lx]) => lx < 0).map(([, ly]) => ly).sort((a, b) => a - b);
    expect(left.length).toBe(lamps.length / 2);
    expect(left.slice(1).map((v, i) => Math.round(v - (left[i] ?? 0)))).toEqual(left.slice(1).map(() => 20));
  });

  test('uchastka bosilgan nuqtadan topiladi; yo‘l ustida — yo‘q', () => {
    for (const p of PALMA_PLOTS.filter((_, i) => i % 17 === 0)) expect(palmaPlotAt(p.x + 1, p.z - 1)?.id).toBe(p.id);
    // Yo'l ustida (37b: yon bargda yo'l chetga siljigan) — uchastka yo'q.
    for (const f of FRONDS) {
      const { len, u, n } = frondDir(f);
      const o = frondRoadOffset(f);
      expect(palmaPlotAt(...palmaToWorld(f.base[0] + u[0] * len * 0.7 + n[0] * o, f.base[1] + u[1] * len * 0.7 + n[1] * o))).toBeNull();
    }
  });

  test('yorliqlar: 13 barg boshida "Tez kunda", 7 qurilish joyida "Tez orada"', () => {
    const uz = palmaLabels('uz');
    expect(uz.filter((l) => !l.isSite)).toHaveLength(13);
    expect(uz.filter((l) => l.isSite).map((l) => l.text)).toContain('Tez orada: Mehmonxona');
    expect(palmaLabels('ru').some((l) => l.text.startsWith('Скоро'))).toBe(true);
    // 45: saytda villa sotuvi ochiq — barg yozuvlarida "Tez kunda" yo'q, qurilish joylarida "Tez orada" qoladi.
    const sale = palmaLabels('uz', false, true);
    expect(sale.filter((l) => !l.isSite).some((l) => l.text.includes('Tez kunda'))).toBe(false);
    expect(sale.filter((l) => l.isSite).every((l) => l.text.startsWith('Tez orada'))).toBe(true);
  });

  test('teleport "PALMA OROL" — ko‘prik boshida, quruqlikda; eski narsalar lagunada chizilmaydi', () => {
    expect(onPalma(PALMA_GATE.x, PALMA_GATE.z)).toBe(true);
    const merged = applyPalma(plan);
    expect(worldIndex(merged).statics.query(1240, 1240, 800).filter((i) => inLagoon(i.x, i.z))).toHaveLength(0);
    expect(merged.plots.some((p) => inLagoon(p.x, p.z))).toBe(false);
  });
});

describe('Palma orolda mashina (2026-12-06)', () => {
  test('oroldagi joydan mashinaga o‘tsa — orol yo‘lida paydo bo‘ladi (materikda emas)', async () => {
    const { PALMA_ROADS } = await import('../../../packages/shared/src/index.ts');
    const { roadSpot } = await import('../src/logic/drive.ts');
    const roads = [...applyPalma(plan).roads, ...PALMA_ROADS];
    expect(PALMA_ROADS.every((r) => onPalma(r.x, r.z))).toBe(true);
    for (const p of PALMA_PLOTS.filter((_, i) => i % 10 === 0)) {
      const s = roadSpot(roads, p.x, p.z);
      expect(onPalma(s.x, s.z), p.id).toBe(true);
      expect(Math.hypot(s.x - p.x, s.z - p.z), p.id).toBeLessThan(40);
    }
  });
});
