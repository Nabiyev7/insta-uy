/** 30-qadam: dizaynli premium uylar (villa, shale, saroy) — narx, limit, bir uchastkaga ikki xarid, uy turi, level/bezak cheklovi, reyting, admin. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const flag = (key: string, v: unknown): Promise<Row[]> => sql('update settings set value = $2 where key = $1', [key, JSON.stringify(v)]);
const user = async (): Promise<{ uid: string; tg: number }> => {
  const uid = randomUUID();
  const tg = 981_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `dizayn${n}`, p_ref: null, p_telegram: tg, p_instagram: `dizayn_${n}` });
  return { uid, tg };
};
const freePlot = async (type: string): Promise<string> =>
  (await sql('select id from plots p where type = $1 and district_id in (select id from districts where is_open) and not exists (select 1 from plot_state s where s.plot_id = p.id) and not exists (select 1 from plots_removed r where r.plot_id = p.id) order by id limit 1', [type]))[0]!.id as string;
const pay = (order: string, stars: number): Promise<Row> => svc<Row>('svc_payment', { p_provider: 'stars', p_external: `d${++n}`, p_amount: stars, p_order: order });
const DESIGNS = [
  { id: 'p_villa', uz: 'Zamonaviy kottej', ru: 'Современный коттедж', stars: 150, enabled: true, limit: null, bonusCoins: 0, discountPct: 0, discountUntil: null },
  { id: 'p_shale', uz: 'Tog‘ kotteji', ru: 'Горный коттедж', stars: 150, enabled: true, limit: null, bonusCoins: 0, discountPct: 0, discountUntil: null },
  { id: 'p_saroy', uz: 'Ichki hovlili kottej', ru: 'Коттедж с внутренним двором', stars: 100, enabled: true, limit: null, bonusCoins: 0, discountPct: 0, discountUntil: null },
];
const setDesign = (id: string, patch: Row): Promise<Row[]> =>
  sql("update settings set value = jsonb_set(value, '{designs}', (select jsonb_agg(case when d ->> 'id' = $1 then d || $2::jsonb else d end) from jsonb_array_elements(value -> 'designs') d)) where key = 'premium'", [id, JSON.stringify(patch)]);
/** Bot: Stars buyurtmasi → to'lov. */
const buy = async (tg: number, plot: string, design: string): Promise<Row> => {
  const o = await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: { plot, design } });
  await pay(o.id as string, o.stars as number);
  return o;
};

beforeAll(async () => {
  db = await openDb();
  // Villa uchastkalari bor tuman ochiq bo'lsin.
  await sql("update districts set is_open = true where id in (select district_id from plots where type = 'villa')");
  await flag('payments_enabled', true);
  await flag('payments_stars', true);
});
beforeEach(async () => {
  await sql("update settings set value = jsonb_set(value, '{designs}', $1::jsonb) where key = 'premium'", [JSON.stringify(DESIGNS)]);
  await flag('premium_designs_enabled', true);
});

describe('sozlamalar', () => {
  test('sukut: 3 dizayn (+50: 5 qavatli uy, o‘chiq), narxlar (49: yarmi) 75/75/50 ⭐, umumiy bayroq o‘chiq', async () => {
    const fresh = await openDb();
    const premium = (await fresh.query<Row>("select value from settings where key = 'premium'")).rows[0]!.value as { designs: Row[] };
    expect(premium.designs.map((d) => [d.id, d.stars, d.enabled, d.limit, d.bonusCoins, d.discountPct])).toEqual([
      ['p_villa', 75, true, null, 0, 0], ['p_shale', 75, true, null, 0, 0], ['p_saroy', 50, true, null, 0, 0], ['p_uy5', 150, false, null, 0, 0]]);
    expect((await fresh.query<Row>("select value from settings where key = 'premium_designs_enabled'")).rows[0]!.value).toBe(false);
  });

  test('bayroq o‘chiq: oddiy foydalanuvchiga sotilmaydi', async () => {
    await flag('premium_designs_enabled', false);
    const { tg } = await user();
    await expect(svc('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_villa' } })).rejects.toThrow('not_for_sale');
  });
});

describe('xarid', () => {
  test('Stars: narx, sarlavha, to‘lovdan keyin uy darhol — dizayn va "Premium" (tier 5)', async () => {
    const { uid, tg } = await user();
    const plot = await freePlot('villa');
    expect(await as(uid, 'my_quote', { p_kind: 'plot', p_payload: { plot, design: 'p_shale' } })).toBe(150 * 200);
    const o = await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: { plot, design: 'p_shale' } });
    expect(o).toMatchObject({ stars: 150, title: 'Tog‘ kotteji' });
    expect(await svc('svc_stars_check', { p_order: o.id, p_telegram: tg, p_stars: 150 })).toBe(true);
    expect(await pay(o.id as string, 150)).toMatchObject({ result: 'paid' });
    expect(await sql('select owner, status, tier, design from plot_state where plot_id = $1', [plot])).toEqual([{ owner: uid, status: 'owned', tier: 5, design: 'p_shale' }]);
    const row = ((await svc<Row[][]>('api_city')) as unknown as unknown[][]).find((r) => r[0] === plot);
    expect(row?.[14]).toBe('p_shale');
  });

  test('saroy 100 ⭐; uy turi: faqat villa uchastkasi', async () => {
    const { uid, tg } = await user();
    expect((await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_saroy' } })).stars).toBe(100);
    await expect(as(uid, 'my_quote', { p_kind: 'plot', p_payload: { plot: await freePlot('hovli'), design: 'p_villa' } })).rejects.toThrow('wrong_type');
    await expect(as(uid, 'my_quote', { p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_yoq' } })).rejects.toThrow('not_for_sale');
  });

  test('bir uchastkani ikki kishi bir vaqtda ololmaydi', async () => {
    const a = await user();
    const b = await user();
    const plot = await freePlot('villa');
    const o = await svc<Row>('svc_stars_order', { p_telegram: a.tg, p_kind: 'plot', p_payload: { plot, design: 'p_villa' } });
    await expect(svc('svc_stars_order', { p_telegram: b.tg, p_kind: 'plot', p_payload: { plot, design: 'p_saroy' } })).rejects.toThrow();
    await pay(o.id as string, 150);
    await expect(svc('svc_stars_order', { p_telegram: b.tg, p_kind: 'plot', p_payload: { plot, design: 'p_saroy' } })).rejects.toThrow();
  });

  test('o‘chirilgan dizayn sotilmaydi; limit: sotilgan + kutilayotgan', async () => {
    const { tg } = await user();
    await setDesign('p_villa', { enabled: false });
    await expect(svc('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_villa' } })).rejects.toThrow('not_for_sale');
    const taken = Number((await sql("select private.design_taken('p_saroy') as n"))[0]!.n);
    await setDesign('p_saroy', { limit: taken + 1 });
    const first = await user();
    await svc('svc_stars_order', { p_telegram: first.tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_saroy' } }); // kutilmoqda — joy band
    const second = await user();
    await expect(svc('svc_stars_order', { p_telegram: second.tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_saroy' } })).rejects.toThrow('sold_out');
  });

  test('chegirma va bonus tanga (sukutda o‘chiq, adminda yoqiladi)', async () => {
    const { uid, tg } = await user();
    await setDesign('p_villa', { discountPct: 20, bonusCoins: 500 });
    const before = Number((await sql('select coins from profiles where user_id = $1', [uid]))[0]!.coins);
    expect((await buy(tg, await freePlot('villa'), 'p_villa')).stars).toBe(120);
    expect(Number((await sql('select coins from profiles where user_id = $1', [uid]))[0]!.coins)).toBe(before + 500);
    await setDesign('p_villa', { discountUntil: '2020-01-01T00:00:00Z' });
    const other = await user();
    expect((await svc<Row>('svc_stars_order', { p_telegram: other.tg, p_kind: 'plot', p_payload: { plot: await freePlot('villa'), design: 'p_villa' } })).stars).toBe(150);
  });
});

describe('dizaynli uy cheklovlari', () => {
  test('level oshirilmaydi (tanga ham, pul ham); bezak faqat panjara/darvoza/lavhaga', async () => {
    const { uid, tg } = await user();
    const plot = await freePlot('villa');
    await buy(tg, plot, 'p_villa');
    await flag('coins_enabled', true);
    await expect(as(uid, 'my_tier_coins', { p_plot: plot })).rejects.toThrow('premium_design');
    await expect(as(uid, 'my_quote', { p_kind: 'tier', p_payload: { plot, tier: 6 } })).rejects.toThrow();
    await expect(as(uid, 'my_place_decor', { p_plot: plot, p_places: { garaj_oldi: 'avto_sedan' } })).rejects.toThrow('wrong_spot');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: {} });
  });

  test('reyting "Hashamatli": dizaynli uy qo‘shimcha ball oladi (premium.designScore)', async () => {
    const { tg } = await user();
    const plot = await freePlot('villa');
    await buy(tg, plot, 'p_saroy');
    const score = Number((await sql('select score from private.rank_houses() where plot = $1', [plot]))[0]!.score);
    expect(score).toBeGreaterThanOrEqual(5 * 50 + 300);
  });
});

describe('admin', () => {
  test('sozlama tekshiruvi va sotilganlar soni', async () => {
    const { uid, tg } = await user();
    await sql("update profiles set role = 'admin' where user_id = $1", [uid]);
    await buy(tg, await freePlot('villa'), 'p_villa');
    const premium = (await sql("select value from settings where key = 'premium'"))[0]!.value as Row;
    const bad = (patch: Row): Row => ({ ...premium, designs: DESIGNS.map((d) => (d.id === 'p_villa' ? { ...d, ...patch } : d)) });
    for (const patch of [{ stars: 0 }, { stars: 'ko‘p' }, { limit: -1 }, { discountPct: 120 }, { discountPct: 95 }, { id: 'p_boshqa' }, { enabled: 'ha' }]) {
      await expect(as(uid, 'admin_setting', { p_key: 'premium', p_value: bad(patch) })).rejects.toThrow('bad_format');
    }
    await as(uid, 'admin_setting', { p_key: 'premium', p_value: bad({ stars: 200, limit: 10 }) });
    const counts = await as<Row[]>(uid, 'admin_premium_designs');
    expect(counts.find((c) => c.id === 'p_villa')!.sold).toBeGreaterThanOrEqual(1);
    const plain = await user();
    await expect(as(plain.uid, 'admin_premium_designs')).rejects.toThrow('forbidden');
  });
});
