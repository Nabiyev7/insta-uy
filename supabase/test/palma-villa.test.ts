/** 41-qadam: Palma villalari (baza) — 39 bezak tangaga (narxlar JSON bilan bir xil), villa olish faqat ochiq + egasi-admin,
 *  bezak faqat o'z joyiga va faqat villa egasiga, har joyga 1 ta, almashtirilsa eskisi omborda, tekin pristan sotilmaydi. */
import { halfPrice } from '../../packages/shared/src/pricing.ts';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { PALMA_DECOR, PALMA_PLOTS, PALMA_SPOTS } from '../../packages/shared/src/index.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const flag = (key: string, v: boolean): Promise<Row[]> => sql('update settings set value = $2 where key = $1', [key, JSON.stringify(v)]);
const user = async (coins = 0): Promise<{ uid: string; tg: number }> => {
  const uid = randomUUID();
  const tg = 991_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `pvilla${n}`, p_ref: null, p_telegram: tg, p_instagram: `pvilla_${n}` });
  await sql('update profiles set coins = $2 where user_id = $1', [uid, coins]);
  return { uid, tg };
};
const makeOwner = async (tg: number, uid: string): Promise<void> => {
  await sql("update profiles set role = 'admin' where user_id = $1", [uid]);
  await sql('delete from private.owner');
  await sql('insert into private.owner (telegram_id) values ($1)', [tg]);
};
/** Egasining Blender eksporti (gitda yo'q; qayta eksportda narx tushib qolishi mumkin) — bo'lsa, ID/joy (va narx, bo'lsa) solishtiriladi. */
const JSON_URL = new URL('../../docs/palma-orol/villa-v3/bezak-joylar.json', import.meta.url);
const json = existsSync(JSON_URL) ? JSON.parse(readFileSync(JSON_URL, 'utf8')) as {
  readonly joylar: readonly { readonly id: string }[]; readonly bezaklar: readonly { readonly id: string; readonly joy: string; readonly narx_tanga?: number }[];
} : null;
const fail = async (p: Promise<unknown>, code: string): Promise<void> => { await expect(p).rejects.toThrow(code); };

beforeAll(async () => {
  db = await openDb();
  await flag('coins_enabled', true);
});

describe('Palma villa bezaklari (katalog)', () => {
  test('39 ta, hammasi tangaga, narx va joy JSON bilan bir xil; sayt ro‘yxati ham', async () => {
    const rows = await sql("select id, spots, price_coins, price_uzs, is_premium, name_ru from decor_catalog where slot = 'palma' order by sort");
    expect(rows).toHaveLength(39);
    expect(PALMA_DECOR).toHaveLength(39);
    for (const d of PALMA_DECOR) {
      const r = rows.find((x) => x.id === `vb_${d.id}`);
      expect(r, d.id).toBeDefined();
      expect([r?.price_coins, r?.spots, r?.is_premium, r?.price_uzs]).toEqual([d.coins, [d.spot], false, 0]);
      expect(String(r?.name_ru).length).toBeGreaterThan(1);
    }
    if (!json) return;
    expect(json.bezaklar.map((b) => [b.id, b.joy])).toEqual(PALMA_DECOR.map((d) => [d.id, d.spot]));
    for (const b of json.bezaklar) if (b.narx_tanga !== undefined) expect(PALMA_DECOR.find((d) => d.id === b.id)?.coins, b.id).toBe(halfPrice(b.narx_tanga)); // 49: dizayn jadvalidagining yarmi
    expect(PALMA_SPOTS.map((s) => s.id)).toEqual(json.joylar.map((j) => j.id));
  });
});

describe('Palma villa (olish, joylash)', () => {
  const plot = PALMA_PLOTS[0]!.id;
  const plot2 = PALMA_PLOTS[1]!.id;
  test('yopiq bo‘lsa (serverdek/sayt) — hech kim olmaydi; ochiq bo‘lsa ham faqat egasi-admin', async () => {
    const admin = await user(50_000);
    await makeOwner(admin.tg, admin.uid);
    await flag('palma_villas_open', false);
    await fail(as(admin.uid, 'my_palma_claim', { p_plot: plot, p_design: 'V03' }), 'palma_closed');
    await flag('palma_villas_open', true);
    const other = await user();
    await fail(as(other.uid, 'my_palma_claim', { p_plot: plot, p_design: 'V03' }), 'palma_closed');
    await fail(as(admin.uid, 'my_palma_claim', { p_plot: plot, p_design: 'V11' }), 'bad_format');
    await fail(as(admin.uid, 'my_palma_claim', { p_plot: 'PO-B99-99', p_design: 'V01' }), 'not_found');
    await as(admin.uid, 'my_palma_claim', { p_plot: plot, p_design: 'V03' });
    await fail(as(admin.uid, 'my_palma_claim', { p_plot: plot, p_design: 'V01' }), 'taken');
    const list = await svc<Row[]>('api_palma');
    expect(list.find((v) => v.plot === plot)).toMatchObject({ design: 'V03', places: {}, nick: expect.stringContaining('pvilla_') });
  });

  test('bezak: faqat villa egasi tangaga oladi; o‘z joyiga; har joyga 1; almashtirilsa eskisi omborda; tom — V05/V10 da yo‘q', async () => {
    const admin = (await sql("select p.user_id uid from palma_villas v join profiles p on p.user_id = v.owner where v.plot_id = $1", [plot]))[0]!.uid as string;
    const stranger = await user(50_000);
    await fail(as(stranger.uid, 'my_buy_decor_coins', { p_id: 'vb_yaxta' }), 'no_villa');
    await fail(as(admin, 'my_buy_decor_coins', { p_id: 'vb_pristan_oddiy' }), 'not_for_sale');
    // Pulga (karta/Stars) yo'li ham yopiq — villasi yo'q odam ham, egasi ham Palma bezagini pulga ololmaydi.
    for (const uid of [stranger.uid, admin]) {
      await fail(as(uid, 'my_quote', { p_kind: 'decor', p_payload: { id: 'vb_yaxta' } }), 'not_for_sale');
      await fail(as(uid, 'my_quote', { p_kind: 'decor', p_payload: { id: 'vb_pristan_oddiy' } }), 'not_for_sale');
    }
    const strangerTg = (await sql('select telegram_id from profiles where user_id = $1', [stranger.uid]))[0]?.telegram_id;
    await fail(svc('svc_stars_order', { p_telegram: strangerTg, p_kind: 'decor', p_payload: { id: 'vb_yaxta' } }), 'not_for_sale');
    await as(admin, 'my_buy_decor_coins', { p_id: 'vb_basseyn_oval' });
    await as(admin, 'my_buy_decor_coins', { p_id: 'vb_basseyn_koi' });
    await as(admin, 'my_buy_decor_coins', { p_id: 'vb_tom_quyosh' });
    // Joyga mos emas va olinmagan.
    await fail(as(admin, 'my_palma_place', { p_plot: plot, p_places: { lounge: 'vb_basseyn_oval' } }), 'wrong_spot');
    await fail(as(admin, 'my_palma_place', { p_plot: plot, p_places: { basseyn: 'vb_basseyn_infinity' } }), 'not_owned');
    await fail(as(admin, 'my_palma_place', { p_plot: plot, p_places: { gate: 'fence_wood' } }), 'wrong_spot');
    await fail(as(stranger.uid, 'my_palma_place', { p_plot: plot, p_places: {} }), 'forbidden');
    await as(admin, 'my_palma_place', { p_plot: plot, p_places: { basseyn: 'vb_basseyn_oval', tom: 'vb_tom_quyosh', pristan: 'vb_pristan_oddiy' } });
    // Almashtirish: oval omborga qaytadi — boshqa villaga qo'ysa bo'ladi.
    await as(admin, 'my_palma_place', { p_plot: plot, p_places: { basseyn: 'vb_basseyn_koi', tom: 'vb_tom_quyosh' } });
    await as(admin, 'my_palma_claim', { p_plot: plot2, p_design: 'V05' });
    await as(admin, 'my_palma_place', { p_plot: plot2, p_places: { basseyn: 'vb_basseyn_oval' } });
    // Bitta quyosh paneli ikki villaga emas; V05 da tom yo'q.
    await fail(as(admin, 'my_palma_place', { p_plot: plot2, p_places: { basseyn: 'vb_basseyn_oval', tom: 'vb_tom_quyosh' } }), 'wrong_spot');
    // 44-qadam: dizayn olishda tanlanadi va almashtirilmaydi.
    await fail(as(admin, 'my_palma_design', { p_plot: plot, p_design: 'V10' }), 'not_for_sale');
    expect((await sql('select design, places from palma_villas where plot_id = $1', [plot]))[0]).toEqual({ design: 'V03', places: { basseyn: 'vb_basseyn_koi', tom: 'vb_tom_quyosh' } });
    await fail(as(stranger.uid, 'my_palma_design', { p_plot: plot, p_design: 'V01' }), 'forbidden');
    // Oddiy uyga Palma bezagi qo'yilmaydi (oddiy nuqtalarda bunday joy yo'q).
    const spots = (await sql("select array_agg(distinct a.kind) k from decor_anchors a"))[0]?.k as string[];
    for (const s of PALMA_SPOTS) expect(spots).not.toContain(s.id);
  });
});
