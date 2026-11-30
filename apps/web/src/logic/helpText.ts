/** Yordam matnidagi narxlar sozlamadan (23-qadam: qo'lda yozilgan "300 / 1 000 / …" eskirgan edi). */
import type { Lang } from '../../../../packages/shared/src/index.ts';

type Doc = Readonly<Record<Lang, readonly (readonly [string, readonly string[]])[]>>;
const fmt = (n: number): string => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** "2-level — 150, 3 — 450, 4 — 1 000, 5 — 1 500" / "2-й — 150, 3-й — 450, …". */
export const tierPricesText = (tier: Readonly<Record<string, number>>, lang: Lang): string => {
  const rows = Object.entries(tier).map(([k, v]) => [Number(k), Number(v)] as const).filter(([k, v]) => k >= 2 && v > 0).sort((a, b) => a[0] - b[0]);
  return rows.map(([k, v], i) => (lang === 'ru' ? `${k}-й — ${fmt(v)}` : `${i === 0 ? `${k}-level` : k} — ${fmt(v)}`)).join(', ');
};

/** `{tiers}` va `{referral}` ni to'ldiradi (asl hujjat o'zgarmaydi). */
export const fillHelp = (doc: Doc, lang: Lang, tier: Readonly<Record<string, number>>, referral: number): readonly (readonly [string, readonly string[]])[] =>
  doc[lang].map(([q, answers]) => [q, answers.map((a) => a.replace('{tiers}', tierPricesText(tier, lang)).replace('{referral}', fmt(referral)))] as const);
