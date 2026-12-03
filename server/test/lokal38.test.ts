/** 38-qadam: lokal ↔ server 1ga 1 — soxta aholi, "Hammasi ochiq"/"Serverdek" rejimi, chiqarish qoidalari, versiya, farq hisoboti. */
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { openDb } from '../dev/db.ts';
import { clearAholi, readPalmaOwners, seedAholi } from '../dev/aholi.ts';
import { applyCopy, localCopy, type Copy } from '../dev/rejim.ts';
import { handle } from '../src/app.ts';
import type { Ctx } from '../src/types.ts';
import { destructiveSql, failText, hasDemoData, plainTitle, successText } from '../../packages/shared/scripts/chiqar-qoidalar.ts';
import { commitVersion } from '../../packages/shared/scripts/versiya.ts';
// @ts-expect-error — .mjs skript (turlarsiz)
import { report } from '../../scripts/farq.mjs';

const dirs: string[] = [];
const tmp = (): string => { const d = mkdtempSync(path.join(tmpdir(), 'lokal38-')); dirs.push(d); return d; };
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

describe('soxta aholi (faqat lokal)', () => {
  test('~300 uy, hammasi demo_, premium, auksion g‘olibi, Palma egalari; ikkinchi marta qo‘shilmaydi', async () => {
    const db = await openDb();
    const data = tmp();
    const made = await seedAholi(db, data);
    expect(made).not.toBeNull();
    expect(made!.houses).toBeGreaterThanOrEqual(250);
    expect(made!.houses).toBeLessThanOrEqual(300);
    expect(made!.premium).toBeGreaterThanOrEqual(20);
    expect(made!.lots).toBe(3);
    const { rows } = await db.query<{ n: number; bad: number; tiers: number; gold: number }>(
      "select count(*)::int n, count(*) filter (where instagram not like 'demo\\_%' escape '\\')::int bad, count(distinct tier)::int tiers, count(*) filter (where label = 'gold')::int gold from plot_state where status = 'owned'",
    );
    expect(rows[0]).toMatchObject({ n: made!.houses, bad: 0, tiers: 5 });
    expect(rows[0]!.gold).toBeGreaterThan(0);
    expect((await db.query("select 1 from lots where instagram like 'demo\\_%' escape '\\'")).rows).toHaveLength(3);
    const palma = readPalmaOwners(data);
    expect(Object.keys(palma).length).toBeGreaterThan(5);
    expect(Object.values(palma).every((n) => n.startsWith('demo_'))).toBe(true);
    expect(await seedAholi(db, data)).toBeNull();
    await clearAholi(db);
    expect((await db.query("select 1 from plot_state where owner is not null")).rows).toHaveLength(0);
    expect((await seedAholi(db, data))?.houses).toBe(made!.houses);
  });
});

describe('lokal rejim', () => {
  test('"Serverdek": serverdagi sozlama/katalog qo‘yiladi, lokal admin egasi emas; "Hammasi ochiq": avvalgi holat qaytadi', async () => {
    const db = await openDb();
    await db.query("insert into auth.users (id, email, password) values ('22222222-2222-2222-2222-222222222222', 'admin@x', 'x:y')");
    await db.query("insert into profiles (user_id, login, ref_code, role) values ('22222222-2222-2222-2222-222222222222', 'admin', 'adminref', 'admin')");
    const isOwner = async (): Promise<boolean> => (await db.query<{ o: boolean }>("select private.is_owner(p) o from profiles p where login = 'admin'")).rows[0]!.o;
    expect(await isOwner()).toBe(true);
    const before = await localCopy(db);
    const server: Copy = {
      ...before,
      settings: [{ key: 'payments_enabled', value: true, is_public: true }, { key: 'premium_designs_enabled', value: true, is_public: true }],
      decor_catalog: before.decor_catalog.slice(1).map((r) => ({ ...r, price_coins: 777 })),
      districts: before.districts.map((d) => ({ ...d, is_open: d.id === 1 })),
    };
    await applyCopy(db, server, true);
    expect(await isOwner()).toBe(false);
    const setting = async (k: string): Promise<unknown> => (await db.query<{ value: unknown }>('select value from settings where key = $1', [k])).rows[0]?.value;
    expect(await setting('premium_designs_enabled')).toBe(true);
    const first = String(before.decor_catalog[0]!.id);
    expect((await db.query<{ a: boolean }>('select is_active a from decor_catalog where id = $1', [first])).rows[0]!.a).toBe(false);
    expect((await db.query<{ n: number }>('select count(*)::int n from decor_catalog where price_coins = 777')).rows[0]!.n).toBe(server.decor_catalog.length);
    expect((await db.query<{ n: number }>('select count(*)::int n from districts where is_open')).rows[0]!.n).toBe(1);

    await applyCopy(db, before, false);
    expect(await isOwner()).toBe(true);
    // Lokalda egasi (Telegram) yozilgan bo'lsa — qaytganda o'sha tiklanadi.
    await db.query("update profiles set telegram_id = 555 where login = 'admin'");
    await db.query('insert into private.owner (id, telegram_id) values (true, 555)');
    const withOwner = await localCopy(db);
    await applyCopy(db, server, true);
    expect(await isOwner()).toBe(false);
    await applyCopy(db, withOwner, false);
    expect(await isOwner()).toBe(true);
    expect((await db.query<{ t: number }>('select telegram_id::int t from private.owner')).rows[0]?.t).toBe(555);
    const after = await localCopy(db);
    expect(after.settings.find((r) => r.key === 'premium_designs_enabled')?.value).toEqual(before.settings.find((r) => r.key === 'premium_designs_enabled')?.value);
    expect(after.decor_catalog.find((r) => r.id === first)?.is_active).toBe(before.decor_catalog[0]!.is_active);
  });
});

describe('chiqarish qoidalari', () => {
  test('migratsiya faqat qo‘shuvchi bo‘lishi kerak', () => {
    expect(destructiveSql('alter table public.x add column y int; create table z (id int);')).toEqual([]);
    expect(destructiveSql('alter function private.f(text) rename to f_v22; drop function if exists g();')).toEqual([]);
    expect(destructiveSql('-- drop table eski\ncreate index i on t (a);')).toEqual([]);
    expect(destructiveSql('drop table public.orders;')).toHaveLength(1);
    expect(destructiveSql('alter table public.x drop column y;')).toHaveLength(1);
    expect(destructiveSql('alter table public.x rename column a to b;')).toHaveLength(1);
    expect(destructiveSql('alter table public.x alter column a type bigint;')).toHaveLength(1);
    expect(destructiveSql('truncate public.orders;')).toHaveLength(1);
    expect(destructiveSql('drop view public.v;')).toHaveLength(1);
    expect(destructiveSql('alter table public.x alter column a set not null;')).toHaveLength(1);
    expect(destructiveSql('delete from public.palma_plots; insert into public.palma_plots values (1);')).toEqual([]);
    expect(destructiveSql('create trigger t before truncate on public.plots for each statement execute function f();')).toEqual([]);
  });
  test('soxta aholi migratsiyada bo‘lmasin', () => {
    expect(hasDemoData("insert into plot_state (instagram) values ('demo_aziz');")).toBe(true);
    expect(hasDemoData('-- demo_ yo‘q\nselect 1;')).toBe(false);
  });
  test('bot xabarlari: commit sarlavhalari turisiz, ko‘p bo‘lsa qisqaradi', () => {
    expect(plainTitle('594e169 fix: 37b — 124 villa')).toBe('37b — 124 villa');
    expect(plainTitle('feat(admin)!: versiya')).toBe('versiya');
    const ok = successText('v-594e169', Array.from({ length: 20 }, (_, i) => `qadam ${i}`));
    expect(ok.startsWith('✅ Serverga chiqdi: v-594e169')).toBe(true);
    expect(ok).toContain('… yana 5 ta');
    expect(successText('v-1', [])).toContain('(kod o‘zgarmadi)');
    expect(failText('v-2', 'xarita', 'v-1', true)).toContain('orqaga qaytarildi (v-1)');
    expect(failText('v-2', 'testlar', null, false)).toContain('Sayt va admin o‘zgarmadi');
    expect(failText('v-2', 'prod', 'v-1', false, true)).toContain('qo‘lda tekshirish');
    expect(failText('v-2', 'prod', 'v-1', true, true)).toContain('Render');
  });
});

describe('versiya', () => {
  test('Pages yig‘ishida commitdan; lokalda git (o‘zgarish bo‘lsa "+")', () => {
    expect(commitVersion('.', { CF_PAGES_COMMIT_SHA: '594e169abcdef' })).toBe('v-594e169');
    expect(commitVersion(process.cwd(), {})).toMatch(/^v-[0-9a-f]{7}\+?$/);
    expect(commitVersion(tmp(), {})).toBe('v-nomalum');
  });
  test('Worker GET /version', async () => {
    const ctx = { env: { VERSION: 'v-594e169', ALLOWED_ORIGINS: '' } } as unknown as Ctx;
    const res = await handle(new Request('http://x/version'), ctx, () => undefined);
    expect(await res.json()).toEqual({ version: 'v-594e169' });
  });
});

describe('npm run farq hisoboti', () => {
  const base = { branch: 'main', local: 'v-abc1234', localSha: 'abc1234', dirty: [], site: 'v-abc1234', admin: 'v-abc1234', worker: 'v-abc1234', siteCommit: 'abc1234', adminCommit: 'abc1234', notOnServer: [], onServerNotLocal: [], originAhead: 0, migrations: [], vars: { worker: [], vite: [], local: [] } };
  test('hammasi bir xil — "FARQ YO‘Q"', () => {
    const r = report(base) as { text: string; isSame: boolean };
    expect(r.isSame).toBe(true);
    expect(r.text).toContain('FARQ YO‘Q');
  });
  test('qo‘llanmagan migratsiya, eski Worker yoki yetishmagan o‘zgaruvchi — "FARQ BOR" (qiymat emas, nom)', () => {
    for (const diff of [{ migrations: ['0053_palma_37b.sql'] }, { worker: 'v-0000000' }, { vars: { worker: ['HASH_SECRET'], vite: [], local: [] } }, { dirty: ['M apps/x.ts'] }]) {
      const r = report({ ...base, ...diff }) as { text: string; isSame: boolean };
      expect(r.isSame).toBe(false);
    }
    expect((report({ ...base, vars: { worker: ['HASH_SECRET'], vite: [], local: [] } }) as { text: string }).text).toContain('HASH_SECRET');
  });
});
