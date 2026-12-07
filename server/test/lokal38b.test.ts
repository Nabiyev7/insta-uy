/** 38b: lokal "Hammasi ochiq" — premium bayroqlari, ochiq mahallalar, mavsum qulfi yo'q; "Serverdek" da asl holat;
 *  ishlab chiqarish yig'ishida "Olish (lokal)" va lokal xarid yo'li yo'q. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, test } from 'vitest';
import { openDb } from '../dev/db.ts';
import { DEFAULT_VILLAS, LOCAL_ALL_OPEN, OPEN_FLAGS, applyCopy, applyModeState, applyOpen, localCopy, restoreSeason } from '../dev/rejim.ts';
import { parseProduct } from '../../packages/shared/src/products.ts';
import { palmaLabels } from '../../apps/web/src/logic/palmaLayout.ts';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const dirs: string[] = [];
afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

describe('"Hammasi ochiq" lokal bazasi', () => {
  test('premium bayroqlari yoqiladi, hamma mahalla ochiq, mavsumi tugagan bezak sotiladi; "Serverdek" da mavsum asliga qaytadi', async () => {
    const db = await openDb();
    const fnDef = async (): Promise<string> => (await db.query<{ d: string }>("select pg_get_functiondef('private.in_season(date,date,date)'::regprocedure) d")).rows[0]!.d;
    const original = await fnDef();
    const outOfSeason = async (): Promise<boolean> => (await db.query<{ s: boolean }>("select private.in_season('2000-01-01', '2000-01-02', '2000-06-01') s")).rows[0]!.s;
    expect(await outOfSeason()).toBe(false);

    await applyOpen(db);
    await applyOpen(db); // takror — xatosiz
    for (const key of OPEN_FLAGS) expect((await db.query<{ v: unknown }>('select value v from settings where key = $1', [key])).rows[0]?.v).toBe(true);
    expect((await db.query<{ n: number }>('select count(*)::int n from districts where not is_open')).rows[0]!.n).toBe(0);
    expect(await outOfSeason()).toBe(true);
    // Katalogda mavsumiy bezak "sotuvda" (onSale) ko'rinadi.
    await db.query("update decor_catalog set season_from = '2000-01-01', season_to = '2000-01-02' where id = (select id from decor_catalog where is_active order by id limit 1)");
    const onSale = (await db.query<{ ok: boolean }>("select bool_and((x ->> 'onSale')::boolean) ok from jsonb_array_elements(public.api_catalog()) x where x ->> 'active' = 'true'")).rows[0]!.ok;
    expect(onSale).toBe(true);

    await applyModeState(db, 'serverdek');
    expect(await outOfSeason()).toBe(false);
    expect(await fnDef()).toBe(original);
    await restoreSeason(db);
    expect(await fnDef()).toBe(original);
  });

  test('44: "Hammasi ochiq" — local_all_open (ommaviy emas); "Serverdek" nusxasidan keyin — o‘chiq', async () => {
    const db = await openDb();
    const flag = async (): Promise<{ v: unknown; p: boolean } | undefined> => (await db.query<{ v: unknown; p: boolean }>('select value v, is_public p from settings where key = $1', [LOCAL_ALL_OPEN])).rows[0];
    expect(await flag()).toBeUndefined(); // migratsiya qo'shmaydi — serverda yo'q
    await applyOpen(db);
    expect(await flag()).toEqual({ v: true, p: false });
    const copy = await localCopy(db);
    await applyCopy(db, copy, true);
    expect((await flag())?.v).toBe(false);
  });

  test('44: eski lokal nusxa (0057 dan oldin) tiklansa ham villa narxlari o‘chmaydi; yo‘qolgan bo‘lsa "Hammasi ochiq" qaytaradi', async () => {
    const db = await openDb();
    const villas = async (): Promise<unknown> => (await db.query<{ v: unknown }>("select value -> 'villas' v from settings where key = 'premium'")).rows[0]?.v;
    expect(await villas()).toEqual(DEFAULT_VILLAS); // sukut migratsiya bilan bir xil
    // Eski nusxa: premium da villas yo'q.
    const copy = await localCopy(db);
    const old = { ...copy, settings: copy.settings.map((r) => (r.key === 'premium' ? { ...r, value: Object.fromEntries(Object.entries(r.value as Record<string, unknown>).filter(([k]) => k !== 'villas')) } : r)) };
    await applyCopy(db, old, false);
    expect(await villas()).toEqual(DEFAULT_VILLAS);
    // Allaqachon yo'qolgan bazada — applyOpen tiklaydi (o'zgartirilgan narxga tegmaydi).
    await db.query("update settings set value = value - 'villas' where key = 'premium'");
    await applyOpen(db);
    expect(await villas()).toEqual(DEFAULT_VILLAS);
    await db.query("update settings set value = jsonb_set(value, '{villas,0,stars}', '120') where key = 'premium'");
    await applyOpen(db);
    expect((await villas() as { stars: number }[])[0]?.stars).toBe(120);
  });
});

describe('lokal xarid kodlari (bot bilan bir xil)', () => {
  test('paket, bezak, premium uy, level', () => {
    expect(parseProduct('pack2')).toEqual({ kind: 'coins', payload: { pack: 2 } });
    expect(parseProduct('d_pb_neon')).toEqual({ kind: 'decor', payload: { id: 'pb_neon' } });
    expect(parseProduct('hd_A12_villa')).toEqual({ kind: 'plot', payload: { plot: 'A12', design: 'p_villa' } });
    expect(parseProduct('t_A12_4')).toEqual({ kind: 'tier', payload: { plot: 'A12', tier: 4 } });
    expect(parseProduct('nimadir')).toBeNull();
  });
  test('Palma yorliqlari: ochiq rejimda "Tez kunda" yo‘q', () => {
    expect(palmaLabels('uz').some((l) => l.text.includes('Tez kunda'))).toBe(true);
    const open = palmaLabels('uz', true).map((l) => l.text);
    expect(open.some((t) => /Tez (kunda|orada)/.test(t))).toBe(false);
    expect(open).toContain('Villalar');
  });
});

const filesIn = (dir: string): string[] => readdirSync(dir).flatMap((f) => { const p = path.join(dir, f); return statSync(p).isDirectory() ? filesIn(p) : [p]; });
describe('ishlab chiqarish yig‘ishi', () => {
  test('"Olish (lokal)", my_admin_purchase va /dev/lot-win saytga kirmaydi', () => {
    const out = mkdtempSync(path.join(tmpdir(), 'lokal38b-build-'));
    dirs.push(out);
    execFileSync(process.execPath, [path.join(ROOT, 'node_modules/vite/bin/vite.js'), 'build', '--outDir', out, '--emptyOutDir', '--logLevel', 'error'], { cwd: path.join(ROOT, 'apps/web'), stdio: 'pipe', env: { ...process.env, NODE_ENV: 'production' } });
    const js = filesIn(out).filter((f) => f.endsWith('.js')).map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(js.length).toBeGreaterThan(100_000);
    for (const bad of ['Olish (lokal)', 'my_admin_purchase', '/dev/lot-win', '/dev/mode', 'local-buy', 'Hammasi ochiq', 'Serverdek']) expect(js.includes(bad), bad).toBe(false);
  }, 300_000);
});
