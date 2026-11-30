/** 25-qadam: o'zbekcha tutuq belgisi yagona — o‘/g‘ → ‘ (U+2018), bo'g'in tutug'i → ’ (U+2019). Sayt, admin, bot va Instagram matnlari. */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';
// @ts-expect-error — oddiy .mjs skript (turlarsiz)
import { findAll, fixMarkdown, fixUz, scanSource } from '../../../scripts/tutuq.mjs';

const ROOT = path.resolve(__dirname, '../../..');

describe('fixUz', () => {
  test('o‘, g‘ → ‘; tutuq → ’; foreign + qo‘shimcha → ’', () => {
    expect(fixUz("Do'kon, Sovg'alar, o'zbekcha")).toBe('Do‘kon, Sovg‘alar, o‘zbekcha');
    expect(fixUz("ma'lum, san'at, da'vo")).toBe('ma’lum, san’at, da’vo');
    expect(fixUz("Bio'dagi, Telegram'ga, Video'ni")).toBe('Bio’dagi, Telegram’ga, Video’ni');
    expect(fixUz('ma‘lum, Bio‘dagi')).toBe('ma’lum, Bio’dagi');
    expect(fixUz('Do‘kon')).toBe('Do‘kon');
  });
  test('ruscha va shader matniga tegmaydi; so‘z oxiridagi qo‘shtirnoq o‘zgarmaydi', () => {
    expect(fixUz("Магазин 'o'")).toBe("Магазин 'o'");
    expect(fixUz("uniform float a; // yorug'lik")).toBe("uniform float a; // yorug'lik");
    expect(fixUz("'salom'")).toBe("'salom'");
  });
  test('kalit, id, import, className va izohlarga tegmaydi', () => {
    const src = [`import x from "./bo'lim";`, `const a = { "o'z": 1 };`, `// Do'kon izohi`, `const b = <i className="do'kon">Do'kon</i>;`, `const c = t("so'z");`, ''].join('\n');
    const changes = scanSource('a.tsx', src) as { before: string; after: string }[];
    expect(changes.map((c) => c.after)).toEqual(['Do‘kon']);
  });
});

describe('loyihada oddiy o\'/g\' qolmadi', () => {
  test('sayt, admin va bot satrlari toza', () => {
    const left = (findAll() as { file: string; before: string }[]).map((c) => `${c.file}: ${c.before.slice(0, 60)}`);
    expect(left).toEqual([]);
  });
  test('Instagram matnlari (docs/insta/matnlar.md) toza', () => {
    const text = readFileSync(path.join(ROOT, 'docs/insta/matnlar.md'), 'utf8');
    expect(fixMarkdown(text)).toBe(text);
    expect(text.replace(/`[^`]*`/g, '')).not.toMatch(/[A-Za-z]'[a-z]/);
  });
});
