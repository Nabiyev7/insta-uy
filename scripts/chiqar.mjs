/** 38-qadam: `npm run chiqar` — bitta buyruq bilan serverga chiqarish. FAQAT egasi "chiqar" deganda ishga tushiriladi.
 *  Tartib: tekshiruvlar → zaxira → baza migratsiyalari → Worker → main'ga push (sayt, admin, Render) → haqiqiy saytni tekshirish.
 *  Biror qadam xato bo'lsa — to'xtaydi. Chiqarishdan keyingi tekshiruv o'tmasa — sayt/admin (Pages) va Worker oldingi versiyaga
 *  avtomatik qaytadi va botga "⚠️". Muvaffaqiyat — botga "✅ Serverga chiqdi: v-…, o'zgarishlar: …".
 *  `--quruq` — faqat tekshiruvlar (serverga hech narsa chiqmaydi). `--namuna` — bot xabarlari namunasi (yuborilmaydi). */
import path from 'node:path';
import {
  API, ADMIN, BRANCH, PAGES, REALTIME, ROOT, SITE, backupLocal, backupTelegram, branch, commitsBetween, demoIn, destructiveIn, dirtyCode, failText, getJson, git, head,
  livePages, localVersion, pagesDeployments, pagesRollback, pendingMigrations, plainTitle, prodDemoCount, run, sendOwner, siteVersion, successText, workerLiveVersionId, workerVersion,
} from './server-holat.mjs';

const isDry = process.argv.includes('--quruq');
const isSample = process.argv.includes('--namuna');
const WAIT_PAGES_MS = 15 * 60_000;
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '').replace(/^(\d{8})/, '$1-');
const step = (n, text) => console.log(`\n[${n}] ${text}`);
class Stop extends Error {}
const must = (ok, what) => { console.log(`  ${ok ? '✓' : '✗'} ${what}`); if (!ok) throw new Stop(what); };
const sh = (title, cmd, args, opts) => {
  console.log(`  → ${title}`);
  const r = run(cmd, args, opts);
  if (!r.ok && opts?.quiet) console.log(`${r.out}\n${r.err}`.trim().split('\n').slice(-25).map((l) => `    ${l}`).join('\n'));
  must(r.ok, title);
  return r;
};

if (isSample) {
  const v = localVersion().replace('+', '');
  console.log(successText(v, (commitsBetween('origin/main', 'HEAD') ?? []).map(plainTitle)));
  console.log('\n---\n');
  console.log(failText(v, 'haqiqiy saytda xarita ochilmadi', 'v-4595d2d', true));
  process.exit(0);
}

// ---------- 1. Tayyorgarlik va tekshiruvlar (serverga hech narsa chiqmaydi) ----------
const checks = async () => {
  step(1, 'Git holati');
  must(branch() === BRANCH, `branch: ${branch()} (kerak: ${BRANCH})`);
  must(dirtyCode().length === 0, `commit qilinmagan kod yo‘q${dirtyCode().length ? ` (${dirtyCode().length} ta fayl)` : ''}`);
  git('fetch', '--quiet', 'origin');
  must(Number(git('rev-list', '--count', `HEAD..origin/${BRANCH}`)) === 0, 'GitHub’da lokalda yo‘q commit yo‘q');

  step(2, 'Kod tekshiruvi');
  sh('typecheck', 'npm', ['run', 'typecheck'], { quiet: true });
  sh('testlar', 'npm', ['test'], { quiet: true });
  sh('build (sayt + admin)', 'npm', ['run', 'build'], { quiet: true });

  step(3, 'Baza migratsiyalari');
  const pending = pendingMigrations();
  must(pending !== null, 'serverdagi migratsiyalar ro‘yxati olindi');
  console.log(`  • qo‘llanmagan: ${pending.length ? pending.join(', ') : 'yo‘q'}`);
  for (const f of pending) {
    const bad = destructiveIn(f);
    must(bad.length === 0, `${f} — faqat qo‘shuvchi${bad.length ? `: ${bad.join(', ')}` : ''}`);
    must(!demoIn(f), `${f} — demo_ ma’lumot yo‘q`);
  }

  step(4, 'Soxta aholi serverga tushmagan');
  const demo = await prodDemoCount();
  must(demo === 0, `serverda demo_/dev_ niklar: ${demo ?? 'tekshirib bo‘lmadi'}`);
  const workerImports = run('git', ['grep', '-l', '-e', 'dev/aholi', '-e', 'dev/demo', '--', 'server/src'], { quiet: true }).out.trim();
  must(workerImports === '', 'Worker kodi soxta aholini ishlatmaydi');

  step(5, 'e2e — "Serverdek" rejimda');
  sh('e2e/serverdek.mjs', 'node', ['e2e/serverdek.mjs'], { quiet: false });
  return pending;
};

// ---------- 2. Chiqarishdan keyingi tekshiruv ----------
const waitPages = async (sha) => {
  const end = Date.now() + WAIT_PAGES_MS;
  for (;;) {
    const states = await Promise.all(PAGES.map(async (p) => (await pagesDeployments(p, 5)).find((d) => d.commit === sha) ?? null));
    if (states.some((d) => d?.status === 'failure')) return 'Pages yig‘ishi xato bilan tugadi';
    if (states.every((d) => d?.status === 'success' && d.stage === 'deploy')) return null;
    if (Date.now() > end) return 'Pages 15 daqiqada yangilanmadi';
    await new Promise((r) => { setTimeout(r, 15_000); });
  }
};
const verify = async (version) => {
  step(9, 'Haqiqiy saytni tekshirish');
  const same = async (name, get) => {
    for (let i = 0; i < 8; i += 1) { if ((await get()) === version) return true; await new Promise((r) => { setTimeout(r, 15_000); }); }
    return false;
  };
  must(await same('worker', workerVersion), `Worker /version = ${version}`);
  must(await same('sayt', () => siteVersion(SITE)), `sayt version.json = ${version}`);
  must(await same('admin', () => siteVersion(ADMIN)), `admin version.json = ${version}`);
  must((await getJson(`${API}/health`))?.ok === true, 'API /health javob beradi');
  if (REALTIME) must(Boolean(await fetch(REALTIME, { signal: AbortSignal.timeout(90_000) }).then((r) => r.ok).catch(() => false)), 'jonli server (Render) javob beradi');
  const shots = path.join(ROOT, '.agent', `chiqar-${stamp()}`);
  sh('e2e/prod.mjs — sayt ochiladi, xarita chiqadi', 'node', ['e2e/prod.mjs', path.join(shots, 'prod.png')], { env: { PLUS: '0' } });
  sh('e2e/prod-palma.mjs — Palma orol', 'node', ['e2e/prod-palma.mjs', shots]);
};

const main = async () => {
  const version = localVersion();
  console.log(`CityLand UZ — chiqarish ${version}${isDry ? ' (QURUQ: faqat tekshiruv)' : ''}`);
  const pending = await checks();
  if (isDry) { console.log('\n=== QURUQ: hamma tekshiruv o‘tdi. Serverga hech narsa chiqmadi. ==='); return; }

  step(6, 'Zaxira va oldingi versiyalar');
  const backup = await backupLocal(`oldin-chiqar-${stamp()}`);
  must(backup !== null, `lokal zaxira: ${backup ?? '-'}`);
  console.log(`  • Telegram zaxira: ${(await backupTelegram()) ? 'yuborildi' : 'yuborilmadi (lokal zaxira bor)'}`);
  const prevWorker = workerLiveVersionId();
  const prevPages = await Promise.all(PAGES.map((p) => livePages(p)));
  must(prevWorker !== null && prevPages.every(Boolean), 'oldingi Worker va Pages versiyalari yozib olindi (orqaga qaytish uchun)');
  const prevSite = prevPages[0].commit;
  const prevVersion = `v-${prevSite.slice(0, 7)}`;
  const titles = (commitsBetween(prevSite, 'HEAD') ?? []).map(plainTitle);

  let isDeployed = false;
  let isPushed = false;
  const rollback = async (why) => {
    console.log(`\n✗ ${why} — orqaga qaytarilmoqda…`);
    let isRolledBack = false;
    if (isDeployed) {
      // Natija tekshiriladi: qaytmagan qism bo'lsa — botga aniq yoziladi.
      const worker = run('npx', ['wrangler', 'rollback', prevWorker, '--message', '"chiqar-xato-orqaga"', '--yes'], { cwd: path.join(ROOT, 'server'), quiet: true }).ok;
      const pages = await Promise.all(PAGES.map((p, i) => pagesRollback(p, prevPages[i].id).then(() => true).catch((e) => { console.log(`  ! ${p}: ${e.message}`); return false; })));
      isRolledBack = worker && pages.every(Boolean);
      console.log(`  • Worker orqaga: ${worker ? 'ha' : 'YO‘Q'}; sayt/admin orqaga: ${pages.map((x) => (x ? 'ha' : 'YO‘Q')).join('/')}`);
      if (!isRolledBack) why = `${why}; ORQAGA QAYTISH TO‘LIQ EMAS (Worker ${worker ? 'ha' : 'yo‘q'}, Pages ${pages.every(Boolean) ? 'ha' : 'yo‘q'}) — qo‘lda tekshiring`;
    }
    const sent = await sendOwner(failText(version, why, prevVersion, isRolledBack, isPushed));
    console.log(`  • botga xabar: ${sent ? 'yuborildi' : 'yuborilmadi'}`);
  };
  try {
    step(7, 'Baza');
    if (pending.length) sh(`supabase db push (${pending.join(', ')})`, 'npx', ['supabase', 'db', 'push', '--linked', '--yes']);
    else console.log('  • yangi migratsiya yo‘q');
    step(8, 'Worker va main');
    isDeployed = true;
    sh(`wrangler deploy (VERSION ${version})`, 'npx', ['wrangler', 'deploy', '--var', `VERSION:${version}`], { cwd: path.join(ROOT, 'server') });
    sh('git push origin main (sayt, admin, Render)', 'git', ['push', 'origin', BRANCH]);
    isPushed = true;
    const pagesError = await waitPages(head());
    must(pagesError === null, pagesError ?? 'sayt va admin yangilandi (Pages)');
    await verify(version);
  } catch (error) {
    await rollback(error instanceof Error ? error.message : String(error));
    throw new Stop('chiqarish to‘xtadi');
  }
  const sent = await sendOwner(successText(version, titles));
  console.log(`\n=== ✅ Serverga chiqdi: ${version} (botga xabar ${sent ? 'yuborildi' : 'yuborilmadi'}) ===`);
};

main().catch((error) => {
  console.log(`\n=== TO‘XTADI: ${error instanceof Error ? error.message : String(error)} ===`);
  process.exit(1);
});
