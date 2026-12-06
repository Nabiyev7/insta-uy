/** 30-qadam: premium kottejlar (42-qadamdan nomi; kodlari villa, shale, saroy) — umumiy yoqish, har dizayn: sotuvda, narx ⭐, dona cheklovi, bonus tanga,
 *  chegirma (foiz va tugash vaqti), sotilganlar soni. Hammasi `premium.designs` sozlamasida; bayroq — `premium_designs_enabled`.
 *  44-qadam: pastda — Palma villalari narxi (`premium.villas`). */
import { useEffect, useState } from 'react';
import { rpc } from '../api.ts';
import { Btn, useAction, useLoad } from '../ui.tsx';
import { VillaPrices } from './VillaPrices.tsx';

interface Design {
  readonly id: string; readonly uz: string; readonly ru: string; readonly stars: number; readonly enabled: boolean; readonly limit: number | null;
  readonly bonusCoins: number; readonly discountPct: number; readonly discountUntil: string | null;
}
interface Count { readonly id: string; readonly sold: number; readonly pending: number }
type Premium = Record<string, unknown> & { readonly designs?: readonly Design[]; readonly starsRate?: number };

const num = (v: string): number => Math.max(0, Math.round(Number(v) || 0));
/** Toshkent vaqti (UTC+5) ↔ datetime-local maydoni. */
const TZ_MS = 5 * 3600 * 1000;
const toLocal = (iso: string | null): string => (iso ? new Date(Date.parse(iso) + TZ_MS).toISOString().slice(0, 16) : '');
const fromLocal = (v: string): string | null => (v ? new Date(Date.parse(`${v}:00Z`) - TZ_MS).toISOString() : null);

export function Designs(): React.JSX.Element {
  const { isBusy, run } = useAction();
  const { data, error, reload } = useLoad(() => rpc<Record<string, unknown>>('admin_settings'));
  const counts = useLoad(() => rpc<readonly Count[]>('admin_premium_designs'));
  const premium = (data?.premium ?? null) as Premium | null;
  const isOn = data?.premium_designs_enabled === true;
  const [draft, setDraft] = useState<readonly Design[] | null>(null);
  useEffect(() => { setDraft(premium?.designs ?? null); }, [premium]);
  if (error) return <p className="error">{error}</p>;
  if (!draft || !premium) return <p className="muted">Yuklanmoqda…</p>;
  const edit = (id: string, patch: Partial<Design>): void => setDraft(draft.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  const rate = premium.starsRate ?? 200;
  return (
    <>
      <div className="card row">
        <span>Kottejlar saytda: <b>{isOn ? 'yoqilgan' : 'o‘chiq'}</b></span>
        <Btn kind={isOn ? 'danger' : 'main'} disabled={isBusy} onClick={() => run(() => rpc('admin_setting', { p_key: 'premium_designs_enabled', p_value: !isOn }), 'Saqlandi').then(reload)}>{isOn ? 'O‘chirish' : 'Yoqish'}</Btn>
      </div>
      <p className="muted">O‘chiq bo‘lsa ham egasi-admin saytda va botda sinab ko‘ra oladi. Narx — Telegram Stars (so‘m ≈ ⭐ × {rate}, karta keyin).</p>
      <form className="card decor-form" onSubmit={(e) => { e.preventDefault(); void run(() => rpc('admin_setting', { p_key: 'premium', p_value: { ...premium, designs: draft } }), 'Saqlandi').then(() => { reload(); counts.reload(); }); }}>
        {draft.map((d) => {
          const c = counts.data?.find((x) => x.id === d.id);
          return (
            <fieldset key={d.id} className="row">
              <legend><b>{d.uz}</b> · sotilgan: {c?.sold ?? '…'}{c?.pending ? ` (+${c.pending} to‘lov kutilmoqda)` : ''}</legend>
              <label><input type="checkbox" checked={d.enabled} onChange={(e) => edit(d.id, { enabled: e.target.checked })} /> Sotuvda</label>
              <label>Narx ⭐<input className="input" type="number" min={1} max={99999} value={d.stars} onChange={(e) => edit(d.id, { stars: Math.max(1, num(e.target.value)) })} /></label>
              <label>Cheklov (bo‘sh — cheksiz)<input className="input" type="number" min={0} value={d.limit ?? ''} onChange={(e) => edit(d.id, { limit: e.target.value === '' ? null : num(e.target.value) })} /></label>
              <label>Bonus tanga<input className="input" type="number" min={0} max={1_000_000} value={d.bonusCoins} onChange={(e) => edit(d.id, { bonusCoins: num(e.target.value) })} /></label>
              <label>Chegirma %<input className="input" type="number" min={0} max={90} value={d.discountPct} onChange={(e) => edit(d.id, { discountPct: Math.min(90, num(e.target.value)) })} /></label>
              <label>Chegirma tugashi (bo‘sh — doimiy)<input className="input" type="datetime-local" value={toLocal(d.discountUntil)} onChange={(e) => edit(d.id, { discountUntil: fromLocal(e.target.value) })} /></label>
            </fieldset>
          );
        })}
        <Btn kind="main" type="submit" disabled={isBusy}>Saqlash</Btn>
      </form>
      <h3>Palma villalari</h3>
      <VillaPrices premium={premium} isOpen={data?.palma_villas_open === true} onSaved={reload} />
    </>
  );
}
