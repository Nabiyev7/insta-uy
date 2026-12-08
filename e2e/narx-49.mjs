/** 49-qadam rasmlari va tekshiruvi → docs/chat/narx-49/: hamma narx 2 baravar arzon — do'kon (oddiy, premium, tanga paketlari),
 *  Palma villa oynasi, bot tovar kartasi va admin katalogi. Lokal "Hammasi ochiq", o'z portlarida, vaqtinchalik bazada.
 *  Ishga tushirish: node e2e/narx-49.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';

const out = path.join(root, 'docs/chat/narx-49');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const TG = 7_490_001;
const digits = (t) => Number(String(t ?? '').replace(/\D/g, ''));

const s = await startServers({ base: 8967, site: 5353, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const { open, register } = helpers(s);
const bot = (update) => fetch(`${s.API}/dev/telegram`, { method: 'POST', body: JSON.stringify(update) }).then((r) => r.json());
const browser = await launch();
try {
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } });
  await ctx.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'high'); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);

  // ---------- Oddiy akkaunt ----------
  const hovli = await page.evaluate(() => { const st = window.__app.getState(); return st.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && !st.houses.has(p.id)).id; });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), hovli);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, TG, 'narx_49');

  // ---------- 1. Do'kon: tanga bilan (oddiy bezaklar) ----------
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.getByRole('tab', { name: 'Tanga do‘koni' }).click();
  await page.locator('.sheet .good').first().waitFor({ timeout: 20_000 });
  // "Yangi" bo'limi: lyuks bezaklar (4 000 → 2 000, 2 000 → 1 000, 5 000 → 2 500, 3 000 → 1 500).
  const lines = (t) => t.split('\n').map((l) => l.trim()).filter(Boolean);
  const coinCards = Object.fromEntries((await page.locator('.sheet .good').allInnerTexts()).map((t) => [lines(t).find((l) => /[a-z]/.test(l) && !/levelda/i.test(l)) ?? '', t]));
  const want = { Pavilyon: 2000, 'Gril oshxona': 1000, 'Marmar favvora': 1500 };
  const got = Object.entries(want).map(([name, n]) => [name, n, digits(lines(coinCards[name] ?? '').at(-1))]);
  check(got.every(([, n, g]) => n === g), `oddiy (tanga) bezaklar yarmi: ${got.map(([name, , g]) => `${name}=${g}`).join(' ')}`);
  await page.waitForTimeout(800);
  await shot(page, '1-dokon-oddiy.jpg');

  // ---------- 2. Premium → Bezaklar (30–60 ⭐) ----------
  await page.getByRole('tab', { name: 'Premium' }).first().click();
  await page.getByRole('tab', { name: 'Bezaklar' }).click();
  await page.locator('.good.premium').first().waitFor({ timeout: 15_000 });
  const pb = await page.locator('.good.premium').evaluateAll((els) => els.map((e) => [e.dataset.id, e.querySelector('.cost')?.textContent?.replace(/\D/g, '')]));
  const PB = { pb_vertolyot: 60, pb_kino: 55, pb_raqs: 50, pb_shar: 45, pb_neon: 40, pb_mushak: 35, pb_prozhektor: 30 };
  check(Object.entries(PB).every(([id, st]) => pb.some(([x, v]) => x === id && Number(v) === st)), `premium bezaklar ⭐: ${pb.map(([x, v]) => `${x}=${v}`).join(' ')}`);
  await page.waitForFunction(() => [...document.querySelectorAll('.good.premium img')].slice(0, 6).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15_000 }).catch(() => undefined);
  await shot(page, '2-dokon-premium-bezaklar.jpg');

  // ---------- 3. Premium → Tangalar: 5 000 → 25 ⭐, 12 000 → 50 ⭐, 28 000 → 100 ⭐ ----------
  await page.getByRole('tab', { name: 'Tangalar' }).click();
  await page.waitForTimeout(600);
  const packText = await page.evaluate(() => document.body.innerText);
  const flat = packText.replace(/\s/g, '');
  // Karta: "5 000" (tanga) → "25" (⭐) ketma-ket.
  check(['500025', '1200050', '28000100'].every((x) => flat.includes(x)), 'tanga paketlari: 5 000 → 25 ⭐, 12 000 → 50 ⭐, 28 000 → 100 ⭐');
  await shot(page, '3-dokon-tanga-paketlari.jpg');

  // ---------- 4. Premium uylar → Palma villalari (75 / 50 ⭐) → villa oynasi ----------
  await page.getByRole('tab', { name: 'Premium uylar' }).click();
  await page.locator('.palma-villas .design-card').first().waitFor({ timeout: 20_000 });
  const villas = await page.locator('.palma-villas .design-card').evaluateAll((cards) => cards.map((c) => [c.dataset.id, c.querySelector('.design-price')?.textContent.replace(/\D/g, '') ?? '']));
  const VP = { V01: 75, V02: 50, V03: 50, V04: 75, V05: 75, V06: 50, V07: 50, V08: 75, V09: 50, V10: 50 };
  check(villas.length === 10 && villas.every(([id, p]) => Number(p) === VP[id]), `villa narxlari: ${villas.map(([id, p]) => `${id}=${p}`).join(' ')}`);
  const designs = await page.locator('.design-card:not(.palma-villas .design-card) .design-price').allTextContents().catch(() => []);
  if (designs.length) check(designs.map(digits).join(',') === '75,75,50', `kottejlar: ${designs.join(' | ')}`);
  await page.locator('.palma-villas .design-card[data-id="V08"] .show-fit').click();
  await page.waitForFunction(() => window.__app.getState().panel?.kind === 'palma', null, { timeout: 20_000 });
  await page.locator('.villa-take .local-buy').waitFor({ timeout: 20_000 });
  const buyText = await page.locator('.villa-take .local-buy').innerText();
  check(buyText.includes('75'), `villa oynasi (V08): "${buyText.replace(/\s+/g, ' ')}"`);
  await page.waitForTimeout(1200);
  await shot(page, '4-palma-villa-oynasi.jpg');

  // ---------- 5. Bot: tovar kartasi va do'kon tugmalari ----------
  const from = { id: TG, first_name: 'Sinov' };
  const say = (text) => bot({ message: { message_id: Date.now() % 1e6, from, chat: { id: TG, type: 'private' }, text } });
  const card = (r) => r.sent.map((m) => m.text ?? m.caption ?? '').join('\n');
  const pack = await say('/start buy_pack1');
  check(/·\s*25\s*⭐/.test(card(pack)), `bot: 5 000 tanga kartasi — 25 ⭐ (${card(pack).replace(/\s+/g, ' ').slice(0, 120)})`);
  const heli = await say('/start buy_d_pb_vertolyot');
  check(/·\s*60\s*⭐/.test(card(heli)), `bot: vertolyot kartasi — 60 ⭐ (${card(heli).replace(/\s+/g, ' ').slice(0, 120)})`);
  const menu = await say('/dokon');
  const btns = menu.sent.flatMap((m) => m.buttons ?? []).map((b) => b.text);
  check(btns.some((t) => t.includes('Salyut') && t.includes('25⭐')) && btns.some((t) => t.includes('5 000') && t.includes('25⭐')), `bot /dokon: ${btns.join(' | ')}`);

  // ---------- 6. Admin: katalog (Bezaklar) ----------
  const adm = await ctx.newPage();
  await adm.setViewportSize({ width: 1440, height: 900 });
  await adm.goto(s.ADMIN);
  await adm.getByLabel('Login').fill('admin');
  await adm.getByLabel('Parol').fill('admin12345');
  await adm.locator('button', { hasText: 'Kirish' }).click();
  await adm.locator('nav.side button', { hasText: 'Bezaklar' }).click();
  await adm.locator('main tbody tr').first().waitFor({ timeout: 30_000 });
  const price = async (id) => adm.locator('main tbody tr', { hasText: id }).first().locator('input[type=number]').first().inputValue().catch(() => '');
  const adminPrices = { fence_wood: await price('fence_wood'), gate_gold: await price('gate_gold'), lux_superkar: await price('lux_superkar') };
  check(adminPrices.fence_wood === '20' && adminPrices.gate_gold === '380' && adminPrices.lux_superkar === '3750', `admin katalog: ${JSON.stringify(adminPrices)}`);
  await shot(adm, '5-admin-katalog.jpg');

  check(errors.length === 0, `sahifa xatolari yo‘q (${errors.slice(0, 3).join(' | ')})`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) {
  console.error(`\n✗ ${failures.length} ta tekshiruv o‘tmadi`);
  process.exit(1);
}
console.log('\n✓ 49: hammasi o‘tdi');
