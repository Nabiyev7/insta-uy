/** 46-qadam (sayt qismi): reklama videosining 7 ovozsiz klipi lokal saytdan, kadrma-kadr (30 fps, 1080×1920).
 *  O'z portlarida, vaqtinchalik bazada ("Hammasi ochiq", demo aholi) — ishlab turgan `npm run dev` ga tegmaydi
 *  (`SITE_URL` berilsa — o'sha saytdan). Ishga tushirish: `npx tsx video/src/sahnalar.ts [s1 s2 …]` (bo'sh — hammasi).
 *  Natija: video/out/46/<klip>.mp4 va har klipdan bitta kadr video/out/46/sN.jpg. */
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ffmpegStatic from 'ffmpeg-static';
import type { Page } from 'playwright-core';
import { SCENES, isSceneId, type SceneId } from '../../apps/web/src/logic/videoScenes.ts';
import { ffmpegArgs, FPS, frameCount } from './logic/ffmpeg.ts';
import { launchBrowser } from './render.ts';
// @ts-expect-error — e2e yordamchisi JS (turlarsiz)
import { startServers } from '../../e2e/harness.mjs';

const OUT = fileURLToPath(new URL('../out/46', import.meta.url));
type VideoWindow = { __video: { scene(id: string): Promise<{ total: number }>; sceneFrame(s: number): Promise<string> } };
const log = (text: string): void => { process.stdout.write(`${text}\n`); };

const renderScene = async (page: Page, id: SceneId): Promise<void> => {
  const { total } = await page.evaluate((s) => (window as unknown as VideoWindow).__video.scene(s), id);
  const out = path.join(OUT, `${SCENES[id].file}.mp4`);
  const ff = spawn(ffmpegStatic as unknown as string, ffmpegArgs(out, total, {}), { stdio: ['pipe', 'ignore', 'pipe'] });
  let errors = '';
  ff.stderr.on('data', (d: Buffer) => { errors += d.toString(); });
  ff.stdin.on('error', () => undefined);
  const closed = once(ff, 'close') as Promise<[number | null]>;
  const frames = frameCount(total);
  const still = Math.round(frames * 0.55);
  for (let i = 0; i < frames; i++) {
    const jpeg = Buffer.from(await page.evaluate((t) => (window as unknown as VideoWindow).__video.sceneFrame(t), i / FPS), 'base64');
    if (i === still) await writeFile(path.join(OUT, `${id}.jpg`), jpeg);
    if (!ff.stdin.write(jpeg)) await Promise.race([once(ff.stdin, 'drain'), closed]);
    if (ff.exitCode !== null) break;
  }
  ff.stdin.end();
  const [code] = await closed;
  if (code !== 0) throw new Error(`ffmpeg ${code}: ${errors.slice(0, 300)}`);
  log(`  tayyor: ${out} (${total} s, ${frames} kadr)`);
};

const wanted = process.argv.slice(2).filter(isSceneId);
const ids: readonly SceneId[] = wanted.length ? wanted : (Object.keys(SCENES) as SceneId[]);
await mkdir(OUT, { recursive: true });
interface Servers { readonly SITE: string; stop(): Promise<void> }
const servers: Servers | null = process.env.SITE_URL ? null : await (startServers as (o: object) => Promise<Servers>)({ base: 8957, site: 5343, hasDemo: true, env: { LOKAL_REJIM: 'ochiq' } });
const SITE = process.env.SITE_URL ?? servers!.SITE;
const browser = await launchBrowser();
try {
  const page = await browser.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => log(`  sahifa xatosi: ${e.message}`));
  await page.goto(`${SITE}/?video=1`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => '__video' in window, undefined, { timeout: 120_000 });
  for (const id of ids) {
    log(`${id} — ${SCENES[id].file}`);
    await renderScene(page, id);
  }
} finally {
  await browser.close();
  await servers?.stop();
}
