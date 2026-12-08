/** 48-qadam: Palma villalari bo'limining sof hisoblari (testlanadi). */
export interface VillaRow {
  readonly plot: string; readonly frond: number; readonly n: number; readonly hasOwner: boolean; readonly nick: string | null; readonly design: string | null;
  readonly decor: number; readonly at: string | null; readonly pending: boolean;
}

export const isDesign = (v: string): boolean => /^V(0[1-9]|10)$/.test(v);

/** Qidiruv (uchastka yoki nik, `@` siz ham) va holat bo'yicha. */
export const filterVillas = (rows: readonly VillaRow[], q: string, state: '' | 'owned' | 'free'): readonly VillaRow[] => {
  const s = q.trim().toLowerCase().replace(/^@/, '');
  return rows
    .filter((r) => !state || (state === 'owned') === r.hasOwner)
    .filter((r) => !s || r.plot.toLowerCase().includes(s) || (r.nick ?? '').toLowerCase().includes(s));
};

/** Palma bezaklari joylari (22 ta; `packages/shared/src/palma/villa.ts` bilan bir xil — test). */
export const PALMA_SPOT_NAMES: Readonly<Record<string, string>> = {
  darvoza: 'Darvoza', devor: 'Devor', nik_lavha: 'Nik lavhasi', mashina: 'Mashina', yolak: 'Yo‘lak', old_bog: 'Old bog‘', old_burchak: 'Old burchak',
  eshik_chap: 'Eshik chapi', eshik_ong: 'Eshik o‘ngi', yon_chap: 'Yon (chap)', yon_ong: 'Yon (o‘ng)', basseyn: 'Basseyn', basseyn_yoni: 'Basseyn yoni',
  shezlong: 'Shezlong', lounge: 'Lounge', plyaj_chap: 'Plyaj (chap)', plyaj_markaz: 'Plyaj (markaz)', plyaj_ong: 'Plyaj (o‘ng)', pristan: 'Pristan',
  yaxta: 'Yaxta', suvda: 'Suvda', tom: 'Tom',
};
