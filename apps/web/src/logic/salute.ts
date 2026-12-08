/** 47-qadam: haqiqiy otashin salyut — dastur (qachon qaysi raketa), takrorlar va nik vaqti. Sof hisob (Three.js yo'q) — test qilinadi.
 *  Sotib olingan salyut: 12 s (shar portlashlar → oltin tol → uchqunli nik), keyin nik 1 soat osmonda, shou har N daqiqada takrorlanadi.
 *  Mushak bezagi: 5 s, faqat shar portlashlar, niksiz. Bir xil urug' (seed) — hammada bir xil shou. */

export type ShowKind = 'salyut' | 'mushak';
export type BurstKind = 'peony' | 'willow' | 'nick';
/** Bitta raketa: uchish vaqti (shou boshidan, s), joyi (markazga nisbatan, m), portlash balandligi (asosdan, m), rangi. */
export interface Launch { readonly at: number; readonly kind: BurstKind; readonly x: number; readonly z: number; readonly h: number; readonly color: readonly [number, number, number] }
/** Faol salyut (server: `api_salute`, jonli `fireworks`). Vaqtlar — ms (Date.now bilan bir xil). */
export interface ActiveSalute { readonly id: number; readonly plot: string | null; readonly nick: string | null; readonly starts: number; readonly ends: number }

export const SALUTE_SECONDS = 12;
export const MUSHAK_SECONDS = 5;
/** Raketa ko'tarilib portlagach uchqunlar yana shuncha soniya yashaydi (shou "tugashi"). */
export const SHOW_TAIL = 4;
/** Nik raketasi shu vaqtda uchadi (s) va ~0,9 s da portlaydi; nik shu paytdan 1 soat oxirigacha turadi. */
export const NICK_LAUNCH_AT = 8.6;
export const NICK_APPEARS_AT = 9.5;
/** Nik soat tugashidan shuncha oldin pastga oqib so'na boshlaydi, s. */
export const NICK_FADE = 3;
/** Nik — uy tepasidan shuncha baland, m (uzoqdan ham o'qiladi). */
export const NICK_HEIGHT = 60;
/** Uchqunli nik nuqtalari — ko'pi bilan. */
export const NICK_POINTS = 600;
export const REPEAT_DEFAULT = 10;
const REPEAT_MIN = 5;
const REPEAT_MAX = 60;
/** Uyi yo'q odam salyuti — markaziy minora ustida (minora 200 m). */
export const TOWER_TOP = { x: 0, y: 200, z: 0 } as const;

export const PALETTE: readonly (readonly [number, number, number])[] = [[1, 0.3, 0.35], [0.35, 0.8, 1], [1, 0.85, 0.3], [0.6, 1, 0.4], [0.85, 0.45, 1], [1, 0.55, 0.2]];
export const GOLD: readonly [number, number, number] = [1, 0.78, 0.35];
export const NICK_COLOR: readonly [number, number, number] = [1, 0.9, 0.55];

/** Urug'li tasodif (mulberry32): bir xil urug' — bir xil ketma-ketlik. */
export const seeded = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Shou dasturi. Salyut: 9 ta shar (~6 s) → 4 ta oltin tol (~2 s) → nik (faqat nik bo'lsa); mushak: 5 ta shar (5 s ichida). */
export const showProgram = (kind: ShowKind, seed: number, hasNick: boolean): readonly Launch[] => {
  const r = seeded(seed);
  const color = (): readonly [number, number, number] => PALETTE[Math.floor(r() * PALETTE.length)] ?? GOLD;
  if (kind === 'mushak') {
    return Array.from({ length: 5 }, (_, k): Launch => ({ at: k * 0.6, kind: 'peony', x: (r() - 0.5) * 16, z: (r() - 0.5) * 8, h: 26 + r() * 8, color: color() }));
  }
  const peony = Array.from({ length: 9 }, (_, k): Launch => ({ at: k * 0.7, kind: 'peony', x: (r() - 0.5) * 30, z: (r() - 0.5) * 10, h: 38 + r() * 12, color: color() }));
  const willow = Array.from({ length: 4 }, (_, k): Launch => ({ at: 6.2 + k * 0.5, kind: 'willow', x: (k - 1.5) * 9, z: 0, h: 46, color: GOLD }));
  return [...peony, ...willow, ...(hasNick ? [{ at: NICK_LAUNCH_AT, kind: 'nick', x: 0, z: 0, h: NICK_HEIGHT, color: NICK_COLOR } satisfies Launch] : [])];
};

/** Admin sozlamasi `salute_repeat_min` (5–60, standart 10). */
export const repeatMinutes = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(REPEAT_MAX, Math.max(REPEAT_MIN, Math.round(n))) : REPEAT_DEFAULT;
};

/** Hozirgi takror: tartib raqami va shou boshidan o'tgan vaqt (s). Shou ketmayotgan bo'lsa yoki soat tugagan bo'lsa — null. Hammada soat bo'yicha bir xil. */
export const showNow = (s: ActiveSalute, now: number, repeatMin: number): { readonly index: number; readonly age: number } | null => {
  if (now < s.starts || now >= s.ends) return null;
  const gap = repeatMin * 60_000;
  const index = Math.floor((now - s.starts) / gap);
  const age = (now - s.starts - index * gap) / 1000;
  return age < SALUTE_SECONDS + SHOW_TAIL ? { index, age } : null;
};

/** Takrorlar soni (0, 10, 20 … 50-daqiqa — 1 soatda 6 ta). */
export const repeatCount = (s: ActiveSalute, repeatMin: number): number => Math.max(1, Math.ceil((s.ends - s.starts) / (repeatMin * 60_000)));

/** Nik holati: ko'rinmaydi (null) yoki 0…1 — qanchalik yonib turibdi (oxirida so'nadi). Birinchi shoudan keyin soat oxirigacha. */
export const nickGlow = (s: ActiveSalute, now: number): number | null => {
  if (!s.nick || now < s.starts + NICK_APPEARS_AT * 1000 || now >= s.ends) return null;
  return Math.min(1, (s.ends - now) / (NICK_FADE * 1000));
};

/** Salyut uchqunlari soni — sifatga qarab (nik nuqtalari ham shu ichida). `particles` 0 — soddalashtirilgan. */
export const SPARK_LIMIT: Readonly<Record<'low' | 'mid' | 'high', number>> = { low: 1500, mid: 3500, high: 6000 };
/** Bir vaqtda shuncha nik chiziladi (eng yaqinlari). */
export const NICK_SLOTS: Readonly<Record<'low' | 'mid' | 'high', number>> = { low: 1, mid: 2, high: 2 };
/** Bir vaqtda shuncha shou to'liq ketadi; ortig'ida eskisi qisqaradi (yangi raketa uchirmaydi). */
export const MAX_SHOWS = 2;
/** Shundan uzoq salyut hisoblanmaydi, m. */
export const SALUTE_RANGE = 1400;
/** Kunduzi osmon shu masofadagi salyutda qorong'ilashadi, m. */
export const DIM_RANGE = 700;

/** Matn nuqtalarini ≤ `max` gacha siyraklashtiradi (har k-chi). */
export const thinPoints = <T>(pts: readonly T[], max = NICK_POINTS): readonly T[] => {
  if (pts.length <= max) return pts;
  const step = pts.length / max;
  return Array.from({ length: max }, (_, i) => pts[Math.floor(i * step)]!);
};

/** Ovoz masofaga qarab pasayadi: 0 m — 1, ~900 m dan — 0. */
export const soundGain = (dist: number): number => Math.max(0, 1 - dist / 900) ** 2;

/** Serverdan kelgan qator (ISO vaqtlar) → ActiveSalute; noto'g'ri bo'lsa null. */
export const parseSalute = (raw: unknown): ActiveSalute | null => {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const starts = Date.parse(String(r.starts));
  const ends = Date.parse(String(r.ends));
  if (typeof r.id !== 'number' || !Number.isFinite(starts) || !Number.isFinite(ends)) return null;
  return { id: r.id, plot: typeof r.plot === 'string' ? r.plot : null, nick: typeof r.nick === 'string' && r.nick ? r.nick : null, starts, ends };
};
/** Ro'yxatga qo'shish: id bo'yicha yangilanadi, tugaganlari olib tashlanadi. */
export const mergeSalutes = (list: readonly ActiveSalute[], add: readonly ActiveSalute[], now: number): readonly ActiveSalute[] => {
  const byId = new Map(list.map((s) => [s.id, s]));
  for (const s of add) byId.set(s.id, s);
  return [...byId.values()].filter((s) => s.ends > now).sort((a, b) => a.starts - b.starts);
};
