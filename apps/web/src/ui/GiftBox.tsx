/** 51-qadam: "Sovg'alar" qutisi — admin sovg'alari ro'yxati va hali qo'yilmagan sovg'a bezaklar (mavjud bezash rejimiga olib boradi). */
import { useT } from '../app/i18n.ts';
import { openPanel, useApp } from '../app/store.ts';
import { boxDecor } from '../logic/gifts.ts';
import { Icon } from './icons.tsx';
import { DecorImage, Section } from './kit.tsx';

const PALMA_PREFIX = 'vb_';

export function GiftBox(): React.JSX.Element | null {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const gifts = useApp((s) => s.gifts);
  const profile = useApp((s) => s.profile);
  const catalog = useApp((s) => s.catalog);
  const villas = useApp((s) => s.palmaVillas);
  const plotById = useApp((s) => s.plotById);
  if (!profile || !gifts || gifts.length === 0) return null;
  const plots = profile.plots.filter((p) => p.status === 'owned');
  const placed = (id: string): number => plots.reduce((n, p) => n + Object.values(p.places).filter((d) => d === id).length, 0)
    + [...villas.values()].filter((v) => v.isMine).reduce((n, v) => n + Object.values(v.places).filter((d) => d === id).length, 0);
  const items = boxDecor(gifts, profile.decor, placed);
  const myVilla = [...villas.values()].find((v) => v.isMine);
  const target = (id: string): (() => void) | null => {
    if (id.startsWith(PALMA_PREFIX)) return myVilla ? () => openPanel({ kind: 'palma', id: myVilla.plot }) : null;
    const yard = plots.find((p) => plotById.get(p.plot)?.type !== 'kvartira');
    return yard ? () => openPanel({ kind: 'yard', id: yard.plot }) : null;
  };
  return (
    <Section title={t('giftBox')} icon="gift">
      {items.length > 0 && <p className="muted small">{t('giftBoxHint')}</p>}
      <ul className="gift-box">
        {items.map(({ id, free }) => {
          const row = catalog.find((c) => c.id === id);
          const go = target(id);
          return (
            <li key={id} className="row between">
              <DecorImage model={row?.model ?? id} /><span className="grow">{row?.[lang] ?? id} <span className="muted">×{free}</span></span>
              {go ? <button type="button" className="btn small gold" onClick={go}><Icon name="plus" />{t('giftPlace')}</button> : <span className="muted small">{t('giftNoHouse')}</span>}
            </li>
          );
        })}
      </ul>
      <ul className="gift-list">
        {gifts.map((g) => <li key={g.id}><Icon name="gift" /><b>{g[lang]}</b>{g.message && <span className="muted"> «{g.message}»</span>}<small className="muted"> · {new Date(g.at).toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'uz-UZ')}</small></li>)}
      </ul>
    </Section>
  );
}
