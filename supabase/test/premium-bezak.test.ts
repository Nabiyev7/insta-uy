/** 31-qadam: 7 ta premium bezak — Stars narxi (60–120), tangaga yo'q, joylash (katta nuqta, tom, joy yetmasligi), dizaynli uyda neon, kuniga 1 mushak. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { PDECOR, PDECOR_MAX_STARS, PDECOR_MIN_STARS } from '../../packages/shared/src/premiumDecor.ts';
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
  const tg = 982_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `pbezak${n}`, p_ref: null, p_telegram: tg, p_instagram: `pbezak_${n}` });
  return { uid, tg };
};
const freePlot = async (type: string): Promise<string> =>
  (await sql('select id from plots p where type = $1 and district_id in (select id from districts where is_open) and not exists (select 1 from plot_state s where s.plot_id = p.id) and not exists (select 1 from plots_removed r where r.plot_id = p.id) order by id limit 1', [type]))[0]!.id as string;
const pay = (order: string, stars: number): Promise<Row> => svc<Row>('svc_payment', { p_provider: 'stars', p_external: `pb${++n}`, p_amount: stars, p_order: order });
/** Bot orqali premium bezak sotib olish. */
const buyDecor = async (tg: number, id: string): Promise<Row> => {
  const o = await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'decor', p_payload: { id } });
  await pay(o.id as string, o.stars as number);
  return o;
};
/** Bepul 1-level hovli. */
const hovli = async (uid: string): Promise<string> => {
  const plot = await freePlot('hovli');
  await as(uid, 'my_claim', { p_plot: plot });
  return plot;
};
const villa = async (tg: number, design?: string): Promise<string> => {
  const plot = await freePlot('villa');
  const o = await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'plot', p_payload: design ? { plot, design } : { plot } });
  await pay(o.id as string, o.stars as number);
  return plot;
};

beforeAll(async () => {
  db = await openDb();
  await sql("update districts set is_open = true where id in (select district_id from plots where type in ('villa', 'hovli'))");
  for (const k of ['payments_enabled', 'payments_stars', 'free_claim_enabled', 'premium_designs_enabled', 'premium_house_enabled']) await flag(k, true);
});

describe('katalog va narx', () => {
  test('7 ta bezak: premium, Stars narxi aniq (60–120 ⭐), kod bilan bir xil', async () => {
    const rows = await sql("select id, is_premium, spots, min_level from decor_catalog where id like 'pb\\_%' order by sort");
    expect(rows.map((r) => r.id)).toEqual(PDECOR.map((d) => d.id));
    expect(rows.every((r) => r.is_premium === true)).toBe(true);
    const { tg } = await user();
    for (const d of PDECOR) {
      expect(d.stars).toBeGreaterThanOrEqual(PDECOR_MIN_STARS);
      expect(d.stars).toBeLessThanOrEqual(PDECOR_MAX_STARS);
      const o = await svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'decor', p_payload: { id: d.id } });
      expect(o, d.id).toMatchObject({ stars: d.stars, title: d.uz });
      await sql("update orders set status = 'cancelled' where id = $1", [o.id]);
    }
  });

  test('tangaga sotilmaydi', async () => {
    const { uid } = await user();
    await flag('coins_enabled', true);
    await expect(as(uid, 'my_buy_decor_coins', { p_id: 'pb_shar' })).rejects.toThrow('not_for_sale');
  });
});

describe('joylash', () => {
  test('1-level hovli: katta nuqtaga shar, tomga neon (pulga olingani level so‘ramaydi)', async () => {
    const { uid, tg } = await user();
    const plot = await hovli(uid);
    await buyDecor(tg, 'pb_shar');
    await buyDecor(tg, 'pb_neon');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: 'pb_shar', roof: 'pb_neon' } });
    expect((await sql('select places from plot_state where plot_id = $1', [plot]))[0]!.places).toEqual({ old_hovli_chap: 'pb_shar', roof: 'pb_neon' });
    await expect(as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_ong: 'pb_shar' } })).rejects.toThrow('wrong_spot');
  });

  test('vertolyot va kino kichik hovliga sig‘maydi, villaga sig‘adi', async () => {
    const { uid, tg } = await user();
    const small = await hovli(uid);
    await buyDecor(tg, 'pb_vertolyot');
    await expect(as(uid, 'my_place_decor', { p_plot: small, p_places: { old_hovli_chap: 'pb_vertolyot' } })).rejects.toThrow('no_room');
    const big = await villa(tg);
    await as(uid, 'my_place_decor', { p_plot: big, p_places: { old_hovli_chap: 'pb_vertolyot' } });
  });

  test('olinmagan bezak qo‘yilmaydi; bir uyga bittadan (katta nuqta bitta)', async () => {
    const { uid, tg } = await user();
    const plot = await hovli(uid);
    await expect(as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: 'pb_raqs' } })).rejects.toThrow();
    await buyDecor(tg, 'pb_raqs');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: 'pb_raqs' } });
    expect((await sql("select count(*)::int as n from decor_anchors where kind = 'left'"))[0]!.n).toBe(1);
  });

  test('dizaynli uy: tomga faqat neon', async () => {
    const { uid, tg } = await user();
    const plot = await villa(tg, 'p_villa');
    await buyDecor(tg, 'pb_neon');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: { roof: 'pb_neon' } });
    await buyDecor(tg, 'pb_shar');
    await expect(as(uid, 'my_place_decor', { p_plot: plot, p_places: { roof: 'pb_neon', old_hovli_chap: 'pb_shar' } })).rejects.toThrow('wrong_spot');
  });
});

describe('mushakbozlik', () => {
  test('kuniga 1 marta, faqat mushagi borga; jonli server tekshiradi', async () => {
    const { uid, tg } = await user();
    const plot = await hovli(uid);
    await expect(as(uid, 'my_fireworks', { p_plot: plot })).rejects.toThrow('not_owned');
    await buyDecor(tg, 'pb_mushak');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: 'pb_mushak' } });
    expect(await svc('svc_fireworks_recent', { p_plot: plot })).toBe(false);
    await as(uid, 'my_fireworks', { p_plot: plot });
    expect(await svc('svc_fireworks_recent', { p_plot: plot })).toBe(true);
    await expect(as(uid, 'my_fireworks', { p_plot: plot })).rejects.toThrow('fireworks_today');
    const other = await user();
    await expect(as(other.uid, 'my_fireworks', { p_plot: plot })).rejects.toThrow('not_owner');
    await expect(as(uid, 'svc_fireworks_recent', { p_plot: plot })).rejects.toThrow();
  });
});

describe('tozalash', () => {
  test('foydalanuvchi o‘chirilsa — mushak yozuvi ham o‘chadi (FK xatosi yo‘q)', async () => {
    const { uid, tg } = await user();
    const plot = await hovli(uid);
    await buyDecor(tg, 'pb_mushak');
    await as(uid, 'my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: 'pb_mushak' } });
    await as(uid, 'my_fireworks', { p_plot: plot });
    const fk = await sql("select confdeltype from pg_constraint where conrelid = 'public.fireworks'::regclass and contype = 'f' and conkey = array[(select attnum from pg_attribute where attrelid = 'public.fireworks'::regclass and attname = 'user_id')]::smallint[]");
    expect(fk[0]!.confdeltype).toBe('c');
  });
});
