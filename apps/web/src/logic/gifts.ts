/** 51-qadam: admin sovg'alari (oluvchi tomoni) — tabrik kartasi va "Sovg'alar" qutisi. Sof hisob (testlanadi). */
export type GiftKind = 'coins' | 'decor' | 'set' | 'salute' | 'house' | 'tier' | 'design' | 'villa' | 'lot';
export interface MyGift {
  readonly id: number; readonly kind: GiftKind; readonly uz: string; readonly ru: string; readonly message?: string; readonly plot?: string; readonly at: string;
  readonly seen: boolean; readonly design?: string; readonly lot?: string; readonly items?: readonly string[];
}
/** Tabrik kartasi: eng yangi ko'rilmagan sovg'a. */
export const newGift = (gifts: readonly MyGift[] | null): MyGift | null => gifts?.find((g) => !g.seen) ?? null;
export const unseenCount = (gifts: readonly MyGift[] | null): number => gifts?.filter((g) => !g.seen).length ?? 0;

/** "Ko'rish" bosilganda nima bo'ladi: uy — qurilish effekti, villa/lot — o'z oynasi, qolgani — quti. */
export type GiftOpen = { readonly to: 'build'; readonly plot: string; readonly tier?: number } | { readonly to: 'palma'; readonly id: string } | { readonly to: 'lot'; readonly id: string } | { readonly to: 'box' };
export const giftOpen = (g: MyGift, tierOf: (plot: string) => number | undefined): GiftOpen => {
  if ((g.kind === 'house' || g.kind === 'design') && g.plot) return { to: 'build', plot: g.plot };
  if (g.kind === 'tier' && g.plot) return { to: 'build', plot: g.plot, tier: tierOf(g.plot) ?? 5 };
  if (g.kind === 'villa' && g.plot) return { to: 'palma', id: g.plot };
  if (g.kind === 'lot' && g.lot) return { to: 'lot', id: g.lot };
  return { to: 'box' };
};

/** Qutidagi bezaklar: sovg'a qilingan bezaklardan hali qo'yilmaganlari (bir xil bezak bir marta, soni bilan). */
export const boxDecor = (gifts: readonly MyGift[] | null, owned: Readonly<Record<string, number>>, placed: (id: string) => number): readonly { readonly id: string; readonly free: number }[] => {
  const ids = [...new Set((gifts ?? []).flatMap((g) => g.items ?? []))];
  return ids.map((id) => ({ id, free: Math.max(0, (owned[id] ?? 0) - placed(id)) })).filter((x) => x.free > 0);
};
