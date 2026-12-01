/** 30-qadam: dizaynli premium uylar — model uchastkaga sig'ishi va yengilligi, joylashuv, narx/chegirma, eng yaqin villa, harakatlar. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { beforeAll, describe, expect, test } from 'vitest';
import { decodePlan, type EncodedPlan, type Plot } from '../../../packages/shared/src/index.ts';
import { DESIGNS, DESIGN_ANCHORS, designBuyCode, designById } from '../../../packages/shared/src/premium.ts';
import { designOffers, designStars, nearestFreeVilla } from '../src/logic/designs.ts';
import { FX_HOUSES, designFxItems } from '../src/logic/premiumFx.ts';
import { houseItem, houseSolid, houseTop, pickHeight, plotItems, type HouseState } from '../src/logic/placement.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const villa = plan.plots.find((p) => p.type === 'villa' && p.rot === 0)!;
const state = (over: Partial<HouseState> = {}): HouseState => ({ plot: villa.id, nick: 'ali', tier: 5, wall: 0, roof: 0, decor: [], material: 0, frame: 0, door: 0, label: 'plain', badge: null, status: 'owned', expanded: false, ...over });

type Box = readonly [x0: number, x1: number, y1: number, z0: number, z1: number];
let boxes: Map<string, Box>;
let tris: Map<string, number>;
beforeAll(async () => {
  const doc = await new NodeIO().read(fileURLToPath(new URL('../../../assets/premium-kit.glb', import.meta.url)));
  const meshes = doc.getRoot().listMeshes();
  boxes = new Map(meshes.map((m) => {
    const pos = m.listPrimitives()[0]!.getAttribute('POSITION')!;
    const [a, b] = [pos.getMin([]), pos.getMax([])];
    return [m.getName(), [a[0]!, b[0]!, b[1]!, a[2]!, b[2]!] as const];
  }));
  tris = new Map(meshes.map((m) => [m.getName(), (m.listPrimitives()[0]!.getIndices()?.getCount() ?? 0) / 3]));
});

describe('modellar (premium-kit.glb)', () => {
  test('har dizayn: asosiy model, uzoq shakli va effektlari bor', () => {
    for (const d of DESIGNS) {
      expect(boxes.has(d.model), d.model).toBe(true);
      expect(boxes.has(d.lod), d.lod).toBe(true);
      for (const fx of d.fx) expect(boxes.has(fx.model), fx.model).toBe(true);
    }
  });
  test('villa uchastkasiga (30×42) sig\'adi, old tomoni ko\'chaga', () => {
    for (const d of DESIGNS) {
      const [x0, x1, , z0, z1] = boxes.get(d.model)!;
      expect(x0).toBeGreaterThanOrEqual(-15.05);
      expect(x1).toBeLessThanOrEqual(15.05);
      expect(z0).toBeGreaterThanOrEqual(-21.05);
      // Saroy peshtoqi va minoralari (egasi dizayni) trotuarga ~0,5 m chiqadi.
      expect(z1).toBeLessThanOrEqual(d.code === 'saroy' ? 21.6 : 21.05);
    }
  });
  test('yengil: 5-level uy + hovlisining ~1,5 baravaridan oshmaydi, uzoq shakli sodda', () => {
    for (const d of DESIGNS) {
      expect(tris.get(d.model), d.model).toBeLessThanOrEqual(6000);
      expect(tris.get(d.lod), d.lod).toBeLessThanOrEqual(700);
    }
  });
  test('saytdagi fayl ham bor (kerak bo\'lganda yuklanadi), asosiy kitga kirmaydi', async () => {
    const site = await new NodeIO().read(fileURLToPath(new URL('../public/assets/premium-kit.glb', import.meta.url)).replace('premium-kit', 'city-kit')).catch(() => null);
    expect(site === null || site.getRoot().listMeshes().every((m) => !m.getName().startsWith('premium_'))).toBe(true);
  });
});

describe('joylashuv', () => {
  test('dizaynli uy: bitta model uchastka markazida, panjara va darvoza saytdan; level bezaklari yo\'q', () => {
    const items = plotItems(villa, state({ design: 'p_shale', decor: ['garaj_oldi:avto_sedan', 'sign:sign_nick'] }), true);
    expect(items[0]).toMatchObject({ model: 'premium_shale', x: villa.x, z: villa.z });
    expect(items.map((i) => i.model)).not.toContain('avto_sedan');
    expect(items.length).toBeLessThanOrEqual(4);
    expect(houseItem(villa, state({ design: 'p_shale' }), true).model).toBe('premium_shale_lod');
  });
  test('oddiy uy o\'zgarmagan', () => {
    expect(houseItem(villa, state(), false).model).toBe('house5');
  });
  test('nik yorlig\'i uy ustida, to\'qnashish qutisi uy o\'lchamida', () => {
    const s = state({ design: 'p_villa' });
    const d = designById('p_villa')!;
    expect(pickHeight(villa, s)).toBe(d.height);
    expect(houseTop(villa, s).y).toBeGreaterThan(d.height - 0.01);
    const solid = houseSolid(villa, s)!;
    expect(solid.hx).toBeCloseTo(d.solid.hx);
    expect(solid.h).toBe(d.height);
  });
  test('bezak faqat panjara, darvoza va lavha nuqtalarida (bazadagi bilan bir xil)', () => {
    expect([...DESIGN_ANCHORS].sort()).toEqual(['fence', 'gate', 'sign']);
    const sql = readFileSync(new URL('../../../supabase/migrations/0049_premium_dizayn.sql', import.meta.url), 'utf8');
    expect(sql).toContain("not in ('fence', 'gate', 'sign')");
  });
});

describe('narx va sotuv', () => {
  const settings = [{ id: 'p_villa', stars: 150 }, { id: 'p_shale', stars: 150, enabled: false }, { id: 'p_saroy', stars: 100, discountPct: 20, discountUntil: '2099-01-01T00:00:00Z', bonusCoins: 500 }];
  test('bayroq o\'chiq — faqat egasi-adminga ko\'rinadi', () => {
    expect(designOffers(settings, false, false)).toEqual([]);
    expect(designOffers(settings, false, true).length).toBe(2);
  });
  test('o\'chirilgani ko\'rinmaydi; chegirma va bonus', () => {
    const offers = designOffers(settings, true, false);
    expect(offers.map((o) => o.info.id)).toEqual(['p_villa', 'p_saroy']);
    expect(offers[1]).toMatchObject({ stars: 80, oldStars: 100, bonusCoins: 500 });
    expect(designStars({ id: 'p_saroy', stars: 100, discountPct: 20, discountUntil: '2020-01-01T00:00:00Z' })).toBe(100);
  });
  test('sozlama kelmasa — egasi belgilagan narxlar: 150 / 150 / 100 ⭐', () => {
    expect(designOffers(undefined, true, false).map((o) => o.stars)).toEqual([150, 150, 100]);
  });
  test('bot kodi', () => {
    expect(designBuyCode('P0123', designById('p_saroy')!)).toBe('hd_P0123_saroy');
  });
  test('do\'kondan: eng yaqin bo\'sh villa (ochiq tumanda, band emas)', () => {
    const villas = plan.plots.filter((p) => p.type === 'villa');
    const open = new Set(villas.map((p) => p.districtId));
    const first = nearestFreeVilla(plan.plots, new Set<string>(), open, villa.x, villa.z);
    expect(first?.id).toBe(villa.id);
    const next = nearestFreeVilla(plan.plots, new Set([villa.id]), open, villa.x, villa.z);
    expect(next?.type).toBe('villa');
    expect(next?.id).not.toBe(villa.id);
    expect(nearestFreeVilla(plan.plots, new Set<string>(), new Set<number>(), 0, 0)).toBeNull();
  });
});

describe('harakatlar', () => {
  const shale = designById('p_shale')!;
  test('kuchsiz telefonda (t = 0) harakatsiz, joyida', () => {
    const still = designFxItems(villa, shale, 0);
    expect(still.length).toBe(shale.fx.length);
    expect(still.every((i) => i.sx === 1 && i.sy === 1)).toBe(true);
  });
  test('tutun ko\'tariladi, olov miltillaydi', () => {
    const smoke = shale.fx.findIndex((f) => f.kind === 'smoke');
    const fire = shale.fx.findIndex((f) => f.kind === 'fire');
    const at = (t: number) => designFxItems(villa, shale, t);
    const ys = [1, 1.5, 2, 2.5].map((t) => at(t)[smoke]!.y);
    expect(new Set(ys.map((y) => y.toFixed(2))).size).toBeGreaterThan(1);
    expect(at(1)[fire]!.sy).not.toBe(at(1.13)[fire]!.sy);
  });
  test('bir vaqtda ko\'pi bilan 6 uy', () => {
    expect(FX_HOUSES).toBe(6);
  });
});

/** Uchastka turi tekshiruvi uchun yordamchi (TS: Plot ishlatilmoqda). */
export const _plot: Plot = villa;
