/** 49-qadam (NARX-49): BARCHA narxlar 2 baravar arzon — bitta migratsiya 0060. Baza 0059 gacha ochiladi ("oldin"), keyin 0060 qo'llanadi ("keyin").
 *  Tekshiradi: har turdan yangi narx = eski × 0,5 (yaxlitlash bilan); mukofotlar va levellar o'zgarmaydi; starsMin = 25;
 *  bot hisob-fakturasi (`svc_stars_order`) summasi saytdagi narx bilan teng. */
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { PALMA_PLOTS } from '../../packages/shared/src/index.ts';
import { halfPrice, STARS_MIN } from '../../packages/shared/src/pricing.ts';
import { starsFromUzs } from '../../apps/web/src/logic/stars.ts';
import { designStars, villaStars, type VillaSetting } from '../../apps/web/src/logic/designs.ts';
import { saluteStars } from '../../server/src/shop.ts';
import { openDb, rpc } from '../../server/dev/db.ts';

type Row = Record<string, unknown>;
type Obj = Record<string, number>;
let db: PGlite;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const setting = async <T>(key: string): Promise<T> => (await sql('select value from settings where key = $1', [key]))[0]!.value as T;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const halfStars = (n: number): number => Math.max(1, Math.round(n / 2));

interface Premium { house: Obj; typeAdd: Obj; salute: Obj; packs: Obj[]; villas: VillaSetting[]; designs: (Row & { stars: number })[]; starsMin: number; starsRate: number }
interface Snapshot { decor: Map<string, Row>; coins: Row; premium: Premium; prices: Row; nick: Row[] }
const snapshot = async (): Promise<Snapshot> => ({
  decor: new Map((await sql('select id, price_coins, price_uzs, is_premium, min_level, level_auto from decor_catalog')).map((r) => [r.id as string, r])),
  coins: await setting<Row>('coins'),
  premium: await setting<Premium>('premium'),
  prices: await setting<Row>('prices'),
  nick: await sql('select price_uzs from nick_spots order by 1'),
});
let before: Snapshot;
let after: Snapshot;

beforeAll(async () => {
  db = await openDb(undefined, { until: '0060' });
  before = await snapshot();
  await db.exec(readFileSync(new URL('../migrations/0060_narx_49.sql', import.meta.url), 'utf8'));
  after = await snapshot();
});

describe('49: tanga narxlari yarmi', () => {
  test('hamma bezak (oddiy, lyuks, mavsumiy, Palma, arxivdagi ham): tanga = eski × 0,5', () => {
    expect(before.decor.size).toBeGreaterThan(100);
    for (const [id, b] of before.decor) {
      const a = after.decor.get(id)!;
      expect(a.price_coins, id).toBe(Number(b.price_coins) > 0 ? halfPrice(Number(b.price_coins)) : 0);
    }
    // Namunalar: oddiy, lyuks, mavsumiy, nik lavhasi, Palma yaxtasi.
    expect(['fence_wood', 'lux_superkar', 'tree_newyear', 'sign_nick', 'vb_yaxta'].map((id) => [before.decor.get(id)!.price_coins, after.decor.get(id)!.price_coins]))
      .toEqual([[50, 20], [7500, 3750], [300, 150], [100, 50], [10000, 5000]]); // 25 → 20 (o'rtada — juftga)
  });
  test('uy leveli (kuchaytirish) va salyut (tanga) yarmi', () => {
    expect(before.coins.tier).toEqual({ 2: 150, 3: 500, 4: 1000, 5: 1750 });
    expect(after.coins.tier).toEqual({ 2: 80, 3: 250, 4: 500, 5: 880 });
    expect([before.premium.salute.coins, after.premium.salute.coins]).toEqual([1000, 500]);
    expect(after.premium.salute.hours).toBe(before.premium.salute.hours);
  });
  test('to‘plam narxi yangi narxlardan, chegirma 20% o‘zgarmaydi', async () => {
    expect((await sql('select distinct discount_pct from decor_sets'))).toEqual([{ discount_pct: 20 }]);
    const s = (await sql("select private.set_price('dam_olish') v"))[0]!.v;
    expect(s).toBe(280);
  });
  test('mukofotlar o‘zgarmaydi (kunlik, referal, asoschi, kanal, xazina, hovli g‘olibi, bosqichlar, limitlar)', () => {
    const { tier: _a, ...b } = before.coins;
    const { tier: _b, ...a } = after.coins;
    expect(a).toEqual(b);
  });
  test('levellar o‘zgarmaydi; avto level yangi narx qoidasidan chiqadi', async () => {
    for (const [id, b] of before.decor) expect(after.decor.get(id)!.min_level, id).toBe(b.min_level);
    expect(await sql('select id from decor_catalog where level_auto and min_level <> private.auto_level(price_coins, id, spots)')).toEqual([]);
  });
});

describe('49: Stars va so‘m narxlari yarmi', () => {
  test('tanga paketlari: tanga soni o‘sha, 5 000 → 25 ⭐, 12 000 → 50 ⭐, 28 000 → 100 ⭐; so‘m yarmi', () => {
    expect(after.premium.packs.map((p) => [p.coins, p.bonus, p.stars])).toEqual(before.premium.packs.map((p) => [p.coins, p.bonus, halfStars(p.stars!)]));
    expect(after.premium.packs.map((p) => [p.coins! + p.bonus!, p.stars])).toEqual([[5000, 25], [12000, 50], [28000, 100]]);
    expect(after.premium.packs.map((p) => p.uzs)).toEqual(before.premium.packs.map((p) => halfPrice(p.uzs!)));
  });
  test('Palma villalari 150/100 → 75/50 ⭐; kottejlar yarmi', () => {
    expect(after.premium.villas.map((v) => [v.id, v.stars])).toEqual(before.premium.villas.map((v) => [v.id, halfStars(v.stars)]));
    expect(new Set(after.premium.villas.map((v) => v.stars))).toEqual(new Set([75, 50]));
    expect(after.premium.designs.map((d) => d.stars)).toEqual(before.premium.designs.map((d) => halfStars(d.stars)));
    expect(after.premium.designs.map((d) => d.stars)).toEqual([75, 75, 50]);
  });
  test('premium bezaklar: ⭐ yarmi, price_uzs = ⭐ × 200 (30–60 ⭐)', () => {
    const pb = [...after.decor.values()].filter((r) => r.is_premium);
    expect(pb.length).toBe(7);
    for (const a of pb) {
      const b = before.decor.get(a.id as string)!;
      expect(Number(a.price_uzs) / 200, a.id as string).toBe(halfStars(Number(b.price_uzs) / 200));
    }
    expect(pb.map((r) => Number(r.price_uzs) / 200).sort((x, y) => x - y)).toEqual([30, 35, 40, 45, 50, 55, 60]);
  });
  test('so‘mdagi narxlar (premium uy, tur qo‘shimchasi, salyut, eski narxlar, nik joylari, oddiy bezak) yarmi', () => {
    const half = (o: Obj): Obj => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v > 0 ? halfPrice(v) : v]));
    expect(after.premium.house).toEqual(half(before.premium.house));
    expect(after.premium.typeAdd).toEqual(half(before.premium.typeAdd));
    expect([before.premium.salute.uzs, after.premium.salute.uzs]).toEqual([10000, 5000]);
    for (const k of ['base', 'label', 'tierUp', 'commerce']) expect(after.prices[k], k).toEqual(half(before.prices[k] as Obj));
    expect([after.prices.expansion, after.prices.streetName]).toEqual([halfPrice(Number(before.prices.expansion)), halfPrice(Number(before.prices.streetName))]);
    expect(after.nick.map((r) => r.price_uzs)).toEqual(before.nick.map((r) => (Number(r.price_uzs) > 0 ? halfPrice(Number(r.price_uzs)) : r.price_uzs)));
    for (const [id, b] of before.decor) if (!b.is_premium && Number(b.price_uzs) > 0) expect(after.decor.get(id)!.price_uzs, id).toBe(halfPrice(Number(b.price_uzs)));
    expect(after.premium.starsRate).toBe(before.premium.starsRate);
  });
  test('starsMin 50 → 25 (baza, sayt va bot bir xil)', () => {
    expect([before.premium.starsMin, after.premium.starsMin]).toEqual([50, 25]);
    expect(STARS_MIN).toBe(25);
  });
});

describe('49: bot hisob-fakturasi = saytdagi narx', () => {
  let n = 0;
  beforeAll(async () => {
    await sql("update settings set value = 'true' where key in ('payments_enabled', 'payments_stars', 'palma_villas_open')");
  });
  /** Har buyurtma — yangi odam (kutilayotgan buyurtmalar chegarasi 3 ta). */
  const order = async (kind: string, payload: Row): Promise<Row> => {
    const tg = 949_000 + ++n;
    await svc('svc_profile_create', { p_user: randomUUID(), p_login: `narx49_${n}`, p_ref: null, p_telegram: tg, p_instagram: `narx_49_${n}` });
    return svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: kind, p_payload: payload });
  };

  test('premium bezak: sayt (katalog so‘mi → ⭐) va bot bir xil; 30–35 ⭐ lilar ham Stars bilan sotiladi', async () => {
    const catalog = await svc<Row[]>('api_catalog');
    for (const id of ['pb_vertolyot', 'pb_prozhektor']) {
      const site = starsFromUzs(Number(catalog.find((c) => c.id === id)!.uzs), after.premium.starsRate);
      expect(site).toBeGreaterThanOrEqual(STARS_MIN);
      expect((await order('decor', { id })).stars, id).toBe(site);
    }
  });
  test('tanga paketi, salyut, kottej, Palma villa: bot summasi = sayt ko‘rsatadigani', async () => {
    expect((await order('coins', { pack: 1 })).stars).toBe(after.premium.packs[0]!.stars);
    expect((await order('salute', { text: 'Salom' })).stars).toBe(saluteStars({ salute: after.premium.salute, starsRate: after.premium.starsRate }));
    expect(saluteStars({ salute: after.premium.salute, starsRate: after.premium.starsRate })).toBe(25);
    const shale = after.premium.designs.find((d) => d.id === 'p_shale')!;
    expect((await sql(`select private.stars_price('plot', '{"design":"p_shale"}'::jsonb, 0) v`))[0]!.v).toBe(designStars(shale as never));
    const villa = await order('villa', { plot: PALMA_PLOTS[3]!.id, design: 'V01' });
    expect(villa.stars).toBe(villaStars(after.premium.villas, 'V01'));
    expect(villa.stars).toBe(75);
  });
});
