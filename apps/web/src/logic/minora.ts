/** 35-qadam: shahar markazidagi minora majmuasi (model `minora.glb`): o'lchamlar, suv, to'siqlar, kamera, tun ranglari,
 *  favvora shousi va LED nik ekrani. Sof hisob — test qilinadi. */
import type { Road } from '../../../../packages/shared/src/index.ts';
import type { Solid } from './item.ts';

/** Model o'lchamlari (m, markaz 0,0): minora, ko'l, orolcha, ko'priklar, sohil yo'lagi, park cheti. */
export const MINORA = {
  height: 200, towerR: 17, lakeR: 120, shoreR: 123, islandR: 46, walkR: 145, parkR: 215,
  /** Ko'priklar ±x va ±z o'qlarida: orolcha chetidan sohilgacha, eni 12 m. */
  bridgeHalf: 6, bridgeFrom: 43, bridgeTo: 124,
} as const;

/** Ko'l suvi: orolcha va ko'priklardan tashqari (odam va NPC kirmaydi). */
export const inMinoraWater = (x: number, z: number, margin = 0): boolean => {
  const r = Math.hypot(x, z);
  if (r <= MINORA.islandR - margin || r >= MINORA.lakeR + margin) return false;
  const onBridge = Math.min(Math.abs(x), Math.abs(z)) < MINORA.bridgeHalf - 0.5;
  return !onBridge;
};

/** Minora tanasi (pastki pog'ona 32×32 m) — odam ham, kamera ham kirmaydi. */
/** 4 marta takrorlanadigan narsalar (90° burib): bitta chorakdagi joyidan qolgan uchtasi. */
const quad = (x: number, z: number): readonly (readonly [number, number])[] => [[x, z], [-z, x], [-x, -z], [z, -x]];
/** 2026-12-06 (`minora.glb` dan o'lchangan): orolchadagi 4 kirish ayvoni ustunlari (16), parkdagi 4 kafe, 4 kiosk, sohil bo'yidagi 56 daraxt tanasi. */
const PAVILION_POSTS: readonly (readonly [number, number])[] = [[17.2, 5], [17.2, -5], [27.6, 5], [27.6, -5]].flatMap(([x = 0, z = 0]) => quad(x, z));
const CAFES: readonly (readonly [number, number])[] = quad(108.19, 108.19);
const KIOSKS: readonly (readonly [number, number])[] = quad(138.16, -15.26);
/** Bitta chorakdagi 14 daraxt (x > 0, z < 0); qolganlari 90° burilgan. */
const TREES_Q: readonly (readonly [number, number])[] = [
  [156.65, -20.64], [151.33, -33.57], [150.69, -47.53], [143.2, -59.33], [140.15, -72.97], [130.73, -83.3], [125.35, -96.2],
  [94.36, -122.99], [84.89, -133.27], [71.57, -137.5], [60.46, -145.99], [46.61, -147.84], [34.2, -154.27], [20.23, -153.69],
];
export const MINORA_TREES: readonly (readonly [number, number])[] = TREES_Q.flatMap(([x = 0, z = 0]) => quad(x, z));
const box = (hx: number, hz: number, h: number) => ([x = 0, z = 0]: readonly [number, number]): Solid => ({ x, z, hx, hz, h });
export const MINORA_SOLIDS: readonly Solid[] = [
  { x: 0, z: 0, hx: 16.5, hz: 16.5, h: MINORA.height },
  ...PAVILION_POSTS.map(box(0.35, 0.35, 5.4)),
  ...CAFES.map(box(5.4, 5.4, 3.5)),
  ...KIOSKS.map(([x = 0, z = 0]) => (Math.abs(x) > Math.abs(z) ? box(3.3, 2.6, 3.2) : box(2.6, 3.3, 3.2))([x, z])),
  ...MINORA_TREES.map(box(0.4, 0.4, 3.5)),
];

/** 8 ta lot (park halqasida, o'qlar yonida) — hozircha yopiq ("Tez kunda"). */
export const MINORA_LOTS: readonly { readonly id: string; readonly x: number; readonly z: number }[] = [
  [166, -70], [166, 70], [70, 166], [-70, 166], [-166, 70], [-166, -70], [-70, -166], [70, -166],
].map(([x = 0, z = 0], i) => ({ id: `minora_lot_${i + 1}`, x, z }));
export const LOT_HALF = 13;
/** Lot yozuvi: hozircha sotilmaydi — doim "Tez kunda" (44-qadam: lokal "Hammasi ochiq" da ham). */
export const minoraLotText = (lang: 'uz' | 'ru'): string => (lang === 'uz' ? 'Tez kunda' : 'Скоро');
export const minoraLotAt = (x: number, z: number): string | null => MINORA_LOTS.find((l) => Math.abs(x - l.x) < LOT_HALF && Math.abs(z - l.z) < LOT_HALF)?.id ?? null;

/** NPC yo'laklari: 4 ko'prik va ulardan park chetigacha (bulvar o'qi). Ko'cha emas — faqat piyoda. */
export const MINORA_WALKS: readonly Road[] = [0, 1, 2, 3].map((k): Road => {
  const mid = (MINORA.bridgeFrom + MINORA.parkR) / 2;
  const len = MINORA.parkR - MINORA.bridgeFrom;
  const isX = k % 2 === 0;
  const s = k < 2 ? 1 : -1;
  return { x: isX ? s * mid : 0, z: isX ? 0 : s * mid, w: isX ? len : MINORA.bridgeHalf * 2, d: isX ? MINORA.bridgeHalf * 2 : len, kind: 'kocha' } as Road;
});

// ---------- Kamera ----------
const smooth = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Minoraga yaqinlik (nishon o'qdan < 250 m): 1 — tagida, 0 — uzoqda. */
export const TOWER_RANGE = 250;
const NEAR_FULL = 60;
/** Boshlang'ich ko'rinishga mos (h70): kompyuter — kamera ~280 m, nishon 80 m; telefon — ~340 m, 90 m (2026-12-08: yaqinroq). */
const FRAME = { wide: { back: 2.5, aim: 80 / 70 }, tall: { back: 3.4, aim: 90 / 70 } } as const;
const AIM_MAX = 95;
const KEEP_OUT = 30;
/** 2026-12-08 (egasi: "juda uzoqga ketib qolyapti"): orqaga surish boshlang'ich balandlikdagidan (h70) oshmaydi va balandlik
 *  oshgan sari silliq kamayadi — avval h120 da kamera ~530 m, h300 da ~240 m ga sakrardi; endi masofa bir tekis o'zgaradi. */
const START_H = 70;
const HIGH_TO = 300;
const KEEP_BELOW = 200;
export interface TowerPose { readonly x: number; readonly y: number; readonly z: number; readonly tx: number; readonly ty: number; readonly tz: number }

/** Minora yaqinida: kamera biroz orqaga, nishon yuqoriga (minora kesilmaydi); 200 m dan pastda o'qdan ≥ 30 m. Boshqa joyda o'zgarmaydi. */
export const towerFramed = (p: TowerPose, height: number, isTall: boolean): TowerPose => {
  // Balandda (tepadan qaralganda) odatdagi kamera: ta'sir 120–300 m oralig'ida so'nadi.
  const near = (1 - smooth(NEAR_FULL, TOWER_RANGE, Math.hypot(p.tx, p.tz))) * (1 - smooth(START_H, HIGH_TO, height));
  const f = isTall ? FRAME.tall : FRAME.wide;
  const [dx, dz] = [p.x - p.tx, p.z - p.tz];
  const flat = Math.hypot(dx, dz) || 1;
  const extra = near * f.back * Math.min(height, START_H);
  let x = p.x + (dx / flat) * extra;
  let z = p.z + (dz / flat) * extra;
  const ty = p.ty + near * Math.min(AIM_MAX, height * f.aim);
  if (p.y < KEEP_BELOW) {
    const r = Math.hypot(x, z);
    if (r < KEEP_OUT) { const k = KEEP_OUT / Math.max(r, 1e-3); [x, z] = r < 1e-3 ? [0, KEEP_OUT] : [x * k, z * k]; }
  }
  return { ...p, x, z, ty };
};

// ---------- Tun: bitta rang, sekin almashadi ----------
/** Oltin → zangori → binafsha → oltin; bir aylanish, s. */
export const COLOR_CYCLE_S = 90;
const STOPS: readonly (readonly [number, number, number])[] = [[1, 0.72, 0.25], [0.25, 0.85, 1], [0.62, 0.35, 1]];
/** 34-qadam: "o'ta yorqin emas" — chiziqlar yorqinligi chegarasi. */
export const LED_MAX = 0.85;
export const towerColor = (seconds: number): readonly [number, number, number] => {
  const t = ((seconds / COLOR_CYCLE_S) % 1 + 1) % 1 * STOPS.length;
  const i = Math.floor(t);
  const k = smooth(0, 1, t - i);
  const a = STOPS[i % STOPS.length]!;
  const b = STOPS[(i + 1) % STOPS.length]!;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
};

// ---------- Favvora shousi ----------
const TASHKENT_OFFSET_MS = 5 * 3600 * 1000;
export const SHOW = { fromHour: 19, toHour: 23, minutes: 3 } as const;
/** Shou ketyaptimi (Toshkent vaqti 19:00–23:00, har soat boshida 3 daqiqa) va boshidan necha soniya o'tdi. */
export const fountainShow = (nowMs: number): { readonly isOn: boolean; readonly t: number } => {
  const local = new Date(nowMs + TASHKENT_OFFSET_MS);
  const h = local.getUTCHours();
  const s = local.getUTCMinutes() * 60 + local.getUTCSeconds() + local.getUTCMilliseconds() / 1000;
  const isOn = h >= SHOW.fromHour && h < SHOW.toHour && s < SHOW.minutes * 60;
  return { isOn, t: isOn ? s : 0 };
};
export const FOUNTAINS = 28;
/** Oqim balandligi (modeldagi to'liq balandlikka nisbatan): kunduzi past va tinch; shou paytida to'lqin bo'lib ko'tarilib-tushadi. */
export const jetLevel = (jet: number, seconds: number, show: { readonly isOn: boolean; readonly t: number }): number => {
  if (!show.isOn) return 0.32 + 0.04 * Math.sin(seconds * 1.3 + jet * 0.7);
  const wave = Math.sin(show.t * 1.6 - jet * 0.45) * 0.5 + 0.5;
  const pulse = Math.sin(show.t * 0.5 + (jet % 7)) * 0.5 + 0.5;
  return 0.25 + 0.75 * (0.65 * wave + 0.35 * pulse);
};

// ---------- LED nik ekrani (2-variant) ----------
/** Harf joylari (minora.blend → EKRAN2): markaz balandligi va yuzgacha masofa; har yuzda tepadan pastga 8 ta. */
export const LETTER_SLOTS: readonly { readonly y: number; readonly face: number }[] = [
  [126.85, 6.85], [113.05, 9.05], [98.4, 9.35], [83.8, 11.95], [69.2, 12.35], [54.6, 12.65], [40, 15.75], [25.4, 16.05],
].map(([y = 0, face = 0]) => ({ y, face }));
export const LETTER_H = 7.2;
export const NICK_SHOW_S = 30;
/** Ekrandagi 8 harf: nik uzun bo'lsa — 30 s davomida pastga qarab siljiydi. */
export const nickWindow = (nick: string, elapsed: number): string => {
  const text = `@${nick.replace(/^@/, '').toUpperCase()}`;
  const n = LETTER_SLOTS.length;
  if (text.length <= n) return text.padEnd(n, ' ');
  const steps = text.length - n;
  const k = Math.min(steps, Math.floor((Math.max(0, elapsed - 3) / (NICK_SHOW_S - 6)) * (steps + 1)));
  return text.slice(k, k + n);
};
export type NickEvent = 'auction' | 'resident' | 'palma' | 'admin';
export interface NickItem { readonly nick: string; readonly kind: NickEvent }
/** 48-qadam: admin boshqaruvi (`settings.minora_led`): ekran o'chiq bo'lsa — faqat rangli chiziqlar; qo'lda qo'shilgan niklar navbat bo'sh paytda aylanadi. */
export interface LedSetting { readonly isOn: boolean; readonly nicks: readonly string[] }
export const DEFAULT_LED: LedSetting = { isOn: true, nicks: [] };
/** Sozlamani tekshirib o'qish (serverdan kelgan qiymat — ishonilmaydi). */
export const parseLed = (v: unknown): LedSetting => {
  if (typeof v !== 'object' || v === null) return DEFAULT_LED;
  const o = v as { readonly isOn?: unknown; readonly nicks?: unknown };
  const nicks = Array.isArray(o.nicks) ? o.nicks.filter((n): n is string => typeof n === 'string' && /^[a-z0-9_.]{1,30}$/.test(n)).slice(0, 20) : [];
  return { isOn: o.isOn !== false, nicks };
};
/** Navbat: har nik 30 s, ketma-ket; bo'sh bo'lsa — admin niklari (aylanib), ular ham bo'lmasa — rangli chiziqlar. */
export class NickQueue {
  private items: NickItem[] = [];
  private current: { readonly item: NickItem; readonly at: number } | null = null;
  private led: LedSetting = DEFAULT_LED;
  private pinnedAt = 0;
  push(item: NickItem): void { if (item.nick && !this.items.some((i) => i.nick === item.nick)) this.items = [...this.items, item]; }
  setLed(led: LedSetting): void { this.led = led; }
  /** Hozir ko'rsatilayotgan nik va boshlanganidan beri soniyalar. */
  at(seconds: number): { readonly item: NickItem; readonly elapsed: number } | null {
    if (!this.led.isOn) { this.current = null; return null; }
    if (this.current && seconds - this.current.at >= NICK_SHOW_S) this.current = null;
    if (!this.current && this.items.length) { const [next, ...rest] = this.items; this.items = rest; this.current = { item: next!, at: seconds }; }
    if (!this.current && this.led.nicks.length) {
      const nick = this.led.nicks[this.pinnedAt++ % this.led.nicks.length]!;
      this.current = { item: { nick, kind: 'admin' }, at: seconds };
    }
    return this.current ? { item: this.current.item, elapsed: seconds - this.current.at } : null;
  }
}
