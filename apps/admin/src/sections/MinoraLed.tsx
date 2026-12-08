/** 48-qadam: minora LED ekrani — holati (yoqish/o'chirish), qo'lda qo'shilgan niklar, so'nggi hodisalar (saytda ekranga chiqadigan niklar). */
import { useState } from 'react';
import { rpc } from '../api.ts';
import { Btn, Table, useAction, useLoad, when } from '../ui.tsx';

interface LedData {
  readonly led: { readonly isOn: boolean; readonly nicks: readonly string[] };
  readonly recent: readonly { readonly nick: string; readonly kind: 'resident' | 'auction' | 'palma'; readonly at: string }[];
}
const KINDS: Readonly<Record<string, string>> = { resident: 'Yangi uy egasi', auction: 'Auksion g‘olibi', palma: 'Palma villa egasi' };

export function MinoraLed(): React.JSX.Element {
  const { data, error, reload } = useLoad(() => rpc<LedData>('admin_minora_led'));
  const { isBusy, run } = useAction();
  const [nick, setNick] = useState('');
  const act = (action: string, n: string | null = null, ok = 'Saqlandi'): void => {
    void run(() => rpc('admin_minora_led_set', { p_action: action, p_nick: n }), ok).then((isOk) => { if (isOk) { setNick(''); reload(); } });
  };
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p className="muted">Yuklanmoqda…</p>;
  const { led } = data;
  return (
    <>
      <div className={`card${led.isOn ? '' : ' warn'}`}>
        <b>Ekran: {led.isOn ? 'yoqiq' : 'o‘chiq (faqat rangli chiziqlar)'}</b>
        <p className="muted">Har nik 30 soniya, navbat bilan. Saytda yangi uy egasi va auksion g‘olibi o‘zi chiqadi; navbat bo‘sh paytda quyidagi qo‘lda qo‘shilgan niklar aylanadi. O‘zgarish sayt qayta yuklanganda ko‘rinadi.</p>
        <Btn kind={led.isOn ? 'danger' : 'main'} disabled={isBusy} onClick={() => act(led.isOn ? 'off' : 'on', null, led.isOn ? 'Ekran o‘chirildi' : 'Ekran yoqildi')}>{led.isOn ? 'Ekranni o‘chirish' : 'Ekranni yoqish'}</Btn>
      </div>
      <h3>Qo‘lda qo‘shilgan niklar ({led.nicks.length} / 20)</h3>
      <form className="row" onSubmit={(e) => { e.preventDefault(); if (nick.trim()) act('add', nick.trim(), 'Qo‘shildi'); }}>
        <input className="input" value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Instagram nik" aria-label="Nik" maxLength={40} />
        <Btn kind="main" type="submit" disabled={isBusy || !nick.trim() || led.nicks.length >= 20}>Qo‘shish</Btn>
      </form>
      <Table rows={led.nicks} rowKey={(n) => n} columns={[
        { head: 'Nik', cell: (n) => `@${n}` },
        { head: '', cell: (n) => <Btn kind="danger" disabled={isBusy} onClick={() => act('remove', n, 'Olib tashlandi')}>Olib tashlash</Btn> },
      ]} />
      <h3>So‘nggi hodisalar (7 kun)</h3>
      <Table rows={data.recent} rowKey={(r) => `${r.kind}${r.nick}${r.at}`} columns={[
        { head: 'Nik', cell: (r) => `@${r.nick}` }, { head: 'Hodisa', cell: (r) => KINDS[r.kind] ?? r.kind }, { head: 'Vaqt', cell: (r) => when(r.at) },
      ]} />
    </>
  );
}
