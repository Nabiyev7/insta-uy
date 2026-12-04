/** 38-qadam rasmlari → docs/chat/lokal-38/: versiya, ikkala rejim, soxta aholi bilan shahar (kun/tun), `npm run farq` natijasi, bot xabari.
 *  O'z portlarida, vaqtinchalik bazada (egasining `npm run dev` iga tegmaydi). Ishga tushirish: node e2e/lokal38-rasmlar.mjs */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers, waitFor } from './harness.mjs';
import { commitsBetween, localVersion, plainTitle, successText } from '../scripts/server-holat.mjs';

const out = path.join(root, 'docs/chat/lokal-38');
mkdirSync(out, { recursive: true });
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: name.endsWith('.png') ? 'png' : 'jpeg', ...(name.endsWith('.png') ? {} : { quality: 82 }) }).then(() => console.log('✓', name));
const esc = (t) => t.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const s = await startServers({ base: 8827, site: 5213, hasDemo: false, env: { AHOLI: '1', LOKAL_REJIM: 'ochiq' } });
const browser = await launch();
try {
  // ---------- Sayt: "Hammasi ochiq" ----------
  const ctx = await browser.newContext(PHONE);
  await ctx.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const page = await ctx.newPage();
  await page.goto(s.SITE);
  await page.locator('.nav5').waitFor({ state: 'attached', timeout: 90_000 });
  await page.waitForFunction(() => window.__app.getState().houses.size > 200, null, { timeout: 90_000 });
  await waitFor(() => page.locator('.version-tag .mode').count().then((n) => n > 0), 'versiya');
  await page.waitForTimeout(2500);
  await shot(page, '1-lokal-versiya-ochiq.png');

  const spot = await page.evaluate(() => {
    const st = window.__app.getState();
    const pts = [...st.houses.keys()].map((id) => st.plotById.get(id)).filter(Boolean);
    let best = pts[0];
    let n = 0;
    for (const a of pts) { const k = pts.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 70).length; if (k > n) { n = k; best = a; } }
    return { tx: best.x, tz: best.z };
  });
  for (const [name, day] of [['5-aholi-kun.jpg', 0.45], ['6-aholi-tun.jpg', 0.97]]) {
    await page.evaluate(([p, d]) => {
      window.__app.setState({ isClean: true, panel: null });
      window.__setMode('city');
      Object.assign(window.__city, { view: { x: p.tx, z: p.tz, yaw: 0.6, height: 60 }, flight: null });
      Object.assign(window.__director, { dayFraction: d, season: 'yoz', weather: 'ochiq', pose: { x: p.tx + 70, y: 45, z: p.tz + 90, tx: p.tx, ty: 2, tz: p.tz } });
    }, [spot, day]);
    await page.waitForTimeout(4000);
    await shot(page, name);
  }
  await page.evaluate(() => window.__app.setState({ isClean: false }));
  const palmaId = Object.keys((await (await fetch(`${s.API}/dev/mode`)).json()).palma)[0];
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), palmaId);
  await page.locator('.sheet').waitFor();
  await page.waitForTimeout(800);
  await shot(page, '3-sayt-ochiq-palma.png');

  // ---------- Admin: rejim tugmasi ----------
  const admin = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  await admin.goto(s.ADMIN);
  await admin.getByPlaceholder('Login').fill('admin');
  await admin.getByPlaceholder('Parol').fill('admin12345');
  await admin.getByRole('button', { name: 'Kirish' }).click();
  await admin.locator('.versiya .local-mode').waitFor({ timeout: 30_000 });
  await admin.waitForTimeout(1200);
  await shot(admin, '2-admin-rejim-ochiq.png');
  await admin.locator('.versiya').getByRole('button', { name: 'Serverdek' }).click();
  await waitFor(() => admin.locator('.versiya button[aria-pressed="true"]').innerText().then((t) => t === 'Serverdek'), 'serverdek', 60_000);
  await admin.waitForTimeout(800);
  await shot(admin, '2-admin-rejim-serverdek.png');

  // ---------- Sayt: "Serverdek" ----------
  await page.reload();
  await page.locator('.nav5').waitFor({ state: 'attached', timeout: 90_000 });
  await waitFor(() => page.locator('.version-tag .mode.serverdek[aria-pressed="true"]').count().then((n) => n > 0), 'serverdek belgisi');
  await page.evaluate((id) => window.__app.setState({ panel: { kind: 'palma', id } }), palmaId);
  await page.locator('.sheet').waitFor();
  await page.waitForTimeout(1500);
  await shot(page, '4-sayt-serverdek-palma.png');
  await admin.locator('.versiya').getByRole('button', { name: 'Hammasi ochiq' }).click();
  await waitFor(() => admin.locator('.versiya button[aria-pressed="true"]').innerText().then((t) => t === 'Hammasi ochiq'), 'ochiq', 60_000);

  // ---------- `npm run farq` va bot xabari (matn → rasm) ----------
  let farq = '';
  try { farq = execFileSync(process.execPath, ['scripts/farq.mjs'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { farq = e.stdout ?? String(e); }
  const term = await browser.newPage({ viewport: { width: 900, height: 200 }, deviceScaleFactor: 2 });
  await term.setContent(`<body style="margin:0;background:#0d1117"><pre style="margin:0;padding:18px 22px;color:#e6edf3;font:14px/1.5 Consolas,monospace;white-space:pre-wrap">$ npm run farq\n\n${esc(farq).replace(/✓/g, '<b style="color:#3fb950">✓</b>').replace(/✗/g, '<b style="color:#f85149">✗</b>').replace(/(=== .* ===)/g, '<b style="color:#f5c451">$1</b>')}</pre></body>`);
  await term.screenshot({ path: path.join(out, '7-npm-run-farq.png'), fullPage: true });
  console.log('✓ 7-npm-run-farq.png');

  const msg = successText(localVersion().replace('+', ''), (commitsBetween('origin/main', 'HEAD') ?? []).map(plainTitle));
  const bot = await browser.newPage({ viewport: { width: 420, height: 200 }, deviceScaleFactor: 2 });
  await bot.setContent(`<body style="margin:0;background:#d7e4c9;font:15px/1.45 -apple-system,Segoe UI,sans-serif"><div style="padding:10px 12px;background:#517da2;color:#fff;font-weight:600">CityLand UZ bot<div style="font-weight:400;font-size:12px;opacity:.8">namuna — chiqarish xabari</div></div><div style="padding:14px"><div style="background:#fff;border-radius:12px 12px 12px 4px;padding:9px 12px 6px;max-width:360px;white-space:pre-wrap;box-shadow:0 1px 1px rgb(0 0 0 / 15%)">${esc(msg)}<div style="text-align:right;color:#8a9aa9;font-size:11px">12:00</div></div></div></body>`);
  await bot.screenshot({ path: path.join(out, '8-bot-xabari-namuna.png'), fullPage: true });
  console.log('✓ 8-bot-xabari-namuna.png');
} finally {
  await browser.close();
  await s.stop();
}
