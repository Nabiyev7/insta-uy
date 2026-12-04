/** 37-qadam: Palma orol oqimi (telefon): xarita → "PALMA OROL" → ko'prikdan piyoda → ark → bulvar → tunnel ichidan yurib (40: teleportsiz) → yarim oy → barg → uchastka → "Tez kunda" oynasi.
 *  Suvga kirib bo'lmasligi va mashina ham orolga kirishi tekshiriladi. Ishga tushirish: node e2e/palma.mjs [skrinshot papkasi] */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { launch, root, startServers } from './harness.mjs';
import { FLOOR, PATH } from '../apps/web/src/logic/tunnel.ts';
import { ARCH_LY, FRONDS, MAIN_Y, PALMA_PLOTS, TRUNK_BOT, TRUNK_TOP, frondDir, frondRoadOffset, isPalmaWater, onPalma, palmaToWorld, worldToPalma } from '../packages/shared/src/palma/index.ts';

const out = process.argv[2] ?? path.join(root, 'docs/palma-orol/37-kirish');
mkdirSync(out, { recursive: true });
const server = await startServers({ base: 8867, site: 5253 });
const browser = await launch();
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };
const SQ = Math.SQRT1_2;
/** +ly (orol ichiga) qarash; teleport `yaw` — oldinga = (sin, cos). */
const FORWARD = Math.atan2(SQ, SQ);

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'mid'); localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.SITE);
  await page.locator('.topbar').waitFor({ timeout: 90_000 });
  const pos = () => page.evaluate(() => ({ x: window.__player.x, z: window.__player.z }));
  const local = async () => { const p = await pos(); return worldToPalma(p.x, p.z); };
  const hold = async (key, ms) => { await page.keyboard.down(key); await page.waitForTimeout(ms); await page.keyboard.up(key); await page.waitForTimeout(150); };
  const shot = (name) => page.screenshot({ path: path.join(out, `e2e-${name}.jpg`), type: 'jpeg', quality: 78 });
  const place = (lx, ly, yaw = FORWARD) => page.evaluate(([[x, z], y]) => window.__teleport(x, z, y), [palmaToWorld(lx, ly), yaw]);

  // 1) Xarita → "PALMA OROL" (teleport ro'yxati), piyoda rejimida ko'prik boshi.
  await page.evaluate(() => window.__setMode('walk'));
  await page.waitForTimeout(600);
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'map' } }));
  await page.getByRole('button', { name: 'PALMA OROL' }).click();
  await page.waitForTimeout(800);
  const [gx, gy] = await local();
  check(Math.abs(gx) < 12 && gy > MAIN_Y - 25 && gy < TRUNK_BOT, `teleport: ko‘prik boshida (lx ${gx.toFixed(1)}, ly ${gy.toFixed(0)})`);
  await page.evaluate(() => window.__app.setState({ panel: null }));
  await shot('1-koprik');

  // 2) Ko'prikdan piyoda yuradi (oldinga) — ark tomon.
  await place(0, MAIN_Y + 4);
  await hold('KeyW', 4000);
  const [, by] = await local();
  check(by > MAIN_Y + 20, `ko‘prik bo‘ylab yurdi (ly ${by.toFixed(0)})`);
  // Ko'prikdan yonga — suvga tushmaydi.
  await hold('KeyA', 3000);
  const side = await pos();
  check(!isPalmaWater(side.x, side.z) && onPalma(side.x, side.z), 'ko‘prikdan suvga tushmaydi (panjara bo‘yida to‘xtaydi)');

  // 3) Ark ostidan o'tadi → bulvar.
  await place(0, ARCH_LY - 12);
  await shot('2-ark');
  await page.keyboard.down('ShiftLeft');
  await hold('KeyW', 3500);
  await page.keyboard.up('ShiftLeft');
  const [, ay] = await local();
  check(ay > ARCH_LY + 5, `ark ostidan o‘tdi (ly ${ay.toFixed(0)})`);
  await place(0, (TRUNK_BOT + TRUNK_TOP) / 2);
  await page.waitForTimeout(1500);
  await shot('3-bulvar');

  // 4) Tunnel (40-qadam): o'rta barg uchidagi rampadan pastga, shisha tunnel ichidan yurib → yarim oy (teleportsiz).
  await place(0, PATH.a0 - 4);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyW');
  let deepest = 0;
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(500); deepest = Math.min(deepest, await page.evaluate(() => window.__player.y)); }
  await page.keyboard.up('KeyW');
  await page.keyboard.up('ShiftLeft');
  const [tx, ty] = await local();
  check(ty > PATH.b1 && Math.abs(tx) < 6 && deepest < FLOOR + 0.5, `tunnel ichidan yurib yarim oyga o‘tdi (ly ${ty.toFixed(0)}, eng past ${deepest.toFixed(1)} m)`);
  await shot('4-yarim-oy');

  // 5) Barg yo'li → uchastka bosiladi → "Tez kunda" oynasi.
  const f = FRONDS[3];
  const { u, n } = frondDir(f);
  const ro = frondRoadOffset(f);
  await place(f.base[0] + u[0] * 120 + n[0] * ro, f.base[1] + u[1] * 120 + n[1] * ro, Math.atan2(SQ * u[1] - SQ * u[0], SQ * u[1] + SQ * u[0]));
  await page.waitForTimeout(1500);
  await shot('5-barg');
  const plot = PALMA_PLOTS.find((p) => p.frond === f.id && p.n === 9);
  await page.evaluate((p) => {
    window.__setMode('city');
    Object.assign(window.__city, { view: { x: p.x, z: p.z, yaw: 0.4, height: 40 }, flight: null });
  }, plot);
  await page.waitForTimeout(1500);
  const box = await page.locator('canvas').first().boundingBox();
  // Shahar kamerasi markazi — uchastka; markazdan biroz pastroq bosiladi (yer nuqtasi).
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.locator('.sheet').waitFor({ timeout: 10_000 }).catch(() => undefined);
  const sheet = await page.locator('.sheet').innerText().catch(() => '');
  check(sheet.includes('PALMA OROL villalari tez kunda ochiladi'), `uchastka oynasi: "Tez kunda" (${sheet.split('\n').slice(0, 3).join(' | ')})`);
  check(!/Sotib olish|Bepul uy/.test(sheet), 'sotib olish/bron tugmasi yo‘q');
  await shot('6-tez-kunda');
  await page.evaluate(() => window.__app.setState({ panel: null }));

  // 6) Mashinada ko'prikdan orolga kiradi, suvga tushmaydi.
  await page.evaluate(([[x, z]]) => { window.__setMode('drive'); window.__car.state = { x, z, yaw: Math.atan2(Math.SQRT1_2, Math.SQRT1_2), speed: 0 }; }, [palmaToWorld(0, MAIN_Y + 2)]);
  await hold('KeyW', 4000);
  const car = await page.evaluate(() => ({ ...window.__car.state }));
  check(onPalma(car.x, car.z) && worldToPalma(car.x, car.z)[1] > MAIN_Y + 25, `mashina ko‘prikdan orolga kirdi (ly ${worldToPalma(car.x, car.z)[1].toFixed(0)})`);
  check(errors.length === 0, `brauzer xatolari yo‘q ${errors.slice(0, 3).join(' | ')}`);
} finally {
  await browser.close();
  await server.stop();
}
console.log(failures.length === 0 ? `\nHammasi o'tdi. Skrinshotlar: ${out}` : `\nXato: ${failures.length}\n${failures.join('\n')}`);
process.exit(failures.length === 0 ? 0 : 1);
