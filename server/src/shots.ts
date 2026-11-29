/** Kunlik cron (20-qadam C): "shots" omboridagi eski rasmlarni o'chiradi (muddat — `shots_ttl_days`, sukut 30 kun),
 *  jurnalga yozadi va ombor 80 % dan ko'p to'lsa adminga (egasiga) bot xabari yuboradi. */
import type { Ctx } from './types.ts';

/** Bir kunda ko'pi bilan shuncha partiya (har biri 1 000 ta) — Worker vaqt chegarasidan oshmasin. */
const MAX_BATCHES = 5;
export const SHOTS_ALERT_PCT = 80;

interface ShotsStats { readonly files: number; readonly bytes: number; readonly quotaMb: number; readonly percent: number; readonly ttlDays: number }

export const shotsAlertText = (s: ShotsStats): string =>
  `⚠️ Foto ombori (shots) ${s.percent}% to'ldi: ${(s.bytes / 1024 / 1024).toFixed(1)} MB / ${s.quotaMb} MB, ${s.files} ta rasm.\n` +
  `Eski rasmlar ${s.ttlDays} kundan keyin o'chiriladi. Joy tez to'layotgan bo'lsa — admin → Sozlamalar → shots_ttl_days ni kamaytiring.`;

export const cleanShots = async (ctx: Ctx): Promise<{ readonly deleted: number; readonly stats: ShotsStats }> => {
  let deleted = 0;
  for (let i = 0; i < MAX_BATCHES; i++) {
    const old = await ctx.db.rpc<readonly string[]>('svc_shots_old', { p_limit: 1000 });
    if (!old.length) break;
    await ctx.db.deleteFiles('shots', old);
    deleted += old.length;
    if (old.length < 1000) break;
  }
  const stats = await ctx.db.rpc<ShotsStats>('svc_shots_done', { p_deleted: deleted });
  const admin = Number(ctx.env.ADMIN_TELEGRAM_ID);
  if (stats.percent >= SHOTS_ALERT_PCT && ctx.tg && admin) await ctx.tg.send(admin, shotsAlertText(stats));
  return { deleted, stats };
};
