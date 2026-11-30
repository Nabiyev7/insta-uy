/** "28-noyabrdan beri shaharda" / "в городе с 28 ноября" (23-qadam: sodda til, raqamli sana o'rniga). */
const UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const TASHKENT_MS = 5 * 3_600_000;

/** Kun va oy (Toshkent vaqti); boshqa yil bo'lsa — yil ham. */
export const sinceDay = (iso: string, lang: 'uz' | 'ru', now = new Date()): string => {
  const d = new Date(new Date(iso).getTime() + TASHKENT_MS);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.getUTCDate();
  const month = d.getUTCMonth();
  const year = d.getUTCFullYear() !== new Date(now.getTime() + TASHKENT_MS).getUTCFullYear() ? d.getUTCFullYear() : null;
  if (lang === 'ru') return `${day} ${RU[month]}${year ? ` ${year}` : ''}`;
  return `${year ? `${year}-yil ` : ''}${day}-${UZ[month]}`;
};
