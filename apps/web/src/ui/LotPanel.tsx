/** 36-qadam: binolar auksioni — bino oynasidagi bo'lim: egasi (oltin nik, Instagram), auksion (stavka botda), so'rov ("Sotib olmoqchiman", N/15). */
import { useState, type FormEvent } from 'react';
import { rpc } from '../app/api.ts';
import { fmt, useT } from '../app/i18n.ts';
import { openAuth, refreshLots, setting, useApp } from '../app/store.ts';
import { isLive, lotName, timeLeft, type LotRow } from '../logic/lots.ts';
import { BotBuy } from './BotBuy.tsx';
import { Icon } from './icons.tsx';
import { Field, LoadState, Section, Sheet, useAction, useLoad } from './kit.tsx';

interface BidRow { readonly nick: string | null; readonly stars: number; readonly at: string; readonly status: string }
interface IdProps { readonly id: string }
/** Bosh sahifadagi "N/15" — sozlamadan (sukut 15). */
const useNeed = (): number => setting<{ readonly requests?: number }>('auction', {}).requests ?? 15;
/** Instagram havolasi faqat instagram.com ga. */
const safeInstagram = (url: string | null): string | null => (url && /^https:\/\/instagram\.com\/[A-Za-z0-9._]{1,30}$/.test(url) ? url : null);

function OwnerEdit({ lot }: { readonly lot: LotRow }): React.JSX.Element {
  const t = useT();
  const { isBusy, run } = useAction();
  const [title, setTitle] = useState(lot.title ?? '');
  const [insta, setInsta] = useState(lot.instagram ?? '');
  const save = (e: FormEvent): void => {
    e.preventDefault();
    void run(async () => { await rpc('my_lot_edit', { p_lot: lot.id, p_title: title, p_instagram: insta }); await refreshLots(); }, t('saved'));
  };
  return (
    <form className="stack" onSubmit={save}>
      <Field label={t('lotTitleField')}><input className="input" value={title} maxLength={40} placeholder={t('lotTitleHint')} onChange={(e) => setTitle(e.target.value)} /></Field>
      <Field label={t('lotInstaField')}><input className="input" value={insta} maxLength={80} placeholder="https://instagram.com/…" onChange={(e) => setInsta(e.target.value)} /></Field>
      <button type="submit" className="btn gold" disabled={isBusy}>{t('save')}</button>
    </form>
  );
}

function Owned({ lot }: { readonly lot: LotRow }): React.JSX.Element {
  const t = useT();
  const me = useApp((s) => s.profile?.instagram ?? null);
  const insta = safeInstagram(lot.instagram);
  return (
    <>
      <p className="row between"><span className="tag gold"><Icon name="rank" />{t('lotOwner')}: @{lot.owner}</span>{lot.wonStars !== null && <small className="muted"><Icon name="star" />{fmt(lot.wonStars)}</small>}</p>
      {insta && <a className="btn" href={insta} target="_blank" rel="noopener noreferrer nofollow"><Icon name="instagram" />Instagram</a>}
      {me !== null && me === lot.owner && <Section title={t('lotYours')} icon="rank"><OwnerEdit lot={lot} /></Section>}
    </>
  );
}

function Auction({ lot }: { readonly lot: LotRow }): React.JSX.Element | null {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const a = lot.auction;
  const bids = useLoad(() => rpc<readonly BidRow[]>('api_lot_bids', { p_lot: lot.id }), `${lot.id}:${a?.top ?? 0}`);
  if (!a) return null;
  return (
    <>
      <div className="lot-auction">
        <p className="row between"><span className="muted">{t('lotTop')}</span><b><Icon name="star" />{a.top ? fmt(a.top) : '—'}{a.leader ? ` · @${a.leader}` : ''}</b></p>
        <p className="row between"><span className="muted">{t('lotNext')}</span><b><Icon name="star" />{fmt(a.min)}</b></p>
        <p className="row between"><span className="muted">{t('lotEnds')}</span><b>{timeLeft(a.endsAt, lang)}</b></p>
      </div>
      <BotBuy code="" start={`lot_${lot.id}`} text={t('lotBid')} />
      <p className="muted small">{t('lotRules')}</p>
      <Section title={t('lotHistory')} icon="orders">
        <LoadState of={bids} isEmpty={(bids.data ?? []).length === 0} empty={t('lotNoBids')} />
        <ul className="lot-bids">{(bids.data ?? []).slice(0, 8).map((b, i) => <li key={`${b.at}${i}`} className={b.status === 'leading' || b.status === 'won' ? 'top' : ''}><span>@{b.nick ?? '—'}</span><b><Icon name="star" />{fmt(b.stars)}</b></li>)}</ul>
      </Section>
    </>
  );
}

function Requests({ lot }: { readonly lot: LotRow }): React.JSX.Element {
  const t = useT();
  const need = useNeed();
  const profile = useApp((s) => s.profile);
  const isMine = useApp((s) => s.lotRequests.has(lot.id));
  const hasHouse = (profile?.plots ?? []).some((p) => p.status === 'owned');
  const { isBusy, run } = useAction();
  const toggle = (): void => {
    if (!profile) { openAuth(); return; }
    void run(async () => { await rpc('my_lot_request', { p_lot: lot.id, p_on: !isMine }); await refreshLots(); }, t(isMine ? 'lotWantOff' : 'lotWantOk'));
  };
  const share = Math.min(1, lot.requests / Math.max(1, need));
  return (
    <>
      <p className="row between"><span>{t('lotRequests')}</span><b>{fmt(lot.requests)}/{fmt(need)}</b></p>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={need} aria-valuenow={lot.requests}><i style={{ width: `${Math.round(share * 100)}%` }} /></div>
      <p className="muted small">{t('lotHow')}</p>
      {profile && !hasHouse ? <p className="muted">{t('lotNeedHouse')}</p>
        : <button type="button" className={`btn block ${isMine ? 'soft' : 'gold'}`} disabled={isBusy} onClick={toggle}>{t(isMine ? 'lotUnwant' : 'lotWant')}</button>}
    </>
  );
}

/** Bino oynasining auksion bo'limi (bino sotuvda yoki egali bo'lsa). */
export function LotSection({ id }: IdProps): React.JSX.Element | null {
  const t = useT();
  const lot = useApp((s) => s.lots.get(id));
  if (!lot) return null;
  if (lot.owner) return <Owned lot={lot} />;
  return (
    <Section title={t('lotSale')} icon="star">
      {isLive(lot.auction) ? <Auction lot={lot} /> : <Requests lot={lot} />}
    </Section>
  );
}

/** Mahalla markazidagi binolar nomi (sotuvda bo'lmasa ham). */
const PART_NAMES: Readonly<Record<string, readonly [string, string]>> = { maktab: ['Maktab', 'Школа'], kafe: ['Kafe', 'Кафе'], shop: ['Do‘kon', 'Магазин'] };
/** Mahalla markazidagi bino (maktab, kafe, do'kon) va `?bino=` havolasi. */
export function LotPanel({ id }: IdProps): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const lot = useApp((s) => s.lots.get(id));
  const part = PART_NAMES[/^M\d+_(\w+)$/.exec(id)?.[1] ?? ''];
  const title = lot ? lotName(lot, lang) : part ? part[lang === 'ru' ? 1 : 0] : t('lotBuilding');
  return (
    <Sheet title={title} variant="half" extra={!lot && <span className="tag">{t('notForSale')}</span>}>
      {lot ? <LotSection id={id} /> : <p className="muted">{t('lotNotSale')}</p>}
    </Sheet>
  );
}
