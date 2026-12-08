/** Postlardagi tanga raqamlari (20-qadam B): qo'lda yozilmaydi — ishlab turgan saytning sozlamasidan (`/snap/boot` → `settings.coins`) olinadi.
 *  `matnlar.md` da `{coins.referral}`, `{coins.referralSteps.10}` kabi yoziladi; `npm run insta` ularni raqamga almashtiradi.
 *  Sayt ochilmasa — migratsiyadagi boshlang'ich qiymatlar (ogohlantirish bilan). */
import { readFileSync } from 'node:fs';
import path from 'node:path';

/** `0021_coins.sql`, `0043_referal.sql` va `0060_narx_49.sql` (uy leveli yarmi) dagi boshlang'ich qiymatlar — faqat zaxira (adminda o'zgargan bo'lishi mumkin). */
export const DEFAULT_COINS = Object.freeze({ yardWinner: 1000, treasure: 50, treasurePerDay: 3, sendDay: 500, daily: 100, streakBonus: 300, channel: 300, founder: 1000, referral: 500, tier: { 2: 80, 3: 250, 4: 500, 5: 880 }, referralSteps: { 3: 2000, 10: 6000, 25: 15000, 50: 40000 } });

/** 2000 → "2 000" (Instagram'da o'zbekcha yozilishi). */
export const fmt = (n) => String(Math.round(Number(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/** Matndagi `{coins.a.b}` → raqam. Noma'lum kalit — xato (postga "{...}" chiqib ketmasin). */
export const fillCoins = (text, coins) => String(text ?? '').replace(/\{coins\.([\w.]+)\}/g, (_, key) => {
  const v = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), coins);
  if (typeof v !== 'number') throw new Error(`Tanga sozlamasi topilmadi: coins.${key}`);
  return fmt(v);
});

/** Bosqich bonuslari, o'sish tartibida: [{ at: 3, bonus: 2000 }, …]. */
export const coinSteps = (coins) => Object.entries(coins.referralSteps ?? {})
  .map(([at, bonus]) => ({ at: Number(at), bonus: Number(bonus) }))
  .filter((s) => Number.isInteger(s.at) && s.at > 0 && s.bonus > 0)
  .sort((a, b) => a.at - b.at);

/** Saytdagi API manzili: `INSTA_API` yoki `apps/web/.env.production` dagi `VITE_API_URL`. */
const apiUrl = (root) => {
  if (process.env.INSTA_API) return process.env.INSTA_API;
  try {
    return /^VITE_API_URL=(.+)$/m.exec(readFileSync(path.join(root, 'apps/web/.env.production'), 'utf8'))?.[1]?.trim() ?? null;
  } catch {
    return null;
  }
};

export const loadCoins = async (root) => {
  const url = apiUrl(root);
  if (url) {
    try {
      const res = await fetch(`${url}/snap/boot`, { signal: AbortSignal.timeout(15_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const boot = await res.json();
      const coins = boot?.settings?.coins;
      // Asoschi joylari (29-qadam, C karusel oxiri): saytdan olinmasa — yozilmaydi.
      const f = boot?.founders;
      const founders = f && Number.isFinite(f.limit) && Number.isFinite(f.taken) ? { limit: f.limit, taken: f.taken } : null;
      if (coins && typeof coins.referral === 'number') return { coins: { ...DEFAULT_COINS, ...coins }, source: url, founders };
      throw new Error('settings.coins yo‘q');
    } catch (e) {
      console.warn(`Ogohlantirish: tanga sozlamasi saytdan olinmadi (${e instanceof Error ? e.message : e}) — boshlang‘ich qiymatlar ishlatiladi.`);
    }
  }
  return { coins: DEFAULT_COINS, source: 'boshlang‘ich qiymatlar', founders: null };
};
