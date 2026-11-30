/** Ommaviy ma'lumot snapshoti (13-qadam, yuklama): GET /snap/<nom> — daqiqasiga ko'pi bilan 1 marta bazadan o'qiladi.
 *  Cloudflare'da Cache API (har ma'lumot markazida), Node'da (lokal) — xotira. ETag/304: o'zgarmagan bo'lsa ma'lumot qayta yuborilmaydi.
 *  Supabase'ga yuk odamlar soniga bog'liq emas. */
import { createHash } from 'node:crypto';
import { HttpError, type Ctx } from './types.ts';

export const SNAP_TTL_S = 60;
/** Faqat hammaga ochiq (anon) ma'lumot — shaxsiy narsa yo'q. */
const SNAPSHOTS: Readonly<Record<string, string>> = { city: 'api_city', boot: 'api_boot', catalog: 'api_catalog', sets: 'api_sets', salute: 'api_salute' };
/** Uylar ro'yxati uchun oxirgi versiyalar (delta: `?since=<etag>` → faqat o'zgargan uylar). */
const DELTA_KEEP = 12;

interface Entry { readonly body: string; readonly etag: string; readonly at: number }
const memory = new Map<string, Entry>();
/** etag → uylar (plot → qator JSON) — shu Worker nusxasi ko'rgan versiyalar. */
const cityVersions = new Map<string, ReadonlyMap<string, string>>();
const rememberCity = (e: Entry): void => {
  if (cityVersions.has(e.etag)) return;
  const rows = JSON.parse(e.body) as unknown;
  if (!Array.isArray(rows)) return;
  cityVersions.set(e.etag, new Map(rows.map((r) => [String((r as unknown[])[0]), JSON.stringify(r)])));
  while (cityVersions.size > DELTA_KEEP) cityVersions.delete(cityVersions.keys().next().value as string);
};
/** Ikki versiya farqi: o'zgargan/yangi qatorlar va yo'qolgan uylar. Eski versiya noma'lum bo'lsa — null (to'liq ro'yxat). */
const cityDelta = (since: string, current: Entry): string | null => {
  const old = cityVersions.get(since);
  const now = cityVersions.get(current.etag);
  if (!old || !now) return null;
  const set = [...now].filter(([plot, row]) => old.get(plot) !== row).map(([, row]) => row);
  const del = [...old.keys()].filter((plot) => !now.has(plot));
  return `{"since":${JSON.stringify(since)},"set":[${set.join(',')}],"del":${JSON.stringify(del)}}`;
};
const edge = (): Cache | null => (typeof caches !== 'undefined' && 'default' in caches ? (caches as unknown as { default: Cache }).default : null);

/** Lokal (DEV=1, e2e) — kesh yo'q: sozlama o'zgarsa darhol ko'rinsin. */
const ttlOf = (ctx: Ctx): number => {
  if (ctx.env.SNAP_TTL !== undefined && ctx.env.SNAP_TTL !== '') return Math.max(0, Number(ctx.env.SNAP_TTL) || 0);
  return ctx.env.DEV === '1' ? 0 : SNAP_TTL_S;
};
const fresh = async (ctx: Ctx, name: string, fn: string, now: number): Promise<Entry> => {
  const ttl = ttlOf(ctx);
  const known = memory.get(name);
  if (known && now - known.at < ttl * 1000) return known;
  const cache = edge();
  const key = new Request(`https://snap.cache/${name}`);
  const hit = cache && ttl > 0 ? await cache.match(key) : undefined;
  if (hit) {
    const entry = { body: await hit.text(), etag: hit.headers.get('etag') ?? '', at: Number(hit.headers.get('x-at') ?? now) };
    memory.set(name, entry);
    return entry;
  }
  const body = JSON.stringify(await ctx.db.rpc(fn, {}));
  const entry = { body, etag: `"${createHash('sha256').update(body).digest('hex').slice(0, 20)}"`, at: now };
  memory.set(name, entry);
  if (cache && ttl > 0) await cache.put(key, new Response(body, { headers: { etag: entry.etag, 'x-at': String(now), 'cache-control': `public, max-age=${SNAP_TTL_S}` } }));
  return entry;
};

export const snapshot = async (req: Request, ctx: Ctx, name: string, now = Date.now()): Promise<Response> => {
  const fn = SNAPSHOTS[name];
  if (!fn) throw new HttpError(404, 'not_found');
  const e = await fresh(ctx, name, fn, now);
  const ttl = ttlOf(ctx);
  const headers = { etag: e.etag, 'cache-control': ttl > 0 ? `public, max-age=${ttl}, stale-while-revalidate=${ttl * 5}` : 'no-cache', 'content-type': 'application/json' };
  const since = name === 'city' ? new URL(req.url).searchParams.get('since') : null;
  if (req.headers.get('if-none-match') === e.etag || since === e.etag) return new Response(null, { status: 304, headers });
  if (since) {
    rememberCity(e);
    const delta = cityDelta(since, e);
    if (delta) return new Response(delta, { headers: { ...headers, 'x-delta': '1' } });
  }
  if (name === 'city') rememberCity(e);
  return new Response(e.body, { headers });
};

/** Sinov uchun: xotira keshini tozalash. */
export const clearSnapshots = (): void => { memory.clear(); cityVersions.clear(); };
