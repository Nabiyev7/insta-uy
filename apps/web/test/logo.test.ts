/** 28-qadam: yangi logotip — sayt, admin, PWA (maskable), apple-touch, og; eski belgi qolmadi, egasi faylidagi metadata saytga tushmadi. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, test } from 'vitest';

const ROOT = path.resolve(__dirname, '../../..');
const read = (f: string): string => readFileSync(path.join(ROOT, f), 'utf8');

describe('logotip', () => {
  test('saytda yangi fayllar bor, c2pa metadata yo‘q', () => {
    for (const f of ['logo.svg', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'og.png']) expect(existsSync(path.join(ROOT, 'apps/web/public', f)), f).toBe(true);
    for (const f of ['apps/web/public/logo.svg', 'apps/web/public/favicon.svg', 'apps/admin/public/favicon.svg']) expect(read(f)).not.toMatch(/c2pa|<metadata/);
    expect(read('apps/web/public/favicon.svg')).toContain('#f5c451');
  });
  test('index.html va manifest: favicon, apple-touch, maskable, rang #0d1a2e', () => {
    const html = read('apps/web/index.html');
    expect(html).toContain('href="/favicon.svg"');
    expect(html).toContain('href="/apple-touch-icon.png"');
    expect(html).toContain('content="#0d1a2e"');
    const vite = read('apps/web/vite.config.ts');
    expect(vite).toContain("purpose: 'maskable'");
    expect(vite).toContain("theme_color: '#0d1a2e'");
    expect(read('apps/admin/index.html')).toContain('href="/favicon.svg"');
  });
  test('eski logo (sakkiz qirrali yulduz, #14545f) kodda qolmadi', () => {
    for (const f of ['apps/web/index.html', 'apps/web/vite.config.ts', 'scripts/build-icons.mjs', 'insta/shablon.mjs', 'apps/web/public/logo.svg']) expect(read(f), f).not.toMatch(/#14545f|rotate\(45\)|M4 22 L24 6 L44 22/);
  });
});
