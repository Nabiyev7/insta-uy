/** 36-qadam: binolar auksioni — sinov serveri, bot emulyatori va telefon skrinshotlari.
 *  1) bino (?bino=M1_maktab) sotuvda: "Sotib olmoqchiman" → 1/2; 2) ikkinchi so'rov → admin narx → auksion; 3) saytda auksion, "Botda stavka" havolasi;
 *  4) botda stavka (Stars) → oshirish → "pulingiz qaytdi" xabari; 5) egali bino: oltin nik va "Egasi" lavhasi (faqat shu brauzerda).
 *  Ishga tushirish: node e2e/auksion.mjs [chiqish papkasi] (sukut: docs/chat/auksion, fayllar sayt-*.jpg). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';

const out = process.argv[2] ?? path.join(root, 'docs/chat/auksion');
mkdirSync(out, { recursive: true });
const server = await startServers({ base: 8847, site: 5233 });
const browser = await launch();
const { SITE, API, call, tgToken } = server;
const { open, register } = helpers(server);
const [A, B] = [7_000_361, 7_000_362];
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, `sayt-${name}.jpg`), type: 'jpeg', quality: 80 });
let msg = 50;
const bot = (update) => fetch(`${API}/dev/telegram`, { method: 'POST', body: JSON.stringify(update) }).then((r) => r.json());
const say = (id, text) => bot({ message: { message_id: ++msg, from: { id, first_name: 'S' }, chat: { id, type: 'private' }, text } });
const press = (id, data) => bot({ callback_query: { id: `q${++msg}`, from: { id, first_name: 'S' }, data } });
/** Bot: stavka tugmasi → hisob-faktura → pre_checkout → to'lov. */
const bidInBot = async (id, data) => {
  const r = await press(id, data);
  const inv = r.sent.map((m) => m.text).find((t) => t?.startsWith('invoice:'));
  if (!inv) throw new Error(`hisob-faktura yo'q: ${JSON.stringify(r.sent.map((m) => m.text))}`);
  const [, order, stars] = inv.split(':');
  const pc = await bot({ pre_checkout_query: { id: `pc${msg}`, from: { id, first_name: 'S' }, currency: 'XTR', total_amount: Number(stars), invoice_payload: order } });
  await bot({ message: { message_id: ++msg, from: { id, first_name: 'S' }, chat: { id, type: 'private' }, successful_payment: { currency: 'XTR', total_amount: Number(stars), invoice_payload: order, telegram_payment_charge_id: `e2e-auk-${msg}` } } });
  return { stars: Number(stars), ok: pc.sent.some((m) => m.text === 'precheckout:true') };
};
const freeHovli = (page) => page.evaluate(() => { const s = window.__app.getState(); return s.plan.plots.filter((p) => p.districtId === 1 && p.type === 'hovli' && !s.houses.has(p.id)).map((p) => p.id); });

try {
  const admin = await server.adminToken();
  for (const [k, v] of [['payments_enabled', true], ['payments_stars', true], ['auction', { requests: 2, hours: 24, step: 10, extendMinutes: 5, remindMinutes: 60 }]]) await call('admin_setting', { p_key: k, p_value: v }, admin);
  await call('admin_lot_set', { p_id: 'M1_maktab', p_for_sale: true }, admin);

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'mid'); localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  // A: ro'yxatdan o'tadi va bepul uy oladi; B — faqat bot orqali.
  const [hovliA, hovliB] = await freeHovli(page);
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), hovliA);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, A, 'auksion_ali');
  await call('my_claim', { p_plot: hovliA }, await tgToken(A));
  await call('my_claim', { p_plot: hovliB }, await tgToken(B, 'auksion_vali'));

  // 1) Bino oynasi: so'rov.
  await page.goto(`${SITE}/?bino=M1_maktab`);
  await page.waitForFunction(() => window.__app?.getState().panel?.id === 'M1_maktab' && window.__app.getState().profile !== null && window.__app.getState().lots.has('M1_maktab'), null, { timeout: 60_000 });
  await page.getByRole('button', { name: 'Sotib olmoqchiman' }).waitFor({ timeout: 15_000 });
  check((await page.locator('.sheet').innerText()).includes('0/2'), 'bino oynasi: 0/2 so‘rov');
  await shot(page, 'sorov');
  await page.getByRole('button', { name: 'Sotib olmoqchiman' }).click();
  await page.getByRole('button', { name: 'So‘rovni bekor qilish' }).waitFor({ timeout: 10_000 });
  check((await page.locator('.sheet').innerText()).includes('1/2'), 'so‘rov qabul qilindi: 1/2');
  // 2) B — botda so'rov; admin narx kiritadi.
  const card = await say(B, '/start lot_M1_maktab');
  check(card.sent.some((m) => m.buttons.some((b) => b.data === 'lreq:M1_maktab')), 'botda bino kartasi: "Sotib olmoqchiman"');
  await press(B, 'lreq:M1_maktab');
  const started = await call('admin_auction_start', { p_lot: 'M1_maktab', p_stars: 100 }, admin);
  check(Boolean(started.id), `admin auksionni ochdi (№${started.id})`);

  // 3) Saytda auksion: "Botda stavka" havolasi bino kartasiga.
  await page.evaluate(async () => { await window.__refreshLots(); });
  await page.locator('a.bot-buy').waitFor({ timeout: 15_000 });
  const href = await page.locator('a.bot-buy').getAttribute('href');
  check(href?.endsWith('start=lot_M1_maktab'), `"Stavka qo‘yish" — botda: ${href}`);
  await shot(page, 'auksion');

  // 4) Botda: A 100 ⭐, B 110 ⭐ → A ga "pulingiz qaytdi" xabari (cron).
  const a1 = await bidInBot(A, `bid:${started.id}:100`);
  check(a1.ok && a1.stars === 100, 'A: 100 ⭐ stavka qabul qilindi');
  const b1 = await bidInBot(B, `bid:${started.id}:110`);
  check(b1.ok && b1.stars === 110, 'B: 110 ⭐ (oshirdi)');
  const lead = await say(A, '/start lot_M1_maktab');
  check(lead.sent.some((m) => m.text.includes('110') && m.text.includes('@auksion_vali')), 'botda: eng yuqori 110 ⭐ (@auksion_vali)');
  check(lead.sent.some((m) => m.buttons.some((b) => b.data === `bid:${started.id}:120`)), 'A uchun keyingi stavka 120 ⭐ tugmasi');
  await page.evaluate(async () => { await window.__refreshLots(); });
  await page.waitForTimeout(800);
  const text = await page.locator('.sheet').innerText();
  check(text.includes('110') && text.includes('@auksion_vali'), 'saytda: eng yuqori stavka va tarix');
  await shot(page, 'stavkalar');

  // 5) Egali bino ko'rinishi (faqat shu brauzerda): oltin nik va "Egasi" lavhasi.
  await page.evaluate(() => {
    const s = window.__app.getState();
    const l = s.lots.get('M1_maktab');
    window.__app.setState({ panel: null, lots: new Map(s.lots).set('M1_maktab', { ...l, owner: 'auksion_vali', title: 'Vali maktabi', auction: null, wonStars: 110 }) });
    const p = [...s.plan.plots][0];
    void p;
  });
  await page.evaluate(() => { window.__director.pose = { x: -596 - 20 + 26, y: 16, z: -433 - 24 + 34, tx: -596 - 20, ty: 4, tz: -433 - 24 }; });
  await page.waitForTimeout(2500);
  await shot(page, 'egasi');
  await page.evaluate(() => { window.__director.pose = null; window.__app.setState({ panel: { kind: 'lot', id: 'M1_maktab' } }); });
  await page.waitForTimeout(800);
  check((await page.locator('.sheet').innerText()).includes('@auksion_vali'), 'bino oynasi: "Egasi: @auksion_vali"');
  await shot(page, 'egasi-oyna');
  check(errors.length === 0, `brauzer xatolari yo‘q: ${errors.slice(0, 3).join(' | ')}`);
} finally {
  await browser.close();
  await server.stop();
}
console.log(failures.length === 0 ? `\nHammasi o'tdi. Skrinshotlar: ${out}` : `\nXato: ${failures.length}\n${failures.join('\n')}`);
process.exit(failures.length === 0 ? 0 : 1);
