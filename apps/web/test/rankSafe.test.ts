/** 6e, 2-band: eski server javobida maydon yo'q bo'lsa ham Reyting oynasi chiziladi (yiqilmaydi). */
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { listOf } from '../src/logic/safe.ts';
import { isInList, parseTab, podiumOrder, rankFooter } from '../src/logic/rank.ts';

const answers: Record<string, unknown> = {};
vi.mock('../src/ui/kit.tsx', async (original) => ({
  ...(await original<typeof import('../src/ui/kit.tsx')>()),
  useLoad: (_fn: unknown, key: string) => ({ data: answers[key], hasError: false, isLoading: false, reload: () => undefined }),
}));

let RankPanel: typeof import('../src/ui/RankPanel.tsx').RankPanel;
beforeAll(async () => {
  const memory = new Map<string, string>();
  const storage = { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => { memory.set(k, v); }, removeItem: (k: string) => { memory.delete(k); } };
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('sessionStorage', storage);
  vi.stubGlobal('navigator', { onLine: true, userAgent: 'test', hardwareConcurrency: 4, webdriver: false });
  vi.stubGlobal('document', { documentElement: { dataset: {} }, addEventListener: () => undefined });
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('location', { search: '', origin: 'http://x', host: 'x', pathname: '/', hash: '' });
  vi.stubGlobal('addEventListener', () => undefined);
  ({ RankPanel } = await import('../src/ui/RankPanel.tsx'));
});

describe('Reyting oynasi himoyali', () => {
  test('popular, houses, inviters yo‘q (eski server) — oyna chiziladi', () => {
    answers.rank = { districts: [] };
    answers.yards = {};
    const html = renderToString(createElement(RankPanel));
    expect(html).toContain('Reyting');
  });
  test('maydonlar null yoki noto‘g‘ri turda bo‘lsa ham', () => {
    answers.rank = { popular: null, houses: 'x', districts: undefined, inviters: {} };
    answers.yards = { winners: null };
    expect(() => renderToString(createElement(RankPanel))).not.toThrow();
  });
  test('listOf: faqat massiv o‘tadi', () => {
    expect(listOf([1, 2])).toEqual([1, 2]);
    expect(listOf(undefined)).toEqual([]);
    expect(listOf(null)).toEqual([]);
    expect(listOf({ length: 2 })).toEqual([]);
  });
});

describe('yangi reyting (22-qadam B)', () => {
  const popular = Array.from({ length: 6 }, (_, i) => ({ plot: `P${i}`, instagram: `nik${i}`, tier: 1 + (i % 5), hearts: 60 - i * 7 }));
  test('shohsupa (2 · 1 · 3), 4-o‘rindan ro‘yxat, level belgisi, mahallalar va ball yo‘q', () => {
    answers.rank = { popular, houses: [], inviters: [] };
    answers.yards = { winner: { plot: 'P9', instagram: 'anor_bog' } };
    answers['myrank:false'] = null;
    const html = renderToString(createElement(RankPanel));
    expect(html).toContain('podium');
    expect(html.indexOf('@nik1')).toBeLessThan(html.indexOf('@nik0'));
    expect(html.indexOf('@nik0')).toBeLessThan(html.indexOf('@nik2'));
    expect(html).toContain('@nik3');
    expect(html).toMatch(/L(<!-- -->)?4/);
    expect(html).toContain('@anor_bog');
    expect(html).not.toMatch(/mahalla|ball:/i);
  });
  test('bo‘sh: do‘stona matn; g‘olib yo‘q — "Birinchi g‘olib — dushanba"', () => {
    answers.rank = { popular: [], houses: [], inviters: [] };
    answers.yards = {};
    const html = renderToString(createElement(RankPanel));
    expect(html).toContain('Hali yurak yo‘q');
    expect(html).toContain('Birinchi g‘olib');
  });
  test('"Siz" qatori: ro‘yxatda — ajratiladi (pastki qator yo‘q); pastda — o‘rin va "yana N"; uyi yo‘q; xodim — hech narsa', () => {
    expect(rankFooter({ nick: 'a', hasHouse: true, popular: { place: 3, value: 5 } }, 'popular')).toEqual({ kind: 'none' });
    expect(rankFooter({ nick: 'a', hasHouse: true, popular: { place: 23, value: 5, need: 4 } }, 'popular')).toEqual({ kind: 'place', place: 23, need: 4 });
    expect(rankFooter({ nick: 'a', hasHouse: true, popular: { place: null, value: 0, need: 1 } }, 'popular')).toEqual({ kind: 'place', place: null, need: 1 });
    expect(rankFooter({ nick: 'a', hasHouse: true, houses: { place: 30, value: 2 } }, 'houses')).toEqual({ kind: 'place', place: 30, need: null });
    expect(rankFooter({ nick: 'a', hasHouse: false }, 'popular')).toEqual({ kind: 'noHouse' });
    expect(rankFooter({ nick: 'a', hasHouse: false, inviters: null }, 'inviters')).toEqual({ kind: 'firstInvite' });
    expect(rankFooter({ staff: true }, 'popular')).toEqual({ kind: 'none' });
    expect(rankFooter(null, 'popular')).toEqual({ kind: 'none' });
    expect(isInList({ place: 1, value: 0 }, 'houses')).toBe(true);
  });
  test('shohsupa tartibi va eslab qolingan tab', () => {
    expect(podiumOrder(['a', 'b', 'c']).map((x) => x.item)).toEqual(['b', 'a', 'c']);
    expect(podiumOrder(['a']).map((x) => x.place)).toEqual([1]);
    expect(parseTab('inviters')).toBe('inviters');
    expect(parseTab('yoq')).toBe('popular');
    expect(parseTab(null)).toBe('popular');
  });
});
