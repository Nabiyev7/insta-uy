/** 37-qadam: Palma orol — narsalar orolda, tunnel, uchastkani topish, yorliqlar, teleport. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ARCH_LY, FRONDS, PALMA_PLOTS, frondDir, frondRoadOffset, PALMA_SITES, TUNNEL, applyPalma, decodePlan, inLagoon, isPalmaWater, onPalma, palmaToWorld, worldToPalma, type EncodedPlan } from '../../../packages/shared/src/index.ts';
import { BRIDGE_REFLECTIONS, PALMA_CRANES, PALMA_GATE, palmaItems, palmaLabels, palmaPlotAt, tunnelJump } from '../src/logic/palmaLayout.ts';
import { worldIndex } from '../src/logic/worldIndex.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);

describe('Palma orol (sayt)', () => {
  test('orol narsalari quruqlikda (suvda emas); ark, mayoq, monorels, tunnel bor', () => {
    const items = palmaItems();
    expect(items.filter((i) => isPalmaWater(i.x, i.z) && i.model !== 'monorels').map((i) => `${i.model}@${i.x.toFixed(0)},${i.z.toFixed(0)}`)).toEqual([]);
    const count = (m: string): number => items.filter((i) => i.model === m).length;
    expect(count('palma_ark')).toBe(1);
    expect(count('mayoq')).toBe(2);
    expect(count('tunnel_portal')).toBe(2);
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

  test('tunnel: portaldan kirgan narigi portaldan chiqadi (ikki tomonga), boshqa joyda — yo‘q', () => {
    const [ax, az] = palmaToWorld(0, TUNNEL.a[1] + 1);
    const out = tunnelJump(ax, az);
    expect(out).not.toBeNull();
    expect(worldToPalma(out!.x, out!.z)[1]).toBeGreaterThan(TUNNEL.b[1]);
    expect(onPalma(out!.x, out!.z)).toBe(true);
    const [bx, bz] = palmaToWorld(0, TUNNEL.b[1] - 1);
    const back = tunnelJump(bx, bz);
    expect(worldToPalma(back!.x, back!.z)[1]).toBeLessThan(TUNNEL.a[1]);
    expect(tunnelJump(out!.x, out!.z)).toBeNull();
    expect(tunnelJump(...palmaToWorld(0, 0))).toBeNull();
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
  });

  test('teleport "PALMA OROL" — ko‘prik boshida, quruqlikda; eski narsalar lagunada chizilmaydi', () => {
    expect(onPalma(PALMA_GATE.x, PALMA_GATE.z)).toBe(true);
    const merged = applyPalma(plan);
    expect(worldIndex(merged).statics.query(1240, 1240, 800).filter((i) => inLagoon(i.x, i.z))).toHaveLength(0);
    expect(merged.plots.some((p) => inLagoon(p.x, p.z))).toBe(false);
  });
});
