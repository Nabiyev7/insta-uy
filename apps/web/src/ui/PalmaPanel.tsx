/** 37-qadam: Palma orol villa uchastkasi — hozircha yopiq ("Tez kunda"), sotib olish/bron yo'q.
 *  38-qadam: lokal "Hammasi ochiq" rejimida yopiq emas — soxta aholi egasi (bo'lsa) ko'rinadi. Ishlab chiqarishda o'zgarish yo'q. */
import { useT } from '../app/i18n.ts';
import { useLocalInfo } from '../app/version.ts';
import { Icon } from './icons.tsx';
import { Sheet } from './kit.tsx';

export function PalmaPanel({ id }: { readonly id: string }): React.JSX.Element {
  const t = useT();
  const local = useLocalInfo();
  if (import.meta.env.DEV && local?.mode === 'ochiq') {
    const owner = local.palma[id];
    return (
      <Sheet title={t('palma')} variant="half" extra={<span className="tag">Lokal: ochiq</span>}>
        <p className="palma-soon"><Icon name="star" /> <b>{owner ? `@${owner}` : 'Bo‘sh villa'}</b></p>
        <p className="muted">{t('palmaPlot')} {id} · {t('palmaSize')}</p>
        <p className="muted">Faqat lokalda ("Hammasi ochiq" rejimi). Haqiqiy saytda bu villa hali yopiq.</p>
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
