/** 41-qadam rasmlari va tekshiruvi → docs/palma-orol/41-villa/: Palma villalari (10 dizayn) va bezaklar (tangaga).
 *  Lokal "Hammasi ochiq": egasi-admin villani oladi (dizayn tanlab), bezaklarni tangaga oladi va joylariga qo'yadi.
 *  Rasmlar: bezatilgan villa yaqindan (kun, tun, dengiz tomondan), bitta barg tepadan, do'konning "Palma villa" bo'limi,
 *  villa oynasi (olish, bezash). O'z portlarida, vaqtinchalik bazada. Ishga tushirish: node e2e/palma-villa-41.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';
import { PALMA_PLOTS, PALMA_DECOR, villaDesign } from '../packages/shared/src/index.ts';
import { isShowcase } from '../apps/web/src/logic/palmaVilla.ts';

const out = path.join(root, 'docs/palma-orol/41-villa');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const DESKTOP = { viewport: { width: 1280, height: 760 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

/** Bezatiladigan villa va qo'shnilari (bir barg, bir tomon). */
const MAIN = PALMA_PLOTS.find((p) => p.id === 'PO-B03-09');
const NEIGHBOURS = PALMA_PLOTS.filter((p) => p.frond === MAIN.frond && p.face === MAIN.face && p.id !== MAIN.id && Math.hypot(p.x - MAIN.x, p.z - MAIN.z) < 60);
const FULL = ['darvoza_oltin', 'devor_shisha', 'lavha_oltin', 'mashina_superkar', 'yolak_chiroq', 'old_palma', 'burchak_daraxt', 'tuvak', 'it', 'tom_jakuzi', 'yon_meva', 'yon_sport',
  'basseyn_infinity', 'bar', 'shezlong', 'lounge_kabana', 'plyaj_soyabon', 'gulxan', 'plyaj_gamak', 'pristan_chiroqli', 'yaxta', 'gidrotsikl'];
const SOME = [['darvoza_yogoch', 'devor_buta', 'mashina_jip', 'basseyn_oval', 'jakuzi', 'lounge_besedka', 'qayiq', 'platforma'], ['old_gulzor', 'mashina_sedan', 'basseyn_togri', 'shezlong', 'lounge_gril', 'plyaj_voleybol', 'katamaran', 'tom_quyosh']];

const s = await startServers({ base: 8907, site: 5293, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const { open } = helpers(s);
const browser = await launch();
try {
  const errors = [];
  const ctx = await browser.newContext(DESKTOP);
  await ctx.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'high'); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.locator('.version-tag button', { hasText: 'Admin' }).click();
  await page.waitForFunction(() => window.__app?.getState().profile?.role === 'admin' && !location.search.includes('kirish='), null, { timeout: 60_000 });
  const me = await page.evaluate(() => ({ login: window.__app.getState().profile.login, token: JSON.parse(localStorage.getItem('shahar-auth')).access_token }));
  const admin = await s.adminToken();
  const user = (await s.call('admin_users', { p_q: me.login }, admin))[0];
  await s.call('admin_user', { p_id: user.id, p_action: 'coins', p_data: { delta: 400_000 } }, admin);
  await s.call('admin_setting', { p_key: 'coins_enabled', p_value: true }, admin);

  // ---------- Villa oynasi: bo'sh villa → dizayn tanlash → "Olish" ----------
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), MAIN.id);
  await page.locator('.villa-designs .good').first().waitFor({ timeout: 20_000 });
  check(await page.locator('.villa-designs .good').count() === 10, 'bo‘sh villa: 10 dizayn tanlovi');
  await page.locator('.villa-designs .good[data-id="V08"]').click();
  await shot(page, '5-villa-olish-k.jpg');
  await page.locator('.villa-take .local-buy').click();
  await page.waitForFunction((id) => window.__app.getState().palmaVillas.get(id)?.isMine === true, MAIN.id, { timeout: 20_000 });
  check(true, `villa olindi: ${MAIN.id} (V08)`);

  // Bezaklar tangaga olinadi va joylariga qo'yiladi.
  const buy = async (ids) => { for (const id of ids) { const r = await s.call('my_buy_decor_coins', { p_id: `vb_${id}` }, me.token); if (typeof r !== 'number') throw new Error(`${id}: ${JSON.stringify(r)}`); } };
  const placesOf = (ids, design) => Object.fromEntries(ids.map((id) => PALMA_DECOR.find((d) => d.id === id)).filter((d) => d.spot !== 'tom' || villaDesign(design).roof).map((d) => [d.spot, `vb_${d.id}`]));
  await buy(FULL);
  const placed = await s.call('my_palma_place', { p_plot: MAIN.id, p_places: placesOf(FULL, 'V08') }, me.token);
  check(placed === null || placed === '' || placed?.message === undefined, `22 joydan ${Object.keys(placesOf(FULL, 'V08')).length} tasiga bezak qo‘yildi`);
  const designs = ['V02', 'V05', 'V09', 'V03'];
  for (const [i, p] of NEIGHBOURS.slice(0, 4).entries()) {
    await s.call('my_palma_claim', { p_plot: p.id, p_design: designs[i] }, me.token);
    const set = SOME[i % 2];
    await buy(set);
    await s.call('my_palma_place', { p_plot: p.id, p_places: placesOf(set, designs[i]) }, me.token);
  }
  // Boshqa villaga mos emas joy — rad.
  const bad = await s.call('my_palma_place', { p_plot: MAIN.id, p_places: { lounge: 'vb_yaxta' } }, me.token);
  check(String(bad?.message ?? '').includes('wrong_spot'), 'bezak faqat o‘z joyiga (lounge ← yaxta: rad)');
  await page.evaluate(() => window.__refreshLots());
  await page.waitForFunction(() => window.__app.getState().palmaVillas.size >= 5, null, { timeout: 20_000 });

  // ---------- Villa oynasi: bezash ----------
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), MAIN.id);
  await page.locator('.villa-spot').first().waitFor({ timeout: 20_000 });
  check(await page.locator('.villa-spot').count() === 22, 'villa oynasi: 22 joy (V08 — tomi bor)');
  await shot(page, '7-villa-bezash-k.jpg');

  // ---------- Do'kon: "Palma villa" bo'limi ----------
  await page.evaluate(() => { localStorage.removeItem('shopPick'); window.__app.setState({ panel: { kind: 'shop' } }); });
  await page.locator('.tabs.chips button', { hasText: 'Palma villa' }).click();
  await page.locator('.good[data-id^="vb_"]').first().waitFor({ timeout: 20_000 });
  check(await page.locator('.good[data-id^="vb_"]').count() === 38, 'do‘kon: "Palma villa" bo‘limida 38 bezak (tekin pristan sotilmaydi)');
  check(await page.locator('.good[data-id="vb_yaxta"]').count() === 1, 'yaxta bor (10 000 tanga)');
  await shot(page, '6-dokon-palma-k.jpg');
  await page.evaluate(() => window.__app.setState({ panel: null, isClean: true }));

  // ---------- Kamera: yaqindan (kun, tun), dengizdan, barg tepadan ----------
  const day = (d) => page.evaluate((v) => Object.assign(window.__director, { pose: null, dayFraction: v, season: 'yoz', weather: 'ochiq' }), d);
  const front = Math.PI / 2 - MAIN.face;
  const cityAt = async (x, z, yaw, height, wait = 5000) => {
    await page.evaluate(([vx, vz, y, h]) => { window.__setMode('city'); Object.assign(window.__city, { view: { x: vx, z: vz, yaw: y, height: h }, flight: null }); }, [x, z, yaw, height]);
    await page.waitForTimeout(wait);
  };
  await day(0.45);
  await cityAt(MAIN.x, MAIN.z, front + 0.5, 28, 9000);
  await shot(page, '1-villa-yaqin-kun-k.jpg');
  await cityAt(MAIN.x, MAIN.z, front + Math.PI - 0.5, 30);
  await shot(page, '2-villa-dengizdan-kun-k.jpg');
  await day(0.93);
  await cityAt(MAIN.x, MAIN.z, front + 0.5, 28);
  await shot(page, '3-villa-yaqin-tun-k.jpg');
  await cityAt(MAIN.x, MAIN.z, front + Math.PI - 0.5, 30);
  await shot(page, '3b-villa-dengizdan-tun-k.jpg');
  await day(0.45);
  await cityAt(MAIN.x, MAIN.z, front + 0.2, 160);
  await shot(page, '4-barg-tepadan-k.jpg');
  // 43-qadam: butun orol — egasi yo'qlarining yarmida namuna villa, qolgani bo'sh ("Sotuvda" taxtasi); kun va tun.
  const cx = PALMA_PLOTS.reduce((s, p) => s + p.x, 0) / PALMA_PLOTS.length;
  const cz = PALMA_PLOTS.reduce((s, p) => s + p.z, 0) / PALMA_PLOTS.length;
  await cityAt(cx, cz, front + 0.3, 420, 9000);
  await shot(page, '9-orol-kun-k.jpg');
  await day(0.93);
  await cityAt(cx, cz, front + 0.3, 420, 6000);
  await shot(page, '9b-orol-tun-k.jpg');
  await day(0.45);
  // Bo'sh uchastka (egasi ham, namuna villasi ham yo'q): "Sotuvda" taxtasi yo'l tomonda.
  const empty = PALMA_PLOTS.find((p) => !isShowcase(p.id) && p.frond === MAIN.frond && p.id !== MAIN.id && !NEIGHBOURS.slice(0, 4).some((n) => n.id === p.id));
  await cityAt(empty.x, empty.z, Math.PI / 2 - empty.face + 0.4, 16, 6000);
  await shot(page, '10-bosh-uchastka-taxta-k.jpg');
  await ctx.close();

  // ---------- Telefon: villa va do'kon ----------
  const phone = await browser.newContext(PHONE);
  await phone.addInitScript(() => { localStorage.setItem('lang', 'ru'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); });
  const tp = await phone.newPage();
  tp.on('pageerror', (e) => errors.push(e.message));
  await open(tp);
  await tp.evaluate(([x, z, y]) => { window.__app.setState({ isClean: true }); Object.assign(window.__director, { pose: null, dayFraction: 0.45, season: 'yoz', weather: 'ochiq' }); window.__setMode('city'); Object.assign(window.__city, { view: { x, z, yaw: y, height: 40 }, flight: null }); }, [MAIN.x, MAIN.z, front + 0.6]);
  await tp.waitForTimeout(9000);
  await shot(tp, '1-villa-yaqin-kun-t.jpg');
  await tp.evaluate((id) => window.__app.setState({ isClean: false, panel: { kind: 'palma', id } }), MAIN.id);
  await tp.waitForTimeout(1500);
  await shot(tp, '8-villa-oynasi-ru-t.jpg');
  await phone.close();

  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 41: hammasi o‘tdi');
