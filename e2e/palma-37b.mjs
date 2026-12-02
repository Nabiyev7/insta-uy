/** 37b: Palma orol tuzatish rasmlari — tepadan butun orol (kun/tun), bitta barg yaqindan (pristan, yaxta va "Suvda" joylari yarim shaffof —
 *  faqat shu rasm uchun), suv yo'lidan ko'rinish. Ishga tushirish: node e2e/palma-37b.mjs [chiqish papkasi] [sifat] (sukut: docs/palma-orol/37b, mid). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';
import { FRONDS, PALMA_PLOTS, SECTION, palmaToWorld, worldToPalma } from '../packages/shared/src/palma/index.ts';

const out = process.argv[2] ?? path.join(root, 'docs/palma-orol/37b');
const quality = process.argv[3] ?? 'mid';
mkdirSync(out, { recursive: true });
const LIGHT = { kun: 0.52, tun: 0.97 };
/** Tepadan orol — shahar kamerasi. */
const ISLAND = (() => { const [x, z] = palmaToWorld(0, -60); return { x, z, yaw: -2.36 - Math.PI / 2, height: 700 }; })();

/** 4-barg (chap, o'rtada) — o'rtadagi villa va uning orqasidagi suv. */
const frond = FRONDS[3];
const row = PALMA_PLOTS.filter((p) => p.frond === frond.id);
const mid = row[Math.floor(row.length / 2)];
const back = [-Math.cos(mid.face), -Math.sin(mid.face)];
const along = [Math.cos(mid.angle), Math.sin(mid.angle)];
/** Barg uchi tomoni (along yoki −along). */
const [tx, tz] = palmaToWorld(...frond.tip);
const out1 = Math.sign((tx - mid.x) * along[0] + (tz - mid.z) * along[1]) || 1;
const shore = mid.d / 2 + SECTION.beach;
const at = (b, u = 0) => [mid.x + back[0] * b + along[0] * u * out1, mid.z + back[1] * b + along[1] * u * out1];
const pose = (eye, eyeY, target, targetY) => ({ x: eye[0], y: eyeY, z: eye[1], tx: target[0], ty: targetY, tz: target[1] });
const SHOTS = {
  // Barg yaqindan: suv tomondan, yuqoridan villalar qatoriga qarab.
  'barg-yaqin': pose(at(shore + 95, -30), 58, at(shore * 0.4, 6), 0),
  // Suv yo'li: ikki barg orasidagi suv o'rtasidan, barg uchiga qarab (past).
  'suv-yoli': pose(at(shore + 32, -70), 9, at(shore + 32, 110), 0),
};

const server = await startServers({ base: 8877, site: 5263 });
const browser = await launch();
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript((q) => { localStorage.setItem('quality', q); localStorage.setItem('intro', '1'); localStorage.setItem('lang', 'uz'); }, quality);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.SITE);
  await page.locator('.topbar').waitFor({ timeout: 90_000 });
  await page.evaluate(() => window.__app.setState({ isClean: true, panel: null }));
  // Butun orol keng ekranda (telefonda sig'maydi).
  const wide = await (await browser.newContext({ viewport: { width: 1280, height: 860 } })).newPage();
  await wide.addInitScript((q) => { localStorage.setItem('quality', q); localStorage.setItem('intro', '1'); localStorage.setItem('lang', 'uz'); }, 'high');
  await wide.goto(server.SITE);
  await wide.locator('.topbar').waitFor({ timeout: 90_000 });
  await wide.evaluate(() => window.__app.setState({ isClean: true, panel: null }));
  for (const [light, day] of Object.entries(LIGHT)) {
    await wide.evaluate(([v, d]) => {
      window.__setMode('city');
      Object.assign(window.__director, { dayFraction: d, season: 'yoz', weather: 'ochiq', pose: null });
      Object.assign(window.__city, { view: v, flight: null });
    }, [ISLAND, day]);
    await wide.waitForTimeout(9000);
    await wide.screenshot({ path: path.join(out, `orol-${light}.jpg`), type: 'jpeg', quality: 82 });
    console.log(`orol-${light}.jpg`);
  }
  for (const [name, p] of Object.entries(SHOTS)) {
    await page.evaluate(([pp, isBerths]) => {
      window.__palmaBerths(isBerths);
      Object.assign(window.__city, { view: { x: pp.tx, z: pp.tz, yaw: 0.6, height: 90 }, flight: null });
      Object.assign(window.__director, { dayFraction: 0.5, season: 'yoz', weather: 'ochiq', pose: pp });
    }, [p, name === 'barg-yaqin']);
    await page.waitForTimeout(5000);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 82 });
    console.log(`${name}.jpg`);
  }
  await page.evaluate(() => { window.__palmaBerths(false); window.__director.pose = null; window.__director.dayFraction = null; window.__app.setState({ isClean: false, panel: { kind: 'map' } }); });
  await page.waitForTimeout(2000);
  await page.locator('canvas.bigmap').screenshot({ path: path.join(out, 'xarita.jpg'), type: 'jpeg', quality: 85 });
  console.log('xarita.jpg', `barg ${frond.id}, villa ${mid.id}, mahalliy ${worldToPalma(mid.x, mid.z).map((v) => v.toFixed(0))}`, errors.length ? `XATO: ${errors.join(' | ')}` : 'xatosiz');
} finally {
  await browser.close();
  await server.stop();
}
