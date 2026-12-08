import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { beforeAll, describe, expect, test } from 'vitest';
import {
  ANCHORS, DECOR, DEFAULT_DECOR_SLOTS, FREE_ANCHOR, LEVEL_DRIVE, LUXE_LEVEL, LUXE_MODELS, MAX_DECOR_SLOTS, MAX_TIER, REF_YARD, TIERS, anchorById, decodePlan, decorSlots, footprint, levelYard, openAnchors, parsePlaced, usedSlots, type Anchor, type EncodedPlan, type Plot,
} from '../../../packages/shared/src/index.ts';
import { decorOf, setCatalog, type CatalogRow } from '../src/logic/decorCatalog.ts';
import type { Item } from '../src/logic/item.ts';
import { houseItem, plotItems, type HouseState } from '../src/logic/placement.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const state = (over: Partial<HouseState> = {}): HouseState => ({ plot: 'P0001', nick: 'ali', tier: 5, wall: 0, roof: 0, decor: [], material: 0, frame: 0, door: 0, label: 'plain', badge: null, status: 'owned', expanded: false, ...over });
const sample = (type: string): Plot => plan.plots.find((p) => p.type === type && p.rot === 0)!;
type Box = readonly [x0: number, x1: number, z0: number, z1: number];
let boxes: Map<string, Box>;
let points: Map<string, readonly (readonly [number, number, number])[]>;
beforeAll(async () => {
  const doc = await new NodeIO().read(fileURLToPath(new URL('../../../assets/city-kit.glb', import.meta.url)));
  points = new Map(doc.getRoot().listMeshes().filter((m) => /^house\d+$/.test(m.getName())).map((m) => {
    const pos = m.listPrimitives()[0]!.getAttribute('POSITION')!;
    return [m.getName(), Array.from({ length: pos.getCount() }, (_, i) => { const [x = 0, y = 0, z = 0] = pos.getElement(i, []); return [x, y, z] as const; })];
  }));
  boxes = new Map(doc.getRoot().listMeshes().map((m) => {
    const pos = m.listPrimitives()[0]!.getAttribute('POSITION')!;
    const [a, b] = [pos.getMin([]), pos.getMax([])];
    return [m.getName(), [a[0]!, b[0]!, a[2]!, b[2]!] as const];
  }));
});
/** Haqiqiy model o'lchami bilan (rot 0). */
const boxOf = (i: Item): Box => {
  const b = boxes.get(i.model);
  if (!b) throw new Error(`model yo'q: ${i.model}`);
  return [i.x + b[0] * i.sx, i.x + b[1] * i.sx, i.z + b[2] * i.sz, i.z + b[3] * i.sz];
};
const isSized = (a: Anchor): boolean => a.w > 0;
const overlap = (a: Anchor, b: { readonly x: number; readonly z: number; readonly w: number; readonly d: number }): boolean => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 1e-6;

describe('joy nuqtalari', () => {
  test('ID noyob, nuqtalar bir-biriga, yo‘lakka va avtomobil yo‘liga tegmaydi', () => {
    expect(new Set(ANCHORS.map((a) => a.id)).size).toBe(ANCHORS.length);
    const PATH = { x: 0, z: 7.8, w: 1.8, d: 17.6 };
    const DRIVE = { x: 8, z: 8, w: 6, d: 18 };
    const sized = ANCHORS.filter(isSized);
    sized.forEach((a, i) => {
      for (const b of sized.slice(i + 1)) expect(overlap(a, b), `${a.id} va ${b.id}`).toBe(false);
      expect(overlap(a, PATH), `${a.id} yo‘lakda`).toBe(false);
      if (a.kind !== 'car') expect(overlap(a, DRIVE), `${a.id} avtomobil yo‘lida`).toBe(false);
      expect(Math.abs(a.x) + a.w / 2, a.id).toBeLessThanOrEqual(REF_YARD.w / 2 - 0.4);
      expect(Math.abs(a.z) + a.d / 2, a.id).toBeLessThanOrEqual(REF_YARD.d / 2 - 0.3);
    });
    for (const [model, id] of Object.entries(FREE_ANCHOR)) expect(anchorById(id), model).toBeDefined();
  });
  test('har uchastka turida 5-level uyga tegmaydi', () => {
    for (const type of ['hovli', 'villa', 'qasr']) {
      const p = sample(type);
      const [kx, kz] = [p.w / REF_YARD.w, p.d / REF_YARD.d];
      for (const { id: tier } of TIERS) {
        const [x0, x1, z0, z1] = boxOf(houseItem(p, state({ tier }), false));
        for (const a of openAnchors(tier).filter((q) => isSized(q) && q.kind !== 'sign')) {
          const [ax, az] = [p.x + a.x * kx, p.z + a.z * kz];
          const hits = ax + a.w / 2 > x0 && ax - a.w / 2 < x1 && az + a.d / 2 > z0 && az - a.d / 2 < z1;
          expect(hits, `${type} ${tier}-level ${a.id}`).toBe(false);
        }
      }
    }
  });
  test('15-qadam: har level o‘z nuqtalarini ochadi (1-lv — 6, 2-lv — 10, 3-lv — 11, 4–5-lv — 16), joylar 2 / 4 / 6 / 10 / 16', () => {
    const open = (level: number): string[] => openAnchors(level).filter((a) => a.kind !== 'sign').map((a) => a.id);
    expect(open(1).sort()).toEqual(['burchak_1', 'darvoza_yoni', 'fence', 'gate', 'old_hovli_ong', 'path']);
    expect([1, 2, 3, 4, 5].map((l) => open(l).length)).toEqual([6, 10, 11, 16, 16]);
    for (let level = 1; level <= MAX_TIER; level++) expect(open(level).length, `level ${level}`).toBeGreaterThanOrEqual(decorSlots(level));
    expect([...DEFAULT_DECOR_SLOTS]).toEqual([2, 4, 6, 10, 16]);
    expect(DEFAULT_DECOR_SLOTS).toHaveLength(MAX_TIER);
    expect(decorSlots(5, [1, 1, 1, 1, 99])).toBe(MAX_DECOR_SLOTS);
    expect(decorSlots(99)).toBe(16);
    expect(decorSlots(0)).toBe(2);
    expect(usedSlots({ sign: 'sign_nick', burchak_1: 'daraxt_olma', yoq: 'x' })).toBe(2);
  });
  test('har nuqtaga kamida bitta bezak sig‘adi, har bezakning joyi bor', () => {
    const kinds = new Set(ANCHORS.map((a) => a.kind));
    for (const d of DECOR) expect(d.spots.every((s) => kinds.has(s)) && d.spots.length > 0, d.id).toBe(true);
    for (const a of ANCHORS) expect(DECOR.some((d) => d.spots.includes(a.kind)) || a.kind === 'roof', a.id).toBe(true);
  });
  test('tekin daraxtlar har levelda uyga kirmaydi', () => {
    const p = sample('hovli');
    for (let tier = 1; tier <= MAX_TIER; tier++) {
      const items = plotItems(p, state({ tier }), true);
      const house = items[0]!;
      const at = points.get(house.model)!.map(([x, y, z]) => [house.x + x, y, house.z + z] as const);
      for (const t of items.filter((i) => i.model.startsWith('tree_'))) {
        const [x0, x1, z0, z1] = boxOf(t);
        expect(at.filter(([x, y, z]) => y < 6 && x > x0 && x < x1 && z > z0 && z < z1), `${tier}-level ${t.model}`).toEqual([]);
        expect(x0 >= p.x - p.w / 2 && x1 <= p.x + p.w / 2 && z0 >= p.z - p.d / 2 && z1 <= p.z + p.d / 2, `${tier}-level ${t.model} chetda`).toBe(true);
      }
    }
  });
  test('matnni o‘qish', () => {
    expect(parsePlaced(['burchak_1:tree_anor', 'buzuq', ':x', 'gate:gate_gold'])).toEqual([{ anchor: 'burchak_1', decor: 'tree_anor' }, { anchor: 'gate', decor: 'gate_gold' }]);
    expect(anchorById('yoq')).toBeUndefined();
  });
});

describe('bezak uchastkadan chiqmaydi', () => {
  const TOLERANCE = 0.5;
  /** Daraxt shoxi nuqtadan sal chiqishi mumkin (tanasi ichida, uchastkadan chiqmaydi). */
  const CANOPY = 1.1;
  test.each(['hovli', 'villa', 'qasr'])('%s: har bezak har mos nuqtada', (type) => {
    const p = sample(type);
    const f = footprint(p);
    for (const d of DECOR) {
      for (const a of ANCHORS.filter((q) => d.spots.includes(q.kind))) {
        const items = plotItems(p, state({ decor: [`${a.id}:${d.id}`] }), true);
        for (const i of items) {
          const [x0, x1, z0, z1] = boxOf(i);
          expect(x0 >= p.x - f.hx - 0.01 && x1 <= p.x + f.hx + 0.01 && z0 >= p.z - f.hz - 0.01 && z1 <= p.z + f.hz + 0.01, `${type} ${a.id}:${d.id} → ${i.model} ${(x0 - p.x).toFixed(2)}..${(x1 - p.x).toFixed(2)}, ${(z0 - p.z).toFixed(2)}..${(z1 - p.z).toFixed(2)}`).toBe(true);
        }
        const own = items.at(-1)!;
        if (!isSized(a) || type !== 'hovli') continue;
        const [x0, x1, z0, z1] = boxOf(own);
        expect(x1 - x0, `${a.id}:${d.id} eni`).toBeLessThanOrEqual(a.w + (d.slot === 'tree' ? CANOPY : TOLERANCE));
        expect(z1 - z0, `${a.id}:${d.id} chuqurligi`).toBeLessThanOrEqual(a.d + (d.slot === 'tree' ? CANOPY : TOLERANCE));
      }
    }
  });
  test('hamma nuqtasi to‘la uy: bezaklar ko‘rinadi, o‘sha nuqtadagi tekinlari yo‘qoladi', () => {
    const decor = ANCHORS.flatMap((a) => { const d = DECOR.find((q) => q.spots.includes(a.kind)); return d ? [`${a.id}:${d.id}`] : []; });
    const items = plotItems(sample('hovli'), state({ decor }), true);
    expect(decor).toHaveLength(ANCHORS.length);
    // uy, panjara, darvoza, avtomobil yo‘li + panjara va darvozadan boshqa hamma nuqta
    expect(items).toHaveLength(4 + ANCHORS.length - 2);
    expect(levelYard(5).length).toBeGreaterThan(0);
    expect(items.filter((i) => i.model === 'tree_round')).toEqual([]);
  });
});

describe('yangi bezaklar', () => {
  const NEW = ['dam_besedka', 'dam_mangal', 'dam_basseyn', 'dam_stol', 'avto_sedan', 'avto_krossover', 'avto_sport', 'daraxt_olma', 'daraxt_orik', 'daraxt_gilos', 'daraxt_archa', 'daraxt_palma', 'gul_zor', 'gul_kamar', 'suv_hovuz'];
  test('15 tasi katalogda; level — egasi jadvali (15-qadam), nik lavhasi — 1', () => {
    const LV: Readonly<Record<string, number>> = { dam_besedka: 3, dam_mangal: 3, dam_basseyn: 5, dam_stol: 3, avto_sedan: 4, avto_krossover: 5, avto_sport: 5, daraxt_olma: 2, daraxt_orik: 2, daraxt_gilos: 2, daraxt_archa: 2, daraxt_palma: 3, gul_zor: 1, gul_kamar: 3, suv_hovuz: 4 };
    for (const id of NEW) expect(DECOR.find((d) => d.id === id), id).toMatchObject({ minLevel: LV[id], isActive: true });
    expect(DECOR.find((d) => d.id === 'sign_nick')?.minLevel).toBe(1);
    expect(DECOR.filter((d) => !d.isActive).length).toBeGreaterThan(5);
  });
  test('toifa narxlari (docs/chat/TANGA-NARXLAR.md)', () => {
    const range = (ids: readonly string[], lo: number, hi: number): void => {
      for (const id of ids) {
        const { priceCoins } = DECOR.find((d) => d.id === id)!;
        expect(priceCoins >= lo && priceCoins <= hi, id).toBe(true);
      }
    };
    // 15-qadam: hamma narx × 0,5; 49-qadam: yana × 0,5.
    range(['daraxt_olma', 'daraxt_orik', 'daraxt_gilos', 'daraxt_archa', 'daraxt_palma', 'gul_zor', 'gul_kamar'], 25, 80);
    range(['dam_besedka', 'dam_mangal', 'dam_stol', 'suv_hovuz'], 100, 200);
    range(['avto_sedan', 'avto_krossover', 'avto_sport', 'dam_basseyn'], 250, 630);
  });
  test('mashina avtomobil yo‘li ustida turadi', () => {
    for (const tier of [5]) {
      const items = plotItems(sample('hovli'), state({ tier, decor: ['garaj_oldi:avto_krossover'] }), true);
      const [cx0, cx1, cz0, cz1] = boxOf(items.find((i) => i.model === 'avto_krossover')!);
      const [x0, x1, z0, z1] = boxOf(items.find((i) => i.model === LEVEL_DRIVE[tier])!);
      expect(cx0 >= x0 && cx1 <= x1 && cz0 >= z0 && cz1 <= z1, `${tier}-level`).toBe(true);
    }
  });
});

describe('lyuks bezaklar', () => {
  const luxe = DECOR.filter((d) => LUXE_MODELS.has(d.model));
  const PRICES = { lux_pavilyon: 2000, lux_gril: 1000, lux_basseyn: 2500, lux_favvora: 1500, lux_bog: 1250, lux_limuzin: 3000, lux_superkar: 3750, lux_jip: 2500, lux_daraxt: 750 }; // 49: yarmi
  test('9 tasi katalogda, tanga bilan 5-leveldan, promtdagi narxda', () => {
    expect(LUXE_LEVEL).toBe(5);
    expect(Object.fromEntries(luxe.map((d) => [d.id, d.priceCoins]))).toEqual(PRICES);
    for (const d of luxe) expect(d, d.id).toMatchObject({ minLevel: LUXE_LEVEL, isActive: true, stock: null });
  });
  test('oddiy jufti bilan bir xil joyga tushadi', () => {
    const pairs = { lux_pavilyon: 'dam_besedka', lux_gril: 'dam_mangal', lux_basseyn: 'dam_basseyn', lux_favvora: 'suv_hovuz', lux_limuzin: 'avto_sedan', lux_superkar: 'avto_sport', lux_jip: 'avto_krossover', lux_daraxt: 'daraxt_olma' };
    for (const [id, pair] of Object.entries(pairs)) expect(DECOR.find((d) => d.id === id)!.spots, id).toEqual(expect.arrayContaining([...DECOR.find((d) => d.id === pair)!.spots]));
    expect(DECOR.find((d) => d.id === 'lux_bog')!.spots).toEqual(['right', 'left']);
  });
  test('har biri uchun uzoq shakl bor', () => {
    for (const d of luxe) { expect(boxes.has(d.model), d.id).toBe(true); expect(boxes.has(`${d.model}_lod`), d.id).toBe(true); }
  });
  test('5-levelda uyga, tekin bezaklarga va bir-biriga tegmaydi (har tur hovlida)', () => {
    const SETS = [
      ['garaj_oldi:lux_limuzin', 'old_hovli_chap:lux_basseyn', 'old_hovli_ong:lux_gril'], ['garaj_oldi:lux_superkar', 'old_hovli_chap:lux_pavilyon', 'old_hovli_ong:lux_favvora'],
      ['garaj_oldi:lux_jip', 'old_hovli_chap:lux_bog', 'old_hovli_ong:lux_bog'], ['garaj_oldi:lux_jip', 'old_hovli_chap:lux_favvora', 'old_hovli_ong:lux_favvora'],
    ].map((s) => [...s, ...['burchak_1', 'burchak_2', 'burchak_3', 'burchak_4', 'p1', 'p2'].map((a) => `${a}:lux_daraxt`)]);
    const hits = (a: Box, b: Box): boolean => Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 0.02 && Math.min(a[3], b[3]) - Math.max(a[2], b[2]) > 0.02;
    for (const type of ['hovli', 'villa', 'qasr']) {
      for (let tier = LUXE_LEVEL; tier <= MAX_TIER; tier++) {
        for (const decor of SETS) {
          const items = plotItems(sample(type), state({ tier, decor }), true);
          const own = items.filter((i) => LUXE_MODELS.has(i.model));
          expect(own).toHaveLength(decor.length);
          const solid = items.filter((i) => i.model.startsWith('house') || i.model === 'gul_zor' || i.model === 'path_stone' || i.model.startsWith('tree_'));
          own.forEach((i, k) => {
            for (const o of [...solid, ...own.slice(k + 1)]) expect(hits(boxOf(i), boxOf(o)), `${type} ${tier}-level ${i.model} va ${o.model}`).toBe(false);
          });
          const drive = boxOf(items.find((i) => i.model === LEVEL_DRIVE[tier])!);
          const car = boxOf(own.find((i) => DECOR.find((d) => d.id === i.model)!.slot === 'car')!);
          expect(car[0] >= drive[0] && car[1] <= drive[1] && car[2] >= drive[2] && car[3] <= drive[3], `${type} ${tier} mashina yo‘lda`).toBe(true);
        }
      }
    }
  });
});

describe('katalog', () => {
  test('admin yaratgan tovar: boshqa nom va rang, o‘sha model', () => {
    const row: CatalogRow = { id: 'oltin_anor', slot: 'tree', model: 'tree_anor', uz: 'Oltin anor', ru: 'Золотой', uzs: 1, coins: 2, left: 3, spots: ['corner'], min: 5, from: null, to: null, set: null, isNew: true, tint: '#ffcc00', onSale: true, active: true };
    setCatalog([row]);
    expect(decorOf('oltin_anor')).toMatchObject({ model: 'tree_anor', tint: '#ffcc00', priceCoins: 2 });
    const own = plotItems(sample('hovli'), state({ decor: ['burchak_1:oltin_anor', 'burchak_2:yoqolgan'] }), true).at(-1)!;
    expect(own).toMatchObject({ model: 'tree_anor', tint: '#ffcc00' });
    setCatalog(DECOR.map((d): CatalogRow => ({ id: d.id, slot: d.slot, model: d.model, uz: d.uz, ru: d.ru, uzs: d.priceUzs, coins: d.priceCoins, left: d.stock, spots: d.spots, min: d.minLevel, from: null, to: null, set: null, isNew: false, tint: null, onSale: true, active: true })));
  });
  test('devor materiali, ramka va eshik rangi modelga uzatiladi', () => {
    const i = houseItem(sample('hovli'), state({ tier: 3, material: 1, frame: 3, door: 5 }), false);
    expect(i.mat).toBe(2 + 16 * 3);
    expect(i.door).toBe(5);
    expect(houseItem(sample('hovli'), state({ tier: 3 }), true).mat).toBe(1);
  });
});
