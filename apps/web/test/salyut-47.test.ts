/** 47-qadam: haqiqiy otashin salyut — dastur (12 s / 5 s), takrorlar (har N daqiqa, 1 soatda 6 ta), nik vaqti, telefon chegarasi, kunduzgi qorong'ilashuv. */
import { describe, expect, test } from 'vitest';
import {
  MUSHAK_SECONDS, NICK_POINTS, NICK_SLOTS, SALUTE_SECONDS, SPARK_LIMIT, mergeSalutes, nickGlow, parseSalute, repeatCount, repeatMinutes, showNow, showProgram, soundGain, thinPoints,
  type ActiveSalute,
} from '../src/logic/salute.ts';
import { ROCKET_SECONDS } from '../src/world/saluteSparks.ts';
import { daylightAt, dimDaylight } from '../src/logic/atmosphere.ts';
import { fxPose } from '../src/logic/pdecorFx.ts';

const T0 = Date.parse('2026-12-08T12:00:00Z');
const MIN = 60_000;
const sal = (over: Partial<ActiveSalute> = {}): ActiveSalute => ({ id: 7, plot: 'P0100', nick: 'ali', starts: T0, ends: T0 + 60 * MIN, ...over });

describe('dastur', () => {
  test('salyut 12 s: shar portlashlar (~6 s) → oltin tol (~2 s) → nik; oxirgi portlash 12 s ichida', () => {
    const p = showProgram('salyut', 1, true);
    expect(p.map((l) => l.kind)).toEqual([...Array(9).fill('peony'), ...Array(4).fill('willow'), 'nick']);
    expect(Math.max(...p.filter((l) => l.kind === 'peony').map((l) => l.at))).toBeLessThan(6);
    expect(p.filter((l) => l.kind === 'willow').every((l) => l.at >= 6 && l.at < 8.5)).toBe(true);
    expect(Math.max(...p.map((l) => l.at)) + ROCKET_SECONDS).toBeLessThan(SALUTE_SECONDS);
    expect(showProgram('salyut', 1, false).some((l) => l.kind === 'nick')).toBe(false);
  });
  test('mushak 5 s: faqat shar portlashlar, niksiz', () => {
    const p = showProgram('mushak', 3, true);
    expect(p.every((l) => l.kind === 'peony')).toBe(true);
    expect(Math.max(...p.map((l) => l.at)) + ROCKET_SECONDS).toBeLessThan(MUSHAK_SECONDS);
  });
  test('bir xil urug‘ — hammada bir xil shou', () => {
    expect(showProgram('salyut', 42, true)).toEqual(showProgram('salyut', 42, true));
    expect(showProgram('salyut', 42, true)).not.toEqual(showProgram('salyut', 43, true));
  });
  test('eski mushak portlash shakllari yo‘q', () => {
    expect(fxPose({ kind: 'burst', model: 'pb_mushak_burst', x: 0, y: 0, z: 0 }, 0, { t: 1, night: 1, isDancing: false, fireworksAge: 1 })).toBeNull();
  });
});

describe('takrorlar va nik', () => {
  test('har 10 daqiqada (0, 10 … 50) — 6 marta; soat bo‘yicha hammada bir vaqtda', () => {
    const s = sal();
    expect(repeatCount(s, 10)).toBe(6);
    const starts = Array.from({ length: 60 * 6 }, (_, i) => T0 + i * 10_000).filter((t) => showNow(s, t, 10)?.age === 0).map((t) => (t - T0) / MIN);
    expect(starts).toEqual([0, 10, 20, 30, 40, 50]);
    expect(showNow(s, T0 + 23 * MIN + 5000, 10)).toBeNull();
    expect(showNow(s, T0 + 20 * MIN + 5000, 10)).toEqual({ index: 2, age: 5 });
    expect(showNow(s, T0 + 60 * MIN, 10)).toBeNull();
  });
  test('sozlama salute_repeat_min: 5–60, noto‘g‘ri bo‘lsa 10', () => {
    expect([repeatMinutes(10), repeatMinutes(1), repeatMinutes(99), repeatMinutes('x'), repeatMinutes(null)]).toEqual([10, 5, 60, 10, 10]);
  });
  test('nik birinchi shoudan keyin 1 soat oxirigacha; oxirgi 3 s da so‘nadi; niksiz — yo‘q', () => {
    const s = sal();
    expect(nickGlow(s, T0 + 5000)).toBeNull();
    expect(nickGlow(s, T0 + 10_000)).toBe(1);
    expect(nickGlow(s, T0 + 45 * MIN)).toBe(1);
    expect(nickGlow(s, T0 + 60 * MIN - 1500)).toBeCloseTo(0.5);
    expect(nickGlow(s, T0 + 60 * MIN)).toBeNull();
    expect(nickGlow(sal({ nick: null }), T0 + 20 * MIN)).toBeNull();
  });
  test('serverdan: ISO vaqtlar; ro‘yxat id bo‘yicha birlashadi, tugaganlari tushadi', () => {
    const a = parseSalute({ id: 1, plot: null, nick: 'vali', starts: new Date(T0).toISOString(), ends: new Date(T0 + 60 * MIN).toISOString() })!;
    expect(a).toEqual({ id: 1, plot: null, nick: 'vali', starts: T0, ends: T0 + 60 * MIN });
    expect(parseSalute({ id: 'x' })).toBeNull();
    const list = mergeSalutes([a], [sal({ id: 2 }), sal({ id: 3, ends: T0 - 1 })], T0 + MIN);
    expect(list.map((s) => s.id)).toEqual([1, 2]);
    expect(mergeSalutes(list, [{ ...a, nick: 'x' }], T0).find((s) => s.id === 1)?.nick).toBe('x');
  });
});

describe('telefon va ko‘rinish', () => {
  test('uchqun soni: past ≤ 1 500, o‘rta ≤ 3 500, yuqori ≤ 6 000; nik ≤ 600 nuqta va shu ichida', () => {
    expect(SPARK_LIMIT).toEqual({ low: 1500, mid: 3500, high: 6000 });
    for (const q of ['low', 'mid', 'high'] as const) expect(NICK_SLOTS[q] * NICK_POINTS).toBeLessThan(SPARK_LIMIT[q]);
    expect(thinPoints(Array.from({ length: 2000 }, (_, i) => i))).toHaveLength(600);
    expect(thinPoints([1, 2, 3])).toEqual([1, 2, 3]);
  });
  test('kunduzi osmon biroz qorong‘ilashadi, tunda o‘zgarmaydi', () => {
    const day = daylightAt(0.5);
    const dim = dimDaylight(day, 1);
    expect(dim.sunIntensity).toBeLessThan(day.sunIntensity);
    expect(dim.skyTop[2]).toBeLessThan(day.skyTop[2]);
    expect(dimDaylight(day, 0)).toBe(day);
    const night = daylightAt(0.02);
    expect(dimDaylight(night, 1).sunIntensity).toBeCloseTo(night.sunIntensity, 2);
  });
  test('ovoz masofaga qarab pasayadi', () => {
    expect(soundGain(0)).toBe(1);
    expect(soundGain(300)).toBeGreaterThan(soundGain(600));
    expect(soundGain(1000)).toBe(0);
  });
});
