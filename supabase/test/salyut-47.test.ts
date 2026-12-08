/** 47-qadam: haqiqiy otashin salyut — egasining o'z uyi ustida (uyi yo'q — minora, plot = null), matnsiz, navbatsiz, 1 soat (nik turadi, shou takrorlanadi).
 *  Eski 24 soatlik yozuv (banner) yo'q; faollar ro'yxati (api_salute) sahifa va jonli server uchun; nik so'z filtridan o'tmasa — niksiz. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const anon = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'anon', null, fn, args) as Promise<T>;
interface U { uid: string; tg: number; nick: string }
const user = async (coins = 5000): Promise<U> => {
  const uid = randomUUID();
  const tg = 947_000 + ++n;
  await svc('svc_profile_create', { p_user: uid, p_login: `sal47u${n}`, p_ref: null, p_telegram: tg, p_instagram: `sal47_${n}` });
  await sql('update profiles set coins = $2 where user_id = $1', [uid, coins]);
  return { uid, tg, nick: `sal47_${n}` };
};
interface Salute { id: number; plot: string | null; nick: string | null; starts: string; ends: string }
const freePlot = async (type = 'hovli'): Promise<string> =>
  (await sql("select p.id from plots p join districts d on d.id = p.district_id where p.type = $1 and d.is_open and not exists (select 1 from plot_state s where s.plot_id = p.id) order by p.id limit 1", [type]))[0]!.id as string;
const giveHouse = async (u: U, type = 'hovli', at = 'now()'): Promise<string> => {
  const plot = await freePlot(type);
  await sql(`insert into plot_state (plot_id, status, owner, instagram, tier, claimed_at) values ($1, 'owned', $2, $3, 2, ${at})`, [plot, u.uid, u.nick]);
  return plot;
};
const buy = async (u: U): Promise<Salute> => (await as<{ salute: Salute }>(u.uid, 'my_salute_coins')).salute;

beforeAll(async () => {
  db = await openDb();
  await sql("update settings set value = 'true' where key = 'coins_enabled'");
});

describe('salyut joyi va vaqti', () => {
  test('o‘z uyi ustida, darhol, 1 soat; bir nechta uyi bo‘lsa — birinchisi (kvartira oxirida)', async () => {
    const a = await user();
    const first = await giveHouse(a, 'hovli', "now() - interval '2 days'");
    await giveHouse(a, 'hovli', "now() - interval '1 day'");
    const s = await buy(a);
    expect(s).toMatchObject({ plot: first, nick: a.nick });
    expect(Date.parse(s.ends) - Date.parse(s.starts)).toBe(3600_000);
    expect(Math.abs(Date.parse(s.starts) - Date.now())).toBeLessThan(60_000);
  });

  test('uyi yo‘q — minora ustida (plot = null)', async () => {
    const a = await user();
    expect(await buy(a)).toMatchObject({ plot: null, nick: a.nick });
  });

  test('navbatsiz: bir vaqtda bir nechta faol salyut; hammaga (anon) ro‘yxat, jonli server uchun svc', async () => {
    const [a, b] = [await user(), await user()];
    await giveHouse(b);
    const [sa, sb] = [await buy(a), await buy(b)];
    const list = await anon<Salute[]>('api_salute');
    expect(list.map((x) => x.id)).toEqual(expect.arrayContaining([sa.id, sb.id]));
    expect(sa.starts.slice(0, 16)).toBe(sb.starts.slice(0, 16));
    expect(await svc<Salute[]>('svc_salutes_active')).toEqual(list);
    await expect(as(a.uid, 'svc_salutes_active')).rejects.toThrow();
  });

  test('1 soatdan keyin ro‘yxatda yo‘q', async () => {
    const a = await user();
    const s = await buy(a);
    await sql("update salutes set starts_at = now() - interval '61 minutes', ends_at = now() - interval '1 minute' where id = $1", [s.id]);
    expect((await anon<Salute[]>('api_salute')).some((x) => x.id === s.id)).toBe(false);
  });

  test('nik so‘z filtridan o‘tmasa — niksiz (faqat otashin)', async () => {
    const a = await user();
    const root = (await sql('select root from private.banned where whole_word limit 1'))[0]?.root as string | undefined;
    if (!root) return;
    await sql('update profiles set instagram = $2 where user_id = $1', [a.uid, root]);
    expect((await buy(a)).nick).toBeNull();
  });
});

describe('narx va to‘lov', () => {
  test('tanga: narx o‘zgarmagan, matn so‘ralmaydi (eski mijoz matni — e’tiborsiz)', async () => {
    const a = await user(5000);
    const r = await as<{ coins: number; salute: Salute }>(a.uid, 'my_salute_coins', { p_text: 'https://reklama.uz' });
    expect(r.coins).toBe(4500);
    expect((await sql('select text from salutes where id = $1', [r.salute.id]))[0]?.text).toBe('');
  });

  test('bot (Stars): matnsiz buyurtma, nomi "Salyut"; to‘langach uy ustida', async () => {
    await sql("update settings set value = 'true' where key in ('payments_enabled', 'payments_stars')");
    const a = await user(0);
    const plot = await giveHouse(a);
    const o = await svc<Row>('svc_stars_order', { p_telegram: a.tg, p_kind: 'salute', p_payload: {} });
    expect(o).toMatchObject({ title: 'Salyut', stars: 25 });
    await svc('svc_payment', { p_provider: 'stars', p_external: `s47_${n}`, p_amount: o.stars, p_order: o.id });
    expect((await sql('select plot_id from salutes where user_id = $1', [a.uid]))[0]?.plot_id).toBe(plot);
  });

  test('takror oralig‘i — ochiq sozlama salute_repeat_min (10)', async () => {
    expect((await sql("select value, is_public from settings where key = 'salute_repeat_min'"))[0]).toEqual({ value: 10, is_public: true });
  });
});
