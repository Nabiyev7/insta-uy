/** 25-qadam: hide_rank — yashirilgan akkaunt reytingning hech bir ro'yxatida yo'q; belgi faqat admin orqali, audit bilan. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const anon = <T = unknown>(fn: string): Promise<T> => rpc(db, 'anon', null, fn, {}) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const person = async (ref: string | null = null): Promise<string> => {
  const uid = randomUUID();
  await svc('svc_profile_create', { p_user: uid, p_login: `yashir${++n}`, p_ref: ref, p_telegram: 880_000 + n, p_instagram: `yashir_${n}` });
  return uid;
};
const claim = async (uid: string): Promise<string> => {
  const plot = (await sql("select id from plots p where type = 'hovli' and district_id in (select id from districts where is_open) and not exists (select 1 from plot_state s where s.plot_id = p.id) order by id limit 1"))[0]!.id as string;
  await as(uid, 'my_claim', { p_plot: plot });
  return plot;
};
const nickOf = async (id: string): Promise<string> => (await sql('select instagram from profiles where user_id = $1', [id]))[0]!.instagram as string;
interface Rankings { readonly popular: Row[]; readonly houses: Row[]; readonly inviters: Row[] }

beforeAll(async () => { db = await openDb(); });

describe('hide_rank', () => {
  test('yashirilgan uy va taklifchi — popular, houses, inviters ro‘yxatlarining hech birida yo‘q; qaytarilsa — bor', async () => {
    const admin = await person();
    await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
    const hidden = await person();
    const plot = await claim(hidden);
    await sql("update plot_state set hearts = 9999, tier = 5, label = 'gold' where plot_id = $1", [plot]);
    const code = (await sql('select ref_code from profiles where user_id = $1', [hidden]))[0]!.ref_code as string;
    for (let i = 0; i < 3; i++) await claim(await person(code));
    const nick = await nickOf(hidden);
    const before = await anon<Rankings>('api_rankings');
    expect(before.popular.map((h) => h.plot)).toContain(plot);
    expect(before.inviters.map((x) => x.nick)).toContain(nick);

    await as(admin, 'admin_user', { p_id: hidden, p_action: 'hide_rank', p_data: { hide: true } });
    const after = await anon<Rankings>('api_rankings');
    for (const list of [after.popular, after.houses]) expect(list.map((h) => h.plot)).not.toContain(plot);
    expect(after.inviters.map((x) => x.nick)).not.toContain(nick);
    expect(await as<Row>(hidden, 'my_rank')).toMatchObject({ hidden: true });
    const audit = await sql("select data from audit_log where action = 'user:hide_rank' order by id desc limit 1");
    expect(audit[0]!.data).toMatchObject({ hide: true, user: hidden });
    const users = await as<Row[]>(admin, 'admin_users', { p_q: '' });
    expect(users.find((u) => u.id === hidden)).toMatchObject({ hide_rank: true });

    await as(admin, 'admin_user', { p_id: hidden, p_action: 'hide_rank', p_data: { hide: false } });
    expect((await anon<Rankings>('api_rankings')).popular.map((h) => h.plot)).toContain(plot);
  });
  test('oddiy foydalanuvchi va moderator belgini qo‘ya olmaydi; noto‘g‘ri qiymat — rad', async () => {
    const admin = await person();
    await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
    const user = await person();
    const mod = await person();
    await sql("update profiles set role = 'moderator', perms = '{users}' where user_id = $1", [mod]);
    await expect(as(user, 'admin_user', { p_id: user, p_action: 'hide_rank', p_data: { hide: true } })).rejects.toThrow();
    await expect(as(mod, 'admin_user', { p_id: user, p_action: 'hide_rank', p_data: { hide: true } })).rejects.toThrow();
    await expect(as(admin, 'admin_user', { p_id: user, p_action: 'hide_rank', p_data: { hide: 'ha' } })).rejects.toThrow();
    expect((await sql('select hide_rank from profiles where user_id = $1', [user]))[0]!.hide_rank).toBe(false);
  });
  test('lively_min_total sozlamasi ochiq (boot) — sukut 50', async () => {
    expect((await sql("select value, is_public from settings where key = 'lively_min_total'"))[0]).toMatchObject({ value: 50, is_public: true });
  });
});
