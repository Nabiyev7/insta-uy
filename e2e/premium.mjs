/** 30-qadam: dizaynli premium uylar — sotib olish oqimi oxirigacha (sinov serveri, bot emulyatori, Stars to'lovi) va telefon skrinshotlari.
 *  1) bo'sh villa uchastkasi oynasida "Dizaynli uylar" kartalari, "Ko‘rish" (3D shu joyda);
 *  2) "Olish" → botda /start buy_hd_<uchastka>_<dizayn> → hisob-faktura (⭐) → to'lov → uy darhol, "Premium", tabrik;
 *  3) do'kon Premium → Uylar kartalari; 4) uchala uy kunduzi va kechasi.
 *  Ishga tushirish: node e2e/premium.mjs [chiqish papkasi]  (sukut: docs/chat/premium-yangi, fayllar sayt-*.png). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers, waitFor } from './harness.mjs';

const out = process.argv[2] ?? path.join(root, 'docs/chat/premium-yangi');
mkdirSync(out, { recursive: true });
const server = await startServers({ base: 8827, site: 5213 });
const browser = await launch();
const { SITE, API, call } = server;
const { open, register } = helpers(server);
const TG = 7_000_030;
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, `sayt-${name}.png`) });
const bot = (update) => fetch(`${API}/dev/telegram`, { method: 'POST', body: JSON.stringify(update) }).then((r) => r.json());
const from = { id: TG, first_name: 'Sinov' };

try {
  const admin = await server.adminToken();
  for (const [k, v] of [['premium_designs_enabled', true], ['payments_enabled', true], ['payments_stars', true]]) await call('admin_setting', { p_key: k, p_value: v }, admin);

  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'mid'); localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const page = await ctx.newPage();
  await open(page);
  // Ro'yxatdan o'tish (bo'sh hovli oynasidagi "bepul uy" tugmasi kirish oynasini ochadi).
  const hovli = await page.evaluate(() => { const s = window.__app.getState(); return s.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && !s.houses.has(p.id)).id; });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), hovli);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, TG, 'premium_sinov');

  // Ochiq tumandagi, markazga eng yaqin bo'sh villa uchastkasi (bo'lmasa — tuman ochiladi).
  const pickVilla = () => page.evaluate(() => {
    const s = window.__app.getState();
    const openIds = new Set(s.boot.districts.filter((d) => d.open).map((d) => d.id));
    const list = s.plan.plots.filter((p) => p.type === 'villa' && !s.houses.has(p.id)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    const free = list.find((p) => openIds.has(p.districtId));
    return free ? { id: free.id, district: null } : { id: list[0].id, district: list[0].districtId };
  });
  let villa = await pickVilla();
  if (villa.district !== null) {
    // Tumanlar markazdan tashqariga ketma-ket ochiladi (ichkisi avval).
    for (let d = 1; d <= villa.district; d++) await call('admin_district', { p_id: d, p_open: true }, admin);
    await page.reload();
    await page.waitForFunction(() => window.__app?.getState().boot !== null && window.__app.getState().profile !== null, null, { timeout: 60_000 });
    villa = await pickVilla();
  }
  await page.goto(`${SITE}/?uy=${villa.id}`);
  await page.waitForFunction((id) => window.__app?.getState().panel?.id === id && window.__app.getState().profile !== null, villa.id, { timeout: 60_000 });
  const cards = page.locator('.design-card');
  await cards.first().waitFor({ timeout: 20_000 }).catch(async (e) => {
    await shot(page, 'xato');
    console.log('OYNA:', await page.locator('.sheet').first().innerText().catch(() => '—'), JSON.stringify(await page.evaluate(() => ({ s: window.__app.getState().boot?.settings?.premium_designs_enabled, panel: window.__app.getState().panel }))));
    throw e;
  });
  check(await cards.count() === 3, 'uchastka oynasida 3 ta dizayn kartasi');
  const prices = await cards.locator('.design-price').allTextContents();
  check(prices.map((p) => p.replace(/\D/g, '')).join(',') === '75,75,50', `narxlar (49) 75/75/50 ⭐ (${prices.join(' | ')})`);
  await page.waitForFunction(() => [...document.querySelectorAll('.design-card img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15_000 });
  await shot(page, 'uchastka-oynasi');

  // Ko'rish: shu uchastkada 3D (model alohida fayldan yuklanadi).
  await cards.nth(1).getByRole('button', { name: 'Ko‘rish' }).click();
  await page.waitForFunction(() => window.__app.getState().designPreview?.design === 'p_shale');
  await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => r.name.includes('premium-kit.glb')), null, { timeout: 20_000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.__app.setState({ panel: null }));
  await page.waitForTimeout(800);
  await shot(page, 'korish-shale');
  check(await page.evaluate(() => window.__app.getState().designPreview === null), 'oyna yopilganda ko‘rish ham yopiladi');

  // Olish: tugma botga chuqur havola.
  await page.goto(`${SITE}/?uy=${villa.id}`);
  await cards.first().waitFor({ timeout: 20_000 });
  const href = await cards.nth(0).locator('a.bot-buy').getAttribute('href');
  check(href?.endsWith(`start=buy_hd_${villa.id}_villa`), `"Olish" — botda: ${href}`);
  await cards.nth(0).locator('a.bot-buy').evaluate((a) => { a.addEventListener('click', (e) => e.preventDefault(), { once: true }); a.click(); });
  check(await page.evaluate(() => window.__app.getState().designPending?.design === 'p_villa'), 'saytda kutilayotgan xarid eslab qolindi');

  // Bot: /start buy_… → hisob-faktura → pre-checkout → to'lov.
  const r = await bot({ message: { message_id: 2, from, chat: { id: TG, type: 'private' }, text: `/start buy_hd_${villa.id}_villa` } });
  const inv = r.sent.map((m) => m.text).find((t) => t.startsWith('invoice:'));
  check(Boolean(inv), `botda hisob-faktura: ${inv}`);
  const [, order, stars, title] = inv.split(':');
  check(stars === '75' && title === 'Zamonaviy kottej', 'hisob-faktura: 75 ⭐, "Zamonaviy kottej"');
  await bot({ pre_checkout_query: { id: 'pc1', from, currency: 'XTR', total_amount: Number(stars), invoice_payload: order } });
  await bot({ message: { message_id: 3, from, chat: { id: TG, type: 'private' }, successful_payment: { currency: 'XTR', total_amount: Number(stars), invoice_payload: order, telegram_payment_charge_id: `e2e-${Date.now()}` } } });

  // Sayt: uy shaharda paydo bo'ladi (yangilanish) → tabrik, "Premium".
  await page.evaluate(() => window.__app.setState({ panel: null }));
  await waitFor(() => page.evaluate(async (id) => {
    await window.__refreshHouses();
    return window.__app.getState().houses.get(id)?.design === 'p_villa';
  }, villa.id), 'dizaynli uy shaharda', 90_000);
  await page.waitForFunction(() => window.__app.getState().cheer?.isBuilt === true, null, { timeout: 60_000 });
  check(true, 'to‘lovdan keyin uy darhol — tabrik kartasi');
  await page.waitForTimeout(1200);
  await shot(page, 'tabrik');
  await page.evaluate((id) => window.__app.setState({ cheer: null, panel: { kind: 'plot', id } }), villa.id);
  await page.waitForTimeout(800);
  check(await page.locator('.tag.gold', { hasText: 'Premium' }).count() > 0, 'uy oynasida "Premium · Zamonaviy kottej"');
  check(await page.getByText('kuchaytirish', { exact: false }).count() === 0, 'kuchaytirish tugmasi yo‘q');
  await shot(page, 'uy-oynasi');

  // Do'kon: Premium → Uylar.
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.getByRole('tab', { name: 'Premium' }).click();
  await page.getByRole('tab', { name: 'Uylar' }).click();
  await page.locator('.design-card').first().waitFor({ timeout: 10_000 });
  check(await page.locator('.design-card:not(.palma-villas .design-card)').count() === 3, 'do‘konda 3 ta kottej kartasi (Palma villalari alohida)');
  await shot(page, 'dokon');

  // Kunduzi va kechasi: uchala dizayn yonma-yon villa uchastkalarida (ko'rish holatida), kamera aniq joyda.
  for (const [design, name] of [['p_villa', 'villa'], ['p_shale', 'shale'], ['p_saroy', 'saroy']]) {
    const plot = design === 'p_villa' ? villa.id : (await pickVilla()).id;
    if (design !== 'p_villa') await page.evaluate((x) => window.__app.setState({ designPreview: x }), { plot, design });
    for (const [time, day] of [['kun', 0.42], ['tun', 0.95]]) {
      await page.evaluate(({ id, day: d }) => {
        const s = window.__app.getState();
        const p = s.plan.plots.find((q) => q.id === id);
        const a = (p.rot * Math.PI) / 2;
        const fx = Math.sin(a);
        const fz = Math.cos(a);
        window.__app.setState({ panel: null, cheer: null });
        window.__director.dayFraction = d;
        window.__director.pose = { x: p.x + fx * 46 + fz * 24, y: 28, z: p.z + fz * 46 - fx * 24, tx: p.x, ty: 2, tz: p.z };
      }, { id: plot, day });
      await page.waitForTimeout(2200);
      await shot(page, `${name}-${time}`);
    }
  }
  await page.evaluate(() => { window.__director.pose = null; window.__director.dayFraction = null; });
} finally {
  await browser.close();
  await server.stop();
}
console.log(failures.length === 0 ? `\nHammasi o'tdi. Skrinshotlar: ${out}` : `\nXato: ${failures.length}\n${failures.join('\n')}`);
process.exit(failures.length === 0 ? 0 : 1);
