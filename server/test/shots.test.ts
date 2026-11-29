/** 20-qadam (C): kunlik foto ombori tozalash — eski rasmlar Storage API orqali o'chiriladi, 80 % dan oshsa adminga xabar. */
import { describe, expect, test } from 'vitest';
import { cleanShots, shotsAlertText } from '../src/shots.ts';
import type { Ctx } from '../src/types.ts';

const stats = (percent: number): Record<string, number> => ({ files: 10, bytes: 900 * 1024 * 1024, quotaMb: 1024, percent, ttlDays: 30 });
const fakeCtx = (batches: readonly (readonly string[])[], percent: number, admin = '680'): { ctx: Ctx; deleted: string[][]; sent: string[]; done: unknown[] } => {
  const deleted: string[][] = [];
  const sent: string[] = [];
  const done: unknown[] = [];
  let i = 0;
  const db = {
    rpc: async (fn: string, args: Record<string, unknown>) => {
      if (fn === 'svc_shots_old') return batches[i++] ?? [];
      if (fn === 'svc_shots_done') { done.push(args.p_deleted); return stats(percent); }
      throw new Error(fn);
    },
    deleteFiles: async (_bucket: string, paths: readonly string[]) => { deleted.push([...paths]); },
  };
  const tg = { send: async (_chat: number, text: string) => { sent.push(text); } };
  return { ctx: { env: { ADMIN_TELEGRAM_ID: admin }, db, tg } as unknown as Ctx, deleted, sent, done };
};

describe('cleanShots', () => {
  test('eski rasmlar o‘chiriladi, jurnalga soni yoziladi; 80 % dan kam — xabar yo‘q', async () => {
    const f = fakeCtx([['a/1.jpg', 'b/2.jpg']], 40);
    expect((await cleanShots(f.ctx)).deleted).toBe(2);
    expect(f.deleted).toEqual([['a/1.jpg', 'b/2.jpg']]);
    expect(f.done).toEqual([2]);
    expect(f.sent).toEqual([]);
  });
  test('1 000 talik partiyalar ketma-ket; bo‘sh ro‘yxatda o‘chirish chaqirilmaydi', async () => {
    const full = Array.from({ length: 1000 }, (_, k) => `u/${k}.jpg`);
    const f = fakeCtx([full, ['u/oxirgi.jpg']], 10);
    expect((await cleanShots(f.ctx)).deleted).toBe(1001);
    expect(f.deleted).toHaveLength(2);
    const g = fakeCtx([], 10);
    expect((await cleanShots(g.ctx)).deleted).toBe(0);
    expect(g.deleted).toEqual([]);
  });
  test('80 % va undan ko‘p — egasiga bot xabari (hajm, chegara, muddat)', async () => {
    const f = fakeCtx([], 87.9);
    await cleanShots(f.ctx);
    expect(f.sent).toHaveLength(1);
    expect(f.sent[0]).toContain('87.9%');
    expect(f.sent[0]).toContain('900.0 MB / 1024 MB');
    const noAdmin = fakeCtx([], 95, '');
    await cleanShots(noAdmin.ctx);
    expect(noAdmin.sent).toEqual([]);
  });
  test('xabar matnida qanday sozlash yozilgan', () => {
    expect(shotsAlertText(stats(80) as never)).toContain('shots_ttl_days');
  });
});
