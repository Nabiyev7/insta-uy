/** Tovar kodi → buyurtma turi. Bot (`buy_<kod>`) va lokal "Olish (lokal)" (38b) bir xil kodlarni ishlatadi. Sof hisob. */
export interface Product { readonly kind: string; readonly payload: Readonly<Record<string, unknown>> }

/** `buy_<kod>` (sayt havolasi) yoki `buy:<kod>` (bot tugmasi) → buyurtma turi. */
export const parseProduct = (code: string): Product | null => {
  const pack = /^pack([1-9])$/.exec(code)?.[1];
  if (pack) return { kind: 'coins', payload: { pack: Number(pack) } };
  const decor = /^d_([a-z0-9_]{1,40})$/.exec(code)?.[1];
  if (decor) return { kind: 'decor', payload: { id: decor } };
  // 30-qadam: dizaynli premium uy — hd_<uchastka>_<villa|shale|saroy>.
  const design = /^hd_([A-Z0-9]{1,8})_(villa|shale|saroy)$/.exec(code);
  if (design) return { kind: 'plot', payload: { plot: design[1], design: `p_${design[2]}` } };
  // 44-qadam: Palma villa — hv_<uchastka>_<V01..V10> (uchastka: PO-B03-09).
  const villa = /^hv_(PO-B\d{2}-\d{2})_(V(?:0[1-9]|10))$/.exec(code);
  if (villa) return { kind: 'villa', payload: { plot: villa[1], design: villa[2] } };
  const house = /^([ht])_([A-Z0-9]{1,8})_([1-9])$/.exec(code);
  if (house) return { kind: house[1] === 'h' ? 'plot' : 'tier', payload: { plot: house[2], tier: Number(house[3]) } };
  return null;
};
