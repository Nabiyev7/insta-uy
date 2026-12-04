/** 38b: FAQAT lokal (`npm run dev`) — rejimni almashtirish va saytni yangi holatga keltirish (sahifani yangilamasdan).
 *  Snapshot (`/snap/*`, 1 daqiqa kesh) emas — to'g'ridan-to'g'ri bazadan: sozlama, katalog, profil, uylar, lotlar. */
import { setCatalog, type CatalogRow, type SetRow } from '../logic/decorCatalog.ts';
import { rpc, type Boot } from './api.ts';
import { refreshHouses, refreshLots, refreshProfile, setApp } from './store.ts';
import { loadLocalInfo, type LocalMode } from './version.ts';

/** Rejim almashgach: yangi sozlama (bayroqlar), katalog (mavsum), egasi imtiyozi (profil), uylar va lotlar. */
export const syncLocalState = async (): Promise<void> => {
  const [boot, catalog, sets] = await Promise.all([rpc<Boot>('api_boot'), rpc<readonly CatalogRow[]>('api_catalog'), rpc<readonly SetRow[]>('api_sets')]);
  setCatalog(catalog);
  setApp({ boot, catalog, sets });
  await Promise.all([refreshProfile(), refreshHouses(), refreshLots()]);
};

/** Saytdagi burchak tugmasi: lokal API'da rejimni almashtiradi (server nusxasi bir necha soniya olinadi). */
export const switchLocalMode = async (mode: LocalMode): Promise<void> => {
  const res = await fetch('/dev/mode', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode }) });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'xato');
  await loadLocalInfo();
};
