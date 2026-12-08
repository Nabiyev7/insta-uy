/** 37-qadam: haqiqiy saytda PALMA OROL — piyoda: xarita → "PALMA OROL" → ko'prik → ark; shahar: xaritadan uchastka → villa oynasi.
 *  45-qadam: villa sotuvi ochiq — bo'sh uchastkada narx (Stars) va bot havolasi `buy_hv_<uchastka>_<V..>`; mehmonga versiya yozuvi yo'q.
 *  Hech narsa o'zgartirilmaydi (mehmon sifatida). Ishga tushirish: node e2e/prod-palma.mjs [rasm papkasi] */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { WORLD_MAX } from '../packages/shared/src/palma/geometry.ts';
import { PALMA_PLOTS } from '../packages/shared/src/palma/plan.ts';
import { CITY_HALF } from '../packages/shared/src/masterplan/geometry.ts';

const SITE = process.env.SITE ?? 'https://citylanduz.pages.dev/';
const out = process.argv[2] ?? 'docs/palma-orol/37-kirish';
mkdirSync(out, { recursive: true });
/** mapCanvas.ts bilan bir xil. */
const LO = -CITY_HALF - 50;
const SPAN = WORLD_MAX + 20 - LO;
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-quic', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--ssl-version-max=tls1.2'] });
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(SITE, { timeout: 60_000 });
  await page.locator('.nav5').waitFor({ timeout: 90_000 });
  await page.waitForTimeout(3000);
  check(await page.locator('.version-tag').count() === 0, 'mehmonga versiya yozuvi ko‘rinmaydi');
  const shot = (name) => page.screenshot({ path: path.join(out, `prod-${name}.jpg`), type: 'jpeg', quality: 80 });
  const place = () => page.locator('.pill.place b').innerText().catch(() => '');
  const openMap = () => page.locator('.nav5').getByRole('button', { name: 'Xarita' }).click();
  /** "PALMA OROL" tugmasi xaritani yopmaydi — "Yopish" bilan yopiladi. */
  const closeSheet = async () => { const x = page.locator('.sheet').getByRole('button', { name: 'Yopish' }); if (await x.isVisible().catch(() => false)) await x.click(); };

  // 1) Piyoda → xarita → "PALMA OROL": ko'prik boshi.
  await page.getByRole('button', { name: 'Piyoda' }).click();
  await page.waitForTimeout(1500);
  await openMap();
  await page.getByRole('button', { name: 'PALMA OROL' }).click();
  await page.waitForTimeout(1000);
  await closeSheet();
  await page.waitForTimeout(6000);
  check((await place()) === 'PALMA OROL', `ko‘prik boshida — joy nomi "${await place()}"`);
  await shot('1-koprik');

  // 2) Ko'prik bo'ylab yuguradi → ark.
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(4500);
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  await page.waitForTimeout(1500);
  await shot('2-ark');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(3000);
  await page.keyboard.up('KeyW');
  await page.waitForTimeout(1500);
  check((await place()) === 'PALMA OROL', 'ark ostidan o‘tib, orolda');
  await shot('3-orol');

  // 3) Shahar rejimi → xaritadan uchastka → markazni bosish → villa oynasi (45: narx va "Botda sotib olish").
  await page.getByRole('button', { name: 'Shahar' }).click();
  await page.waitForTimeout(1500);
  const plot = PALMA_PLOTS.find((p) => p.frond === 4 && p.n === 9);
  await openMap();
  const map = page.locator('canvas.bigmap');
  await map.waitFor();
  const mb = await map.boundingBox();
  await page.mouse.click(mb.x + ((plot.x - LO) / SPAN) * mb.width, mb.y + ((plot.z - LO) / SPAN) * mb.height);
  await page.waitForTimeout(800);
  await closeSheet();
  await page.waitForTimeout(5000);
  const box = await page.locator('canvas').first().boundingBox();
  let sheet = '';
  // Shahar kamerasi markazi — uchastka atrofi; topilmasa ekran bo'ylab bir necha nuqta (barglar orasida suv va yo'l bor).
  const spots = [[0, 0], [0, 40], [0, -40], [40, 0], [-40, 0], [0, 100], [0, -100], [80, 60], [-80, 60], [80, -60], [-80, -60], [0, 180], [120, 150], [-120, 150]];
  for (const [dx, dy] of spots) {
    await page.mouse.click(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy);
    sheet = await page.locator('.sheet').innerText({ timeout: 2000 }).catch(() => '');
    if (sheet) { console.log(`  bosildi: (${dx}, ${dy})`); break; }
  }
  check(sheet.includes('Palma villa') && /\d+ Stars/.test(sheet), `villa oynasi, narx bilan: ${sheet.split('\n').slice(0, 3).join(' | ')}`);
  const href = await page.locator('.villa-take a.bot-buy').getAttribute('href', { timeout: 5000 }).catch(() => '');
  check(/start=buy_hv_PO-B\d{2}-\d{2}_V(0[1-9]|10)$/.test(href ?? ''), `"Olish" botga olib boradi: ${href}`);
  check(!/Olish \(lokal\)|Bepul uy/.test(sheet), 'lokal/bepul tugma yo‘q');
  await shot('4-villa-sotuvda');
  check(errors.length === 0, `brauzer xatolari yo‘q ${errors.slice(0, 3).join(' | ')}`);
} finally {
  await browser.close();
}
console.log(failures.length === 0 ? '\nHammasi o‘tdi.' : `\nXato: ${failures.length}\n${failures.join('\n')}`);
process.exit(failures.length === 0 ? 0 : 1);
