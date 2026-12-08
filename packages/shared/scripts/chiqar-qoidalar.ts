/** 38-qadam: `npm run chiqar` qoidalari (sof funksiyalar — testlanadi): migratsiya faqat qo'shuvchimi, soxta aholi, bot xabarlari. */
export const SITE_URL = 'https://citylanduz.pages.dev';

/** Faqat qo'shuvchi bo'lmagan amallar: jadval/ustun/sxema o'chirish, nomini yoki turini o'zgartirish, truncate. */
const DESTRUCTIVE: readonly (readonly [RegExp, string])[] = [
  [/\bdrop\s+table\b/i, 'jadval o‘chiriladi (drop table)'],
  [/\bdrop\s+column\b/i, 'ustun o‘chiriladi (drop column)'],
  [/\bdrop\s+schema\b/i, 'sxema o‘chiriladi (drop schema)'],
  // Funksiya nomini almashtirish (`alter function … rename to …_v22`) xavfsiz — faqat jadval/ustun tekshiriladi.
  [/\balter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?[\w."]+\s+rename\b/i, 'jadval yoki ustun nomi o‘zgaradi (rename)'],
  [/\balter\s+column\s+\w+\s+(?:set\s+data\s+)?type\b/i, 'ustun turi o‘zgaradi'],
  [/(?:^|;)\s*truncate\s+[\w."]/im, 'jadval tozalanadi (truncate)'],
  [/\bdrop\s+(?:materialized\s+)?view\b/i, 'ko‘rinish o‘chiriladi (drop view)'],
  [/\balter\s+column\s+\w+\s+set\s+not\s+null\b/i, 'ustun majburiy bo‘ladi (set not null — eski kod yozolmay qolishi mumkin)'],
];
const stripComments = (sql: string): string => sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
/** Bo'sh ro'yxat — migratsiya faqat qo'shuvchi (eski kod yangi baza bilan ishlay oladi). */
export const destructiveSql = (sql: string): readonly string[] => {
  const clean = stripComments(sql);
  return DESTRUCTIVE.filter(([re]) => re.test(clean)).map(([, why]) => why);
};
/** Soxta aholi (`demo_`) migratsiyaga tushmasin. */
export const hasDemoData = (sql: string): boolean => /\bdemo_/i.test(stripComments(sql));

/** `abc1234 feat: 37b — …` → `37b — …` */
export const plainTitle = (line: string): string => line.replace(/^[0-9a-f]{7,} /, '').replace(/^(?:feat|fix|docs|chore|refactor|perf|test|ci)(?:\([^)]*\))?!?:\s*/, '');

const MAX_TITLES = 15;
const rollbackLine = (back: string | null, isRolledBack: boolean, isPushed: boolean): string => {
  if (isRolledBack) return `Sayt, admin va Worker oldingi versiyaga orqaga qaytarildi (${back ?? '?'}).`;
  return isPushed ? 'Orqaga qaytish to‘liq bo‘lmadi — qo‘lda tekshirish kerak.' : 'Sayt va admin o‘zgarmadi.';
};
export const successText = (version: string, titles: readonly string[]): string => [
  `✅ Serverga chiqdi: ${version}`,
  'O‘zgarishlar:',
  ...(titles.length ? titles.slice(0, MAX_TITLES).map((t) => `• ${t}`) : ['• (kod o‘zgarmadi)']),
  ...(titles.length > MAX_TITLES ? [`… yana ${titles.length - MAX_TITLES} ta`] : []),
  `Sayt: ${SITE_URL}`,
].join('\n');
/** `isPushed` — main GitHub'ga yuborilgan: jonli server (Render) yangi kodda qoladi, tarix qayta yozilmaydi — tuzatish keyingi chiqarishda. */
export const failText = (version: string, step: string, back: string | null, isRolledBack: boolean, isPushed = false): string => [
  `⚠️ Chiqarish ${version} — xato: ${step}`,
  rollbackLine(back, isRolledBack, isPushed),
  ...(isPushed ? ['GitHub main va jonli server (Render) yangi commitda qoldi — tuzatish keyingi chiqarishda.'] : []),
  'Baza migratsiyalari qoladi (faqat qo‘shuvchi — eski kod ishlay oladi).',
].join('\n');

/** 45: Windows'da buyruq qobiq (shell) orqali bitta satr bo'lib ketadi — bo'sh joyli argument (masalan "instagram uy" papkasidagi
 *  rasm yo'li) qo'shtirnoqqa olinadi, aks holda ikkiga bo'linadi. */
export const shellArg = (arg: string): string => (/[\s"&|<>^()]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg);
