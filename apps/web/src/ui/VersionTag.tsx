/** 38-qadam: burchakda versiya — faqat admin (egasi) ko'radi; lokalda doim, rejim va API versiyasi bilan. */
import { useEffect } from 'react';
import { useApp } from '../app/store.ts';
import { post } from '../app/api.ts';
import { APP_VERSION, loadLocalInfo, useLocalInfo } from '../app/version.ts';
import { isOwnerAdmin } from '../logic/admin.ts';

const MODE_TEXT = { ochiq: 'Hammasi ochiq', serverdek: 'Serverdek' } as const;

export function VersionTag(): React.JSX.Element | null {
  const isAdmin = useApp((s) => isOwnerAdmin(s.profile));
  const hasProfile = useApp((s) => s.profile !== null);
  const local = useLocalInfo();
  useEffect(() => { void loadLocalInfo(); }, []);
  if (!import.meta.env.DEV && !isAdmin) return null;
  const isSame = !local || local.api === APP_VERSION;
  const adminLogin = (): void => { void post<{ token: string }>('/dev/admin', {}).then(({ token }) => location.assign(`${location.pathname}?kirish=${token}`)); };
  return (
    <div className="version-tag" data-testid="version">
      <span title={isSame ? 'Sayt va API bir xil versiyada' : `API: ${local?.api ?? '?'}`}>{APP_VERSION}{isSame ? '' : ' ≠ API'}</span>
      {local && <span className={`mode ${local.mode}`}>{MODE_TEXT[local.mode]}</span>}
      {local?.mode === 'ochiq' && !hasProfile && <button type="button" onClick={adminLogin}>Admin</button>}
    </div>
  );
}
