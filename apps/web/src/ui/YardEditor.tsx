/** Hovlini bezash: reja ustidagi nuqtani bosing → bezak tanlang, ko'chiring yoki olib qo'ying. */
import { designById } from '../../../../packages/shared/src/premium.ts';
import { PDECOR_ROOF, pdecorById } from '../../../../packages/shared/src/premiumDecor.ts';
import { pdecorFits } from '../logic/placement.ts';
import { isOwnerAdmin } from '../logic/admin.ts';
import { useState, type FormEvent } from 'react';
import { ANCHORS, REF_YARD, anchorById, decorSlots, usedSlots, type Anchor, type SpotKind } from '../../../../packages/shared/src/index.ts';
import { rpc, type MyPlot } from '../app/api.ts';
import { useT, type Key } from '../app/i18n.ts';
import { openPanel, refreshHouses, refreshProfile, setting, useApp } from '../app/store.ts';
import type { CatalogRow } from '../logic/decorCatalog.ts';
import { ICONS, Icon, type IconName } from './icons.tsx';
import { DecorImage, askConfirm, decorImageUrl, useAction, useLoad } from './kit.tsx';

type Places = Readonly<Record<string, string>>;
const without = (places: Places, anchor: string): Places => Object.fromEntries(Object.entries(places).filter(([a]) => a !== anchor));
const countOf = (places: Places, decor: string): number => Object.values(places).filter((d) => d === decor).length;

const HOUSE = { x: -9.8, z: -13.4, w: 21, d: 13.6 } as const;
const DRIVE = { x: 5.1, z: 0.2, w: 5.8, d: 16.8 } as const;
const DOT = 1.3;
/** Barmoq uchun: 360 px ekranda ham kamida 44 px. */
const HIT = 1.95;
/** Rejadagi o'rni: barmoq adashmasligi uchun nuqtalar bir-biridan kamida 2 × HIT uzoqda (haqiqiy joyidan sal surilgan). */
const MARKS: Readonly<Record<string, readonly [number, number]>> = {
  fence: [-11.6, 0.4], gate: [0.4, 16.7], path: [0, 6.2], lamps: [0, 10.6], luxe: [-6.4, -1.6], roof: [0, -7], sign: [-3.6, 16.7], garaj_oldi: [8.4, 5.8], old_hovli_chap: [-6.4, 9], old_hovli_ong: [4.4, 8.4], darvoza_yoni: [-7.6, 15.4],
  burchak_1: [-11, 13], burchak_2: [4.6, 13.4], burchak_3: [-10.4, -14.9], burchak_4: [10.4, -14.9], p1: [-4.2, 3.2], p2: [4.2, 3.2],
};
const markOf = (a: Anchor): readonly [number, number] => MARKS[a.id] ?? [a.x, a.z];

/** 23-qadam: nuqta turi bo'yicha belgi — qaysi joy nima uchunligi rejadan ko'rinadi. */
type SpotGroup = 'border' | 'tree' | 'flower' | 'path' | 'light' | 'yard' | 'luxe' | 'car' | 'pet' | 'roof' | 'sign';
const GROUP_OF: Readonly<Record<SpotKind, SpotGroup>> = { fence: 'border', gate: 'border', corner: 'tree', gate_side: 'flower', path: 'path', lamps: 'light', left: 'yard', right: 'yard', luxe: 'luxe', car: 'car', pet: 'pet', roof: 'roof', sign: 'sign' };
const GROUP_ICON: Readonly<Record<SpotGroup, IconName>> = { border: 'fence', tree: 'tree', flower: 'flower', path: 'walk', light: 'bulb', yard: 'sit', luxe: 'diamond', car: 'drive', pet: 'heart', roof: 'home', sign: 'rules' };
const GROUP_TEXT: Readonly<Record<SpotGroup, Key>> = { border: 'g_border', tree: 'g_tree', flower: 'g_flower', path: 'g_path', light: 'g_light', yard: 'g_yard', luxe: 'g_luxe', car: 'g_car', pet: 'g_pet', roof: 'g_roof', sign: 'g_sign' };
/** 24×24 belgini nuqta ichiga (radius DOT) sig'diradi. */
const ICON_SCALE = (DOT * 1.4) / 24;
/** Premium bezak (`pb_…`) rasmi — `/assets/premium/` (do'kondagi bilan bir xil). */
const decorSrc = (model: string): string => decorImageUrl(model);

/** Egasi-adminga hamma nuqta ochiq. */
const ADMIN_TIER = 99;
interface YardMapProps { /** Ko'rsatiladigan nuqtalar (dizaynli uyda — faqat panjara, darvoza, lavha). */ readonly anchors: readonly Anchor[]; readonly level: number; readonly places: Places; readonly selected: string | null; readonly onPick: (id: string) => void; /** Pulga olingan bezak uchun ochiq nuqtalar. */ readonly paidOpen: ReadonlySet<string>; /** Band nuqtadagi bezak modeli. */ readonly modelOf: (decor: string) => string }
function YardMap({ anchors, level, places, selected, onPick, paidOpen, modelOf }: YardMapProps): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const { w, d } = REF_YARD;
  return (
    <svg className="yard" viewBox={`${-w / 2 - 1} ${-d / 2 - 1} ${w + 2} ${d + 2.4}`} role="group" aria-label={t('yardPlan')}>
      <rect className="ground" x={-w / 2} y={-d / 2} width={w} height={d} rx="0.6" />
      <rect className="house" x={HOUSE.x} y={HOUSE.z} width={HOUSE.w} height={HOUSE.d} rx="0.5" />
      <rect className="path" x={DRIVE.x} y={DRIVE.z} width={DRIVE.w} height={DRIVE.d} />
      <rect className="path" x="-0.9" y="1" width="1.8" height="16" />
      {anchors.map((a) => {
        const [x, z] = markOf(a);
        // Yopiq nuqtada eski bezak tursa, uni olib qo'yish yoki ko'chirish mumkin.
        const isLocked = a.minLevel > level && !places[a.id] && !paidOpen.has(a.id);
        const label = isLocked ? `${a[lang]}: ${a.minLevel}-${t('opensAt')}` : a[lang];
        const state = isLocked ? 'locked' : places[a.id] ? 'full' : 'free';
        return (
          <g key={a.id} className={`spot ${state}`} tabIndex={isLocked ? -1 : 0} role="button" aria-label={label} aria-pressed={selected === a.id} aria-disabled={isLocked}
            onClick={() => { if (!isLocked) onPick(a.id); }} onKeyDown={(e) => { if (!isLocked && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onPick(a.id); } }}>
            <title>{label}</title>
            <circle className="hit" cx={x} cy={z} r={HIT} />
            <circle className="point" cx={x} cy={z} r={DOT} />
            {state === 'full' && <image href={decorSrc(modelOf(places[a.id] ?? ''))} x={x - DOT} y={z - DOT} width={DOT * 2} height={DOT * 2} clipPath="circle(50%)" />}
            {state === 'free' && <path className="kind" d={ICONS[GROUP_ICON[GROUP_OF[a.kind]]]} transform={`translate(${x - 12 * ICON_SCALE} ${z - 12 * ICON_SCALE}) scale(${ICON_SCALE})`} />}
            {state === 'locked' && <text x={x} y={z + 0.42} textAnchor="middle">{a.minLevel}</text>}
          </g>
        );
      })}
    </svg>
  );
}

interface GiftProps { /** Kimga — uy oynasidan ochilsa tayyor turadi. */ readonly to?: string }
/** Qo'lda bo'sh turgan bezakni nik bo'yicha sovg'a qilish. */
export function GiftDecor({ to: preset = '' }: GiftProps): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const catalog = useApp((s) => s.catalog);
  const profile = useApp((s) => s.profile);
  const serials = profile?.serials ?? {};
  const { isBusy, run } = useAction();
  const [id, setId] = useState('');
  const [to, setTo] = useState(preset ? `@${preset}` : '');
  const [message, setMessage] = useState('');
  const freeQty = (d: string): number => (profile?.decor[d] ?? 0) - (profile?.plots ?? []).reduce((n, p) => n + countOf(p.places, d), 0);
  const mine = catalog.filter((c) => freeQty(c.id) > 0);
  // 23-qadam: bo'sh holat — tushuntirish va do'konga tugma.
  if (mine.length === 0) return <div className="empty-state"><Icon name="gift" /><b>{t('giftsEmptyTitle')}</b><p className="muted">{t('giftsEmptyText')}</p><button type="button" className="btn block" onClick={() => openPanel({ kind: 'shop' })}><Icon name="shop" />{t('toShop')}</button></div>;
  const submit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    if (!(await askConfirm(`${mine.find((c) => c.id === id)?.[lang] ?? ''} — ${to}`))) return;
    await run(async () => { await rpc('my_gift_decor', { p_id: id, p_to: to, p_message: message }); await refreshProfile(); setId(''); setMessage(''); }, t('sent'));
  };
  return (
    <form className="stack" onSubmit={(e) => void submit(e)}>
      <label className="field"><span>{t('decor')}</span><select className="input" value={id} onChange={(e) => setId(e.target.value)} required><option value="" disabled>{t('choose')}…</option>{mine.map((c) => <option key={c.id} value={c.id}>{c[lang]}{serials[c.id]?.length ? ` №${serials[c.id]?.at(-1)}` : ''} ×{freeQty(c.id)}</option>)}</select></label>
      <label className="field"><span>{t('giftToNick')}</span><input value={to} onChange={(e) => setTo(e.target.value)} placeholder="@nik" required autoCapitalize="none" maxLength={40} /></label>
      <label className="field"><span>{t('giftMsg')}</span><input value={message} onChange={(e) => setMessage(e.target.value)} maxLength={100} /></label>
      <button type="submit" className="btn" disabled={isBusy}><Icon name="gift" />{t('giftDecor')}</button>
    </form>
  );
}

interface YardEditorProps { readonly plot: MyPlot }
export function YardEditor({ plot }: YardEditorProps): React.JSX.Element {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const catalog = useApp((s) => s.catalog);
  const profile = useApp((s) => s.profile);
  const { isBusy, run } = useAction();
  const [selected, setSelected] = useState<string | null>(null);
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const { places } = plot;
  // Egasi-adminga level va joylar soni cheklovi yo'q (server ham shunday).
  const isAdmin = isOwnerAdmin(profile);
  const tier = isAdmin ? ADMIN_TIER : plot.tier;
  // 30-qadam: dizaynli hovli tayyor — faqat panjara, darvoza va nik lavhasi almashtiriladi (bazada ham shunday).
  const design = designById(useApp((s) => s.houses.get(plot.plot)?.design));
  // Dizaynli uyda: dizayn nuqtalari (panjara, darvoza, lavha; 5 qavatli uyda yana old o'ng burchak) va tom (faqat neon, 31-qadam; tomda hovuz bo'lsa — yo'q).
  const spots = design ? ANCHORS.filter((a) => design.anchors.has(a.id) || (design.roofNeon && a.id === PDECOR_ROOF)) : ANCHORS;
  const full = useApp((s) => s.plotById.get(plot.plot));
  const max = isAdmin ? Number.POSITIVE_INFINITY : decorSlots(plot.tier, setting<readonly number[] | undefined>('decor_slots', undefined));
  const used = usedSlots(places);
  const anchor = selected ? anchorById(selected) : undefined;
  const current = selected ? places[selected] : undefined;
  const paidLoaded = useLoad(() => (profile ? rpc<Readonly<Record<string, number>>>('my_paid_decor') : Promise.resolve({})), `${profile?.id ?? ''}:${JSON.stringify(profile?.decor ?? {})}`);
  const paid: Readonly<Record<string, number>> = paidLoaded.data ?? {};

  /** Boshqa uylarga qo'yilganlardan tashqari qo'lda qolgan soni. */
  const freeQty = (id: string): number => {
    const elsewhere = (profile?.plots ?? []).filter((p) => p.plot !== plot.plot).reduce((n, p) => n + countOf(p.places, id), 0);
    return (profile?.decor[id] ?? 0) - elsewhere - countOf(places, id);
  };
  const save = (next: Places): void => {
    void run(async () => {
      await rpc('my_place_decor', { p_plot: plot.plot, p_places: next });
      await Promise.all([refreshProfile(), refreshHouses()]);
    }, t('saved'));
  };
  /** Level yetmagan joy: faqat pulga olingan bezak, faqat pulli bezak nuqtasida. */
  const isPaidPlace = (c: CatalogRow, a: Anchor): boolean => a.minLevel > tier || (c.min > tier && c.premium !== true);
  const fits = (c: CatalogRow, a: Anchor): boolean => c.spots.includes(a.kind) && (!isPaidPlace(c, a) || (a.paidLevel <= tier && (paid[c.id] ?? 0) > 0));
  const choices = anchor ? catalog.filter((c) => fits(c, anchor) && freeQty(c.id) > 0 && (!design || anchor.id !== PDECOR_ROOF || c.id === 'pb_neon')) : [];
  /** Vertolyot va kino kichik hovliga sig'maydi (bazada ham). */
  const hasRoom = (c: CatalogRow, a: Anchor): boolean => { const d = pdecorById(c.id); return !d || !full || pdecorFits(full, a, d); };
  const paidOpen = new Set(spots.filter((a) => a.minLevel > tier && a.paidLevel <= tier && catalog.some((c) => (paid[c.id] ?? 0) > 0 && c.spots.includes(a.kind) && freeQty(c.id) > 0)).map((a) => a.id));
  const moves = current && anchor ? spots.filter((a) => a.id !== anchor.id && a.minLevel <= tier && !places[a.id] && (byId.get(current)?.spots.includes(a.kind) ?? false)) : [];
  const place = (id: string): void => { if (selected) save({ ...places, [selected]: id }); };
  const moveTo = (to: string): void => {
    if (!selected || !current) return;
    save({ ...without(places, selected), [to]: current });
    setSelected(to);
  };
  const isFull = used >= max && !current && anchor?.kind !== 'sign' && !(anchor && paidOpen.has(anchor.id));
  return (
    <>
      <p className="row between"><b>{t('decor')}</b><span className="tag">{isAdmin ? used : `${used}/${max}`}</span></p>
      {design && <p className="muted small with-icon"><Icon name="star" />{t(design.code === 'uy5' ? 'designYardUy5' : 'designYard')}</p>}
      <YardMap anchors={spots} level={tier} places={places} selected={selected} onPick={setSelected} paidOpen={paidOpen} modelOf={(id) => byId.get(id)?.model ?? id} />
      <p className="muted">{t('yardHint')}</p>
      <ul className="yard-legend">{[...new Set(ANCHORS.map((a) => GROUP_OF[a.kind]))].map((g) => <li key={g}><Icon name={GROUP_ICON[g]} />{t(GROUP_TEXT[g])}</li>)}</ul>
      {anchor && (
        <div className="spot-panel">
          <b>{anchor[lang]}</b>
          {current && <div className="row between"><DecorImage model={byId.get(current)?.model ?? current} /><span className="grow">{byId.get(current)?.[lang] ?? current}</span><button type="button" className="btn small soft" disabled={isBusy} onClick={() => save(without(places, anchor.id))}>{t('remove')}</button></div>}
          {moves.length > 0 && (
            <label className="field"><span>{t('moveTo')}</span>
              <select className="input" value="" disabled={isBusy} onChange={(e) => moveTo(e.target.value)}><option value="" disabled>{t('choose')}…</option>{moves.map((a) => <option key={a.id} value={a.id}>{a[lang]}</option>)}</select>
            </label>
          )}
          {isFull && <p className="muted">{t('e_no_slots')}</p>}
          {!isFull && (anchor.minLevel <= tier || paidOpen.has(anchor.id)) && choices.map((c) => <div className="row between" key={c.id}><DecorImage model={c.model} /><span className="grow">{c[lang]} <span className="muted">×{freeQty(c.id)}</span></span>{hasRoom(c, anchor) ? <button type="button" className="btn small" disabled={isBusy} onClick={() => place(c.id)}>{t('place')}</button> : <span className="tag" title={t('e_no_room')}>{t('pdNoRoom')}</span>}</div>)}
          {!isFull && choices.some((c) => !hasRoom(c, anchor)) && <p className="muted small">{t('e_no_room')}</p>}
          {!isFull && choices.length === 0 && !current && <p className="muted">{t('noFit')}</p>}
        </div>
      )}
    </>
  );
}
