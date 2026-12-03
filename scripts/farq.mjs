/** 38-qadam: `npm run farq` — lokal (VS Code) va haqiqiy server orasidagi farq. Hech narsa o'zgartirilmaydi (faqat o'qish).
 *  Ko'rsatadi: versiyalar (lokal, sayt, admin, Worker), serverga chiqmagan commitlar, qo'llanmagan migratsiyalar,
 *  yetishmagan o'zgaruvchilar (faqat nomlari). Chiqish kodi: 0 — farq yo'q, 1 — farq bor. `--json` — mashina uchun. */
import { ADMIN, PAGES, SITE, branch, commitsBetween, dirtyCode, git, head, livePages, localVersion, missingVars, pendingMigrations, shaOf, siteVersion, workerVersion } from './server-holat.mjs';

export const collect = async () => {
  try { git('fetch', '--quiet', 'origin'); } catch { /* internet yo'q — oxirgi ma'lum holat */ }
  const [site, admin, worker, liveSite, liveAdmin] = await Promise.all([
    siteVersion(SITE), siteVersion(ADMIN), workerVersion(),
    livePages(PAGES[0]).catch(() => null), livePages(PAGES[1]).catch(() => null),
  ]);
  const local = localVersion();
  const localSha = head();
  const deployed = liveSite?.commit ?? shaOf(site);
  const notOnServer = deployed ? commitsBetween(deployed, 'HEAD') : null;
  const onServerNotLocal = deployed ? commitsBetween('HEAD', deployed) : null;
  let originAhead = null;
  try { originAhead = Number(git('rev-list', '--count', `HEAD..origin/main`)); } catch { /* */ }
  return {
    branch: branch(), local, localSha: localSha.slice(0, 7), dirty: dirtyCode(),
    site, admin, worker, siteCommit: deployed?.slice(0, 7) ?? null, adminCommit: liveAdmin?.commit?.slice(0, 7) ?? null,
    notOnServer, onServerNotLocal, originAhead, migrations: pendingMigrations(), vars: missingVars(),
  };
};

const same = (v, sha) => Boolean(v) && shaOf(v) === sha;
export const report = (s) => {
  const lines = [];
  const add = (ok, text) => lines.push(`${ok === null ? '•' : ok ? '✓' : '✗'} ${text}`);
  const shaLocal = s.localSha;
  lines.push(`Lokal: ${s.local} (branch ${s.branch})`);
  add(s.branch === 'main', s.branch === 'main' ? 'ish main branchida' : `ish ${s.branch} branchida — main bo‘lishi kerak`);
  add(s.dirty.length === 0, s.dirty.length === 0 ? 'commit qilinmagan kod yo‘q' : `commit qilinmagan kod: ${s.dirty.length} ta fayl`);
  add(same(s.site, shaLocal) || s.siteCommit === shaLocal, `Sayt: ${s.site ?? `(versiya.json yo‘q) commit ${s.siteCommit ?? '?'}`}`);
  add(same(s.admin, shaLocal) || s.adminCommit === shaLocal, `Admin: ${s.admin ?? `(versiya.json yo‘q) commit ${s.adminCommit ?? '?'}`}`);
  add(same(s.worker, shaLocal), `Worker (API): ${s.worker ?? '(/version yo‘q — hali yangi buyruq bilan chiqarilmagan)'}`);
  if (s.notOnServer === null) add(false, 'serverdagi commitni aniqlab bo‘lmadi');
  else add(s.notOnServer.length === 0, s.notOnServer.length === 0 ? 'serverga chiqmagan commit yo‘q' : `serverga chiqmagan commitlar: ${s.notOnServer.length} ta`);
  for (const c of (s.notOnServer ?? []).slice(0, 20)) lines.push(`    ${c}`);
  if (s.onServerNotLocal?.length) add(false, `serverda bor, lokalda yo‘q: ${s.onServerNotLocal.length} ta commit`);
  if (s.originAhead) add(false, `GitHub (origin/main) lokaldan ${s.originAhead} commit oldinda`);
  if (s.migrations === null) add(false, 'migratsiyalarni tekshirib bo‘lmadi (supabase CLI)');
  else add(s.migrations.length === 0, s.migrations.length === 0 ? 'bazada qo‘llanmagan migratsiya yo‘q' : `qo‘llanmagan migratsiyalar: ${s.migrations.join(', ')}`);
  if (s.vars.worker === null) add(false, 'Worker maxfiy o‘zgaruvchilarini tekshirib bo‘lmadi (wrangler)');
  else add(s.vars.worker.length === 0, s.vars.worker.length === 0 ? 'Worker o‘zgaruvchilari to‘liq' : `Worker'da yetishmaydi: ${s.vars.worker.join(', ')}`);
  add(s.vars.vite.length === 0, s.vars.vite.length === 0 ? 'sayt/admin VITE_* to‘liq' : `yetishmaydi: ${s.vars.vite.join(', ')}`);
  for (const l of s.vars.local) add(null, l);
  const isSame = lines.every((l) => !l.startsWith('✗'));
  lines.push('', isSame ? '=== FARQ YO‘Q — lokal va server 1ga 1 ===' : '=== FARQ BOR ===');
  return { text: lines.join('\n'), isSame };
};

if (import.meta.url === `file:///${process.argv[1]?.replaceAll('\\', '/')}` || process.argv[1]?.endsWith('farq.mjs')) {
  const s = await collect();
  if (process.argv.includes('--json')) console.log(JSON.stringify(s, null, 1));
  const { text, isSame } = report(s);
  console.log(text);
  process.exit(isSame ? 0 : 1);
}
