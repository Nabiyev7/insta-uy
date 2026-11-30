/** 25-qadam (6): kirgan foydalanuvchi oynalari — 360×640 va 375×812, o'zbek va rus tilida skrinshot + kesilgan matnni avtomatik topish.
 *  Ishga tushirish: node e2e/kirgan.mjs [chiqish papkasi]  (o'z vaqtinchalik serverida, demo ma'lumotlar bilan). */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { helpers, launch, root, startServers } from './harness.mjs';

const out = process.argv[2] ?? path.join(root, '.agent/kirgan');
mkdirSync(out, { recursive: true });
const server = await startServers({ base: 8817, site: 5203 });
const browser = await launch();
const { SITE } = server;
const { open, register, raise } = helpers(server);
const VIEWPORTS = [['360', { width: 360, height: 640 }], ['375', { width: 375, height: 812 }]];
const TG = 7_000_025;

const make = async (viewport, lang, storage) => {
  const ctx = await browser.newContext({ viewport, isMobile: true, hasTouch: true, deviceScaleFactor: 2, ...(storage ? { storageState: storage } : {}) });
  await ctx.addInitScript((l) => {
    localStorage.setItem('quality', 'low');
    localStorage.setItem('lang', l);
    localStorage.setItem('intro', '1');
  }, lang);
  return ctx.newPage();
};
const panel = (page, p) => page.evaluate((x) => window.__app.setState({ panel: x, trail: [] }), p);

/** Ko'rinadigan, lekin kesilgan (ellipsis/overflow) yoki ekrandan chiqqan matnli elementlar. */
const clipped = (page) => page.evaluate(() => {
  const vw = innerWidth;
  const bad = [];
  for (const el of document.querySelectorAll('.sheet *, .nav5 *, .topbar *, header *')) {
    if (!(el instanceof HTMLElement) || el.children.length > 0 || !el.textContent?.trim()) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    const isCut = el.scrollWidth > el.clientWidth + 1 && cs.overflow !== 'visible' && cs.overflowX !== 'auto' && cs.overflowX !== 'scroll';
    const isOut = r.right > vw + 1 || r.left < -1;
    // gorizontal aylantiriladigan qator (chips, tablar) ichidagisi — kesilgan hisoblanmaydi
    // gorizontal qator (chips, tablar) va yuqoridagi joy nomi (ataylab "…", to'liq nomi title'da) — hisoblanmaydi
    const inScroller = el.closest('.chips, .seg, .tabs, [data-scroll-x], .pill.place') !== null;
    if ((isCut || isOut) && !inScroller) bad.push(`${el.tagName.toLowerCase()}.${el.className}: "${el.textContent.trim().slice(0, 40)}"${isOut ? ' (ekrandan chiqdi)' : ''}`);
  }
  return bad;
});

const seed = async () => {
  const page = await make({ width: 375, height: 812 }, 'uz');
  await open(page);
  const id = await page.evaluate(() => {
    const s = window.__app.getState();
    return s.plan.plots.find((p) => p.districtId === 1 && p.type === 'hovli' && !s.houses.has(p.id)).id;
  });
  await page.evaluate((x) => window.__app.setState({ panel: { kind: 'plot', id: x } }), id);
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await register(page, TG, 'kirgan_sinov');
  await page.getByRole('button', { name: 'Shu yerda bepul uy qurish' }).click();
  await page.locator('.sheet form button[type=submit]').click();
  await page.getByRole('heading', { name: /Tabriklaymiz/ }).waitFor({ timeout: 20_000 });
  await raise(page, TG, 3, 2400);
  const storage = await page.context().storageState();
  await page.context().close();
  return { id, storage };
};

const { id, storage } = await seed();
const PANELS = [['uyim', { kind: 'me' }], ['bezash', { kind: 'yard', id }], ['tanga', { kind: 'coins' }], ['oz-uy', { kind: 'plot', id }], ['boshqa-uy', { kind: 'plot', id: 'P0001' }], ['dokon', { kind: 'shop' }], ['reyting', { kind: 'rank' }]];
const report = [];
for (const lang of ['uz', 'ru']) {
  for (const [vname, viewport] of VIEWPORTS) {
    const page = await make(viewport, lang, storage);
    await open(page);
    await page.waitForFunction(() => (window.__app.getState().profile?.plots.length ?? 0) > 0);
    for (const [name, p] of PANELS) {
      await panel(page, p);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(out, `${lang}-${vname}-${name}.png`) });
      for (const b of await clipped(page)) report.push(`${lang} ${vname} ${name}: ${b}`);
    }
    await page.context().close();
  }
}
await browser.close();
await server.stop();
console.log(report.length === 0 ? 'kesilgan matn yo‘q' : report.join('\n'));
console.log(`skrinshotlar: ${out}`);
