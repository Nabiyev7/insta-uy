/** 41-qadam: Palma villalari saytda — joylar uchastka/plyaj ichida va ustma-ust tushmaydi, har bezak o'z joyiga sig'adi,
 *  narxlar JSON bilan bir xil, villa aylanishi (darvoza yo'l tomonda, basseyn dengiz tomonda, uy uchastkadan chiqmaydi). */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { describe, expect, test } from 'vitest';
import {
  BERTH, DEFAULT_VILLA, PALMA_BERTHS, PALMA_DECOR, PALMA_DECOR_BY_ID, PALMA_PLOTS, hasSpot, PALMA_SPOTS, PALMA_VILLA_DESIGNS, palmaDecorKey, spotPose, villaYaw,
} from '../../../packages/shared/src/index.ts';
import { isShowcase, palmaVillaItems, showcaseVilla, villaItems } from '../src/logic/palmaVilla.ts';

const root = new URL('../../../', import.meta.url);
/** Egasining Blender eksporti (gitda yo'q; qayta eksportda narx tushib qolishi mumkin) — bo'lsa, ID/joy (va narx, bo'lsa) solishtiriladi. */
const JSON_URL = new URL('docs/palma-orol/villa-v3/bezak-joylar.json', root);
const json = existsSync(JSON_URL) ? JSON.parse(readFileSync(JSON_URL, 'utf8')) as {
  readonly bezaklar: readonly { readonly id: string; readonly joy: string; readonly narx_tanga?: number; readonly nomi: string }[];
} : null;
/** Model o'lchami (Blender o'qlarida): yerdagi izi (y < 1 m) va to'liq. */
interface Box { readonly x0: number; readonly x1: number; readonly y0: number; readonly y1: number }
const boxes = async (): Promise<ReadonlyMap<string, { readonly ground: Box; readonly full: Box }>> => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(fileURLToPath(new URL('apps/web/public/assets/palma-villa.glb', root)));
  const out = new Map<string, { ground: Box; full: Box }>();
  for (const n of doc.getRoot().listNodes()) {
    const g = [Infinity, -Infinity, Infinity, -Infinity];
    const f = [Infinity, -Infinity, Infinity, -Infinity];
    const v = [0, 0, 0];
    for (const p of n.getMesh()?.listPrimitives() ?? []) {
      const a = p.getAttribute('POSITION')!;
      for (let i = 0; i < a.getCount(); i++) {
        a.getElement(i, v);
        const [x, y] = [v[0]!, -v[2]!];
        const put = (b: number[]): void => { b[0] = Math.min(b[0]!, x); b[1] = Math.max(b[1]!, x); b[2] = Math.min(b[2]!, y); b[3] = Math.max(b[3]!, y); };
        put(f);
        if (v[1]! < 1) put(g);
      }
    }
    const box = (b: number[]): Box => ({ x0: b[0]!, x1: b[1]!, y0: b[2]!, y1: b[3]! });
    out.set(n.getName(), { ground: box(g), full: box(f) });
  }
  return out;
};
const SLACK = 0.35;

describe('Palma villa: joylar', () => {
  test('22 joy: uy/hovli joylari uchastkada (24×30), plyaj joylari plyajda; ustma-ust tushmaydi (devor va tomdan tashqari)', () => {
    expect(PALMA_SPOTS.length + 1).toBe(22);
    const land = PALMA_SPOTS.filter((s) => s.group !== 'suv');
    for (const s of land) {
      const isBeach = s.group === 'plyaj' || s.id === 'plyaj_markaz';
      const [lo, hi] = isBeach ? [30, 36] : [-0.6, 30];
      expect(s.x0 >= -12.5 && s.x1 <= 12.5 && s.y0 >= lo && s.y1 <= hi, s.id).toBe(true);
    }
    const flat = land.filter((s) => s.id !== 'devor');
    for (const a of flat) for (const b of flat) {
      if (a.id >= b.id) continue;
      // Chetlari ≤ 0,3 m tegib turishi mumkin (nik lavhasi — old bog' burchagida).
      const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.3 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 0.3;
      expect(overlap, `${a.id} × ${b.id}`).toBe(false);
    }
    // Uy zonasi (x -10..10, y 8.5..21.5) bilan faqat eshik oldi va yon hovli chegarada.
    for (const s of flat) expect(s.x1 <= -10 || s.x0 >= 10 || s.y1 <= 8.5 || s.y0 >= 21.5, s.id).toBe(true);
  });

  test('39 bezak: narx va joy JSON bilan bir xil; yerdagi izi o‘z joyiga sig‘adi (soyabon/barglar tepada chiqishi mumkin)', async () => {
    expect(PALMA_DECOR).toHaveLength(39);
    expect(PALMA_DECOR.every((d) => d.coins > 0 || d.isFree)).toBe(true);
    if (json) {
      expect(json.bezaklar.map((b) => [b.id, b.joy])).toEqual(PALMA_DECOR.map((d) => [d.id, d.spot]));
      for (const b of json.bezaklar) if (b.narx_tanga !== undefined) expect(PALMA_DECOR.find((d) => d.id === b.id)?.coins, b.id).toBe(b.narx_tanga);
    }
    const all = await boxes();
    for (const d of PALMA_DECOR) {
      const b = all.get(palmaDecorKey(d.id));
      expect(b, d.id).toBeDefined();
      const g = b!.ground;
      const s = PALMA_SPOTS.find((x) => x.id === d.spot);
      const [hx, hy] = d.spot === 'tom' ? [8, 6]
        : d.spot === 'pristan' ? [BERTH.pier.w / 2 + 1.2, (BERTH.pier.v1 - BERTH.pier.v0) / 2]
        // Yaxta qirg'oqqa parallel buriladi: modelning bo'yi (y) — to'rtburchak eni bo'ylab.
        : d.spot === 'yaxta' ? [(BERTH.yacht.v1 - BERTH.yacht.v0) / 2, BERTH.yacht.w / 2]
        : d.spot === 'suvda' ? [BERTH.water.w / 2, (BERTH.water.v1 - BERTH.water.v0) / 2]
        : [(s!.x1 - s!.x0) / 2, (s!.y1 - s!.y0) / 2];
      expect(Math.max(-g.x0, g.x1), `${d.id} eni`).toBeLessThanOrEqual(hx + SLACK);
      expect(Math.max(-g.y0, g.y1), `${d.id} bo‘yi`).toBeLessThanOrEqual(hy + SLACK);
    }
    // Tom bezaklari tomga sig'adi.
    for (const v of PALMA_VILLA_DESIGNS) {
      if (!v.roof) continue;
      for (const d of PALMA_DECOR.filter((x) => x.spot === 'tom')) {
        const g = all.get(palmaDecorKey(d.id))!.full;
        expect(Math.max(-g.x0, g.x1), `${v.id} ${d.id}`).toBeLessThanOrEqual(v.roof.w / 2 + SLACK);
        expect(Math.max(-g.y0, g.y1), `${v.id} ${d.id}`).toBeLessThanOrEqual(v.roof.d / 2 + SLACK);
      }
    }
    // 10 uy — uy zonasida (uchastkadan chiqmaydi).
    for (const v of PALMA_VILLA_DESIGNS) {
      const f = all.get(`villa_${v.id}`)!.full;
      expect(f.x0 >= -11 && f.x1 <= 11 && f.y0 >= -7 && f.y1 <= 7, v.id).toBe(true);
    }
  });
});

describe('Palma villa: 124 uchastkada', () => {
  const front = (p: (typeof PALMA_PLOTS)[number], x: number, z: number): number => (x - p.x) * Math.cos(p.face) + (z - p.z) * Math.sin(p.face);
  test('aylanish: darvoza yo‘l tomonda, basseyn dengiz tomonda, pristan suvda; uy uchastka ichida', () => {
    for (const p of PALMA_PLOTS) {
      const design = DEFAULT_VILLA.get(p.id)!;
      const gate = spotPose(p, 'darvoza', design)!;
      const pool = spotPose(p, 'basseyn', design)!;
      const pier = spotPose(p, 'pristan', design)!;
      expect(front(p, gate.x, gate.z), p.id).toBeGreaterThan(p.d / 2 - 2);
      expect(front(p, pool.x, pool.z), p.id).toBeLessThan(-6);
      expect(front(p, pier.x, pier.z), p.id).toBeLessThan(-p.d / 2);
      const berth = PALMA_BERTHS.find((b) => b.plot === p.id)!;
      expect(Math.hypot(pier.x - berth.pier.x, pier.z - berth.pier.z)).toBeLessThan(0.01);
      // Modelning +z (old) tomoni `face` ga qaraydi.
      const yaw = villaYaw(p);
      expect(Math.sin(yaw)).toBeCloseTo(Math.cos(p.face));
      expect(Math.cos(yaw)).toBeCloseTo(Math.sin(p.face));
    }
  });

  test('sukut dizayni: 10 tasi ham bor, qo‘shni villalar bir xil emas', () => {
    expect(new Set(DEFAULT_VILLA.values()).size).toBe(10);
    for (const a of PALMA_PLOTS) for (const b of PALMA_PLOTS) {
      if (a.id === b.id || a.frond !== b.frond || a.face !== b.face || Math.hypot(a.x - b.x, a.z - b.z) >= 30) continue;
      expect(DEFAULT_VILLA.get(a.id), `${a.id}~${b.id}`).not.toBe(DEFAULT_VILLA.get(b.id));
    }
  });

  test('chizish: har villada uy va tekin pristan; joyiga mos kelmagan bezak tashlanadi; chiroqli pristan oddiysining o‘rnida', () => {
    // 2026-12-06: egasi yo'qlarining yarmi namuna villa (mos bezaklar bilan), qolgani bo'sh.
    // 45: saytda namuna villa yo'q — 124 tasining hammasi bo'sh ("Sotuvda" taxtasi).
    const site = palmaVillaItems(new Map());
    expect(site.filter((i) => i.model.startsWith('villa_V'))).toHaveLength(0);
    expect(site.filter((i) => i.model === 'forsale')).toHaveLength(124);
    const items = palmaVillaItems(new Map(), true); // lokal "Hammasi ochiq"
    const shown = PALMA_PLOTS.filter((p) => isShowcase(p.id)).length;
    expect(shown).toBeGreaterThan(124 * 0.35); expect(shown).toBeLessThan(124 * 0.65);
    expect(items.filter((i) => i.model.startsWith('villa_V'))).toHaveLength(shown);
    expect(items.filter((i) => i.model === 'forsale')).toHaveLength(124 - shown);
    for (const p of PALMA_PLOTS.filter((q) => isShowcase(q.id))) {
      const v = showcaseVilla(p);
      for (const [spot, key] of Object.entries(v.places)) {
        const d = PALMA_DECOR_BY_ID.get(key.replace(/^vb_/, ''));
        expect(d?.spot, `${p.id}:${spot}`).toBe(spot); expect(d?.isFree ?? false).toBe(false);
        expect(hasSpot(v.design, spot)).toBe(true);
      }
    }
    const owned = palmaVillaItems(new Map([[PALMA_PLOTS[0]!.id, { plot: PALMA_PLOTS[0]!.id, design: 'V02' as const, nick: 'x', places: {} }]]));
    expect(owned.some((i) => i.model === 'villa_V02')).toBe(true);
    const p = PALMA_PLOTS[3]!;
    const list = villaItems(p, { plot: p.id, design: 'V05', nick: 'x', places: { pristan: 'vb_pristan_chiroqli', basseyn: 'vb_yaxta', tom: 'vb_tom_quyosh', yaxta: 'vb_yaxta' } }).map((i) => i.model);
    expect(list).toEqual(['villa_V05', 'vb_pristan_chiroqli', 'vb_yaxta']);
  });
});
