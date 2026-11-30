/** Ijtimoiy tarmoq rasmi (1200×630, 28-qadam): chapda logotip, o'ngda nom va shior, fon #0d1a2e → apps/web/public/og.png.
 *  `--hero` bilan — ishlab turgan saytdan (SITE_URL, sukut localhost:5173) qahramon kadri ham: apps/web/public/hero.webp. */
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { cleanSvg } from './build-icons.mjs';

const root = (f) => fileURLToPath(new URL(`../${f}`, import.meta.url));
const out = (f) => root(`apps/web/public/${f}`);
const font = (w) => pathToFileURL(root(`node_modules/@fontsource/montserrat/files/montserrat-latin-${w}-normal.woff2`)).href;
const logo = cleanSvg(readFileSync(root('docs/chat/logo/citylanduz-logo.svg'), 'utf8')).replace(/width="\d+" height="\d+"/, 'width="400" height="400"');

const OG_HTML = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: M; font-weight: 800; src: url('${font(800)}'); }
@font-face { font-family: M; font-weight: 500; src: url('${font(500)}'); }
* { margin: 0; } body { width: 1200px; height: 630px; background: radial-gradient(circle at 25% 50%, #173563 0, #0d1a2e 62%); color: #fff; font-family: M; display: flex; align-items: center; gap: 64px; padding: 0 80px; box-sizing: border-box; }
.t b { display: block; font-weight: 800; font-size: 76px; line-height: 1.05; }
.t i { display: block; width: 120px; height: 8px; background: #f5c451; margin: 30px 0; border-radius: 4px; }
.t p { font-weight: 500; font-size: 34px; line-height: 1.35; color: #e8eefb; }
.t p.g { color: #f5c451; margin-top: 16px; }
</style></head><body>${logo}<div class="t"><b>CityLand UZ</b><i></i><p>Obunachilar uchun 3D shahar</p><p class="g">Bepul uy · do‘stlar bilan</p></div></body></html>`;

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const file = path.join(mkdtempSync(path.join(tmpdir(), 'og-')), 'og.html');
  writeFileSync(file, OG_HTML);
  await page.goto(pathToFileURL(file).href);
  await page.evaluate(() => document.fonts.ready);
  await sharp(await page.screenshot()).png({ palette: true, quality: 90 }).toFile(out('og.png'));
  console.log('og.png tayyor');
  if (process.argv.includes('--hero')) {
    const site = process.env.SITE_URL ?? 'http://localhost:5173';
    await page.goto(`${site}/?video=1`);
    await page.waitForFunction(() => '__video' in window);
    await page.evaluate(async () => { await window.__video.setup(['P0001'], { time: 0.4 }); await window.__video.frame(1.9); });
    await page.addStyleTag({ content: '.hud,.photo-bar,.toasts{display:none!important}' });
    await page.waitForTimeout(800);
    await sharp(await page.screenshot()).webp({ quality: 82 }).toFile(out('hero.webp'));
    console.log('hero.webp tayyor');
  }
} finally {
  await browser.close();
}
