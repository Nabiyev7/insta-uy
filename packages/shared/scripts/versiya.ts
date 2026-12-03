/** 38-qadam: versiya raqami — `v-<commit>` (7 belgi). Sayt, admin va Worker bir xil commitdan bo'lsa — bir xil raqam (1ga 1).
 *  Cloudflare Pages yig'ishida `CF_PAGES_COMMIT_SHA` bor; lokalda — git. Lokalda commit qilinmagan kod o'zgarishi bo'lsa oxirida "+". */
import { execFileSync } from 'node:child_process';

/** Kod papkalari: shu yerlarda commit qilinmagan o'zgarish bo'lsa — lokal versiya serverdan farq qiladi. */
export const CODE_PATHS = ['apps', 'packages', 'server', 'supabase', 'package.json', 'package-lock.json'] as const;

const git = (args: readonly string[], cwd: string): string => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

export const commitVersion = (cwd = process.cwd(), env: Readonly<Record<string, string | undefined>> = process.env): string => {
  const sha = env.CF_PAGES_COMMIT_SHA ?? env.RENDER_GIT_COMMIT;
  if (sha) return `v-${sha.slice(0, 7)}`;
  try {
    const head = git(['rev-parse', '--short=7', 'HEAD'], cwd);
    const isDirty = git(['status', '--porcelain', '--', ...CODE_PATHS], cwd).length > 0;
    return `v-${head}${isDirty ? '+' : ''}`;
  } catch {
    return 'v-nomalum';
  }
};
