/** 38-qadam: admin burchagida versiya (`v-<commit>`); lokalda — rejim tugmasi "Hammasi ochiq" / "Serverdek".
 *  38b: tugmalar kirish oynasi va har qanday oyna ustida (z-index), kirmagan holda ham bosiladi. */
import { useEffect, useState } from 'react';

declare const __APP_VERSION__: string | undefined;
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'v-test';

type Mode = 'ochiq' | 'serverdek';
interface Info { readonly mode: Mode; readonly api: string; readonly error?: string }
/** Lokal API (vite /dev proksi orqali). */
const DEV_API = '/dev/mode';
const POLL_MS = 4000;

const MODES: readonly (readonly [Mode, string, string])[] = [
  ['ochiq', 'Hammasi ochiq', 'To‘lovsiz istalgan uy, bezak, premium; yopiq joylar ochiq'],
  ['serverdek', 'Serverdek', 'Haqiqiy saytdagi sozlama, narx va katalog (foydalanuvchi, to‘lov va uylarsiz)'],
];

function LocalMode(): React.JSX.Element {
  const [info, setInfo] = useState<Info | null>(null);
  const [isBusy, setBusy] = useState(false);
  // 38b: sayt ham rejimni almashtirishi mumkin — tugmalar holati vaqti-vaqti bilan yangilanadi.
  useEffect(() => {
    const load = (): void => { void fetch(DEV_API).then((r) => r.json() as Promise<Info>).then(setInfo).catch(() => setInfo(null)); };
    load();
    const id = setInterval(load, POLL_MS);
    return () => clearInterval(id);
  }, []);
  const choose = async (mode: Mode): Promise<void> => {
    setBusy(true);
    try {
      const res = await fetch(DEV_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode }) });
      const next = (await res.json()) as Info;
      setInfo(res.ok ? next : { ...(info ?? { mode, api: '?' }), error: next.error ?? 'xato' });
    } finally {
      setBusy(false);
    }
  };
  if (!info) return <span className="muted">lokal API yo‘q</span>;
  return (
    <span className="local-mode" role="group" aria-label="Lokal rejim">
      {MODES.map(([id, text, hint]) => (
        <button type="button" key={id} title={hint} aria-pressed={info.mode === id} disabled={isBusy} onClick={() => void choose(id)}>{text}</button>
      ))}
      {info.error && <span className="bad">{info.error}</span>}
    </span>
  );
}

export function Versiya(): React.JSX.Element {
  return (
    <div className="versiya" data-testid="version">
      <b>{APP_VERSION}</b>
      {import.meta.env.DEV && <LocalMode />}
    </div>
  );
}
