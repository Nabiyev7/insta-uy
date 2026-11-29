/** Uylar ro'yxatining farqi (20-qadam D): server `?since=<versiya>` ga faqat o'zgargan uylar (`set`) va yo'qolganlarini (`del`) qaytaradi. */
export interface CityDelta<R> { readonly set: readonly R[]; readonly del: readonly string[] }

export const isCityDelta = (v: unknown): v is CityDelta<unknown> =>
  typeof v === 'object' && v !== null && Array.isArray((v as { set?: unknown }).set) && Array.isArray((v as { del?: unknown }).del);

/** Eski ro'yxat + farq → yangi ro'yxat (eski massiv o'zgarmaydi). Qatorning 0-elementi — uchastka ID. */
export const applyCityDelta = <R extends readonly unknown[]>(rows: readonly R[], delta: CityDelta<R>): readonly R[] => {
  const byPlot = new Map(rows.map((r) => [String(r[0]), r]));
  for (const plot of delta.del) byPlot.delete(plot);
  for (const r of delta.set) byPlot.set(String(r[0]), r);
  return [...byPlot.values()];
};

/** Hamma bir soniyada urilmasin: davr ± `spread` ms tasodifiy siljish. */
export const jittered = (periodMs: number, spreadMs: number, random: () => number = Math.random): number =>
  Math.max(1000, Math.round(periodMs + (random() - 0.5) * 2 * spreadMs));
