/** 38-qadam: `npm run farq` va `npm run chiqar` uchun umumiy — lokal va serverning holati.
 *  Maxfiy qiymatlar faqat mavjud fayllardan (`.env.render`, `.env.telegram`, `server/.dev.vars`, wrangler OAuth) o'qiladi
 *  va HECH QACHON ekranga, faylga yoki git'ga chiqarilmaydi — faqat nomlari. */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODE_PATHS, commitVersion } from '../packages/shared/scripts/versiya.ts';
import { destructiveSql, failText, hasDemoData, plainTitle, shellArg, successText } from '../packages/shared/scripts/chiqar-qoidalar.ts';

export { failText, plainTitle, successText };

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const SITE = 'https://citylanduz.pages.dev';
export const ADMIN = 'https://citylanduz-admin.pages.dev';
export const PAGES = /** @type {const} */ (['citylanduz', 'citylanduz-admin']);
export const BRANCH = 'main';
const isWin = process.platform === 'win32';

/** KEY=VALUE fayl → obyekt (qiymatlar chiqarilmaydi). */
export const readEnvFile = (file) => {
  const full = path.join(ROOT, file);
  if (!existsSync(full)) return {};
  return Object.fromEntries(readFileSync(full, 'utf8').split(/\r?\n/).flatMap((l) => {
    const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(l);
    return m ? [[m[1], m[2].trim().replace(/^["']|["']$/g, '')]] : [];
  }));
};
const webEnv = readEnvFile('apps/web/.env.production');
export const API = (webEnv.VITE_API_URL || '').replace(/\/$/, '');
export const REALTIME = (webEnv.VITE_REALTIME_URL || '').replace(/\/$/, '');

export const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
/** Buyruq (npx va h.k.) — natija matni; `quiet` bo'lsa ekranga chiqmaydi. */
export const run = (cmd, args, { cwd = ROOT, env = {}, quiet = false } = {}) => {
  // Windows: npx — .cmd, shell kerak; argumentlar faqat shu skriptlardagi doimiy qiymatlar (foydalanuvchi matni emas).
  // 45: bo'sh joyli argument (loyiha papkasi "instagram uy") qo'shtirnoqqa olinadi.
  const r = spawnSync(isWin ? [cmd, ...args.map(shellArg)].join(' ') : cmd, isWin ? [] : args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', shell: isWin, stdio: quiet ? ['ignore', 'pipe', 'pipe'] : ['ignore', 'inherit', 'inherit'], maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: r.stderr ?? '' };
};

export const localVersion = () => commitVersion(ROOT);
export const head = () => git('rev-parse', 'HEAD');
export const branch = () => git('rev-parse', '--abbrev-ref', 'HEAD');
export const dirtyCode = () => git('status', '--porcelain', '--', ...CODE_PATHS).split('\n').filter(Boolean);
export const shaOf = (version) => (/^v-([0-9a-f]{7,40})/.exec(version ?? '')?.[1] ?? null);
/** Commit sarlavhalari (`feat: ` kabi turini olib) — bot xabari va farq uchun. */
export const commitsBetween = (from, to = 'HEAD') => {
  try {
    const range = from ? `${from}..${to}` : `-10 ${to}`;
    return git('log', '--format=%h %s', ...range.split(' ')).split('\n').filter(Boolean);
  } catch { return null; }
};

export const getJson = async (url, ms = 15_000) => {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ms), headers: { 'cache-control': 'no-cache' } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
};
export const siteVersion = async (base) => (await getJson(`${base}/version.json?t=${Date.now()}`))?.version ?? null;
export const workerVersion = async () => (API ? (await getJson(`${API}/version`))?.version ?? null : null);

// ---------- Cloudflare (wrangler OAuth yoki CLOUDFLARE_API_TOKEN) ----------
const wranglerToken = () => {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN;
  const files = [path.join(process.env.APPDATA ?? '', 'xdg.config/.wrangler/config/default.toml'), path.join(homedir(), '.config/.wrangler/config/default.toml'), path.join(homedir(), '.wrangler/config/default.toml')];
  for (const f of files) {
    if (!existsSync(f)) continue;
    const t = readFileSync(f, 'utf8');
    const tok = /oauth_token\s*=\s*"([^"]+)"/.exec(t)?.[1];
    const exp = /expiration_time\s*=\s*"([^"]+)"/.exec(t)?.[1];
    if (tok && (!exp || Date.parse(exp) > Date.now() + 60_000)) return tok;
  }
  return null;
};
let cfAccount = null;
/** Muddati o'tgan OAuth tokenni wrangler o'zi yangilaydi (whoami). */
const cfToken = () => wranglerToken() ?? (run('npx', ['wrangler', 'whoami'], { cwd: path.join(ROOT, 'server'), quiet: true }), wranglerToken());
export const cf = async (p, init = {}) => {
  const token = cfToken();
  if (!token) throw new Error('Cloudflare: wrangler kirmagan (npx wrangler login)');
  const h = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  if (!cfAccount) cfAccount = (await fetch('https://api.cloudflare.com/client/v4/accounts', { headers: h }).then((r) => r.json())).result?.[0]?.id;
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${cfAccount}${p}`, { ...init, headers: h, signal: AbortSignal.timeout(30_000) }).then((x) => x.json());
  if (!r.success) throw new Error(`Cloudflare: ${r.errors?.[0]?.message ?? 'xato'}`);
  return r.result;
};
/** Pages: ishlab chiqarishdagi oxirgi deploylar (commit, holat). */
export const pagesDeployments = async (project, n = 5) => (await cf(`/pages/projects/${project}/deployments?env=production&per_page=${n}`)).map((d) => ({
  id: d.id, commit: d.deployment_trigger?.metadata?.commit_hash ?? null, status: d.latest_stage?.status ?? null, stage: d.latest_stage?.name ?? null, at: d.created_on,
}));
/** Hozir saytda turgan (oxirgi muvaffaqiyatli) deploy. */
export const livePages = async (project) => (await pagesDeployments(project, 10)).find((d) => d.status === 'success' && d.stage === 'deploy') ?? null;
export const pagesRollback = (project, id) => cf(`/pages/projects/${project}/deployments/${id}/rollback`, { method: 'POST' });

// ---------- Worker ----------
const inServer = { cwd: path.join(ROOT, 'server'), quiet: true };
const jsonTail = (text) => { const i = text.search(/[[{]/); return i < 0 ? null : JSON.parse(text.slice(i)); };
/** Hozirgi Worker versiyasi ID (orqaga qaytish uchun). */
export const workerLiveVersionId = () => {
  const r = run('npx', ['wrangler', 'deployments', 'list', '--json'], inServer);
  if (!r.ok) return null;
  const list = jsonTail(r.out) ?? [];
  return list.at(-1)?.versions?.[0]?.version_id ?? null;
};
export const workerSecretNames = () => {
  const r = run('npx', ['wrangler', 'secret', 'list', '--format', 'json'], inServer);
  try { return r.ok ? (jsonTail(r.out) ?? []).map((s) => s.name) : null; } catch { return null; }
};
const tomlVarNames = () => {
  const t = readFileSync(path.join(ROOT, 'server/wrangler.toml'), 'utf8');
  const block = /\[vars\]([\s\S]*?)(\n\[|$)/.exec(t)?.[1] ?? '';
  return [...block.matchAll(/^([A-Z_][A-Z0-9_]*)\s*=/gm)].map((m) => m[1]);
};

// ---------- Baza (Supabase) ----------
export const migrationFiles = () => readdirSync(path.join(ROOT, 'supabase/migrations')).filter((f) => f.endsWith('.sql')).sort();
/** Qo'llanmagan migratsiyalar (fayl nomlari). null — aniqlab bo'lmadi. */
export const pendingMigrations = () => {
  const r = run('npx', ['supabase', 'migration', 'list', '--linked'], { quiet: true });
  const data = (() => { try { return jsonTail(r.out); } catch { return null; } })();
  if (!data) return null;
  const remote = new Set(data.migrations.map((m) => m.remote).filter(Boolean));
  return migrationFiles().filter((f) => !remote.has(f.split('_')[0]));
};
export const destructiveIn = (file) => destructiveSql(readFileSync(path.join(ROOT, 'supabase/migrations', file), 'utf8'));
export const demoIn = (file) => hasDemoData(readFileSync(path.join(ROOT, 'supabase/migrations', file), 'utf8'));

const prodDb = () => { const e = readEnvFile('.env.render'); return e.SUPABASE_URL && e.SUPABASE_SERVICE_KEY ? { url: e.SUPABASE_URL, key: e.SUPABASE_SERVICE_KEY } : null; };
/** Serverdagi `demo_`/`dev_` niklar soni (bo'lmasligi kerak). null — tekshirib bo'lmadi. */
export const prodDemoCount = async () => {
  const db = prodDb();
  if (!db) return null;
  const h = { apikey: db.key, authorization: `Bearer ${db.key}`, prefer: 'count=exact', range: '0-0' };
  let total = 0;
  for (const q of ['plot_state?select=plot_id&instagram=ilike.demo_*', 'profiles?select=user_id&or=(instagram.ilike.demo_*,login.ilike.demo_*,login.ilike.dev_*)']) {
    const r = await fetch(`${db.url}/rest/v1/${q}`, { headers: h, signal: AbortSignal.timeout(20_000) }).catch(() => null);
    if (!r?.ok) return null;
    total += Number(r.headers.get('content-range')?.split('/')[1] ?? 0);
  }
  return total;
};
/** Zaxira (lokal nusxa): svc_backup → .zaxira/<nom>.json. Qaytaradi: fayl yo'li yoki null. */
export const backupLocal = async (name) => {
  const db = prodDb();
  if (!db) return null;
  const r = await fetch(`${db.url}/rest/v1/rpc/svc_backup`, { method: 'POST', headers: { apikey: db.key, authorization: `Bearer ${db.key}`, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(120_000) });
  if (!r.ok) return null;
  const { writeFileSync, mkdirSync } = await import('node:fs');
  mkdirSync(path.join(ROOT, '.zaxira'), { recursive: true });
  const file = path.join('.zaxira', `${name}.json`);
  writeFileSync(path.join(ROOT, file), await r.text());
  return file;
};
/** Zaxira Telegramga (Worker /bot/backup — kalit `.env.telegram` da). */
export const backupTelegram = async () => {
  const secret = readEnvFile('.env.telegram').TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !API) return false;
  const r = await fetch(`${API}/bot/backup`, { method: 'POST', headers: { 'x-setup-secret': secret }, signal: AbortSignal.timeout(120_000) }).catch(() => null);
  return Boolean(r?.ok);
};

// ---------- O'zgaruvchilar (faqat nomlari) ----------
const exampleKeys = () => {
  const lines = readFileSync(path.join(ROOT, 'server/.env.example'), 'utf8').split(/\r?\n/);
  let isRequired = false;
  return lines.flatMap((l) => {
    if (l.startsWith('#')) { isRequired = /Majburiy/i.test(l) ? true : (/^#\s*[A-Z]/.test(l) ? false : isRequired); return []; }
    const k = /^([A-Z_][A-Z0-9_]*)=/.exec(l)?.[1];
    return k ? [{ key: k, isRequired: isRequired || ['TELEGRAM_TOKEN', 'TELEGRAM_BOT', 'TELEGRAM_WEBHOOK_SECRET', 'ADMIN_TELEGRAM_ID'].includes(k) }] : [];
  });
};
const viteKeysUsed = (app) => {
  const out = new Set();
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(e.name)) for (const m of readFileSync(p, 'utf8').matchAll(/import\.meta\.env\.(VITE_[A-Z0-9_]+)/g)) out.add(m[1]); } };
  walk(path.join(ROOT, 'apps', app, 'src'));
  return [...out];
};
/** Yetishmagan o'zgaruvchilar nomlari: Worker (maxfiy + toml), sayt/admin VITE_* (ixtiyoriylari alohida). */
export const missingVars = () => {
  const secrets = workerSecretNames();
  const have = new Set([...(secrets ?? []), ...tomlVarNames()]);
  const worker = secrets === null ? null : exampleKeys().filter((k) => k.isRequired && !have.has(k.key)).map((k) => k.key);
  const optional = new Set(['VITE_CF_ANALYTICS', 'VITE_SENTRY_DSN', 'VITE_TURNSTILE_KEY']);
  const vite = ['web', 'admin'].flatMap((app) => {
    const env = readEnvFile(`apps/${app}/.env.production`);
    return viteKeysUsed(app).filter((k) => !optional.has(k) && !env[k]).map((k) => `${app}:${k}`);
  });
  const local = existsSync(path.join(ROOT, 'server/.dev.vars')) ? [] : ['server/.dev.vars yo‘q (lokal bot ishlamaydi)'];
  return { worker, vite, local };
};

// ---------- Bot (egasiga) ----------
export const sendOwner = async (text) => {
  const dev = readEnvFile('server/.dev.vars');
  const token = dev.TELEGRAM_TOKEN;
  const chat = dev.ADMIN_TELEGRAM_ID || /ADMIN_TELEGRAM_ID\s*=\s*"(\d+)"/.exec(readFileSync(path.join(ROOT, 'server/wrangler.toml'), 'utf8'))?.[1];
  if (!token || !chat) return false;
  const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: Number(chat), text, disable_web_page_preview: true }), signal: AbortSignal.timeout(20_000) }).catch(() => null);
  return Boolean(r?.ok);
};
