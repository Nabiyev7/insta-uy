/** 36-qadam: binolar auksioni — lotlar, so'rov (Telegram + uy), 15 ta so'rov → admin, auksion, stavka (Stars), oshirilsa qaytarish, cho'zish, eslatma, g'olib, nom/Instagram. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const flag = (key: string, v: unknown): Promise<Row[]> => sql('update settings set value = $2 where key = $1', [key, JSON.stringify(v)]);
interface User { readonly uid: string; readonly tg: number }
/** Telegram bilan, bepul uyi bor foydalanuvchi. */
const user = async (hasHouse = true): Promise<User> => {
  const uid = randomUUID();
  const tg = 983_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `auk${n}`, p_ref: null, p_telegram: tg, p_instagram: `auk_${n}` });
  if (hasHouse) {
    const plot = (await sql("select id from plots p where type = 'hovli' and district_id in (select id from districts where is_open) and not exists (select 1 from plot_state s where s.plot_id = p.id) order by id limit 1"))[0]!.id;
    await as(uid, 'my_claim', { p_plot: plot });
  }
  return { uid, tg };
};
const pay = (order: string, stars: number): Promise<Row> => svc<Row>('svc_payment', { p_provider: 'stars', p_external: `auk${++n}`, p_amount: stars, p_order: order });
/** Bot orqali stavka: buyurtma → (pre_checkout) → to'lov. */
const bid = async (u: User, auction: number, stars: number): Promise<Row> => {
  const o = await svc<Row>('svc_stars_order', { p_telegram: u.tg, p_kind: 'bid', p_payload: { auction, stars } });
  expect(await svc('svc_stars_check', { p_order: o.id, p_telegram: u.tg, p_stars: stars })).toBe(true);
  await pay(o.id as string, stars);
  return o;
};
const lot = async (id: string): Promise<Row> => ((await svc<Row[]>('api_lots')).find((l) => l.id === id) ?? {}) as Row;
let admin: User;

beforeAll(async () => {
  db = await openDb();
  await sql('update districts set is_open = true');
  for (const k of ['payments_enabled', 'payments_stars', 'free_claim_enabled']) await flag(k, true);
  admin = await user();
  await sql("update profiles set role = 'admin' where user_id = $1", [admin.uid]);
  await sql('insert into private.owner (telegram_id) select $1 where not exists (select 1 from private.owner)', [admin.tg]).catch(() => undefined);
  await sql('update private.owner set telegram_id = $1', [admin.tg]).catch(() => undefined);
});

describe('lotlar', () => {
  test('jamoat binolari, 8 mahalla markazi (maktab, kafe, do‘kon), do‘kon va ofislar; davlat binolari sotilmaydi', async () => {
    const rows = await sql('select grp, count(*)::int as n from lots group by grp order by grp');
    expect(Object.fromEntries(rows.map((r) => [r.grp, r.n]))).toMatchObject({ state: 4 });
    expect((await sql("select count(*)::int as n from lots where kind = 'markaz'"))[0]!.n).toBe(24);
    expect((await sql("select id from lots where id in ('kasalxona', 'M1_maktab', 'B001')")).length).toBe(3);
    expect(await svc('api_lots')).toEqual([]); // sukut: hech biri sotuvda emas
    await expect(as(admin.uid, 'admin_lot_set', { p_id: 'hokimiyat', p_for_sale: true })).rejects.toThrow('not_for_sale');
    // Biznes markazi (ofislar) — keyin qayta loyihalanadi, hozir sotilmaydi.
    const ofis = (await sql("select id from lots where grp = 'business' limit 1"))[0]!.id;
    await expect(as(admin.uid, 'admin_lot_set', { p_id: ofis, p_for_sale: true })).rejects.toThrow('not_for_sale');
    const plain = await user();
    await expect(as(plain.uid, 'admin_lots')).rejects.toThrow();
  });
});

describe('so‘rov → auksion → g‘olib', () => {
  test('to‘liq oqim', async () => {
    await sql("update settings set value = jsonb_set(value, '{requests}', '3') where key = 'auction'");
    await as(admin.uid, 'admin_lot_set', { p_id: 'M1_maktab', p_for_sale: true });
    const [a, b, c] = [await user(), await user(), await user()];
    const noHouse = await user(false);
    await expect(as(noHouse.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: true })).rejects.toThrow('trade_needs_house');

    // So'rovlar: N/3, bekor qilish, chegarada adminga bitta xabar.
    expect(await as(a.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: true })).toMatchObject({ requests: 1, need: 3, mine: true });
    await svc('svc_lot_request', { p_telegram: b.tg, p_lot: 'M1_maktab', p_on: true });
    expect(await as(b.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: false })).toMatchObject({ requests: 1, mine: false });
    await as(b.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: true });
    await as(c.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: true });
    expect(await sql("select count(*)::int as n from notifications where kind = 'lot_ready' and user_id = $1", [admin.uid])).toEqual([{ n: 1 }]);
    expect(await lot('M1_maktab')).toMatchObject({ requests: 3, forSale: true, auction: null });

    // Admin narx kiritadi → auksion; so'rov qoldirganlarga xabar va kanal posti.
    const auction = Number((await as<Row>(admin.uid, 'admin_auction_start', { p_lot: 'M1_maktab', p_stars: 100 })).id);
    expect(await sql("select count(*)::int as n from notifications where kind = 'auction_open'")).toEqual([{ n: 3 }]);
    expect(await sql("select count(*)::int as n from channel_posts where kind = 'auction_open'")).toEqual([{ n: 1 }]);

    // Stavka: boshlang'ichdan kam — yo'q; 100 — yetakchi; o'zi oshira olmaydi; qadam 10.
    await expect(svc('svc_stars_order', { p_telegram: a.tg, p_kind: 'bid', p_payload: { auction, stars: 90 } })).rejects.toThrow('bid_low');
    const first = await bid(a, auction, 100);
    expect(first).toMatchObject({ stars: 100, title: 'Stavka: Maktab (1-mahalla markazi)' });
    await expect(svc('svc_stars_order', { p_telegram: a.tg, p_kind: 'bid', p_payload: { auction, stars: 120 } })).rejects.toThrow('already_leading');
    await expect(svc('svc_stars_order', { p_telegram: b.tg, p_kind: 'bid', p_payload: { auction, stars: 105 } })).rejects.toThrow('bid_low');

    // Ikki kishi bir vaqtda buyurtma ochdi: biri to'ladi → ikkinchisi pre_checkout'da rad etiladi.
    const late = await svc<Row>('svc_stars_order', { p_telegram: c.tg, p_kind: 'bid', p_payload: { auction, stars: 110 } });
    await bid(b, auction, 110);
    expect(await svc('svc_stars_check', { p_order: late.id, p_telegram: c.tg, p_stars: 110 })).toBe(false);
    // Oshirib yuborilgan a — pul qaytarish navbatida, xabar oldi.
    const refunds = await svc<Row[]>('svc_auction_refunds');
    expect(refunds.map((r) => [r.telegram, r.stars])).toEqual([[a.tg, 100]]);
    const nickOf = async (u: User): Promise<string> => (await sql('select instagram from profiles where user_id = $1', [u.uid]))[0]!.instagram as string;
    expect(await sql("select data from notifications where kind = 'outbid' and user_id = $1", [a.uid])).toEqual([{ data: expect.objectContaining({ nick: await nickOf(b), stars: 110, min: 120 }) }]);
    await svc('svc_auction_refunded', { p_bid: refunds[0]!.bid });
    expect(await svc<Row[]>('svc_auction_refunds')).toEqual([]);
    expect((await sql('select status from orders where id = $1', [first.id]))[0]!.status).toBe('refunded');

    // Kech qolgan to'lov (pre_checkout o'tib ketgan holat) — qabul qilinmaydi, qaytariladi.
    expect(await pay(late.id as string, 110)).toMatchObject({ result: 'paid' });
    expect((await svc<Row[]>('svc_auction_refunds')).map((r) => r.stars)).toEqual([110]);
    await svc('svc_auction_refunded', { p_bid: (await svc<Row[]>('svc_auction_refunds'))[0]!.bid });

    // Oxirgi 5 daqiqada stavka — muddat +5 daqiqa.
    await sql("update auctions set ends_at = now() + interval '2 minutes' where id = $1", [auction]);
    await bid(c, auction, 130);
    const ends = new Date((await sql('select ends_at from auctions where id = $1', [auction]))[0]!.ends_at as string).getTime();
    expect(ends - Date.now()).toBeGreaterThan(6 * 60_000);
    // 1 soat qolganda eslatma (bir marta).
    expect(await svc('svc_auction_tick')).toMatchObject({ reminded: 1 });
    expect(await svc('svc_auction_tick')).toMatchObject({ reminded: 0 });
    // Tugadi: g'olib c, bino unga; qolganlarga natija; kanal posti.
    await sql("update auctions set ends_at = now() - interval '1 second' where id = $1", [auction]);
    expect(await svc('svc_auction_tick')).toMatchObject({ closed: 1 });
    expect(await lot('M1_maktab')).toMatchObject({ owner: await nickOf(c), wonStars: 130, forSale: false });
    expect(await sql("select kind from notifications where kind in ('auction_won', 'auction_result') and user_id = $1", [c.uid])).toEqual([{ kind: 'auction_won' }]);
    expect((await sql("select count(*)::int as n from notifications where kind = 'auction_result'"))[0]!.n).toBeGreaterThanOrEqual(2);
    expect(await sql("select count(*)::int as n from channel_posts where kind = 'auction_won'")).toEqual([{ n: 1 }]);
    expect((await svc<Row[]>('api_lot_bids', { p_lot: 'M1_maktab' })).map((x) => x.stars)).toEqual([130, 110, 110, 100]);

    // G'olib: nom (so'z filtri) va Instagram (faqat instagram.com); boshqa odam o'zgartira olmaydi.
    expect(await as(c.uid, 'my_lot_edit', { p_lot: 'M1_maktab', p_title: 'Azizbek maktabi', p_instagram: 'https://www.instagram.com/azizbek_uz/' })).toEqual({ title: 'Azizbek maktabi', instagram: 'https://instagram.com/azizbek_uz' });
    await expect(as(c.uid, 'my_lot_edit', { p_lot: 'M1_maktab', p_title: 'x', p_instagram: 'https://evil.com/x' })).rejects.toThrow('bad_link');
    await expect(as(a.uid, 'my_lot_edit', { p_lot: 'M1_maktab', p_title: 'Mening', p_instagram: '' })).rejects.toThrow('not_owner');
    await expect(as(a.uid, 'my_lot_request', { p_lot: 'M1_maktab', p_on: true })).rejects.toThrow('not_for_sale');
  });

  test('stavkasiz tugasa — sotilmaydi (adminga xabar); bekor qilinsa — stavka qaytadi', async () => {
    await as(admin.uid, 'admin_lot_set', { p_id: 'M2_kafe', p_for_sale: true });
    const auction = Number((await as<Row>(admin.uid, 'admin_auction_start', { p_lot: 'M2_kafe', p_stars: 50, p_hours: 2 })).id);
    await expect(as(admin.uid, 'admin_auction_start', { p_lot: 'M2_kafe', p_stars: 50 })).rejects.toThrow('already_open');
    await sql("update auctions set ends_at = now() - interval '1 second' where id = $1", [auction]);
    await svc('svc_auction_tick');
    expect((await sql('select status from auctions where id = $1', [auction]))[0]!.status).toBe('unsold');
    expect((await sql("select count(*)::int as n from notifications where kind = 'auction_unsold'"))[0]!.n).toBe(1);

    const again = Number((await as<Row>(admin.uid, 'admin_auction_start', { p_lot: 'M2_kafe', p_stars: 40 })).id);
    const u = await user();
    await bid(u, again, 40);
    await as(admin.uid, 'admin_auction_cancel', { p_auction: again });
    expect((await svc<Row[]>('svc_auction_refunds')).filter((r) => r.telegram === u.tg).map((r) => r.stars)).toEqual([40]);
    await expect(svc('svc_stars_order', { p_telegram: u.tg, p_kind: 'bid', p_payload: { auction: again, stars: 60 } })).rejects.toThrow('auction_closed');
  });

  test('bot: egasi /auksion bilan ochadi; boshqalar — yo‘q; lot kartasi', async () => {
    await as(admin.uid, 'admin_lot_set', { p_id: 'B001', p_for_sale: true });
    const u = await user();
    await svc('svc_lot_request', { p_telegram: u.tg, p_lot: 'B001', p_on: true });
    expect(await svc('svc_lot', { p_telegram: u.tg, p_lot: 'B001' })).toMatchObject({ id: 'B001', requests: 1, mine: true, leading: false });
    await expect(svc('svc_auction_start', { p_telegram: u.tg, p_lot: 'B001', p_stars: 100 })).rejects.toThrow('forbidden');
    const a = await svc<Row>('svc_auction_start', { p_telegram: admin.tg, p_lot: 'B001', p_stars: 100 });
    expect(a).toMatchObject({ lot_id: 'B001', status: 'open', step: 10 });
  });
});

describe('sayt bilan mos', () => {
  test('bazadagi har lot saytda joyiga ega (bosish, yorliq)', async () => {
    const { readFileSync } = await import('node:fs');
    const { decodePlan } = await import('../../packages/shared/src/index.ts');
    const { lotSpots } = await import('../../apps/web/src/logic/lots.ts');
    const plan = decodePlan(JSON.parse(readFileSync(new URL('../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')));
    const spots = lotSpots(plan);
    const ids = (await sql('select id from lots')).map((r) => r.id as string);
    expect(ids.filter((id) => !spots.has(id))).toEqual([]);
    expect(ids.length).toBe(spots.size);
  });
});
