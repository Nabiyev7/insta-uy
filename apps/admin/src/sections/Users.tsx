import { useEffect, useState } from 'react';
import { GiftModal, type GiftTarget } from './GiftModal.tsx';
import { BADGES } from '../../../../packages/shared/src/index.ts';
import { rpc } from '../api.ts';
import { Btn, Table, useAction, useLoad, when } from '../ui.tsx';

interface UserRow {
  readonly id: string; readonly login: string; readonly instagram: string | null; readonly role: string; readonly perms: readonly string[]; readonly badges: readonly string[]; readonly coins: number; readonly banned: boolean; readonly hide_rank?: boolean; readonly last_seen: string; readonly plots: number;
}
const PERMS = 'plots, reports, streets, ads, orders, users, video, settings';

const SHOW_ROLES = false;
/** 51-qadam: saytdan "🎁 Sovg'a qilish (admin)" — `?sovga=<nik>`: shu odam topilsa oyna darhol ochiladi (parametr manzildan olib tashlanadi). */
const takeGiftParam = (): string => {
  const url = new URL(location.href);
  const nick = url.searchParams.get('sovga') ?? '';
  if (nick) { url.searchParams.delete('sovga'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
  return nick.trim().replace(/^@/, '').toLowerCase();
};
export function Users(): React.JSX.Element {
  const [giftNick, setGiftNick] = useState(takeGiftParam);
  const [q, setQ] = useState(giftNick);
  const [giftTo, setGiftTo] = useState<GiftTarget | null>(null);
  const { isBusy, run } = useAction();
  const { data, error, reload } = useLoad(() => rpc<readonly UserRow[]>('admin_users', { p_q: q.trim() }), q);
  useEffect(() => {
    const u = giftNick ? data?.find((r) => r.instagram?.toLowerCase() === giftNick || r.login === giftNick) : undefined;
    if (!u) return;
    setGiftTo({ id: u.id, nick: u.instagram ?? u.login });
    setGiftNick('');
  }, [data, giftNick]);
  const act = (id: string, action: string, payload: Record<string, unknown> = {}): void => { void run(() => rpc('admin_user', { p_id: id, p_action: action, p_data: payload })).then(reload); };
  const setRole = (u: UserRow): void => {
    const role = prompt('Rol: user / moderator / admin', u.role);
    if (!role || !['user', 'moderator', 'admin'].includes(role)) return;
    const perms = role === 'moderator' ? prompt(`Huquqlar: ${PERMS}`, u.perms.join(',')) ?? '' : '';
    act(u.id, 'role', { role, perms: perms.split(',').map((s) => s.trim()).filter(Boolean) });
  };
  const addCoins = (u: UserRow): void => {
    const n = Number(prompt('Tanga (+/−):'));
    if (n) act(u.id, 'coins', { delta: n });
  };
  const setNick = (u: UserRow): void => {
    const nick = prompt('Yangi Instagram nik (faqat admin o‘zgartiradi):', u.instagram ?? '');
    if (nick) act(u.id, 'nick', { instagram: nick });
  };
  const actions = (u: UserRow): React.JSX.Element => (
    <>
      <select aria-label="Nishon berish" value="" onChange={(e) => act(u.id, 'badge', { badge: e.target.value })}>
        <option value="">+ nishon</option>
        {Object.entries(BADGES).map(([id, b]) => <option key={id} value={id}>{b.uz}</option>)}
      </select>
      {/* 51-qadam: universal sovg'a (faqat egasi-admin; server ham tekshiradi). */}
      <Btn kind="main" disabled={isBusy} onClick={() => setGiftTo({ id: u.id, nick: u.instagram ?? u.login })}>🎁 Sovg‘a qilish</Btn>
      <Btn disabled={isBusy} onClick={() => addCoins(u)}>Tanga</Btn>
      {/* Moderator roli hozircha ishlatilmaydi — rol berish tugmasi yashirin (kod qoladi). */}
      {SHOW_ROLES && <Btn disabled={isBusy} onClick={() => setRole(u)}>Rol</Btn>}
      <Btn disabled={isBusy} onClick={() => setNick(u)}>Nik</Btn>
      {/* 25-qadam: sinov/shaxsiy akkaunt reytingda ko'rinmasin (audit jurnaliga yoziladi). */}
      <label className="check"><input type="checkbox" checked={u.hide_rank === true} disabled={isBusy} onChange={(e) => act(u.id, 'hide_rank', { hide: e.target.checked })} /> Reytingda ko‘rsatmaslik</label>
      <Btn kind="danger" disabled={isBusy} onClick={() => { if (confirm(u.banned ? 'Blokdan chiqarilsinmi?' : 'Bloklansinmi?')) act(u.id, u.banned ? 'unban' : 'ban'); }}>{u.banned ? 'Blokdan chiqarish' : 'Bloklash'}</Btn>
    </>
  );
  return (
    <>
      <div className="row"><input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Login yoki nik" aria-label="Qidirish" /></div>
      <Table rows={data} error={error} rowKey={(u) => u.id} columns={[
        { head: 'Login', cell: (u) => <b>{u.login}</b> }, { head: 'Nik', cell: (u) => u.instagram ?? '—' }, { head: 'Rol', cell: (u) => `${u.role} ${u.perms.join(', ')}` }, { head: 'Uy', cell: (u) => u.plots }, { head: 'Tanga', cell: (u) => u.coins },
        { head: 'Nishon', cell: (u) => u.badges.map((b) => <Btn key={b} disabled={isBusy} onClick={() => act(u.id, 'unbadge', { badge: b })}>{b} ✕</Btn>) }, { head: 'Kirgan', cell: (u) => when(u.last_seen) }, { head: '', cell: actions },
      ]} />
      {giftTo && <GiftModal target={giftTo} onClose={() => { setGiftTo(null); reload(); }} />}
    </>
  );
}
