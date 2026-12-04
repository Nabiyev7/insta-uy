/** 35-qadam rasmlari va tekshiruvi → docs/chat/minora/35-kirish/: markazdagi minora majmuasi.
 *  Boshlang'ich kamera (kompyuter + telefon), 4 tomondan, eng past zoom (tagida), orqasidan, tepadan; kun va tun; LED nik; favvora shousi; lot "Tez kunda".
 *  Kamera hech qachon minora ichida emas, minora kadrda kesilmaydi (tepasi va tagi ekranda). O'z portlarida. Ishga tushirish: node e2e/minora-35.mjs */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';

const out = path.join(root, 'docs/chat/minora/35-kirish');
mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const shot = (page, name) => page.screenshot({ path: path.join(out, name), type: 'jpeg', quality: 82 }).then(() => console.log('  rasm:', name));
const init = () => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); localStorage.setItem('quality', 'high'); };
const DESKTOP = { viewport: { width: 1280, height: 760 } };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

/** Kamera holati va minoraning ekrandagi o'rni: tagi (0 m) va nayza uchi (200 m). */
const frame = (page) => page.evaluate(() => {
  const cam = window.__three?.camera;
  if (!cam) return null;
  const project = (y) => { const v = cam.position.clone().set(0, y, 0).project(cam); return { x: v.x, y: v.y, z: v.z }; };
  return { cam: { x: cam.position.x, y: cam.position.y, z: cam.position.z, r: Math.hypot(cam.position.x, cam.position.z) }, base: project(0), top: project(200) };
});
const inFrame = (p) => p.z < 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1;

const s = await startServers({ base: 8877, site: 5263, hasDemo: true, env: { LOKAL_REJIM: 'serverdek' } });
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
    await page.waitForFunction(() => window.__three?.scene.getObjectByName('minora'), null, { timeout: 60_000 });
    await page.evaluate(() => window.__app.setState({ isClean: true, panel: null }));
    return page;
  };
  const view = async (page, v, day = 0.45, wait = 2500) => {
    await page.evaluate(([vv, d]) => {
      window.__setMode('city');
      Object.assign(window.__city, { view: vv, flight: null });
      Object.assign(window.__director, { pose: null, dayFraction: d, season: 'yoz', weather: 'ochiq' });
    }, [v, day]);
    await page.waitForTimeout(wait);
  };
  const checkFrame = async (page, what, needWhole = true) => {
    const f = await frame(page);
    check(f !== null && (f.cam.y >= 200 || f.cam.r >= 29.5), `${what}: kamera minora ichida emas (o‘qdan ${f?.cam.r.toFixed(0)} m, h${f?.cam.y.toFixed(0)})`);
    if (needWhole) check(f !== null && inFrame(f.base) && inFrame(f.top), `${what}: minora tagi va uchi kadrda`);
  };

  for (const [name, opts, tag] of [['kompyuter', DESKTOP, 'k'], ['telefon', PHONE, 't']]) {
    const page = await setup(opts);
    // Boshlang'ich ko'rinish (sahifa ochilganda).
    await page.evaluate(() => Object.assign(window.__director, { dayFraction: 0.45, season: 'yoz', weather: 'ochiq' }));
    await page.waitForTimeout(3000);
    await checkFrame(page, `${name} boshlang‘ich`);
    await shot(page, `1-start-${tag}.jpg`);
    await view(page, { x: 0, z: 0, yaw: 0, height: 70 }, 0.9, 3000);
    await shot(page, `2-start-tun-${tag}.jpg`);
    if (tag === 't') { await page.context().close(); continue; }
    // 4 tomondan.
    for (const [i, yaw] of [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].entries()) {
      await view(page, { x: 0, z: 0, yaw, height: 70 });
      await checkFrame(page, `tomon ${i + 1}`);
      await shot(page, `3-tomon-${i + 1}.jpg`);
    }
    // Eng past zoom (tagida), orqasidan (nishon minora narigi tomonida), tepadan.
    await view(page, { x: 0, z: 40, yaw: 0, height: 15 });
    await checkFrame(page, 'eng past zoom', false);
    await shot(page, '4-past-zoom.jpg');
    await view(page, { x: 0, z: -20, yaw: 0, height: 15 });
    await checkFrame(page, 'nishon minora orqasida (h15)', false);
    await shot(page, '5-orqasidan.jpg');
    await view(page, { x: 0, z: 0, yaw: 0.3, height: 450 });
    await checkFrame(page, 'tepadan (h450)', false);
    await shot(page, '6-tepadan.jpg');
    // Markaz choklari: ko'prik → park cheti → bulvar (4 tomon).
    for (const [i, [x, z, yaw]] of [[185, 0, Math.PI / 2], [0, 185, 0], [-185, 0, -Math.PI / 2], [0, -185, Math.PI]].entries()) {
      await view(page, { x, z, yaw, height: 45 });
      await shot(page, `7-chok-${i + 1}.jpg`);
    }
    // Tun: LED nik ekrani va favvora shousi.
    await page.evaluate(() => window.__minora.nick('aziz_city', 'resident'));
    await view(page, { x: 0, z: 0, yaw: 0, height: 70 }, 0.92, 3500);
    await shot(page, '8-tun-nik.jpg');
    await page.evaluate(() => { window.__minora.debug.isShowForced = true; });
    await view(page, { x: 0, z: 60, yaw: 0.4, height: 40 }, 0.92, 2500);
    await shot(page, '9-favvora-shou.jpg');
    await view(page, { x: 0, z: 60, yaw: 0.4, height: 40 }, 0.45, 1500);
    await shot(page, '10-favvora-kunduzi.jpg');
    // Lot: "Tez kunda".
    await page.evaluate(() => window.__app.setState({ isClean: false }));
    await view(page, { x: 166, z: 70, yaw: 0.5, height: 40 });
    await shot(page, '11-lot.jpg');
    await page.context().close();
  }
  check(errors.length === 0, `sahifa xatolari yo‘q${errors.length ? `: ${errors.join(' | ')}` : ''}`);
} finally {
  await browser.close();
  await s.stop();
}
if (failures.length) { console.log(`\n✗ ${failures.length} ta xato`); process.exit(1); }
console.log('\n✓ 35: hammasi o‘tdi');
