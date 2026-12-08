/** 51-qadam: oluvchi tomoni — tabrik kartasi ustuvorligi, "Ko'rish" yo'nalishi, quti, admin panel manzili. */
import { describe, expect, test } from 'vitest';
import { boxDecor, giftOpen, newGift, unseenCount, type MyGift } from '../src/logic/gifts.ts';
import { nextCard } from '../src/logic/cards.ts';
import { adminUrl, giftLink } from '../src/logic/admin.ts';

const g = (over: Partial<MyGift>): MyGift => ({ id: 1, kind: 'coins', uz: '100 tanga', ru: '100 монет', at: '2026-12-08T00:00:00Z', seen: false, ...over });
const base = { isCity: true, isGuest: false, hasHouse: true, isDailyReady: true, hasCheer: false, hasTreasure: true, hasFresh: true };

describe('tabrik kartasi', () => {
  test('ko‘rilmagan sovg‘a — kunlik bonus va xazinadan oldin; qurilish tabrigidan keyin; piyodada ham', () => {
    expect(nextCard({ ...base, hasGift: true })).toBe('gift');
    expect(nextCard({ ...base, hasGift: true, hasCheer: true })).toBe('cheer');
    expect(nextCard({ ...base, hasGift: true, isCity: false })).toBe('gift');
    expect(nextCard({ ...base, hasGift: true, isGuest: true })).toBe('free');
  });
  test('eng yangi ko‘rilmagani; soni', () => {
    const list = [g({ id: 3 }), g({ id: 2, seen: true }), g({ id: 1 })];
    expect(newGift(list)?.id).toBe(3);
    expect(unseenCount(list)).toBe(2);
    expect(newGift([g({ seen: true })])).toBeNull();
    expect(newGift(null)).toBeNull();
  });
  test('“Ko‘rish”: uy va kottej — qurilish effekti; level — yangi level bilan; villa, lot — o‘z oynasi; bezak, tanga — quti', () => {
    expect(giftOpen(g({ kind: 'house', plot: 'A1' }), () => 1)).toEqual({ to: 'build', plot: 'A1' });
    expect(giftOpen(g({ kind: 'design', plot: 'V9' }), () => 5)).toEqual({ to: 'build', plot: 'V9' });
    expect(giftOpen(g({ kind: 'tier', plot: 'A1' }), () => 4)).toEqual({ to: 'build', plot: 'A1', tier: 4 });
    expect(giftOpen(g({ kind: 'villa', plot: 'PO-B01-01' }), () => undefined)).toEqual({ to: 'palma', id: 'PO-B01-01' });
    expect(giftOpen(g({ kind: 'lot', lot: 'kino' }), () => undefined)).toEqual({ to: 'lot', id: 'kino' });
    expect(giftOpen(g({ kind: 'decor', items: ['fence_wood'] }), () => undefined)).toEqual({ to: 'box' });
  });
});

describe('“Sovg‘alar” qutisi', () => {
  test('sovg‘a bezaklardan qo‘yilmaganlari (takrorsiz), hammasi qo‘yilgani chiqmaydi', () => {
    const gifts = [g({ kind: 'decor', items: ['tree_tut'] }), g({ id: 2, kind: 'set', items: ['yard_mangal', 'tree_tut'] }), g({ id: 3 })];
    const placed = (id: string): number => (id === 'yard_mangal' ? 1 : 0);
    expect(boxDecor(gifts, { tree_tut: 2, yard_mangal: 1 }, placed)).toEqual([{ id: 'tree_tut', free: 2 }]);
    expect(boxDecor(null, {}, placed)).toEqual([]);
  });
});

describe('admin panel manzili (saytdagi "🎁 Sovg‘a qilish (admin)")', () => {
  test('sozlangan manzil, lokal port+1, pages.dev → -admin', () => {
    expect(adminUrl(new URL('https://x.uz/'), 'https://admin.x.uz/')).toBe('https://admin.x.uz');
    expect(adminUrl(new URL('http://localhost:5173/?uy=A1'))).toBe('http://localhost:5174');
    expect(adminUrl(new URL('https://citylanduz.pages.dev/'))).toBe('https://citylanduz-admin.pages.dev');
    expect(adminUrl(new URL('https://boshqa.uz/'))).toBeNull();
    expect(giftLink('http://localhost:5174', 'ali_01')).toBe('http://localhost:5174/?sovga=ali_01#users');
  });
});
