/** 22-qadam (A): admin katalogida bezak rasmlari — CSP sayt domeniga ruxsat beradi, har bir katalog modelining rasmi bor. */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { openDb } from '../../../server/dev/db.ts';

const read = (p: string): string => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

describe('admin: bezak rasmlari', () => {
  test('CSP img-src da VITE_SITE_URL (sayt domeni) bor — aks holda brauzer rasmni bloklaydi', () => {
    const site = /^VITE_SITE_URL=(.+)$/m.exec(read('apps/admin/.env.production'))?.[1]?.trim();
    expect(site).toMatch(/^https:\/\//);
    const imgSrc = /img-src ([^;]+);/.exec(read('apps/admin/public/_headers'))?.[1]?.split(/\s+/) ?? [];
    expect(imgSrc).toContain(new URL(site!).origin);
  });
  test('katalogdagi har bir model uchun apps/web/public/assets/decor/<model>.webp bor', async () => {
    const db = await openDb();
    const models = (await db.query<{ model_id: string }>('select distinct model_id from decor_catalog order by 1')).rows.map((r) => r.model_id);
    expect(models.length).toBeGreaterThan(10);
    // 31-qadam: premium bezaklar rasmi — assets/premium/.
    const missing = models.filter((m) => !existsSync(new URL(`../../web/public/assets/${m.startsWith('pb_') ? 'premium' : 'decor'}/${m}.webp`, import.meta.url)));
    expect(missing, `rasmi yo'q modellar: ${missing.join(', ')}`).toEqual([]);
  }, 120_000);
});
