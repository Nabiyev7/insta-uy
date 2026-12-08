/** 51-qadam: admin sovg'a oynasi — tablar, kartalar (hamma tovar avtomatik), qidiruv, xarita. */
import { describe, expect, test } from 'vitest';
import { GIFT_TABS, mapView, searchItems, tabItems, type CatDecor, type GiftCatalog } from '../src/gift.ts';

const d = (id: string, slot: string, over: Partial<CatDecor> = {}): CatDecor => ({ id, slot, model: id, uz: id.toUpperCase(), ru: id, coins: 10, premium: false, season: false, set: null, active: true, left: null, ...over });
const cat: GiftCatalog = {
  decor: [d('fence_wood', 'fence'), d('pb_neon', 'roof', { premium: true }), d('vb_yaxta', 'palma'), d('avto_sport', 'car'), d('sign_nick', 'sign'), d('tree_newyear', 'tree', { season: true, left: 0 })],
  sets: [{ id: 'dam_olish', uz: 'Dam olish', items: ['fence_wood'] }],
  designs: [{ id: 'p_villa', uz: 'Zamonaviy kottej' }, { id: 'p_uy5', uz: 'Pog‘onali villa', enabled: false }],
  villas: [{ id: 'V01' }, { id: 'V02' }], packs: [{ coins: 500, bonus: 50 }], maxTier: 5,
  lots: [{ id: 'kino', uz: 'Kinoteatr', grp: 'social', owner: null, auction: false }, { id: 'bank', uz: 'Bank', grp: 'business', owner: 'ali', auction: false }],
};

describe('sovg‘a oynasi', () => {
  test('6 ta tab: Uylar · Bezaklar · Mashinalar · Tanga · Salyut · Lotlar', () => {
    expect(GIFT_TABS.map(([, t]) => t)).toEqual(['Uylar', 'Bezaklar', 'Mashinalar', 'Tanga', 'Salyut', 'Lotlar']);
  });
  test('Uylar: oddiy uy, level, har kottej (sotuvda bo‘lmagani ham), har Palma villa — joy tanlanadi', () => {
    const items = tabItems(cat, 'houses');
    expect(items.map((i) => [i.kind, i.place])).toEqual([['house', 'house'], ['tier', 'tier'], ['design', 'design'], ['design', 'design'], ['villa', 'villa'], ['villa', 'villa']]);
    expect(items.find((i) => i.key === 'design:p_uy5')).toMatchObject({ payload: { design: 'p_uy5' }, note: expect.stringContaining('sotuvda emas') });
  });
  test('Bezaklar: to‘plam + hamma bezak (premium, Palma, mavsumiy, nik lavhasi), mashinasiz; tugagani — o‘chiq', () => {
    const items = tabItems(cat, 'decor');
    expect(items.map((i) => i.key)).toEqual(['set:dam_olish', 'decor:fence_wood', 'decor:pb_neon', 'decor:vb_yaxta', 'decor:sign_nick', 'decor:tree_newyear']);
    expect(items.find((i) => i.key === 'decor:tree_newyear')?.isDisabled).toBe(true);
    expect(items.find((i) => i.key === 'decor:pb_neon')?.image).toContain('/assets/premium/pb_neon.webp');
    expect(tabItems(cat, 'cars').map((i) => i.key)).toEqual(['decor:avto_sport']);
  });
  test('Tanga paketlari, Salyut, Lotlar (egali — o‘chiq)', () => {
    expect(tabItems(cat, 'coins')).toEqual([expect.objectContaining({ kind: 'coins', title: '550 tanga', payload: { pack: 1 } })]);
    expect(tabItems(cat, 'salute')).toHaveLength(1);
    expect(tabItems(cat, 'lots').map((i) => [i.key, i.isDisabled])).toEqual([['lot:kino', false], ['lot:bank', true]]);
  });
  test('qidiruv: nom, kalit, izoh bo‘yicha', () => {
    expect(searchItems(tabItems(cat, 'decor'), 'yaxta').map((i) => i.key)).toEqual(['decor:vb_yaxta']);
    expect(searchItems(tabItems(cat, 'decor'), 'premium').map((i) => i.key)).toEqual(['decor:pb_neon']);
    expect(searchItems(tabItems(cat, 'decor'), '  ')).toHaveLength(6);
  });
  test('xarita: joylar va markaz (0,0) kvadratga sig‘adi', () => {
    const { toXY } = mapView([{ id: 'a', x: 100, z: -50, label: 'a' }, { id: 'b', x: -100, z: 150, label: 'b' }], 200, 10);
    expect(toXY({ x: -100, z: -50 })).toEqual([10, 10]);
    expect(toXY({ x: 100, z: 150 })).toEqual([190, 190]);
    expect(toXY({ x: 0, z: 0 })[0]).toBe(100);
  });
});
