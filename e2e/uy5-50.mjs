/** 50-qadam rasmlari va tekshiruvi → docs/chat/uy5/50-kirish/: 5 qavatli uy (p_uy5) — faqat admin sovg'asi (51-tizim).
 *  Admin panel: Uylar → "Pog'onali villa — 5 qavat" → joy tanlovi (kotteji yo'q — eng yaqin bo'sh kottej uchastkasi; bori — o'z kotteji) →
 *  bot xabari → oluvchida tabrik kartasi va qurilish → uy kunduzi va kechasi → do'kon bezagini uy nuqtasiga qo'yish; do'konda sotilmaydi.
 *  O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/uy5-50.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';

const out = path.join(root, 'docs/chat/uy5/50-kirish');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); };
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const UY5 = 'Pog‘onali villa — 5 qavat';

const s = await startServers({ base: 8987, site: 5373, hasDemo: false });
const browser = await launch();
const errors = [];
const TG = 950_601;
const NICK = 'uy5_ali';
const TG2 = 950_602;
const NICK2 = 'uy5_vali';
try {
  await s.tgToken(TG, NICK);
  await s.tgToken(TG2, NICK2);

  // ---------- 1. Admin panel ----------
  const actx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const admin = await actx.newPage();
  admin.on('pageerror', (e) => errors.push(`admin: ${e.message}`));
  await admin.goto(s.ADMIN);
  await admin.getByLabel('Login').fill('admin');
  await admin.getByLabel('Parol').fill('admin12345');
  await admin.locator('button', { hasText: 'Kirish' }).click();
  await admin.locator('nav.side button', { hasText: 'Foydalanuvchilar' }).click();
  await admin.locator('main h2', { hasText: 'Foydalanuvchilar' }).waitFor();
  const openGift = async (nick) => {
    await admin.getByLabel('Qidirish').fill(nick);
    const row = admin.locator('main tbody tr', { hasText: nick });
    await row.waitFor({ timeout: 30_000 });
    await row.locator('button', { hasText: 'Sovg‘a qilish' }).click();
    await admin.locator('.gift-modal .gift-card').first().waitFor({ timeout: 30_000 });
  };
  const card = (text) => admin.locator('.gift-modal .gift-card', { hasText: text }).first();
  const send = async () => {
    await admin.locator('.gift-modal button', { hasText: '🎁 Sovg‘a qilish' }).click();
    await admin.locator('.toast', { hasText: 'sovg‘a qilindi' }).last().waitFor({ timeout: 30_000 });
    await admin.locator('.gift-modal').waitFor({ state: 'detached' });
  };
  const pickFirst = async () => {
    await admin.locator('.gift-place [role=option]').first().waitFor({ timeout: 30_000 });
    await admin.locator('.gift-place [role=option]').first().click();
    return admin.locator('.gift-place [role=option][aria-selected=true] .muted').innerText().then((t) => t.split(' ')[0]);
  };

  // 1a. Kotteji yo'q odam (ali): eng yaqin bo'sh kottej uchastkasi.
  await openGift(NICK);
  check(await card(UY5).count() === 1, 'Uylar tabida "Pog‘onali villa — 5 qavat" kartasi');
  await card(UY5).scrollIntoViewIfNeeded();
  await shot(admin, '1-admin-uylar-tab.jpg');
  await card(UY5).click();
  const plot = await pickFirst();
  const firstMine = await admin.locator('.gift-place [role=option]').first().innerText();
  check(!firstMine.includes('uyi'), `kotteji yo‘q: birinchi joy — bo‘sh kottej uchastkasi (${firstMine.replace(/\n/g, ' ')})`);
  await admin.getByLabel('Tabrik matni').fill('Yangi uyingiz muborak!');
  await shot(admin, '2-admin-joy-tanlovi.jpg');
  await send();
  check(Boolean(plot), `5 qavatli uy berildi: ${plot}`);

  // 1b. Kotteji bor odam (vali): avval oddiy kottej, so'ng 5 qavatli uy — o'sha joyga, dizayn almashadi.
  await openGift(NICK2);
  await card('Zamonaviy kottej').click();
  const plot2 = await pickFirst();
  await send();
  await openGift(NICK2);
  await card(UY5).click();
  await admin.locator('.gift-place [role=option]').first().waitFor({ timeout: 30_000 });
  const first2 = await admin.locator('.gift-place [role=option]').first().innerText();
  check(first2.includes(plot2) && first2.includes('uyi') && first2.includes('p_villa'), `kotteji bor: birinchi joy — o‘z kotteji (${first2.replace(/\n/g, ' ')})`);
  await shot(admin, '3-admin-kotteji-bor.jpg');
  await admin.locator('.gift-place [role=option]').first().click();
  await send();

  // ---------- 2. Bot xabari ----------
  const { sent } = await fetch(`${s.API}/dev/outbox`, { method: 'POST' }).then((r) => r.json());
  const mine = sent.filter((m) => m.chat === TG);
  const msg = mine.find((m) => m.text.includes('5 qavatli uy'));
  check(Boolean(msg) && msg.text.startsWith('🎁 Sizga 5 qavatli uy sovg‘a qilindi!') && msg.text.includes('«Yangi uyingiz muborak!»'), `bot: "🎁 Sizga 5 qavatli uy sovg‘a qilindi! <manzil>" (${msg?.text.replace(/\n/g, ' ')})`);
  check(msg?.buttons[0]?.text === '🎁 Ko‘rish' && msg.buttons[0].webApp.includes(`uy=${plot}`), `bot: "Ko‘rish" tugmasi (${msg?.buttons[0]?.webApp})`);
  const vali = sent.filter((m) => m.chat === TG2 && m.text.includes('5 qavatli uy'));
  check(vali.length === 1, 'bot: kotteji bor odamga ham xabar');
  const botPage = await actx.newPage();
  await botPage.setViewportSize({ width: 430, height: 360 });
  await botPage.setContent(`<body style="margin:0;background:#0e1621;font:15px system-ui;color:#fff;padding:16px;display:grid;gap:10px">
    <div style="color:#8aa;text-align:center;font-size:13px">CityLand UZ bot</div>
    <div style="background:#182533;border-radius:14px;padding:10px 12px;white-space:pre-wrap;max-width:340px">${esc(msg?.text ?? '')}</div>
    ${(msg?.buttons ?? []).map((b) => `<div style="background:#2b5278;border-radius:10px;padding:8px;text-align:center;max-width:340px">${esc(b.text)}</div>`).join('')}</body>`);
  await shot(botPage, '4-bot-xabari.jpg');
  await botPage.close();

  // ---------- 3. Oluvchi saytda: tabrik kartasi, qurilish ----------
  const uctx = await browser.newContext(PHONE);
  await uctx.addInitScript(init);
  const page = await uctx.newPage();
  page.on('pageerror', (e) => errors.push(`sayt: ${e.message}`));
  const link = await s.botSay(TG, '/start login');
  await page.goto(`${s.SITE}/?kirish=${link}`);
  await page.waitForFunction(() => window.__app?.getState().profile !== null && !location.search.includes('kirish='), null, { timeout: 60_000 });
  await page.waitForFunction(() => window.__scene && (window.__app.getState().gifts?.length ?? 0) === 1, null, { timeout: 60_000 });
  await page.waitForFunction((id) => window.__app.getState().houses.get(id)?.design === 'p_uy5', plot, { timeout: 60_000 });
  await page.evaluate(() => window.__app.setState({ panel: null }));
  const greet = page.locator('.card', { hasText: 'Sizga sovg‘a!' });
  await greet.waitFor({ timeout: 30_000 });
  check((await greet.innerText()).includes('5 qavatli uy') || (await greet.innerText()).includes(UY5), `sayt: tabrik kartasi (${(await greet.innerText()).replace(/\n/g, ' ')})`);
  await page.waitForFunction(() => window.__app.getState().toasts.length === 0, null, { timeout: 15_000 }).catch(() => undefined);
  await page.waitForTimeout(800);
  await shot(page, '5-tabrik-kartasi.jpg');
  await greet.locator('button', { hasText: 'Ko‘rish' }).click();
  await page.waitForFunction(() => window.__app.getState().building !== null, null, { timeout: 30_000 });
  check(true, 'sayt: "Ko‘rish" — qurilish effekti');
  await page.waitForTimeout(2600);
  await shot(page, '6-qurilish.jpg');
  await page.waitForFunction(() => window.__app.getState().building === null, null, { timeout: 30_000 });
  await page.waitForTimeout(800);
  await shot(page, '7-tabriklaymiz.jpg');

  // ---------- 4. Uy kunduzi va kechasi ----------
  const pose = (id, day, far = 1) => page.evaluate(({ id: pid, day: d, far: k }) => {
    const st = window.__app.getState();
    const p = st.plan.plots.find((q) => q.id === pid);
    const a = (p.rot * Math.PI) / 2;
    const [fx, fz] = [Math.sin(a), Math.cos(a)];
    window.__app.setState({ panel: null, cheer: null });
    window.__director.dayFraction = d;
    window.__director.pose = { x: p.x + (fx * 44 + fz * 26) * k, y: 30 * k, z: p.z + (fz * 44 - fx * 26) * k, tx: p.x, ty: 6, tz: p.z };
  }, { id, day, far });
  await pose(plot, 0.42);
  await page.waitForTimeout(2500);
  await shot(page, '8-uy-kunduzi.jpg');
  await pose(plot, 0.95);
  await page.waitForTimeout(2500);
  await shot(page, '9-uy-kechasi.jpg');
  await page.evaluate(() => { window.__director.pose = null; window.__director.dayFraction = null; });

  // ---------- 5. Do'konda sotilmaydi ----------
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.getByRole('tab', { name: 'Premium' }).click();
  await page.getByRole('tab', { name: 'Uylar' }).click();
  await page.waitForTimeout(800);
  const shopText = await page.locator('.sheet').first().innerText();
  check(!shopText.includes(UY5), 'do‘konda 5 qavatli uy yo‘q (uy5_sale_enabled o‘chiq)');

  // ---------- 6. Bezak: do'kon bezagi uy nuqtasiga (old o'ng burchak) ----------
  await openGift(NICK);
  await admin.locator('.gift-modal [role=tab]', { hasText: 'Bezaklar' }).click();
  await admin.locator('.gift-modal').getByLabel('Qidirish').fill('anor');
  await admin.waitForTimeout(400);
  await card('nor').click();
  await send();
  await page.reload();
  await page.waitForFunction(() => (window.__app?.getState().profile?.decor?.tree_anor ?? 0) > 0, null, { timeout: 60_000 });
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'yard', id } }), plot);
  await page.locator('.yard .spot').first().waitFor({ timeout: 30_000 });
  const spots = await page.locator('.yard .spot').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  check(spots.length === 4 && spots.some((x) => x.includes('Old burchak, o‘ngda')), `bezash: 4 nuqta — panjara, darvoza, lavha, old o‘ng burchak (${spots.join(', ')})`);
  await page.locator('.yard .spot[aria-label="Old burchak, o‘ngda"]').click();
  await page.locator('.spot-panel button', { hasText: 'Qo‘yish' }).first().click();
  await page.waitForFunction((id) => window.__app.getState().houses.get(id)?.decor.includes('burchak_2:tree_anor'), plot, { timeout: 30_000 });
  check(true, 'bezak old o‘ng burchakka qo‘yildi');
  await page.waitForTimeout(600);
  await shot(page, '10-bezash-nuqtalari.jpg');
  await page.waitForFunction(() => window.__app.getState().toasts.length === 0, null, { timeout: 15_000 }).catch(() => undefined);
  // Old o'ng burchak ko'rinsin: kamera ko'cha tomondan, uyning old qismiga qaraydi; pastdagi karta yopiladi.
  await page.locator('.card button[aria-label]').last().click().catch(() => undefined);
  await page.evaluate((id) => {
    const p = window.__app.getState().plan.plots.find((q) => q.id === id);
    const a = (p.rot * Math.PI) / 2;
    const [fx, fz] = [Math.sin(a), Math.cos(a)];
    window.__app.setState({ panel: null, cheer: null });
    window.__director.dayFraction = 0.42;
    const [tx, tz] = [p.x + fx * 15, p.z + fz * 15];
    window.__director.pose = { x: tx + fx * 20 + fz * 8, y: 16, z: tz + fz * 20 - fx * 8, tx, ty: 1, tz };
  }, plot);
  await page.waitForTimeout(2500);
  await shot(page, '11-bezak-uy-yonida.jpg');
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
