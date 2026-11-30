import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';
import { loginEmail } from '../../../../packages/shared/src/index.ts';
import { applyCityDelta, isCityDelta } from '../logic/cityDelta.ts';

/** Lokal muhitda vite proksi orqali bir xil manzil ishlatiladi. */
const origin = typeof location === 'undefined' ? 'http://localhost' : location.origin;
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || origin;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || 'missing-anon-key';
export const API_URL: string = import.meta.env.VITE_API_URL || origin;
export const REALTIME_URL: string = import.meta.env.VITE_REALTIME_URL || origin;
export const PUBLIC_FILES = `${SUPABASE_URL}/storage/v1/object/public/`;

export const supabase: SupabaseClient = createClient(SUPABASE_URL, ANON_KEY, { auth: { storageKey: 'shahar-auth' } });

export class ApiError extends Error {}

/** Bazaning xato kodi (masalan "nick_taken") — UI tarjima qiladi. */
export const rpc = async <T>(fn: string, args: Readonly<Record<string, unknown>> = {}): Promise<T> => {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new ApiError(error.message || 'network');
  return data as T;
};

const SNAP_TIMEOUT_MS = 8000;
/** Ommaviy ma'lumot serverning 1 daqiqalik snapshotidan (brauzer ETag bilan qayta tekshiradi — o'zgarmasa 304).
 *  Server javob bermasa — to'g'ridan-to'g'ri bazadan (sayt ishlayveradi). */
export const snap = async <T>(name: 'city' | 'boot' | 'catalog' | 'sets' | 'salute', fn: string): Promise<T> => {
  try {
    const res = await fetch(`${API_URL}/snap/${name}`, { signal: AbortSignal.timeout(SNAP_TIMEOUT_MS) });
    if (res.ok) return (await res.json()) as T;
  } catch {
    // tarmoq yoki server — pastdagi zaxira yo'l
  }
  return rpc<T>(fn);
};

/** Uylar (20-qadam D): oldingi versiya bo'lsa faqat o'zgarganlar so'raladi (`?since=`); o'zgarmagan bo'lsa 304 — deyarli 0 bayt. */
let cityCache: { readonly etag: string; readonly rows: readonly CityRow[] } | null = null;
export const snapCity = async (): Promise<readonly CityRow[]> => {
  try {
    const known = cityCache;
    const res = await fetch(`${API_URL}/snap/city${known ? `?since=${encodeURIComponent(known.etag)}` : ''}`, { signal: AbortSignal.timeout(SNAP_TIMEOUT_MS) });
    if (res.status === 304 && known) return known.rows;
    if (res.ok) {
      const body: unknown = await res.json();
      const rows = res.headers.get('x-delta') === '1' && known && isCityDelta(body) ? applyCityDelta(known.rows, body as { set: readonly CityRow[]; del: readonly string[] }) : (body as readonly CityRow[]);
      const etag = res.headers.get('etag');
      cityCache = etag && Array.isArray(rows) ? { etag, rows } : null;
      return rows;
    }
  } catch {
    // tarmoq yoki server — pastdagi zaxira yo'l
  }
  cityCache = null;
  return rpc<readonly CityRow[]>('api_city');
};

export const post = async <T>(path: string, body: unknown, isAuthed = false): Promise<T> => {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (isAuthed) {
    const { data } = await supabase.auth.getSession();
    if (data.session) headers.authorization = `Bearer ${data.session.access_token}`;
  }
  let res: Response;
  try {
    res = await fetch(API_URL + path, { method: 'POST', headers, body: JSON.stringify(body) });
  } catch {
    throw new ApiError('network');
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new ApiError(data.error ?? 'network');
  return data as T;
};

export const signIn = async (login: string, password: string): Promise<void> => {
  const { error } = await supabase.auth.signInWithPassword({ email: loginEmail(login.trim().toLowerCase()), password });
  if (error) throw new ApiError(error.status === 400 ? 'bad_login' : 'network');
};
export const signInWithToken = async (tokenHash: string): Promise<void> => {
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'magiclink' });
  if (error) throw new ApiError('expired');
};
export const signOut = async (): Promise<void> => {
  await supabase.auth.signOut();
};
export const onSession = (fn: (s: Session | null) => void): (() => void) => {
  const { data } = supabase.auth.onAuthStateChange((_e, s) => fn(s));
  return () => data.subscription.unsubscribe();
};

export const uploadAd = async (userId: string, blob: Blob): Promise<string> => {
  const path = `${userId}/${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage.from('ads').upload(path, blob, { contentType: 'image/webp' });
  if (error) throw new ApiError('upload');
  return `ads/${path}`;
};

export interface Boot {
  readonly settings: Readonly<Record<string, unknown>>;
  /** Birinchi uy olganlar: nechtasi band, nechta joy. */
  readonly founders: { readonly taken: number; readonly limit: number };
  readonly districts: readonly { readonly id: number; readonly open: boolean; readonly name_uz: string; readonly name_ru: string; readonly taken: number }[];
  readonly streets: Readonly<Record<string, string>>;
  readonly commerce: readonly { readonly id: string; readonly title: string; readonly image: string | null; readonly link: string | null }[];
  readonly objects: readonly { readonly id: number; readonly m: string; readonly x: number; readonly z: number; readonly r: number; readonly s: number }[];
  readonly projects: readonly { readonly id: number; readonly kind: 'bog' | 'stadion' | 'koprik'; readonly uz: string; readonly ru: string; readonly goal: number; readonly raised: number; readonly status: string }[];
  readonly hero: { readonly nick: string; readonly total: number } | null;
  /** Bugun va jami olingan uylar. */
  readonly houses?: { readonly today: number; readonly total: number };
}
export interface MyPlot {
  readonly plot: string; readonly status: string; readonly address: string; readonly instagram: string | null; readonly bio: string; readonly tier: number; readonly wall: number; readonly roof: number;
  readonly decor: readonly string[]; readonly places: Readonly<Record<string, string>>; readonly material: number; readonly frame: number; readonly door: number; readonly label: string; readonly has_expansion: boolean; readonly expansion: string | null;
}
export interface Profile {
  readonly id: string; readonly login: string; readonly instagram: string | null; readonly role: string; readonly perms: readonly string[]; readonly badges: readonly string[]; readonly avatar: unknown; readonly telegram: boolean; readonly coins: number;
  readonly ref: string; readonly free_used: boolean; readonly wants_news: boolean; readonly serials: Readonly<Record<string, readonly number[]>>; readonly streak: number; readonly daily_done: boolean; /** Bugun olinsa ketma-ket nechanchi kun bo'ladi (1–7). */ readonly daily_next: number; readonly channel_paid: boolean; /** Egasi-admin (serverda hisoblanadi). */ readonly owner?: boolean; readonly sent_today: number; readonly treasures_today: number; readonly invited: number; readonly plots: readonly MyPlot[]; readonly decor: Readonly<Record<string, number>>;
  readonly transfers: readonly { readonly id: string; readonly plot: string; readonly from: string; readonly message: string }[];
  readonly notes: readonly { readonly id: number; readonly kind: string; readonly data: Readonly<Record<string, unknown>>; readonly at: string }[];
}
export interface PlotInfo {
  readonly id: string; readonly district: number; readonly type: 'hovli' | 'kvartira' | 'villa' | 'qasr'; readonly value: number; readonly address: string; readonly open: boolean; readonly status: 'free' | 'reserved' | 'pending' | 'owned';
  readonly instagram: string | null; readonly bio: string | null; readonly tier: number | null; readonly decor: readonly string[] | null; readonly label: string | null; readonly badges: readonly string[]; readonly since: string | null; readonly price: number;
  readonly rare: readonly { readonly id: string; readonly serial: number; readonly stock: number }[]; readonly votes: number; readonly hearts: number; readonly hearted: boolean;
}
export type CityRow = readonly [string, string | null, number, number, number, readonly string[], 'plain' | 'silver' | 'gold', string | null, 'pending' | 'owned', boolean, number, number, number, number?];
