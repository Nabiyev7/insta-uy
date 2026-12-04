/** 38b: FAQAT lokal ("Hammasi ochiq" rejimi) — bot tugmasi o'rniga "Olish (lokal)": to'lovsiz, darhol.
 *  Haqiqiy xariddek: `my_admin_purchase` (buyurtma `is_admin`, daromadga kirmaydi) → tovar profilga/uyga tushadi.
 *  Bino loti — lokal API `/dev/lot-win` (faqat `npm run dev`). Bu fayl faqat `import.meta.env.DEV` tarmog'ida yuklanadi —
 *  ishlab chiqarish yig'ishiga kirmaydi (`server/test/lokal38b.test.ts` tekshiradi). */
import { useState } from 'react';
import { parseProduct } from '../../../../packages/shared/src/products.ts';
import { rpc, supabase } from '../app/api.ts';
import { useT } from '../app/i18n.ts';
import { openAuth, refreshCatalog, refreshHouses, refreshLots, refreshProfile, useApp } from '../app/store.ts';
import { useAction } from './kit.tsx';

export const LOCAL_BUY_TEXT = 'Olish (lokal)';
interface LocalBuyProps { readonly code: string; readonly label?: string; readonly isDisabled?: boolean; readonly start?: string }

const winLot = async (lot: string): Promise<void> => {
  const { data } = await supabase.auth.getSession();
  const res = await fetch('/dev/lot-win', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session?.access_token ?? ''}` }, body: JSON.stringify({ lot }) });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'network');
};

export default function LocalBuy({ code, label, isDisabled = false, start }: LocalBuyProps): React.JSX.Element {
  const t = useT();
  const isGuest = useApp((s) => s.profile === null);
  const { isBusy, run } = useAction();
  const [text, setText] = useState('');
  const isSalute = code === 'salute';
  const lot = start?.startsWith('lot_') ? start.slice(4) : null;
  const buy = (): void => {
    if (isGuest) { openAuth(); return; }
    void run(async () => {
      if (lot) await winLot(lot);
      else {
        const p = isSalute ? { kind: 'salute', payload: { text: text.trim() || 'CityLand UZ' } } : parseProduct(code);
        if (!p) throw new Error('bad_format');
        await rpc('my_admin_purchase', { p_kind: p.kind, p_payload: p.payload });
      }
      await Promise.all([refreshProfile(), refreshCatalog(), refreshHouses(), refreshLots()]);
    }, t('bought'));
  };
  return (
    <>
      {isSalute && <input className="input" value={text} maxLength={60} placeholder={t('saluteText')} aria-label={t('saluteText')} onChange={(e) => setText(e.target.value)} />}
      <button type="button" className="btn gold local-buy" disabled={isDisabled || isBusy} onClick={buy}>{label ? `${label} · ` : ''}{LOCAL_BUY_TEXT}</button>
    </>
  );
}
