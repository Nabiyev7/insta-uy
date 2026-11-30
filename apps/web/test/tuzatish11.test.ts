/** 25-qadam: hisoblagich (asoschi joylari / "Shaharda M ta uy" / bugun), yagona raqam formati, reytingdan yashirish. */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, test, vi } from 'vitest';
import { fmt } from '../src/logic/fmt.ts';
import { LIVELY_MIN_TOTAL, countLine } from '../src/logic/lively.ts';
import { rankFooter } from '../src/logic/rank.ts';

const UI = path.resolve(__dirname, '../src/ui');
const NBSP = ' ';
type Key = import('../src/app/i18n.ts').Key;
let word: (key: Key, lang: 0 | 1) => string;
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
  const { translate } = await import('../src/app/i18n.ts');
  word = (key, lang) => translate(key, lang === 0 ? 'uz' : 'ru');
});

describe('fmt — yagona raqam formati', () => {
  test('minglar bo‘sh joy bilan: 50 000, 1 234 567; kichik, manfiy, kasr, NaN', () => {
    expect(fmt(50000)).toBe(`50${NBSP}000`);
    expect(fmt(1234567)).toBe(`1${NBSP}234${NBSP}567`);
    expect(fmt(999)).toBe('999');
    expect(fmt(0)).toBe('0');
    expect(fmt(-1500)).toBe(`-1${NBSP}500`);
    expect(fmt(1499.6)).toBe(`1${NBSP}500`);
    expect(fmt(Number.NaN)).toBe('0');
  });
});

describe('hisoblagich', () => {
  const words = (lang: 0 | 1): { today: string; total: string; first: string; founders: string } => ({
    today: word('housesToday', lang), total: word('housesTotal', lang), first: word('beFirst', lang), founders: word('foundersLeft', lang),
  });
  const founders = { taken: 2, limit: 100 };
  test('jami < chegara — hisob yo‘q: asoschi joylari qolgan bo‘lsa "Asoschi joylari: 98 ta qoldi · +1 000 tanga" (uz va ru)', () => {
    expect(LIVELY_MIN_TOTAL).toBe(50);
    expect(countLine({ today: 0, total: 2 }, words(0), { founders, founderCoins: 1000 })).toBe(`Asoschi joylari: 98 ta qoldi · +1${NBSP}000 tanga`);
    expect(countLine({ today: 0, total: 2 }, words(1), { founders, founderCoins: 1000 })).toBe(`Места основателей: осталось 98 · +1${NBSP}000 монет`);
  });
  test('jami < chegara, asoschi joylari tugagan yoki bonus yo‘q — "Birinchilardan bo‘ling!"', () => {
    expect(countLine({ today: 1, total: 10 }, words(0), { founders: { taken: 100, limit: 100 }, founderCoins: 1000 })).toBe('Birinchilardan bo‘ling!');
    expect(countLine({ today: 1, total: 10 }, words(0), { founders, founderCoins: 0 })).toBe('Birinchilardan bo‘ling!');
    expect(countLine(undefined, words(1))).toBe('Будьте среди первых!');
  });
  test('jami ≥ chegara: bugun 0 — faqat "Shaharda M ta uy"; aks holda "Bugun N · jami M" (formatlangan)', () => {
    expect(countLine({ today: 0, total: 1200 }, words(0), { founders })).toBe(`Shaharda 1${NBSP}200 ta uy`);
    expect(countLine({ today: 0, total: 1200 }, words(1))).toBe(`В городе домов: 1${NBSP}200`);
    expect(countLine({ today: 7, total: 1200 }, words(0))).toBe(`Bugun 7 kishi uy oldi · jami 1${NBSP}200`);
    expect(countLine({ today: 7, total: 60 }, words(0), { min: 100, founders, founderCoins: 500 })).toBe('Asoschi joylari: 98 ta qoldi · +500 tanga');
  });
});

describe('reyting — yashirilgan akkaunt', () => {
  test('"Siz" qatori o‘rniga "Siz reytingda ko‘rsatilmaysiz" — har tabda', () => {
    for (const tab of ['popular', 'houses', 'inviters'] as const) expect(rankFooter({ hidden: true, nick: 'a' }, tab)).toEqual({ kind: 'hidden' });
    expect(word('rankHidden', 0)).toBe('Siz reytingda ko‘rsatilmaysiz');
  });
});

describe('formatlanmagan raqam qolmasin (ui/*.tsx)', () => {
  // Raqam bo'lishi mumkin bo'lgan maydonlar: JSX yoki shablon ichida fmt() siz chiqsa — xato.
  const FIELD = '(?:[\\w?]+\\.)*(?:raised|goal|total|coins|amount|price|stars|votes|hearts|taken|limit|left|need|count|balance|cost|uzs|value|n)';
  // `'{n}'` — matn ichidagi o'rin belgisi, `x={n}` — komponentga uzatish (u yerda fmt ichkarida): ikkalasi ham hisoblanmaydi.
  const RAW_JSX = new RegExp(`(?<![\\w$'=])\\{\\s*${FIELD}\\s*\\}`, 'g');
  const RAW_TPL = new RegExp(`\\$\\{\\s*${FIELD}\\s*\\}`, 'g');
  const RAW_REPLACE = /\.replace\('\{\w+\}', String\(/g;
  const files = readdirSync(UI).filter((f) => f.endsWith('.tsx'));
  test.each(files)('%s', (file) => {
    const src = readFileSync(path.join(UI, file), 'utf8').split('\n')
      // className/style/aria-value* va key — ko'rinadigan matn emas.
      .map((l) => l.replace(/(key|aria-value\w+|style|className|width|height)=\{[^}]*\}/g, ''));
    const bad = src.flatMap((l, i) => [...l.matchAll(RAW_JSX), ...l.matchAll(RAW_TPL), ...l.matchAll(RAW_REPLACE)].map((m) => `${file}:${i + 1} ${m[0]}`));
    expect(bad).toEqual([]);
  });
});
