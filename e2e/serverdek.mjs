/** 38-qadam: "Serverdek" rejimda lokal tekshiruv (`npm run chiqar` shu bilan boshlaydi).
 *  O'z portlarida, vaqtinchalik bazada: serverdagi sozlama/katalog nusxasi olinadi → sayt ochiladi → versiya, rejim,
 *  serverdagi sozlamalar, Palma "Tez kunda", admin versiyasi tekshiriladi. Ishga tushirish: node e2e/serverdek.mjs [rasm papkasi] */
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { launch, startServers, waitFor } from './harness.mjs';

const out = process.argv[2] ?? null;
if (out) mkdirSync(out, { recursive: true });
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); console.log(`${ok ? '✓' : '✗'} ${what}`); };

const s = await startServers({ base: 8817, site: 5203, hasDemo: false, env: { LOKAL_REJIM: 'ochiq' } });
const browser = await launch();
try {
  const res = await fetch(`${s.API}/dev/mode`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ mode: 'serverdek' }) });
  const mode = await res.json();
  check(res.ok && mode.mode === 'serverdek', `serverdan nusxa olindi: ${res.ok ? Object.entries(mode.copied).map(([k, v]) => `${k} ${v}`).join(', ') : mode.error}`);
  check((mode.copied?.settings ?? 0) > 10 && (mode.copied?.decor_catalog ?? 0) > 10, 'sozlama va katalog bo‘sh emas');
  const copy = JSON.parse(readFileSync(path.join(s.data, 'rejim-server-nusxa.json'), 'utf8'));
  check(!copy.settings.some((r) => r.key === 'pay_card'), 'maxfiy sozlama (karta) ko‘chirilmadi');
  check(['profiles', 'plot_state', 'orders', 'payments'].every((k) => !(k in copy)), 'foydalanuvchi, uy va to‘lov ma’lumotlari ko‘chirilmadi');

  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => { localStorage.setItem('lang', 'uz'); localStorage.setItem('intro', '1'); });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(s.SITE);
  await page.locator('.nav5').waitFor({ state: 'attached', timeout: 90_000 });
  await waitFor(() => page.locator('.version-tag .mode').count().then((n) => n > 0), 'versiya belgisi');
  const tag = await page.locator('.version-tag').innerText();
  const pressed = await page.locator('.version-tag .mode[aria-pressed="true"]').innerText();
  check(/v-[0-9a-f]{7}/.test(tag) && pressed === 'Serverdek', `burchakda versiya va rejim: ${tag.replace(/\n/g, ' ')}`);
  const local = await page.evaluate(() => {
    const st = window.__app.getState().boot.settings;
    return { designs: st.premium_designs_enabled ?? null, payments: st.payments_enabled ?? null };
  });
  const server = Object.fromEntries(copy.settings.map((r) => [r.key, r.value]));
  check(local.designs === (server.premium_designs_enabled ?? null) && local.payments === (server.payments_enabled ?? null), `sozlamalar serverdagidek (premium ${local.designs}, to‘lov ${local.payments})`);
  await page.evaluate(() => window.__app.setState({ panel: { kind: 'palma', id: 'PO-B04-01' } }));
  await page.locator('.sheet').waitFor();
  // 45: serverda villa sotuvi yoqilgan (va narxlar bor) bo'lsa — "Olish" botga; bo'lmasa — "Tez kunda".
  const isSale = server.palma_villas_open === true && Array.isArray(server.premium?.villas);
  const villaSheet = await page.locator('.sheet').innerText();
  check(isSale ? (await page.locator('.sheet .bot-buy').count()) > 0 : villaSheet.includes('Tez kunda'), `Palma villasi serverdagidek (${isSale ? 'sotuvda' : '"Tez kunda"'})`);
  if (out) await page.screenshot({ path: path.join(out, 'serverdek-sayt.png') });

  const admin = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await admin.goto(s.ADMIN);
  await admin.locator('.versiya').waitFor({ timeout: 30_000 });
  check(/v-[0-9a-f]{7}/.test(await admin.locator('.versiya b').innerText()), 'adminda versiya bor');
  check(errors.length === 0, `brauzer xatolari: ${errors.length ? errors.slice(0, 3).join(' | ') : 'yo‘q'}`);
} catch (error) {
  failures.push(error instanceof Error ? error.message : String(error));
  console.log('✗', failures.at(-1));
} finally {
  await browser.close();
  await s.stop();
}
console.log(failures.length ? `SERVERDEK: ${failures.length} ta xato` : 'SERVERDEK: hammasi o‘tdi');
process.exit(failures.length ? 1 : 0);
