/** 30-qadam: dizaynli premium uylar kartalari — bo'sh villa uchastkasi oynasida ("Ko‘rish" — shu joyda 3D, "Olish" — botda Stars)
 *  va do'kon Premium → Uylar ("Joy tanlash" — eng yaqin bo'sh villa uchastkasiga olib boradi). */
import { useEffect } from 'react';
import { designBuyCode } from '../../../../packages/shared/src/premium.ts';
import { goToPlot } from '../app/actions.ts';
import { fmt, useT } from '../app/i18n.ts';
import { here } from '../app/runtime.ts';
import { getApp, setApp, setting, toast, useApp } from '../app/store.ts';
import { isOwnerAdmin } from '../logic/admin.ts';
import { designOffers, nearestFreeVilla, type DesignOffer, type DesignSetting } from '../logic/designs.ts';
import { BotBuy } from './BotBuy.tsx';
import { Icon } from './icons.tsx';

const useOffers = (): readonly DesignOffer[] => {
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  useApp((s) => s.boot); // sozlama yangilansa — qayta chizish
  return designOffers(setting<{ readonly designs?: readonly DesignSetting[] }>('premium', {}).designs, setting('premium_designs_enabled', false), isAdmin);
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
      {offer.bonusCoins > 0 && <small className="gold">+{fmt(offer.bonusCoins)} {t('coinsWord')} {t('designBonus')}</small>}
      {children}
    </li>
  );
}

/** Bo'sh uchastka oynasida. Villa bo'lmasa — qisqa maslahat. */
export function DesignPlot({ plot }: { readonly plot: { readonly id: string; readonly type: string } }): React.JSX.Element | null {
  const t = useT();
  const offers = useOffers();
  const preview = useApp((s) => s.designPreview);
  // Oynadan chiqilganda ko'rish ham yopiladi.
  useEffect(() => () => { if (getApp().designPreview?.plot === plot.id) setApp({ designPreview: null }); }, [plot.id]);
  if (offers.length === 0) return null;
  if (plot.type !== 'villa') return <p className="muted small with-icon"><Icon name="star" />{t('designOnlyVilla')}</p>;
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

/** Do'kon Premium → Uylar. Bo'sh bo'lsa null (o'rnida "Tez kunda"). */
export function DesignShop(): React.JSX.Element | null {
  const t = useT();
  const offers = useOffers();
  if (offers.length === 0) return null;
  const pick = (design: string): void => {
    const { plotById, houses, boot } = getApp();
    const open = new Set(boot?.districts.filter((d) => d.open).map((d) => d.id) ?? [1]);
    const at = here();
    const p = nearestFreeVilla(plotById.values(), houses, open, at.x, at.z);
    if (!p) { toast(t('designNoPlot'), true); return; }
    setApp({ designPreview: { plot: p.id, design } });
    goToPlot(p.id);
  };
  return (
    <div className="designs">
      <p className="muted small">{t('designHint')} · {t('designOnlyVilla')}</p>
      <ul className="design-cards">{offers.map((o) => (
        <DesignCard key={o.info.id} offer={o}>
          <button type="button" className="btn gold block" onClick={() => pick(o.info.id)}><Icon name="pin" />{t('designPlace')}</button>
        </DesignCard>
      ))}</ul>
    </div>
  );
}
