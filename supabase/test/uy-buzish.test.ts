/** 39-qadam: egasi-admin saytda o'z uyini buzadi; oddiy foydalanuvchi ham, admin boshqaning uyini ham — yo'q. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const user = async (role = 'user'): Promise<string> => {
  const uid = randomUUID();
  await svc('svc_profile_create', { p_user: uid, p_login: `buz${++n}`, p_ref: null, p_telegram: 980_000 + n, p_instagram: `buz_${n}` });
  await sql('update profiles set role = $2 where user_id = $1', [uid, role]);
  return uid;
};
const freePlot = async (): Promise<string> => (await sql("select id from plots p where type = 'hovli' and not exists (select 1 from plot_state s where s.plot_id = p.id) and not exists (select 1 from plots_removed r where r.plot_id = p.id) order by id limit 1"))[0]!.id as string;
const stateOf = async (plot: string): Promise<Row[]> => sql('select owner from plot_state where plot_id = $1', [plot]);

beforeAll(async () => { db = await openDb(); });

describe('uyni buzish (my_demolish)', () => {
  test('oddiy foydalanuvchi o‘z uyini ham buza olmaydi', async () => {
    const u = await user();
    const plot = await freePlot();
    await as(u, 'my_claim', { p_plot: plot });
    await expect(as(u, 'my_demolish', { p_plot: plot })).rejects.toThrow('forbidden');
    // admin_plot ham yopiq.
    await expect(as(u, 'admin_plot', { p_plot: plot, p_action: 'release' })).rejects.toThrow('forbidden');
    expect(await stateOf(plot)).toHaveLength(1);
  });
  test('admin boshqaning uyini saytdan buza olmaydi', async () => {
    const admin = await user('admin');
    const other = await user();
    const plot = await freePlot();
    await as(other, 'my_claim', { p_plot: plot });
    await expect(as(admin, 'my_demolish', { p_plot: plot })).rejects.toThrow('not_owner');
    await expect(as(admin, 'my_demolish', { p_plot: await freePlot() })).rejects.toThrow('not_owner');
    expect(await stateOf(plot)).toEqual([{ owner: other }]);
  });
  test('admin o‘z uyini buzadi — uchastka bo‘sh, tarixda yozuv, profil yangilanadi', async () => {
    const admin = await user('admin');
    const plot = await freePlot();
    await as(admin, 'my_claim', { p_plot: plot });
    expect(((await as<{ plots: { plot: string }[] }>(admin, 'my_profile')).plots).map((p) => p.plot)).toContain(plot);
    await as(admin, 'my_demolish', { p_plot: plot });
    expect(await stateOf(plot)).toHaveLength(0);
    expect(((await as<{ plots: { plot: string }[] }>(admin, 'my_profile')).plots).map((p) => p.plot)).not.toContain(plot);
    expect(await sql('select from_user, reason from ownership_log where plot_id = $1 order by id desc limit 1', [plot])).toEqual([{ from_user: admin, reason: 'admin' }]);
    expect(await sql("select 1 from audit_log where action = 'plot:release' and data ->> 'plot' = $1", [plot])).toHaveLength(1);
    expect(((await as<Row>(admin, 'api_plot', { p_plot: plot })).status)).toBe('free');
  });
});
