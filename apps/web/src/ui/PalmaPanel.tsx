/** 37-qadam: Palma orol villa uchastkasi — hozircha yopiq ("Tez kunda"), sotib olish/bron yo'q. */
import { useT } from '../app/i18n.ts';
import { Icon } from './icons.tsx';
import { Sheet } from './kit.tsx';

export function PalmaPanel({ id }: { readonly id: string }): React.JSX.Element {
  const t = useT();
  return (
    <Sheet title={t('palma')} variant="half" extra={<span className="tag">{t('soon')}</span>}>
      <p className="palma-soon"><Icon name="star" /> <b>{t('palmaSoon')}</b></p>
      <p className="muted">{t('palmaPlot')} {id} · {t('palmaSize')}</p>
      <p className="muted">{t('palmaSoonHint')}</p>
    </Sheet>
  );
}
