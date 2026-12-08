/** 31-qadam: 7 ta premium bezak — modellar va yengilligi, joylash (katta nuqta, tom, joy yetmasligi), harakatlar (tun/kun, salyut, raqs), neon matni. */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { beforeAll, describe, expect, test } from 'vitest';
import { REF_YARD, anchorById, decodePlan, type EncodedPlan, type Plot } from '../../../packages/shared/src/index.ts';
import { FIREWORKS_SECONDS, PDECOR, PDECOR_MAX_STARS, PDECOR_MIN_STARS, PDECOR_SPOT, pdecorById } from '../../../packages/shared/src/premiumDecor.ts';
import { DANCE_BOOST, fxPose, neonText, pdecorFxItems, type FxState } from '../src/logic/pdecorFx.ts';
import { decorOf } from '../src/logic/decorCatalog.ts';
import { houseTop, pdecorFits, pdecorFrames, plotItems, type HouseState } from '../src/logic/placement.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const sample = (type: Plot['type']): Plot => plan.plots.find((p) => p.type === type && p.rot === 0)!;
const state = (plot: Plot, over: Partial<HouseState> = {}): HouseState => ({ plot: plot.id, nick: 'ali_vali', tier: 1, wall: 0, roof: 0, decor: [], material: 0, frame: 0, door: 0, label: 'plain', badge: null, status: 'owned', expanded: false, ...over });
const DAY: FxState = { t: 10, night: 0, isDancing: false, fireworksAge: null };
const NIGHT: FxState = { ...DAY, night: 1 };

let tris: Map<string, number>;
let names: Set<string>;
beforeAll(async () => {
  const doc = await new NodeIO().read(fileURLToPath(new URL('../../../assets/premium-kit.glb', import.meta.url)));
  const meshes = doc.getRoot().listMeshes();
  names = new Set(meshes.map((m) => m.getName()));
  tris = new Map(meshes.map((m) => [m.getName(), (m.listPrimitives()[0]!.getIndices()?.getCount() ?? 0) / 3]));
});

describe('modellar (premium-kit.glb)', () => {
  test('har bezak va uning harakatli qismlari bor', () => {
    for (const d of PDECOR) {
      expect(names.has(d.model), d.model).toBe(true);
      for (const fx of d.fx) expect(names.has(fx.model), fx.model).toBe(true);
    }
  });
  test('yengil: doimiy qism + harakatlar ≤ lyuks bezak (900) × 1,5; salyut alohida', () => {
    for (const d of PDECOR) {
      const fx = d.fx.filter((f) => f.kind !== 'burst').reduce((n, f) => n + (tris.get(f.model) ?? 0), 0);
      expect((tris.get(d.model) ?? 0) + fx, d.id).toBeLessThanOrEqual(1350);
    }
  });
  test('narxlar (49: yarmi) 30–60 ⭐, guruhlar: Obro‘ va Do‘stlar bilan', () => {
    expect(PDECOR.map((d) => d.stars)).toEqual([60, 55, 50, 45, 40, 35, 30]);
    expect(PDECOR.every((d) => d.stars >= PDECOR_MIN_STARS && d.stars <= PDECOR_MAX_STARS)).toBe(true);
    expect(PDECOR.filter((d) => d.group === 'dost').map((d) => d.code)).toEqual(['kino', 'raqs', 'mushak']);
    expect(decorOf('pb_neon')?.spots).toEqual(['roof']);
  });
});

describe('joylash', () => {
  const spot = anchorById(PDECOR_SPOT)!;
  test.each(['hovli', 'villa', 'qasr'] as const)('%s: bezak katta nuqtadan va uchastkadan chiqmaydi', (type) => {
    const p = sample(type);
    const [aw, ad] = [spot.w * (p.w / REF_YARD.w), spot.d * (p.d / REF_YARD.d)];
    for (const d of PDECOR.filter((q) => q.code !== 'neon')) {
      const [f] = pdecorFrames(p, state(p, { tier: 2, decor: [`${PDECOR_SPOT}:${d.id}`] }));
      expect(f, d.id).toBeDefined();
      expect(d.size.w * f!.k, d.id).toBeLessThanOrEqual(aw + 0.01);
      expect(d.size.d * f!.k, d.id).toBeLessThanOrEqual(ad + 0.01);
      expect(Math.abs(f!.x - p.x) + (d.size.w * f!.k) / 2, d.id).toBeLessThanOrEqual(p.w / 2);
      expect(plotItems(p, state(p, { decor: [`${PDECOR_SPOT}:${d.id}`] }), true).some((i) => i.model === d.model), d.id).toBe(true);
    }
  });
  test('vertolyot va kino kichik hovliga sig‘maydi, villa va qasrga sig‘adi', () => {
    for (const code of ['pb_vertolyot', 'pb_kino']) {
      const d = pdecorById(code)!;
      expect(pdecorFits(sample('hovli'), spot, d), code).toBe(false);
      expect(pdecorFits(sample('villa'), spot, d), code).toBe(true);
      expect(pdecorFits(sample('qasr'), spot, d), code).toBe(true);
    }
    expect(pdecorFits(sample('hovli'), spot, pdecorById('pb_raqs')!)).toBe(true);
  });
  test('neon tomda: har levelda uy ustida, uy enidan oshmaydi; dizaynli uyda ham', () => {
    const p = sample('hovli');
    for (const tier of [1, 2, 3, 4, 5]) {
      const s = state(p, { tier, decor: ['roof:pb_neon'] });
      const [f] = pdecorFrames(p, s);
      expect(f!.y, `${tier}`).toBeGreaterThan(houseTop(p, s).y - 1);
      expect(f!.k).toBeLessThanOrEqual(1);
    }
    const v = sample('villa');
    const design = state(v, { tier: 5, design: 'p_villa', decor: ['roof:pb_neon', `${PDECOR_SPOT}:pb_shar`] });
    expect(pdecorFrames(v, design).map((f) => f.d.code)).toEqual(['neon']);
  });
  test('neon matni — egasining Instagram niki', () => {
    expect(neonText('ali_vali')).toBe('@ali_vali');
  });
});

describe('harakatlar', () => {
  const fxOf = (code: string, kind: string) => pdecorById(code)!.fx.find((f) => f.kind === kind)!;
  test('prozhektor nuri faqat tunda; kino ekrani tunda rang almashtiradi', () => {
    expect(fxPose(fxOf('pb_prozhektor', 'beam'), 0, DAY)).toBeNull();
    expect(fxPose(fxOf('pb_prozhektor', 'beam'), 0, NIGHT)).not.toBeNull();
    const screen = fxOf('pb_kino', 'screen');
    const tints = (st: FxState): Set<string | undefined> => new Set(Array.from({ length: 12 }, (_, i) => fxPose(screen, 0, { ...st, t: i * 3 })?.tint));
    expect(tints(DAY).size).toBe(1);
    expect(tints(NIGHT).size).toBeGreaterThan(1);
  });
  test('parrak aylanadi, shar ±0,3 m tebranadi', () => {
    const rotor = fxOf('pb_vertolyot', 'rotor');
    expect(fxPose(rotor, 0, { ...DAY, t: 1 })!.yaw).not.toBe(fxPose(rotor, 0, { ...DAY, t: 1.1 })!.yaw);
    const float = fxOf('pb_shar', 'float');
    const dys = Array.from({ length: 60 }, (_, i) => fxPose(float, 0, { ...DAY, t: i / 10 })!.dy);
    expect(Math.max(...dys)).toBeCloseTo(0.3, 1);
    expect(Math.min(...dys)).toBeCloseTo(-0.3, 1);
  });
  test('salyut faqat otilganda va 5 s ichida', () => {
    const burst = fxOf('pb_mushak', 'burst');
    expect(fxPose(burst, 0, DAY)).toBeNull();
    expect(fxPose(burst, 0, { ...DAY, fireworksAge: 0.5 })).not.toBeNull();
    expect(fxPose(burst, 0, { ...DAY, fireworksAge: FIREWORKS_SECONDS + 0.1 })).toBeNull();
  });
  test('raqs: kimdir raqsga tushsa kataklar tezroq almashadi', () => {
    const tile = fxOf('pb_raqs', 'tile');
    const changes = (isDancing: boolean): number => {
      const tints = Array.from({ length: 100 }, (_, i) => fxPose(tile, 0, { ...DAY, t: i / 20, isDancing })!.tint);
      return tints.filter((x, i) => i > 0 && x !== tints[i - 1]).length;
    };
    expect(changes(true)).toBeGreaterThanOrEqual(changes(false) * (DANCE_BOOST - 1));
  });
  test('kuchsiz telefonda (t = 0): miltillash yo‘q, harakatsiz', () => {
    const p = sample('villa');
    const [f] = pdecorFrames(p, state(p, { decor: [`${PDECOR_SPOT}:pb_vertolyot`] }));
    const still = pdecorFxItems(f!, { ...NIGHT, t: 0 });
    expect(still.length).toBe(f!.d.fx.length);
  });
});
