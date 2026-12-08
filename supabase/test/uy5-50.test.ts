/** 50-qadam: "Pog'onali villa — 5 qavat" (p_uy5) — faqat admin sovg'asi (51-tizim): kotteji bor odamga dizayn almashadi (ruxsat etilgan nuqtadagi bezak qoladi),
 *  yo'q odamga — eng yaqin bo'sh kottej uchastkasi (eski uyi qoladi). Sotuvda yo'q (uy5_sale_enabled), bezak nuqtalari: panjara, darvoza, lavha, old o'ng burchak. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { noteText } from '../../server/src/telegram.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const flag = (key: string, v: unknown): Promise<Row[]> => sql('update settings set value = $2 where key = $1', [key, JSON.stringify(v)]);
interface U { uid: string; tg: number }
const user = async (): Promise<U> => {
  const uid = randomUUID();
  const tg = 950_500 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `uy5u${n}`, p_ref: null, p_telegram: tg, p_instagram: `uy5_${n}` });
  return { uid, tg };
};
interface Place { id: string; mine: boolean; type: string; x: number; z: number; open: boolean; label: string }
let owner: U;
const gift = (to: U, kind: string, payload: Row, message?: string): Promise<Row> =>
  as<Row>(owner.uid, 'admin_gift', { p_user: to.uid, p_kind: kind, p_payload: payload, p_message: message ?? null });
const state = async (plot: string): Promise<Row | undefined> => (await sql('select owner, design, tier, places from plot_state where plot_id = $1', [plot]))[0];
const places = (kind: string, u?: U, limit = 5): Promise<Place[]> => as<Place[]>(owner.uid, 'admin_gift_places', { p_kind: kind, p_user: u?.uid ?? null, p_limit: limit });
/** Burchak nuqtasiga mos bezak (daraxt va h.k.). */
let cornerDecor = '';

beforeAll(async () => {
  db = await openDb();
  owner = await user();
  await sql("update profiles set role = 'admin' where user_id = $1", [owner.uid]);
  await sql('delete from private.owner');
  await sql('insert into private.owner (telegram_id) values ($1)', [owner.tg]);
  await sql("update districts set is_open = true where id in (select district_id from plots where type = 'villa')");
  cornerDecor = (await sql("select id from decor_catalog where 'corner' = any (spots) and not is_archived order by id limit 1"))[0]!.id as string;
});

describe('sozlama', () => {
  test('dizayn ro‘yxatida, o‘chiq; sotuv bayrog‘i sukut bo‘yicha o‘chiq; botdagi nomi "5 qavatli uy"', async () => {
    const d = (await sql("select d from settings, jsonb_array_elements(value -> 'designs') d where key = 'premium' and d ->> 'id' = 'p_uy5'"))[0]?.d;
    expect(d).toMatchObject({ uz: 'Pog‘onali villa — 5 qavat', ru: 'Террасная вилла — 5 этажей', enabled: false, giftUz: '5 qavatli uy', giftRu: '5-этажный дом' });
    expect((await sql("select value, is_public from settings where key = 'uy5_sale_enabled'"))[0]).toEqual({ value: false, is_public: true });
  });
});

describe('sovg‘a (admin_gift design)', () => {
  test('kotteji bor: dizayn almashadi, panjara/burchakdagi bezak qoladi, tomdagi neon qutiga qaytadi', async () => {
    const a = await user();
    const [free] = await places('design', a, 1);
    await gift(a, 'design', { design: 'p_villa', plot: free!.id });
    await gift(a, 'decor', { id: 'fence_wood' });
    await gift(a, 'decor', { id: 'pb_neon' });
    await gift(a, 'decor', { id: cornerDecor });
    await sql('update plot_state set places = $2 where plot_id = $1', [free!.id, JSON.stringify({ fence: 'fence_wood', roof: 'pb_neon', burchak_2: cornerDecor })]);
    const mine = await places('design', a);
    expect(mine[0]).toMatchObject({ id: free!.id, mine: true });
    await gift(a, 'design', { design: 'p_uy5', plot: free!.id });
    expect(await state(free!.id)).toEqual({ owner: a.uid, design: 'p_uy5', tier: 5, places: { fence: 'fence_wood', burchak_2: cornerDecor } });
    // Bezaklar egasida qoladi (qo'yilmagan — qutida).
    expect(Number((await sql("select qty from owned_decor where user_id = $1 and decor_id = 'pb_neon'", [a.uid]))[0]?.qty)).toBe(1);
    expect(Number((await sql('select count(*) n from plot_state where owner = $1', [a.uid]))[0]?.n)).toBe(1);
  });

  test('kotteji yo‘q: eng yaqin bo‘sh kottej uchastkasi, eski uyi o‘z joyida qoladi', async () => {
    const a = await user();
    const [house] = await places('house', undefined, 1);
    await gift(a, 'house', { plot: house!.id, tier: 3 });
    const list = await places('design', a, 10);
    expect(list.every((p) => p.type === 'villa' && !p.mine)).toBe(true);
    const dist = list.filter((p) => p.open).map((p) => p.x * p.x + p.z * p.z);
    expect(dist).toEqual([...dist].sort((x, y) => x - y));
    await gift(a, 'design', { design: 'p_uy5', plot: list[0]!.id });
    expect(await state(list[0]!.id)).toMatchObject({ owner: a.uid, design: 'p_uy5', tier: 5 });
    expect(await state(house!.id)).toMatchObject({ owner: a.uid, design: null, tier: 3 });
  });

  test('oddiy foydalanuvchi sovg‘a qila olmaydi', async () => {
    const a = await user();
    const b = await user();
    const [free] = await places('design', b, 1);
    await expect(as(a.uid, 'admin_gift', { p_user: b.uid, p_kind: 'design', p_payload: { design: 'p_uy5', plot: free!.id } })).rejects.toThrow('forbidden');
    expect(await state(free!.id)).toBeUndefined();
  });

  test('bot xabari: "🎁 Sizga 5 qavatli uy sovg‘a qilindi! <manzil>"; reytingda dizayn bali', async () => {
    const a = await user();
    const [free] = await places('design', a, 1);
    await gift(a, 'design', { design: 'p_uy5', plot: free!.id });
    const out = (await svc<{ kind: string; chat: number; lang: string; data: Record<string, unknown> }[]>('svc_outbox')).filter((r) => r.chat === a.tg && r.kind === 'admin_gift');
    expect(out).toHaveLength(1);
    expect(out[0]!.data).toMatchObject({ kind: 'design', design: 'p_uy5', plot: free!.id, address: free!.label });
    expect(noteText(out[0]!)).toBe(`🎁 Sizga 5 qavatli uy sovg‘a qilindi! ${free!.label}`);
    expect(noteText({ ...out[0]!, lang: 'ru' })).toBe(`🎁 Вам подарили: 5-этажный дом! ${free!.label}`);
    const score = Number((await sql('select score from private.rank_houses() where plot = $1', [free!.id]))[0]?.score);
    expect(score).toBeGreaterThanOrEqual(300);
  });
});

describe('sotuv yo‘q', () => {
  test('bayroq o‘chiq: hatto sozlamada yoqilsa ham sotilmaydi; bayroq yoqilsa — sotiladi', async () => {
    await flag('premium_designs_enabled', true);
    await flag('payments_enabled', true);
    await flag('payments_stars', true);
    await sql("update settings set value = jsonb_set(value, '{designs}', (select jsonb_agg(case when d ->> 'id' = 'p_uy5' then d || '{\"enabled\":true}' else d end) from jsonb_array_elements(value -> 'designs') d)) where key = 'premium'");
    const a = await user();
    const [free] = await places('design', a, 1);
    const order = { p_telegram: a.tg, p_kind: 'plot', p_payload: { plot: free!.id, design: 'p_uy5' } };
    await expect(svc('svc_stars_order', order)).rejects.toThrow('not_for_sale');
    await flag('uy5_sale_enabled', true);
    expect((await svc<Row>('svc_stars_order', order)).stars).toBe(150);
    await flag('uy5_sale_enabled', false);
  });
});

describe('bezak ko‘chirish (my_place_decor)', () => {
  test('5 qavatli uyda: panjara, darvoza, lavha va old o‘ng burchak — mumkin; boshqa nuqta va tomga neon — yo‘q', async () => {
    const a = await user();
    const [free] = await places('design', a, 1);
    await gift(a, 'design', { design: 'p_uy5', plot: free!.id });
    for (const id of ['fence_wood', 'pb_neon', cornerDecor]) await gift(a, 'decor', { id });
    await as(a.uid, 'my_place_decor', { p_plot: free!.id, p_places: { fence: 'fence_wood', burchak_2: cornerDecor } });
    expect((await state(free!.id))?.places).toEqual({ fence: 'fence_wood', burchak_2: cornerDecor });
    await expect(as(a.uid, 'my_place_decor', { p_plot: free!.id, p_places: { burchak_1: cornerDecor } })).rejects.toThrow('wrong_spot');
    await expect(as(a.uid, 'my_place_decor', { p_plot: free!.id, p_places: { roof: 'pb_neon' } })).rejects.toThrow('wrong_spot');
    // Boshqa kottejlarda — avvalgidek: burchak yo'q, tomga neon mumkin.
    const b = await user();
    const [other] = await places('design', b, 1);
    await gift(b, 'design', { design: 'p_villa', plot: other!.id });
    for (const id of ['pb_neon', cornerDecor]) await gift(b, 'decor', { id });
    await as(b.uid, 'my_place_decor', { p_plot: other!.id, p_places: { roof: 'pb_neon' } });
    await expect(as(b.uid, 'my_place_decor', { p_plot: other!.id, p_places: { burchak_2: cornerDecor } })).rejects.toThrow('wrong_spot');
  });
});
