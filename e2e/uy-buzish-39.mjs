/** 39-qadam rasmlari va tekshiruvi → docs/chat/uy-buzish-39/: egasi-admin o'z uyini saytda buzadi.
 *  Tugma faqat o'z uyida (boshqaning uyida va mehmonda yo'q), tasdiq oynasi, buzilish effekti, bo'sh joy.
 *  O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/uy-buzish-39.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers, waitFor } from './harness.mjs';

const out = path.join(root, 'docs/chat/uy-buzish-39');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 80 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); };

const s = await startServers({ base: 8867, site: 5253, hasDemo: true, env: { LOKAL_REJIM: 'ochiq' } });
const { open } = helpers(s);
const browser = await launch();
try {
  const ctx = await browser.newContext(PHONE);
  await ctx.addInitScript(init);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.locator('.version-tag button', { hasText: 'Admin' }).click();
  await page.waitForFunction(() => window.__app?.getState().profile?.owner === true && !location.search.includes('kirish='), null, { timeout: 60_000 });
  const admin = await s.adminToken();
  const me = await page.evaluate(() => window.__app.getState().profile.login);
  const plot = await page.evaluate(() => { const st = window.__app.getState(); return st.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && p.rot === 0 && !st.houses.has(p.id)).id; });
  const given = await s.call('admin_plot', { p_plot: plot, p_action: 'assign', p_data: { login: me, instagram: 'admin_lokal' } }, admin);
  check(!given?.message, `admin uyi: ${plot}${given?.message ? ` (${given.message})` : ''}`);
  await s.call('admin_plot', { p_plot: plot, p_action: 'tier', p_data: { tier: 3 } }, admin);
  await page.reload();
  await page.waitForFunction((id) => window.__app?.getState().profile?.plots.some((p) => p.plot === id) && window.__app.getState().houses.has(id), plot, { timeout: 60_000 });

  // Kamera uy ustida (oyna shu uydan ochilgandek).
  const p = await page.evaluate((id) => { const x = window.__app.getState().plotById.get(id); return { x: x.x, z: x.z }; }, plot);
  const aim = () => page.evaluate((pt) => {
    window.__setMode('city');
    Object.assign(window.__city, { view: { x: pt.x, z: pt.z, yaw: 0.6, height: 40 }, flight: null });
    Object.assign(window.__director, { dayFraction: 0.45, season: 'yoz', weather: 'ochiq', pose: { x: pt.x - 4, y: 30, z: pt.z + 42, tx: pt.x - 2, ty: 1, tz: pt.z + 4 } });
  }, p);
  await aim();

  // ---------- Boshqaning uyida tugma yo'q ----------
  const other = await page.evaluate(() => { const st = window.__app.getState(); const mine = new Set(st.profile.plots.map((x) => x.plot)); return [...st.houses.keys()].find((id) => !mine.has(id)); });
  check(Boolean(other), `boshqaning uyi topildi: ${other}`);
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), other);
  await page.locator('.sheet .nick').waitFor({ timeout: 30_000 });
  await page.waitForTimeout(500);
  check(await page.locator('.sheet .demolish').count() === 0, 'admin: boshqaning uyida "Buzib tashlash" yo‘q');

  // ---------- O'z uyida tugma bor ----------
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), plot);
  const btn = page.locator('.sheet .demolish');
  await btn.waitFor({ timeout: 30_000 });
  check(await btn.innerText() === 'Buzib tashlash', 'o‘z uyida qizil "Buzib tashlash" tugmasi');
  await btn.scrollIntoViewIfNeeded();
  await page.waitForTimeout(1500);
  await shot(page, '1-tugma.jpg');

  // ---------- Tasdiq oynasi ----------
  await btn.click();
  const dialog = page.locator('.modal[role="alertdialog"]');
  await dialog.waitFor({ timeout: 10_000 });
  const text = await dialog.innerText();
  check(text.includes('@admin_lokal') && text.includes(': uy buziladi') && text.includes('Qaytarib bo‘lmaydi') && text.includes('L3') && text.includes('ta bezak'), 'tasdiq: nik, manzil, ogohlantirish, level va bezaklar soni');
  check(text.includes('Bekor qilish') && text.includes('Buzib tashlash'), 'tasdiq: "Buzib tashlash" va "Bekor qilish"');
  await page.waitForTimeout(700);
  await shot(page, '2-tasdiq.jpg');
  // Bekor qilinsa — uy joyida.
  await dialog.getByRole('button', { name: 'Bekor qilish' }).click();
  check(await page.evaluate((id) => window.__app.getState().houses.has(id), plot), '"Bekor qilish" — uy buzilmadi');

  // ---------- Buzish: effekt, so'ng bo'sh joy ----------
  await btn.click();
  await dialog.getByRole('button', { name: 'Buzib tashlash' }).click();
  await page.waitForFunction(() => window.__app.getState().demolish !== null, null, { timeout: 15_000 });
  await aim();
  await page.waitForTimeout(750);
  await shot(page, '3-effekt.jpg');
  await page.waitForFunction((id) => window.__app.getState().demolish === null && window.__app.getState().panel?.kind === 'plot' && window.__app.getState().panel?.id === id, plot, { timeout: 15_000 });
  await page.locator('.sheet .tag.free').waitFor({ timeout: 15_000 });
  const after = await page.evaluate((id) => { const st = window.__app.getState(); return { isHouse: st.houses.has(id), isMine: st.profile.plots.some((x) => x.plot === id) }; }, plot);
  check(!after.isHouse && !after.isMine, 'uy xaritadan va profildan ketdi');
  const free = await page.locator('.sheet').innerText();
  check(free.includes('Bo‘sh') || free.includes('uy qurish'), 'uchastka oynasi: bo‘sh joy');
  await page.waitForTimeout(1200);
  await shot(page, '4-bosh-joy.jpg');
  const db = await s.call('admin_plots', { p_q: plot, p_status: '', p_offset: 0 }, admin);
  check(JSON.stringify(db).includes('"free"') || !JSON.stringify(db).includes('"owned"'), 'bazada uchastka bo‘sh');

  // ---------- Mehmon (kirmagan) — tugma yo'q; boshqa uyni sinaymiz ----------
  const guestCtx = await browser.newContext(PHONE);
  await guestCtx.addInitScript(init);
  const guest = await guestCtx.newPage();
  await open(guest);
  await guest.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), other);
  await guest.locator('.sheet .nick').waitFor({ timeout: 30_000 });
  check(await guest.locator('.sheet .demolish').count() === 0, 'mehmonda "Buzib tashlash" yo‘q');
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 39: hammasi o‘tdi');
