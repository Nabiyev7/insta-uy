/** 38-qadam: lokal rejim (faqat `npm run dev`; Worker'da yo'q).
 *  - "ochiq" (standart): lokal admin — egasi (hamma narsa to'lovsiz), yopiq joylar (Palma villalari) ochiq.
 *  - "serverdek": haqiqiy saytdagi sozlama va katalog nusxasi (faqat o'qib olinadi). Foydalanuvchi, to'lov, uy ma'lumotlari va
 *    maxfiy sozlamalar (karta va h.k.) KO'CHIRILMAYDI. Lokal admin oddiy foydalanuvchidek ko'radi (egasi imtiyozi o'chadi).
 *  38b: "ochiq" da lokal bazaga qo'shimcha (`applyOpen`): premium bayroqlari yoqiladi, hamma mahalla ochiq, mavsum qulfi yo'q
 *  (`private.in_season` lokal bazada `true`). "serverdek" da mavsum funksiyasi asliga qaytadi, bayroqlar serverdagidek.
 *  Ishlab chiqarish kaliti faqat egasining kompyuteridagi `.env.render` dan o'qiladi va hech qayerga chiqarilmaydi. */
import type { PGlite } from '@electric-sql/pglite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export type LocalMode = 'ochiq' | 'serverdek';
type Row = Record<string, unknown>;
export interface Copy { readonly settings: Row[]; readonly decor_catalog: Row[]; readonly decor_sets: Row[]; readonly decor_discounts: Row[]; readonly districts: Row[];
  /** Lokal egasi (private.owner) — "ochiq"ga qaytganda tiklanadi; serverdan olinmaydi. */
  readonly owner?: number | null }

/** Ochiq bo'lmagan sozlamalardan faqat shaxsiy ma'lumotsizlari (karta raqami, kanal postlari — yo'q). */
const PRIVATE_OK = new Set(['sponsor_threshold', 'release_inactive', 'inactive_days', 'chat_slow_seconds', 'district_auto_open', 'shots_quota_mb', 'shots_ttl_days', 'client_errors_per_day', 'channel_lang']);
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const modeFile = (data: string): string => `${data}/rejim.json`;
const localCopyFile = (data: string): string => `${data}/rejim-lokal-nusxa.json`;
export const serverCopyFile = (data: string): string => `${data}/rejim-server-nusxa.json`;

/** Fayl bo'lmasa — `LOKAL_REJIM` (e2e: sukut "serverdek", eski sinovlar "Tez kunda"ni ko'radi), aks holda "ochiq". */
export const readMode = (data: string): LocalMode => {
  const fallback: LocalMode = process.env.LOKAL_REJIM === 'serverdek' ? 'serverdek' : 'ochiq';
  try { return (JSON.parse(readFileSync(modeFile(data), 'utf8')) as { mode?: string }).mode === 'serverdek' ? 'serverdek' : 'ochiq'; } catch { return fallback; }
};

/** `.env.render` dan (gitda yo'q). Qiymat qaytariladi, lekin hech qachon log/javobga yozilmaydi. */
const prodKeys = (): { readonly url: string; readonly key: string } => {
  const file = `${ROOT}.env.render`;
  if (!existsSync(file)) throw new Error('.env.render topilmadi — serverdan nusxa olib bo‘lmaydi');
  const env = Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).flatMap((l) => { const m = /^([A-Z_]+)=(.*)$/.exec(l); return m ? [[m[1], m[2]?.trim() ?? '']] : []; }));
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) throw new Error('.env.render da SUPABASE_URL yoki kalit yo‘q');
  return { url: env.SUPABASE_URL, key: env.SUPABASE_SERVICE_KEY };
};
const prodRows = async (table: string, query = 'select=*'): Promise<Row[]> => {
  const { url, key } = prodKeys();
  const res = await fetch(`${url}/rest/v1/${table}?${query}`, { headers: { apikey: key, authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`serverdan ${table} olinmadi (HTTP ${res.status})`);
  return (await res.json()) as Row[];
};
/** Serverdagi sozlama va katalog — faqat o'qish. */
export const fetchServerCopy = async (): Promise<Copy> => {
  const settings = (await prodRows('settings', 'select=key,value,is_public')).filter((r) => r.is_public === true || PRIVATE_OK.has(String(r.key)));
  return { settings, decor_catalog: await prodRows('decor_catalog'), decor_sets: await prodRows('decor_sets'), decor_discounts: await prodRows('decor_discounts'), districts: await prodRows('districts', 'select=id,is_open,opened_at') };
};

export const localCopy = async (db: PGlite): Promise<Copy> => {
  const all = async (sql: string): Promise<Row[]> => (await db.query<Row>(sql)).rows;
  return {
    settings: await all('select key, value, is_public from public.settings'), decor_catalog: await all('select * from public.decor_catalog'),
    decor_sets: await all('select * from public.decor_sets'), decor_discounts: await all('select * from public.decor_discounts'), districts: await all('select id, is_open, opened_at from public.districts'),
    owner: ((await db.query<{ t: number }>('select telegram_id::float8 t from private.owner')).rows[0]?.t ?? null),
  };
};

/** Mavjud ustunlar bo'yicha upsert (serverda yangi ustun bo'lsa — tashlab ketiladi).
 *  `mergeObject` — shu ustundagi JSON obyektlar qo'shib birlashtiriladi (nusxada yo'q kalitlar o'chmaydi). */
const upsert = async (db: PGlite, table: string, key: string, rows: readonly Row[], mergeObject?: string): Promise<void> => {
  if (rows.length === 0) return;
  const { rows: colRows } = await db.query<{ column_name: string }>("select column_name from information_schema.columns where table_schema = 'public' and table_name = $1 and is_generated = 'NEVER' and is_identity = 'NO'", [table]);
  const have = new Set(colRows.map((c) => c.column_name));
  const cols = Object.keys(rows[0] ?? {}).filter((c) => have.has(c));
  const list = cols.map((c) => `"${c}"`).join(', ');
  const merged = (c: string): string => `case when jsonb_typeof(${table}."${c}") = 'object' and jsonb_typeof(excluded."${c}") = 'object' then ${table}."${c}" || excluded."${c}" else excluded."${c}" end`;
  const set = cols.filter((c) => c !== key).map((c) => `"${c}" = ${c === mergeObject ? merged(c) : `excluded."${c}"`}`).join(', ');
  await db.query(`insert into public.${table} (${list}) select ${list} from jsonb_populate_recordset(null::public.${table}, $1::jsonb) on conflict ("${key}") do update set ${set}`, [JSON.stringify(rows)]);
};

export const applyCopy = async (db: PGlite, copy: Copy, isServer: boolean): Promise<void> => {
  await db.transaction(async (tx) => {
    const t = tx as unknown as PGlite;
    // 44: lokal nusxa eski bo'lishi mumkin (yangi migratsiyadan oldin saqlangan) — sozlama obyektlariga keyin qo'shilgan
    // kalitlar (masalan `premium.villas`) o'chmasin. Server nusxasi — 1ga 1 (ustidan yoziladi).
    await upsert(t, 'settings', 'key', copy.settings, isServer ? undefined : 'value');
    await upsert(t, 'decor_sets', 'id', copy.decor_sets);
    await upsert(t, 'decor_catalog', 'id', copy.decor_catalog);
    // Serverda yo'q bezaklar (lokal sinovda qo'shilgan) — serverdek rejimda ko'rinmaydi.
    await t.query('update public.decor_catalog set is_active = false where not (id = any($1::text[]))', [copy.decor_catalog.map((r) => String(r.id))]);
    await t.query('delete from public.decor_discounts');
    if (copy.decor_discounts.length > 0) await t.query('insert into public.decor_discounts (decor_id, pct, starts_at, ends_at) select decor_id, pct, starts_at, ends_at from jsonb_populate_recordset(null::public.decor_discounts, $1::jsonb)', [JSON.stringify(copy.decor_discounts)]);
    for (const d of copy.districts) await t.query('update public.districts set is_open = $2, opened_at = $3 where id = $1', [d.id, d.is_open, d.opened_at]);
    // Egasi imtiyozi: serverdek — o'chadi (mavjud bo'lmagan Telegram), ochiq — lokal admin yana egasi.
    // 38b: serverda bayroq kaliti umuman bo'lmasa — o'chiq (lokal "ochiq"dagi true qolib ketmasin).
    if (isServer) for (const key of OPEN_FLAGS.filter((k) => !copy.settings.some((r) => r.key === k))) await t.query("update public.settings set value = 'false' where key = $1", [key]);
    if (isServer) await t.query("update public.settings set value = 'false' where key = $1", [LOCAL_ALL_OPEN]);
    if (isServer) await t.query('insert into private.owner (id, telegram_id) values (true, -1) on conflict (id) do update set telegram_id = -1');
    else if (copy.owner) await t.query('insert into private.owner (id, telegram_id) values (true, $1) on conflict (id) do update set telegram_id = excluded.telegram_id', [copy.owner]);
    else await t.query('delete from private.owner where telegram_id = -1');
  });
};

/** 38b: "Hammasi ochiq" da yoqiladigan premium bayroqlari ("Tez kunda" o'rniga tovar). */
export const OPEN_FLAGS = ['premium_designs_enabled', 'premium_house_enabled', 'palma_villas_open'] as const;
/** 44: faqat lokal bazada — har qanday akkaunt "Olish (lokal)" (admin xaridi). Serverda bu kalit yo'q (migratsiya qo'shmaydi). */
export const LOCAL_ALL_OPEN = 'local_all_open';
/** 44: Palma villa narxlari sukuti (0057 + 0060 (49: yarmi) migratsiyalari bilan bir xil — `server/test/lokal38b.test.ts` solishtiradi).
 *  Lokal bazada yo'qolgan bo'lsa (eski nusxa tiklangan) — "Hammasi ochiq" qayta qo'yadi. */
export const DEFAULT_VILLAS = ['V01', 'V02', 'V03', 'V04', 'V05', 'V06', 'V07', 'V08', 'V09', 'V10']
  .map((id) => ({ id, stars: ['V01', 'V04', 'V05', 'V08'].includes(id) ? 75 : 50, enabled: true }));
/** `private.in_season` — 0014 migratsiyasidagi asl ko'rinishi ("serverdek" ga qaytganda tiklanadi). */
const IN_SEASON_ORIGINAL = `create or replace function private.in_season(p_from date, p_to date, p_now date default current_date) returns boolean language sql stable set search_path = '' as $$
  select case when p_from is null or p_to is null then true
    when to_char(p_from, 'MMDD') <= to_char(p_to, 'MMDD') then to_char(p_now, 'MMDD') between to_char(p_from, 'MMDD') and to_char(p_to, 'MMDD')
    else to_char(p_now, 'MMDD') >= to_char(p_from, 'MMDD') or to_char(p_now, 'MMDD') <= to_char(p_to, 'MMDD') end
$$`;
const IN_SEASON_OPEN = `create or replace function private.in_season(p_from date, p_to date, p_now date default current_date) returns boolean language sql stable set search_path = '' as $$
  select true
$$`;
/** Lokal "Hammasi ochiq": premium bayroqlari, hamma mahalla ochiq, mavsumiy bezaklar yil bo'yi. Takror chaqirsa bo'ladi. */
export const applyOpen = async (db: PGlite): Promise<void> => {
  await db.transaction(async (tx) => {
    await tx.query("insert into public.settings (key, value, is_public) values ($1, 'true', false) on conflict (key) do update set value = 'true'", [LOCAL_ALL_OPEN]);
    await tx.query("update public.settings set value = value || jsonb_build_object('villas', $1::jsonb) where key = 'premium' and not (value ? 'villas')", [JSON.stringify(DEFAULT_VILLAS)]);
    for (const key of OPEN_FLAGS) await tx.query("insert into public.settings (key, value, is_public) values ($1, 'true', true) on conflict (key) do update set value = 'true'", [key]);
    await tx.query('update public.districts set is_open = true, opened_at = coalesce(opened_at, now()) where not is_open');
    await tx.query(IN_SEASON_OPEN);
  });
};
/** "Serverdek": mavsum funksiyasi asliga (bayroq va mahallalar — server nusxasidan). */
export const restoreSeason = async (db: PGlite): Promise<void> => { await db.query(IN_SEASON_ORIGINAL); };
/** `npm run dev` ishga tushganda — saqlangan rejimga mos holat. */
export const applyModeState = async (db: PGlite, mode: LocalMode): Promise<void> => {
  if (mode === 'ochiq') await applyOpen(db);
  else await restoreSeason(db);
};

/** Rejimni almashtiradi. "serverdek"ga birinchi o'tishda lokal holat saqlanadi, "ochiq"ga qaytganda tiklanadi. */
export const setMode = async (db: PGlite, data: string, mode: LocalMode): Promise<{ readonly mode: LocalMode; readonly copied: Record<string, number> }> => {
  const now = readMode(data);
  if (mode === 'serverdek') {
    const server = await fetchServerCopy();
    if (now === 'ochiq') writeFileSync(localCopyFile(data), JSON.stringify(await localCopy(db)));
    writeFileSync(serverCopyFile(data), JSON.stringify(server));
    await applyCopy(db, server, true);
    await restoreSeason(db);
    writeFileSync(modeFile(data), JSON.stringify({ mode, at: new Date().toISOString() }));
    return { mode, copied: Object.fromEntries(Object.entries(server).map(([k, v]) => [k, (v as Row[]).length])) };
  }
  if (now === 'serverdek' && existsSync(localCopyFile(data))) await applyCopy(db, JSON.parse(readFileSync(localCopyFile(data), 'utf8')) as Copy, false);
  await applyOpen(db);
  writeFileSync(modeFile(data), JSON.stringify({ mode, at: new Date().toISOString() }));
  return { mode, copied: {} };
};
