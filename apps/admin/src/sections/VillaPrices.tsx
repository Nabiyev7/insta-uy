/** 44-qadam: Palma villalari narxi (har dizayn alohida, Telegram Stars) va sotuvda/yo'q — `premium.villas` sozlamasida.
 *  Saytda sotuv bayrog'i — `palma_villas_open` (production — o'chiq, "Tez kunda"). Sotilganlar soni — `admin_palma_villas`. */
import { useEffect, useState } from 'react';
import { rpc } from '../api.ts';
import { Btn, useAction, useLoad } from '../ui.tsx';

interface Villa { readonly id: string; readonly stars: number; readonly enabled: boolean }
interface Count { readonly id: string; readonly sold: number; readonly pending: number }
type Premium = Record<string, unknown> & { readonly villas?: readonly Villa[] };

const MAX_STARS = 99_999;
const stars = (v: string): number => Math.min(MAX_STARS, Math.max(1, Math.round(Number(v) || 1)));

interface Props { readonly premium: Premium; readonly isOpen: boolean; readonly onSaved: () => void }
export function VillaPrices({ premium, isOpen, onSaved }: Props): React.JSX.Element {
  const { isBusy, run } = useAction();
  const counts = useLoad(() => rpc<readonly Count[]>('admin_palma_villas'));
  const [draft, setDraft] = useState<readonly Villa[]>(premium.villas ?? []);
  useEffect(() => { setDraft(premium.villas ?? []); }, [premium]);
  const edit = (id: string, patch: Partial<Villa>): void => setDraft(draft.map((v) => (v.id === id ? { ...v, ...patch } : v)));
  const save = (): void => { void run(() => rpc('admin_setting', { p_key: 'premium', p_value: { ...premium, villas: draft } }), 'Saqlandi').then(() => { onSaved(); counts.reload(); }); };
  const toggle = (): void => { void run(() => rpc('admin_setting', { p_key: 'palma_villas_open', p_value: !isOpen }), 'Saqlandi').then(onSaved); };
  return (
    <>
      <div className="card row palma-villas-admin">
        <span>Palma villalari saytda: <b>{isOpen ? 'sotuvda' : 'o‘chiq (“Tez kunda”)'}</b></span>
        <Btn kind={isOpen ? 'danger' : 'main'} disabled={isBusy} onClick={toggle}>{isOpen ? 'O‘chirish' : 'Yoqish'}</Btn>
      </div>
      <p className="muted">Bir kishi cheksiz villa olishi mumkin. Dizayn olishda tanlanadi, keyin almashtirilmaydi.</p>
      <form className="card decor-form villa-prices" onSubmit={(e) => { e.preventDefault(); save(); }}>
        {draft.map((v) => {
          const c = counts.data?.find((x) => x.id === v.id);
          return (
            <fieldset key={v.id} className="row" data-id={v.id}>
              <legend><b>Villa {v.id}</b> · olingan: {c?.sold ?? '…'}{c?.pending ? ` (+${c.pending} to‘lov kutilmoqda)` : ''}</legend>
              <label><input type="checkbox" checked={v.enabled} onChange={(e) => edit(v.id, { enabled: e.target.checked })} /> Sotuvda</label>
              <label>Narx ⭐<input className="input" type="number" min={1} max={MAX_STARS} value={v.stars} onChange={(e) => edit(v.id, { stars: stars(e.target.value) })} /></label>
            </fieldset>
          );
        })}
        <Btn kind="main" type="submit" disabled={isBusy}>Saqlash</Btn>
      </form>
    </>
  );
}
