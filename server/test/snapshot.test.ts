/** 13-qadam (C): snapshot — daqiqasiga 1 marta bazadan, ETag/304, faqat ochiq ma'lumot. */
import { beforeEach, describe, expect, test } from 'vitest';
import { SNAP_TTL_S, clearSnapshots, snapshot } from '../src/snapshot.ts';
import type { Backend, Ctx } from '../src/types.ts';

let calls: string[] = [];
let data: unknown = [['P0001', 'nik']];
const db = { rpc: async (fn: string) => { calls.push(fn); return data; } } as unknown as Backend;
const ctx = { env: {}, db, tg: null, ip: '1', fetch } as unknown as Ctx;
const get = (name: string, etag?: string, query = ''): Request => new Request(`https://api.test/snap/${name}${query}`, etag ? { headers: { 'if-none-match': etag } } : {});

beforeEach(() => { calls = []; clearSnapshots(); data = [['P0001', 'nik']]; });

describe('snapshot', () => {
  test('bir daqiqa ichida bazaga bitta so‘rov (1 000 ta odam bo‘lsa ham)', async () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 1000; i++) await snapshot(get('city'), ctx, 'city', t0 + i);
    expect(calls).toEqual(['api_city']);
    await snapshot(get('city'), ctx, 'city', t0 + SNAP_TTL_S * 1000 + 1);
    expect(calls).toEqual(['api_city', 'api_city']);
  });
  test('ETag: o‘zgarmagan bo‘lsa 304 (ma‘lumot yuborilmaydi), o‘zgarsa yangisi', async () => {
    const first = await snapshot(get('boot'), ctx, 'boot', 0);
    const etag = first.headers.get('etag')!;
    expect(await first.json()).toEqual([['P0001', 'nik']]);
    expect(first.headers.get('cache-control')).toContain('max-age=60');
    const same = await snapshot(get('boot', etag), ctx, 'boot', 10);
    expect(same.status).toBe(304);
    data = [['P0002', 'yangi']];
    const next = await snapshot(get('boot', etag), ctx, 'boot', SNAP_TTL_S * 1000 + 5);
    expect(next.status).toBe(200);
    expect(next.headers.get('etag')).not.toBe(etag);
  });
  test('faqat ochiq ma‘lumot: noma‘lum nom — 404', async () => {
    await expect(snapshot(get('profiles'), ctx, 'profiles')).rejects.toThrow('not_found');
    expect(calls).toEqual([]);
  });
});

describe('lokal (DEV=1)', () => {
  test('kesh yo‘q — har so‘rov yangi ma‘lumot (e2e va admin sozlamalari darhol)', async () => {
    const dev = { ...ctx, env: { DEV: '1' } } as unknown as Ctx;
    await snapshot(get('boot'), dev, 'boot', 0);
    await snapshot(get('boot'), dev, 'boot', 1);
    expect(calls).toEqual(['api_boot', 'api_boot']);
  });
});

describe('uylar: faqat o‘zgarganlar (20-qadam D, ?since=)', () => {
  const T = SNAP_TTL_S * 1000 + 1;
  test('eski versiya ma‘lum — faqat o‘zgargan/yangi uylar va yo‘qolganlar; bir xil — 304; noma‘lum — to‘liq ro‘yxat', async () => {
    data = [['P0001', 'a', 1], ['P0002', 'b', 1], ['P0003', 'c', 1]];
    const v1 = (await snapshot(get('city'), ctx, 'city', 0)).headers.get('etag')!;
    data = [['P0001', 'a', 2], ['P0002', 'b', 1], ['P0004', 'd', 1]];
    const res = await snapshot(get('city', undefined, `?since=${encodeURIComponent(v1)}`), ctx, 'city', T);
    expect(res.headers.get('x-delta')).toBe('1');
    const v2 = res.headers.get('etag')!;
    expect(await res.json()).toEqual({ since: v1, set: [['P0001', 'a', 2], ['P0004', 'd', 1]], del: ['P0003'] });
    expect((await snapshot(get('city', undefined, `?since=${encodeURIComponent(v2)}`), ctx, 'city', T + 1)).status).toBe(304);
    const unknown = await snapshot(get('city', undefined, '?since=%22eski%22'), ctx, 'city', T + 2);
    expect(unknown.headers.get('x-delta')).toBeNull();
    expect(await unknown.json()).toEqual(data);
  });
  test('salyut ham snapshotda (har odam bazaga so‘ramaydi)', async () => {
    data = { nick: 'x', text: 'Salom' };
    for (let i = 0; i < 100; i++) await snapshot(get('salute'), ctx, 'salute', i);
    expect(calls).toEqual(['api_salute']);
  });
});
