/** 22-qadam (B): yangi reyting — admin/xodim uylari va takliflari yo'q, mahallalar va ball yo'q, "Siz" qatori (my_rank). */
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
  await svc('svc_profile_create', { p_user: uid, p_login: `reyting${++n}`, p_ref: ref, p_telegram: 990_000 + n, p_instagram: `reyting_${n}` });
  return uid;
};
const claim = async (uid: string): Promise<string> => {
  const plot = (await sql("select id from plots p where type = 'hovli' and district_id in (select id from districts where is_open) and not exists (select 1 from plot_state s where s.plot_id = p.id) order by id limit 1"))[0]!.id as string;
  await as(uid, 'my_claim', { p_plot: plot });
  return plot;
};
interface Rankings { readonly popular: Row[]; readonly houses: Row[]; readonly inviters: Row[] }

beforeAll(async () => { db = await openDb(); });

describe('api_rankings', () => {
  test('admin va moderator uyi — har qanday yurak/ball bilan ham ro‘yxatda yo‘q; oddiy odam — bor', async () => {
    const admin = await person();
    const mod = await person();
    const user = await person();
    const [pa, pm, pu] = [await claim(admin), await claim(mod), await claim(user)];
    await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
    await sql("update profiles set role = 'moderator' where user_id = $1", [mod]);
    await sql("update plot_state set hearts = 9999, tier = 5, label = 'gold' where plot_id = any($1)", [[pa, pm]]);
    await sql('update plot_state set hearts = 3 where plot_id = $1', [pu]);
    const r = await anon<Rankings>('api_rankings');
    for (const list of [r.popular, r.houses]) {
      expect(list.map((h) => h.plot)).not.toContain(pa);
      expect(list.map((h) => h.plot)).not.toContain(pm);
    }
    expect(r.popular.map((h) => h.plot)).toContain(pu);
  });
  test('mahallalar va ball yo‘q; hashamatlida bezaklar soni va level; 20 tadan ko‘p emas', async () => {
    const r = await anon<Rankings & Row>('api_rankings');
    expect(r).not.toHaveProperty('districts');
    expect(r.houses.length).toBeLessThanOrEqual(20);
    for (const h of r.houses) {
      expect(h).not.toHaveProperty('score');
      expect(h).toHaveProperty('decor');
      expect(h).toHaveProperty('tier');
    }
  });
  test('taklif: admin taklifchi sifatida yo‘q; oddiy taklifchining uyi va leveli bor', async () => {
    const admin = await person();
    await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
    const host = await person();
    await claim(host);
    const ref = (id: string): Promise<string> => sql('select ref_code from profiles where user_id = $1', [id]).then((x) => x[0]!.ref_code as string);
    const [ra, rh] = [await ref(admin), await ref(host)];
    for (let i = 0; i < 2; i++) await claim(await person(ra));
    await claim(await person(rh));
    const nickOf = async (id: string): Promise<string> => (await sql('select instagram from profiles where user_id = $1', [id]))[0]!.instagram as string;
    const r = await anon<Rankings>('api_rankings');
    expect(r.inviters.map((x) => x.nick)).not.toContain(await nickOf(admin));
    const hostNick = await nickOf(host);
    const mine = r.inviters.find((x) => x.nick === hostNick);
    expect(mine).toMatchObject({ n: 1, tier: 1 });
    expect(mine?.plot).toBeTruthy();
  });
});

describe('my_rank', () => {
  test('o‘rni, qiymati; yuraksiz uy — "yana 1" (ro‘yxatga kirish); uyi yo‘q — hasHouse=false; xodim — staff', async () => {
    const u = await person();
    const plot = await claim(u);
    const zero = await as<Row>(u, 'my_rank');
    expect(zero).toMatchObject({ hasHouse: true });
    expect(zero.popular).toMatchObject({ place: null, value: 0, need: 1 });
    await sql('update plot_state set hearts = 2 where plot_id = $1', [plot]);
    const two = await as<Row>(u, 'my_rank');
    expect((two.popular as Row).value).toBe(2);
    expect((two.popular as Row).place).toBeGreaterThan(0);
    expect(two.houses).toMatchObject({ value: 0 });
    const homeless = await person();
    expect(await as<Row>(homeless, 'my_rank')).toMatchObject({ hasHouse: false, popular: null, houses: null, inviters: null });
    await sql("update profiles set role = 'admin' where user_id = $1", [homeless]);
    expect(await as<Row>(homeless, 'my_rank')).toEqual({ staff: true });
  });
  test('20-o‘rindan pastda — 20-o‘ringa yetish uchun qancha kerak', async () => {
    for (let i = 0; i < 22; i++) {
      const p = await claim(await person());
      await sql('update plot_state set hearts = $2 where plot_id = $1', [p, 50 + i]);
    }
    const u = await person();
    const plot = await claim(u);
    await sql('update plot_state set hearts = 10 where plot_id = $1', [plot]);
    const r = (await as<Row>(u, 'my_rank')).popular as Row;
    const t20 = (await anon<Rankings>('api_rankings')).popular[19]!.hearts as number;
    expect(r.place).toBeGreaterThan(20);
    expect(r.need).toBe(t20 - 10 + 1);
  });
  test('mehmon chaqira olmaydi', async () => {
    await expect(anon('my_rank')).rejects.toThrow();
  });
});
