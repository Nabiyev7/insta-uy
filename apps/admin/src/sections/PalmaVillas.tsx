/** 48-qadam: Palma orol villalari — 124 uchastka: egasi, dizayn, bezaklar soni, olingan sana; qidiruv; berish, bo'shatish, egasini almashtirish. */
import { useState } from 'react';
import { rpc, SITE_URL } from '../api.ts';
import { Btn, Table, useAction, useLoad, when } from '../ui.tsx';
import { filterVillas, isDesign, type VillaRow } from '../palma.ts';

const STATES = [['', 'Hammasi'], ['owned', 'Egali'], ['free', 'Bo‘sh']] as const;

export function PalmaVillas(): React.JSX.Element {
  const [q, setQ] = useState('');
  const [state, setState] = useState<'' | 'owned' | 'free'>('');
  const { isBusy, run } = useAction();
  const { data, error, reload } = useLoad(() => rpc<readonly VillaRow[]>('admin_palma_list'));
  const rows = data ? filterVillas(data, q, state) : null;
  const give = (plot: string): void => {
    const nick = prompt(`${plot}: kimga (Instagram nik)?`)?.trim();
    if (!nick) return;
    const design = prompt('Dizayn (V01–V10):', 'V01')?.trim().toUpperCase() ?? '';
    if (!isDesign(design)) { alert('Dizayn V01–V10 bo‘lsin'); return; }
    void run(() => rpc('admin_palma_give', { p_plot: plot, p_nick: nick, p_design: design }), 'Villa berildi').then(reload);
  };
  const free = (r: VillaRow): void => {
    if (!confirm(`${r.plot} (@${r.nick ?? ''}) bo‘shatilsinmi? Bezaklar egasining omboriga qaytadi.`)) return;
    void run(() => rpc('admin_palma_free', { p_plot: r.plot }), 'Bo‘shatildi').then(reload);
  };
  const owner = (r: VillaRow): void => {
    const nick = prompt(`${r.plot}: yangi egasi (Instagram nik)? Eski egasining bezaklari uning omboriga qaytadi.`)?.trim();
    if (nick) void run(() => rpc('admin_palma_owner', { p_plot: r.plot, p_nick: nick }), 'Egasi almashdi').then(reload);
  };
  const owned = data?.filter((r) => r.hasOwner).length ?? 0;
  return (
    <>
      <p className="muted">Palma orol: {data ? `${owned} / ${data.length} villa egali` : '…'}. Villa berish — tekin (to‘lovsiz). Hamma amal jurnalga yoziladi.</p>
      <div className="row">
        <select value={state} aria-label="Holat" onChange={(e) => setState(e.target.value as typeof state)}>{STATES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Uchastka (PO-B03-09) yoki nik" aria-label="Qidirish" />
      </div>
      <Table rows={rows} error={error} rowKey={(r) => r.plot} columns={[
        { head: 'Uchastka', cell: (r) => <a href={`${SITE_URL}/?uy=${r.plot}`} target="_blank" rel="noopener noreferrer">{r.plot}</a> },
        { head: 'Egasi', cell: (r) => (r.hasOwner ? `@${r.nick ?? '?'}` : r.pending ? <span className="tag">to‘lov kutilmoqda</span> : '—') },
        { head: 'Dizayn', cell: (r) => r.design ?? '—' }, { head: 'Bezaklar', cell: (r) => (r.hasOwner ? r.decor : '') }, { head: 'Olingan', cell: (r) => when(r.at) },
        { head: '', cell: (r) => (r.hasOwner
          ? <><Btn disabled={isBusy} onClick={() => owner(r)}>Egasini almashtirish</Btn><Btn kind="danger" disabled={isBusy} onClick={() => free(r)}>Bo‘shatish</Btn></>
          : <Btn kind="main" disabled={isBusy || r.pending} onClick={() => give(r.plot)}>Villa berish</Btn>) },
      ]} />
    </>
  );
}
