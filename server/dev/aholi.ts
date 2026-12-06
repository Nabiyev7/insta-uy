/** 38-qadam: lokal "soxta aholi" — ~300 uy, 60 ta egasi (hammasi `demo_` nik), turli level, bezak, premium dizayn,
 *  auksion g'oliblari va Palma orol egalari. FAQAT lokal bazaga (PGlite); ishlab chiqarishga hech qachon tushmaydi —
 *  `npm run chiqar` migratsiyalarda va serverda `demo_` niklar yo'qligini tekshiradi. */
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync, writeFileSync } from 'node:fs';
import { PALMA_DECOR, PALMA_PLOTS, PALMA_SPOT_IDS, decodePlan, hash01, hasSpot, palmaDecorKey, villaOf, type EncodedPlan } from '../../packages/shared/src/index.ts';
import { pickPlaces } from './demo.ts';

export const DEMO_PREFIX = 'demo_';
const NAMES = [
  'aziz', 'malika', 'jasur', 'nilufar', 'bekzod', 'dilnoza', 'sardor', 'madina', 'otabek', 'shahzoda', 'jahongir', 'sevara', 'umid', 'kamola', 'sherzod',
  'zarina', 'doston', 'feruza', 'akmal', 'lola', 'bobur', 'gulnora', 'timur', 'nodira', 'farrux', 'dilfuza', 'islom', 'mohira', 'rustam', 'saida',
  'anvar', 'yulduz', 'diyor', 'mubina', 'elyor', 'charos', 'javohir', 'oydin', 'ulugbek', 'barno', 'abror', 'munisa', 'shoxrux', 'robiya', 'asadbek',
  'laylo', 'behruz', 'gulruh', 'ravshan', 'nigora', 'samandar', 'ziyoda', 'alisher', 'kumush', 'firdavs', 'sabina', 'humoyun', 'durdona', 'nodir', 'xurshida',
] as const;
const DESIGNS = ['p_villa', 'p_shale', 'p_saroy'] as const;
const TARGET = 300;
const PALMA_OWNERS = 24;
const AUCTION_WINS = 3;
const PREMIUM = 24;
const NEAR_DISTRICTS = 3;

export interface Aholi { readonly houses: number; readonly owners: number; readonly premium: number; readonly lots: number; readonly palma: number }

/** Palma orol villalari bazada sotilmaydi (37-qadam: yopiq) — lokal egalar alohida faylda, `/dev/mode` orqali saytga. */
export const palmaOwnersFile = (dataRoot: string): string => `${dataRoot}/aholi-palma.json`;
export const readPalmaOwners = (dataRoot: string): Record<string, string> => {
  try { return JSON.parse(readFileSync(palmaOwnersFile(dataRoot), 'utf8')) as Record<string, string>; } catch { return {}; }
};

const hasAholi = async (db: PGlite): Promise<boolean> =>
  (await db.query("select 1 from public.profiles where left(login, 5) = 'demo_' limit 1")).rows.length > 0;

/** Lokal bazadan soxta aholini olib tashlaydi (`AHOLI=yangi npm run dev` — qayta yaratish uchun). Haqiqiy (lokal) akkauntlarga tegmaydi. */
export const clearAholi = async (db: PGlite): Promise<void> => {
  await db.transaction(async (tx) => {
    const demo = "(select user_id from public.profiles where left(login, 5) = 'demo_')";
    await tx.query(`update public.lots set owner = null, instagram = null, title = null, won_at = null, won_stars = null where owner in ${demo}`);
    await tx.query(`delete from public.plot_state where owner in ${demo}`);
    await tx.query(`delete from public.profiles where user_id in ${demo}`);
    await tx.query("delete from auth.users where left(email, 5) = 'demo_' and email like '%@demo.local'");
  });
};

/** Bir marta ishlaydi (bazada `demo_` egalar bo'lsa — hech narsa qilmaydi). */
export const seedAholi = async (db: PGlite, dataRoot: string): Promise<Aholi | null> => {
  if (await hasAholi(db)) return null;
  const plan = decodePlan(JSON.parse(readFileSync(new URL('../../packages/shared/data/masterplan.json', import.meta.url), 'utf8')) as EncodedPlan);
  const { rows: taken } = await db.query<{ plot_id: string }>('select plot_id from public.plot_state');
  const busy = new Set(taken.map((r) => r.plot_id));
  const { rows: gone } = await db.query<{ plot_id: string }>('select plot_id from public.plots_removed').catch(() => ({ rows: [] as { plot_id: string }[] }));
  for (const r of gone) busy.add(r.plot_id);
  const free = plan.plots.filter((p) => !busy.has(p.id));
  // Premium dizayn faqat villa uchastkasiga — ular kam, shuning uchun alohida tanlanadi.
  const villas = free.filter((p) => p.type === 'villa').sort((a, b) => hash01(`v:${a.id}`) - hash01(`v:${b.id}`)).slice(0, PREMIUM);
  const premiumIds = new Set(villas.map((p) => p.id));
  // Oddiy uylar markazga yaqin 1–3 mahallada — shahar "yashayotgan" ko'rinsin.
  const rest = free.filter((p) => !premiumIds.has(p.id) && p.districtId <= NEAR_DISTRICTS);
  const share = (TARGET - villas.length) / Math.max(1, rest.length);
  const chosen = [...villas, ...rest.filter((p) => hash01(`aholi:${p.id}`) < share)].slice(0, TARGET);

  await db.query('update public.districts set is_open = true, opened_at = coalesce(opened_at, now())');
  const owners: string[] = [];
  for (const [i, name] of NAMES.entries()) {
    const nick = `${DEMO_PREFIX}${name}`;
    const { rows } = await db.query<{ id: string }>('insert into auth.users (email, password) values ($1, $2) returning id', [`${nick}@demo.local`, 'x:y']);
    const uid = rows[0]?.id;
    if (!uid) continue;
    const coins = Math.floor(hash01(`c${name}`) * 40_000);
    await db.query('insert into public.profiles (user_id, login, instagram, ref_code, free_used, coins) values ($1, $2, $3, $4, true, $5)', [uid, nick, nick, `demo${String(i).padStart(4, '0')}`, coins]);
    owners.push(uid);
  }

  let premium = 0;
  for (const [i, p] of chosen.entries()) {
    const k = Math.floor(hash01(`o${p.id}`) * owners.length);
    const owner = owners[k];
    if (!owner) continue;
    const name = NAMES[k] ?? 'x';
    const h = hash01(`t${p.id}`);
    const design = premiumIds.has(p.id) ? DESIGNS[i % DESIGNS.length] : null;
    if (design) premium += 1;
    const tier = design ? 5 : 1 + Math.floor(h ** 1.4 * 5);
    const label = tier === 5 ? (hash01(`g${p.id}`) < 0.4 ? 'gold' : 'silver') : tier >= 3 && h < 0.5 ? 'silver' : 'plain';
    const places = design ? {} : pickPlaces(p.id, tier);
    await db.query(
      "insert into public.plot_state (plot_id, status, owner, instagram, bio, tier, wall, roof, places, wall_material, frame, door, label, design) values ($1, 'owned', $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)",
      [p.id, owner, `${DEMO_PREFIX}${name}`, 'Soxta aholi (lokal)', tier, Math.floor(hash01(`w${p.id}`) * 6), Math.floor(hash01(`r${p.id}`) * 5), JSON.stringify(places), Math.floor(hash01(`m${p.id}`) * 3), Math.floor(hash01(`f${p.id}`) * 3), Math.floor(hash01(`d${p.id}`) * 3), label, design],
    );
  }

  const { rows: lots } = await db.query<{ id: string }>('select id from public.lots where owner is null order by sort limit $1', [AUCTION_WINS]);
  for (const [i, lot] of lots.entries()) {
    const name = NAMES[(i * 7) % NAMES.length] ?? 'x';
    await db.query("update public.lots set owner = (select user_id from public.profiles where login = $2), instagram = $2, title = $3, won_at = now() - interval '1 day', won_stars = $4 where id = $1",
      [lot.id, `${DEMO_PREFIX}${name}`, `${name[0]?.toUpperCase()}${name.slice(1)} va do‘stlari`, 120 + i * 40]);
  }

  const palma = Object.fromEntries(PALMA_PLOTS.filter((p) => hash01(`palma:${p.id}`) < PALMA_OWNERS / PALMA_PLOTS.length).map((p) => [p.id, `${DEMO_PREFIX}${NAMES[Math.floor(hash01(`po${p.id}`) * NAMES.length)] ?? 'x'}`]));
  writeFileSync(palmaOwnersFile(dataRoot), JSON.stringify(palma, null, 1));
  return { houses: chosen.length, owners: owners.length, premium, lots: lots.length, palma: Object.keys(palma).length };
};

/** 41-qadam: lokal Palma egalari (`aholi-palma.json`) bazaga — villa (sukut dizayni) va har joyga ~55% ehtimol bilan bezak.
 *  Bir marta (bazada `demo_` villasi bo'lsa — hech narsa qilmaydi). Faqat lokal. */
export const seedPalmaVillas = async (db: PGlite, dataRoot: string): Promise<number> => {
  const has = await db.query("select 1 from public.palma_villas v join public.profiles p on p.user_id = v.owner where left(p.login, 5) = 'demo_' limit 1").catch(() => null);
  if (!has || has.rows.length > 0) return 0;
  let made = 0;
  for (const [plot, login] of Object.entries(readPalmaOwners(dataRoot))) {
    const design = villaOf(plot);
    const places = Object.fromEntries(PALMA_SPOT_IDS.filter((spot) => hasSpot(design, spot) && hash01(`pv:${plot}:${spot}`) < 0.55).flatMap((spot) => {
      const options = PALMA_DECOR.filter((d) => d.spot === spot && !d.isFree);
      const pick = options[Math.floor(hash01(`pd:${plot}:${spot}`) * options.length)];
      return pick ? [[spot, palmaDecorKey(pick.id)]] : [];
    }));
    const { rows } = await db.query('insert into public.palma_villas (plot_id, owner, design, places) select $1, user_id, $3, $4 from public.profiles where login = $2 on conflict do nothing returning plot_id', [plot, login, design, JSON.stringify(places)]);
    made += rows.length;
  }
  return made;
};
