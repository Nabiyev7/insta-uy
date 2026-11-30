/** Logotip → sayt, admin va PWA ikonkalari (28-qadam: "Tungi shahar").
 *  Manba: docs/chat/logo/citylanduz-logo.svg (halqali) va citylanduz-logo-halqasiz.svg (egasi tanlagan).
 *  Kichik o'lcham (16–32 px) uchun alohida soddalashtirilgan belgi — FAVICON_SVG (doira, 4 bino, oltin uy; yulduz va oy yo'q).
 *  npm run icons */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { FAVICON_SVG } from './logo-mark.mjs';

const BG = '#0d1a2e';
const root = (f) => fileURLToPath(new URL(`../${f}`, import.meta.url));
const web = (f) => root(`apps/web/public/${f}`);

/** Egasining SVG faylidan yashirin metadata (c2pa) olib tashlanadi — saytga faqat rasm tushadi. */
export const cleanSvg = (svg) => svg.replace(/<metadata>[\s\S]*?<\/metadata>/g, '').replace(/\s+xmlns:c2pa="[^"]*"/, '').trim();

const ringed = cleanSvg(readFileSync(root('docs/chat/logo/citylanduz-logo.svg'), 'utf8'));
const plain = cleanSvg(readFileSync(root('docs/chat/logo/citylanduz-logo-halqasiz.svg'), 'utf8'));
const png = (svg, size) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png();
/** Kvadrat to'liq fon, belgi markazda `share` qismida (maskable — 80 % xavfsiz zona; apple — burchaklar kesiladi). */
const onSquare = async (svg, size, share) => {
  const inner = Math.round(size * share);
  const mark = await png(svg, inner).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BG } }).composite([{ input: mark, gravity: 'centre' }]).png();
};

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(web('logo.svg'), `${ringed}\n`);
  writeFileSync(web('favicon.svg'), `${FAVICON_SVG}\n`);
  writeFileSync(root('apps/admin/public/favicon.svg'), `${FAVICON_SVG}\n`);
  for (const s of [192, 512]) await (await onSquare(ringed, s, 1)).toFile(web(`icon-${s}.png`));
  await (await onSquare(plain, 512, 0.8)).toFile(web('icon-maskable-512.png'));
  await (await onSquare(plain, 180, 0.94)).toFile(web('apple-touch-icon.png'));
  for (const s of [16, 32, 48]) await png(FAVICON_SVG, s).toFile(root(`.agent/favicon-${s}.png`));
  console.log('Ikonkalar: logo.svg, favicon.svg (+admin), icon-192/512, icon-maskable-512, apple-touch-icon; tekshiruv: .agent/favicon-*.png');
}
