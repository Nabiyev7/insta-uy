/** Do‘konning "Premium" bo‘limi: faqat pulga (karta so'm yoki Telegram Stars), tangaga sotilmaydi. Uylar · Bezaklar · Mashinalar · Tanga paketlari. */
import { isPdecor, pdecorById, type PdecorGroup } from '../../../../packages/shared/src/premiumDecor.ts';
import { tryDecor } from '../app/actions.ts';
import { fmt, useT, type Key } from '../app/i18n.ts';
import { setting, toast, useApp } from '../app/store.ts';
import { useIsAllOpen } from '../app/version.ts';
import type { CatalogRow } from '../logic/decorCatalog.ts';
import { premiumTabs, type PremiumTab } from '../logic/shopTabs.ts';
import { BotBuy } from './BotBuy.tsx';
import { DesignShop } from './DesignHouses.tsx';
import { starsFromUzs } from '../logic/stars.ts';
import { STARS_MIN } from '../../../../packages/shared/src/pricing.ts';
import { Icon } from './icons.tsx';
import { DecorImage, Section, Sheet } from './kit.tsx';

const TAB_NAMES: Readonly<Record<PremiumTab, Key>> = { houses: 'ptHouses', decor: 'ptDecor', cars: 'ptCars', packs: 'ptPacks' };
const SOON: Readonly<Record<Exclude<PremiumTab, 'packs'>, Key>> = { houses: 'premiumSoonHouses', decor: 'premiumSoonDecor', cars: 'premiumSoonCars' };

interface Pack { readonly coins: number; readonly bonus: number; readonly uzs: number; readonly stars?: number | null; readonly tag?: 'best' | 'popular' }
/** Sozlama kelmaguncha: faqat Stars bilan sotiladigan 3 paket (49-qadam narxlari: 15-qadamdagining yarmi). */
const PACKS: readonly Pack[] = [
  { coins: 5000, bonus: 0, uzs: 5000, stars: 25 }, { coins: 12000, bonus: 0, uzs: 10000, stars: 50, tag: 'popular' }, { coins: 28000, bonus: 0, uzs: 20000, stars: 100, tag: 'best' },
];

function CoinPacks(): React.JSX.Element {
  const t = useT();
  const packs = setting<{ readonly packs?: readonly Pack[] }>('premium', {}).packs ?? PACKS;
  return (
    <Section title={t('buyCoins')} icon="coin">
      {/* Karta: tepada tanga soni, ostida bonus, keyin Stars narxi, belgi (matn ustiga tushmaydi), pastda to'liq enli tugma. */}
      <ul className="pack-cards">{packs.map((p, i) => p.stars ? (
        <li key={p.uzs} className={`pack-card ${p.tag ?? ''}`}>
          <b className="pack-coins"><Icon name="coin" />{fmt(p.coins)}</b>
          {p.bonus > 0 && <span className="pack-bonus">+{fmt(p.bonus)} {t('bonusWord')}</span>}
          <span className="pack-price"><Icon name="star" />{fmt(p.stars)}</span>
          {p.tag && <span className={`pack-tag ${p.tag}`}>{t(p.tag === 'best' ? 'packBest' : 'packPopular')}</span>}
          {/* Kod — sozlamadagi tartib raqami (bot shu bo'yicha topadi). */}
          <BotBuy code={`pack${i + 1}`} />
        </li>) : null)}</ul>
    </Section>
  );
}

/** Salyut — pulga faqat botda (matn botda yoziladi: /salyut matn). */
function SalutePremium(): React.JSX.Element {
  const t = useT();
  return (
    <Section title={t('salute')} icon="star">
      <p className="muted">{t('saluteHint')}</p>
      <BotBuy code="salute" />
    </Section>
  );
}

function Soon({ text }: { readonly text: Key }): React.JSX.Element {
  const t = useT();
  const isAllOpen = useIsAllOpen();
  // 38b: lokal "Hammasi ochiq" — "Tez kunda" yo'q, bo'sh bo'lim oddiy yozuv bilan.
  if (isAllOpen) return <div className="premium-soon"><Icon name="star" /><b>{t('shopEmpty')}</b></div>;
  return <div className="premium-soon"><Icon name="star" /><b>{t(text)}</b><span className="muted">{t('soon')}</span></div>;
}

function PremiumGood({ row, isPicked, onPick }: { readonly row: CatalogRow; readonly isPicked: boolean; readonly onPick: () => void }): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  // 31-qadam: premium bezakning tungi ko'rinishi — karta ustiga kelganda (telefonda — bosib turganda).
  const hasNight = isPdecor(row.id);
  // Bot bilan bir xil: 25 yulduzdan (starsMin) kam bo'lsa Stars narxi ko'rsatilmaydi.
  const stars = starsFromUzs(row.uzs, setting<{ readonly starsRate?: number }>('premium', {}).starsRate);
  const starsMin = setting<{ readonly starsMin?: number }>('premium', {}).starsMin ?? STARS_MIN;
  return (
    <button type="button" className="good premium" aria-label={row[lang]} aria-pressed={isPicked} data-id={row.id} onClick={onPick}>
      <span className={`frame${hasNight ? ' has-night' : ''}`}><DecorImage model={row.model} />
        {hasNight && <span className="night"><DecorImage model={row.model} isNight /><em>{t('nightView')}</em></span>}
      </span>
      <b>{row[lang]}</b>
      {/* 31-qadam: premium bezak faqat Stars bilan — narx yulduzda. */}
      {hasNight ? <span className="row between"><span className="cost"><Icon name="star" />{fmt(stars)}</span></span>
        : <span className="row between"><span className="cost">{fmt(row.uzs)} {t('som')}</span>{stars >= starsMin && <small><Icon name="star" />{fmt(stars)}</small>}</span>}
    </button>
  );
}

function PremiumBar({ row }: { readonly row: CatalogRow }): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  return (
    <div className="row two">
      <button type="button" className="btn soft" aria-label={`${row[lang]}: ${t('tryIt')}`} onClick={() => { if (!tryDecor(row)) toast(t('noHouse'), true); }}>{t('tryIt')}</button>
      {row.left === 0 ? <button type="button" className="btn soft" disabled>{t('soldOut')}</button> : <BotBuy code={`d_${row.id}`} />}
    </div>
  );
}

/** 31-qadam: Premium → Bezaklar: "Obro‘" va "Do‘stlar bilan" guruhlari (qolgan premium bezaklar — oxirida). */
const GROUPS: readonly (readonly [PdecorGroup, Key])[] = [['obro', 'pgObro'], ['dost', 'pgDost']];
function DecorGroups({ rows, picked, onPick }: { readonly rows: readonly CatalogRow[]; readonly picked: string | undefined; readonly onPick: (id: string) => void }): React.JSX.Element {
  const t = useT();
  const groupOf = (c: CatalogRow): PdecorGroup | null => pdecorById(c.id)?.group ?? null;
  const card = (c: CatalogRow): React.JSX.Element => <PremiumGood key={c.id} row={c} isPicked={c.id === picked} onPick={() => onPick(c.id)} />;
  const rest = rows.filter((c) => groupOf(c) === null);
  return (
    <>
      {GROUPS.map(([g, title]) => { const list = rows.filter((c) => groupOf(c) === g); return list.length > 0 && <div key={g} className="good-group"><h3 className="group-title">{t(title)}</h3><div className="goods">{list.map(card)}</div></div>; })}
      {rest.length > 0 && <div className="goods">{rest.map(card)}</div>}
    </>
  );
}

interface PremiumShopProps {
  readonly parts: React.ReactNode; readonly wallet: React.ReactNode; readonly tab: PremiumTab; readonly onTab: (tab: PremiumTab) => void;
  readonly picked: string | null; readonly onPick: (id: string) => void;
}
export function PremiumShop({ parts, wallet, tab, onTab, picked, onPick }: PremiumShopProps): React.JSX.Element {
  const t = useT();
  const catalog = useApp((s) => s.catalog);
  const tabs = premiumTabs(catalog);
  const current = tabs.find((x) => x.tab === tab) ?? tabs[1];
  const row = current?.rows.find((c) => c.id === picked) ?? current?.rows[0];
  return (
    <Sheet title={t('shop')} variant="full" extra={wallet} footer={row && <PremiumBar row={row} />}>
      {parts}
      <div className="tabs premium-tabs" role="tablist" aria-label={t('shopPremium')}>
        {tabs.map((x) => <button type="button" role="tab" key={x.tab} aria-selected={x.tab === current?.tab} onClick={() => onTab(x.tab)}>{t(TAB_NAMES[x.tab])}</button>)}
      </div>
      {current?.tab === 'packs' && <><CoinPacks /><SalutePremium /></>}
      {/* 42-qadam: "Premium uylar" — Kottejlar va Palma villalari (sotuv yopiq bo'lsa ham ko'rinadi, "Tez kunda" belgisi bilan). */}
      {current?.tab === 'houses' && <DesignShop />}
      {current && current.tab !== 'packs' && current.tab !== 'houses' && current.rows.length === 0 && <Soon text={SOON[current.tab]} />}
      {current && current.rows.length > 0 && current.tab === 'decor' && <DecorGroups rows={current.rows} picked={row?.id} onPick={onPick} />}
      {current && current.rows.length > 0 && current.tab !== 'decor' && <div className="goods">{current.rows.map((c) => <PremiumGood key={c.id} row={c} isPicked={c.id === row?.id} onPick={() => onPick(c.id)} />)}</div>}
    </Sheet>
  );
}
