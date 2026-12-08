/** 51-qadam: egasi-admin istalgan narsani tekin sovg'a qiladi (admin_gift) — har turdan bittadan, joy tanlash,
 *  "Sovg'alar" qutisi (my_gifts), bot xabari (svc_outbox → noteText), audit, bekor qilish, oddiy odam va oddiy admin rad etiladi. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { noteText } from '../../server/src/telegram.ts';
import { PALMA_PLOTS } from '../../packages/shared/src/index.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const fail = async (p: Promise<unknown>, code: string): Promise<void> => { await expect(p).rejects.toThrow(code); };
interface U { uid: string; tg: number; nick: string }
const user = async (coins = 0): Promise<U> => {
  const uid = randomUUID();
  const tg = 951_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `sov51u${n}`, p_ref: null, p_telegram: tg, p_instagram: `sov51_${n}` });
  await sql('update profiles set coins = $2 where user_id = $1', [uid, coins]);
  return { uid, tg, nick: `sov51_${n}` };
};
let owner: U;
const gift = <T = Row>(to: U, kind: string, payload: Row, message?: string): Promise<T> =>
  as<T>(owner.uid, 'admin_gift', { p_user: to.uid, p_kind: kind, p_payload: payload, p_message: message ?? null });
const coins = async (u: U): Promise<number> => Number((await sql('select coins from profiles where user_id = $1', [u.uid]))[0]?.coins);
const owned = async (u: U, id: string): Promise<Row | undefined> => (await sql('select qty, paid from owned_decor where user_id = $1 and decor_id = $2', [u.uid, id]))[0];
const notes = async (u: U): Promise<Row[]> => sql("select data from notifications where user_id = $1 and kind = 'admin_gift' order by id", [u.uid]);
interface Place { id: string; mine: boolean; type?: string; x: number; z: number; open?: boolean }

beforeAll(async () => {
  db = await openDb();
  owner = await user();
  await sql("update profiles set role = 'admin' where user_id = $1", [owner.uid]);
  await sql('delete from private.owner');
  await sql('insert into private.owner (telegram_id) values ($1)', [owner.tg]);
});

describe('huquq', () => {
  test('oddiy foydalanuvchi va oddiy (egasi bo‘lmagan) admin — rad etiladi', async () => {
    const a = await user();
    const b = await user();
    await fail(as(a.uid, 'admin_gift', { p_user: b.uid, p_kind: 'coins', p_payload: { amount: 100 } }), 'forbidden');
    await fail(as(a.uid, 'admin_gift_catalog'), 'forbidden');
    await fail(as(a.uid, 'admin_gift_places', { p_kind: 'house' }), 'forbidden');
    await fail(as(a.uid, 'admin_gifts_list'), 'forbidden');
    // Egasi yozilgach boshqa admin bo'lmaydi (guard_role) — huquqli moderator ham sovg'a qila olmaydi.
    const admin2 = await user();
    await fail(sql("update profiles set role = 'admin' where user_id = $1", [admin2.uid]), 'forbidden');
    await sql("update profiles set role = 'moderator', perms = '{users,plots,settings}' where user_id = $1", [admin2.uid]);
    await fail(as(admin2.uid, 'admin_gift', { p_user: b.uid, p_kind: 'coins', p_payload: { amount: 100 } }), 'forbidden');
    expect(await coins(b)).toBe(0);
    await expect(svc('admin_gift', { p_user: b.uid, p_kind: 'coins', p_payload: { amount: 100 } })).rejects.toThrow('permission denied');
  });
});

describe('har turdan bitta sovg‘a', () => {
  test('tanga: istalgan miqdor va paket; tekin (buyurtma/to‘lov yo‘q)', async () => {
    const a = await user(10);
    await gift(a, 'coins', { amount: 777 }, 'Tabriklayman!');
    const pack = (await sql("select value -> 'packs' -> 0 p from settings where key = 'premium'"))[0]?.p as { coins: number; bonus?: number };
    await gift(a, 'coins', { pack: 1 });
    expect(await coins(a)).toBe(10 + 777 + pack.coins + (pack.bonus ?? 0));
    await fail(gift(a, 'coins', { amount: 0 }), 'bad_format');
    await fail(gift(a, 'coins', { pack: 99 }), 'not_found');
    expect(Number((await sql('select count(*) n from orders where user_id = $1', [a.uid]))[0]?.n)).toBe(0);
    expect(Number((await sql('select count(*) n from payments where order_id in (select id from orders where user_id = $1)', [a.uid]))[0]?.n)).toBe(0);
  });

  test('bezak (oddiy, premium, Palma, mashina, nik lavhasi) va to‘plam — qutiga tushadi, level cheklovisiz', async () => {
    const a = await user();
    for (const id of ['fence_wood', 'pb_neon', 'vb_yaxta', 'avto_sport', 'sign_nick']) await gift(a, 'decor', { id });
    await gift(a, 'decor', { id: 'tree_tut', qty: 3 });
    expect(await owned(a, 'pb_neon')).toEqual({ qty: 1, paid: 1 });
    expect(await owned(a, 'tree_tut')).toEqual({ qty: 3, paid: 3 });
    const set = (await sql("select id from decor_sets where id = 'dam_olish'"))[0]!.id as string;
    await gift(a, 'set', { set });
    const items = (await sql('select id from decor_catalog where set_id = $1', [set])).map((r) => r.id as string);
    for (const id of items) expect(await owned(a, id)).toMatchObject({ qty: 1 });
    await fail(gift(a, 'decor', { id: 'yoq_bezak' }), 'not_found');
    await fail(gift(a, 'decor', { id: 'fence_wood', qty: 50 }), 'bad_format');
    // Quti: oluvchi o'z sovg'alarini ko'radi (oxirgisi birinchi), bezak sovg'asida — bezaklar ro'yxati.
    const box = await as<Row[]>(a.uid, 'my_gifts');
    expect(box).toHaveLength(7);
    expect(box[0]).toMatchObject({ kind: 'set', seen: false, items });
    expect(box.find((g) => g.kind === 'decor' && (g.items as string[])[0] === 'tree_tut')).toMatchObject({ uz: expect.stringContaining('×3') });
  });

  test('salyut', async () => {
    const a = await user();
    await gift(a, 'salute', { text: 'Bayram muborak' }); // 47-qadam: salyut matnsiz — o'z uyi (yoki minora) ustida, 1 soat
    expect(await sql('select text, ends_at - starts_at as len from salutes where user_id = $1', [a.uid])).toEqual([{ text: '', len: expect.anything() }]);
    expect((await sql('select title_uz from admin_gifts where user_id = $1', [a.uid]))[0]?.title_uz).toBe('Salyut');
  });

  test('uy: bo‘sh uchastka (markazga yaqini birinchi), istalgan level; band joyga — yo‘q', async () => {
    const a = await user();
    const places = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'house', p_user: a.uid, p_limit: 10 });
    expect(places).toHaveLength(10);
    expect(places.every((p) => p.open)).toBe(true);
    const d = places.map((p) => p.x * p.x + p.z * p.z);
    expect(d).toEqual([...d].sort((x, y) => x - y));
    const res = await gift(a, 'house', { plot: places[0]!.id, tier: 3 });
    expect(res).toMatchObject({ kind: 'house', plot: places[0]!.id, address: expect.any(String) });
    expect((await sql('select owner, tier, status, instagram from plot_state where plot_id = $1', [places[0]!.id]))[0]).toEqual({ owner: a.uid, tier: 3, status: 'owned', instagram: a.nick });
    expect((await sql("select reason from ownership_log where plot_id = $1", [places[0]!.id]))[0]?.reason).toBe('admin');
    await fail(gift(a, 'house', { plot: places[0]!.id }), 'not_free');
    const next = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'house', p_limit: 10 });
    expect(next.map((p) => p.id)).not.toContain(places[0]!.id);
  });

  test('level oshirish: istalgan levelgacha, faqat o‘z uyida va yuqoriga', async () => {
    const a = await user();
    const [p] = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'house', p_limit: 1 });
    await gift(a, 'house', { plot: p!.id });
    const mine = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'tier', p_user: a.uid });
    expect(mine.map((x) => [x.id, x.mine])).toEqual([[p!.id, true]]);
    await gift(a, 'tier', { plot: p!.id, tier: 5 });
    expect((await sql('select tier from plot_state where plot_id = $1', [p!.id]))[0]?.tier).toBe(5);
    await fail(gift(a, 'tier', { plot: p!.id, tier: 4 }), 'bad_format');
    const b = await user();
    await fail(gift(b, 'tier', { plot: p!.id, tier: 5 }), 'not_owner');
  });

  test('kottej: bo‘sh kottej uchastkasiga yoki odamning mavjud kottejiga (dizayn almashadi, bezaklar qoladi)', async () => {
    const a = await user();
    const free = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'design', p_user: a.uid, p_limit: 5 });
    expect(free.every((x) => x.type === 'villa' && !x.mine)).toBe(true);
    await gift(a, 'design', { design: 'p_shale', plot: free[0]!.id });
    expect((await sql('select design, tier from plot_state where plot_id = $1', [free[0]!.id]))[0]).toEqual({ design: 'p_shale', tier: 5 });
    await sql(`update plot_state set places = '{"fence":"fence_wood"}' where plot_id = $1`, [free[0]!.id]);
    const again = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'design', p_user: a.uid, p_limit: 5 });
    expect(again[0]).toMatchObject({ id: free[0]!.id, mine: true });
    await gift(a, 'design', { design: 'p_saroy', plot: free[0]!.id });
    expect((await sql('select design, places from plot_state where plot_id = $1', [free[0]!.id]))[0]).toEqual({ design: 'p_saroy', places: { fence: 'fence_wood' } });
    const hovli = (await sql("select p.id from plots p where p.type = 'hovli' and not exists (select 1 from plot_state s where s.plot_id = p.id) limit 1"))[0]!.id;
    await fail(gift(a, 'design', { design: 'p_villa', plot: hovli }), 'wrong_type');
    await fail(gift(a, 'design', { design: 'p_yoq', plot: free[1]!.id }), 'not_found');
  });

  test('Palma villasi: bo‘sh villa joyi + dizayn', async () => {
    const a = await user();
    const places = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'villa', p_limit: 3 });
    expect(places[0]!.id).toBe(PALMA_PLOTS[0]!.id);
    await gift(a, 'villa', { plot: places[0]!.id, design: 'V07' });
    expect((await sql('select owner, design from palma_villas where plot_id = $1', [places[0]!.id]))[0]).toEqual({ owner: a.uid, design: 'V07' });
    await fail(gift(a, 'villa', { plot: places[0]!.id, design: 'V01' }), 'not_free');
    await fail(gift(a, 'villa', { plot: places[1]!.id, design: 'V11' }), 'bad_format');
  });

  test('bino loti: auksionsiz egalik; egali lotga — yo‘q', async () => {
    const a = await user();
    const lot = (await sql('select id from lots where owner is null order by sort limit 1'))[0]!.id as string;
    await gift(a, 'lot', { lot });
    expect((await sql('select owner, for_sale from lots where id = $1', [lot]))[0]).toEqual({ owner: a.uid, for_sale: false });
    await fail(gift(await user(), 'lot', { lot }), 'not_free');
    const cat = await as<{ lots: Row[] }>(owner.uid, 'admin_gift_catalog');
    expect(cat.lots.find((l) => l.id === lot)).toMatchObject({ owner: a.nick });
  });
});

describe('katalog, xabar, audit, tarix, bekor qilish', () => {
  test('katalog: hamma bezak (arxivdagisiz), to‘plamlar, kottejlar, villalar, paketlar; yangi bezak avtomatik kiradi', async () => {
    const cat = await as<{ decor: Row[]; sets: Row[]; designs: Row[]; villas: Row[]; packs: Row[]; maxTier: number }>(owner.uid, 'admin_gift_catalog');
    const active = Number((await sql('select count(*) n from decor_catalog where not is_archived'))[0]?.n);
    expect(cat.decor).toHaveLength(active);
    expect(new Set(cat.decor.map((d) => d.slot))).toEqual(new Set(['fence', 'gate', 'path', 'tree', 'yard', 'water', 'car', 'light', 'pet', 'special', 'sign', 'roof', 'palma']));
    expect(cat.designs.map((d) => d.id)).toEqual(['p_villa', 'p_shale', 'p_saroy', 'p_uy5']);
    expect(cat.villas).toHaveLength(10);
    expect(cat.sets.length).toBeGreaterThan(0);
    expect(cat.maxTier).toBe(5);
    await sql("insert into decor_catalog (id, slot, model_id, spots, name_uz, name_ru, price_uzs, price_coins) values ('test_yangi51', 'yard', 'yard_flowers', '{yard}', 'Yangi 51', 'Новый 51', 0, 100)");
    const cat2 = await as<{ decor: Row[] }>(owner.uid, 'admin_gift_catalog');
    expect(cat2.decor.some((d) => d.id === 'test_yangi51')).toBe(true);
  });

  test('bot xabari: "🎁 Sizga … sovg‘a qilindi!" + manzil + tabrik; "Ko‘rish" uyga olib boradi', async () => {
    const a = await user();
    const [p] = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'house', p_limit: 1 });
    await gift(a, 'house', { plot: p!.id, tier: 2 }, 'Yangi uy muborak!');
    await gift(a, 'decor', { id: 'avto_sport' });
    const out = (await svc<Row[]>('svc_outbox')).filter((r) => r.chat === a.tg);
    expect(out).toHaveLength(2);
    const [house, car] = out as { kind: string; chat: number; lang: string; data: Record<string, unknown> }[];
    expect(house!.data).toMatchObject({ kind: 'house', plot: p!.id, message: 'Yangi uy muborak!' });
    const text = noteText(house!)!;
    expect(text).toMatch(/^🎁 Sizga Uy \(2-level\) sovg‘a qilindi! .+-uy/);
    expect(text).toContain('«Yangi uy muborak!»');
    expect(noteText(car!)).toBe(`🎁 Sizga ${(await sql("select name_uz from decor_catalog where id = 'avto_sport'"))[0]!.name_uz} sovg‘a qilindi!`);
    expect(noteText({ ...car!, lang: 'ru' })).toMatch(/^🎁 Вам подарили: /);
  });

  test('tabrik matni: ≤ 120 belgi, so‘z filtri', async () => {
    const a = await user();
    await fail(gift(a, 'coins', { amount: 5 }, 'x'.repeat(121)), 'too_long');
    const bad = (await sql('select word from banned_words limit 1').catch(() => []))[0]?.word as string | undefined;
    if (bad) await fail(gift(a, 'coins', { amount: 5 }, `salom ${bad}`), 'banned_word');
    expect(await coins(a)).toBe(0);
  });

  test('audit jurnali: kim, kimga, nima; tarix ro‘yxati', async () => {
    const a = await user();
    const res = await gift<{ id: number }>(a, 'coins', { amount: 50 });
    const log = (await sql("select actor, data from audit_log where action = 'gift:coins' order by id desc limit 1"))[0]!;
    expect(log.actor).toBe(owner.uid);
    expect(log.data).toMatchObject({ gift: res.id, to: a.uid, nick: a.nick, payload: { amount: 50 } });
    const list = await as<Row[]>(owner.uid, 'admin_gifts_list', { p_user: a.uid });
    expect(list).toEqual([expect.objectContaining({ id: res.id, kind: 'coins', title: '50 tanga', to: a.nick, by: owner.nick, canCancel: true, cancelled: false })]);
  });

  test('bekor qilish: ishlatilmagan tanga va bezak — qaytadi; ishlatilgani, uy va qayta bekor — yo‘q', async () => {
    const a = await user();
    const c = await gift<{ id: number }>(a, 'coins', { amount: 300 });
    const d = await gift<{ id: number }>(a, 'decor', { id: 'fence_brick', qty: 2 });
    const sold = Number((await sql("select sold from decor_catalog where id = 'fence_brick'"))[0]?.sold);
    await as(owner.uid, 'admin_gift_cancel', { p_id: c.id });
    expect(await coins(a)).toBe(0);
    await fail(as(owner.uid, 'admin_gift_cancel', { p_id: c.id }), 'cancelled');
    // Bittasi qo'yilgan — bekor qilib bo'lmaydi.
    const [p] = await as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: 'house', p_limit: 1 });
    const h = await gift<{ id: number }>(a, 'house', { plot: p!.id, tier: 5 });
    await sql(`update plot_state set places = '{"fence":"fence_brick"}' where plot_id = $1`, [p!.id]);
    expect((await as<Row[]>(owner.uid, 'admin_gifts_list', { p_user: a.uid })).find((g) => g.id === d.id)).toMatchObject({ canCancel: false });
    await fail(as(owner.uid, 'admin_gift_cancel', { p_id: d.id }), 'used');
    await sql(`update plot_state set places = '{}' where plot_id = $1`, [p!.id]);
    await as(owner.uid, 'admin_gift_cancel', { p_id: d.id });
    expect(await owned(a, 'fence_brick')).toBeUndefined();
    expect(Number((await sql("select sold from decor_catalog where id = 'fence_brick'"))[0]?.sold)).toBe(sold - 2);
    await fail(as(owner.uid, 'admin_gift_cancel', { p_id: h.id }), 'not_cancellable');
    // Tanga ishlatilgan (sarflangan) — bekor qilinmaydi.
    const c2 = await gift<{ id: number }>(a, 'coins', { amount: 100 });
    await sql('update profiles set coins = 10 where user_id = $1', [a.uid]);
    await fail(as(owner.uid, 'admin_gift_cancel', { p_id: c2.id }), 'used');
    expect((await sql("select count(*) n from audit_log where action = 'gift:cancel'"))[0]?.n).toBe(2);
    // Bekor qilingan sovg'a qutida ko'rinmaydi.
    expect((await as<Row[]>(a.uid, 'my_gifts')).map((g) => g.id)).not.toContain(c.id);
    await fail(as(a.uid, 'admin_gift_cancel', { p_id: c2.id }), 'forbidden');
  });

  test('tabrik kartasi ko‘rildi — my_gifts_seen', async () => {
    const a = await user();
    await gift(a, 'coins', { amount: 1 });
    expect((await as<Row[]>(a.uid, 'my_gifts'))[0]).toMatchObject({ seen: false });
    await as(a.uid, 'my_gifts_seen');
    expect((await as<Row[]>(a.uid, 'my_gifts'))[0]).toMatchObject({ seen: true });
    expect((await notes(a))).toHaveLength(1);
  });
});
