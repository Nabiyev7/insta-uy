/** 16-qadam: Instagram postlari — matnlar.md to'g'ri: 9 post, 3–5 slayd, kadr mavjud, 5–8 xeshteg, emoji va soxta da'vo yo'q, oxirida chaqiriq. */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
// @ts-expect-error — .mjs skript (turlarsiz)
import { KADRLAR, fillPosts, parsePosts, postingOrder } from '../build.mjs';
// @ts-expect-error — .mjs skript (turlarsiz)
import { DEFAULT_COINS, coinSteps, fillCoins, fmt } from '../coins.mjs';
// @ts-expect-error — .mjs skript (turlarsiz)
import { OPEN, glueMarks, markLabel, parseMarks, parsePin, parseRoutes, parseStats, slideHtml, wordSpacing } from '../shablon.mjs';

interface Slide { readonly tur: string; readonly sarlavha: string; readonly matn?: string; readonly kadr: string; readonly ekran?: string; readonly raqam?: string; readonly soz1?: string; readonly soz2?: string; readonly pin?: string; readonly belgilar?: string; readonly raqamlar?: string; readonly yollar?: string }
interface Post { readonly id: string; readonly title: string; readonly izoh: string; readonly xeshteglar: string; readonly slides: readonly Slide[] }
const posts = parsePosts(readFileSync(new URL('../../docs/insta/matnlar.md', import.meta.url), 'utf8')) as readonly Post[];
/** Oddiy postlar (01–12) va 29-qadam karusellari (31–33). */
const regular = posts.filter((p) => Number(p.id) < 31);
const carousels = posts.filter((p) => Number(p.id) >= 31);
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

describe('matnlar.md', () => {
  test('12 post (01–12; 10–12 — 27-qadam "birga o‘yna"), har birida 3–5 slayd', () => {
    expect(regular.map((p) => p.id)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    for (const p of regular) expect(p.slides.length, p.id).toBeGreaterThanOrEqual(3);
    for (const p of regular) expect(p.slides.length, p.id).toBeLessThanOrEqual(5);
  });
  test('har slaydda sarlavha (2–6 so‘z) va mavjud kadr; turlar ma‘lum', () => {
    for (const p of posts) for (const s of p.slides) {
      expect(Object.keys(KADRLAR), `${p.id}: ${s.kadr}`).toContain(s.kadr);
      const kadr2 = (s as { kadr2?: string }).kadr2;
      if (kadr2) expect(Object.keys(KADRLAR), `${p.id}: ${kadr2}`).toContain(kadr2);
      expect(['xarita', 'open', 'telefon', 'chaqiriq', 'juft'], `${p.id}: ${s.tur}`).toContain(s.tur);
      const words = s.sarlavha.replace(/\*/g, '').split(/\s+/).filter((w) => w !== '—' && w !== '–' && w !== '/');
      expect(words.length, `${p.id}: ${s.sarlavha}`).toBeGreaterThanOrEqual(1);
      expect(words.length, `${p.id}: ${s.sarlavha}`).toBeLessThanOrEqual(6);
    }
  });
  test('izoh 2–4 qator, oxirida chaqiriq; 5–8 xeshteg, #citylanduz bor', () => {
    for (const p of regular) {
      const lines = p.izoh.split('\n').filter(Boolean);
      expect(lines.length, p.id).toBeGreaterThanOrEqual(2);
      expect(lines.length, p.id).toBeLessThanOrEqual(4);
      expect(lines.at(-1), p.id).toBe('Bio’dagi havola orqali bepul uyingni ol.');
      const tags = p.xeshteglar.split(/\s+/).filter((t) => t.startsWith('#'));
      expect(tags.length, p.id).toBeGreaterThanOrEqual(5);
      expect(tags.length, p.id).toBeLessThanOrEqual(8);
      expect(tags).toContain('#citylanduz');
    }
  });
  test('halollik: emoji yo‘q, "N kishi yashaydi" kabi da‘vo yo‘q; faqat o‘zbekcha (kirill yo‘q)', () => {
    const all = posts.map((p) => [p.izoh, ...p.slides.flatMap((s) => [s.sarlavha, s.matn ?? ''])].join('\n')).join('\n');
    expect(all).not.toMatch(EMOJI);
    expect(all).not.toMatch(/kishi yashaydi|allaqachon \d/i);
    expect(all).not.toMatch(/[Ѐ-ӿ]/);
  });
  test('21-qadam: profil to‘ri shaxmat — 01 xarita, 02 open, … 09 xarita, 10 open, 11 xarita, 12 open; oxirgi slayd hamma postda chaqiriq', () => {
    expect(regular.map((p) => p.slides[0]!.tur)).toEqual(['xarita', 'open', 'xarita', 'open', 'xarita', 'open', 'xarita', 'open', 'xarita', 'open', 'xarita', 'open']);
    for (const p of posts) {
      expect(p.slides.at(-1)!.tur, p.id).toBe('chaqiriq');
      const look = (tur: string): string => (tur === 'chaqiriq' ? 'xarita' : tur);
      for (let i = 1; i < p.slides.length; i++) expect(`${p.id}/${i}: ${look(p.slides[i]!.tur)}`, 'ketma-ket ikki slayd bir xil uslubda').not.toBe(`${p.id}/${i}: ${look(p.slides[i - 1]!.tur)}`);
    }
  });
  test('open: 2 so‘z va raqamlar; xarita: belgilar y ≥ 600, yozuv kadr chetidan ≥ 120 px; yo‘llar to‘g‘ri SVG', () => {
    for (const p of posts) for (const s of p.slides) {
      if (s.tur === 'open') {
        expect(s.soz1 && s.soz2, `${p.id}: ${s.sarlavha}`).toBeTruthy();
        expect(parseStats(s.raqamlar).length, p.id).toBe(3);
        // 27-qadam: raqamlar ma'noli — "2 Rejim" kabi bo'sh gap yo'q, oltin qatorni takrorlamaydi.
        expect(s.raqamlar, p.id).not.toMatch(/2 Rejim/);
        for (const [, label] of parseStats(s.raqamlar)) expect((s as { oltin?: string }).oltin ?? '', `${p.id}: ${label}`).not.toBe(label);
      }
      if (s.tur !== 'xarita') continue;
      for (const m of parseMarks(s.belgilar)) {
        expect(m.y, `${p.id}: ${m.text}`).toBeGreaterThanOrEqual(600);
        const l = markLabel(m);
        expect(l.left).toBeGreaterThanOrEqual(120);
        expect(l.left).toBeLessThanOrEqual(960);
      }
      if (s.yollar) expect(parseRoutes(s.yollar).length, p.id).toBe(s.yollar.split(';').length);
      const pin = parsePin(s.pin);
      if (pin) expect(pin.y, p.id).toBeGreaterThanOrEqual(600);
    }
  });
  test('shablon: xarita — logo, sarlavha, pin va belgi yozuvlari; open — ulkan so‘zlar; chaqiriq — @Citylanduz_bot', () => {
    const map = slideHtml({ tur: 'xarita', sarlavha: 'Shahar / ochildi', matn: '**Qalin** matn', kadr: 'bosh-joy', pin: '538,870,Sizning uyingiz', belgilar: '804,720,80,Markaz; 60,700,40,Chet', yollar: 'M538 870 C 520 780, 560 700, 600 640' }, { frame: 'file:///x.jpg' }) as string;
    for (const t of ['cityland', 'U Z B E K I S T O N', 'Shahar<br>ochildi', '<b>Qalin</b>', 'Sizning uyingiz', 'Markaz', 'left:120px', 'M538 870']) expect(map).toContain(t);
    const open = slideHtml({ tur: 'open', sarlavha: 'Bepul uy', soz1: 'Bepul', soz2: 'Uy', oltin: 'Uch qadamda', matn: 'a / b', raqamlar: '1 Havola; 2 Nik; 3 Uy', kadr: 'qurilish' }, { frame: 'file:///x.jpg' }) as string;
    for (const t of ['>Bepul<', '>Uy<', 'Uch qadamda', '<b>1</b>Havola', 'CITYLAND']) expect(open).toContain(t);
    expect(slideHtml({ tur: 'chaqiriq', sarlavha: '', matn: '', kadr: 'tepa-oltin' }, { frame: 'file:///x.jpg' })).toContain('@Citylanduz_bot');
    expect(() => slideHtml({ tur: 'yoq', sarlavha: 'x', kadr: 'x' }, { frame: '' })).toThrow();
  });
  test('uzun so‘zda harflar oralig‘i kamayadi (1080 px ga sig‘sin); tutuq belgisi harf hisoblanmaydi', () => {
    expect(wordSpacing('Bepul')).toBe(22);
    expect(wordSpacing('Qo‘shni')).toBe(22);
    expect(wordSpacing('Mehmonga')).toBeLessThan(22);
    expect(wordSpacing('Juda-uzun-soz')).toBeGreaterThanOrEqual(4);
  });
  test('27-qadam: open — katta yozuv to‘liq panel ichida (rasm 0–600, yozuv tepasi ≥ 30 px pastda), 104 px; tutuq belgisi harfga yopishgan', () => {
    expect(OPEN.photo).toBe(600);
    expect(OPEN.w1 - OPEN.photo).toBeGreaterThanOrEqual(30);
    expect(OPEN.size).toBe(104);
    expect(glueMarks('O‘YNA')).toBe('<span class="ap">O</span>‘YNA');
    expect(glueMarks('DO‘ST')).toBe('D<span class="ap">O</span>‘ST');
    const html = slideHtml({ tur: 'open', sarlavha: 'Birga o‘yna', soz1: 'Birga', soz2: 'O‘yna', oltin: 'x', matn: 'y', raqamlar: 'Jonli Onlayn; 12 Mahalla; Bepul Uy', kadr: 'birga-hovli' }, { frame: 'file:///x.jpg' }) as string;
    expect(html).toContain('<span class="ap">O</span>‘yna');
    expect(html).toContain('font-size: 104px');
  });
  test('29-qadam: 3 karusel (31–33) — aniq 6 slayd, oxiri chaqiriq, sarlavha 2–5 so‘z, izoh ≤ 2 qator, alt bor; caption: ilmoq + qatorlar + chaqiriq, 6–10 xeshteg, ruscha bor', () => {
    expect(carousels.map((p) => p.id)).toEqual(['31', '32', '33']);
    const look = (tur: string): string => (tur === 'chaqiriq' ? 'xarita' : tur);
    for (const p of carousels) {
      expect(p.slides, p.id).toHaveLength(6);
      expect(p.slides[5]!.tur, p.id).toBe('chaqiriq');
      for (const [i, s] of p.slides.entries()) {
        const where = `${p.id}/${i + 1}`;
        const words = s.sarlavha.replace(/\*/g, '').split(/\s+/).filter((w) => !['—', '–', '/'].includes(w));
        expect(words.length, where).toBeGreaterThanOrEqual(2);
        expect(words.length, where).toBeLessThanOrEqual(5);
        expect((s as { alt?: string }).alt, where).toBeTruthy();
        expect((s.matn ?? '').split(' / ').length, where).toBeLessThanOrEqual(2);
        if (i > 0) expect(look(s.tur), `${where}: ketma-ket bir xil uslub`).not.toBe(look(p.slides[i - 1]!.tur));
      }
      const lines = p.izoh.split('\n').filter(Boolean);
      expect(lines.length, p.id).toBeGreaterThanOrEqual(5);
      expect(lines.length, p.id).toBeLessThanOrEqual(7);
      expect(lines.at(-1), p.id).toBe('Bio’dagi havola orqali bepul uyingni ol.');
      const tags = p.xeshteglar.split(/\s+/).filter((t) => t.startsWith('#'));
      expect(tags.length, p.id).toBeGreaterThanOrEqual(6);
      expect(tags.length, p.id).toBeLessThanOrEqual(10);
      expect((p as { ruscha?: string }).ruscha ?? '', p.id).toMatch(/[Ѐ-ӿ]/);
    }
  });
  test('29-qadam: saytda o‘chiq imkoniyat (xazina ovi, tanga yuborish) karusellarda yo‘q', () => {
    const text = carousels.map((p) => [p.izoh, ...p.slides.flatMap((s) => [s.sarlavha, s.matn ?? ''])].join(' ')).join(' ');
    expect(text).not.toMatch(/xazina|tanga yubor/i);
  });
  test('29-qadam: joylash tartibi C → B → A, keyin 01 … 12', () => {
    const order = postingOrder(posts).map((x: { folder: string }) => x.folder);
    expect(order.slice(0, 4)).toEqual(['01-karusel-C', '02-karusel-B', '03-karusel-A', '04-post-01']);
    expect(order.at(-1)).toBe('15-post-12');
  });
});

describe('tanga raqamlari sozlamadan (20-qadam B)', () => {
  const coins = { ...DEFAULT_COINS, referral: 700, referralSteps: { 3: 2500, 10: 6000, 25: 15000, 50: 41000 } };
  test('fillCoins: {coins.x} → raqam, minglar bo‘shliq bilan; noma‘lum kalit — xato', () => {
    expect(fmt(40000)).toBe('40 000');
    expect(fillCoins('+{coins.referral} va {coins.referralSteps.50}', coins)).toBe('+700 va 41 000');
    expect(() => fillCoins('{coins.yoq}', coins)).toThrow('coins.yoq');
  });
  test('coinSteps: o‘sish tartibida, noto‘g‘ri qiymatlar tashlanadi', () => {
    expect(coinSteps({ referralSteps: { 10: 6000, 3: 2000, x: 5, 25: 0 } })).toEqual([{ at: 3, bonus: 2000 }, { at: 10, bonus: 6000 }]);
  });
  test('postlarda tanga raqami qo‘lda yozilmagan: hammasi to‘ldiriladi, "{" qolmaydi; 9-post — tanga, sovg‘a emas', () => {
    const filled = fillPosts(posts, coins) as readonly Post[];
    const text = JSON.stringify(filled);
    expect(text).not.toMatch(/{coins./);
    const p9 = filled.find((p) => p.id === '09')!;
    expect(p9.izoh).toContain('700');
    expect(p9.izoh).toContain('41 000');
    expect(JSON.stringify(p9)).not.toMatch(/sovg.a|gulzor|besedka|sedan/i);
    const p6 = filled.find((p) => p.id === '06')!;
    expect(p6.slides.map((s) => s.soz2)).toContain('+700');
  });
  test('9-post: belgilarda bosqich bonuslari sozlamadan', () => {
    const p9 = (fillPosts(posts, coins) as readonly Post[]).find((p) => p.id === '09')!;
    for (const t of ['+2 500', '+6 000', '+15 000', '+41 000']) expect(p9.slides[0]!.belgilar).toContain(t);
    expect(coinSteps(coins)).toHaveLength(4);
  });
});