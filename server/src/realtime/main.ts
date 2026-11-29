/** Mustaqil ko'p o'yinchi server: `node server/src/realtime/main.ts` (Render/Fly/Oracle bepul tarifi). */
import { createServer } from 'node:http';
import { supabaseBackend } from '../supabase.ts';
import type { Env } from '../types.ts';
import { attachRealtime } from './server.ts';

const env = process.env as unknown as Env & { PORT?: string };
for (const key of ['SUPABASE_URL', 'SUPABASE_SERVICE_KEY', 'ALLOWED_ORIGINS'] as const) {
  if (!env[key]) throw new Error(`${key} sozlanmagan`);
}
const http = createServer((_req, res) => { res.end('ok'); });
const close = attachRealtime(http, supabaseBackend(env), env.ALLOWED_ORIGINS.split(','), (e) => console.error('realtime', e instanceof Error ? e.message : e));
http.listen(Number(env.PORT ?? 8788));
// Qayta ishga tushirishda (Render deploy) to'plangan faollik yo'qolmasin: yopishdan oldin bazaga yoziladi.
process.once('SIGTERM', () => { close(); setTimeout(() => process.exit(0), 2000); });
