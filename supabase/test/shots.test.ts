/** 20-qadam (C): "shots" ombori — eski rasmlar ro'yxati (muddat sozlamadan), yangisiga tegilmaydi; hajm, jurnal, admin ko'rinishi. */
import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';

let db: PGlite;
type Row = Record<string, unknown>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const MB = 1024 * 1024;
const shot = (name: string, daysAgo: number, bytes: number, accessedDaysAgo: number | null = null): Promise<Row[]> =>
  sql(`insert into storage.objects (bucket_id, name, created_at, updated_at, last_accessed_at, metadata)
       values ('shots', $1, now() - make_interval(days => $2), now() - make_interval(days => $2), case when $4::int is null then null else now() - make_interval(days => $4::int) end, jsonb_build_object('size', $3::bigint))`,
    [name, daysAgo, bytes, accessedDaysAgo]);

beforeAll(async () => {
  db = await openDb();
});

describe('shots ombori (storage sxemasi yo‘q — lokal emulyator)', () => {
  test('ro‘yxat bo‘sh, holat nol — xato bermaydi', async () => {
    expect(await svc('svc_shots_old')).toEqual([]);
    expect(await svc('svc_shots_done', { p_deleted: 0 })).toMatchObject({ files: 0, bytes: 0, quotaMb: 1024, ttlDays: 30 });
  });
});

describe('shots ombori (Supabase storage.objects bilan)', () => {
  beforeAll(async () => {
    await db.exec(`create schema if not exists storage;
      create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, created_at timestamptz default now(), updated_at timestamptz default now(), last_accessed_at timestamptz, metadata jsonb)`);
    await shot('u1/eski.jpg', 45, 2 * MB);
    await shot('u1/yangi.jpg', 3, 1 * MB);
    await shot('u2/chegarada.jpg', 29, 1 * MB);
    await shot('u2/eski-lekin-ochilgan.jpg', 60, 1 * MB, 5);
    await sql("insert into storage.objects (bucket_id, name, created_at, metadata) values ('ads', 'u1/eski-reklama.jpg', now() - interval '400 days', '{\"size\": 1}')");
  });

  test('30 kundan eski — o‘chiriladi; yangi, 29 kunlik va yaqinda ochilgani — yo‘q; boshqa ombor — yo‘q', async () => {
    expect(await svc('svc_shots_old')).toEqual(['u1/eski.jpg']);
  });
  test('muddat sozlamadan (shots_ttl_days), lekin 7 kundan kam bo‘lmaydi', async () => {
    await sql("update settings set value = '20' where key = 'shots_ttl_days'");
    expect(await svc<string[]>('svc_shots_old')).toEqual(['u1/eski.jpg', 'u2/chegarada.jpg']);
    await sql("update settings set value = '0' where key = 'shots_ttl_days'");
    expect(await svc<string[]>('svc_shots_old')).toEqual(['u1/eski.jpg', 'u2/chegarada.jpg']); // 7 kun: 3 kunlik qoladi
    await sql("update settings set value = '30' where key = 'shots_ttl_days'");
  });
  test('p_limit hurmat qilinadi', async () => {
    await sql("update settings set value = '7' where key = 'shots_ttl_days'");
    expect(await svc<string[]>('svc_shots_old', { p_limit: 1 })).toHaveLength(1);
    await sql("update settings set value = '30' where key = 'shots_ttl_days'");
  });
  test('holat: soni, hajmi, foiz; jurnal yoziladi; admin ko‘radi, oddiy odam — yo‘q', async () => {
    await sql("update settings set value = '5' where key = 'shots_quota_mb'");
    const s = await svc<Row>('svc_shots_done', { p_deleted: 1 });
    expect(s).toMatchObject({ files: 4, bytes: 5 * MB, quotaMb: 5, percent: 100 });
    const admin = randomUUID();
    const plain = randomUUID();
    await svc('svc_profile_create', { p_user: admin, p_login: 'ombor1', p_ref: null, p_telegram: 770_001, p_instagram: 'ombor_1' });
    await svc('svc_profile_create', { p_user: plain, p_login: 'ombor2', p_ref: null, p_telegram: 770_002, p_instagram: 'ombor_2' });
    await sql("update profiles set role = 'admin' where user_id = $1", [admin]);
    const a = await as<Row>(admin, 'admin_shots_stats');
    expect(a).toMatchObject({ files: 4, quotaMb: 5, ttlDays: 30 });
    expect((a.last as Row).deleted).toBe(1);
    await expect(as(plain, 'admin_shots_stats')).rejects.toThrow();
    await expect(as(plain, 'svc_shots_old')).rejects.toThrow();
  });
});
