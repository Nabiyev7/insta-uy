/** 45-qadam: `npm run chiqar` Windows'da buyruqni qobiq orqali bitta satr qilib yuboradi — loyiha papkasi nomida bo'sh joy bor
 *  ("instagram uy"), rasm yo'li ikkiga bo'linmasligi kerak (birinchi chiqarishda e2e/prod.mjs shu sababli yiqildi). */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { shellArg } from '../../packages/shared/scripts/chiqar-qoidalar.ts';
// @ts-expect-error — .mjs skript (turlarsiz)
import { run } from '../../scripts/server-holat.mjs';

const dir = mkdtempSync(path.join(tmpdir(), 'chiqar run '));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('chiqar: buyruq argumentlari', () => {
  test('bo‘sh joyli argument qo‘shtirnoqda, oddiysi o‘zgarmaydi', () => {
    expect(shellArg('d:/loyhalar/instagram uy/.agent/prod.png')).toBe('"d:/loyhalar/instagram uy/.agent/prod.png"');
    expect(shellArg('--yes')).toBe('--yes');
    expect(shellArg('VERSION:v-eb512bd')).toBe('VERSION:v-eb512bd');
  });

  test('bo‘sh joyli papkadagi skript va bo‘sh joyli argument bitta bo‘lib yetib boradi', () => {
    const script = path.join(dir, 'argv.mjs');
    writeFileSync(script, 'process.stdout.write(JSON.stringify(process.argv.slice(2)));');
    const r = (run as (c: string, a: string[], o: object) => { ok: boolean; out: string })('node', [script, path.join(dir, 'prod.png'), '--yes'], { quiet: true });
    expect(r.ok).toBe(true);
    expect(JSON.parse(r.out)).toEqual([path.join(dir, 'prod.png'), '--yes']);
  });
});
