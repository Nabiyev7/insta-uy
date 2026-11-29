/** 20-qadam (D): uylar farqini qo'llash, tasodifiy siljish; sayt umumiy ma'lumotni davriy ravishda to'g'ridan-to'g'ri Supabase'dan so'ramaydi. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { applyCityDelta, isCityDelta, jittered } from '../src/logic/cityDelta.ts';

const src = (f: string): string => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

describe('uylar farqi', () => {
  test('o‘zgargan almashadi, yangisi qo‘shiladi, yo‘qolgani olib tashlanadi; eski massiv o‘zgarmaydi', () => {
    const rows = [['P1', 'a', 1], ['P2', 'b', 1], ['P3', 'c', 1]] as const;
    const next = applyCityDelta<readonly unknown[]>(rows, { set: [['P1', 'a', 2], ['P4', 'd', 1]], del: ['P3'] });
    expect(next).toEqual([['P1', 'a', 2], ['P2', 'b', 1], ['P4', 'd', 1]]);
    expect(rows[0][2]).toBe(1);
  });
  test('farq shaklini taniydi', () => {
    expect(isCityDelta({ set: [], del: [] })).toBe(true);
    expect(isCityDelta([['P1']])).toBe(false);
    expect(isCityDelta(null)).toBe(false);
  });
  test('siljish ±10 s oralig‘ida', () => {
    expect(jittered(120_000, 10_000, () => 0)).toBe(110_000);
    expect(jittered(120_000, 10_000, () => 1)).toBe(130_000);
    expect(jittered(500, 10_000, () => 0)).toBe(1000);
  });
});

describe('Supabase\'ga davriy so‘rovlar yo‘q (YUKLAMA-PROMT qabul sharti)', () => {
  test('uylar va sozlamalar — snapshotdan; salyut — snapshotdan; my_ping — faqat jonli server yo‘q bo‘lsa', () => {
    const start = src('app/start.ts');
    expect(start).toContain("refreshHouses('snap')");
    expect(start).toContain('!isLiveConnected()');
    expect(src('ui/Hud.tsx')).not.toMatch(/rpc<[^>]*>\('api_salute'\)/);
    expect(src('app/store.ts')).toMatch(/snap<Boot>\('boot', 'api_boot'\)/);
  });
});
