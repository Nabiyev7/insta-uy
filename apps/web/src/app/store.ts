import type { PalmaVilla } from '../logic/palmaVilla.ts';
import { create } from 'zustand';
import { PHOTO_DEFAULT, type PhotoSettings } from '../logic/photo.ts';
import { applyPalma, decodePlan, type EncodedPlan, type Lang, type MasterPlan, type Plot } from '../../../../packages/shared/src/index.ts';
import { FIREWORKS_SECONDS } from '../../../../packages/shared/src/premiumDecor.ts';
import { setCatalog, type CatalogRow, type SetRow } from '../logic/decorCatalog.ts';
import type { Construction, Demolition } from '../logic/construction.ts';
import type { HouseState } from '../logic/placement.ts';
import type { LotRow } from '../logic/lots.ts';
import type { MyGift } from '../logic/gifts.ts';
import { mergeSalutes, parseSalute, type ActiveSalute } from '../logic/salute.ts';
import type { Mode } from './runtime.ts';
import { initialQuality, type QualityLevel } from '../logic/quality.ts';
import type { Kit } from '../world/kit.ts';
import { rpc, type Boot, type CityRow, type Profile, snap, snapCity } from './api.ts';

export type Panel =
  | { readonly kind: 'plot' | 'bio' | 'yard'; readonly id: string } | { readonly kind: 'congrats'; readonly id: string; /** Bor bo'lsa — level oshdi, aks holda uy qurildi. */ readonly tier?: number }
  | { readonly kind: 'civic'; readonly id: string } | { readonly kind: 'gifts'; readonly to?: string } | { readonly kind: 'building'; readonly id: number } | { readonly kind: 'commerce'; readonly id: string } | { readonly kind: 'street'; readonly id: number } | { readonly kind: 'lot'; readonly id: string } | { readonly kind: 'palma'; readonly id: string; readonly design?: string }
  | { readonly kind: 'auth' | 'me' | 'map' | 'rank' | 'coins' | 'notes' | 'city' | 'gazette' | 'settings' | 'help' | 'rules' | 'avatar' | 'orders' | 'menu' | 'ads' | 'privacy' | 'chat' | 'shop' | 'cars' };
export type Stage = 'loading' | 'intro' | 'play' | 'error';
export interface Toast { readonly id: number; readonly text: string; readonly isError: boolean }
/** channel: 0 — umumiy, 1..12 — mahalla. */
export interface ChatLine { readonly id: string; readonly channel: number; readonly nick: string; readonly author: string; readonly text: string; readonly at: number }
/** Jim qilingan odam: kalit barqaror, nik faqat ko'rsatish uchun. */
export interface Muted { readonly author: string; readonly nick: string }

export const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // maxfiy rejim
  }
};
export const write = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // xotira yopiq — sozlama shu seansda qoladi
  }
};

const detectQuality = (): QualityLevel => {
  const saved = read('quality');
  if (saved === 'low' || saved === 'mid' || saved === 'high') return saved;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return initialQuality({ cores: nav.hardwareConcurrency || 4, memoryGb: nav.deviceMemory ?? 8, isTouch: matchMedia('(pointer: coarse)').matches });
};

export type Theme = 'auto' | 'light' | 'dark';

const isMuted = (x: unknown): x is Muted => typeof x === 'object' && x !== null && typeof (x as Muted).author === 'string' && typeof (x as Muted).nick === 'string';
const readMuted = (): readonly Muted[] => {
  try {
    const list: unknown = JSON.parse(read('muted') || '[]');
    return Array.isArray(list) ? list.filter(isMuted) : [];
  } catch {
    return [];
  }
};

/** Sotib olishdan oldin sinab ko'rish: faqat shu odamda, saqlanmaydi. */
export interface Preview { readonly plot: string; readonly decor: string; readonly anchor: string }
/** 30-qadam: bo'sh villa uchastkasida dizaynli uyni 3D ko'rish (faqat shu ekranda). */
export interface DesignPreview { readonly plot: string; readonly design: string }

export interface AppState {
  readonly stage: Stage;
  readonly progress: number;
  readonly error: string;
  readonly kit: Kit | null;
  readonly plan: MasterPlan | null;
  readonly plotById: ReadonlyMap<string, Plot>;
  readonly boot: Boot | null;
  readonly houses: ReadonlyMap<string, HouseState>;
  readonly profile: Profile | null;
  /** Kirganmi — hali noma'lum (sessiya bor, profil kelmagan; Mini App kirishi davom etyapti), mehmon yoki kirgan. Noma'lumda "+" chizilmaydi. */
  readonly authState: AuthState;
  readonly panel: Panel | null;
  /** Orqaga qaytish yo'li: ochiq oynadan oldingilari. */
  readonly trail: readonly Panel[];
  readonly toasts: readonly Toast[];
  readonly lang: Lang;
  readonly quality: QualityLevel;
  readonly isAutoQuality: boolean;
  readonly isSound: boolean;
  readonly theme: Theme;
  readonly isLeftHand: boolean;
  readonly isOffline: boolean;
  /** Pastdagi karta: hozir qurilgan uy yoki oshgan level. */
  readonly cheer: { readonly plot: string; readonly tier: number; readonly isBuilt: boolean } | null;
  /** Hozir topilgan xazina (tanga). */
  readonly treasure: number | null;
  /** Tasdiq oynasi (askConfirm). */
  readonly ask: { readonly text: string; readonly isDanger: boolean; readonly yes?: string; readonly no?: string; readonly resolve: (isYes: boolean) => void } | null;
  /** Ko'rib bo'lingan yangi bezaklar. */
  readonly seenNew: readonly string[];
  readonly isPhoto: boolean;
  /** Foto rejimi sozlamalari (yorug'lik, maket, format) — faqat Foto rejimida ishlaydi. */
  readonly photo: PhotoSettings;
  /** Ekranni tozalash: hamma tugmalar yashirin, faqat shahar. */
  readonly isClean: boolean;
  readonly district: number;
  readonly street: number;
  readonly online: number;
  /** Jonli server (ko'p o'yinchi): uxlab qolgan bo'lsa — ulanmoqda, sayt yakka rejimda ishlayveradi. */
  readonly isLiveWaking: boolean;
  readonly catalog: readonly CatalogRow[];
  readonly sets: readonly SetRow[];
  readonly preview: Preview | null;
  readonly designPreview: DesignPreview | null;
  /** Botda to'lanayotgan dizaynli uy: shaharda paydo bo'lishi bilan tabrik chiqadi. */
  readonly designPending: DesignPreview | null;
  /** 31-qadam: mushak otilayotgan uylar — uchastka → boshlangan vaqt (performance.now). */
  readonly fireworks: ReadonlyMap<string, number>;
  /** 47-qadam: faol salyutlar (uy yoki minora ustida, 1 soat; shou har N daqiqada takrorlanadi). */
  readonly salutes: readonly ActiveSalute[];
  /** 36-qadam: sotuvdagi va egali binolar (auksion); men so'rov qoldirgan binolar. */
  readonly lots: ReadonlyMap<string, LotRow>;
  readonly lotRequests: ReadonlySet<string>;
  /** 41-qadam: Palma orol villalari (egasi, dizayn, bezaklar) — uchastka → villa. */
  readonly palmaVillas: ReadonlyMap<string, PalmaVilla>;
  /** 51-qadam: admin sovg'alari (kirishda bir marta yuklanadi; null — hali yuklanmagan). */
  readonly gifts: readonly MyGift[] | null;
  /** Hozir qurilayotgan uy (effekt). */
  readonly building: Construction | null;
  /** 39-qadam: buzilayotgan uy (effekt, ~1,5 s). */
  readonly demolish: Demolition | null;
  readonly chat: readonly ChatLine[];
  readonly unread: number;
  readonly muted: readonly Muted[];
  readonly myAuthor: string;
  readonly mode: Mode;
  readonly fps: number;
}

export type AuthState = 'unknown' | 'guest' | 'user';
export const useApp = create<AppState>(() => ({
  stage: 'loading', progress: 0, error: '', kit: null, plan: null, plotById: new Map(), boot: null, houses: new Map(), profile: null, authState: 'unknown', panel: null, trail: [], toasts: [],
  lang: read('lang') === 'ru' ? 'ru' : 'uz', quality: detectQuality(), isAutoQuality: true, isSound: read('sound') === '1', theme: 'dark', isLeftHand: false, isOffline: !navigator.onLine, cheer: null, treasure: null, ask: null, seenNew: (read('seenNew') ?? '').split(',').filter(Boolean), isPhoto: false, photo: PHOTO_DEFAULT, isClean: false, district: 0, street: 0, online: 0, isLiveWaking: false, catalog: [], sets: [], preview: null, designPreview: null, designPending: null, fireworks: new Map(), salutes: [], lots: new Map(), lotRequests: new Set(), palmaVillas: new Map(), gifts: null, building: null, demolish: null, chat: [], unread: 0, muted: readMuted(), myAuthor: '', mode: 'city', fps: 0,
}));
export const setApp = useApp.setState;
export const getApp = useApp.getState;

let toastId = 0;
export const toast = (text: string, isError = false, ms = 4200): void => {
  const id = ++toastId;
  setApp((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, isError }] }));
  setTimeout(() => setApp((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), ms);
};
const sameAs = (a: Panel, b: Panel): boolean => JSON.stringify(a) === JSON.stringify(b);
const MAX_TRAIL = 12;
/** Oyna ochish: ustiga ochilsa oldingisi eslab qolinadi; null — hammasi yopiladi. */
export const openPanel = (panel: Panel | null): void => setApp((s) => {
  if (!panel) return { panel: null, trail: [] };
  if (!s.panel || sameAs(s.panel, panel)) return { panel, trail: s.panel ? s.trail : [] };
  // Yo'lda shu oyna bor bo'lsa, o'shangacha qaytiladi (aylanib qolmasin).
  const at = s.trail.findIndex((p) => sameAs(p, panel));
  return { panel, trail: at >= 0 ? s.trail.slice(0, at) : [...s.trail, s.panel].slice(-MAX_TRAIL) };
});
/** Pastki panel va shahardan bosilganda: yo'l boshidan boshlanadi. */
export const openRoot = (panel: Panel | null): void => setApp({ panel, trail: [] });
export const backPanel = (): void => setApp((s) => ({ panel: s.trail.at(-1) ?? null, trail: s.trail.slice(0, -1) }));
/** Kirish kerak bo'lgan joydan: kirgach o'sha oynaga qaytadi. */
export const openAuth = (next?: Panel): void => setApp((s) => {
  if (s.panel?.kind === 'auth') return {};
  const before = next ?? s.panel;
  return { panel: { kind: 'auth' }, trail: before ? [...s.trail, before].slice(-MAX_TRAIL) : [] };
});
export const finishAuth = (): void => setApp((s) => {
  if (s.panel?.kind !== 'auth') return {};
  return { panel: s.trail.at(-1) ?? { kind: 'me' }, trail: s.trail.slice(0, -1) };
});
export const markNewSeen = (ids: readonly string[]): void => setApp((s) => {
  const seenNew = [...new Set([...s.seenNew, ...ids])];
  write('seenNew', seenNew.join(','));
  return { seenNew };
});

/** Uy ranglari tanlanmaydi: har level o'z standart rangida (bazadagi eski qiymatlar e'tiborsiz). */
const toHouse = (r: CityRow): HouseState => ({ plot: r[0], nick: r[1], tier: r[2], wall: 0, roof: 0, decor: r[5], label: r[6], badge: r[7], status: r[8], expanded: r[9], material: 0, frame: 0, door: 0, hearts: r[13] ?? 0, design: r[14] ?? null });

export const loadPlan = async (): Promise<void> => {
  const res = await fetch('/assets/masterplan.json');
  if (!res.ok) throw new Error(`Bosh reja: ${res.status}`);
  // 37-qadam: eski reja + Palma orol (lagunadagi uchastka va yo'llar chizilmaydi; ID'lar o'zgarmaydi).
  const plan = applyPalma(decodePlan((await res.json()) as EncodedPlan));
  setApp({ plan, plotById: new Map(plan.plots.map((p) => [p.id, p])) });
};
export const refreshBoot = async (): Promise<Boot> => {
  const boot = await snap<Boot>('boot', 'api_boot');
  // O'zgarmagan bo'lsa eski obyekt qoladi — bilbord va xarita bekorga qayta qurilmasin.
  if (JSON.stringify(boot) !== JSON.stringify(getApp().boot)) setApp({ boot });
  return getApp().boot ?? boot;
};
/** 36-qadam: binolar (auksion) — ochiq ro'yxat va mening so'rovlarim (kirgan bo'lsa). Xato bo'lsa eski holat qoladi. */
/** 41-qadam: Palma villalari — binolar bilan birga yangilanadi (bitta jadval, kichik). */
export const refreshPalma = async (): Promise<void> => {
  const rows = await rpc<readonly PalmaVilla[]>('api_palma').catch(() => null);
  if (rows) setApp({ palmaVillas: new Map(rows.map((r) => [r.plot, r])) });
};
export const refreshLots = async (): Promise<void> => {
  void refreshPalma();
  const rows = await rpc<readonly LotRow[]>('api_lots').catch(() => null);
  const mine = getApp().profile ? await rpc<readonly string[]>('my_lot_requests').catch(() => null) : [];
  setApp({ ...(rows ? { lots: new Map(rows.map((r) => [r.id, r])) } : {}), ...(mine ? { lotRequests: new Set(mine) } : {}) });
};
export const refreshCatalog = async (): Promise<void> => {
  const [catalog, sets] = await Promise.all([snap<readonly CatalogRow[]>('catalog', 'api_catalog'), snap<readonly SetRow[]>('sets', 'api_sets')]);
  setCatalog(catalog);
  setApp({ catalog, sets });
};
let lastRows = '';
/** `snap` — davriy yangilash va birinchi yuklash (1 daqiqalik snapshot); sukut — o'z amalimizdan keyin to'g'ridan-to'g'ri bazadan (yangi uy darhol ko'rinsin). */
export const refreshHouses = async (source: 'snap' | 'live' = 'live'): Promise<void> => {
  const rows = source === 'snap' ? await snapCity() : await rpc<readonly CityRow[]>('api_city');
  const text = JSON.stringify(rows);
  if (text === lastRows) return;
  lastRows = text;
  const houses = new Map(rows.map((r) => [r[0], toHouse(r)]));
  const pending = getApp().designPending;
  const isReady = pending !== null && houses.get(pending.plot)?.design === pending.design;
  setApp(isReady ? { houses, designPending: null, designPreview: null, cheer: { plot: pending.plot, tier: 5, isBuilt: true } } : { houses });
  if (isReady) void refreshProfile();
};
export const refreshProfile = async (): Promise<void> => {
  try {
    const profile = await rpc<Profile>('my_profile');
    setApp({ profile, authState: 'user' });
    if (getApp().gifts === null) void refreshGifts();
  } catch (error: unknown) {
    // Internet uzilishi foydalanuvchini "chiqarib" yubormasin.
    if (error instanceof Error && /not_signed_in|banned|permission denied|JWT/.test(error.message)) setApp({ profile: null, authState: 'guest', gifts: null });
  }
};
/** 51-qadam: admin sovg'alari — tabrik kartasi va quti uchun. */
export const refreshGifts = async (): Promise<void> => {
  const gifts = await rpc<readonly MyGift[]>('my_gifts').catch(() => null);
  if (gifts) setApp({ gifts });
};
/** Tabrik kartasi ko'rildi (hammasi). */
export const markGiftsSeen = (): void => {
  const gifts = getApp().gifts;
  if (!gifts?.some((g) => !g.seen)) return;
  setApp({ gifts: gifts.map((g) => ({ ...g, seen: true })) });
  void rpc('my_gifts_seen').catch(() => undefined);
};
export const setting = <T,>(key: string, fallback: T): T => (getApp().boot?.settings[key] as T | undefined) ?? fallback;

/** 47-qadam: serverdan (sahifa ochilganda, jonli hodisa, o'zimiz sotib olsak) kelgan salyutlar ro'yxatga qo'shiladi. */
export const addSalutes = (rows: readonly unknown[]): void => {
  const add = rows.map(parseSalute).filter((s): s is ActiveSalute => s !== null);
  const next = mergeSalutes(getApp().salutes, add, Date.now());
  const cur = getApp().salutes;
  if (next.length !== cur.length || next.some((s, i) => s !== cur[i])) setApp({ salutes: next });
};
/** Faol salyutlar ro'yxati (snapshot; jonli server ulanmagan bo'lsa ham). */
export const loadSalutes = async (): Promise<void> => {
  const rows = await snap<readonly unknown[] | null>('salute', 'api_salute').catch(() => null);
  if (Array.isArray(rows)) addSalutes(rows);
};

/** 31-qadam: uy ustida 5 s salyut (o'zimiz otsak ham, jonli serverdan kelsa ham). */
const FIREWORKS_KEEP_MS = (FIREWORKS_SECONDS + 1) * 1000;
export const startFireworks = (plot: string): void => {
  const at = performance.now();
  setApp({ fireworks: new Map(getApp().fireworks).set(plot, at) });
  setTimeout(() => {
    const now = getApp().fireworks;
    if (now.get(plot) !== at) return;
    const next = new Map(now);
    next.delete(plot);
    setApp({ fireworks: next });
  }, FIREWORKS_KEEP_MS);
};
