/** 31-qadam: 7 ta premium bezak — oxirigacha (sinov serveri, bot emulyatori, Stars) va telefon skrinshotlari.
 *  1) do'kon Premium → Bezaklar: "Obro‘" va "Do‘stlar bilan" guruhlari, ⭐ narxlar; 2) botda /start buy_d_pb_… → hisob-faktura (⭐) → to'lov;
 *  3) kichik hovliga vertolyot — "joy yetmaydi"; 4) villa hovlisida har bezak kunduzi va tunda, tomda neon nik; 5) "Mushak otish" — salyut, kuniga 1.
 *  Ishga tushirish: node e2e/premium-bezak.mjs [chiqish papkasi]  (sukut: docs/chat/premium-yangi, fayllar sayt-pb-*.jpg). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers, waitFor } from './harness.mjs';

const out = process.argv[2] ?? path.join(root, 'docs/chat/premium-yangi');
mkdirSync(out, { recursive: true });
const server = await startServers({ base: 8837, site: 5223 });
const browser = await launch();
const { SITE, API, call, tgToken, service } = server;
const { open, register } = helpers(server);
const TG = 7_000_031;
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, `sayt-pb-${name}.jpg`), type: 'jpeg', quality: 78 });
const bot = (update) => fetch(`${API}/dev/telegram`, { method: 'POST', body: JSON.stringify(update) }).then((r) => r.json());
const from = { id: TG, first_name: 'Sinov' };
const ITEMS = ['vertolyot', 'kino', 'raqs', 'shar', 'neon', 'mushak', 'prozhektor'];
const STARS = { vertolyot: 60, kino: 55, raqs: 50, shar: 45, neon: 40, mushak: 35, prozhektor: 30 }; // 49: yarmi
let msg = 10;
/** Bot orqali to'liq xarid: /start buy_… → hisob-faktura → pre_checkout → to'lov. */
const buyInBot = async (code) => {
  let r = await bot({ message: { message_id: ++msg, from, chat: { id: TG, type: 'private' }, text: `/start buy_${code}` } });
  // Avval tovar kartasi ("To'lash" tugmasi), keyin hisob-faktura.
  const pay = r.sent.flatMap((m) => m.buttons ?? []).find((b) => b.data?.startsWith('pay:'));
  if (pay) r = await bot({ callback_query: { id: `c${msg}`, from, data: pay.data } });
  const inv = r.sent.map((m) => m.text).find((t) => t?.startsWith('invoice:'));
  if (!inv) throw new Error(`hisob-faktura yo'q: ${code} — ${JSON.stringify(r.sent.map((m) => m.text))}`);
  const [, order, stars] = inv.split(':');
  await bot({ pre_checkout_query: { id: `pc${msg}`, from, currency: 'XTR', total_amount: Number(stars), invoice_payload: order } });
  await bot({ message: { message_id: ++msg, from, chat: { id: TG, type: 'private' }, successful_payment: { currency: 'XTR', total_amount: Number(stars), invoice_payload: order, telegram_payment_charge_id: `e2e-pb-${msg}` } } });
  return Number(stars);
};

try {
  const admin = await server.adminToken();
  for (const [k, v] of [['payments_enabled', true], ['payments_stars', true], ['premium_house_enabled', true]]) await call('admin_setting', { p_key: k, p_value: v }, admin);

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'mid'); localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  const hovli = await page.evaluate(() => { const s = window.__app.getState(); return s.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && !s.houses.has(p.id)).id; });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), hovli);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, TG, 'pbezak_sinov');
  const me = await tgToken(TG);
  await call('my_claim', { p_plot: hovli }, me);

  // Villa (5-level, pulga) — katta bezaklar uchun.
  const villa = await page.evaluate(() => {
    const s = window.__app.getState();
    const openIds = new Set(s.boot.districts.filter((d) => d.open).map((d) => d.id));
    return s.plan.plots.filter((p) => p.type === 'villa' && !s.houses.has(p.id) && p.rot === 0).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)).find((p) => openIds.has(p.districtId))?.id
      ?? s.plan.plots.find((p) => p.type === 'villa' && p.rot === 0 && !s.houses.has(p.id)).id;
  });
  const district = await page.evaluate((id) => window.__app.getState().plotById.get(id).districtId, villa);
  for (let d = 1; d <= district; d++) await call('admin_district', { p_id: d, p_open: true }, admin);
  const o = await call('svc_stars_order', { p_telegram: TG, p_kind: 'plot', p_payload: { plot: villa, tier: 5 } }, service);
  if (!o.id) throw new Error(`villa buyurtmasi: ${JSON.stringify(o)}`);
  await call('svc_payment', { p_provider: 'stars', p_external: `e2e-villa-${Date.now()}`, p_amount: o.stars, p_order: o.id }, service);

  // 1) Do'kon: Premium → Bezaklar.
  await page.reload();
  await page.waitForFunction(() => window.__app?.getState().profile?.plots.length >= 2, null, { timeout: 60_000 });
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.getByRole('tab', { name: 'Premium' }).click();
  await page.getByRole('tab', { name: 'Bezaklar' }).click();
  await page.locator('.good-group').first().waitFor({ timeout: 15_000 });
  const groups = await page.locator('.group-title').allTextContents();
  check(groups.join(',') === 'Obro‘,Do‘stlar bilan', `guruhlar: ${groups.join(', ')}`);
  const cards = await page.locator('.good.premium').evaluateAll((els) => els.map((e) => [e.dataset.id, e.querySelector('.cost')?.textContent?.replace(/\D/g, '')]));
  check(ITEMS.every((c) => cards.some(([id, s]) => id === `pb_${c}` && Number(s) === STARS[c])), `kartalar va ⭐ narxlar: ${JSON.stringify(cards)}`);
  await page.waitForFunction(() => [...document.querySelectorAll('.good.premium img')].slice(0, 6).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15_000 });
  await shot(page, 'dokon');
  await page.locator('.good.premium').first().hover().catch(() => undefined);

  // 2) Bot: har bezak Stars bilan.
  for (const c of ITEMS) check(await buyInBot(`d_pb_${c}`) === STARS[c], `botda ${c}: ${STARS[c]} ⭐`);
  const paid = await call('my_paid_decor', {}, me);
  check(ITEMS.every((c) => paid[`pb_${c}`] === 1), `sotib olindi: ${JSON.stringify(paid)}`);

  // 3) Kichik hovliga vertolyot — joy yetmaydi (bazada va bezash oynasida).
  const noRoom = await call('my_place_decor', { p_plot: hovli, p_places: { old_hovli_chap: 'pb_vertolyot' } }, me);
  check(JSON.stringify(noRoom).includes('no_room'), `kichik hovli: ${JSON.stringify(noRoom).slice(0, 80)}`);
  await page.evaluate(async () => { await window.__app.getState().refreshProfile?.(); });
  await page.reload();
  await page.waitForFunction(() => window.__app?.getState().profile?.plots.length >= 2, null, { timeout: 60_000 });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'yard', id: x } }), hovli);
  await page.locator('.yard-map, .spot-panel, .sheet').first().waitFor({ timeout: 15_000 });
  await page.locator('g.spot[aria-label*="Old hovli, chapda"]').click();
  await page.waitForTimeout(500);
  const roomText = await page.locator('.spot-panel').innerText().catch(() => '');
  check(roomText.includes('Joy yetmaydi'), `bezash oynasida "Joy yetmaydi": ${roomText.replace(/\s+/g, ' ').slice(0, 120)}`);
  await shot(page, 'joy-yetmaydi');

  // 4) Villa: har bezak kunduzi va tunda (tomda neon nik).
  const view = (plot, kind) => page.evaluate(({ id, kind: k }) => {
    const s = window.__app.getState();
    const p = s.plotById.get(id);
    const a = (p.rot * Math.PI) / 2;
    const toW = (lx, lz) => [p.x + lx * Math.cos(a) + lz * Math.sin(a), p.z - lx * Math.sin(a) + lz * Math.cos(a)];
    const [tx, tz] = k === 'neon' ? toW(0, -7.5 * (p.d / 34)) : toW(-5.6 * (p.w / 25), 8.6 * (p.d / 34));
    const ty = k === 'neon' ? 9 : k === 'shar' ? 4 : k === 'mushak' ? 9 : 1.5;
    const dist = k === 'mushak' ? 34 : k === 'neon' ? 22 : 17;
    const [cx, cz] = toW(-5.6 * (p.w / 25) - dist * 0.55, 8.6 * (p.d / 34) + dist);
    window.__app.setState({ panel: null, cheer: null });
    window.__director.pose = { x: cx, y: k === 'mushak' ? 16 : 11, z: cz, tx, ty, tz };
  }, { id: plot, kind });
  for (const c of ITEMS) {
    const places = c === 'neon' ? { roof: 'pb_neon' } : { old_hovli_chap: `pb_${c}`, roof: 'pb_neon' };
    const r = await call('my_place_decor', { p_plot: villa, p_places: places }, me);
    check(r === null || r === '' || !r?.message, `villaga ${c} qo'yildi ${r ? JSON.stringify(r).slice(0, 60) : ''}`);
    await page.evaluate(async () => { await window.__refreshHouses(); });
    await page.waitForFunction((d) => window.__app.getState().houses.get(d.plot)?.decor.some((x) => x.endsWith(d.id)), { plot: villa, id: `pb_${c}` }, { timeout: 20_000 });
    await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.includes('premium-kit.glb')), null, { timeout: 20_000 });
    await view(villa, c);
    for (const [time, day] of [['kun', 0.42], ['tun', 0.95]]) {
      await page.evaluate((d) => { window.__director.dayFraction = d; }, day);
      if (c === 'mushak' && time === 'tun') await page.evaluate((id) => window.__startFireworks?.(id), villa);
      await page.waitForTimeout(c === 'mushak' && time === 'tun' ? 1400 : 1800);
      await shot(page, `${c}-${time}`);
    }
  }
  await page.evaluate(() => { window.__director.pose = null; window.__director.dayFraction = null; });

  // 5) Mushak otish: uy oynasidagi tugma (kuniga 1).
  await call('my_place_decor', { p_plot: villa, p_places: { old_hovli_chap: 'pb_mushak', roof: 'pb_neon' } }, me);
  await page.evaluate(async () => { await window.__refreshHouses(); await window.__app.getState().refreshProfile?.(); });
  await page.reload();
  await page.waitForFunction(() => window.__app?.getState().profile?.plots.length >= 2, null, { timeout: 60_000 });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), villa);
  const fire = page.getByRole('button', { name: 'Mushak otish' });
  await fire.waitFor({ timeout: 15_000 });
  await fire.click();
  await waitFor(() => page.evaluate((id) => window.__app.getState().fireworks.has(id), villa), 'salyut boshlandi', 10_000);
  check(true, '"Mushak otish" — salyut boshlandi');
  const again = await call('my_fireworks', { p_plot: villa }, me);
  check(JSON.stringify(again).includes('fireworks_today'), `kuniga 1 marta: ${JSON.stringify(again).slice(0, 80)}`);
  check(errors.length === 0, `brauzer xatolari yo'q: ${errors.slice(0, 3).join(' | ')}`);
} finally {
  await browser.close();
  await server.stop();
}
console.log(failures.length === 0 ? `\nHammasi o'tdi. Skrinshotlar: ${out}` : `\nXato: ${failures.length}\n${failures.join('\n')}`);
process.exit(failures.length === 0 ? 0 : 1);
