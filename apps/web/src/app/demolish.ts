/** 39-qadam: egasi-admin o'z uyini buzadi — server (`my_demolish`), so'ng effekt (~1,5 s) va bo'sh uchastka oynasi. */
import { DEMOLISH_MS } from '../logic/construction.ts';
import { setMode } from './modes.ts';
import { rpc, type Boot } from './api.ts';
import { session } from './runtime.ts';
import { getApp, openRoot, refreshHouses, refreshProfile, setApp } from './store.ts';

/** Profil, uylar, hisoblagich va reyting — to'g'ridan-to'g'ri bazadan (1 daqiqalik snapshot emas). */
const refreshAfter = async (): Promise<void> => {
  const boot = await rpc<Boot>('api_boot').catch(() => null);
  await Promise.all([refreshHouses(), refreshProfile()]);
  if (boot) setApp({ boot });
};

export const demolishHouse = async (plotId: string): Promise<void> => {
  const before = getApp();
  const state = before.houses.get(plotId);
  const plot = before.plotById.get(plotId);
  await rpc('my_demolish', { p_plot: plotId });
  // Kuchsiz telefonda effektsiz — darhol bo'sh joy.
  const hasEffect = state !== undefined && plot !== undefined && before.quality !== 'low';
  setApp({ panel: null, building: before.building?.plot === plotId ? null : before.building, ...(hasEffect ? { demolish: { plot: plotId, at: performance.now(), state } } : {}) });
  // Kamera joyida qoladi: uy oynasi shu uy ustida ochilgan.
  if (session.mode !== 'city') setMode('city');
  // Uy allaqachon buzildi; yangilash uzilsa — davriy yangilash keyin tuzatadi.
  const refreshed = refreshAfter().catch(() => undefined);
  const done = (): void => {
    const now = getApp();
    // Yangilash uzilgan bo'lsa ham uy eski ro'yxatdan qaytib chiqmasin.
    if (now.houses.has(plotId)) setApp({ houses: new Map([...now.houses].filter(([id]) => id !== plotId)) });
    if (now.demolish?.plot === plotId) setApp({ demolish: null });
    if (getApp().panel === null) openRoot({ kind: 'plot', id: plotId });
  };
  if (hasEffect) setTimeout(() => { void refreshed.then(done); }, DEMOLISH_MS);
  await refreshed;
  if (!hasEffect) done();
};
