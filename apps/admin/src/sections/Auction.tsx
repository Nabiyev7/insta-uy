/** 36-qadam: binolar auksioni — lotlar ro'yxati (so'rovlar, holat), sotuvga qo'yish, auksionni ochish (narx ⭐, muddat, qadam), bekor qilish,
 *  g'olib nomi/havolasini tahrirlash, umumiy sozlamalar (`settings.auction`). Stavkalar faqat botda (Telegram Stars). */
import { useEffect, useState } from 'react';
import { rpc } from '../api.ts';
import { Btn, useAction, useLoad } from '../ui.tsx';

interface LotAuction { readonly id: number; readonly status: string; readonly endsAt: string; readonly start: number; readonly step: number; readonly top: number | null; readonly bids: number }
interface Lot {
  readonly id: string; readonly kind: string; readonly grp: 'social' | 'commerce' | 'business' | 'state'; readonly uz: string; readonly forSale: boolean;
  readonly title: string | null; readonly instagram: string | null; readonly owner: string | null; readonly wonStars: number | null; readonly requests: number; readonly auction: LotAuction | null;
}
interface AuctionSettings { readonly requests: number; readonly hours: number; readonly step: number; readonly extendMinutes: number; readonly remindMinutes: number }
const GROUPS: Readonly<Record<Lot['grp'], string>> = { social: 'Ijtimoiy', commerce: 'Tijorat', business: 'Biznes markazi (keyin)', state: 'Davlat (sotilmaydi)' };
const STATUS: Readonly<Record<string, string>> = { open: 'auksion ochiq', closed: 'sotildi', unsold: 'stavkasiz tugadi', cancelled: 'bekor qilingan' };
const num = (v: string): number => Math.max(0, Math.round(Number(v) || 0));
/** Toshkent vaqti (UTC+5). */
const when = (iso: string): string => new Date(Date.parse(iso) + 5 * 3600_000).toISOString().slice(0, 16).replace('T', ' ');
type Filter = 'active' | 'sale' | 'all';

function StartForm({ lot, onDone }: { readonly lot: Lot; readonly onDone: () => void }): React.JSX.Element {
  const { isBusy, run } = useAction();
  const [stars, setStars] = useState(lot.auction?.status === 'unsold' ? Math.max(1, Math.round(lot.auction.start * 0.8)) : 100);
  const [hours, setHours] = useState(24);
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); void run(() => rpc('admin_auction_start', { p_lot: lot.id, p_stars: stars, p_hours: hours }), 'Auksion ochildi').then(onDone); }}>
      <label>Boshlang‘ich narx ⭐<input className="input" type="number" min={1} value={stars} onChange={(e) => setStars(Math.max(1, num(e.target.value)))} /></label>
      <label>Muddat (soat)<input className="input" type="number" min={1} max={720} value={hours} onChange={(e) => setHours(Math.max(1, num(e.target.value)))} /></label>
      <Btn kind="main" type="submit" disabled={isBusy}>Auksionni ochish</Btn>
    </form>
  );
}

function OwnerForm({ lot, onDone }: { readonly lot: Lot; readonly onDone: () => void }): React.JSX.Element {
  const { isBusy, run } = useAction();
  const [title, setTitle] = useState(lot.title ?? '');
  const [insta, setInsta] = useState(lot.instagram ?? '');
  return (
    <form className="row" onSubmit={(e) => { e.preventDefault(); void run(() => rpc('admin_lot_set', { p_id: lot.id, p_title: title, p_instagram: insta }), 'Saqlandi').then(onDone); }}>
      <label>Bino nomi<input className="input" maxLength={40} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label>Instagram<input className="input" maxLength={80} value={insta} onChange={(e) => setInsta(e.target.value)} /></label>
      <Btn type="submit" disabled={isBusy}>Saqlash</Btn>
    </form>
  );
}

function LotCard({ lot, need, onDone }: { readonly lot: Lot; readonly need: number; readonly onDone: () => void }): React.JSX.Element {
  const { isBusy, run } = useAction();
  const a = lot.auction;
  const isOpen = a?.status === 'open';
  return (
    <div className="card">
      <p className="row between"><b>{lot.title || lot.uz}</b><span className="muted">{lot.id} · {GROUPS[lot.grp]}</span></p>
      {lot.owner ? <p>Egasi: <b>@{lot.owner}</b>{lot.wonStars ? ` · ${lot.wonStars} ⭐` : ''}</p> : <p>So‘rovlar: <b>{lot.requests}/{need}</b>{a ? ` · oxirgi auksion: ${STATUS[a.status] ?? a.status}` : ''}</p>}
      {isOpen && a && <p>Auksion №{a.id}: boshlang‘ich {a.start} ⭐, eng yuqori {a.top ?? '—'} ⭐, stavkalar {a.bids}, tugaydi {when(a.endsAt)}</p>}
      {!lot.owner && lot.grp !== 'state' && (
        <div className="row">
          <label><input type="checkbox" checked={lot.forSale} disabled={isBusy || isOpen} onChange={(e) => void run(() => rpc('admin_lot_set', { p_id: lot.id, p_for_sale: e.target.checked }), 'Saqlandi').then(onDone)} /> Sotuvda (so‘rov qabul qilinadi)</label>
          {isOpen && a && <Btn kind="danger" disabled={isBusy} onClick={() => { if (confirm('Auksion bekor qilinsinmi? Hamma stavkalar qaytariladi.')) void run(() => rpc('admin_auction_cancel', { p_auction: a.id }), 'Bekor qilindi').then(onDone); }}>Bekor qilish</Btn>}
        </div>
      )}
      {!lot.owner && !isOpen && lot.grp !== 'state' && <StartForm lot={lot} onDone={onDone} />}
      {lot.owner && <OwnerForm lot={lot} onDone={onDone} />}
    </div>
  );
}

function SettingsForm(): React.JSX.Element {
  const { isBusy, run } = useAction();
  const { data, reload } = useLoad(() => rpc<Record<string, unknown>>('admin_settings'));
  const [draft, setDraft] = useState<AuctionSettings | null>(null);
  useEffect(() => { setDraft((data?.auction ?? null) as AuctionSettings | null); }, [data]);
  if (!draft) return <p className="muted">Yuklanmoqda…</p>;
  const field = (k: keyof AuctionSettings, label: string): React.JSX.Element => (
    <label>{label}<input className="input" type="number" min={1} value={draft[k]} onChange={(e) => setDraft({ ...draft, [k]: Math.max(1, num(e.target.value)) })} /></label>
  );
  return (
    <form className="card row" onSubmit={(e) => { e.preventDefault(); void run(() => rpc('admin_setting', { p_key: 'auction', p_value: draft }), 'Saqlandi').then(reload); }}>
      {field('requests', 'Auksion uchun so‘rov soni')}{field('hours', 'Muddat (soat, sukut)')}{field('step', 'Stavka qadami ⭐')}{field('extendMinutes', 'Oxirida cho‘zish (daq)')}{field('remindMinutes', 'Eslatma (tugashidan daq oldin)')}
      <Btn kind="main" type="submit" disabled={isBusy}>Saqlash</Btn>
    </form>
  );
}

export function Auction(): React.JSX.Element {
  const { data, error, reload } = useLoad(() => rpc<readonly Lot[]>('admin_lots'));
  const settings = useLoad(() => rpc<Record<string, unknown>>('admin_settings'));
  const [filter, setFilter] = useState<Filter>('active');
  const [q, setQ] = useState('');
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Yuklanmoqda…</p>;
  const need = (settings.data?.auction as AuctionSettings | undefined)?.requests ?? 15;
  const shown = data.filter((l) => (filter === 'all' || (filter === 'sale' ? l.forSale || l.auction?.status === 'open' : l.forSale || l.owner || l.requests > 0 || l.auction?.status === 'open'))
    && (!q || `${l.id} ${l.uz} ${l.title ?? ''} ${l.owner ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <p className="muted">Binoni sotuvga qo‘ying → foydalanuvchilar saytda va botda “Sotib olmoqchiman” bosadi → so‘rovlar yetarli bo‘lganda botga xabar keladi → bu yerda yoki botda (<code>/auksion M1_maktab 300</code>) boshlang‘ich narxni kiriting. Stavka faqat botda, Telegram Stars bilan; oshirib yuborilgan stavka avtomatik qaytadi.</p>
      <SettingsForm />
      <div className="row">
        {(['active', 'sale', 'all'] as const).map((f) => <Btn key={f} kind={filter === f ? 'main' : undefined} onClick={() => setFilter(f)}>{f === 'active' ? 'Faollar' : f === 'sale' ? 'Sotuvda' : 'Hammasi'}</Btn>)}
        <input className="input" placeholder="Qidirish (M1_maktab, B001, nik…)" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {shown.length === 0 && <p className="muted">Hozircha bo‘sh. “Hammasi” — barcha binolar.</p>}
      {shown.slice(0, 60).map((l) => <LotCard key={l.id} lot={l} need={need} onDone={reload} />)}
    </>
  );
}
