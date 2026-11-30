/** Reyting oynasi (22-qadam B): "Haftaning hovlisi" kartasi, 3 tab (Mashhur · Hashamatli · Taklif), top-3 shohsupa, 4–20-o'rinlar, pastda "Siz". */
import { useState } from 'react';
import { goToPlot } from '../app/actions.ts';
import { rpc } from '../app/api.ts';
import { fmt, useT, type Key } from '../app/i18n.ts';
import { read, setting, useApp, write } from '../app/store.ts';
import { listOf } from '../logic/safe.ts';
import { RANK_LIMIT, isInList, parseTab, podiumOrder, rankFooter, type MyRank, type RankTab } from '../logic/rank.ts';
import { Icon, type IconName } from './icons.tsx';
import { LoadState, Sheet, useLoad } from './kit.tsx';

interface RankRow { readonly plot: string | null; readonly nick: string; readonly tier: number | null; readonly value: number }
interface Rankings {
  readonly popular?: readonly { readonly plot: string; readonly instagram: string; readonly tier: number; readonly hearts: number }[];
  readonly houses?: readonly { readonly plot: string; readonly instagram: string; readonly tier: number; readonly decor: number }[];
  readonly inviters?: readonly { readonly nick: string; readonly n: number; readonly plot: string | null; readonly tier: number | null }[];
}
interface YardWinner { readonly plot: string; readonly instagram: string }
interface Yards { readonly winner?: YardWinner | null }

const TAB_ICON: Readonly<Record<RankTab, IconName>> = { popular: 'heart', houses: 'diamond', inviters: 'users' };
const TAB_TEXT: Readonly<Record<RankTab, Key>> = { popular: 'rankTabPopular', houses: 'rankTabLux', inviters: 'rankTabInvite' };

/** Tab bo'yicha bir xil qator shakli. */
const rowsOf = (data: Rankings | null, tab: RankTab): readonly RankRow[] => {
  if (tab === 'popular') return listOf<NonNullable<Rankings['popular']>[number]>(data?.popular).map((h) => ({ plot: h.plot, nick: h.instagram, tier: h.tier, value: h.hearts }));
  if (tab === 'houses') return listOf<NonNullable<Rankings['houses']>[number]>(data?.houses).map((h) => ({ plot: h.plot, nick: h.instagram, tier: h.tier, value: h.decor }));
  return listOf<NonNullable<Rankings['inviters']>[number]>(data?.inviters).map((h) => ({ plot: h.plot, nick: h.nick, tier: h.tier, value: h.n }));
};

function Metric({ tab, value }: { readonly tab: RankTab; readonly value: number }): React.JSX.Element {
  return <span className="rank-metric"><Icon name={TAB_ICON[tab]} />{fmt(value)}</span>;
}

function Nick({ row }: { readonly row: RankRow }): React.JSX.Element {
  const text = `@${row.nick}`;
  return row.plot ? <button type="button" className="plain rank-nick" onClick={() => goToPlot(row.plot ?? '')}>{text}</button> : <span className="rank-nick">{text}</span>;
}

function YardCard(): React.JSX.Element {
  const t = useT();
  const yards = useLoad(() => rpc<Yards>('api_yards'), 'yards');
  const prize = setting<{ yardWinner?: number }>('coins', {}).yardWinner ?? 0;
  const winner = yards.data?.winner;
  return (
    <div className="rank-yard">
      <span className="rank-yard-icon"><Icon name="crown" /></span>
      <div className="grow">
        <small>{t('yardWeek')}</small>
        {winner ? <button type="button" className="plain rank-nick" onClick={() => goToPlot(winner.plot)}>{`@${winner.instagram}`}</button> : <b>{t('yardFirst')}</b>}
        <p className="muted">{t('yardEvery').replace('{n}', fmt(prize))}</p>
      </div>
    </div>
  );
}

function Footer({ me, tab }: { readonly me: MyRank | null; readonly tab: RankTab }): React.JSX.Element | null {
  const t = useT();
  const f = rankFooter(me, tab);
  if (f.kind === 'none') return null;
  if (f.kind === 'noHouse') return <p className="rank-me">{t('rankNoHouse')}</p>;
  if (f.kind === 'hidden') return <p className="rank-me">{t('rankHidden')}</p>;
  if (f.kind === 'firstInvite') return <p className="rank-me">{t('rankFirstInvite').replace('{n}', fmt(setting<{ referral?: number }>('coins', {}).referral ?? 0))}</p>;
  return (
    <p className="rank-me">
      <b>{f.place === null ? '—' : fmt(f.place)}</b><span className="grow">{t('rankYou')} · @{me?.nick ?? ''}</span>
      {f.need !== null && <small className="muted">{t(f.place === null ? 'rankNeedEnter' : 'rankNeed').replace('{n}', fmt(f.need)).replace('{place}', fmt(RANK_LIMIT))}<Icon name={TAB_ICON[tab]} /></small>}
    </p>
  );
}

export function RankPanel(): React.JSX.Element {
  const t = useT();
  const isSigned = useApp((s) => s.profile !== null);
  const [tab, setTab] = useState<RankTab>(() => parseTab(read('rankTab')));
  const loaded = useLoad(() => rpc<Rankings>('api_rankings'), 'rank');
  const mine = useLoad(() => (isSigned ? rpc<MyRank>('my_rank') : Promise.resolve(null)), `myrank:${isSigned}`);
  const me = mine.data;
  const rows = rowsOf(loaded.data, tab);
  const pick = (next: RankTab): void => { setTab(next); write('rankTab', next); };
  const isMe = (row: RankRow): boolean => Boolean(me?.nick) && row.nick === me?.nick && isInList(me?.[tab], tab);
  const empty: Key = tab === 'popular' ? 'rankEmptyPopular' : tab === 'inviters' ? 'rankEmptyInvite' : 'listEmpty';
  return (
    <Sheet title={t('rank')} footer={rankFooter(me, tab).kind === 'none' ? undefined : <Footer me={me} tab={tab} />}>
      <YardCard />
      <div className="seg rank-tabs" role="tablist" aria-label={t('rank')}>
        {(['popular', 'houses', 'inviters'] as const).map((k) => <button type="button" role="tab" key={k} aria-pressed={k === tab} aria-selected={k === tab} onClick={() => pick(k)}><Icon name={TAB_ICON[k]} />{t(TAB_TEXT[k])}</button>)}
      </div>
      <LoadState of={loaded} />
      {loaded.data && rows.length === 0 && <p className="state muted">{t(empty).replace('{n}', fmt(setting<{ referral?: number }>('coins', {}).referral ?? 0))}</p>}
      {rows.length > 0 && (
        <div className="podium">
          {podiumOrder(rows.slice(0, 3)).map(({ item, place }) => (
            <div key={`${place}${item.nick}`} className={`podium-col p${place} ${isMe(item) ? 'me' : ''}`}>
              <span className="podium-medal">{place}</span>
              <Nick row={item} />
              <Metric tab={tab} value={item.value} />
              <span className="podium-step">{place}</span>
            </div>
          ))}
        </div>
      )}
      {rows.length > 3 && <ol className="rank-list">
        {rows.slice(3, RANK_LIMIT).map((row, i) => (
          <li key={`${i}${row.nick}`} className={isMe(row) ? 'me' : ''}>
            <span className="n">{i + 4}</span>
            <Nick row={row} />
            {row.tier !== null && <span className="tag lvl">L{row.tier}</span>}
            <Metric tab={tab} value={row.value} />
          </li>
        ))}
      </ol>}
    </Sheet>
  );
}
