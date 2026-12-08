/** 51-qadam: "Sovg'alar tarixi" — kim, kimga, nima, qachon; ishlatilmagan bezak/tangani bekor qilish. */
import { rpc } from '../api.ts';
import { GIFT_ERRORS } from '../gift.ts';
import { Btn, errorText, Table, useAction, useLoad, when } from '../ui.tsx';

interface GiftRow {
  readonly id: number; readonly kind: string; readonly title: string; readonly message: string | null; readonly plot: string | null; readonly at: string;
  readonly seen: boolean; readonly cancelled: boolean; readonly canCancel: boolean; readonly to: string; readonly by: string | null;
}
const KIND: Readonly<Record<string, string>> = { coins: 'Tanga', decor: 'Bezak', set: 'To‘plam', salute: 'Salyut', house: 'Uy', tier: 'Level', design: 'Kottej', villa: 'Palma villa', lot: 'Lot' };

export function Gifts(): React.JSX.Element {
  const { isBusy, run } = useAction();
  const { data, error, reload } = useLoad(() => rpc<readonly GiftRow[]>('admin_gifts_list'));
  const cancel = (g: GiftRow): void => {
    if (!confirm(`«${g.title}» (${g.to}) bekor qilinsinmi?`)) return;
    void run(async () => {
      try { await rpc('admin_gift_cancel', { p_id: g.id }); } catch (e: unknown) { throw new Error(GIFT_ERRORS[errorText(e)] ?? errorText(e)); }
    }, 'Bekor qilindi').then(reload);
  };
  return (
    <>
      <p className="muted">Sovg‘a berish: Foydalanuvchilar → nik → «🎁 Sovg‘a qilish». Bekor qilish — faqat hali ishlatilmagan bezak yoki tanga.</p>
      <Table rows={data} error={error} rowKey={(g) => g.id} columns={[
        { head: 'Qachon', cell: (g) => when(g.at) }, { head: 'Kimga', cell: (g) => <b>{g.to}</b> }, { head: 'Tur', cell: (g) => <span className="tag">{KIND[g.kind] ?? g.kind}</span> },
        { head: 'Nima', cell: (g) => <>{g.title}{g.plot ? <span className="muted small"> · {g.plot}</span> : null}</> }, { head: 'Tabrik', cell: (g) => g.message ?? '—' },
        { head: 'Holat', cell: (g) => (g.cancelled ? <span className="tag failed">bekor</span> : g.seen ? <span className="tag owned">ko‘rdi</span> : <span className="tag pending">yangi</span>) },
        { head: 'Kim', cell: (g) => g.by ?? '—' },
        { head: '', cell: (g) => (g.canCancel ? <Btn kind="danger" disabled={isBusy} onClick={() => cancel(g)}>Bekor qilish</Btn> : null) },
      ]} />
    </>
  );
}
