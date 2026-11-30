/** 23-qadam: bo'limlarni soddalashtirish — yordam narxlari sozlamadan, "… dan beri shaharda", do'kon tartibi. */
import { describe, expect, test } from 'vitest';
import { FAQ } from '../src/ui/legal.ts';
import { fillHelp, tierPricesText } from '../src/logic/helpText.ts';
import { sinceDay } from '../src/logic/sinceDay.ts';

describe('yordam', () => {
  test('narxlar sozlamadan: qo‘lda yozilgan 300 / 1 000 / 2 000 / 3 500 yo‘q; uz va ru', () => {
    const tier = { 2: 150, 3: 450, 4: 1000, 5: 1500 };
    expect(tierPricesText(tier, 'uz')).toBe('2-level — 150, 3 — 450, 4 — 1\u00a0000, 5 — 1\u00a0500');
    expect(tierPricesText(tier, 'ru')).toBe('2-й — 150, 3-й — 450, 4-й — 1\u00a0000, 5-й — 1\u00a0500');
    for (const lang of ['uz', 'ru'] as const) {
      const text = JSON.stringify(fillHelp(FAQ, lang, tier, 700));
      expect(text).toContain('1 500');
      expect(text).toContain('700');
      expect(text).not.toMatch(/\{tiers\}|\{referral\}|3[  ]500/);
    }
  });
  test('6–8 savol, har javob 1–2 jumla; pullik narsalar qoidasi bor', () => {
    for (const lang of ['uz', 'ru'] as const) {
      expect(FAQ[lang].length).toBeGreaterThanOrEqual(6);
      expect(FAQ[lang].length).toBeLessThanOrEqual(8);
      for (const [, answers] of FAQ[lang]) {
        const sentences = answers.join(' ').split(/[.!?](\s|$)/).filter((x) => x.trim().length > 2);
        expect(sentences.length, answers.join(' ')).toBeLessThanOrEqual(2);
      }
    }
    expect(JSON.stringify(FAQ.uz)).toContain('level cheklovi yo‘q');
    expect(JSON.stringify(FAQ.ru)).toContain('нет ограничения по уровню');
  });
});

describe('sana', () => {
  test('"28-noyabrdan beri" / "с 28 ноября"; boshqa yil — yil bilan', () => {
    const now = new Date('2026-11-30T10:00:00Z');
    expect(sinceDay('2026-11-28T10:00:00Z', 'uz', now)).toBe('28-noyabr');
    expect(sinceDay('2026-11-28T10:00:00Z', 'ru', now)).toBe('28 ноября');
    expect(sinceDay('2025-03-05T10:00:00Z', 'uz', now)).toBe('2025-yil 5-mart');
    expect(sinceDay('2026-11-30T20:30:00Z', 'uz', now)).toBe('1-dekabr'); // Toshkent vaqti
    expect(sinceDay('yomon', 'uz', now)).toBe('');
  });
});
