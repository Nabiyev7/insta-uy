/** 30–31-qadam: unumdorlik — yonma-yon 6 ta villa uchastkasida (a) 5-level oddiy uy, (b) dizaynli uy (villa/shale/saroy), (c) oddiy uy + premium bezak va tomda neon.
 *  Arzon telefon taxmini: protsessor sekinlashtirilgan, past va o'rta sifat. Dev server ishlab turishi kerak (DEMO=1). */
import { chromium } from 'playwright-core';

const site = process.env.SITE_URL ?? 'http://localhost:5173';
const throttle = Number(process.argv[2] ?? 6);
const MEASURE_MS = 6000;
const DESIGNS = ['p_villa', 'p_shale', 'p_saroy'];
const PDECOR = ['pb_vertolyot', 'pb_kino', 'pb_raqs', 'pb_shar', 'pb_prozhektor', 'pb_mushak'];

const measure = (page, ms) => page.evaluate(async (t) => {
  const times = [];
  let last = performance.now();
  const end = last + t;
  while (performance.now() < end) {
    await new Promise((f) => { requestAnimationFrame(f); });
    const now = performance.now();
    times.push(now - last);
    last = now;
    window.__city.view = { ...window.__city.view, yaw: window.__city.view.yaw + 0.004 };
  }
  times.sort((a, b) => a - b);
  return { fps: Math.round(1000 / (times.reduce((s, x) => s + x, 0) / times.length)), p95ms: Math.round(times[Math.floor(times.length * 0.95)] * 10) / 10 };
}, ms);

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const rows = [];
for (const quality of ['low', 'mid']) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.routeWebSocket(/socket.io/, () => undefined);
  await ctx.addInitScript((q) => { localStorage.setItem('quality', q); localStorage.setItem('intro', '1'); }, quality);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(site);
  await page.locator('.topbar').waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => window.__app.getState().houses.size > 50, null, { timeout: 60_000 });
  // Bir-biriga eng yaqin 6 ta villa uchastkasi.
  const spot = await page.evaluate(() => {
    const s = window.__app.getState();
    const villas = s.plan.plots.filter((p) => p.type === 'villa');
    const a = villas[0];
    const six = villas.sort((p, q) => Math.hypot(p.x - a.x, p.z - a.z) - Math.hypot(q.x - a.x, q.z - a.z)).slice(0, 6);
    const cx = six.reduce((n, p) => n + p.x, 0) / 6;
    const cz = six.reduce((n, p) => n + p.z, 0) / 6;
    return { ids: six.map((p) => p.id), x: cx, z: cz };
  });
  // Oddiy uylar ikki marta (oldin va keyin): shahar yuklanishi o'lchovga ta'sir qilmasin.
  for (const kind of ['oddiy-5', 'dizayn', 'bezak', 'oddiy-5b']) {
    await page.evaluate(([sp, k, designs, pdecor]) => {
      const s = window.__app.getState();
      const m = new Map(s.houses);
      const base = { nick: 'sinov', tier: 5, wall: 0, roof: 0, decor: [], material: 0, frame: 0, door: 0, label: 'gold', badge: null, status: 'owned', expanded: false, hearts: 0 };
      sp.ids.forEach((id, i) => m.set(id, { ...base, plot: id, design: k === 'dizayn' ? designs[i % 3] : null, decor: k === 'bezak' ? [`old_hovli_chap:${pdecor[i % pdecor.length]}`, 'roof:pb_neon'] : [] }));
      window.__app.setState({ houses: m, panel: null });
      window.__setMode('city');
      Object.assign(window.__city, { view: { x: sp.x, z: sp.z, yaw: 0.6, height: 70 }, flight: null });
    }, [spot, kind, DESIGNS, PDECOR]);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.waitForTimeout(3500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    const r = await measure(page, MEASURE_MS);
    rows.push({ quality, kind, ...r });
    process.stdout.write(`${quality} ${kind} (CPU ÷${throttle}): ${JSON.stringify(r)}\n`);
  }
  await ctx.close();
}
await browser.close();
for (const q of ['low', 'mid']) {
  const [a, b, d, c] = ['oddiy-5', 'dizayn', 'bezak', 'oddiy-5b'].map((k) => rows.find((r) => r.quality === q && r.kind === k));
  process.stdout.write(`${q}: oddiy ${a.fps} → dizaynli ${b.fps} → premium bezak ${d.fps} → yana oddiy ${c.fps} FPS (p95: ${a.p95ms} / ${b.p95ms} / ${d.p95ms} / ${c.p95ms} ms)
`);
}
