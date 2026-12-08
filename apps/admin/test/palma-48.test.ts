/** 48-qadam: admin — Palma villalari bo'limining sof hisoblari va Palma bezaklari kategoriyasi. */
import { describe, expect, test } from 'vitest';
import { PALMA_SPOT_IDS } from '../../../packages/shared/src/index.ts';
import { SLOT_NAMES, levelHint } from '../src/decor.ts';
import { PALMA_SPOT_NAMES, filterVillas, isDesign, type VillaRow } from '../src/palma.ts';

const row = (plot: string, nick: string | null): VillaRow => ({ plot, frond: 1, n: 1, hasOwner: nick !== null, nick, design: nick ? 'V01' : null, decor: 0, at: null, pending: false });
const ROWS = [row('PO-B01-01', 'ali_vali'), row('PO-B01-02', null), row('PO-B03-09', 'Zarina'), { ...row('PO-B04-01', null), hasOwner: true }];

describe('Palma villalari', () => {
  test('qidiruv: uchastka yoki nik (@ bilan ham, katta-kichik harf farqsiz); holat bo‘yicha', () => {
    expect(filterVillas(ROWS, 'b03', '').map((r) => r.plot)).toEqual(['PO-B03-09']);
    expect(filterVillas(ROWS, '@zarina', '').map((r) => r.plot)).toEqual(['PO-B03-09']);
    expect(filterVillas(ROWS, '', 'free').map((r) => r.plot)).toEqual(['PO-B01-02']);
    expect(filterVillas(ROWS, '', 'owned')).toHaveLength(3); // niksiz egasi ham egali
    expect(filterVillas(ROWS, '  ', '')).toHaveLength(4);
  });
  test('dizayn: V01–V10', () => {
    expect(['V01', 'V10'].every(isDesign)).toBe(true);
    expect(['V00', 'V11', 'v01', ''].some(isDesign)).toBe(false);
  });
  test('katalog: "Palma villa" kategoriyasi, 22 joy nomi — sayt ro‘yxati bilan bir xil; level yo‘q (1)', () => {
    expect(SLOT_NAMES.palma).toBe('Palma villa');
    expect(Object.keys(PALMA_SPOT_NAMES).sort()).toEqual([...PALMA_SPOT_IDS].sort());
    expect(Object.keys(PALMA_SPOT_NAMES)).toHaveLength(22);
    expect(levelHint(50_000, 'vb_yaxta', 'palma')).toBe(1);
  });
});
