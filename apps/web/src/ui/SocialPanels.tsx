import { openCoinShop } from './ShopPanel.tsx';
import { useState } from 'react';
import { BUZZ, buzz, goToPlot } from '../app/actions.ts';
import { post, rpc } from '../app/api.ts';
import { fmt, useT, type Key } from '../app/i18n.ts';
import { player } from '../app/runtime.ts';
import { addSalutes, getApp, openAuth, refreshBoot, refreshProfile, setApp, setting, toast, useApp } from '../app/store.ts';
import { Icon } from './icons.tsx';
import { BotBuy } from './BotBuy.tsx';
import { LoadState, Section, Sheet, useAction, useLoad } from './kit.tsx';
import { listOf } from '../logic/safe.ts';
import { repeatMinutes } from '../logic/salute.ts';

const useDistrictName = (): ((id: number) => string) => {
  const boot = useApp((s) => s.boot);
  const lang = useApp((s) => s.lang);
  return (id) => { const d = boot?.districts.find((x) => x.id === id); return d ? (lang === 'uz' ? d.name_uz : d.name_ru) : String(id); };
};


interface Treasure { readonly state: 'hunt' | 'found' | 'done' | 'empty'; readonly district?: number; readonly heat?: 'hot' | 'warm' | 'cold' }
interface CoinRules {
  readonly founder: number; readonly daily: number; readonly streakBonus: number; readonly channel: number; readonly referral: number;
  readonly yardWinner: number; readonly treasure: number; readonly treasurePerDay: number; readonly sendDay: number; readonly receiveDay: number;
}
/** Sozlama kelmasa (TANGA-NARXLAR.md). */
const RULES: CoinRules = { founder: 1000, daily: 100, streakBonus: 300, channel: 300, referral: 500, yardWinner: 2000, treasure: 50, treasurePerDay: 3, sendDay: 500, receiveDay: 1000 };
const CHANNEL = 'citylanduz';


function ChannelBonus({ gain }: { readonly gain: number }): React.JSX.Element {
  const t = useT();
  const isPaid = useApp((s) => s.profile?.channel_paid ?? false);
  const { isBusy, run } = useAction();
  const channel = setting('telegram_channel', '').replace(/^@/, '') || CHANNEL;
  if (isPaid) return <p className="muted"><Icon name="check" /> {t('channelDone')}</p>;
  const check = (): void => { void run(async () => { await post('/coins/channel', {}, true); buzz(BUZZ.coin); await refreshProfile(); toast(`+${gain}`); }); };
  return (
    <div className="row channel-bonus">
      <a className="btn soft grow" href={`https://t.me/${channel}`} target="_blank" rel="noopener noreferrer"><Icon name="telegram" />{t('channelJoin')} · +{gain}</a>
      <button type="button" className="btn small" disabled={isBusy} onClick={check}>{t('channelCheck')}</button>
    </div>
  );
}

interface PremiumSettings { readonly salute?: { readonly uzs: number; readonly coins: number } }

function Salute({ rules }: { readonly rules: CoinRules }): React.JSX.Element {
  const t = useT();
  const premium = setting<PremiumSettings>('premium', {}).salute ?? { uzs: 10000, coins: 1000 };
  const { isBusy, run } = useAction();
  // 47-qadam: matn so'ralmaydi — o'z uyi (yoki minora) ustida otashin va uchqunli nik; darhol boshlanadi.
  const byCoins = (): void => {
    void run(async () => {
      const r = await rpc<{ readonly salute?: unknown }>('my_salute_coins', {});
      if (r?.salute) addSalutes([r.salute]);
      await refreshProfile();
    }, t('saluteSent'));
  };
  return (
    <Section title={t('salute')} icon="star">
      <p className="muted">{t('saluteHint').replace('{n}', fmt(repeatMinutes(setting<unknown>('salute_repeat_min', 10))))}</p>
      <div className="row">
        {rules.daily > 0 && <button type="button" className="btn" disabled={isBusy} onClick={byCoins}><Icon name="coin" />{fmt(premium.coins)}</button>}
        <BotBuy code="salute" />
      </div>
    </Section>
  );
}

export function CoinsPanel(): React.JSX.Element {
  const t = useT();
  const name = useDistrictName();
  const profile = useApp((s) => s.profile);
  const { isBusy, run } = useAction();
  const isWalking = useApp((s) => s.mode !== 'city');
  const rules: CoinRules = { ...RULES, ...setting<Partial<CoinRules>>('coins', {}) };
  if (!profile) return <Sheet title={t('coins')}><button type="button" className="btn" onClick={() => openAuth()}>{t('login')}</button></Sheet>;
  const dig = (): void => {
    void run(async () => {
      const r = await rpc<Treasure>('my_treasure', { p_x: Math.round(player.x * 10) / 10, p_z: Math.round(player.z * 10) / 10 });
      if (r.state === 'hunt') toast(r.heat === 'cold' ? `${t('heat_cold')} ${name(r.district ?? 0)}` : t(`heat_${r.heat ?? 'cold'}`));
      else toast(t(`tr_${r.state}`));
      if (r.state !== 'found') return;
      buzz(BUZZ.coin);
      setApp({ treasure: rules.treasure });
      await refreshProfile();
    });
  };
  const daily = (): void => { void run(async () => { const r = await rpc<{ gain: number }>('my_daily'); buzz(BUZZ.coin); await refreshProfile(); toast(`+${r.gain}`); }); };
  // Xazina ovi vaqtincha o'chiq (treasure_enabled) — bo'lim ham, "qanday topiladi" qatori ham yo'q.
  const hasTreasure = setting('treasure_enabled', false);
  const earn: readonly (readonly [Key, number])[] = [['r_founder', rules.founder], ['r_daily', rules.daily], ['r_streak', rules.streakBonus], ['r_channel', rules.channel], ['r_referral', rules.referral], ['r_yard', rules.yardWinner], ...(hasTreasure ? [['r_treasure', rules.treasure] as const] : [])];
  const isTreasureDone = profile.treasures_today >= rules.treasurePerDay;
  // 23-qadam: bajarilgan/tugagan bandlar belgilanadi (kulrang, belgi bilan).
  const founders = getApp().boot?.founders;
  const doneOf = (key: Key): Key | null => {
    if (key === 'r_founder') return profile.badges.includes('asoschi') ? 'gotIt' : founders && founders.taken >= founders.limit ? 'endedIt' : null;
    if (key === 'r_channel') return profile.channel_paid ? 'gotIt' : null;
    return null;
  };
  return (
    <Sheet title={t('coins')}>
      <p className="big-coins"><Icon name="coin" />{fmt(profile.coins)}</p>
      <button type="button" className="btn gold" disabled={isBusy || profile.daily_done} onClick={daily}><Icon name="gift" />{profile.daily_done ? t('dailyDone') : `${t('daily')} · ${profile.daily_next}-${t('dayRow')}`}</button>
      <ChannelBonus gain={rules.channel} />
      {hasTreasure &&       <Section title={t('treasure')}>
        <button type="button" className="btn" disabled={isBusy || !isWalking || isTreasureDone} onClick={dig}><Icon name="dig" />{t('treasureCheck')}</button>
        <p className="muted">{t('treasureLeft')}: {fmt(profile.treasures_today)} / {fmt(rules.treasurePerDay)}{isWalking ? '' : ` · ${t('walkFirst')}`}</p>
      </Section>}
      <Section title={t('earn')}>
        <ul className="list earn">{earn.map(([key, n]) => { const done = doneOf(key); return <li key={key} className={done ? 'done' : ''}><span className="grow">{done && <Icon name="check" />}{t(key)}</span>{done ? <span className="tag">{t(done)}</span> : <span className="tag gold">+{fmt(n)}</span>}</li>; })}</ul>
      </Section>
      <button type="button" className="btn block buy-coins" onClick={() => openCoinShop()}><Icon name="coin" />{t('buyCoins')}</button>
      <Salute rules={rules} />
    </Sheet>
  );
}

interface Election { readonly id: number; readonly kind: 'hokim' | 'rais'; readonly district: number | null; readonly ends: string; readonly mine: string | null; readonly candidates: readonly { readonly id: string; readonly nick: string; readonly slogan: string; readonly votes: number }[] }
function ElectionCard({ e, onChange }: { readonly e: Election; readonly onChange: () => void }): React.JSX.Element {
  const t = useT();
  const name = useDistrictName();
  const { isBusy, run } = useAction();
  const [slogan, setSlogan] = useState('');
  return (
    <details className="section">
      <summary><b>{t(e.kind)}</b>{e.district ? ` — ${name(e.district)}` : ''} · {new Date(e.ends).toLocaleDateString('ru-RU')} {t('until')}</summary>
      <ul className="list">{listOf<Election['candidates'][number]>(e.candidates).map((c) => (
        <li key={c.id}><span className="grow"><b>{c.nick}</b><br /><span className="muted">{c.slogan}</span></span><span className="muted">{fmt(c.votes)} {t('votes')}</span>
          {e.mine === c.id ? <span className="tag">{t('voted')}</span> : <button type="button" className="btn small soft" disabled={isBusy} onClick={() => run(async () => { await rpc('my_vote', { p_election: e.id, p_candidate: c.id }); onChange(); }, t('saved'))}>{t('vote')}</button>}
        </li>))}</ul>
      <form className="row" onSubmit={(ev) => { ev.preventDefault(); void run(async () => { await rpc('my_run', { p_election: e.id, p_slogan: slogan }); onChange(); }, t('saved')); }}>
        <input className="input grow" value={slogan} onChange={(ev) => setSlogan(ev.target.value)} maxLength={60} placeholder={t('slogan')} aria-label={t('slogan')} required />
        <button type="submit" className="btn small" disabled={isBusy}>{t('run')}</button>
      </form>
    </details>
  );
}

export function CityPanel(): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const boot = useApp((s) => s.boot);
  const { isBusy, run } = useAction();
  const loaded = useLoad(() => rpc<readonly Election[]>('api_elections'), 'elections');
  const { data, reload } = loaded;
  const isGuest = useApp((s) => s.profile === null);
  const topsLoaded = useLoad(() => rpc<readonly { readonly id: number; readonly top: readonly { readonly nick: string; readonly total: number }[] }[]>('api_projects'), `top:${boot?.projects.map((p) => p.raised).join(',') ?? ''}`);
  const tops = topsLoaded.data ? Object.fromEntries(topsLoaded.data.map((p) => [p.id, p.top])) : null;
  return (
    <Sheet title={t('cityWorks')}>
      <Section title={t('projects')}>
        <p className="muted">{t('projHow')}</p>
        {boot?.projects.length === 0 && <p className="muted">{t('listEmpty')}</p>}
        {listOf<NonNullable<typeof boot>['projects'][number]>(boot?.projects).map((p) => (
          <div key={p.id} className="field">
            <div className="row between"><b>{lang === 'uz' ? p.uz : p.ru}</b><span className="muted">{fmt(p.raised)} / {fmt(p.goal)}</span></div>
            <div className="bar"><i style={{ width: `${Math.min(100, (p.raised / p.goal) * 100)}%` }} /></div>
            {(tops?.[p.id]?.length ?? 0) > 0 && <p className="muted">{t('projTop')}: {tops?.[p.id]?.map((x) => `${x.nick} (${fmt(x.total)})`).join(', ')}</p>}
            {p.status === 'done' ? <span className="tag free">{t('projDone')}</span> : <div className="row">{[10, 50, 200].map((n) => <button type="button" key={n} className="btn small soft" disabled={isBusy} onClick={() => (isGuest ? openAuth() : void run(async () => { await rpc('my_contribute', { p_project: p.id, p_amount: n }); await Promise.all([refreshBoot(), refreshProfile()]); }, t('saved')))}><Icon name="coin" />+{fmt(n)}</button>)}</div>}
          </div>
        ))}
        {boot?.hero && <p className="with-icon"><Icon name="rank" />{boot.hero.nick} — {fmt(boot.hero.total)}</p>}
      </Section>
      {/* Saylov bo'lmasa — bo'lim umuman ko'rinmaydi (25-qadam). */}
      {(data?.length ?? 0) > 0 && <Section title={t('elections')}>
        {data?.map((e) => <ElectionCard key={e.id} e={e} onChange={reload} />)}
      </Section>}
    </Sheet>
  );
}

interface Issue { readonly week: string; readonly content: { readonly new_count: number; readonly new: readonly string[]; readonly top: { readonly plot: string; readonly instagram: string } | null; readonly streets: readonly string[]; readonly total: number } }
export function GazettePanel(): React.JSX.Element {
  const t = useT();
  const loaded = useLoad(() => rpc<readonly Issue[]>('api_gazette'), 'gazette');
  const { data } = loaded;
  return (
    <Sheet title={t('gazette')}>
      <LoadState of={loaded} isEmpty={data?.length === 0} />
      {data?.map(({ week, content: c }) => (
        <Section key={week} title={new Date(week).toLocaleDateString('ru-RU')}>
          <p><b>{t('gNew')}:</b> {fmt(c.new_count)} — {listOf<string>(c.new).map((nick) => `@${nick}`).join(', ')}</p>
          {c.top && <p><b>{t('gTop')}:</b> <button type="button" className="link" onClick={() => c.top && goToPlot(c.top.plot)}>@{c.top.instagram}</button></p>}
          {c.streets.length > 0 && <p><b>{t('gStreets')}:</b> {c.streets.join(', ')}</p>}
          <p className="muted">{t('gTotal')}: {fmt(c.total)}</p>
        </Section>
      ))}
    </Sheet>
  );
}
