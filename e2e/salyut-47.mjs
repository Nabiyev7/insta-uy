/** 47-qadam: haqiqiy otashin salyut — rasmlar va tekshiruv → docs/chat/salyut-47/.
 *  Tanga bilan sotib olish (sayt) → o'z uyi ustida 12 s shou (raketa, shar, oltin tol, uchqunli nik) → nik qoladi;
 *  boshqa odam jonli ko'radi (server har 5 s), takror (10 daqiqada), uyi yo'q — minora ustida, mushak — 5 s,
 *  kunduzi osmon xiralashadi, ovoz yoqilganda buzilmaydi, ?video=1 rejimida ham ishlaydi, kadr narxi ≤ 2 ms.
 *  O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/salyut-47.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';

const out = path.join(root, 'docs/chat/salyut-47');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 84 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); };

const s = await startServers({ base: 8997, site: 5383, hasDemo: false });
const browser = await launch();
const errors = [];
const ALI = { tg: 947_701, nick: 'salyut_ali' };
const VALI = { tg: 947_702, nick: 'salyut_vali' };

/** Kadr narxini (saluteStats.ms) shou davomida yig'adi. */
const sampler = (page) => page.evaluate(() => {
  window.__saluteMs = [];
  window.__saluteMax = { alive: 0, nicks: 0 };
  clearInterval(window.__saluteTimer);
  window.__saluteTimer = setInterval(() => {
    const st = window.__salute.stats;
    if (st.shows > 0) window.__saluteMs.push(st.ms);
    window.__saluteMax.alive = Math.max(window.__saluteMax.alive, st.alive);
    window.__saluteMax.nicks = Math.max(window.__saluteMax.nicks, st.nicks);
  }, 100);
});
const sampled = (page) => page.evaluate(() => {
  const ms = [...window.__saluteMs].sort((a, b) => a - b);
  const at = (q) => ms[Math.min(ms.length - 1, Math.floor(ms.length * q))] ?? 0;
  return { n: ms.length, median: at(0.5), p95: at(0.95), max: ms.at(-1) ?? 0, ...window.__saluteMax };
});
/** Kamera: uchastka (yoki minora) ustidagi osmonga qaraydi. */
const pose = (page, plot, day) => page.evaluate(({ plot: id, day: d }) => {
  const st = window.__app.getState();
  window.__app.setState({ panel: null, cheer: null });
  window.__director.dayFraction = d;
  if (!id) {
    window.__director.pose = { x: 230, y: 150, z: 230, tx: 0, ty: 225, tz: 0 };
    return;
  }
  const p = st.plan.plots.find((q) => q.id === id);
  const a = (p.rot * Math.PI) / 2;
  const [fx, fz] = [Math.sin(a), Math.cos(a)];
  window.__director.pose = { x: p.x + fx * 120 + fz * 40, y: 22, z: p.z + fz * 120 - fx * 40, tx: p.x, ty: 52, tz: p.z };
}, { plot, day });
/** Shouni qaytadan boshlatish (salyut boshlanishini "hozir"ga suradi) — kunduzgi/ovozli sinov uchun. */
const replay = (page, ago = 0) => page.evaluate((ms) => {
  const now = Date.now();
  window.__app.setState({ salutes: window.__app.getState().salutes.map((x) => ({ ...x, starts: now - ms, ends: now - ms + 3_600_000 })) });
}, ago);
const login = async (page, tg) => {
  const link = await s.botSay(tg, '/start login');
  await page.goto(`${s.SITE}/?kirish=${link}`);
  await page.waitForFunction(() => window.__app?.getState().profile !== null && !location.search.includes('kirish='), null, { timeout: 60_000 });
  await page.waitForFunction(() => Boolean(window.__scene && window.__salute));
};

try {
  const admin = await s.adminToken();
  await s.call('admin_setting', { p_key: 'coins_enabled', p_value: true }, admin);
  await s.tgToken(ALI.tg, ALI.nick);
  const valiToken = await s.tgToken(VALI.tg, VALI.nick);
  const idOf = async (tg) => (await s.call('admin_users', { p_q: `tg${tg}` }, admin))[0].id;
  const aliId = await idOf(ALI.tg);
  const valiId = await idOf(VALI.tg);
  const places = await s.call('admin_gift_places', { p_kind: 'house', p_user: aliId, p_limit: 3 }, admin);
  const plot = places[0].id;
  await s.call('admin_gift', { p_user: aliId, p_kind: 'house', p_payload: { plot, tier: 3 } }, admin);
  for (const id of [aliId, valiId]) await s.call('admin_user', { p_id: id, p_action: 'coins', p_data: { delta: 5000 } }, admin);
  check(Boolean(plot), `Alining uyi: ${plot}`);

  // ---------- 1. Kuzatuvchi (mehmon) sahifasi oldindan ochiq — jonli kelishini tekshiradi ----------
  const gctx = await browser.newContext(PHONE);
  await gctx.addInitScript(init);
  const guest = await gctx.newPage();
  guest.on('pageerror', (e) => errors.push(`mehmon: ${e.message}`));
  await guest.goto(s.SITE);
  await guest.waitForFunction(() => Boolean(window.__scene && window.__salute && window.__app), null, { timeout: 60_000 });
  check((await guest.evaluate(() => window.__app.getState().salutes.length)) === 0, 'boshida faol salyut yo‘q (eski banner yo‘q)');
  check((await guest.locator('.banner.salute').count()) === 0, 'eski salyut banneri yo‘q');

  // ---------- 2. Ali saytda tanga bilan sotib oladi ----------
  const actx = await browser.newContext(PHONE);
  await actx.addInitScript(init);
  const page = await actx.newPage();
  page.on('pageerror', (e) => errors.push(`ali: ${e.message}`));
  await login(page, ALI.tg);
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'coins' }, gifts: [] }));
  const section = page.locator('.section', { hasText: 'uchqunli nikingiz' });
  await section.waitFor({ timeout: 30_000 });
  await section.scrollIntoViewIfNeeded();
  check((await section.locator('input, textarea').count()) === 0, 'salyutda matn maydoni yo‘q');
  await shot(page, '1-salyut-oynasi.jpg');
  const coinsBefore = await page.evaluate(() => window.__app.getState().profile.coins);
  const buy = page.locator('button.btn', { hasText: /^\s*500\s*$/ });
  await buy.scrollIntoViewIfNeeded();
  await buy.click();
  await page.locator('.toasts p', { hasText: 'Uyingiz ustiga qarang' }).waitFor({ timeout: 30_000 });
  await sampler(page);
  const mine = await page.evaluate(() => window.__app.getState().salutes);
  check(mine.length === 1 && mine[0].plot === plot && mine[0].nick === ALI.nick, `salyut o‘z uyi ustida, nik bilan (${JSON.stringify(mine[0] ?? null)})`);
  check(mine[0] && Math.abs(mine[0].ends - mine[0].starts - 3_600_000) < 2000, 'salyut 1 soat');
  await page.waitForFunction((c) => window.__app.getState().profile.coins < c, coinsBefore, { timeout: 15_000 });
  check(true, `tanga yechildi: ${coinsBefore} → ${await page.evaluate(() => window.__app.getState().profile.coins)}`);

  // Kechasi shou: raketa → shar → oltin tol → nik.
  await pose(page, plot, 0.95);
  await replay(page, 0);
  await page.waitForTimeout(1100);
  await shot(page, '2-tun-raketa.jpg');
  await page.waitForTimeout(1400);
  await shot(page, '3-tun-shar.jpg');
  await page.waitForTimeout(4300);
  await shot(page, '4-tun-oltin-tol.jpg');
  await page.waitForTimeout(3500);
  await shot(page, '5-tun-uchqunli-nik.jpg');
  await page.waitForTimeout(4500);
  const after = await page.evaluate(() => ({ ...window.__salute.stats }));
  check(after.nicks >= 1, `shoudan keyin nik osmonda qoladi (nicks=${after.nicks})`);
  await shot(page, '6-tun-nik-qoldi.jpg');
  const perf = await sampled(page);
  check(perf.alive > 300 && perf.alive <= 3500, `uchqunlar: eng ko‘pi ${perf.alive} (mid ≤ 3500)`);
  check(perf.median <= 2, `kadr narxi: mediana ${perf.median.toFixed(2)} ms, p95 ${perf.p95.toFixed(2)} ms, max ${perf.max.toFixed(2)} ms (≤ 2 ms)`);

  // ---------- 3. Mehmon jonli ko'rdi (server har 5 s) ----------
  await guest.waitForFunction((p) => window.__app.getState().salutes.some((x) => x.plot === p), plot, { timeout: 20_000 });
  check(true, 'boshqa odam salyutni jonli oldi (fireworks hodisasi)');
  await sampler(guest);
  await pose(guest, plot, 0.95);
  await guest.waitForTimeout(2500);
  await shot(guest, '7-mehmon-nik.jpg');
  const g1 = await sampled(guest);
  check(g1.nicks >= 1, `mehmonda ham nik ko‘rinadi (nicks=${g1.nicks})`);

  // Takror: 10 daqiqadan keyin shou yana (boshlanishni 10 daqiqa − 1 s orqaga suramiz).
  await replay(guest, 600_000 - 1000);
  await sampler(guest);
  await guest.waitForTimeout(3500);
  const g2 = await sampled(guest);
  check(g2.alive > 300, `10 daqiqada takror shou (uchqunlar ${g2.alive})`);
  await shot(guest, '8-takror-shou.jpg');

  // Sahifa qayta ochilsa — snapshotdan (api_salute).
  await guest.reload();
  await guest.waitForFunction((p) => window.__app?.getState().salutes.some((x) => x.plot === p), plot, { timeout: 60_000 });
  check(true, 'qayta ochilganda faol salyut ro‘yxatdan keladi');

  // ---------- 4. Kunduzi: osmon biroz xiralashadi ----------
  await pose(page, plot, 0.42);
  await page.waitForTimeout(1500);
  await shot(page, '9a-kunduz-oldin.jpg');
  await replay(page, 0);
  await page.waitForTimeout(3000);
  const dim = await page.evaluate(() => window.__salute.sky.dim);
  check(dim > 0.5, `kunduzi shou paytida osmon xiralashdi (dim=${dim.toFixed(2)})`);
  await shot(page, '9b-kunduz-shou.jpg');
  await page.waitForTimeout(20_000);
  const dim2 = await page.evaluate(() => window.__salute.sky.dim);
  check(dim2 < 0.2, `shoudan keyin osmon asta qaytdi (dim=${dim2.toFixed(2)})`);

  // ---------- 5. Uyi yo'q odam — minora ustida ----------
  const v = await s.call('my_salute_coins', {}, valiToken);
  check(v?.salute?.plot === null && v.salute.nick === VALI.nick, `uyi yo‘q — minora (plot=null, ${JSON.stringify(v?.salute ?? v)})`);
  await page.waitForFunction(() => window.__app.getState().salutes.some((x) => x.plot === null), null, { timeout: 20_000 });
  check(true, 'ikkita salyut bir vaqtda faol');
  await page.evaluate(() => { const now = Date.now(); window.__app.setState({ salutes: window.__app.getState().salutes.map((x) => (x.plot === null ? { ...x, starts: now } : x)) }); });
  await pose(page, null, 0.95);
  await page.waitForTimeout(5000);
  await shot(page, '10-minora-salyut.jpg');
  await page.waitForTimeout(6000);
  await shot(page, '11-minora-nik.jpg');

  // ---------- 6. Mushak — 5 s, faqat shar, niksiz ----------
  await page.evaluate(() => window.__app.setState({ salutes: [] }));
  await page.waitForTimeout(500);
  await pose(page, plot, 0.95);
  await page.waitForTimeout(800);
  await sampler(page);
  await page.evaluate((p) => window.__startFireworks(p), plot);
  await page.waitForTimeout(2200);
  await shot(page, '12-mushak.jpg');
  const m = await sampled(page);
  check(m.alive > 100 && m.nicks === 0, `mushak: shar uchqunlari ${m.alive}, nik yo‘q`);
  await page.waitForTimeout(6000);
  const m2 = await page.evaluate(() => ({ ...window.__salute.stats }));
  check(m2.shows === 0, `mushak 5 s da tugadi (shows=${m2.shows}, alive=${m2.alive})`);

  // ---------- 7. Ovoz yoqilgan ----------
  await page.evaluate(() => window.__app.setState({ isSound: true }));
  await page.mouse.click(200, 400);
  await page.evaluate((p) => window.__startFireworks(p), plot);
  await page.waitForTimeout(3000);
  check(!errors.some((e) => e.startsWith('ali')), 'ovoz yoqilganda xato yo‘q');

  // ---------- 8. Video rejimi ----------
  const vctx = await browser.newContext({ viewport: { width: 1080 / 2, height: 1920 / 2 }, deviceScaleFactor: 2 });
  await vctx.addInitScript(init);
  const video = await vctx.newPage();
  video.on('pageerror', (e) => errors.push(`video: ${e.message}`));
  await video.goto(`${s.SITE}/?video=1`);
  await video.waitForFunction((p) => Boolean(window.__scene && window.__salute) && window.__app.getState().salutes.some((x) => x.plot === p), plot, { timeout: 60_000 });
  await replay(video, 0);
  await sampler(video);
  await pose(video, plot, 0.95);
  await video.waitForTimeout(3000);
  const vs = await sampled(video);
  check(vs.alive > 100, `?video=1 rejimida shou ishlaydi (uchqunlar ${vs.alive})`);
  await shot(video, '13-video-rejim.jpg');
} catch (e) {
  failures.push(String(e?.stack ?? e));
  console.error(e);
} finally {
  await browser.close();
  await s.stop();
}
check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
console.log(failures.length ? `\n✗ ${failures.length} ta muammo` : '\n✓ hammasi joyida');
process.exit(failures.length ? 1 : 0);
