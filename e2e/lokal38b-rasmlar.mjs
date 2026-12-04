/** 38b rasmlari va tekshiruvi → docs/chat/lokal-38b/: lokal "Hammasi ochiq" — Premium do'koni (uylar, bezaklar, mashinalar, paketlar)
 *  "Tez kunda"siz, level qulfi yo'q, "Olish (lokal)" bilan premium bezak olinib 1-level uyga qo'yiladi; "Serverdek" — serverdagidek.
 *  O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/lokal38b-rasmlar.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers, waitFor } from './harness.mjs';

const out = path.join(root, 'docs/chat/lokal-38b');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 80 }).then(() => console.log('  rasm:', name));
const DECOR = 'pb_prozhektor';

const s = await startServers({ base: 8847, site: 5233, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const { open } = helpers(s);
const browser = await launch();
try {
  const ctx = await browser.newContext(PHONE);
  await ctx.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  // Lokal admin (egasi) — burchakdagi "Admin" tugmasi.
  await page.locator('.version-tag button', { hasText: 'Admin' }).click();
  await page.waitForFunction(() => window.__app?.getState().profile?.role === 'admin' && !location.search.includes('kirish='), null, { timeout: 60_000 });
  const admin = await s.adminToken();
  // Saytdagi "Admin" tugmasi — lokal egasi-admin (Telegramli akkaunt); uning sessiyasi bilan ishlaymiz.
  const me = await page.evaluate(() => ({ login: window.__app.getState().profile.login, token: JSON.parse(localStorage.getItem('shahar-auth')).access_token }));
  const plot = await page.evaluate(() => { const st = window.__app.getState(); return st.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && p.rot === 0 && !st.houses.has(p.id)).id; });
  const claim = await s.call('admin_plot', { p_plot: plot, p_action: 'assign', p_data: { login: me.login, instagram: 'admin_lokal' } }, admin);
  check(!claim?.message, `1-level uy olindi: ${plot}${claim?.message ? ` (${claim.message})` : ''}`);
  await page.reload();
  await page.waitForFunction((id) => window.__app?.getState().profile?.plots.some((p) => p.plot === id), plot, { timeout: 60_000 })
    .catch(async (e) => { console.log('profil:', JSON.stringify(await page.evaluate(() => window.__app.getState().profile))?.slice(0, 600)); throw e; });

  // ---------- Premium do'koni: 4 tab, "Tez kunda" yo'q ----------
  const shop = async () => {
    await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
    await page.getByRole('tab', { name: 'Premium' }).click();
  };
  await shop();
  for (const [tab, file] of [['Uylar', '1-premium-uylar.jpg'], ['Bezaklar', '2-premium-bezaklar.jpg'], ['Mashinalar', '3-premium-mashinalar.jpg'], ['Tangalar', '4-premium-paketlar.jpg']]) {
    await page.getByRole('tab', { name: tab }).click();
    await page.waitForTimeout(900);
    const text = await page.locator('.sheet').innerText();
    check(!/Tez kunda|Скоро/.test(text), `Premium → ${tab}: "Tez kunda" yo‘q`);
    // Uylar: avval "Joy tanlash" (villa uchastkasi), keyin uchastkada "Olish (lokal)".
    if (tab !== 'Mashinalar') check(text.includes(tab === 'Uylar' ? 'Joy tanlash' : 'Olish (lokal)'), `Premium → ${tab}: ${tab === 'Uylar' ? '"Joy tanlash"' : '"Olish (lokal)"'} bor`);
    await shot(page, file);
  }

  // ---------- Tanga do'koni: level qulfi va mavsum yo'q ----------
  await page.getByRole('tab', { name: 'Tanga do‘koni' }).click();
  await page.waitForTimeout(700);
  const locked = await page.locator('.good.locked, .good.seasonOver').count();
  const shopText = await page.locator('.sheet').innerText();
  check(locked === 0 && !shopText.includes('levelda ochiladi'), `tanga do‘konida qulf yo‘q (qulflangan: ${locked})`);
  await shot(page, '5-dokon-qulfsiz.jpg');

  // ---------- "Olish (lokal)": premium bezak → 1-level uyga ----------
  await shop();
  await page.getByRole('tab', { name: 'Bezaklar' }).click();
  await page.locator(`.good.premium[data-id="${DECOR}"]`).click();
  await page.locator('.sheet .local-buy').click();
  await page.waitForFunction((id) => (window.__app.getState().profile?.decor[id] ?? 0) > 0, DECOR, { timeout: 30_000 });
  check(true, `${DECOR} to‘lovsiz olindi`);
  const placed = await s.call('my_place_decor', { p_plot: plot, p_places: { old_hovli_chap: DECOR } }, me.token);
  check(!placed?.message, `1-level uyga qo‘yildi${placed?.message ? ` (${placed.message})` : ''}`);
  const tier = await page.evaluate((id) => window.__app.getState().profile.plots.find((p) => p.plot === id).tier, plot);
  check(tier === 1, `uy leveli: ${tier}`);
  await page.evaluate(() => window.__app.setState({ panel: null }));
  await page.reload();
  await page.locator('.nav5').waitFor({ state: 'attached', timeout: 60_000 });
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'yard', id } }), plot);
  await page.waitForTimeout(1200);
  await shot(page, '6-hovli-premium-bezak.jpg');
  const p = await page.evaluate((id) => { const x = window.__app.getState().plotById.get(id); return { x: x.x, z: x.z }; }, plot);
  await page.evaluate((pt) => {
    window.__app.setState({ isClean: true, panel: null });
    window.__setMode('city');
    Object.assign(window.__city, { view: { x: pt.x, z: pt.z, yaw: 0.6, height: 40 }, flight: null });
    Object.assign(window.__director, { dayFraction: 0.45, season: 'yoz', weather: 'ochiq', pose: { x: pt.x - 4, y: 30, z: pt.z + 42, tx: pt.x - 2, ty: 1, tz: pt.z + 4 } });
  }, p);
  await page.waitForTimeout(4000);
  await shot(page, '7-uy-premium-bezak.jpg');
  await page.evaluate(() => window.__app.setState({ isClean: false }));

  // ---------- Rejim tugmalari: ochiq → serverdek → ochiq (saytdan, keyin admin paneldan), sahifani yangilamasdan ----------
  const sitePressed = () => page.locator('.version-tag .mode[aria-pressed="true"]').innerText().catch(() => '');
  const onTop = (pg, sel) => pg.locator(sel).first().evaluate((el) => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return el === hit || el.contains(hit); });
  const adminPage = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  await adminPage.goto(s.ADMIN);
  await adminPage.getByPlaceholder('Login').waitFor({ timeout: 30_000 });
  await adminPage.locator('.versiya .local-mode button').first().waitFor({ timeout: 30_000 });
  check(await onTop(adminPage, '.versiya .local-mode button'), 'admin: kirmasdan ham rejim tugmalari kirish oynasi ustida');
  await shot(adminPage, '10-admin-kirish-tugmalar.jpg');
  const adminPressed = () => adminPage.locator('.versiya button[aria-pressed="true"]').innerText().catch(() => '');
  const sheetText = () => page.locator('.sheet').innerText().catch(() => '');

  // 1) Saytdan "Serverdek" — do'kon oynasi ochiq turganida.
  await shop();
  await page.getByRole('tab', { name: 'Bezaklar' }).click();
  check(await onTop(page, '.version-tag .mode.serverdek'), 'sayt: rejim tugmalari do‘kon oynasi ustida');
  await page.locator('.version-tag .mode.serverdek').click();
  await waitFor(async () => (await sitePressed()) === 'Serverdek', 'sayt: serverdek', 90_000);
  await waitFor(async () => !(await sheetText()).includes('Olish (lokal)'), 'sayt o‘zi yangilandi (serverdek)', 30_000);
  const server = await sheetText();
  check(/Tez kunda/.test(server) || server.includes('Botda'), 'Serverdek: bezaklar serverdagidek ("Tez kunda" yoki bot tugmasi), sahifa yangilanmasdan');
  check(await page.evaluate(() => window.__app.getState().profile?.owner === false), 'Serverdek: lokal admin egasi emas (serverdagidek)');
  await shot(page, '8-serverdek-premium-bezaklar.jpg');
  await page.getByRole('tab', { name: 'Tangalar' }).click();
  await page.waitForTimeout(700);
  const packs = await sheetText();
  check(!packs.includes('Olish (lokal)') && (packs.includes('Tez kunda') || packs.includes('Botda')), 'Serverdek: paketlar serverdagidek (bot yoki "Tez kunda")');
  await shot(page, '9-serverdek-paketlar.jpg');
  await waitFor(async () => (await adminPressed()) === 'Serverdek', 'admin tugmasi saytdagi o‘zgarishni ko‘rdi', 15_000);
  check(await page.locator('.version-tag .mode').count() === 2, 'sayt: serverdekda ham ikkala tugma bor');

  // 2) Saytdan "Hammasi ochiq" — admin imkoniyatlari qaytadi, kirgan holat saqlanadi.
  await page.locator('.version-tag .mode.ochiq').click();
  await waitFor(async () => (await sitePressed()) === 'Hammasi ochiq', 'sayt: ochiq', 60_000);
  await page.getByRole('tab', { name: 'Bezaklar' }).click();
  await waitFor(async () => (await sheetText()).includes('Olish (lokal)'), '"Olish (lokal)" qaytdi', 30_000);
  check(await page.evaluate(() => window.__app.getState().profile?.owner === true), 'ochiq: lokal admin yana egasi, kirgan holatda');
  await shot(page, '11-ochiqqa-qaytdi.jpg');

  // 3) Admin paneldan (kirib) — sayt o'zi sezadi.
  await adminPage.getByPlaceholder('Login').fill('admin');
  await adminPage.getByPlaceholder('Parol').fill('admin12345');
  await adminPage.getByRole('button', { name: 'Kirish' }).click();
  await adminPage.locator('.versiya').getByRole('button', { name: 'Serverdek' }).click();
  await waitFor(async () => (await adminPressed()) === 'Serverdek', 'admin: serverdek', 90_000);
  await waitFor(async () => (await sitePressed()) === 'Serverdek', 'sayt admin o‘zgarishini o‘zi oldi', 20_000);
  await waitFor(async () => !(await sheetText()).includes('Olish (lokal)'), 'sayt do‘koni serverdek', 30_000);
  check(await onTop(adminPage, '.versiya .local-mode button'), 'admin: serverdekda ham tugmalar ko‘rinadi va bosiladi');
  await adminPage.locator('.versiya').getByRole('button', { name: 'Hammasi ochiq' }).click();
  await waitFor(async () => (await adminPressed()) === 'Hammasi ochiq', 'admin: ochiq', 60_000);
  await waitFor(async () => (await sitePressed()) === 'Hammasi ochiq', 'sayt: ochiqqa qaytdi', 20_000);
  await waitFor(async () => (await sheetText()).includes('Olish (lokal)'), 'sayt: "Olish (lokal)" yana bor', 30_000);
  check(true, 'ochiq → serverdek → ochiq: saytdan va admindan, sahifa yangilanmasdan');
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 38b: hammasi o‘tdi');
