/** 42-qadam: premium uylar — 3 tasi "kottej" (bazada ham, ID o'zgarmaydi); kottej Palmaga, villa shaharga qo'yilmaydi (`wrong_type`). */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { PALMA_PLOTS } from '../../packages/shared/src/index.ts';
import { DESIGNS, designById } from '../../packages/shared/src/premium.ts';
import { invoiceText } from '../../server/src/shop.ts';

let db: PGlite;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = (uid: string, fn: string, args: Row = {}): Promise<unknown> => rpc(db, 'authenticated', uid, fn, args);
const NAMES = [['p_villa', 'Zamonaviy kottej', 'Современный коттедж', 75], ['p_shale', 'Tog‘ kotteji', 'Горный коттедж', 75], ['p_saroy', 'Ichki hovlili kottej', 'Коттедж с внутренним двором', 50],
  ['p_uy5', 'Pog‘onali villa — 5 qavat', 'Террасная вилла — 5 этажей', 150]]; // 49: narxlar yarmi; 50: 5 qavatli uy (sotilmaydi, faqat sovg'a)

let admin = '';
beforeAll(async () => {
  db = await openDb();
  admin = randomUUID();
  await rpc(db, 'service_role', null, 'svc_profile_create', { p_user: admin, p_login: 'nomlar42', p_ref: null, p_telegram: 994_201, p_instagram: 'nomlar_42' });
  await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
  await sql('delete from private.owner');
  await sql('insert into private.owner (telegram_id) values (994201)');
  await sql("update settings set value = 'true' where key in ('premium_designs_enabled', 'palma_villas_open')");
  await sql("update districts set is_open = true where id in (select district_id from plots where type = 'villa')");
});

describe('kottej nomlari', () => {
  test('sayt va baza: 3 ta kottej va 5 qavatli uy, narxlar va ID o‘zgarmagan', async () => {
    expect(DESIGNS.map((d) => [d.id, d.uz, d.ru, d.stars])).toEqual(NAMES);
    const raw = (await sql("select value from settings where key = 'premium'"))[0]?.value;
    const designs = (raw as { designs: Row[] }).designs;
    expect(designs.map((d) => [d.id, d.uz, d.ru, d.stars])).toEqual(NAMES);
    // 50-qadam: 5 qavatli uy nomi topshiriqda berilgan ("Pog‘onali villa").
    for (const d of DESIGNS.filter((x) => x.id !== 'p_uy5')) expect(`${d.uz} ${d.ru}`).not.toMatch(/villa|вилл|shale|шале|saroy|дворец/i);
  });

  test('bot to‘lov xabari: kottejda "📍 qayerga quriladi", boshqa tovarda yo‘q', () => {
    const villa = designById('p_villa')!;
    const p = { kind: 'plot', payload: { plot: 'A001', design: villa.id } };
    expect(invoiceText('uz', villa.uz, p)).toContain('📍 Shahardagi katta hovli uchastkalariga (30×42 m) quriladi');
    expect(invoiceText('ru', villa.ru, p)).toContain('📍');
    expect(invoiceText('uz', 'Yaxta', { kind: 'decor', payload: { id: 'x' } })).not.toContain('📍');
  });
});

describe('qayerga quriladi (server/baza)', () => {
  test('kottej Palma uchastkasiga — wrong_type; villa shahar uchastkasiga — wrong_type', async () => {
    const palma = PALMA_PLOTS[0]!.id;
    await expect(as(admin, 'my_quote', { p_kind: 'plot', p_payload: { plot: palma, design: 'p_villa' } })).rejects.toThrow('wrong_type');
    const city = (await sql("select id from plots where type = 'villa' limit 1"))[0]!.id as string;
    await expect(as(admin, 'my_palma_claim', { p_plot: city, p_design: 'V01' })).rejects.toThrow('wrong_type');
    // Mos joyda — ishlaydi.
    await as(admin, 'my_palma_claim', { p_plot: palma, p_design: 'V01' });
    expect(await as(admin, 'my_quote', { p_kind: 'plot', p_payload: { plot: city, design: 'p_villa' } })).toBeGreaterThan(0);
  });
});
