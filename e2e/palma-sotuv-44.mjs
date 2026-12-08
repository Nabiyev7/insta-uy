/** 44-qadam rasmlari va tekshiruvi → docs/palma-orol/44-ochiq/: lokal "Hammasi ochiq" — ODDIY (admin emas) akkaunt
 *  do'kondan Palma villani tanlaydi (narx ⭐ dizaynga qarab), "Olish (lokal)" bilan oladi, ikkinchisini ham (cheksiz),
 *  dizaynni almashtirish tugmasi yo'q, bezak qo'yadi. Minora lotlari — "Tez kunda". Ishga tushirish: node e2e/palma-sotuv-44.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';
import { MINORA_LOTS } from '../apps/web/src/logic/minora.ts';
import { PALMA_PLOTS } from '../packages/shared/src/index.ts';

const out = path.join(root, 'docs/palma-orol/44-ochiq');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const TG = 7_440_001;
const PRICE = { V01: 75, V02: 50, V03: 50, V04: 75, V05: 75, V06: 50, V07: 50, V08: 75, V09: 50, V10: 50 }; // 49: yarmi

const s = await startServers({ base: 8927, site: 5313, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const { open, register } = helpers(s);
const browser = await launch();
try {
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 760 } });
  await ctx.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'high'); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);

  // ---------- Oddiy akkaunt: ro'yxatdan o'tish (bo'sh hovli → "bepul uy" → kirish) ----------
  const hovli = await page.evaluate(() => { const st = window.__app.getState(); return st.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && !st.houses.has(p.id)).id; });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), hovli);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, TG, 'palma_sotuv');
  const role = await page.evaluate(() => window.__app.getState().profile.role);
  check(role !== 'admin', `oddiy akkaunt (rol: ${role})`);
  const token = await s.tgToken(TG);

  // ---------- Do'kon → Premium → "Premium uylar" → Palma villalari: narx, "Tez kunda" yo'q ----------
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.locator('.sheet button', { hasText: 'Premium' }).first().click();
  await page.locator('.premium-tabs button', { hasText: 'Premium uylar' }).click();
  await page.locator('.palma-villas .design-card').first().waitFor({ timeout: 20_000 });
  const prices = await page.locator('.palma-villas .design-card').evaluateAll((cards) => cards.map((c) => [c.dataset.id, c.querySelector('.design-price')?.textContent.replace(/\D/g, '') ?? '']));
  check(prices.every(([id, p]) => Number(p) === PRICE[id]), `villa narxlari: ${prices.map(([id, p]) => `${id}=${p}`).join(' ')}`);
  check(await page.locator('.palma-villas .tag').count() === 0, 'do‘konda "Tez kunda" yo‘q (lokal ochiq)');
  await page.locator('.palma-villas .group-title').scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await shot(page, '1-dokon-villalar-narx-k.jpg');

  // ---------- V08 "Olish — joy tanlash" → eng yaqin bo'sh uchastka, dizayn tanlangan ----------
  await page.locator('.palma-villas .design-card[data-id="V08"] .show-fit').click();
  await page.waitForFunction(() => window.__app.getState().panel?.kind === 'palma', null, { timeout: 20_000 });
  const first = await page.evaluate(() => window.__app.getState().panel);
  check(first.design === 'V08', `uchastka ${first.id}: V08 tanlangan holda ochildi`);
  await page.locator('.villa-take .local-buy').waitFor({ timeout: 20_000 });
  check(await page.locator('.villa-designs .good[data-id="V08"]').getAttribute('aria-selected') === 'true', 'oynada V08 belgilangan');
  const buyText = await page.locator('.villa-take .local-buy').innerText();
  check(buyText.includes('75') && buyText.includes('Olish (lokal)'), `tugma: "${buyText}"`);
  await shot(page, '2-villa-olish-oynasi-k.jpg');
  await page.locator('.villa-take .local-buy').click();
  await page.waitForFunction((id) => window.__app.getState().palmaVillas.get(id)?.isMine === true, first.id, { timeout: 20_000 });
  check((await page.evaluate((id) => window.__app.getState().palmaVillas.get(id).design, first.id)) === 'V08', `villa olindi: ${first.id} (V08), to‘lovsiz`);
  await page.locator('.villa-spot').first().waitFor({ timeout: 20_000 });
  check(await page.locator('.villa-designs').count() === 0 && await page.getByRole('button', { name: /dizaynini tanlang/ }).count() === 0, 'egasida dizayn almashtirish tugmasi yo‘q');

  // ---------- Ikkinchi villa (cheksiz): boshqa bo'sh uchastka, V02 — 50 ⭐ (49) ----------
  const taken = await page.evaluate(() => [...window.__app.getState().palmaVillas.keys()]);
  const second = PALMA_PLOTS.find((x) => !taken.includes(x.id)).id;
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), second);
  await page.locator('.villa-designs .good[data-id="V02"]').click();
  check((await page.locator('.villa-take .local-buy').innerText()).includes('50'), 'V02 — 50 Stars (49)');
  await page.locator('.villa-take .local-buy').click();
  await page.waitForFunction((id) => window.__app.getState().palmaVillas.get(id)?.isMine === true, second, { timeout: 20_000 });
  const mine = await page.evaluate(() => [...window.__app.getState().palmaVillas.values()].filter((v) => v.isMine).length);
  check(mine === 2, `bir kishida ${mine} ta villa (cheksiz)`);

  // ---------- Bezak: tangaga olib, villa oynasida joyiga qo'yish ----------
  const admin = await s.adminToken();
  const user = (await s.call('admin_users', { p_q: `tg${TG}` }, admin))[0];
  await s.call('admin_user', { p_id: user.id, p_action: 'coins', p_data: { delta: 100_000 } }, admin);
  await s.call('admin_setting', { p_key: 'coins_enabled', p_value: true }, admin);
  for (const id of ['vb_basseyn_infinity', 'vb_yaxta', 'vb_darvoza_oltin']) {
    const r = await s.call('my_buy_decor_coins', { p_id: id }, token);
    check(typeof r === 'number', `bezak olindi: ${id}`);
  }
  await open(page);
  await page.waitForFunction((id) => window.__app?.getState().palmaVillas.get(id)?.isMine === true && window.__app.getState().profile?.decor, first.id, { timeout: 60_000 });
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), first.id);
  for (const [spot, key] of [['basseyn', 'vb_basseyn_infinity'], ['yaxta', 'vb_yaxta'], ['darvoza', 'vb_darvoza_oltin']]) {
    await page.locator(`.villa-spot[data-spot="${spot}"] select`).selectOption(key);
    await page.waitForFunction(([id, sp, k]) => window.__app.getState().palmaVillas.get(id)?.places[sp] === k, [first.id, spot, key], { timeout: 20_000 });
  }
  check(true, 'oddiy akkaunt 3 ta bezakni joyiga qo‘ydi (basseyn, yaxta, darvoza)');
  await shot(page, '3-villa-bezash-k.jpg');
  await page.evaluate(() => window.__app.setState({ panel: null, isClean: true }));

  // ---------- Kamera: olingan villa (kun) va minora loti ("Tez kunda") ----------
  const p = PALMA_PLOTS.find((x) => x.id === first.id);
  const cityAt = async (x, z, yaw, height, wait = 6000) => {
    await page.evaluate(([vx, vz, y, h]) => { window.__setMode('city'); Object.assign(window.__city, { view: { x: vx, z: vz, yaw: y, height: h }, flight: null }); }, [x, z, yaw, height]);
    await page.waitForTimeout(wait);
  };
  await page.evaluate(() => Object.assign(window.__director, { pose: null, dayFraction: 0.45, season: 'yoz', weather: 'ochiq' }));
  await cityAt(p.x, p.z, Math.PI / 2 - p.face + 0.5, 28, 9000);
  await shot(page, '4-villa-olingan-kun-k.jpg');
  const lot = MINORA_LOTS[0];
  await cityAt(lot.x, lot.z, 0.6, 60, 6000);
  await shot(page, '5-minora-lot-tez-kunda-k.jpg');
  await page.evaluate(() => window.__app.setState({ isClean: false }));
  const lotText = await page.evaluate(async () => (await import('/src/logic/minora.ts')).minoraLotText('uz'));
  check(lotText === 'Tez kunda', `minora loti: "${lotText}" (lokal ochiqda ham)`);
  await ctx.close();
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 44: hammasi o‘tdi');
