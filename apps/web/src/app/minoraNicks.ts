/** 35-qadam: minora LED ekrani uchun hodisalar — yangi aholi (uy olgan), auksion g'olibi. Har nik 30 s, navbat bilan.
 *  Birinchi yuklash hodisa emas (faqat keyingi o'zgarishlar). Palma orol egalari — orol ochilgach (hozir sotuv yo'q). */
import { NickQueue, parseLed, type NickEvent } from '../logic/minora.ts';
import { useApp } from './store.ts';

export const minoraNicks = new NickQueue();
/** Lokal tekshiruv (faqat `npm run dev`, `window.__minora`): favvora shousini hozir ko'rsatish. */
export const minoraDebug = { isShowForced: false };
export const showOnMinora = (nick: string, kind: NickEvent): void => minoraNicks.push({ nick, kind });

const owners = (houses: ReadonlyMap<string, { readonly nick: string | null }>): ReadonlyMap<string, string | null> => new Map([...houses].map(([id, h]) => [id, h.nick]));
let seenHouses: ReadonlyMap<string, string | null> | null = null;
let seenLots: ReadonlyMap<string, string | null> | null = null;

useApp.subscribe((s, prev) => {
  // 48-qadam: admin boshqaruvi — ekranni o'chirish, qo'lda qo'shilgan niklar.
  if (s.boot !== prev.boot) minoraNicks.setLed(parseLed(s.boot?.settings.minora_led));
  if (s.houses !== prev.houses) {
    const now = owners(s.houses);
    if (seenHouses && seenHouses.size > 0) for (const [id, nick] of now) if (nick && !seenHouses.has(id)) showOnMinora(nick, 'resident');
    if (now.size > 0) seenHouses = now;
  }
  if (s.lots !== prev.lots) {
    const now = new Map([...s.lots].map(([id, l]) => [id, l.instagram]));
    if (seenLots && seenLots.size > 0) for (const [id, nick] of now) if (nick && seenLots.get(id) !== nick) showOnMinora(nick, 'auction');
    if (now.size > 0) seenLots = now;
  }
});
