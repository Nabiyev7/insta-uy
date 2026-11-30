/** Reyting (22-qadam B): tablar, shohsupa va "Siz" qatori — sof mantiq (testlangan). */
export type RankTab = 'popular' | 'houses' | 'inviters';
export const RANK_TABS: readonly RankTab[] = ['popular', 'houses', 'inviters'];
export const RANK_LIMIT = 20;

export interface MyPlace { readonly place: number | null; readonly value: number; readonly need?: number | null }
export interface MyRank {
  readonly staff?: boolean;
  /** Admin "Reytingda ko'rsatmaslik" belgisini qo'ygan (25-qadam). */
  readonly hidden?: boolean;
  readonly nick?: string;
  readonly hasHouse?: boolean;
  readonly popular?: MyPlace | null;
  readonly houses?: MyPlace | null;
  readonly inviters?: MyPlace | null;
}

/** Pastki "Siz" qatori: yo'q (mehmon/xodim yoki ro'yxatda ajratilgan) · uy oling · o'rin (+ maslahat) · birinchi taklifchi bo'ling. */
export type RankFooter =
  | { readonly kind: 'none' }
  | { readonly kind: 'noHouse' }
  | { readonly kind: 'hidden' }
  | { readonly kind: 'firstInvite' }
  | { readonly kind: 'place'; readonly place: number | null; readonly need: number | null };

export const isInList = (p: MyPlace | null | undefined, tab: RankTab): boolean =>
  Boolean(p && p.place !== null && p.place <= RANK_LIMIT && (tab === 'houses' || p.value > 0));

export const rankFooter = (me: MyRank | null | undefined, tab: RankTab): RankFooter => {
  if (!me || me.staff) return { kind: 'none' };
  if (me.hidden) return { kind: 'hidden' };
  if (tab !== 'inviters' && !me.hasHouse) return { kind: 'noHouse' };
  const p = me[tab];
  if (!p) return tab === 'inviters' ? { kind: 'firstInvite' } : { kind: 'none' };
  if (isInList(p, tab)) return { kind: 'none' };
  return { kind: 'place', place: p.place, need: tab === 'houses' ? null : p.need ?? null };
};

/** Shohsupa tartibi: chapda 2, o'rtada 1, o'ngda 3 (bor bo'lganlari). */
export const podiumOrder = <T,>(top: readonly T[]): readonly { readonly item: T; readonly place: number }[] =>
  [1, 0, 2].flatMap((i) => (top[i] === undefined ? [] : [{ item: top[i] as T, place: i + 1 }]));

export const parseTab = (raw: string | null): RankTab => (RANK_TABS as readonly string[]).includes(raw ?? '') ? (raw as RankTab) : 'popular';
