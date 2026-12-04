/** 40-qadam rasmlari va tekshiruvi → docs/palma-orol/40-tunnel/: Palma orol shisha tunneli (teleportsiz).
 *  Kirish (kun/tun), rampa, ichi (baliqlar, manta, kit), chiqish, tepadan; telefon va kompyuter.
 *  Piyoda va mashina tunnel ichidan o'tadi (W bosib), kamera shiftdan chiqmaydi. O'z portlarida. Ishga tushirish: node e2e/tunnel-40.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';
import { palmaToWorld, worldToPalma } from '../packages/shared/src/palma/index.ts';
import { PATH, FLOOR, roofAt } from '../apps/web/src/logic/tunnel.ts';

const out = path.join(root, 'docs/palma-orol/40-tunnel');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'high'); };
const DESKTOP = { viewport: { width: 1280, height: 760 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
/** +ly (orol ichiga, yarim oy tomon) — teleport `yaw`. */
const FORWARD = Math.atan2(Math.SQRT1_2, Math.SQRT1_2);
const BACK = FORWARD + Math.PI;

const s = await startServers({ base: 8887, site: 5273, hasDemo: true, env: { LOKAL_REJIM: 'serverdek' } });
const { open } = helpers(s);
const browser = await launch();
try {
  const errors = [];
  const setup = async (opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(init);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await open(page);
    await page.waitForFunction(() => window.__three?.scene.getObjectByName('tunnel'), null, { timeout: 60_000 });
    await page.evaluate(() => window.__app.setState({ isClean: true, panel: null }));
    return page;
  };
  const day = (page, d) => page.evaluate((v) => Object.assign(window.__director, { pose: null, dayFraction: v, season: 'yoz', weather: 'ochiq' }), d);
  /** Piyoda: orol mahalliy nuqtasida, kamera orqada (pitch, masofa). */
  const walkAt = async (page, lx, ly, yaw, cam = {}, wait = 2500) => {
    await page.evaluate(([[x, z], y, c]) => { window.__setMode('walk'); window.__teleport(x, z, y); Object.assign(window.__cam, c); }, [palmaToWorld(lx, ly), yaw, cam]);
    await page.waitForTimeout(wait);
  };
  const cityAt = async (page, lx, ly, yaw, height, wait = 3500) => {
    await page.evaluate(([[x, z], y, h]) => { window.__setMode('city'); Object.assign(window.__city, { view: { x, z, yaw: y, height: h }, flight: null }); }, [palmaToWorld(lx, ly), yaw, height]);
    await page.waitForTimeout(wait);
  };
  const local = async (page) => { const p = await page.evaluate(() => ({ x: window.__player.x, z: window.__player.z, y: window.__player.y })); const [lx, ly] = worldToPalma(p.x, p.z); return { lx, ly, y: p.y }; };
  const hold = async (page, key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); await page.waitForTimeout(200); };

  for (const [name, opts, tag] of [['kompyuter', DESKTOP, 'k'], ['telefon', PHONE, 't']]) {
    const page = await setup(opts);
    await day(page, 0.45);
    // Kirish (o'rta barg): ayvon, "PALMA OROL", rampa.
    await walkAt(page, 0, PATH.a0 - 26, FORWARD, { pitch: 0.28, distance: 14 }, 4000);
    await shot(page, `1-kirish-kun-${tag}.jpg`);
    await walkAt(page, 0, PATH.a0 + 18, FORWARD, { pitch: 0.12, distance: 6 });
    await shot(page, `3-rampa-${tag}.jpg`);
    // Ichi: baliqlar, manta (vaqt qo'lda — manta tunnel yonida), kit.
    await page.evaluate(() => { window.__tunnel.time = 11; });
    await walkAt(page, 1.5, 392, FORWARD, { pitch: 0.05, distance: 4.5 });
    await shot(page, `4-ichi-${tag}.jpg`);
    const cam = await page.evaluate(() => ({ x: window.__three.camera.position.x, y: window.__three.camera.position.y, z: window.__three.camera.position.z }));
    const [clx, cly] = worldToPalma(cam.x, cam.z);
    check(Math.abs(clx) < 6 && cam.y < roofAt(cly) && cam.y > FLOOR, `${name}: kamera tunnel ichida (lx ${clx.toFixed(1)}, y ${cam.y.toFixed(1)})`);
    await walkAt(page, -2, 404, FORWARD + 0.9, { pitch: -0.1, distance: 3.5 });
    await shot(page, `5-ichi-manta-${tag}.jpg`);
    await page.evaluate(() => { window.__tunnel.time = null; });
    // Chiqish (yarim oy) — ichkaridan qaralganda, keyin tashqaridan.
    await walkAt(page, 0, 430, FORWARD, { pitch: 0.08, distance: 5 });
    await shot(page, `6-chiqish-${tag}.jpg`);
    await walkAt(page, 0, PATH.b1 + 24, BACK, { pitch: 0.3, distance: 14 }, 3000);
    await shot(page, `7-yarim-oy-kirish-${tag}.jpg`);
    // Tepadan: shisha tunnel suv ostida ko'rinadi.
    await cityAt(page, 30, 410, -1.2, 110);
    await shot(page, `8-tepadan-${tag}.jpg`);
    // Tun: ichkari to'q ko'k, ayvon va yozuv iliq yonadi.
    await day(page, 0.93);
    await walkAt(page, 0, PATH.a0 - 26, FORWARD, { pitch: 0.28, distance: 14 }, 3500);
    await shot(page, `2-kirish-tun-${tag}.jpg`);
    await walkAt(page, 1.5, 395, FORWARD, { pitch: 0.05, distance: 4.5 }, 3000);
    await shot(page, `9-ichi-tun-${tag}.jpg`);
    await day(page, 0.45);

    if (tag === 'k') {
      // Piyoda: rampa boshidan W — tunnel ichidan yarim oyga (teleportsiz).
      await walkAt(page, 0, PATH.a0 - 6, FORWARD, { pitch: 0.2, distance: 6 }, 1500);
      let lowest = 0;
      await page.keyboard.down('ShiftLeft');
      await page.keyboard.down('KeyW');
      for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); lowest = Math.min(lowest, (await local(page)).y); }
      await page.keyboard.up('KeyW');
      await page.keyboard.up('ShiftLeft');
      const w = await local(page);
      check(w.ly > PATH.b1 && lowest < FLOOR + 0.5, `piyoda tunnel ichidan o‘tdi (ly ${w.ly.toFixed(0)}, eng past ${lowest.toFixed(1)} m)`);
      // Mashina: shu yo'ldan.
      await walkAt(page, 0, PATH.a0 - 30, FORWARD, {}, 800);
      await page.evaluate(([[x, z], yaw]) => { window.__setMode('drive'); window.__car.state = { x, z, yaw, speed: 0 }; }, [palmaToWorld(0, PATH.a0 - 30), FORWARD]);
      await page.waitForTimeout(1200);
      let carLow = 0;
      let carShot = false;
      await page.keyboard.down('KeyW');
      for (let i = 0; i < 24; i++) {
        await page.waitForTimeout(500);
        const now = await local(page);
        carLow = Math.min(carLow, now.y);
        if (now.ly > 395 && now.ly < 410 && !carShot) { carShot = true; await shot(page, '10-mashina-ichida-k.jpg'); }
      }
      await page.keyboard.up('KeyW');
      const c = await local(page);
      check(c.ly > PATH.b1 && carLow < FLOOR + 0.5, `mashina tunnel ichidan o‘tdi (ly ${c.ly.toFixed(0)}, eng past ${carLow.toFixed(1)} m)`);
      await hold(page, 'KeyS', 300);
    }
    await page.context().close();
  }
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 40: hammasi o‘tdi');
