/** 36-qadam: binolar auksioni — bino joylari, oltin yorliqlar (egasi, kirish lavhasi), auksion belgisi, qolgan vaqt. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { CIVIC, MAHALLA_CENTERS, decodePlan, type EncodedPlan } from '../../../packages/shared/src/index.ts';
import { isLive, lotLabels, lotName, lotSpots, timeLeft, type LotRow } from '../src/logic/lots.ts';

const plan = decodePlan(JSON.parse(readFileSync(new URL('../../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const spots = lotSpots(plan);
const row = (over: Partial<LotRow>): LotRow => ({ id: 'M1_maktab', grp: 'social', uz: 'Maktab', ru: 'Школа', forSale: true, title: null, instagram: null, owner: null, wonStars: null, requests: 0, auction: null, ...over });

describe('bino joylari', () => {
  test('jamoat binolari, 8 mahalla markazi × 3, do‘kon va ofislar (bilbord emas)', () => {
    expect(CIVIC.every((c) => spots.has(c.id))).toBe(true);
    expect([...spots.keys()].filter((id) => id.startsWith('M')).length).toBe(MAHALLA_CENTERS.length * 3);
    expect([...spots.keys()].filter((id) => id.startsWith('B')).length).toBe(plan.commerce.filter((c) => c.type !== 'bilbord').length);
    expect(lotSpots(plan)).toBe(spots); // bir marta hisoblanadi
  });
  test('kirish lavhasi bino oldida, yorliq tepasida', () => {
    for (const s of spots.values()) {
      expect(Math.hypot(s.door[0] - s.x, s.door[1] - s.z), s.id).toBeGreaterThan(Math.min(s.hx, s.hz));
      expect(s.top, s.id).toBeGreaterThan(2);
    }
  });
});

describe('yorliqlar', () => {
  const s = spots.get('M1_maktab')!;
  test('egali bino: tepada oltin nik, kirishda "Egasi: @nik"', () => {
    const tags = lotLabels(new Map([['M1_maktab', row({ owner: 'azizbek', title: 'Azizbek maktabi' })]]), spots, s.x, s.z, 'uz');
    expect(tags.map((t) => [t.text, t.kind])).toEqual([['@azizbek', 'gold'], ['Egasi: @azizbek', 'gold']]);
    expect(tags[0]!.y).toBeGreaterThan(s.top);
    expect(lotLabels(new Map([['M1_maktab', row({ owner: 'azizbek' })]]), spots, s.x, s.z, 'ru')[1]!.text).toBe('Владелец: @azizbek');
  });
  test('auksiondagi bino — "Auksion · nom"; uzoqda va sotuvdagi (auksionsiz) — yo‘q', () => {
    const auction = { id: 1, endsAt: new Date(Date.now() + 3_600_000).toISOString(), start: 100, step: 10, min: 100, top: null, leader: null };
    expect(lotLabels(new Map([['M1_maktab', row({ auction })]]), spots, s.x, s.z, 'uz').map((t) => t.text)).toEqual(['Auksion · Maktab']);
    expect(lotLabels(new Map([['M1_maktab', row({ auction })]]), spots, s.x + 5000, s.z, 'uz')).toEqual([]);
    expect(lotLabels(new Map([['M1_maktab', row({})]]), spots, s.x, s.z, 'uz')).toEqual([]);
  });
  test('nom: egasi bergan nom ustun; qolgan vaqt', () => {
    expect(lotName(row({ title: 'Azizbek maktabi' }), 'ru')).toBe('Azizbek maktabi');
    expect(lotName(row({}), 'ru')).toBe('Школа');
    const now = Date.parse('2026-12-02T10:00:00Z');
    expect(timeLeft('2026-12-02T15:12:30Z', 'uz', now)).toBe('5 soat 12 daq');
    expect(timeLeft('2026-12-02T10:30:00Z', 'ru', now)).toBe('30 мин');
    expect(timeLeft('2026-12-02T09:00:00Z', 'uz', now)).toBe('1 daqiqadan kam');
    expect(isLive({ id: 1, endsAt: '2026-12-02T09:00:00Z', start: 1, step: 1, min: 1, top: null, leader: null }, now)).toBe(false);
  });
});
