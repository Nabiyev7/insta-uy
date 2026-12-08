/** 50-qadam: 5 qavatli uy (p_uy5) — sayt: do'konda ko'rinmaydi (bayroq), bezak nuqtalari (bazadagi bilan bir xil), uchastkada model va bezaklar, rasm. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { decodePlan, type EncodedPlan } from '../../../packages/shared/src/index.ts';
import { ANCHORS } from '../../../packages/shared/src/anchors.ts';
import { DESIGNS, UY5_SALE_FLAG, designById } from '../../../packages/shared/src/premium.ts';
import { designOffers } from '../src/logic/designs.ts';
import { REF_PLOT, designAllows, houseItem, plotItems, type HouseState } from '../src/logic/placement.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const villa = plan.plots.find((p) => p.type === 'villa' && p.rot === 0)!;
const state = (over: Partial<HouseState> = {}): HouseState => ({ plot: villa.id, nick: 'ali', tier: 5, wall: 0, roof: 0, decor: [], material: 0, frame: 0, door: 0, label: 'plain', badge: null, status: 'owned', expanded: false, design: 'p_uy5', ...over });
const uy5 = designById('p_uy5')!;

describe('5 qavatli uy — ma’lumot', () => {
  test('nomi, modeli, sotuv bayrog‘i; boshqa kottejlarda bayroq yo‘q', () => {
    expect(uy5).toMatchObject({ code: 'uy5', model: 'premium_uy5', lod: 'premium_uy5_lod', uz: 'Pog‘onali villa — 5 qavat', ru: 'Террасная вилла — 5 этажей', saleFlag: UY5_SALE_FLAG, roofNeon: false });
    expect(DESIGNS.filter((d) => d.saleFlag).map((d) => d.id)).toEqual(['p_uy5']);
    expect(existsSync(new URL('../public/assets/premium/p_uy5.webp', import.meta.url))).toBe(true);
  });
});

describe('do‘kon', () => {
  const settings = DESIGNS.map((d) => ({ id: d.id, stars: d.stars, enabled: true }));
  test('bayroq o‘chiq — hech kimga (egasi-adminga ham) ko‘rinmaydi; yoqilsa — ko‘rinadi', () => {
    expect(designOffers(settings, true, true).map((o) => o.info.id)).toEqual(['p_villa', 'p_shale', 'p_saroy']);
    expect(designOffers(settings, true, false, Date.now(), (k) => k === UY5_SALE_FLAG).map((o) => o.info.id)).toContain('p_uy5');
    expect(designOffers(settings.map((s) => (s.id === 'p_uy5' ? { ...s, enabled: false } : s)), true, false, Date.now(), () => true).map((o) => o.info.id)).not.toContain('p_uy5');
  });
});

describe('bezak nuqtalari', () => {
  test('panjara, darvoza, lavha va old o‘ng burchak; tomga neon — yo‘q (tomda hovuz)', () => {
    expect([...uy5.anchors].sort()).toEqual(['burchak_2', 'fence', 'gate', 'sign']);
    expect(designAllows('burchak_2', 'tree_round', uy5)).toBe(true);
    expect(designAllows('burchak_1', 'tree_round', uy5)).toBe(false);
    expect(designAllows('roof', 'pb_neon', uy5)).toBe(false);
    const villaDesign = designById('p_villa')!;
    expect(designAllows('roof', 'pb_neon', villaDesign)).toBe(true);
    expect(designAllows('burchak_2', 'tree_round', villaDesign)).toBe(false);
  });
  test('burchak nuqtasi uy va hovuzga tegmaydi (uy qutisi va pastdagi hovuz x −13,5…−3,5, z 9…18,5)', () => {
    const a = ANCHORS.find((x) => x.id === 'burchak_2')!;
    const [sx, sz] = [villa.w / REF_PLOT.w, villa.d / REF_PLOT.d];
    const [x0, x1, z0, z1] = [(a.x - a.w / 2) * sx, (a.x + a.w / 2) * sx, (a.z - a.d / 2) * sz, (a.z + a.d / 2) * sz];
    const s = uy5.solid;
    expect(x0 > s.x + s.hx || z0 > s.z + s.hz).toBe(true);
    expect(x0).toBeGreaterThan(-3.5);
    expect(z1).toBeLessThanOrEqual(villa.d / 2);
    expect(x1).toBeLessThanOrEqual(villa.w / 2);
  });
  test('uchastkada: uy modeli, burchakdagi bezak chiziladi, ruxsatsiz nuqtadagisi — yo‘q; uzoqdan — LOD', () => {
    const items = plotItems(villa, state({ decor: ['burchak_2:tree_anor', 'burchak_1:tree_archa', 'garaj_oldi:avto_sedan'] }), true);
    expect(items[0]).toMatchObject({ model: 'premium_uy5', x: villa.x, z: villa.z });
    const models = items.map((i) => i.model);
    expect(models).toContain('tree_anor');
    expect(models).not.toContain('tree_archa');
    expect(models).not.toContain('avto_sedan');
    expect(houseItem(villa, state(), true).model).toBe('premium_uy5_lod');
  });
});
