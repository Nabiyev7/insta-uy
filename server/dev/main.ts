/** Lokal muhit: baza + Supabase emulyatori + Worker + ko'p o'yinchi — bitta portda (127.0.0.1). */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from '../src/app.ts';
import { runCron } from '../src/cron.ts';
import { attachRealtime } from '../src/realtime/server.ts';
import { supabaseBackend } from '../src/supabase.ts';
import { telegramApi } from '../src/telegram.ts';
import type { Ctx, Env } from '../src/types.ts';
import { openDb } from './db.ts';
import { seedDemo } from './demo.ts';
import { clearAholi, readPalmaOwners, seedAholi, seedPalmaVillas } from './aholi.ts';
import { applyModeState, readMode, setMode, type LocalMode } from './rejim.ts';
import { commitVersion } from '../../packages/shared/scripts/versiya.ts';
import { createEmulator, makeKeys } from './supabase-emu.ts';

/** Faqat localhost uchun; ishlab chiqarishda Supabase'ning o'z kalitlari ishlatiladi. */
const DEV_SECRET = 'local-development-only-secret';
const ADMIN = { login: 'admin', password: 'admin12345' } as const;

const port = Number(process.env.PORT ?? 8787);
const dataRoot = process.env.DEV_DATA ?? fileURLToPath(new URL('../../.dev-data', import.meta.url));
const isFresh = !existsSync(path.join(dataRoot, 'db'));
mkdirSync(dataRoot, { recursive: true });
const db = await openDb(path.join(dataRoot, 'db'));
const keys = makeKeys(DEV_SECRET);
const realEmulator = createEmulator(db, keys, path.join(dataRoot, 'storage'));
/** Yuk sinovi uchun (20-qadam D): "Supabase"ga (emulyatorga) kelgan har so'rov sanaladi — GET /dev/stats. */
const supabaseCalls = new Map<string, number>();
const emulator = (req: Request): Promise<Response> => {
  const p = new URL(req.url).pathname;
  const key = /^\/rest\/v1\/rpc\/(\w+)$/.exec(p)?.[1] ?? p.split('/').slice(0, 4).join('/');
  supabaseCalls.set(key, (supabaseCalls.get(key) ?? 0) + 1);
  return realEmulator(req);
};
const devStats = (): string => {
  const cpu = process.cpuUsage();
  const total = [...supabaseCalls.values()].reduce((a, b) => a + b, 0);
  return JSON.stringify({ total, byName: Object.fromEntries([...supabaseCalls].sort((a, b) => b[1] - a[1])), rssMb: Math.round(process.memoryUsage().rss / 1048576), cpuMs: Math.round((cpu.user + cpu.system) / 1000) });
};
const base = `http://127.0.0.1:${port}`;
const origins = (process.env.ALLOWED_ORIGINS ?? 'http://localhost:5173,http://localhost:5174').split(',');

const env: Env = {
  ...(process.env as unknown as Env), SUPABASE_URL: base, SUPABASE_SERVICE_KEY: keys.service, SITE_URL: process.env.SITE_URL ?? 'http://localhost:5173', ADMIN_URL: process.env.ADMIN_URL ?? 'http://localhost:5174',
  ALLOWED_ORIGINS: origins.join(','), HASH_SECRET: DEV_SECRET, DEV: '1', DEV_CHANNEL_OK: process.env.DEV_CHANNEL_OK,
  VERSION: commitVersion(fileURLToPath(new URL('../..', import.meta.url))),
};
const emuFetch: typeof fetch = (input, init) => emulator(new Request(input as string, init));
const backend = supabaseBackend(env, emuFetch);
const ctx = (ip: string): Ctx => ({ env, db: backend, tg: env.TELEGRAM_TOKEN ? telegramApi(env.TELEGRAM_TOKEN) : null, ip, fetch: (...a) => fetch(...a) });
const logError = (message: string, error: unknown): void => { process.stderr.write(`${message}: ${error instanceof Error ? error.message : String(error)}\n`); };

const toRequest = async (req: IncomingMessage): Promise<Request> => {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers = new Headers(Object.entries(req.headers).flatMap(([k, v]) => (typeof v === 'string' ? [[k, v] as [string, string]] : [])));
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD' && chunks.length > 0;
  return new Request(`${base}${req.url ?? '/'}`, { method: req.method ?? 'GET', headers, ...(hasBody ? { body: Buffer.concat(chunks) } : {}) });
};
const serve = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
  if (req.url === '/dev/stats') {
    res.writeHead(200, { 'content-type': 'application/json' }).end(devStats());
    return;
  }
  if (req.url === '/dev/mode') {
    await devMode(req, res);
    return;
  }
  if (req.url === '/dev/lot-win') {
    await devLotWin(req, res);
    return;
  }
  const request = await toRequest(req);
  const isEmulator = /^\/(rest|auth|storage)\/v1\//.test(new URL(request.url).pathname);
  const out = isEmulator ? await emulator(request) : await handle(request, ctx(req.socket.remoteAddress ?? 'local'), logError);
  res.writeHead(out.status, Object.fromEntries(out.headers));
  res.end(Buffer.from(await out.arrayBuffer()));
};

/** 38-qadam: lokal rejim — GET holat, POST {"mode":"ochiq"|"serverdek"} almashtirish (faqat 127.0.0.1). */
const modeInfo = (): string => JSON.stringify({ mode: readMode(dataRoot), api: env.VERSION, palma: readPalmaOwners(dataRoot) });
const devMode = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
  // Faqat lokal sayt/admin (boshqa ochiq saytlar lokal rejimni almashtira olmasin).
  const origin = req.headers.origin;
  const isLocal = !origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const head = { 'content-type': 'application/json', ...(origin && isLocal ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type' } : {}) };
  if (req.method === 'OPTIONS') { res.writeHead(204, head).end(); return; }
  if (req.method === 'POST' && !isLocal) { res.writeHead(403, head).end(JSON.stringify({ error: 'forbidden' })); return; }
  if (req.method === 'POST') {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const mode = (JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as { mode?: string }).mode;
    if (mode !== 'ochiq' && mode !== 'serverdek') { res.writeHead(400, head).end(JSON.stringify({ error: 'mode' })); return; }
    try {
      const out = await setMode(db, dataRoot, mode as LocalMode);
      res.writeHead(200, head).end(JSON.stringify({ ...JSON.parse(modeInfo()) as object, copied: out.copied }));
    } catch (error: unknown) {
      res.writeHead(502, head).end(JSON.stringify({ error: error instanceof Error ? error.message : 'xato' }));
    }
    return;
  }
  res.writeHead(200, head).end(modeInfo());
};

/** 38b: lokal "Olish (lokal)" bino loti uchun — FAQAT "Hammasi ochiq" rejimida, lokal saytdan, egasi-admin (Worker'da yo'q).
 *  Auksion haqiqiy g'olibdek yopiladi: lot egasi — siz (oltin nik, "Egasi" lavhasi). */
const devLotWin = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
  const origin = req.headers.origin;
  const isLocal = !origin || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const head = { 'content-type': 'application/json', ...(origin && isLocal ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type, authorization' } : {}) };
  if (req.method === 'OPTIONS') { res.writeHead(204, head).end(); return; }
  const fail = (code: number, error: string): void => { res.writeHead(code, head).end(JSON.stringify({ error })); };
  if (req.method !== 'POST' || !isLocal) { fail(403, 'forbidden'); return; }
  if (readMode(dataRoot) !== 'ochiq') { fail(403, 'not_open_mode'); return; }
  const request = await toRequest(req);
  const jwt = /^Bearer (.+)$/.exec(request.headers.get('authorization') ?? '')?.[1];
  const user = jwt ? await backend.userByJwt(jwt) : null;
  if (!user) { fail(401, 'not_signed_in'); return; }
  const lot = (await request.json().catch(() => ({})) as { lot?: unknown }).lot;
  if (typeof lot !== 'string' || !/^[\w-]{1,40}$/.test(lot)) { fail(400, 'bad_format'); return; }
  const isOwner = (await db.query<{ o: boolean }>('select private.is_owner_admin(p) o from public.profiles p where user_id = $1', [user.id])).rows[0]?.o === true;
  if (!isOwner) { fail(403, 'forbidden'); return; }
  const won = await db.transaction(async (tx) => {
    const { rows } = await tx.query<{ id: string }>('select id from public.lots where id = $1 for update', [lot]);
    if (rows.length === 0) return false;
    const stars = (await tx.query<{ s: number | null }>("select coalesce((select max(b.stars) from public.bids b join public.auctions a on a.id = b.auction_id where a.lot_id = $1 and a.status = 'open'), (select start_stars from public.auctions where lot_id = $1 and status = 'open')) s", [lot])).rows[0]?.s ?? null;
    await tx.query("update public.auctions set status = 'closed', closed_at = now(), winner = $2, final_stars = $3 where lot_id = $1 and status = 'open'", [lot, user.id, stars]);
    await tx.query('update public.lots set owner = $2, won_at = now(), won_stars = $3, for_sale = false where id = $1', [lot, user.id, stars]);
    await tx.query('delete from public.lot_requests where lot_id = $1', [lot]);
    return true;
  });
  if (!won) { fail(404, 'not_found'); return; }
  res.writeHead(200, head).end(JSON.stringify({ ok: true, lot }));
};

const http = createServer((req, res) => {
  if (req.url?.startsWith('/socket.io')) return;
  serve(req, res).catch((error: unknown) => {
    logError('dev', error);
    res.writeHead(500).end();
  });
});
attachRealtime(http, backend, ['*'], (e) => logError('realtime', e));

if (isFresh) {
  const user = await backend.createUser(`${ADMIN.login}@login.citylanduz.uz`, ADMIN.password);
  await backend.rpc('svc_profile_create', { p_user: user.id, p_login: ADMIN.login });
  await db.query("update profiles set role = 'admin', coins = 50000 where user_id = $1", [user.id]);
  // Shahar bo'sh ochiladi (docs/chat/UYLAR-BEZAK-PROMT.md §1). Sinov aholisi faqat DEMO=1 bilan.
  if (process.env.DEMO === '1') await seedDemo(db);
}
/** 38-qadam: `npm run dev` — soxta aholi (~300 uy, `demo_`), bir marta; `AHOLI=yangi` — qayta yaratadi. e2e (DEMO=1) o'z eski aholisi bilan. */
if (process.env.AHOLI === '1' || process.env.AHOLI === 'yangi') {
  if (process.env.AHOLI === 'yangi') await clearAholi(db);
  const made = await seedAholi(db, dataRoot);
  if (made) process.stdout.write(`Soxta aholi: ${made.houses} uy, ${made.owners} egasi, ${made.premium} premium, ${made.lots} auksion, ${made.palma} Palma
`);
}
// 41-qadam: lokal Palma egalari villalari (bir marta).
if (process.env.AHOLI === '1' || process.env.AHOLI === 'yangi') {
  const villas = await seedPalmaVillas(db, dataRoot);
  if (villas) process.stdout.write(`Palma villalari: ${villas}
`);
}
// 38b: saqlangan rejimga mos lokal baza holati ("Hammasi ochiq" — premium bayroqlari, ochiq mahallalar, mavsum qulfi yo'q).
await applyModeState(db, readMode(dataRoot));
setInterval(() => { void runCron(ctx('cron'), '*/10 * * * *').then((e) => e.forEach((m) => logError('cron', m))); }, 600_000);
http.listen(port, '127.0.0.1', () => {
  process.stdout.write(`API: ${base}\nANON=${keys.anon}\nSERVICE=${keys.service}\nAdmin: ${ADMIN.login} / ${ADMIN.password}\n`);
});
