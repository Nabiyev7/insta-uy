/** 37-qadam (37b): Palma orol — eski 195 villa uchastkasi olib tashlangan (ID'lar joyida), orolning yangi uchastkalari yopiq, qulflar. */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb, rpc } from '../../server/dev/db.ts';
import { decodePlan, type EncodedPlan } from '../../packages/shared/src/index.ts';
import { PALMA_PLOTS, palmaRemoved } from '../../packages/shared/src/palma/index.ts';

let db: PGlite;
type Row = Record<string, unknown>;
const sql = async (q: string, p: unknown[] = []): Promise<Row[]> => (await db.query<Row>(q, p)).rows;
const as = <T = unknown>(uid: string, fn: string, args: Row = {}): Promise<T> => rpc(db, 'authenticated', uid, fn, args) as Promise<T>;
const svc = <T = unknown>(fn: string, args: Row = {}): Promise<T> => rpc(db, 'service_role', null, fn, args) as Promise<T>;
const plan = decodePlan(JSON.parse(readFileSync(new URL('../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
const removed = palmaRemoved(plan);

beforeAll(async () => {
  db = await openDb();
  await sql('update districts set is_open = true');
  for (const k of ['payments_enabled', 'free_claim_enabled']) await sql('update settings set value = $2 where key = $1', [k, 'true']);
});

describe('Palma orol (baza)', () => {
  test('eski uchastkalar joyida (5000 ta), 195 tasi olib tashlangan — ro‘yxat sayt bilan bir xil', async () => {
    expect(Number((await sql('select count(*) n from plots'))[0]?.n)).toBe(5000);
    const rows = (await sql('select plot_id from plots_removed order by plot_id')).map((r) => r.plot_id);
    expect(rows).toEqual([...removed].sort());
    expect(Number((await sql("select count(*) n from plots p join plots_removed r on r.plot_id = p.id where p.type <> 'villa'"))[0]?.n)).toBe(0);
  });

  test('37b: yangi uchastkalar (124 ta, 0053) — ID va joylari sayt bilan bir xil, eski 246 ta ro‘yxat qolmagan', async () => {
    const rows = await sql('select id, frond, n, x::float8 x, z::float8 z, w::float8 w, d::float8 d from palma_plots order by id');
    expect(rows).toHaveLength(PALMA_PLOTS.length);
    expect(PALMA_PLOTS.length).toBe(124);
    const byId = new Map(PALMA_PLOTS.map((p) => [p.id, p]));
    for (const r of rows) {
      const p = byId.get(String(r.id));
      expect(p).toBeDefined();
      expect([r.frond, r.n, r.x, r.z, r.w, r.d]).toEqual([p?.frond, p?.n, p?.x, p?.z, p?.w, p?.d]);
    }
  });

  test('qulf: olib tashlangan va yangi ro‘yxatlarni o‘zgartirib/o‘chirib bo‘lmaydi', async () => {
    await expect(sql("update palma_plots set x = 0 where id = 'PO-B01-01'")).rejects.toThrow(/locked_master_plan/);
    await expect(sql("delete from plots_removed where plot_id = $1", [removed[0]])).rejects.toThrow(/locked_master_plan/);
    await expect(sql('delete from plots where id = $1', [removed[0]])).rejects.toThrow(/locked_master_plan/);
  });

  test('olib tashlangan uchastkani olib/bron qilib bo‘lmaydi; yangi uchastkalar sotuvda emas', async () => {
    const uid = randomUUID();
    await svc('svc_profile_create', { p_user: uid, p_login: 'palma1', p_ref: null, p_telegram: 991_001, p_instagram: 'palma_1' });
    await expect(as(uid, 'my_claim', { p_plot: removed[0] })).rejects.toThrow();
    await expect(sql("insert into plot_state (plot_id, status, owner) values ($1, 'owned', $2)", [removed[1], uid])).rejects.toThrow(/plot_removed/);
    await expect(as(uid, 'my_claim', { p_plot: 'PO-B01-01' })).rejects.toThrow();
    // Buyurtma (bron) yo'li ham yopiq: buyurtma ham saqlanmaydi.
    await expect(as(uid, 'my_order', { p_kind: 'plot', p_payload: { plot: removed[2] } })).rejects.toThrow();
    await expect(sql("insert into hearts (plot_id, user_id) values ($1, $2)", [removed[3], uid])).rejects.toThrow(/plot_removed/);
    expect(Number((await sql("select count(*) n from orders where payload ->> 'plot' = any($1)", [removed]))[0]?.n)).toBe(0);
    expect(Number((await sql('select count(*) n from plot_state s join plots_removed r on r.plot_id = s.plot_id'))[0]?.n)).toBe(0);
  });

  test('palma_villas_open: 45-qadamdan saytda yoqiq (0058) va hammaga ko‘rinadi', async () => {
    expect((await sql("select value, is_public from settings where key = 'palma_villas_open'"))[0]).toEqual({ value: true, is_public: true });
  });
});
