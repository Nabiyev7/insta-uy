/** Bo'sh shahar jonliroq: markazga yaqin bo'sh joylar belgisi, "bugun N kishi uy oldi" va "@nik hozirgina uy oldi" xabari. Sof hisob. */
import { isFreeType, type Plot } from '../../../../packages/shared/src/index.ts';
import { fmt } from './fmt.ts';

interface ClaimProfile { readonly free_used: boolean; readonly plots?: readonly unknown[] }
/** Bo'sh joyda uy qura oladimi (mehmon ham)? Kamida 1 ta uyi bor (admin ham) yoki bepul uyini olgan — yo'q. */
export const canClaimFree = (p: ClaimProfile | null | undefined): boolean => !p || (!p.free_used && (p.plots?.length ?? 0) === 0);

/** Bo'sh joy belgilari ("+", ramka, "Bu joy sizni kutyapti") chiziladimi: mehmonga — ha; kirgan bo'lsa — faqat uysizga;
 *  hali noma'lum (profil kelmagan, internet uzilgan, Mini App kirishi) — yo'q (uyi bor odamga bir lahzaga ham chiqmasin). */
export const showClaimMarks = (authState: 'unknown' | 'guest' | 'user', p: ClaimProfile | null | undefined): boolean =>
  authState === 'guest' ? true : authState === 'user' && p ? canClaimFree(p) : false;

/** Belgi shuncha joyda (tezlik uchun). */
export const WAITING_MAX = 20;
/** Yangi uy xabari daqiqasiga ko'pi bilan 1 ta. */
export const NEWS_GAP_MS = 60_000;

/** Ochiq tumanlardagi, markaziy maydonga eng yaqin bo'sh bepul joylar. */
export const waitingPlots = (plots: readonly Plot[], taken: ReadonlySet<string> | ReadonlyMap<string, unknown>, open: ReadonlySet<number>, max = WAITING_MAX): readonly Plot[] =>
  plots.filter((p) => open.has(p.districtId) && isFreeType(p.type) && !taken.has(p.id))
    .map((p) => ({ p, d: Math.hypot(p.x, p.z) })).sort((a, b) => a.d - b.d).slice(0, max).map((x) => x.p);

export interface HousesCount { readonly today: number; readonly total: number }
export interface Founders { readonly taken: number; readonly limit: number }
export interface CountWords { readonly today: string; readonly total: string; readonly first: string; readonly founders: string }
/** Hisob shundan kam bo'lsa ko'rsatilmaydi (yangi odamga shahar bo'sh ko'rinmasin) — admin sozlamasi `lively_min_total`. */
export const LIVELY_MIN_TOTAL = 50;
/** Hisoblagich matni (25-qadam):
 *  jami < chegara — asoschi joylari qolgan bo'lsa "Asoschi joylari: N ta qoldi · +C tanga", bo'lmasa "Birinchilardan bo'ling!";
 *  jami ≥ chegara — bugun 0 bo'lsa "Shaharda M ta uy", aks holda "Bugun N kishi uy oldi · jami M". */
export const countLine = (c: HousesCount | undefined, words: CountWords, opts: { readonly min?: number; readonly founders?: Founders; readonly founderCoins?: number } = {}): string => {
  const min = opts.min ?? LIVELY_MIN_TOTAL;
  if (!c || c.total < min) {
    const f = opts.founders;
    const left = f ? f.limit - f.taken : 0;
    return left > 0 && (opts.founderCoins ?? 0) > 0 ? words.founders.replace('{n}', fmt(left)).replace('{c}', fmt(opts.founderCoins ?? 0)) : words.first;
  }
  return c.today === 0 ? words.total.replace('{m}', fmt(c.total)) : words.today.replace('{n}', fmt(c.today)).replace('{m}', fmt(c.total));
};

interface HouseLike { readonly nick: string | null }
/** Oxirgi yangilanishda paydo bo'lgan (o'zimniki emas) uy egasining niki — xabar uchun; tez-tez bo'lsa null. */
/** `before` = null — birinchi yuklanish (hamma uy "yangi" emas). */
export const newNeighbourNick = (before: ReadonlyMap<string, HouseLike> | null, after: ReadonlyMap<string, HouseLike>, mine: ReadonlySet<string>, lastAt: number, now: number): string | null => {
  if (!before || now - lastAt < NEWS_GAP_MS) return null;
  for (const [id, h] of after) if (!before.has(id) && !mine.has(id) && h.nick) return h.nick;
  return null;
};
