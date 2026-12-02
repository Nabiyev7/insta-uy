/** 34-qadam: tungi ko'rinish — 3 joy (markaz, mahalla, Ko'l bo'yi) kechasi, telefon o'lchamida, kamera qotirilgan.
 *  Ishga tushirish: node e2e/tun.mjs <oldin|keyin> [sifat: mid|low|high]  (dev server DEMO=1 kerak) → docs/chat/tun-oldin-keyin/<nom>-<joy>.jpg */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { root } from './harness.mjs';

const site = process.env.SITE_URL ?? 'http://localhost:5173';
const name = process.argv[2] ?? 'keyin';
const quality = process.argv[3] ?? 'mid';
const out = path.join(root, 'docs/chat/tun-oldin-keyin');
mkdirSync(out, { recursive: true });
/** Kamera: nishon (tx, tz), undan janubi-sharqqa dist m, up m balandda. */
const SPOTS = {
  markaz: { tx: 0, tz: 60, dist: 120, up: 55 },
  mahalla: { tx: -2, tz: -497, dist: 70, up: 30 },
  kolboyi: { tx: 901, tz: 960, dist: 90, up: 40 },
};
const NIGHT = Number(process.env.TUN ?? 0.97);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await ctx.routeWebSocket(/socket.io/, () => undefined);
await ctx.addInitScript((q) => { localStorage.setItem('quality', q); localStorage.setItem('intro', '1'); localStorage.setItem('lang', 'uz'); }, quality);
const page = await ctx.newPage();
await page.goto(site);
await page.locator('.topbar').waitFor({ timeout: 60_000 });
await page.waitForFunction(() => window.__app.getState().houses.size > 50, null, { timeout: 60_000 });
await page.evaluate(() => window.__app.setState({ isClean: true, panel: null }));
// Mahalla — uylar eng zich joy (demo shahar).
SPOTS.mahalla = { ...SPOTS.mahalla, ...(await page.evaluate(() => {
  const s = window.__app.getState();
  const pts = [...s.houses.keys()].map((id) => s.plotById.get(id)).filter((p) => p && p.type === 'hovli');
  let best = pts[0];
  let n = 0;
  for (const a of pts) { const k = pts.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 60).length; if (k > n) { n = k; best = a; } }
  return { tx: best.x, tz: best.z };
})) };
for (const [spot, v] of Object.entries(SPOTS)) {
  await page.evaluate(([s, d]) => {
    window.__setMode('city');
    Object.assign(window.__city, { view: { x: s.tx, z: s.tz, yaw: 0.6, height: 60 }, flight: null });
    Object.assign(window.__director, { dayFraction: d, season: 'yoz', weather: 'ochiq', pose: { x: s.tx + s.dist * 0.6, y: s.up, z: s.tz + s.dist * 0.8, tx: s.tx, ty: 2, tz: s.tz } });
  }, [v, NIGHT]);
  await page.waitForTimeout(3500);
  await page.screenshot({ path: path.join(out, `${name}-${spot}.jpg`), type: 'jpeg', quality: 80 });
  console.log(`${name}-${spot}.jpg`);
}
await browser.close();
