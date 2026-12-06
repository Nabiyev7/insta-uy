/** 42-qadam rasmlari va tekshiruvi → docs/chat/nomlar-42/: premium uylar — "Kottejlar" (3) va "Palma villalari" (10),
 *  har kartada "qayerga quriladi", mos bo'lmagan uchastkada sabab va "Mos uchastkani ko'rsat". uz (kompyuter) va ru (telefon).
 *  O'z portlarida, vaqtinchalik bazada, lokal "Hammasi ochiq". Ishga tushirish: node e2e/nomlar-42.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';
import { PALMA_PLOTS } from '../packages/shared/src/index.ts';

const out = path.join(root, 'docs/chat/nomlar-42');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const TEXT = {
  uz: { premium: 'Premium', tab: 'Premium uylar', cottages: 'Kottejlar', villas: 'Palma villalari', names: ['Zamonaviy kottej', 'Tog‘ kotteji', 'Ichki hovlili kottej'], where: 'Shahardagi katta hovli uchastkalariga (30×42 m) quriladi', palma: 'Faqat Palma orolda (124 ta uchastka)', fit: 'Mos uchastkani ko‘rsat' },
  ru: { premium: 'Премиум', tab: 'Премиум-дома', cottages: 'Коттеджи', villas: 'Виллы на Пальме', names: ['Современный коттедж', 'Горный коттедж', 'Коттедж с внутренним двором'], where: 'Строится на больших участках в городе (30×42 м)', palma: 'Только на острове Пальма (участков: 124)', fit: 'Показать подходящий участок' },
};

const s = await startServers({ base: 8917, site: 5303, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const { open } = helpers(s);
const browser = await launch();
const errors = [];

/** Bo'sh villa (30×42) va bo'sh hovli uchastkasi ochiq tumanda. */
const pickPlots = (page) => page.evaluate(() => {
  const st = window.__app.getState();
  const openIds = new Set(st.boot.districts.filter((d) => d.open).map((d) => d.id));
  const free = (type) => st.plan.plots.filter((p) => p.type === type && !st.houses.has(p.id) && openIds.has(p.districtId)).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]?.id ?? null;
  return { villa: free('villa'), hovli: free('hovli') };
});

const run = async (lang, opts, suffix) => {
  const L = TEXT[lang];
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript((l) => { localStorage.setItem('lang', l); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'mid'); }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await open(page);
  await page.locator('.version-tag button', { hasText: 'Admin' }).click();
  await page.waitForFunction(() => window.__app?.getState().profile?.role === 'admin' && !location.search.includes('kirish='), null, { timeout: 60_000 });

  // ---------- Do'kon → Premium → "Premium uylar" ----------
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'shop' } }));
  await page.locator('.sheet button', { hasText: L.premium }).first().click();
  await page.locator('.premium-tabs button', { hasText: L.tab }).click();
  await page.locator('.cottages .design-card').first().waitFor({ timeout: 20_000 });
  const names = await page.locator('.cottages .design-head b').allTextContents();
  check(JSON.stringify(names) === JSON.stringify(L.names), `${lang}: kottej nomlari (${names.join(' | ')})`);
  check(await page.locator('.cottages .group-title').innerText() === L.cottages && await page.locator('.palma-villas .group-title').innerText() === L.villas, `${lang}: 2 guruh — "${L.cottages}", "${L.villas}"`);
  check(await page.locator('.palma-villas .design-card').count() === 10, `${lang}: Palma villalari — 10 ta`);
  check((await page.locator('.cottages .design-where').allTextContents()).every((x) => x.includes(L.where)), `${lang}: kottej kartasida "${L.where}"`);
  check((await page.locator('.palma-villas .design-where').allTextContents()).every((x) => x.includes(L.palma)), `${lang}: villa kartasida "${L.palma}"`);
  await page.waitForFunction(() => [...document.querySelectorAll('.cottages .design-card img')].every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15_000 });
  await shot(page, `1-dokon-kottejlar-${lang}${suffix}.jpg`);
  await page.locator('.palma-villas .group-title').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await shot(page, `2-dokon-palma-villalari-${lang}${suffix}.jpg`);

  // ---------- Sotib olish oynasi: katta hovli uchastkasi ----------
  const plots = await pickPlots(page);
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), plots.villa);
  await page.locator('.designs .design-card').first().waitFor({ timeout: 20_000 });
  await page.locator('.designs .design-card').first().scrollIntoViewIfNeeded();
  check((await page.locator('.designs .design-where').allTextContents()).length === 3, `${lang}: uchastka oynasida 3 kottej, har birida "qayerga quriladi"`);
  await shot(page, `3-uchastka-kottej-${lang}${suffix}.jpg`);

  // ---------- Mos emas: oddiy hovli → sabab + "Mos uchastkani ko'rsat" ----------
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'plot', id } }), plots.hovli);
  const fit = page.locator('.not-fit .show-fit');
  await fit.waitFor({ timeout: 20_000 });
  await fit.scrollIntoViewIfNeeded();
  check(await page.locator('.not-fit .bot-buy').count() === 0 && (await fit.innerText()).includes(L.fit), `${lang}: hovlida "Olish" yo‘q — sabab va "${L.fit}"`);
  await shot(page, `4-mos-emas-${lang}${suffix}.jpg`);
  await fit.click();
  await page.waitForFunction(() => { const st = window.__app.getState(); return st.panel?.kind === 'plot' && st.plotById.get(st.panel.id)?.type === 'villa' && st.designPreview?.plot === st.panel.id; }, null, { timeout: 20_000 });
  check(true, `${lang}: "${L.fit}" — katta hovli uchastkasiga olib bordi, kottej shu joyda ko‘rsatildi`);
  await page.waitForTimeout(5000);
  await shot(page, `5-mos-uchastka-${lang}${suffix}.jpg`);

  // ---------- Palma villa olish oynasi ----------
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), PALMA_PLOTS[0].id);
  await page.locator('.villa-designs .good').first().waitFor({ timeout: 20_000 });
  check((await page.locator('.sheet .design-where').innerText()).includes(L.palma), `${lang}: villa olish oynasida "${L.palma}"`);
  await shot(page, `6-palma-villa-olish-${lang}${suffix}.jpg`);
  await ctx.close();
};

try {
  await run('uz', { viewport: { width: 1280, height: 760 } }, '-k');
  await run('ru', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, '-t');
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 42: hammasi o‘tdi');
