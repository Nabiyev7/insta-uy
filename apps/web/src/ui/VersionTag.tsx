/** 38-qadam: burchakda versiya — faqat admin (egasi) ko'radi; lokalda doim, rejim va API versiyasi bilan.
 *  38b: lokalda rejim tugmalari ("Hammasi ochiq" / "Serverdek") DOIM — kirgan-kirmaganidan qat'i nazar, har qanday oyna ustida.
 *  Rejim almashsa (shu yerda yoki admin panelda) sayt o'zi yangilanadi. Ishlab chiqarishda bu tarmoqlar yo'q (`DEV` = false). */
import { lazy, Suspense, useEffect } from 'react';
import { useApp } from '../app/store.ts';
import { APP_VERSION, loadLocalInfo, useLocalInfo } from '../app/version.ts';
import { isOwnerAdmin } from '../logic/admin.ts';

const LocalModeButtons = import.meta.env.DEV ? lazy(() => import('./LocalModeButtons.tsx')) : null;
/** Admin panel ham rejimni almashtirishi mumkin — sayt shu oraliqda tekshiradi (faqat lokal). */
const POLL_MS = 4000;

export function VersionTag(): React.JSX.Element | null {
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  const local = useLocalInfo();
  useEffect(() => {
    void loadLocalInfo();
    if (!import.meta.env.DEV) return undefined;
    const id = setInterval(() => { void loadLocalInfo(); }, POLL_MS);
    return () => clearInterval(id);
  }, []);
  if (!import.meta.env.DEV && !isAdmin) return null;
  const isSame = !local || local.api === APP_VERSION;
  return (
    <div className="version-tag" data-testid="version">
      <span title={isSame ? 'Sayt va API bir xil versiyada' : `API: ${local?.api ?? '?'}`}>{APP_VERSION}{isSame ? '' : ' ≠ API'}</span>
      {LocalModeButtons && local && <Suspense fallback={null}><LocalModeButtons mode={local.mode} /></Suspense>}
    </div>
  );
}
