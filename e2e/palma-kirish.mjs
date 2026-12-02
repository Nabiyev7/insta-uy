/** 37-qadam: "PALMA OROL" kirishi — ark va ko'prik skrinshotlari (kun/tun, 3 burchak: ko'prikdan, yuqoridan, uzoqdan) + tepadan orol va xarita.
 *  Ishga tushirish: node e2e/palma-kirish.mjs [chiqish papkasi] [sifat] (sukut: docs/palma-orol/37-kirish, mid). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';
import { ARCH_LY, MAIN_Y, palmaToWorld } from '../packages/shared/src/palma/geometry.ts';

const out = process.argv[2] ?? path.join(root, 'docs/palma-orol/37-kirish');
const quality = process.argv[3] ?? 'mid';
mkdirSync(out, { recursive: true });
const P = (lx, ly) => palmaToWorld(lx, ly);
const pose = (eye, eyeY, target, targetY) => ({ x: eye[0], y: eyeY, z: eye[1], tx: target[0], ty: targetY, tz: target[1] });
const SHOTS = {
  koprikdan: pose(P(-4, MAIN_Y - 30), 3.2, P(0, ARCH_LY), 16),
  yuqoridan: pose(P(-70, ARCH_LY - 95), 62, P(0, ARCH_LY - 10), 6),
  uzoqdan: pose(P(40, MAIN_Y - 250), 40, P(0, ARCH_LY), 12),
};
/** Tepadan orol — shahar kamerasi (balandda tuman uzoqroq). */
const ISLAND = (() => { const [x, z] = P(0, -120); return { x, z, yaw: -2.36, height: 560 }; })();
const LIGHT = { kun: 0.52, tun: 0.97 };

const server = await startServers({ base: 8857, site: 5243 });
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
  for (const [light, day] of Object.entries(LIGHT)) {
    for (const [name, p] of Object.entries(SHOTS)) {
      await page.evaluate(([pp, d]) => {
        window.__setMode('city');
        Object.assign(window.__city, { view: { x: pp.tx, z: pp.tz, yaw: 0.6, height: 90 }, flight: null });
        Object.assign(window.__director, { dayFraction: d, season: 'yoz', weather: 'ochiq', pose: pp });
      }, [p, day]);
      await page.waitForTimeout(4000);
      await page.screenshot({ path: path.join(out, `${name}-${light}.jpg`), type: 'jpeg', quality: 82 });
      console.log(`${name}-${light}.jpg`);
    }
    await page.evaluate(([v, d]) => {
      Object.assign(window.__director, { dayFraction: d, pose: null });
      Object.assign(window.__city, { view: v, flight: null });
    }, [ISLAND, day]);
    await page.waitForTimeout(7000);
    await page.screenshot({ path: path.join(out, `orol-${light}.jpg`), type: 'jpeg', quality: 82 });
    console.log(`orol-${light}.jpg`);
  }
  await page.evaluate(() => { window.__director.pose = null; window.__director.dayFraction = null; window.__app.setState({ isClean: false, panel: { kind: 'map' } }); });
  await page.waitForTimeout(2000);
  await page.locator('canvas.bigmap').screenshot({ path: path.join(out, 'xarita.jpg'), type: 'jpeg', quality: 85 });
  console.log('xarita.jpg', errors.length ? `XATO: ${errors.join(' | ')}` : 'xatosiz');
} finally {
  await browser.close();
  await server.stop();
}
