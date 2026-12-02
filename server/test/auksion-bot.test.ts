/** 36-qadam: binolar auksioni — bot orqali to'liq oqim: so'rov → egasi /auksion → stavka (Stars) → oshirish → avtomatik qaytarish → cron: g'olib, xabarlar, kanal. */
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { openDb } from '../dev/db.ts';
import { createEmulator, makeKeys } from '../dev/supabase-emu.ts';
import { handle } from '../src/app.ts';
import { auctionTick, bidOptions, lotButtons, lotText, whenText } from '../src/auction.ts';
import { flushChannel, flushOutbox } from '../src/telegram.ts';
import { supabaseBackend } from '../src/supabase.ts';
import type { Ctx, Env, Telegram, TgButton } from '../src/types.ts';

const keys = makeKeys('test-secret');
const ENV: Env = {
  SUPABASE_URL: 'http://emu', SUPABASE_SERVICE_KEY: keys.service, SITE_URL: 'https://shahar.test', ALLOWED_ORIGINS: 'https://shahar.test', HASH_SECRET: 'h',
  TELEGRAM_BOT: 'shahar_bot', ADMIN_URL: 'https://admin.test', TELEGRAM_WEBHOOK_SECRET: 'wh', ADMIN_TELEGRAM_ID: '1', DEV: '1',
};
let db: PGlite;
let emu: (req: Request) => Promise<Response>;
const sent: { chat: number | string; text: string; buttons?: readonly TgButton[] }[] = [];
const refunds: string[] = [];
const tg: Telegram = {
  send: async (chat, text, buttons) => { sent.push({ chat, text, ...(buttons ? { buttons } : {}) }); },
  answer: async (_id, text) => { sent.push({ chat: 0, text }); },
  video: async () => undefined,
  isMember: async () => false,
  invoice: async (chat, title, _d, payload, stars) => { sent.push({ chat, text: `invoice:${payload}:${stars}:${title}` }); },
  preCheckout: async (_id, isOk) => { sent.push({ chat: 0, text: `precheckout:${String(isOk)}` }); },
  refundStars: async (user, charge) => { refunds.push(`${user}:${charge}`); },
  document: async () => undefined,
  sendId: async () => null,
  photo: async () => null,
  download: async () => null,
};
const emuFetch: typeof fetch = (input, init) => emu(new Request(input as string, init));
const ctx = (): Ctx => ({ env: ENV, db: supabaseBackend(ENV, emuFetch), tg, ip: '10.0.1.1', fetch: emuFetch });
const call = async (p: string, body: unknown): Promise<Record<string, unknown>> => {
  const res = await handle(new Request(`https://api.test${p}`, { method: 'POST', body: JSON.stringify(body), headers: { 'x-telegram-bot-api-secret-token': 'wh' } }), ctx(), () => undefined);
  const text = await res.text();
  return text.startsWith('{') ? (JSON.parse(text) as Record<string, unknown>) : {};
};
const say = (id: number, text: string): Promise<unknown> => call('/telegram/webhook', { message: { message_id: 1, from: { id, first_name: 'S' }, chat: { id, type: 'private' }, text } });
const press = (id: number, data: string): Promise<unknown> => call('/telegram/webhook', { callback_query: { id: 'q', from: { id, first_name: 'S' }, data } });
const sql = async (q: string, p: unknown[] = []): Promise<Record<string, unknown>[]> => (await db.query<Record<string, unknown>>(q, p)).rows;
/** Bot orqali akkaunt va bepul uy. */
const botUser = async (id: number, nick: string): Promise<void> => {
  await say(id, '/start login');
  await say(id, nick);
  await press(id, 'nick_ok');
  const uid = (await sql('select user_id from profiles where telegram_id = $1', [id]))[0]!.user_id;
  const plot = (await sql("select id from plots p where type = 'hovli' and not exists (select 1 from plot_state s where s.plot_id = p.id) order by id limit 1"))[0]!.id;
  await sql("insert into plot_state (plot_id, status, owner, instagram) values ($1, 'owned', $2, $3)", [plot, uid, nick]);
};
let charge = 0;
/** Hisob-fakturani to'lash: pre_checkout → successful_payment. */
const payInvoice = async (id: number, invoice: string): Promise<string> => {
  const [, order, stars] = invoice.split(':');
  await call('/telegram/webhook', { pre_checkout_query: { id: 'pc', from: { id, first_name: 'S' }, currency: 'XTR', total_amount: Number(stars), invoice_payload: order } });
  const ok = sent.at(-1)!.text;
  const ch = `ch${++charge}`;
  if (ok === 'precheckout:true') await call('/telegram/webhook', { message: { message_id: 2, from: { id, first_name: 'S' }, chat: { id, type: 'private' }, successful_payment: { currency: 'XTR', total_amount: Number(stars), invoice_payload: order, telegram_payment_charge_id: ch } } });
  return `${ok}|${ch}`;
};
/** Cron'ning auksion qismi: tugash/eslatma, qaytarish, xabarlar, kanal. */
const tick = async (): Promise<void> => { await auctionTick(ctx()); await flushOutbox(ctx()); await flushChannel(ctx()); };
const lastInvoice = (): string => [...sent].reverse().find((m) => m.text.startsWith('invoice:'))!.text;

beforeAll(async () => {
  db = await openDb();
  emu = createEmulator(db, keys, path.join(tmpdir(), `shahar-auk-${process.pid}`));
  for (const k of ['payments_enabled', 'payments_stars']) await sql('update settings set value = $2 where key = $1', [k, 'true']);
  await sql("update settings set value = jsonb_set(value, '{requests}', '2') where key = 'auction'");
  await sql("update lots set for_sale = true where id = 'M3_maktab'");
  await botUser(1, 'egasi_admin');
  await sql("update profiles set role = 'admin' where telegram_id = 1");
  await sql('insert into private.owner (id, telegram_id) values (true, 1) on conflict (id) do update set telegram_id = 1');
  await botUser(101, 'ali_bino');
  await botUser(102, 'vali_bino');
});

describe('bot: auksion', () => {
  test('kartasi matni va tugmalari', () => {
    const base = { id: 'X', uz: 'Maktab', ru: 'Школа', title: null, owner: null, forSale: true, requests: 3, need: 15, mine: false, leading: false, auction: null };
    expect(lotText(base, 'uz')).toContain('3/15');
    expect(lotButtons(base, 'uz', 'https://s').map((b) => b.data ?? b.webApp)).toEqual(['lreq:X', 'https://s/?bino=X&til=uz']);
    const open = { ...base, auction: { id: 7, endsAt: '2026-12-02T10:00:00Z', min: 120, step: 10, top: 110, leader: 'ali' } };
    expect(lotButtons(open, 'uz', 'https://s').map((b) => b.data).filter(Boolean)).toEqual(['bid:7:120', 'bid:7:170', 'bid:7:220']);
    expect(lotText(open, 'ru')).toContain('@ali');
    expect(bidOptions(100, 10)).toEqual([100, 150, 200]);
    expect(whenText('2026-12-02T10:05:00Z')).toBe('02.12 15:05');
  });

  test('so‘rov → /auksion → stavka → oshirish (pul qaytadi) → g‘olib', async () => {
    await press(101, 'lreq:M3_maktab');
    expect(sent.some((m) => m.text.includes('1/2'))).toBe(true);
    await press(102, 'lreq:M3_maktab');
    // Chegaraga yetdi: egasiga (cron → outbox) "narx kiriting" xabari.
    await tick();
    expect(sent.some((m) => m.chat === 1 && m.text.includes('/auksion M3_maktab'))).toBe(true);
    // Boshqa odam ocholmaydi; egasi ochadi.
    await say(101, '/auksion M3_maktab 100');
    expect((await sql("select count(*)::int as n from auctions where lot_id = 'M3_maktab'"))[0]!.n).toBe(0);
    await say(1, '/auksion M3_maktab 100');
    const auction = Number((await sql("select id from auctions where lot_id = 'M3_maktab'"))[0]!.id);

    // Ali: kartadan 100 ⭐ stavka.
    await say(101, '/start lot_M3_maktab');
    expect(sent.at(-1)!.buttons!.map((b) => b.data)).toContain(`bid:${auction}:100`);
    await press(101, `bid:${auction}:100`);
    const aliInv = lastInvoice();
    expect(aliInv).toMatch(/:100:Stavka: Maktab/);
    const [aliOk, aliCharge] = (await payInvoice(101, aliInv)).split('|');
    expect(aliOk).toBe('precheckout:true');

    // Vali ham 100 ⭐ uchun buyurtma ochgan edi (eski) — Ali to'lagach pre_checkout rad etiladi.
    await sql("update auctions set step = 10 where id = $1", [auction]);
    await press(102, `bid:${auction}:110`);
    const valiInv = lastInvoice();
    await press(101, `bid:${auction}:120`); // Ali o'zi yetakchi — buyurtma ochilmaydi
    expect(lastInvoice()).toBe(valiInv);
    expect(sent.at(-1)!.text).toContain('yetakchisiz');
    await press(102, `bid:${auction}:90`); // eski tugma: past stavka — tushunarli xabar
    expect(sent.at(-1)!.text).toContain('Stavka past');
    expect((await payInvoice(102, valiInv)).startsWith('precheckout:true')).toBe(true);
    // Ali oshirib yuborildi: Stars darhol qaytdi.
    expect(refunds).toEqual([`101:${aliCharge}`]);
    await tick();
    expect(sent.some((m) => m.chat === 101 && m.text.includes('@vali_bino 110') && m.buttons?.some((b) => b.data === 'lot:M3_maktab'))).toBe(true);

    // Tugadi: g'olib Vali, kanalga post.
    await sql('update auctions set ends_at = now() - interval \'1 second\' where id = $1', [auction]);
    await tick();
    expect((await sql("select p.instagram from lots l join profiles p on p.user_id = l.owner where l.id = 'M3_maktab'"))[0]!.instagram).toBe('vali_bino');
    expect(sent.some((m) => m.chat === 102 && m.text.includes('Tabriklaymiz'))).toBe(true);
    expect(sent.some((m) => m.chat === '@citylanduz' && m.text.includes('@vali_bino') && m.text.includes('110'))).toBe(true);
    await say(101, '/start lot_M3_maktab');
    expect(sent.at(-1)!.text).toContain('Egasi: @vali_bino');
  });
});
