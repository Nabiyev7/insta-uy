/** Bot to'lov kodlari → buyurtma turi (30-qadam: dizaynli uylar). */
import { describe, expect, test } from 'vitest';
import { parseProduct } from '../src/shop.ts';

describe('parseProduct', () => {
  test('dizaynli uy: hd_<uchastka>_<villa|shale|saroy>', () => {
    expect(parseProduct('hd_P0123_villa')).toEqual({ kind: 'plot', payload: { plot: 'P0123', design: 'p_villa' } });
    expect(parseProduct('hd_P0123_saroy')).toEqual({ kind: 'plot', payload: { plot: 'P0123', design: 'p_saroy' } });
    expect(parseProduct('hd_P0123_qasr')).toBeNull();
    expect(parseProduct('hd_p0123_villa')).toBeNull();
  });
  test('eski kodlar o‘zgarmagan', () => {
    expect(parseProduct('h_P0001_3')).toEqual({ kind: 'plot', payload: { plot: 'P0001', tier: 3 } });
    expect(parseProduct('t_P0001_4')).toEqual({ kind: 'tier', payload: { plot: 'P0001', tier: 4 } });
    expect(parseProduct('pack2')).toEqual({ kind: 'coins', payload: { pack: 2 } });
  });
});
