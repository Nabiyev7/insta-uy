/** Menyu, sozlamalar, yordam va qoidalar. */
import type { Lang } from '../../../../packages/shared/src/index.ts';
import { rpc, signOut } from '../app/api.ts';
import { startAudio, stopAudio } from '../app/audio.ts';
import { useT, type Key } from '../app/i18n.ts';
import { getApp, openPanel, openRoot, setApp, setting, useApp, write } from '../app/store.ts';
import { Icon, type IconName } from './icons.tsx';
import { RowLink, Section, Seg, Sheet, useAction } from './kit.tsx';
import { FAQ, PRIVACY, RULES, type Doc } from './legal.ts';
import { fillHelp } from '../logic/helpText.ts';
import { TIER_COINS } from '../../../../packages/shared/src/index.ts';

/** Kanal nomi sozlamada bo'sh bo'lsa shu (egasi bergan). */
const CHANNEL = 'citylanduz';
const telegramUrl = (name: string): string => `https://t.me/${encodeURIComponent(name)}`;
const hideScreen = (): void => {
  openRoot(null);
  setApp({ isClean: true });
};

const LANGS = [['uz', "O'zbekcha"], ['ru', 'Русский']] as const;
/** Sayt tili = bot tili (profilda bitta maydon). */
const pickLang = (v: Lang): void => {
  write('lang', v);
  document.documentElement.lang = v;
  setApp({ lang: v });
  if (getApp().profile) void rpc('my_lang', { p_lang: v }).catch(() => undefined);
};

type MenuKind = 'city' | 'gazette' | 'avatar' | 'cars' | 'coins' | 'gifts' | 'settings' | 'help' | 'rules';
const MENU: readonly (readonly [Key, readonly (readonly [MenuKind, IconName, Key])[]])[] = [
  ['mCity', [['city', 'bank', 'cityWorks']]],
  ['mMe', [['cars', 'drive', 'myCars'], ['coins', 'coin', 'coins'], ['gifts', 'gift', 'giftsTitle']]],
  // 23-qadam: "Qoidalar" va "Maxfiylik" — bitta band (ichida ikki bo'lim).
  ['mMore', [['settings', 'settings', 'settings'], ['help', 'help', 'help'], ['rules', 'rules', 'rulesPrivacy']]],
];
export function MenuPanel(): React.JSX.Element {
  const t = useT();
  const isGuest = useApp((s) => s.profile === null);
  const { isBusy, run } = useAction();
  const channel = setting('telegram_channel', '') || CHANNEL;
  return (
    <Sheet title={t('menu')}>
      {MENU.map(([group, items]) => (
        <Section key={group} title={t(group)}>
          <div className="menu-list">
            {items.map(([kind, icon, key]) => <RowLink key={kind} icon={icon} text={t(key)} onClick={() => openPanel({ kind })} />)}
            {group === 'mCity' && <a className="row-link" href={telegramUrl(channel)} target="_blank" rel="noopener noreferrer"><Icon name="telegram" /><span className="grow">{t('chan')}<small className="muted"> @{channel}</small></span><Icon name="next" className="chev" /></a>}
            {group === 'mMore' && <RowLink icon="eyeOff" text={t('hideUi')} onClick={hideScreen} />}
          </div>
        </Section>
      ))}
      {!isGuest && <RowLink icon="logout" text={t('logout')} isDanger isDisabled={isBusy} onClick={() => void run(async () => { await signOut(); openRoot(null); })} />}
    </Sheet>
  );
}

/** Sozlamalarda faqat Til va Ovoz (sifat — doim "Avto", interfeys — doim to'q). */
export function SettingsPanel(): React.JSX.Element {
  const t = useT();
  const { lang, isSound } = useApp();
  const setSound = (v: 'on' | 'off'): void => {
    write('sound', v === 'on' ? '1' : '0');
    setApp({ isSound: v === 'on' });
    if (v === 'on') startAudio();
    else stopAudio();
  };
  return (
    <Sheet title={t('settings')}>
      <Section title={t('language')}><Seg label={t('language')} value={lang} onPick={pickLang} options={LANGS} /></Section>
      <Section title={t('sound')}><Seg<'on' | 'off'> label={t('sound')} value={isSound ? 'on' : 'off'} onPick={setSound} options={[['on', t('on')], ['off', t('off')]]} /></Section>
    </Sheet>
  );
}

type Points = readonly (readonly [string, readonly string[]])[];
function DocPanel({ title, doc, children }: { readonly title: string; readonly doc: Doc | Points; readonly children?: React.ReactNode }): React.JSX.Element {
  const lang = useApp((s) => s.lang);
  const items: Points = Array.isArray(doc) ? doc : (doc as Doc)[lang];
  return (
    <Sheet title={title}>
      <div className="prose">{items.map(([head, points]) => <section key={head}><h3>{head}</h3><ul>{points.map((p) => <li key={p}>{p}</li>)}</ul></section>)}</div>
      {children}
    </Sheet>
  );
}
export function HelpPanel(): React.JSX.Element {
  const t = useT();
  const bot = setting('telegram_bot', '');
  const channel = setting('telegram_channel', '') || CHANNEL;
  const lang = useApp((s) => s.lang);
  const coins = setting<{ tier?: Readonly<Record<string, number>>; referral?: number }>('coins', {});
  const doc = fillHelp(FAQ, lang, coins.tier ?? TIER_COINS, coins.referral ?? 500);
  return <DocPanel title={t('help')} doc={doc}>{bot && <a className="btn" href={`${telegramUrl(bot)}?start=yordam`} target="_blank" rel="noopener noreferrer"><Icon name="telegram" />{t('askAdmin')}</a>}<a className="btn soft" href={telegramUrl(channel)} target="_blank" rel="noopener noreferrer"><Icon name="ads" />@{channel}</a></DocPanel>;
}
/** Qoidalar va maxfiylik — bitta oyna, ikki bo'lim. */
export function RulesPanel(): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  return <DocPanel title={t('rulesPrivacy')} doc={[...RULES[lang], ...PRIVACY[lang].map(([h, p]) => [`${t('privacy')}: ${h}`, p] as const)]} />;
}
export function PrivacyPanel(): React.JSX.Element {
  return <DocPanel title={useT()('privacy')} doc={PRIVACY} />;
}
