/** 44-qadam: Palma villa sotuvi — narx dizaynga qarab (150/100 ⭐, adminda), cheksiz villa, dizayn almashtirilmaydi,
 *  bot buyurtmasi (hv_<uchastka>_<V..>), lokal "Hammasi ochiq" — oddiy akkaunt ham "Olish (lokal)", serverdek — yopiq. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { PALMA_PLOTS, parseProduct } from '../../packages/shared/src/index.ts';
import { invoiceText } from '../../server/src/shop.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const flag = (key: string, v: unknown): Promise<Row[]> =>
  sql("insert into settings (key, value, is_public) values ($1, $2, false) on conflict (key) do update set value = excluded.value", [key, JSON.stringify(v)]);
const fail = async (p: Promise<unknown>, code: string): Promise<void> => { await expect(p).rejects.toThrow(code); };
const user = async (): Promise<{ uid: string; tg: number }> => {
  const uid = randomUUID();
  const tg = 944_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `psotuv${n}`, p_ref: null, p_telegram: tg, p_instagram: `psotuv_${n}` });
  return { uid, tg };
};
const pay = (order: string, stars: number): Promise<Row> => svc<Row>('svc_payment', { p_provider: 'stars', p_external: `v${++n}`, p_amount: stars, p_order: order });
let next = 0;
/** Har testga yangi bo'sh uchastka. */
const plot = (): string => PALMA_PLOTS[10 + next++]!.id;
const villa = async (id: string): Promise<Row | undefined> => (await sql('select owner, design from palma_villas where plot_id = $1', [id]))[0];
const order = (tg: number, p: string, design: string): Promise<Row> => svc<Row>('svc_stars_order', { p_telegram: tg, p_kind: 'villa', p_payload: { plot: p, design } });

beforeAll(async () => {
  db = await openDb();
  await flag('payments_enabled', true);
  await flag('payments_stars', true);
});
beforeEach(async () => {
  await flag('palma_villas_open', true);
  await flag('local_all_open', false);
});

describe('narx va kod', () => {
  test('sukut (49: yarmi): 75 ⭐ — V01, V04, V05, V08; 50 ⭐ — qolganlari; sayt sozlamasida bor', async () => {
    const premium = (await sql("select value, is_public from settings where key = 'premium'"))[0]!;
    expect(premium.is_public).toBe(true);
    const villas = (premium.value as { villas: Row[] }).villas;
    expect(villas.map((v) => [v.id, v.stars, v.enabled])).toEqual(
      ['V01', 'V02', 'V03', 'V04', 'V05', 'V06', 'V07', 'V08', 'V09', 'V10'].map((id) => [id, ['V01', 'V04', 'V05', 'V08'].includes(id) ? 75 : 50, true]));
    const { tg } = await user();
    expect((await order(tg, plot(), 'V08')).stars).toBe(75);
    expect((await order(tg, plot(), 'V02')).stars).toBe(50);
  });

  test('bot kodi hv_<uchastka>_<V..>', () => {
    expect(parseProduct('hv_PO-B03-09_V08')).toEqual({ kind: 'villa', payload: { plot: 'PO-B03-09', design: 'V08' } });
    expect(parseProduct('hv_PO-B03-09_V10')).toEqual({ kind: 'villa', payload: { plot: 'PO-B03-09', design: 'V10' } });
    const p = parseProduct('hv_PO-B03-09_V08')!;
    expect(invoiceText('uz', 'Palma villa V08 (PO-B03-09)', p)).toContain('📍 Palma orolda, tanlangan uchastkada (PO-B03-09)');
    expect(invoiceText('ru', 'x', p)).toContain('острове Пальма');
    for (const bad of ['hv_PO-B03-09_V11', 'hv_PO-B03-09_V00', 'hv_P0001_V01', 'hv_PO-B03-09_V1']) expect(parseProduct(bad), bad).toBeNull();
  });

  test('admin narxni o‘zgartiradi (tekshiruv bilan); o‘chirilgan dizayn sotilmaydi', async () => {
    const { uid, tg } = await user();
    await sql("update profiles set role = 'admin' where user_id = $1", [uid]);
    const premium = (await sql("select value from settings where key = 'premium'"))[0]!.value as Row & { villas: Row[] };
    const withV = (patch: Row): Row => ({ ...premium, villas: premium.villas.map((v) => (v.id === 'V03' ? { ...v, ...patch } : v)) });
    for (const patch of [{ stars: 0 }, { stars: 'ko‘p' }, { id: 'V11' }, { enabled: 'ha' }]) await fail(as(uid, 'admin_setting', { p_key: 'premium', p_value: withV(patch) }), 'bad_format');
    await as(uid, 'admin_setting', { p_key: 'premium', p_value: withV({ stars: 120 }) });
    expect((await order(tg, plot(), 'V03')).stars).toBe(120);
    await as(uid, 'admin_setting', { p_key: 'premium', p_value: withV({ enabled: false }) });
    await fail(order(tg, plot(), 'V03'), 'not_for_sale');
    await as(uid, 'admin_setting', { p_key: 'premium', p_value: premium });
    const counts = await as<Row[]>(uid, 'admin_palma_villas');
    expect(counts.map((c) => c.id)).toHaveLength(10);
    expect(counts.find((c) => c.id === 'V03')?.pending).toBeGreaterThanOrEqual(1);
    await fail(as((await user()).uid, 'admin_palma_villas'), 'forbidden');
  });
});

describe('bot orqali xarid', () => {
  test('to‘lovdan keyin villa egasiniki; bir kishi — cheksiz villa; band uchastka sotilmaydi', async () => {
    const a = await user();
    const b = await user();
    const ids = [plot(), plot(), plot()];
    for (const [i, id] of ids.entries()) {
      const o = await order(a.tg, id, i === 0 ? 'V01' : 'V06');
      expect(await svc('svc_stars_check', { p_order: o.id, p_telegram: a.tg, p_stars: o.stars })).toBe(true);
      await pay(o.id as string, o.stars as number);
    }
    for (const id of ids) expect((await villa(id))?.owner).toBe(a.uid);
    expect((await villa(ids[0]!))?.design).toBe('V01');
    await fail(order(b.tg, ids[0]!, 'V02'), 'not_free');
    // Kutilayotgan buyurtma — uchastka band (boshqasi ololmaydi, tekshiruvda ham).
    const free = plot();
    const o = await order(a.tg, free, 'V04');
    await fail(order(b.tg, free, 'V04'), 'not_free');
    expect(await svc('svc_stars_check', { p_order: o.id, p_telegram: a.tg, p_stars: o.stars })).toBe(true);
    // Shahar uchastkasi — villa emas; yo'q uchastka.
    const city = (await sql('select id from plots order by id limit 1'))[0]!.id as string;
    await fail(order(b.tg, city, 'V01'), 'wrong_type');
    await fail(order(b.tg, 'PO-B99-99', 'V01'), 'not_found');
  });

  test('dizayn olishda tanlanadi va almashtirilmaydi', async () => {
    const a = await user();
    const id = plot();
    const o = await order(a.tg, id, 'V05');
    await pay(o.id as string, o.stars as number);
    await fail(as(a.uid, 'my_palma_design', { p_plot: id, p_design: 'V08' }), 'not_for_sale');
    expect((await villa(id))?.design).toBe('V05');
  });

  test('yopiq (production sukuti): oddiy odamga "palma_closed"', async () => {
    await flag('palma_villas_open', false);
    const a = await user();
    await fail(order(a.tg, plot(), 'V01'), 'palma_closed');
    await fail(as(a.uid, 'my_quote', { p_kind: 'villa', p_payload: { plot: plot(), design: 'V01' } }), 'palma_closed');
  });
});

describe('lokal "Hammasi ochiq"', () => {
  test('oddiy akkaunt "Olish (lokal)" — to‘lovsiz, cheksiz; daromadga kirmaydi', async () => {
    await flag('local_all_open', true);
    const a = await user();
    const [p1, p2] = [plot(), plot()];
    await as(a.uid, 'my_admin_purchase', { p_kind: 'villa', p_payload: parseProduct(`hv_${p1}_V08`)!.payload });
    await as(a.uid, 'my_admin_purchase', { p_kind: 'villa', p_payload: { plot: p2, design: 'V02' } });
    expect([(await villa(p1))?.design, (await villa(p2))?.design]).toEqual(['V08', 'V02']);
    expect((await villa(p1))?.owner).toBe(a.uid);
    const orders = await sql("select is_admin, status from orders where user_id = $1 and kind = 'villa'", [a.uid]);
    expect(orders.every((o) => o.is_admin === true && o.status === 'paid')).toBe(true);
    const b = await user();
    await fail(as(b.uid, 'my_admin_purchase', { p_kind: 'villa', p_payload: { plot: p1, design: 'V01' } }), 'not_free');
    // Tekin olish (41) ham — hamma uchun.
    await as(b.uid, 'my_palma_claim', { p_plot: plot(), p_design: 'V09' });
  });

  test('"serverdek" (lokal ochiq emas): oddiy akkaunt — forbidden; villa sotuvi yopiq bo‘lsa — palma_closed', async () => {
    const a = await user();
    await fail(as(a.uid, 'my_admin_purchase', { p_kind: 'villa', p_payload: { plot: plot(), design: 'V01' } }), 'forbidden');
    await fail(as(a.uid, 'my_admin_purchase', { p_kind: 'coins', p_payload: { pack: 1 } }), 'forbidden');
    await fail(as(a.uid, 'my_palma_claim', { p_plot: plot(), p_design: 'V01' }), 'palma_closed');
    await flag('palma_villas_open', false);
    await flag('local_all_open', true);
    // Lokal ochiq bo'lsa ham villa sotuvi bayrog'i o'chiq — tekin olish yopiq; xarid (admin yo'li) ruxsat.
    await fail(as(a.uid, 'my_palma_claim', { p_plot: plot(), p_design: 'V01' }), 'palma_closed');
  });
});
