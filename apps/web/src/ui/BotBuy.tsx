/** Pulli xarid faqat botda (Telegram Stars): saytda tovar ko'rinadi, tugma botga chuqur havola (`?start=buy_<kod>`).
 *  To'lov o'chiq — "Tez kunda" (egasi-admin baribir botga o'tadi: u yerda "Olish (admin)"). Saytda karta yoki to'lov oynasi yo'q. */
import { lazy, Suspense } from 'react';
import { useT } from '../app/i18n.ts';
import { useIsAllOpen } from '../app/version.ts';
import { miniApp } from '../app/telegram.ts';
import { setting, useApp } from '../app/store.ts';
import { isOwnerAdmin } from '../logic/admin.ts';
import { Icon } from './icons.tsx';

/** 38b: lokal "Hammasi ochiq" — bot o'rniga "Olish (lokal)". Ishlab chiqarishda `DEV` = false → bu import yig'ishga kirmaydi. */
const LocalBuy = import.meta.env.DEV ? lazy(() => import('./LocalBuy.tsx')) : null;

/** `start` — boshqa bot havolasi (36-qadam: `lot_<bino>` — bino kartasi, stavka). */
/** `text` — tugmaning butun matni (sukut: "… · Botda sotib olish"). */
interface BotBuyProps { readonly code: string; readonly label?: string; readonly isDisabled?: boolean; readonly start?: string; readonly text?: string }
export function BotBuy({ code, label, isDisabled = false, start, text }: BotBuyProps): React.JSX.Element {
  const t = useT();
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  const bot = setting('telegram_bot', '');
  const isAllOpen = useIsAllOpen();
  if (LocalBuy && isAllOpen) return <Suspense fallback={null}><LocalBuy code={code} label={label} isDisabled={isDisabled} start={start} /></Suspense>;
  const head = label ? `${label} · ` : '';
  if ((!setting('payments_enabled', false) && !isAdmin) || !bot) return <button type="button" className="btn soft pay-soon" disabled>{head}{t('soon')}</button>;
  if (isDisabled) return <button type="button" className="btn gold bot-buy" disabled><Icon name="telegram" />{head}{t('buyInBot')}</button>;
  const url = start ? `https://t.me/${bot}?start=${start}` : `https://t.me/${bot}?start=buy_${code}`;
  // Telegram ichida (Mini App) — bot suhbatiga o'tadi, brauzerda — oddiy havola.
  const open = (e: React.MouseEvent): void => {
    const wa = miniApp();
    if (!wa?.openTelegramLink) return;
    e.preventDefault();
    wa.openTelegramLink(url);
  };
  return <a className="btn gold bot-buy" href={url} target="_blank" rel="noopener noreferrer" onClick={open}><Icon name="telegram" />{text ?? `${head}${t('buyInBot')}`}</a>;
}
