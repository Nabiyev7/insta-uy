/** 20-qadam (D): kunlik faollikni jonli server to'plab yozadi — daily_active (tumanlar bilan), last_seen; noto'g'ri qatorlar e'tiborsiz. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
let n = 0;
type Row = Record<string, unknown>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const person = async (): Promise<string> => {
  const uid = randomUUID();
  await svc('svc_profile_create', { p_user: uid, p_login: `yuk${++n}`, p_ref: null, p_telegram: 880_000 + n, p_instagram: `yuk_${n}` });
  return uid;
};
const days = async (uid: string): Promise<number[]> => (await sql('select district_id from daily_active where user_id = $1 and day = current_date order by 1', [uid])).map((r) => r.district_id as number);

beforeAll(async () => { db = await openDb(); });

describe('svc_presence', () => {
  test('bir to‘plamda ko‘p odam: umumiy (0) va kirgan tumanlari; last_seen yangilanadi; takror — ikki marta yozilmaydi', async () => {
    const [a, b] = [await person(), await person()];
    await sql("update profiles set last_seen = now() - interval '40 days' where user_id = any($1)", [[a, b]]);
    expect(await svc('svc_presence', { p_rows: [{ u: a, d: [3, 7] }, { u: b, d: [] }] })).toBe(2);
    expect(await days(a)).toEqual([0, 3, 7]);
    expect(await days(b)).toEqual([0]);
    const seen = await sql("select count(*)::int n from profiles where user_id = any($1) and last_seen > now() - interval '1 minute'", [[a, b]]);
    expect(seen).toEqual([{ n: 2 }]);
    await svc('svc_presence', { p_rows: [{ u: a, d: [3] }] });
    expect(await days(a)).toEqual([0, 3, 7]);
  });
  test('"3 ta tumanni aylan" vazifasi shu ma‘lumotdan ishlaydi (my_ping bilan bir xil jadval)', async () => {
    const a = await person();
    await svc('svc_presence', { p_rows: [{ u: a, d: [1, 2, 5] }] });
    expect((await sql('select count(distinct district_id)::int n from daily_active where user_id = $1 and day = current_date and district_id > 0', [a]))[0]!.n).toBe(3);
  });
  test('noto‘g‘ri qatorlar e‘tiborsiz: begona ID, tuman 13, matn; bloklangan; juda katta to‘plam — xato', async () => {
    const a = await person();
    const banned = await person();
    await sql('update profiles set is_banned = true where user_id = $1', [banned]);
    await svc('svc_presence', { p_rows: [{ u: a, d: [13, 'x', -1, 4] }, { u: 'salom', d: [1] }, { u: randomUUID(), d: [2] }, { u: banned, d: [1] }, 'yomon'] });
    expect(await days(a)).toEqual([0, 4]);
    expect(await days(banned)).toEqual([]);
    await expect(svc('svc_presence', { p_rows: { u: a } })).rejects.toThrow('bad_format');
    await expect(svc('svc_presence', { p_rows: Array.from({ length: 5001 }, () => ({ u: a, d: [] })) })).rejects.toThrow('bad_format');
  });
  test('faqat server: oddiy odam chaqira olmaydi', async () => {
    const a = await person();
    await expect(as(a, 'svc_presence', { p_rows: [{ u: a, d: [1] }] })).rejects.toThrow();
  });
});
