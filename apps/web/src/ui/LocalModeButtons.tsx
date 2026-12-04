/** 38b: FAQAT lokal — saytdagi burchakda rejim tugmalari va tezkor "Admin" kirishi. Rejim o'zgarganda sayt yangi holatni oladi. */
import { useEffect, useRef, useState } from 'react';
import { post } from '../app/api.ts';
import { syncLocalState, switchLocalMode } from '../app/localMode.ts';
import { toast, useApp } from '../app/store.ts';
import type { LocalMode } from '../app/version.ts';

const MODES: readonly (readonly [LocalMode, string])[] = [['ochiq', 'Hammasi ochiq'], ['serverdek', 'Serverdek']];

export default function LocalModeButtons({ mode }: { readonly mode: LocalMode }): React.JSX.Element {
  const hasProfile = useApp((s) => s.profile !== null);
  const [isBusy, setBusy] = useState(false);
  const last = useRef(mode);
  // Rejim o'zgardi (shu tugma yoki admin panel) — sozlama, katalog, profil va uylar qayta olinadi.
  useEffect(() => {
    if (last.current === mode) return;
    last.current = mode;
    void syncLocalState().catch(() => toast('Lokal holatni yangilab bo‘lmadi', true));
  }, [mode]);
  const choose = (next: LocalMode): void => {
    if (next === mode || isBusy) return;
    setBusy(true);
    void switchLocalMode(next).catch((e: unknown) => toast(e instanceof Error ? e.message : 'xato', true)).finally(() => setBusy(false));
  };
  const adminLogin = (): void => { void post<{ token: string }>('/dev/admin', {}).then(({ token }) => location.assign(`${location.pathname}?kirish=${token}`)); };
  return (
    <span className="local-mode" role="group" aria-label="Lokal rejim">
      {MODES.map(([id, text]) => <button type="button" key={id} className={`mode ${id}`} aria-pressed={mode === id} disabled={isBusy} onClick={() => choose(id)}>{text}</button>)}
      {mode === 'ochiq' && !hasProfile && <button type="button" className="admin-login" onClick={adminLogin}>Admin</button>}
    </span>
  );
}
