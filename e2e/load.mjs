/** Yuk sinovi (13-qadam C, 20-qadam D): N virtual foydalanuvchi T soniya — o'z vaqtinchalik serverida (lokal).
 *  Har biri saytdagidek ishlaydi: jonli serverga ulanadi va 8 marta/soniya harakat yuboradi; ochilishda umumiy ma'lumot (snapshot),
 *  keyin har 2 daqiqada uylar (har 3-sida sozlamalar), har 5 daqiqada salyut; kirganlar (K ta) — profil va o'z uylari.
 *  `eski` rejim — 20-qadamgacha sayt qanday ishlagan bo'lsa (salyut va kunlik faollik to'g'ridan-to'g'ri Supabase'ga);
 *  `yangi` — 20-qadamdan keyin (salyut snapshotdan, faollikni jonli server to'plab yozadi, uylar ?since= bilan).
 *  Supabase'ga (emulyatorga) kelgan so'rovlar /dev/stats dan sanaladi.
 *  Ishga tushirish: node e2e/load.mjs [N=1000] [soniya=600] [eski|yangi] [kirganlar=100] */
import { io } from 'socket.io-client';
import { startServers } from './harness.mjs';

const USERS = Number(process.argv[2] ?? 1000);
const SECONDS = Number(process.argv[3] ?? 600);
const MODE = process.argv[4] === 'eski' ? 'eski' : 'yangi';
const SIGNED = Math.min(USERS, Number(process.argv[5] ?? 100));
const MOVE_MS = 125;
const REFRESH_MS = 120_000;
const BOOT_EVERY = 3;
const SALUTE_MS = 300_000;
/** Kirganlarning 5 foizi har daqiqada umumiy chatga yozadi. */
const CHATTERS = Math.max(1, Math.round(SIGNED * 0.05));
const CHAT_MS = 60_000;
const RAMP_MS = 60_000;

const server = await startServers({ base: 8830, site: 5230, env: { SNAP_TTL: '60' } });
const { API } = server;
const stats = { http: 0, http304: 0, httpErr: 0, httpBytes: 0, connected: 0, connectErr: 0, disconnects: 0, snaps: 0, moves: 0, chatSent: 0, chatGot: 0, rpcErr: 0 };
const lat = [];
const getJson = async (url, etag) => {
  const t0 = performance.now();
  try {
    const res = await fetch(url, { headers: etag ? { 'if-none-match': etag } : {} });
    lat.push(performance.now() - t0);
    stats.http += 1;
    if (res.status === 304) { stats.http304 += 1; return { etag, body: null }; }
    if (!res.ok) { stats.httpErr += 1; return { etag, body: null }; }
    const text = await res.text();
    stats.httpBytes += text.length;
    return { etag: res.headers.get('etag'), body: text };
  } catch {
    stats.httpErr += 1;
    return { etag, body: null };
  }
};
const rpc = async (fn, args, token) => {
  try {
    const res = await fetch(`${API}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(args ?? {}) });
    if (!res.ok) stats.rpcErr += 1;
    await res.arrayBuffer();
  } catch { stats.rpcErr += 1; }
};
const devStats = async () => (await fetch(`${API}/dev/stats`)).json();

// Kirgan foydalanuvchilar (bot orqali, sinov bazasida).
console.log(`Rejim: ${MODE}. ${SIGNED} ta akkaunt ochilmoqda…`);
const tokens = [];
for (let i = 0; i < SIGNED; i++) tokens.push(await server.tgToken(900_000 + i, `yuk_${i}`));

const sockets = [];
const timers = [];
const startUser = (i) => {
  const token = tokens[i] ?? null;
  const etags = new Map();
  const snap = async (name, query = '') => {
    const r = await getJson(`${API}/snap/${name}${query}`, etags.get(name));
    if (r.etag) etags.set(name, r.etag);
    return r;
  };
  // Ochilish: hamma umumiy ma'lumot snapshotdan; kirgan — profil va o'z uylari bazadan (sayt shunday qiladi).
  void Promise.all([snap('boot'), snap('catalog'), snap('sets'), snap('city')]);
  if (token) {
    void rpc('my_profile', {}, token);
    void rpc('api_city', {}, token);
    if (MODE === 'eski') void rpc('my_ping', { p_district: 1 + (i % 12) }, token);
  }
  const salute = () => (MODE === 'eski' ? rpc('api_salute', {}) : snap('salute'));
  void salute();
  const s = io(API, { transports: ['websocket'], reconnection: true, forceNew: true, auth: { token } });
  sockets.push(s);
  let x = (i % 50) * 20 - 500;
  let z = Math.floor(i / 50) * 20 - 100;
  s.on('connect', () => { stats.connected += 1; });
  s.on('connect_error', () => { stats.connectErr += 1; });
  s.on('disconnect', () => { stats.disconnects += 1; });
  s.on('snap', () => { stats.snaps += 1; });
  s.on('chat', () => { stats.chatGot += 1; });
  timers.push(setInterval(() => {
    if (!s.connected) return;
    x += Math.random() - 0.5; z += Math.random() - 0.5;
    s.volatile.emit('move', [x, z, 0, 1, 1 + (i % 12)]);
    stats.moves += 1;
  }, MOVE_MS));
  let ticks = 0;
  const refresh = () => {
    ticks += 1;
    void snap('city', MODE === 'yangi' && etags.get('city') ? `?since=${encodeURIComponent(etags.get('city'))}` : '');
    if (ticks % BOOT_EVERY === 0) void snap('boot');
  };
  // Saytdagidek: har kim o'z vaqtida (yangi rejimda ±10 s tasodifiy siljish bilan).
  const jitter = () => (MODE === 'yangi' ? (Math.random() - 0.5) * 20_000 : 0);
  const loop = () => timers.push(setTimeout(() => { refresh(); loop(); }, REFRESH_MS + jitter()));
  loop();
  timers.push(setInterval(() => { void salute(); }, SALUTE_MS));
  if (token && i < CHATTERS) timers.push(setInterval(() => { if (s.connected) { s.emit('chat', { channel: 0, text: `salom ${i} ${Date.now() % 1000}` }); stats.chatSent += 1; } }, CHAT_MS + i * 37));
};

const before = await devStats();
const t0 = Date.now();
for (let i = 0; i < USERS; i++) timers.push(setTimeout(() => startUser(i), (i / USERS) * RAMP_MS));
const tick = setInterval(() => {
  void devStats().then((d) => {
    const live = sockets.filter((s) => s.connected).length;
    console.log(`${Math.round((Date.now() - t0) / 1000)} s: ulangan ${live}/${USERS}, Supabase so'rovlari ${d.total - before.total}, http ${stats.http} (304: ${stats.http304}, xato ${stats.httpErr}), server RSS ${d.rssMb} MB`);
  });
}, 60_000);
await new Promise((r) => { setTimeout(r, SECONDS * 1000); });
clearInterval(tick);
const after = await devStats();
const byName = Object.fromEntries(Object.entries(after.byName).map(([k, v]) => [k, v - (before.byName[k] ?? 0)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]));
const supabase = after.total - before.total;
const sorted = [...lat].sort((a, b) => a - b);
const pct = (p) => (sorted.length ? Math.round(sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))]) : null);
const result = {
  rejim: MODE, foydalanuvchi: USERS, kirgan: SIGNED, kirgan_tokenli: tokens.filter(Boolean).length, soniya: SECONDS,
  ulangan_oxirida: sockets.filter((s) => s.connected).length, ulanish_xatosi: stats.connectErr, uzilish: stats.disconnects,
  supabase_sorov: supabase, supabase_daqiqasiga: +(supabase / (SECONDS / 60)).toFixed(1), supabase_nomlar: byName,
  http_sorov: stats.http, http_304: stats.http304, http_xato: stats.httpErr, http_kb: Math.round(stats.httpBytes / 1024), http_p50_ms: pct(50), http_p95_ms: pct(95), http_p99_ms: pct(99), rpc_xato: stats.rpcErr,
  harakat_yuborildi: stats.moves, snap_qabul: stats.snaps, chat_yuborildi: stats.chatSent, chat_qabul: stats.chatGot,
  server_cpu_s: Math.round((after.cpuMs - before.cpuMs) / 1000), server_cpu_foiz: Math.round(((after.cpuMs - before.cpuMs) / (SECONDS * 1000)) * 100), server_rss_mb: after.rssMb,
};
console.log('NATIJA', JSON.stringify(result, null, 2));
for (const t of timers) { clearInterval(t); clearTimeout(t); }
for (const s of sockets) s.close();
await server.stop();
process.exit(0);
