/** 37-qadam: Palma orol villa uchastkasi — hozircha yopiq ("Tez kunda"), sotib olish/bron yo'q.
 *  41-qadam: villa (10 dizayn) va bezaklar. Villa olish — faqat `palma_villas_open` (lokal "Hammasi ochiq") va egasi-admin;
 *  egasi dizaynni almashtiradi va 22 joyga o'z bezaklarini qo'yadi (har joyga 1 ta, olib qo'yilgani omborda qoladi).
 *  Serverdek rejimda va saytda — o'zgarishsiz "Tez kunda". */
import { useState } from 'react';
import {
  PALMA_DECOR, PALMA_FREE_PIER, PALMA_PLOTS, PALMA_SPOTS, PALMA_SPOT_IDS, PALMA_VILLA_DESIGNS, ROOF_SPOT, hasSpot, palmaDecorKey, villaOf, type PalmaVillaId,
} from '../../../../packages/shared/src/index.ts';
import { rpc } from '../app/api.ts';
import { fmt, useT } from '../app/i18n.ts';
import { useLocalInfo } from '../app/version.ts';
import { openPanel, refreshPalma, refreshProfile, setting, useApp } from '../app/store.ts';
import { isOwnerAdmin } from '../logic/admin.ts';
import type { PalmaVilla } from '../logic/palmaVilla.ts';
import { Icon } from './icons.tsx';
import { DecorImage, Sheet, useAction } from './kit.tsx';

interface PickerProps { readonly value: PalmaVillaId; readonly onPick: (id: PalmaVillaId) => void }
function DesignPicker({ value, onPick }: PickerProps): React.JSX.Element {
  const lang = useApp((s) => s.lang);
  return (
    <div className="goods villa-designs" role="listbox">
      {PALMA_VILLA_DESIGNS.map((d) => (
        <button type="button" key={d.id} role="option" className="good" aria-selected={d.id === value} aria-pressed={d.id === value} data-id={d.id} onClick={() => onPick(d.id)}>
          <span className="frame"><img className="villa-pic" src={`/assets/palma/villa_${d.id}.webp`} alt="" loading="lazy" /></span>
          <b>{d.id.slice(1)}. {d[lang]}</b>
        </button>
      ))}
    </div>
  );
}

/** Bo'sh villa: egasi-admin dizayn tanlab oladi (to'lovsiz, faqat ochiq bo'lsa). */
function ClaimVilla({ id }: { readonly id: string }): React.JSX.Element {
  const t = useT();
  const [design, setDesign] = useState<PalmaVillaId>(villaOf(id));
  const { isBusy, run } = useAction();
  const take = (): void => { void run(async () => { await rpc('my_palma_claim', { p_plot: id, p_design: design }); await refreshPalma(); }, t('bought')); };
  return (
    <Sheet title={t('palmaVilla')} variant="full" extra={<span className="tag">{id}</span>}
      footer={<button type="button" className="btn gold block villa-take" disabled={isBusy} onClick={take}>{t('get')}</button>}>
      <p className="muted">{t('palmaFreeVilla')} · {t('palmaSize')}</p>
      <p className="design-where with-icon"><Icon name="pin" />{t('wherePalma').replace('{n}', fmt(PALMA_PLOTS.length))}</p>
      <p><b>{t('palmaPickDesign')}</b></p>
      <DesignPicker value={design} onPick={setDesign} />
    </Sheet>
  );
}

/** Bitta joy: hozirgi bezak va egasida bor (shu joyga mos) bezaklar. */
interface SpotRowProps { readonly villa: PalmaVilla; readonly spot: string; readonly onSet: (spot: string, key: string | null) => void; readonly isBusy: boolean }
function SpotRow({ villa, spot, onSet, isBusy }: SpotRowProps): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const decor = useApp((s) => s.profile?.decor);
  const villas = useApp((s) => s.palmaVillas);
  const owned = decor ?? {};
  const used = [...villas.values()].filter((v) => v.isMine && v.plot !== villa.plot).flatMap((v) => Object.values(v.places));
  const meta = PALMA_SPOTS.find((s) => s.id === spot) ?? ROOF_SPOT;
  const current = villa.places[spot] ?? null;
  const options = PALMA_DECOR.filter((d) => d.spot === spot).filter((d) => {
    const key = palmaDecorKey(d.id);
    return d.isFree || key === current || (owned[key] ?? 0) > used.filter((u) => u === key).length;
  });
  const name = (key: string | null): string => {
    const d = PALMA_DECOR.find((x) => palmaDecorKey(x.id) === key);
    return d ? d[lang] : spot === 'pristan' ? PALMA_DECOR.find((x) => x.id === PALMA_FREE_PIER)?.[lang] ?? '' : t('palmaSpotEmpty');
  };
  return (
    <div className="villa-spot" data-spot={spot}>
      <span><b>{meta[lang]}</b><small>{name(current)}</small></span>
      <select className="input" aria-label={meta[lang]} disabled={isBusy} value={current ?? ''} onChange={(e) => onSet(spot, e.target.value || null)}>
        <option value="">{current ? t('palmaTake') : t('palmaSpotEmpty')}</option>
        {options.map((d) => <option key={d.id} value={palmaDecorKey(d.id)}>{d[lang]}</option>)}
      </select>
    </div>
  );
}

function OwnedVilla({ villa }: { readonly villa: PalmaVilla }): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const { isBusy, run } = useAction();
  const [isDesign, setDesign] = useState(false);
  const design = villaOf(villa.plot, villa.design);
  const meta = PALMA_VILLA_DESIGNS.find((d) => d.id === design)!;
  const setSpot = (spot: string, key: string | null): void => {
    const rest = Object.fromEntries(Object.entries(villa.places).filter(([k]) => k !== spot));
    void run(async () => { await rpc('my_palma_place', { p_plot: villa.plot, p_places: key ? { ...rest, [spot]: key } : rest }); await Promise.all([refreshPalma(), refreshProfile()]); }, t('saved'));
  };
  const pick = (id: PalmaVillaId): void => { void run(async () => { await rpc('my_palma_design', { p_plot: villa.plot, p_design: id }); await refreshPalma(); setDesign(false); }, t('saved')); };
  return (
    <Sheet title={t('palmaVilla')} variant="full" extra={<span className="tag">{villa.plot}</span>}
      footer={<button type="button" className="btn soft block" onClick={() => openPanel({ kind: 'shop' })}><Icon name="coin" />{t('palmaBuyMore')}</button>}>
      <div className="villa-head">
        <img className="villa-pic" src={`/assets/palma/villa_${design}.webp`} alt="" />
        <div><b>{design.slice(1)}. {meta[lang]}</b><small className="muted">{t('palmaOwner')}: @{villa.nick ?? '—'}</small>
          <button type="button" className="btn soft" onClick={() => setDesign(!isDesign)}>{t('palmaPickDesign')}</button></div>
      </div>
      {isDesign && <DesignPicker value={design} onPick={pick} />}
      <p><b>{t('palmaDecorate')}</b></p>
      <p className="muted">{t('palmaShopHint')}</p>
      <div className="villa-spots">
        {PALMA_SPOT_IDS.filter((s) => hasSpot(design, s)).map((s) => <SpotRow key={s} villa={villa} spot={s} onSet={setSpot} isBusy={isBusy} />)}
      </div>
    </Sheet>
  );
}

/** Begona villa: dizayn va egasi. */
function OthersVilla({ villa }: { readonly villa: PalmaVilla }): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const design = villaOf(villa.plot, villa.design);
  const meta = PALMA_VILLA_DESIGNS.find((d) => d.id === design)!;
  return (
    <Sheet title={t('palmaVilla')} variant="half" extra={<span className="tag">{villa.plot}</span>}>
      <div className="villa-head">
        <img className="villa-pic" src={`/assets/palma/villa_${design}.webp`} alt="" />
        <div><b>@{villa.nick ?? '—'}</b><small className="muted">{design.slice(1)}. {meta[lang]}</small></div>
      </div>
      <div className="goods">
        {Object.values(villa.places).map((key) => <span key={key} className="good"><span className="frame"><DecorImage model={key} /></span></span>)}
      </div>
    </Sheet>
  );
}

export function PalmaPanel({ id }: { readonly id: string }): React.JSX.Element {
  const t = useT();
  const local = useLocalInfo();
  const villa = useApp((s) => s.palmaVillas.get(id));
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  if (villa) return villa.isMine ? <OwnedVilla villa={villa} /> : <OthersVilla villa={villa} />;
  if (setting('palma_villas_open', false) && isAdmin) return <ClaimVilla id={id} />;
  if (import.meta.env.DEV && local?.mode === 'ochiq') {
    return (
      <Sheet title={t('palma')} variant="half" extra={<span className="tag">Lokal: ochiq</span>}>
        <p className="palma-soon"><Icon name="star" /> <b>{t('palmaFreeVilla')}</b></p>
        <p className="muted">{t('palmaPlot')} {id} · {t('palmaSize')}</p>
        <p className="muted">Faqat lokalda ("Hammasi ochiq" rejimi), egasi-admin hisobi bilan kiring — villani olish mumkin. Haqiqiy saytda bu villa hali yopiq.</p>
      </Sheet>
    );
  }
  return (
    <Sheet title={t('palma')} variant="half" extra={<span className="tag">{t('soon')}</span>}>
      <p className="palma-soon"><Icon name="star" /> <b>{t('palmaSoon')}</b></p>
      <p className="muted">{t('palmaPlot')} {id} · {t('palmaSize')}</p>
      <p className="muted">{t('palmaSoonHint')}</p>
    </Sheet>
  );
}
