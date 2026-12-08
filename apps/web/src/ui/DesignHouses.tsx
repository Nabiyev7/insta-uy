/** 30-qadam: dizaynli premium uylar kartalari — bo'sh villa uchastkasi oynasida ("Ko‘rish" — shu joyda 3D, "Olish" — botda Stars)
 *  va do'kon Premium → Uylar ("Joy tanlash" — eng yaqin bo'sh villa uchastkasiga olib boradi).
 *  42-qadam: bu uchtasi — "Kottejlar"; do'konda ikkinchi guruh — "Palma villalari" (10 ta, 41-qadam). Har kartada "qayerga quriladi" (pin belgisi);
 *  uchastka mos kelmasa — "Olish" o'rniga sabab va "Mos uchastkani ko'rsat" (kamera o'sha uchastkaga uchadi, oynasi ochiladi). */
import { useEffect } from 'react';
import { PALMA_PLOTS, PALMA_VILLA_DESIGNS } from '../../../../packages/shared/src/index.ts';
import { DESIGN_PLOT_TYPE, DESIGNS, designBuyCode } from '../../../../packages/shared/src/premium.ts';
import { goToPlot } from '../app/actions.ts';
import { fmt, useT } from '../app/i18n.ts';
import { goToPoint } from '../app/modes.ts';
import { here } from '../app/runtime.ts';
import { getApp, openRoot, setApp, setting, toast, useApp } from '../app/store.ts';
import { isOwnerAdmin } from '../logic/admin.ts';
import { designOffers, isVillaSale, nearestFreePalma, nearestFreeVilla, villaStars, type DesignOffer, type DesignSetting, type VillaSetting } from '../logic/designs.ts';
import { useIsAllOpen } from '../app/version.ts';
import { BotBuy } from './BotBuy.tsx';
import { Icon } from './icons.tsx';

const useOffers = (): readonly DesignOffer[] => {
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  useApp((s) => s.boot); // sozlama yangilansa — qayta chizish
  return designOffers(setting<{ readonly designs?: readonly DesignSetting[] }>('premium', {}).designs, setting('premium_designs_enabled', false), isAdmin, Date.now(), (key) => setting(key, false));
};

/** Eng yaqin bo'sh katta hovli uchastkasiga borib, kottejni shu joyda ko'rsatadi. */
const showFitCottage = (design: string, toastText: string): void => {
  const { plotById, houses, boot } = getApp();
  const open = new Set(boot?.districts.filter((d) => d.open).map((d) => d.id) ?? [1]);
  const at = here();
  const p = nearestFreeVilla(plotById.values(), houses, open, at.x, at.z);
  if (!p) { toast(toastText, true); return; }
  setApp({ designPreview: { plot: p.id, design } });
  goToPlot(p.id);
};

/** Eng yaqin bo'sh Palma villasiga borib, uning oynasini ochadi (44: tanlangan dizayn bilan). */
const showFitPalma = (toastText: string, design?: string): void => {
  const at = here();
  const p = nearestFreePalma(getApp().palmaVillas, at.x, at.z);
  if (!p) { toast(toastText, true); return; }
  goToPoint(p.x, p.z);
  openRoot({ kind: 'palma', id: p.id, design });
};

function DesignCard({ offer, children }: { readonly offer: DesignOffer; readonly children: React.ReactNode }): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const name = offer.info[lang];
  return (
    <li className="design-card" data-id={offer.info.id}>
      <img src={`/assets/premium/${offer.info.id}.webp`} alt={name} width={480} height={280} loading="lazy" />
      <div className="design-head">
        <b>{name}</b>
        <span className="design-price"><Icon name="star" />{fmt(offer.stars)}{offer.oldStars && <s>{fmt(offer.oldStars)}</s>}</span>
      </div>
      <small className="design-where with-icon"><Icon name="pin" />{t('whereCottage')}</small>
      {offer.bonusCoins > 0 && <small className="gold">+{fmt(offer.bonusCoins)} {t('coinsWord')} {t('designBonus')}</small>}
      {children}
    </li>
  );
}

/** Uchastka kottejga mos emas: sabab va "Mos uchastkani ko'rsat". */
function NotFit(): React.JSX.Element {
  const t = useT();
  const first = DESIGNS[0]!.id;
  return (
    <div className="section designs not-fit">
      <h3 className="with-icon"><Icon name="star" />{t('designTitle')}</h3>
      <p className="muted small">{t('notFitCottage')}</p>
      <p className="small design-where with-icon"><Icon name="pin" />{t('whereCottage')}</p>
      <button type="button" className="btn soft block show-fit" onClick={() => showFitCottage(first, t('designNoPlot'))}><Icon name="pin" />{t('showFitPlot')}</button>
    </div>
  );
}

/** Bo'sh uchastka oynasida. Kottejga mos bo'lmasa — sabab va mos uchastkaga yo'l. */
export function DesignPlot({ plot }: { readonly plot: { readonly id: string; readonly type: string } }): React.JSX.Element | null {
  const t = useT();
  const offers = useOffers();
  const preview = useApp((s) => s.designPreview);
  // Oynadan chiqilganda ko'rish ham yopiladi.
  useEffect(() => () => { if (getApp().designPreview?.plot === plot.id) setApp({ designPreview: null }); }, [plot.id]);
  if (offers.length === 0) return null;
  if (plot.type !== DESIGN_PLOT_TYPE) return <NotFit />;
  return (
    <div className="section designs">
      <h3 className="with-icon"><Icon name="star" />{t('designTitle')}</h3>
      <p className="muted small">{t('designHint')}</p>
      <ul className="design-cards">{offers.map((o) => {
        const isShown = preview?.plot === plot.id && preview.design === o.info.id;
        return (
          <DesignCard key={o.info.id} offer={o}>
            <div className="row two">
              <button type="button" className="btn soft" aria-pressed={isShown} onClick={() => setApp({ designPreview: isShown ? null : { plot: plot.id, design: o.info.id } })}>{t(isShown ? 'designHide' : 'designSee')}</button>
              {/* To'lov botda — qaytganda uy shaharda paydo bo'lishi bilan tabrik chiqadi. */}
              <div className="grow" onClickCapture={() => setApp({ designPending: { plot: plot.id, design: o.info.id } })}><BotBuy code={designBuyCode(plot.id, o.info)} /></div>
            </div>
          </DesignCard>
        );
      })}</ul>
    </div>
  );
}

/** Do'kon: "Palma villalari" — 10 dizayn; sotuv hali yo'q (lokal "Hammasi ochiq"da egasi-admin villa oynasida oladi). */
function PalmaVillaGroup(): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  const isOpen = isVillaSale(setting('palma_villas_open', false), useIsAllOpen(), isAdmin);
  useApp((s) => s.boot); // sozlama yangilansa — qayta chizish
  const prices = setting<{ readonly villas?: readonly VillaSetting[] }>('premium', {}).villas;
  const where = t('wherePalma').replace('{n}', fmt(PALMA_PLOTS.length));
  return (
    <div className="good-group palma-villas">
      <h3 className="group-title">{t('groupPalmaVillas')}</h3>
      <ul className="design-cards">{PALMA_VILLA_DESIGNS.map((d) => {
        const stars = villaStars(prices, d.id);
        const isSale = isOpen && stars !== null;
        return (
          <li key={d.id} className="design-card" data-id={d.id}>
            <img src={`/assets/palma/villa_${d.id}.webp`} alt={d[lang]} width={480} height={320} loading="lazy" />
            <div className="design-head"><b>{d.id.slice(1)}. {d[lang]}</b>
              {stars !== null && <span className="design-price"><Icon name="star" />{fmt(stars)}</span>}
              {!isSale && <span className="tag">{t('soon')}</span>}</div>
            <small className="design-where with-icon"><Icon name="pin" />{where}</small>
            {isSale
              ? <button type="button" className="btn gold block show-fit" onClick={() => showFitPalma(t('palmaNoPlot'), d.id)}><Icon name="pin" />{t('palmaBuyPlace')}</button>
              : <button type="button" className="btn soft block show-fit" onClick={() => showFitPalma(t('palmaNoPlot'))}><Icon name="pin" />{t('showFitPlot')}</button>}
          </li>
        );
      })}</ul>
    </div>
  );
}

/** Do'kon Premium → "Premium uylar": Kottejlar (sotuvda bo'lsa) va Palma villalari. */
export function DesignShop(): React.JSX.Element {
  const t = useT();
  const offers = useOffers();
  return (
    <div className="designs">
      {offers.length > 0 && (
        <div className="good-group cottages">
          <h3 className="group-title">{t('groupCottages')}</h3>
          <p className="muted small">{t('designHint')}</p>
          <ul className="design-cards">{offers.map((o) => (
            <DesignCard key={o.info.id} offer={o}>
              <button type="button" className="btn gold block" onClick={() => showFitCottage(o.info.id, t('designNoPlot'))}><Icon name="pin" />{t('designPlace')}</button>
            </DesignCard>
          ))}</ul>
        </div>
      )}
      <PalmaVillaGroup />
    </div>
  );
}
