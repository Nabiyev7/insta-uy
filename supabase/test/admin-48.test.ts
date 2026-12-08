/** 48-qadam: admin — Palma villalari (ro'yxat, berish, bo'shatish, egasini almashtirish), Palma bezaklari katalogda (joyi),
 *  Palma statistikasi, minora LED ekrani (qo'lda niklar, o'chirish). */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { PALMA_PLOTS } from '../../packages/shared/src/index.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const fail = async (p: Promise<unknown>, code: string): Promise<void> => { await expect(p).rejects.toThrow(code); };
const user = async (coins = 0): Promise<{ uid: string; tg: number; nick: string }> => {
  const uid = randomUUID();
  const tg = 948_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `adm48u${n}`, p_ref: null, p_telegram: tg, p_instagram: `adm48_${n}` });
  await sql('update profiles set coins = $2 where user_id = $1', [uid, coins]);
  return { uid, tg, nick: `adm48_${n}` };
};
let owner: { uid: string; tg: number; nick: string };
const villa = async (id: string): Promise<Row | undefined> => (await sql('select owner, design, places from palma_villas where plot_id = $1', [id]))[0];
const audits = async (act: string): Promise<number> => Number((await sql('select count(*) n from audit_log where action = $1', [act]))[0]?.n);

beforeAll(async () => {
  db = await openDb();
  await sql("update settings set value = 'true' where key = 'palma_villas_open'");
  owner = await user(100_000);
  await sql("update profiles set role = 'admin' where user_id = $1", [owner.uid]);
  await sql('delete from private.owner');
  await sql('insert into private.owner (telegram_id) values ($1)', [owner.tg]);
});

describe('Palma villalari bo‘limi', () => {
  const [p1, p2, p3] = [PALMA_PLOTS[60]!.id, PALMA_PLOTS[61]!.id, PALMA_PLOTS[62]!.id];

  test('ro‘yxat: 124 uchastka, bo‘sh joyda egasi yo‘q; oddiy odam ko‘ra olmaydi', async () => {
    const list = await as<Row[]>(owner.uid, 'admin_palma_list');
    expect(list).toHaveLength(124);
    expect(list[0]).toMatchObject({ plot: 'PO-B01-01', frond: 1, n: 1 });
    expect(list.find((r) => r.plot === p1)).toMatchObject({ hasOwner: false, nick: null, design: null, decor: 0, pending: false });
    const stranger = await user();
    await fail(as(stranger.uid, 'admin_palma_list'), 'forbidden');
    await fail(as(stranger.uid, 'admin_palma_give', { p_plot: p1, p_nick: stranger.nick, p_design: 'V01' }), 'forbidden');
  });

  test('villa berish: nik bo‘yicha, tekin; band joyga va noto‘g‘ri nik/dizaynga — yo‘q; jurnalga yoziladi', async () => {
    const a = await user();
    await as(owner.uid, 'admin_palma_give', { p_plot: p1, p_nick: `@${a.nick}`, p_design: 'V04' });
    expect(await villa(p1)).toMatchObject({ owner: a.uid, design: 'V04' });
    await fail(as(owner.uid, 'admin_palma_give', { p_plot: p1, p_nick: a.nick, p_design: 'V01' }), 'not_free');
    await fail(as(owner.uid, 'admin_palma_give', { p_plot: p2, p_nick: 'yoq_odam_48', p_design: 'V01' }), 'not_found');
    await fail(as(owner.uid, 'admin_palma_give', { p_plot: p2, p_nick: a.nick, p_design: 'V11' }), 'bad_format');
    await fail(as(owner.uid, 'admin_palma_give', { p_plot: 'PO-B99-99', p_nick: a.nick, p_design: 'V01' }), 'not_found');
    expect(await audits('palma:give')).toBe(1);
    expect(Number((await sql("select count(*) n from orders where kind = 'villa'"))[0]?.n)).toBe(0);
    const row = (await as<Row[]>(owner.uid, 'admin_palma_list')).find((r) => r.plot === p1);
    expect(row).toMatchObject({ nick: a.nick, design: 'V04', decor: 0 });
    expect(row?.at).toBeTruthy();
    // Instagram niki yo'q egasi: baribir egali (nik o'rnida login).
    await sql('update profiles set instagram = null where user_id = $1', [a.uid]);
    expect((await as<Row[]>(owner.uid, 'admin_palma_list')).find((r) => r.plot === p1)).toMatchObject({ hasOwner: true, nick: a.nick.replace('adm48_', 'adm48u') });
    await sql('update profiles set instagram = $2 where user_id = $1', [a.uid, a.nick]);
  });

  test('bo‘shatish: villa o‘chadi, bezaklar egasining omborida qoladi; egasini almashtirish — bezaklar eski egada', async () => {
    const a = await user(50_000);
    await as(owner.uid, 'admin_palma_give', { p_plot: p2, p_nick: a.nick, p_design: 'V02' });
    await as(a.uid, 'my_buy_decor_coins', { p_id: 'vb_basseyn_oval' });
    await as(a.uid, 'my_palma_place', { p_plot: p2, p_places: { basseyn: 'vb_basseyn_oval' } });
    expect((await as<Row[]>(owner.uid, 'admin_palma_list')).find((r) => r.plot === p2)?.decor).toBe(1);
    // Egasini almashtirish: yangi egaga bo'sh villa.
    const b = await user();
    await fail(as(owner.uid, 'admin_palma_owner', { p_plot: p2, p_nick: a.nick }), 'bad_format');
    await fail(as(owner.uid, 'admin_palma_owner', { p_plot: p3, p_nick: b.nick }), 'not_found');
    await as(owner.uid, 'admin_palma_owner', { p_plot: p2, p_nick: b.nick });
    expect(await villa(p2)).toMatchObject({ owner: b.uid, design: 'V02', places: {} });
    expect(await sql('select qty from owned_decor where user_id = $1 and decor_id = $2', [a.uid, 'vb_basseyn_oval'])).toEqual([{ qty: 1 }]);
    // Bo'shatish.
    await as(owner.uid, 'admin_palma_free', { p_plot: p2 });
    expect(await villa(p2)).toBeUndefined();
    await fail(as(owner.uid, 'admin_palma_free', { p_plot: p2 }), 'not_found');
    expect(await audits('palma:owner')).toBe(1);
    expect(await audits('palma:free')).toBe(1);
    // A eski bezagini yangi villasiga qo'ya oladi (omborda).
    await as(owner.uid, 'admin_palma_give', { p_plot: p3, p_nick: a.nick, p_design: 'V03' });
    await as(a.uid, 'my_palma_place', { p_plot: p3, p_places: { basseyn: 'vb_basseyn_oval' } });
  });
});

describe('Katalog: Palma bezaklari', () => {
  test('39 ta, kategoriya palma, joyi bilan; narx/yoqish saqlanadi; joyi almashsa — eski joydagisi omborga', async () => {
    const rows = (await as<Row[]>(owner.uid, 'admin_decor_list')).filter((r) => r.slot === 'palma');
    expect(rows).toHaveLength(39);
    expect(rows.every((r) => Array.isArray(r.spots) && (r.spots as unknown[]).length === 1)).toBe(true);
    // Formadan kelgan odatiy maydonlar (slot, level) bilan saqlash xato bermaydi.
    await as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', slot: 'palma', price_coins: 2222, level_auto: true, is_premium: false, name_uz: 'Oval basseyn', name_ru: 'Овальный бассейн' } });
    expect(await sql("select price_coins, slot, spots, min_level from decor_catalog where id = 'vb_basseyn_oval'")).toEqual([{ price_coins: 2222, slot: 'palma', spots: ['basseyn'], min_level: 1 }]);
    await as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', is_active: false } });
    expect((await sql("select is_active from decor_catalog where id = 'vb_basseyn_oval'"))[0]?.is_active).toBe(false);
    await as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', is_active: true } });
    // Kategoriyani o'zgartirib bo'lmaydi; noto'g'ri joy — xato.
    await fail(as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', slot: 'yard' } }), 'bad_format');
    await fail(as(owner.uid, 'admin_decor_save', { p: { id: 'fence_wood', slot: 'palma' } }), 'bad_format');
    await fail(as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', spot: 'osmon' } }), 'bad_format');
    // Joyi almashdi: qo'yilgan villadan olinadi (egasining omborida qoladi).
    const placed = PALMA_PLOTS[62]!.id;
    expect((await villa(placed))?.places).toEqual({ basseyn: 'vb_basseyn_oval' });
    await as(owner.uid, 'admin_decor_save', { p: { id: 'vb_basseyn_oval', spot: 'lounge' } });
    expect((await sql("select spots from decor_catalog where id = 'vb_basseyn_oval'"))[0]?.spots).toEqual(['lounge']);
    expect((await villa(placed))?.places).toEqual({});
    // Ommaviy amal Palma bezagiga level qo'ymaydi; Palma modelidan yangi tovar yaratilmaydi.
    await as(owner.uid, 'admin_decor_bulk', { p_ids: ['vb_yaxta'], p_action: 'level_auto' });
    expect(await sql("select level_auto, min_level from decor_catalog where id = 'vb_yaxta'")).toEqual([{ level_auto: false, min_level: 1 }]);
    await fail(as(owner.uid, 'admin_decor_save', { p: { id: 'vb_yangi_nusxa', model_id: 'vb_yaxta', name_uz: 'Nusxa', name_ru: 'Копия' } }), 'bad_format');
    // Oddiy bezaklar avvalgidek.
    await as(owner.uid, 'admin_decor_save', { p: { id: 'fence_wood', slot: 'fence', price_coins: 77 } });
    expect((await sql("select price_coins from decor_catalog where id = 'fence_wood'"))[0]?.price_coins).toBe(77);
  });
});

describe('Statistika', () => {
  test('Palma: villalar, Stars bilan sotilgani va daromad, Palma bezaklari (tanga), minora lotlari yopiq', async () => {
    const buyer = await user();
    await sql("update settings set value = 'true' where key in ('payments_enabled', 'payments_stars')");
    const p = PALMA_PLOTS[70]!.id;
    const o = await svc<Row>('svc_stars_order', { p_telegram: buyer.tg, p_kind: 'villa', p_payload: { plot: p, design: 'V02' } });
    await svc('svc_payment', { p_provider: 'stars', p_external: 'adm48', p_amount: o.stars, p_order: o.id });
    const s = await as<Row>(owner.uid, 'admin_palma_stats');
    expect(s).toMatchObject({ sold: 1, stars: o.stars, minoraLots: 8, minoraOpen: false, isOpen: true });
    expect(Number(s.villas)).toBeGreaterThanOrEqual(2);
    expect(s.decorCount).toBe(1);
    expect(Number(s.decorCoins)).toBeGreaterThan(0);
    const stranger = await user();
    await fail(as(stranger.uid, 'admin_palma_stats'), 'forbidden');
  });
});

describe('Minora LED ekrani', () => {
  test('sozlama ommaviy; nik qo‘shish/olib tashlash; o‘chirish; jurnal; yomon qiymat — xato', async () => {
    const boot = await svc<Row>('api_boot');
    expect((boot.settings as Row).minora_led).toEqual({ isOn: true, nicks: [] });
    await as(owner.uid, 'admin_minora_led_set', { p_action: 'add', p_nick: '@Yangi_Ega' });
    await as(owner.uid, 'admin_minora_led_set', { p_action: 'add', p_nick: 'yangi_ega' });
    expect(await as(owner.uid, 'admin_minora_led_set', { p_action: 'add', p_nick: 'ikkinchi' })).toEqual({ isOn: true, nicks: ['yangi_ega', 'ikkinchi'] });
    expect(await as(owner.uid, 'admin_minora_led_set', { p_action: 'remove', p_nick: 'yangi_ega' })).toEqual({ isOn: true, nicks: ['ikkinchi'] });
    expect(await as(owner.uid, 'admin_minora_led_set', { p_action: 'off' })).toEqual({ isOn: false, nicks: ['ikkinchi'] });
    await fail(as(owner.uid, 'admin_minora_led_set', { p_action: 'boom' }), 'bad_format');
    await fail(as(owner.uid, 'admin_minora_led_set', { p_action: 'add', p_nick: 'yomon nik!' }), 'bad_format');
    await fail(as(owner.uid, 'admin_setting', { p_key: 'minora_led', p_value: { isOn: 'ha', nicks: [] } }), 'bad_format');
    expect(await audits('minora:add')).toBe(3);
    const led = await as<Row>(owner.uid, 'admin_minora_led');
    expect(led.led).toEqual({ isOn: false, nicks: ['ikkinchi'] });
    // So'nggi hodisalar: Palma villa egalari (yuqoridagi testlardan).
    expect((led.recent as Row[]).some((r) => r.kind === 'palma')).toBe(true);
    const stranger = await user();
    await fail(as(stranger.uid, 'admin_minora_led_set', { p_action: 'on' }), 'forbidden');
  });
});
