/** 51-qadam rasmlari va tekshiruvi → docs/chat/sovga-51/: egasi-admin istalgan narsani sovg'a qiladi.
 *  Admin panel: Foydalanuvchilar → "🎁 Sovg'a qilish" (6 tab, qidiruv, xarita tanlovi) → bot xabari → oluvchida tabrik kartasi,
 *  qurilish effekti va "Sovg'alar" qutisi → Sovg'alar tarixi (bekor qilish) → saytda admin tugmasi.
 *  O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/sovga-51.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';

const out = path.join(root, 'docs/chat/sovga-51');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); };
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const s = await startServers({ base: 8977, site: 5363, hasDemo: false });
const browser = await launch();
const errors = [];
const TG = 951_201;
const NICK = 'sovga_ali';
try {
  await s.tgToken(TG, NICK);
  await s.tgToken(951_202, 'sovga_vali');

  // ---------- 1. Admin panel: oyna, tablar ----------
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await actx.newPage();
  admin.on('pageerror', (e) => errors.push(`admin: ${e.message}`));
  await admin.goto(s.ADMIN);
  await admin.getByLabel('Login').fill('admin');
  await admin.getByLabel('Parol').fill('admin12345');
  await admin.locator('button', { hasText: 'Kirish' }).click();
  const section = async (title) => { await admin.locator('nav.side button', { hasText: title }).click(); await admin.locator('main h2', { hasText: title }).waitFor(); };
  await section('Foydalanuvchilar');
  await admin.getByLabel('Qidirish').fill(NICK);
  const row = admin.locator('main tbody tr', { hasText: NICK });
  await row.waitFor({ timeout: 30_000 });
  const openGift = async () => {
    await row.locator('button', { hasText: 'Sovg‘a qilish' }).click();
    await admin.locator('.gift-modal .gift-card').first().waitFor({ timeout: 30_000 });
  };
  const tab = async (name) => { await admin.locator('.gift-modal [role=tab]', { hasText: name }).click(); await admin.waitForTimeout(400); };
  const card = (text) => admin.locator('.gift-modal .gift-card', { hasText: text }).first();
  const send = async () => {
    await admin.locator('.gift-modal button', { hasText: '🎁 Sovg‘a qilish' }).click();
    await admin.locator('.toast', { hasText: 'sovg‘a qilindi' }).waitFor({ timeout: 30_000 });
    await admin.locator('.gift-modal').waitFor({ state: 'detached' });
  };
  await openGift();
  check(await admin.locator('.gift-modal [role=tab]').allInnerTexts().then((t) => t.join(' · ') === 'Uylar · Bezaklar · Mashinalar · Tanga · Salyut · Lotlar'), 'oyna: 6 ta tab');
  const houses = await admin.locator('.gift-modal .gift-card').allInnerTexts();
  check(houses.some((t) => t.includes('Bepul')) && houses.some((t) => t.includes('Levelni')) && houses.some((t) => t.includes('Zamonaviy kottej')) && houses.filter((t) => t.includes('Palma villasi')).length === 10, `Uylar: uy, level, kottejlar, 10 villa (${houses.length} karta)`);
  await shot(admin, '1-oyna-uylar.jpg');
  await tab('Bezaklar');
  const decorCount = await admin.locator('.gift-modal .gift-card').count();
  check(decorCount > 100, `Bezaklar: hamma bezak va to‘plamlar (${decorCount})`);
  await shot(admin, '2-oyna-bezaklar.jpg');
  await admin.locator('.gift-modal').getByLabel('Qidirish').fill('yaxta');
  await admin.waitForTimeout(300);
  check((await admin.locator('.gift-modal .gift-card').count()) >= 1, 'qidiruv: "yaxta" — Palma yaxtasi topildi');
  await shot(admin, '3-oyna-qidiruv.jpg');
  await admin.locator('.gift-modal').getByLabel('Qidirish').fill('');
  await tab('Mashinalar');
  check((await admin.locator('.gift-modal .gift-card').count()) >= 5, 'Mashinalar tabi');
  await shot(admin, '4-oyna-mashinalar.jpg');
  await tab('Tanga');
  await shot(admin, '5-oyna-tanga.jpg');
  await tab('Salyut');
  await shot(admin, '6-oyna-salyut.jpg');
  await tab('Lotlar');
  check((await admin.locator('.gift-modal .gift-card').count()) >= 5, 'Lotlar tabi');
  await shot(admin, '7-oyna-lotlar.jpg');

  // ---------- 2. Sovg'alar: bezak, mashina, tanga, so'ng uy (oxirgisi — qurilish effekti uchun) ----------
  await tab('Bezaklar');
  await admin.locator('.gift-modal').getByLabel('Qidirish').fill('mangal');
  await card('angal').click();
  await send();
  await openGift();
  await tab('Mashinalar');
  await admin.locator('.gift-modal .gift-card:not([disabled])').first().click();
  await send();
  await openGift();
  await tab('Tanga');
  await admin.getByLabel('Tanga miqdori').fill('1000');
  await send();
  await openGift();
  await card('Bepul').click();
  await admin.getByLabel('Level').selectOption('3');
  await admin.locator('.gift-place [role=option]').first().waitFor({ timeout: 30_000 });
  await admin.locator('.gift-place [role=option]').first().click();
  await admin.getByLabel('Tabrik matni').fill('Yangi uy muborak!');
  await shot(admin, '8-xarita-tanlov.jpg');
  const plot = await admin.locator('.gift-place [role=option][aria-selected=true] .muted').innerText().then((t) => t.split(' ')[0]);
  await send();
  check(Boolean(plot), `uy berildi: ${plot}`);

  // ---------- 3. Bot xabari ----------
  const { sent } = await fetch(`${s.API}/dev/outbox`, { method: 'POST' }).then((r) => r.json());
  const mine = sent.filter((m) => m.chat === TG);
  const house = mine.find((m) => m.text.includes('Uy (3-level)'));
  check(mine.length === 4, `bot: 4 ta xabar (${mine.length})`);
  check(Boolean(house) && house.text.startsWith('🎁 Sizga Uy (3-level) sovg‘a qilindi!') && house.text.includes('-uy') && house.text.includes('«Yangi uy muborak!»'), `bot: uy xabari — manzil va tabrik (${house?.text.replace(/\n/g, ' ')})`);
  check(house?.buttons[0]?.text === '🎁 Ko‘rish' && house.buttons[0].webApp.includes(`uy=${plot}`), `bot: "Ko‘rish" tugmasi uyga olib boradi (${house?.buttons[0]?.webApp})`);
  const botPage = await actx.newPage();
  await botPage.setViewportSize({ width: 430, height: 760 });
  await botPage.setContent(`<body style="margin:0;background:#0e1621;font:15px system-ui;color:#fff;padding:16px;display:grid;gap:10px">
    <div style="color:#8aa;text-align:center;font-size:13px">CityLand UZ bot</div>
    ${mine.map((m) => `<div style="background:#182533;border-radius:14px;padding:10px 12px;white-space:pre-wrap;max-width:340px">${esc(m.text)}</div>
      ${m.buttons.map((b) => `<div style="background:#2b5278;border-radius:10px;padding:8px;text-align:center;max-width:340px">${esc(b.text)}</div>`).join('')}`).join('')}</body>`);
  await shot(botPage, '9-bot-xabarlari.jpg');
  await botPage.close();

  // ---------- 4. Sovg'alar tarixi ----------
  await section('Sovg‘alar tarixi');
  await admin.locator('main tbody tr').first().waitFor({ timeout: 30_000 });
  const hist = await admin.locator('main tbody tr').allInnerTexts();
  check(hist.length === 4 && hist.every((t) => t.includes(NICK)), `tarix: 4 ta sovg‘a (${hist.length})`);
  check(await admin.locator('main tbody tr', { hasText: 'Uy (3-level)' }).locator('button', { hasText: 'Bekor' }).count() === 0, 'tarix: uyni bekor qilib bo‘lmaydi');
  check(await admin.locator('main tbody tr', { hasText: '1000 tanga' }).locator('button', { hasText: 'Bekor' }).count() === 1, 'tarix: tangani bekor qilsa bo‘ladi');
  await shot(admin, '10-sovgalar-tarixi.jpg');

  // ---------- 5. Oluvchi saytda: tabrik kartasi, qurilish, quti ----------
  const uctx = await browser.newContext(PHONE);
  await uctx.addInitScript(init);
  const page = await uctx.newPage();
  page.on('pageerror', (e) => errors.push(`sayt: ${e.message}`));
  const link = await s.botSay(TG, '/start login');
  await page.goto(`${s.SITE}/?kirish=${link}`);
  await page.waitForFunction(() => window.__app?.getState().profile !== null && !location.search.includes('kirish='), null, { timeout: 60_000 });
  await page.waitForFunction(() => window.__scene && (window.__app.getState().gifts?.length ?? 0) === 4, null, { timeout: 60_000 });
  // Havola bilan kirishda "Men" oynasi ochiladi — yopilgach pastda tabrik kartasi.
  await page.evaluate(() => window.__app.setState({ panel: null }));
  const greet = page.locator('.card', { hasText: 'Sizga sovg‘a!' });
  await greet.waitFor({ timeout: 30_000 });
  check((await greet.innerText()).includes('Uy (3-level)') && (await greet.innerText()).includes('Yangi uy muborak!'), 'sayt: tabrik kartasi — eng yangi sovg‘a va matn');
  await page.waitForFunction(() => window.__app.getState().toasts.length === 0, null, { timeout: 15_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  await shot(page, '11-tabrik-kartasi.jpg');
  await greet.locator('button', { hasText: 'Ko‘rish' }).click();
  await page.waitForFunction(() => window.__app.getState().building !== null, null, { timeout: 30_000 });
  check(true, 'sayt: "Ko‘rish" — uy qurilish effekti');
  await page.waitForTimeout(2600);
  await shot(page, '12-qurilish.jpg');
  await page.waitForFunction(() => window.__app.getState().building === null, null, { timeout: 30_000 });
  await page.waitForTimeout(600);
  await shot(page, '13-tabriklaymiz.jpg');
  check(await page.evaluate(() => window.__app.getState().gifts.every((g) => g.seen)), 'sayt: sovg‘alar ko‘rildi deb belgilandi');
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'gifts' } }));
  await page.locator('.gift-box li').first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1200);
  const box = await page.locator('.gift-box li').allInnerTexts();
  check(box.length === 2 && box.every((t) => t.includes('Qo‘yish')), `quti: bezak va mashina, "Qo‘yish" tugmasi (${box.length})`);
  await shot(page, '14-sovgalar-qutisi.jpg');
  await page.locator('.gift-box li').first().locator('button', { hasText: 'Qo‘yish' }).click();
  await page.locator('.sheet', { hasText: 'Bezash' }).first().waitFor({ timeout: 30_000 }).catch(() => undefined);
  await page.waitForTimeout(600);
  await shot(page, '15-quti-bezash-rejimi.jpg');

  // ---------- 6. Saytda admin: odamning uyini bosganda "🎁 Sovg'a qilish (admin)" ----------
  const sctx = await browser.newContext(PHONE);
  await sctx.addInitScript(init);
  const sp = await sctx.newPage();
  sp.on('pageerror', (e) => errors.push(`sayt-admin: ${e.message}`));
  const { token: adminLink } = await fetch(`${s.API}/dev/admin`, { method: 'POST', body: '{}' }).then((r) => r.json());
  await sp.goto(`${s.SITE}/?kirish=${adminLink}`);
  await sp.waitForFunction(() => window.__app?.getState().profile?.owner === true && !location.search.includes('kirish='), null, { timeout: 60_000 });
  await sp.waitForFunction((id) => window.__app.getState().houses.has(id), plot, { timeout: 60_000 });
  await sp.waitForFunction(() => Boolean(window.__scene));
  await sp.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), plot);
  const btn = sp.locator('.sheet a.admin-gift');
  await btn.waitFor({ timeout: 30_000 });
  const href = await btn.getAttribute('href');
  check(href === `http://localhost:5364/?sovga=${NICK}#users`, `sayt: admin tugmasi admin panelga (${href})`);
  await shot(sp, '16-saytda-admin-tugmasi.jpg');
  // Havola admin panelda oynani darhol ochadi.
  await admin.goto(href);
  await admin.locator('.gift-modal', { hasText: NICK }).waitFor({ timeout: 30_000 });
  check(true, 'admin panel: ?sovga=nik — oyna shu odamga ochildi');
  await shot(admin, '17-havola-oynani-ochadi.jpg');
  // Oddiy foydalanuvchi saytida tugma yo'q.
  check(await page.evaluate(() => window.__app.getState().profile.owner !== true), 'oluvchi — admin emas');
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), plot);
  await page.locator('.sheet').first().waitFor();
  await page.waitForTimeout(800);
  check(await page.locator('.sheet a.admin-gift').count() === 0, 'oddiy foydalanuvchida admin tugmasi yo‘q');
} catch (e) {
  failures.push(String(e?.stack ?? e));
  console.error(e);
} finally {
  await browser.close();
  await s.stop();
}
for (const e of errors) console.log('xato:', e);
if (errors.length) failures.push(`${errors.length} ta sahifa xatosi`);
console.log(failures.length ? `\n✗ ${failures.length} ta muammo` : '\n✓ hammasi joyida');
process.exit(failures.length ? 1 : 0);
