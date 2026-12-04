/** 37-qadam: tezlik — o'rta sifat, protsessor ÷6, Palma orol ko'rinib turgan joylarda (oldin/keyin solishtirish uchun bir xil kamera).
 *  40-qadam: tunnel ichida va tepasida ham; `off` — tunnel (Tunnel.tsx) yashiriladi (oldin/keyin solishtirish).
 *  Ishga tushirish: node e2e/perf-palma.mjs [sifat] [CPU sekinlashtirish] [off] — o'z serverini ochadi. */
import { chromium } from 'playwright-core';
import { startServers } from './harness.mjs';

const quality = process.argv[2] ?? 'mid';
const throttle = Number(process.argv[3] ?? 6);
const isTunnelOff = process.argv[4] === 'off';
/** `ab` — har sahifada tunnel yashirin/ko'rinadi A-B-B-A-A-B tartibda 3 martadan (bitta sahifada, vaqt bo'yicha siljish teng taqsimlanadi). */
const isAB = process.argv[4] === 'ab';
const MEASURE_MS = 6000;
// Ko'prik boshi (705,705) atrofi: piyoda arkka qarab; shahar — laguna ustida 160 m; mashina — prospektda orolga.
const SCENES = {
  piyoda: () => { window.__setMode('walk'); Object.assign(window.__player, { x: 690, z: 690, yaw: Math.PI / 4 }); },
  shahar: () => { window.__setMode('city'); Object.assign(window.__city, { view: { x: 980, z: 980, yaw: -2.36, height: 160 }, flight: null }); },
  // Tunnel ichi (o'rta barg uchidan 62 m, suv ostida) va tunnel ustida (laguna ustida 110 m).
  tunnel: () => { window.__setMode('walk'); Object.assign(window.__player, { x: 1525.2, z: 1525.2, yaw: Math.PI / 4 }); },
  'tunnel-tepa': () => { window.__setMode('city'); Object.assign(window.__city, { view: { x: 1516.8, z: 1559.2, yaw: -1.2, height: 110 }, flight: null }); },
  'shahar-baland': () => { window.__setMode('city'); Object.assign(window.__city, { view: { x: 1150, z: 1150, yaw: -2.36, height: 560 }, flight: null }); },
};
const server = await startServers({ base: 8877, site: 5263 });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] });
try {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript((q) => { localStorage.setItem('quality', q); localStorage.setItem('intro', '1'); }, quality);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await page.goto(server.SITE);
  await page.locator('.topbar').waitFor({ timeout: 90_000 });
  await page.evaluate((off) => { window.__tunnel.isHidden = off; }, isTunnelOff);
  for (const [name, enter] of Object.entries(SCENES)) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    await page.evaluate(enter);
    await page.waitForTimeout(4000);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
    const measure = (ms) => page.evaluate(async (ms) => {
      const times = [];
      let last = performance.now();
      const end = last + ms;
      while (performance.now() < end) {
        await new Promise((f) => { requestAnimationFrame(f); });
        const now = performance.now();
        times.push(now - last);
        last = now;
        if (window.__session.mode === 'city') window.__city.view = { ...window.__city.view, yaw: window.__city.view.yaw + 0.0015 };
        else { window.__player.x += 0.03; window.__player.z += 0.03; }
      }
      times.sort((a, b) => a - b);
      return { fps: Math.round(1000 / (times.reduce((s, t) => s + t, 0) / times.length)), p95ms: Math.round(times[Math.floor(times.length * 0.95)] * 10) / 10 };
    }, ms);
    if (isAB) {
      const runs = { yashirin: [], tunnel: [] };
      for (let k = 0; k < 6; k++) {
        const off = [true, false, false, true, true, false][k];
        await page.evaluate((v) => { window.__tunnel.isHidden = v; }, off);
        await page.waitForTimeout(400);
        runs[off ? 'yashirin' : 'tunnel'].push((await measure(3000)).fps);
      }
      const avg = (a) => Math.round(a.reduce((x, y) => x + y, 0) / a.length);
      process.stdout.write(`${quality} ${name} (CPU ÷${throttle}) A/B: tunnelsiz ${avg(runs.yashirin)} fps, tunnel bilan ${avg(runs.tunnel)} fps (${runs.yashirin.join('/')} · ${runs.tunnel.join('/')})
`);
      continue;
    }
    const r = await measure(MEASURE_MS);
    process.stdout.write(`${quality} ${name} (CPU ÷${throttle}): ${JSON.stringify(r)}\n`);
  }
} finally {
  await browser.close();
  await server.stop();
}
