/** 51-qadam: "🎁 Sovg'a qilish" oynasi — tablar, do'kon kartalari, qidiruv, joy tanlash (xarita), tabrik matni. Faqat egasi-admin. */
import { useEffect, useState } from 'react';
import { rpc } from '../api.ts';
import { GIFT_ERRORS, GIFT_TABS, mapView, searchItems, tabItems, type GiftCatalog, type GiftItem, type GiftTab, type Place } from '../gift.ts';
import { Btn, errorText, useAction, useLoad } from '../ui.tsx';

export interface GiftTarget { readonly id: string; readonly nick: string }
const MESSAGE_MAX = 120;

function Thumb({ src, title }: { readonly src: string | null; readonly title: string }): React.JSX.Element {
  const [isBroken, setBroken] = useState(false);
  if (!src || isBroken) return <span className="img-missing" aria-hidden="true">{title.slice(0, 1)}</span>;
  return <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} />;
}

/** Joy tanlash: SVG xaritada nuqtalar (o'z uylari — oltin, bo'sh joy — yashil, tanlangani — katta) va ro'yxat (markazga yaqini birinchi). */
function PlacePicker({ kind, user, value, onPick }: { readonly kind: string; readonly user: string; readonly value: string; readonly onPick: (p: Place) => void }): React.JSX.Element {
  const { data, error } = useLoad(() => rpc<readonly Place[]>('admin_gift_places', { p_kind: kind, p_user: user, p_limit: 60 }), `${kind}:${user}`);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Joylar yuklanmoqda…</p>;
  if (data.length === 0) return <p className="muted">Mos joy yo‘q</p>;
  const size = 260;
  const { toXY } = mapView(data, size);
  const [cx, cy] = toXY({ x: 0, z: 0 });
  return (
    <div className="gift-place">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Joylar xaritasi">
        <rect width={size} height={size} rx="10" className="gift-map-bg" />
        <circle cx={cx} cy={cy} r="5" className="gift-map-center" />
        {data.map((p) => { const [x, y] = toXY(p); return <circle key={p.id} cx={x} cy={y} r={p.id === value ? 8 : 4} className={`gift-dot ${p.mine ? 'mine' : ''} ${p.id === value ? 'on' : ''}`} onClick={() => onPick(p)}><title>{p.label}</title></circle>; })}
      </svg>
      <div className="gift-place-list" role="listbox" aria-label="Joy">
        {data.map((p) => <button type="button" role="option" key={p.id} aria-selected={p.id === value} onClick={() => onPick(p)}>
          {p.mine ? '🏠 ' : ''}{p.label} <span className="muted small">{p.id}{p.mine ? ` · uyi${p.design ? ` (${p.design})` : p.tier ? ` · ${p.tier}-level` : ''}` : p.open === false ? ' · yopiq tuman' : ''}</span>
        </button>)}
      </div>
    </div>
  );
}

export function GiftModal({ target, onClose }: { readonly target: GiftTarget; readonly onClose: () => void }): React.JSX.Element {
  const { data: cat, error } = useLoad(() => rpc<GiftCatalog>('admin_gift_catalog'));
  const [tab, setTab] = useState<GiftTab>('houses');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<GiftItem | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [tier, setTier] = useState(1);
  const [qty, setQty] = useState(1);
  const [amount, setAmount] = useState('');
  const [text, setText] = useState('');
  const [message, setMessage] = useState('');
  const { isBusy, run } = useAction();
  useEffect(() => { const esc = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', esc); return () => removeEventListener('keydown', esc); }, [onClose]);
  const pick = (i: GiftItem): void => { setSel(i); setPlace(null); setTier(i.kind === 'tier' ? 5 : 1); setQty(1); };
  const items = cat ? searchItems(tabItems(cat, tab), q) : [];
  const payload = (): Record<string, unknown> | null => {
    if (tab === 'coins' && !sel && Number(amount) > 0) return { amount: Number(amount) };
    if (!sel) return null;
    if (sel.place && !place) return null;
    const p: Record<string, unknown> = { ...sel.payload, ...(place ? { plot: place.id } : {}) };
    if (sel.kind === 'house' || sel.kind === 'tier') p.tier = tier;
    if (sel.kind === 'decor') p.qty = qty;
    if (sel.kind === 'salute') p.text = text;
    return p;
  };
  const kind = tab === 'coins' && !sel ? 'coins' : sel?.kind;
  const ready = payload();
  const send = (): void => {
    if (!ready || !kind) return;
    void run(async () => {
      try {
        await rpc('admin_gift', { p_user: target.id, p_kind: kind, p_payload: ready, p_message: message.trim() || null });
      } catch (e: unknown) {
        throw new Error(GIFT_ERRORS[errorText(e)] ?? errorText(e));
      }
    }, `🎁 ${target.nick} ga sovg‘a qilindi`).then((ok) => { if (ok) onClose(); });
  };
  return (
    <div className="gift-back" role="presentation" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="gift-modal" role="dialog" aria-modal="true" aria-label={`Sovg‘a: ${target.nick}`}>
        <header className="row"><h3>🎁 Sovg‘a qilish — <b>{target.nick}</b></h3><span className="grow" /><Btn onClick={onClose}>✕</Btn></header>
        <div className="row">
          <div className="seg" role="tablist">{GIFT_TABS.map(([id, title]) => <button type="button" role="tab" key={id} aria-selected={tab === id} onClick={() => { setTab(id); setSel(null); setPlace(null); }}>{title}</button>)}</div>
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish" aria-label="Qidirish" />
        </div>
        {error && <p className="error">{error}</p>}
        {!cat && !error && <p className="muted">Yuklanmoqda…</p>}
        {tab === 'coins' && <div className="row"><label className="field">Istalgan miqdor<input className="input" type="number" min={1} max={1000000} value={amount} onChange={(e) => { setAmount(e.target.value); setSel(null); }} aria-label="Tanga miqdori" /></label><span className="muted">yoki paket tanlang</span></div>}
        <div className="gift-grid">
          {items.map((i) => (
            <button type="button" key={i.key} className="gift-card" aria-pressed={sel?.key === i.key} disabled={i.isDisabled} onClick={() => pick(i)}>
              <span className="frame"><Thumb src={i.image} title={i.title} /></span><b>{i.title}</b><small className="muted">{i.note}</small>
            </button>
          ))}
          {cat && items.length === 0 && <p className="muted">Topilmadi</p>}
        </div>
        {sel && <div className="gift-opts">
          {(sel.kind === 'house' || sel.kind === 'tier') && <label className="field">Level<select value={tier} onChange={(e) => setTier(Number(e.target.value))} aria-label="Level">{[1, 2, 3, 4, 5].filter((n) => sel.kind === 'house' || n >= 2).map((n) => <option key={n} value={n}>{n}</option>)}</select></label>}
          {sel.kind === 'decor' && <label className="field">Soni<input className="input coins" type="number" min={1} max={20} value={qty} onChange={(e) => setQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} aria-label="Soni" /></label>}
          {sel.kind === 'salute' && <label className="field">Salyut matni<input className="input" maxLength={80} value={text} onChange={(e) => setText(e.target.value)} placeholder="Bayram muborak!" aria-label="Salyut matni" /></label>}
          {sel.place && <><p className="step">{sel.kind === 'design' ? 'Joy: odamning kotteji (dizayn almashadi, bezaklar qoladi) yoki bo‘sh kottej uchastkasi' : sel.kind === 'tier' ? 'Qaysi uyi' : 'Bo‘sh joy (markazga yaqini birinchi)'}</p>
            <PlacePicker kind={sel.place} user={target.id} value={place?.id ?? ''} onPick={setPlace} /></>}
        </div>}
        <footer className="gift-foot">
          <label className="field grow">Tabrik matni (ixtiyoriy, ≤ {MESSAGE_MAX})<input className="input" maxLength={MESSAGE_MAX} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tabriklaymiz!" aria-label="Tabrik matni" /></label>
          <Btn kind="main" disabled={isBusy || !ready} onClick={send}>🎁 Sovg‘a qilish</Btn>
        </footer>
      </section>
    </div>
  );
}
