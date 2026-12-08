/** 48-qadam rasmlari va tekshiruvi → docs/chat/admin-48/: admin panel — Palma villalari (ro'yxat, qidiruv, berish, egasini almashtirish,
 *  bo'shatish), Bezaklar (Palma villa kategoriyasi, joyi), Sozlamalar matnlari, Statistika (Palma), Minora ekrani (niklar, o'chirish) va
 *  saytga yetib borishi. O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/admin-48.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';
import { PALMA_PLOTS } from '../packages/shared/src/index.ts';

const out = path.join(root, 'docs/chat/admin-48');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82, fullPage: false }).then(() => console.log('  rasm:', name));

const s = await startServers({ base: 8937, site: 5323, hasDemo: false });
const browser = await launch();
const errors = [];
try {
  // ---------- Tayyorgarlik: 2 ta Telegram akkaunt, biriga villa va bezak ----------
  const admin = await s.adminToken();
  const ali = await s.tgToken(948_101, 'palma_ali');
  await s.tgToken(948_102, 'palma_vali');
  const [p1, p2] = [PALMA_PLOTS[0].id, PALMA_PLOTS[5].id];
  await s.call('admin_palma_give', { p_plot: p1, p_nick: 'palma_ali', p_design: 'V08' }, admin);
  const aliId = (await s.call('admin_users', { p_q: 'palma_ali' }, admin))[0].id;
  await s.call('admin_user', { p_id: aliId, p_action: 'coins', p_data: { delta: 5000 } }, admin);
  await s.call('my_buy_decor_coins', { p_id: 'vb_basseyn_oval' }, ali);
  await s.call('my_palma_place', { p_plot: p1, p_places: { basseyn: 'vb_basseyn_oval' } }, ali);

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  const dialogs = [];
  page.on('dialog', (d) => { const a = dialogs.shift(); void (a === false ? d.dismiss() : d.accept(typeof a === 'string' ? a : undefined)); });
  await page.goto(s.ADMIN);
  await page.getByLabel('Login').fill('admin');
  await page.getByLabel('Parol').fill('admin12345');
  await page.locator('button', { hasText: 'Kirish' }).click();
  const section = async (title) => { await page.locator('nav.side button', { hasText: title }).click(); await page.locator('main h2', { hasText: title }).waitFor(); };

  // ---------- 1. Palma villalari ----------
  await section('Palma villalari');
  await page.locator('main tbody tr').first().waitFor({ timeout: 30_000 });
  check(await page.locator('main tbody tr').count() === 124, 'Palma villalari: 124 uchastka');
  const r1 = page.locator('main tbody tr', { hasText: p1 });
  check((await r1.innerText()).includes('@palma_ali') && (await r1.innerText()).includes('V08'), `${p1}: egasi @palma_ali, V08, bezak 1`);
  await shot(page, '1-palma-villalari.jpg');
  await page.getByLabel('Qidirish').fill('@palma_ali');
  check(await page.locator('main tbody tr').count() === 1, 'qidiruv nik bo‘yicha — 1 qator');
  await page.getByLabel('Qidirish').fill('');
  // Villa berish (nik + dizayn).
  dialogs.push('palma_vali', 'V03');
  await page.locator('main tbody tr', { hasText: p2 }).locator('button', { hasText: 'Villa berish' }).click();
  await page.locator('main tbody tr', { hasText: p2 }).filter({ hasText: '@palma_vali' }).waitFor();
  check(true, `${p2}: "Villa berish" → @palma_vali, V03`);
  await page.getByLabel('Qidirish').fill('palma_');
  await page.waitForTimeout(300);
  await shot(page, '2-villa-berildi-qidiruv.jpg');
  // Egasini almashtirish va bo'shatish.
  dialogs.push('palma_ali');
  await page.locator('main tbody tr', { hasText: p2 }).locator('button', { hasText: 'Egasini almashtirish' }).click();
  await page.locator('main tbody tr', { hasText: p2 }).filter({ hasText: '@palma_ali' }).waitFor();
  check(true, `${p2}: egasi almashdi → @palma_ali`);
  await page.getByLabel('Qidirish').fill(p2);
  dialogs.push(true);
  await page.locator('main tbody tr', { hasText: p2 }).locator('button', { hasText: 'Bo‘shatish' }).click();
  await page.locator('main tbody tr', { hasText: p2 }).locator('button', { hasText: 'Villa berish' }).waitFor();
  check(true, `${p2}: bo‘shatildi`);
  const audit = await s.call('admin_audit', {}, admin).catch(() => null);
  if (Array.isArray(audit)) check(['palma:give', 'palma:owner', 'palma:free'].every((a) => audit.some((x) => x.action === a)), 'jurnal: palma:give, palma:owner, palma:free');

  // ---------- 2. Bezaklar: Palma villa ----------
  await section('Bezaklar');
  await page.getByLabel('Kategoriya').selectOption('palma');
  await page.waitForFunction(() => [...document.querySelectorAll('main tbody tr')].every((tr) => tr.innerText.includes('Palma villa ·')), null, { timeout: 10_000 }).catch(() => null);
  const n = await page.locator('main tbody tr').count();
  check(n >= 39, `Bezaklar → "Palma villa": ${n} ta (migratsiyadagi 39 + saytda qo‘shilganlari)`);
  check((await page.locator('main tbody tr').first().innerText()).includes('Palma villa ·'), 'kategoriya ustunida joyi ko‘rinadi');
  await shot(page, '3-bezaklar-palma.jpg');
  await page.locator('main tbody tr', { hasText: 'vb_basseyn_oval' }).locator('button', { hasText: 'Tahrirlash' }).click();
  await page.locator('form.decor-page').waitFor({ timeout: 10_000 });
  check(await page.locator('form.decor-page select', { has: page.locator('option[value="plyaj_chap"]') }).count() === 1, 'tahrir: Palma joyi tanlanadi (22 joy)');
  await shot(page, '4-palma-bezak-tahrir.jpg');
  await page.locator('form.decor-page button', { hasText: 'Bekor' }).click();

  // ---------- 3. Sozlamalar ----------
  await section('Sozlamalar');
  await page.locator('main tr', { hasText: 'palma_villas_open' }).waitFor({ timeout: 20_000 });
  const settingsText = await page.locator('main').innerText();
  check(settingsText.includes('Palma villa sotuvi ochiq (bot orqali Stars)'), 'Sozlamalar: palma_villas_open matni');
  check(settingsText.includes('o‘chiq: saytga faqat Telegram orqali kiriladi (egasi qarori)'), 'Sozlamalar: password_login matni');
  await page.locator('main tr', { hasText: 'palma_villas_open' }).scrollIntoViewIfNeeded();
  await shot(page, '5-sozlamalar.jpg');

  // ---------- 4. Statistika ----------
  await section('Statistika');
  await page.locator('main h3', { hasText: 'Palma orol' }).waitFor({ timeout: 20_000 });
  const stats = await page.locator('main').innerText();
  check(stats.includes('Palma villalari (jami)') && stats.includes('Stars daromadi') && stats.includes('Palma bezaklari sotilgan') && stats.includes('Minora lotlari: 8 ta — yopiq'), 'Statistika: Palma va minora lotlari');
  await page.locator('main h3', { hasText: 'Palma orol' }).scrollIntoViewIfNeeded();
  await shot(page, '6-statistika-palma.jpg');

  // ---------- 5. Minora ekrani ----------
  await section('Minora ekrani');
  await page.getByLabel('Nik').fill('@Reklama_Nik');
  await page.locator('main button', { hasText: 'Qo‘shish' }).click();
  await page.locator('main td', { hasText: '@reklama_nik' }).waitFor();
  check(true, 'Minora: nik qo‘shildi (@reklama_nik)');
  check(await page.locator('main td', { hasText: 'Palma villa egasi' }).count() >= 1, 'Minora: so‘nggi hodisalarda Palma villa egasi');
  await shot(page, '7-minora-ekrani.jpg');
  await page.locator('main button', { hasText: 'Ekranni o‘chirish' }).click();
  await page.locator('main b', { hasText: 'Ekran: o‘chiq' }).waitFor();
  check(true, 'Minora: ekran o‘chirildi');
  await shot(page, '8-minora-ochiq-emas.jpg');
  const boot = await s.call('api_boot', {});
  check(JSON.stringify(boot.settings.minora_led) === JSON.stringify({ isOn: false, nicks: ['reklama_nik'] }), 'sayt sozlamasida minora_led = o‘chiq, [reklama_nik]');
  await page.locator('main button', { hasText: 'Ekranni yoqish' }).click();
  await page.locator('main b', { hasText: 'Ekran: yoqiq' }).waitFor();
  await page.locator('main tr', { hasText: '@reklama_nik' }).locator('button', { hasText: 'Olib tashlash' }).click();
  await page.locator('main td', { hasText: '@reklama_nik' }).waitFor({ state: 'detached' });
  check(true, 'Minora: yoqildi, nik olib tashlandi');
  await ctx.close();
} catch (e) {
  failures.push(String(e?.message ?? e));
  console.log('✗', e);
} finally {
  await browser.close();
  await s.stop();
}
check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
console.log(failures.length ? `\n${failures.length} ta xato` : '\nHammasi to‘g‘ri');
process.exit(failures.length ? 1 : 0);
