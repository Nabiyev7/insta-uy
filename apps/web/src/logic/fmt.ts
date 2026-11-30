/** Saytdagi yagona raqam formati: minglar bo'linmas bo'sh joy bilan ("50 000"). Tanga, loyiha, reyting, narx, Stars — hammasi shu orqali. */
const GROUP = /\B(?=(\d{3})+(?!\d))/g;
export const fmt = (n: number): string => {
  if (!Number.isFinite(n)) return '0';
  const sign = n < 0 ? '-' : '';
  return sign + String(Math.round(Math.abs(n))).replace(GROUP, '\u00a0');
};
