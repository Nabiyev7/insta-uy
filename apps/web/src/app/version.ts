/** 38-qadam: versiya (`v-<commit>`, yig'ishda qo'yiladi) va lokal rejim ("Hammasi ochiq" / "Serverdek" — faqat `npm run dev`). */
import { useSyncExternalStore } from 'react';

declare const __APP_VERSION__: string | undefined;
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'v-test';

export type LocalMode = 'ochiq' | 'serverdek';
export interface LocalInfo {
  readonly mode: LocalMode;
  /** Lokal API (Worker kodi) versiyasi. */
  readonly api: string;
  /** Soxta aholi: Palma villasi → `demo_` egasi (bazada Palma sotilmaydi). */
  readonly palma: Readonly<Record<string, string>>;
}
let info: LocalInfo | null = null;
const subs = new Set<() => void>();
const emit = (next: LocalInfo | null): void => { info = next; for (const s of subs) s(); };

/** Faqat DEV: `/dev/mode` (lokal API). Ishlab chiqarishda chaqirilmaydi. */
export const loadLocalInfo = async (): Promise<void> => {
  if (!import.meta.env.DEV) return;
  try {
    const res = await fetch('/dev/mode');
    if (res.ok) emit((await res.json()) as LocalInfo);
  } catch { /* lokal API hali ishga tushmagan — burchakda faqat versiya */ }
};
export const useLocalInfo = (): LocalInfo | null => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => info, () => null);
/** "Hammasi ochiq" (lokal, standart): yopiq joylar (Palma villalari) ochiq, "Tez kunda" yo'q, xarid — "Olish (lokal)".
 *  `import.meta.env.DEV` — ishlab chiqarish yig'ishida doim `false` (bu tarmoqlar kodga kirmaydi). */
export const useIsAllOpen = (): boolean => {
  const mode = useLocalInfo()?.mode;
  return import.meta.env.DEV && mode === 'ochiq';
};
/** Hook emas (3D yorliqlar kabi kadr hisoblari uchun). */
export const isAllOpenNow = (): boolean => import.meta.env.DEV && info?.mode === 'ochiq';
