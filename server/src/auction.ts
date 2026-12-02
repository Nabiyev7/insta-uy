/** 36-qadam: binolar auksioni — bot qismi.
 *  Lot kartasi (`/start lot_<id>`, `lot:<id>`), so'rov (`lreq:`/`lunreq:`), stavka (`bid:<auksion>:<⭐>` → Stars hisob-faktura),
 *  egasi `/auksion <bino> <⭐> [soat]`, qaytarish navbati (oshirib yuborilgan stavka — Telegram'da darhol), cron (tugash, eslatma). */
import { bt, type Lang, type TextKey } from './botText.ts';
import { sendInvoice } from './shop.ts';
import type { Ctx, Telegram, TgButton } from './types.ts';

interface LotView {
  readonly id: string; readonly uz: string; readonly ru: string; readonly title: string | null; readonly owner: string | null; readonly forSale: boolean;
  readonly requests: number; readonly need: number; readonly mine: boolean; readonly leading: boolean;
  readonly auction: { readonly id: number; readonly endsAt: string; readonly min: number; readonly step: number; readonly top: number | null; readonly leader: string | null } | null;
}
export const LOT_ID = /^[A-Za-z0-9_]{1,16}$/;
const nameOf = (l: Pick<LotView, 'uz' | 'ru' | 'title'>, lang: Lang): string => l.title || (lang === 'ru' ? l.ru : l.uz);
/** Toshkent vaqti (UTC+5) — bot xabarlarida. */
const TASHKENT_MS = 5 * 3600_000;
export const whenText = (iso: string): string => {
  const d = new Date(new Date(iso).getTime() + TASHKENT_MS);
  const two = (n: number): string => String(n).padStart(2, '0');
  return `${two(d.getUTCDate())}.${two(d.getUTCMonth() + 1)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
};
/** Stavka tugmalari: eng kam, +5 qadam, +10 qadam. */
export const bidOptions = (min: number, step: number): readonly number[] => [min, min + step * 5, min + step * 10];

export const lotText = (l: LotView, lang: Lang): string => {
  const head = bt(lang, 'lotCard', { name: nameOf(l, lang) });
  if (l.owner) return `${head}\n${bt(lang, 'lotOwner', { nick: l.owner })}`;
  if (l.auction) {
    const a = l.auction;
    const top = a.top ? String(a.top) : '—';
    const leader = a.leader ? `@${a.leader}` : bt(lang, 'lotNoBids');
    return [head, bt(lang, 'lotAuction', { top, leader, min: a.min, step: a.step, ends: whenText(a.endsAt) }), ...(l.leading ? [bt(lang, 'lotLeading')] : []), bt(lang, 'lotRules')].join('\n\n');
  }
  if (!l.forSale) return `${head}\n${bt(lang, 'lotNotSale')}`;
  return `${head}\n${bt(lang, 'lotRequests', { n: l.requests, need: l.need })}`;
};
export const lotButtons = (l: LotView, lang: Lang, siteUrl: string): readonly TgButton[] => {
  const open: TgButton = { text: bt(lang, 'btnLotOpen'), webApp: `${siteUrl}/?bino=${l.id}&til=${lang}` };
  if (l.owner || (!l.forSale && !l.auction)) return [open];
  if (l.auction) return l.leading ? [open] : [...bidOptions(l.auction.min, l.auction.step).map((s) => ({ text: bt(lang, 'btnBid', { stars: s }), data: `bid:${l.auction?.id}:${s}` })), open];
  return [l.mine ? { text: bt(lang, 'btnLotUnwant'), data: `lunreq:${l.id}` } : { text: bt(lang, 'btnLotWant'), data: `lreq:${l.id}` }, open];
};

export const sendLot = async (ctx: Ctx, tg: Telegram, chat: number, telegram: number, lot: string, lang: Lang): Promise<void> => {
  const l = LOT_ID.test(lot) ? await ctx.db.rpc<LotView | null>('svc_lot', { p_telegram: telegram, p_lot: lot }) : null;
  if (!l) return tg.send(chat, bt(lang, 'lotNotSale'));
  return tg.send(chat, lotText(l, lang), lotButtons(l, lang, ctx.env.SITE_URL));
};

const LOT_ERRORS: readonly (readonly [string, TextKey])[] = [['trade_needs_house', 'lotNeedHouse'], ['not_for_sale', 'lotNotSale'], ['user_not_found', 'lotNeedHouse']];
const lotError = (error: unknown): TextKey => LOT_ERRORS.find(([k]) => (error instanceof Error ? error.message : '').includes(k))?.[1] ?? 'error';

/** Bot tugmalari: so'rov, bekor qilish, stavka, kartani ochish. `true` — tugma shu modulniki. */
export const auctionCallback = async (ctx: Ctx, tg: Telegram, id: string, from: number, data: string, lang: Lang): Promise<boolean> => {
  const lot = /^lot:([A-Za-z0-9_]{1,16})$/.exec(data)?.[1];
  if (lot) { await tg.answer(id, '🏛'); await sendLot(ctx, tg, from, from, lot, lang); return true; }
  const req = /^(lreq|lunreq):([A-Za-z0-9_]{1,16})$/.exec(data);
  if (req?.[2]) {
    try {
      const r = await ctx.db.rpc<{ requests: number; need: number }>('svc_lot_request', { p_telegram: from, p_lot: req[2], p_on: req[1] === 'lreq' });
      await tg.answer(id, req[1] === 'lreq' ? bt(lang, 'lotWantOk', { n: r.requests, need: r.need }) : bt(lang, 'lotWantOff'));
      await sendLot(ctx, tg, from, from, req[2], lang);
    } catch (error: unknown) {
      await tg.answer(id, bt(lang, lotError(error)));
    }
    return true;
  }
  const bid = /^bid:(\d{1,12}):(\d{1,7})$/.exec(data);
  if (bid) {
    await tg.answer(id, '⭐');
    await sendInvoice(ctx, tg, from, from, { kind: 'bid', payload: { auction: Number(bid[1]), stars: Number(bid[2]) } }, lang);
    return true;
  }
  return false;
};

/** Egasi: `/auksion <bino> <⭐> [soat]` — auksionni ochadi (so'rov qoldirganlarga xabar, kanalga post). */
export const auctionCommand = async (ctx: Ctx, tg: Telegram, chat: number, from: number, text: string, lang: Lang): Promise<boolean> => {
  if (!/^\/auksion(?:@\w+)?(\s|$)/.test(text)) return false;
  const m = /^\/auksion(?:@\w+)?\s+([A-Za-z0-9_]{1,16})\s+(\d{1,7})(?:\s+(\d{1,3}))?\s*$/.exec(text);
  if (!m?.[1]) { await tg.send(chat, bt(lang, 'auctionUsage')); return true; }
  try {
    await ctx.db.rpc('svc_auction_start', { p_telegram: from, p_lot: m[1], p_stars: Number(m[2]), p_hours: m[3] ? Number(m[3]) : null });
    await tg.send(chat, bt(lang, 'auctionStarted', { name: m[1], stars: Number(m[2]) }), [{ text: bt(lang, 'btnLotOpen'), data: `lot:${m[1]}` }]);
  } catch (error: unknown) {
    await tg.send(chat, bt(lang, (error instanceof Error ? error.message : '').includes('forbidden') ? 'noCommand' : 'auctionUsage'));
  }
  return true;
};

interface Refund { readonly bid: number; readonly provider: string | null; readonly external: string | null; readonly telegram: number | null }
/** Qaytarish navbati: Stars — Telegram'da; sinov/qolgan — faqat belgilanadi. Xato bo'lsa keyingi safar qayta. */
export const processRefunds = async (ctx: Ctx): Promise<number> => {
  const rows = await ctx.db.rpc<readonly Refund[]>('svc_auction_refunds', { p_limit: 20 });
  let done = 0;
  for (const r of rows) {
    try {
      if (r.provider === 'stars') {
        if (!ctx.tg || !r.telegram || !r.external) continue;
        await ctx.tg.refundStars(r.telegram, r.external).catch((error: unknown) => {
          // Avval qaytarilgan (bazaga yozilmay qolgan) — endi belgilanadi; boshqa xato — keyingi safar qayta.
          if (!/ALREADY_REFUNDED|already refunded/i.test(error instanceof Error ? error.message : '')) throw error;
        });
      }
      await ctx.db.rpc('svc_auction_refunded', { p_bid: r.bid });
      done += 1;
    } catch {
      // keyingi cron'da qayta
    }
  }
  return done;
};
/** Cron: tugagan auksionlar, eslatmalar, qaytarishlar. */
export const auctionTick = async (ctx: Ctx): Promise<unknown> => {
  const r = await ctx.db.rpc('svc_auction_tick', {});
  await processRefunds(ctx);
  return r;
};
