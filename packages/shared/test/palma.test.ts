import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { decodePlan, type EncodedPlan } from '../src/masterplan/codec.ts';
import { CENTER_BOXES, SITES } from '../src/masterplan/zones.ts';
import { footprint } from '../src/city.ts';
import {
  BERTH, FRONDS, FROND_SIGNS, LAGOON, LIGHTHOUSES, PALMA_BERTHS, PALMA_PLOTS, PALMA_PLOT_ID, PALMA_SITES, SECTION, TUNNEL, WORLD_MAX, applyPalma, frondDir, inLagoon, isPalmaWater,
  onPalma, onPalmaLocal, palmaRemoved, palmaToWorld, rectCorners, worldToPalma, MAIN_Y, TRUNK_BOT, type PalmaRect,
} from '../src/palma/index.ts';

const raw = readFileSync(new URL('../data/masterplan.json', import.meta.url), 'utf8');
const plan = decodePlan(JSON.parse(raw) as EncodedPlan);
const lock = readFileSync(new URL('../data/palma.lock', import.meta.url), 'utf8').trim();
const merged = applyPalma(plan);
const corners = (p: { readonly x: number; readonly z: number; readonly w: number; readonly d: number; readonly angle: number }, k = 0.5): (readonly [number, number])[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].map(([a = 0, b = 0]) => [p.x + Math.cos(p.angle) * a * p.w * k - Math.sin(p.angle) * b * p.d * k, p.z + Math.sin(p.angle) * a * p.w * k + Math.cos(p.angle) * b * p.d * k]);

describe('Palma orol — reja', () => {
  test('qulf: eski bosh reja va Palma ro‘yxatlari o‘zgarmaydi', () => {
    expect(createHash('sha256').update(raw).digest('hex')).toBe(readFileSync(new URL('../data/masterplan.lock', import.meta.url), 'utf8').trim());
    const json = JSON.stringify({ removed: palmaRemoved(plan), plots: PALMA_PLOTS });
    expect(createHash('sha256').update(json).digest('hex')).toBe(lock);
  });

  test('lagunaga 195 ta eski villa uchastkasi tushadi, ID’lar o‘zgarmaydi', () => {
    const removed = palmaRemoved(plan);
    expect(removed).toHaveLength(195);
    const byId = new Map(plan.plots.map((p) => [p.id, p]));
    expect(removed.every((id) => byId.get(id)?.type === 'villa')).toBe(true);
    expect(merged.plots).toHaveLength(5000 - 195);
    // Qolgan uchastkalar aynan o'sha obyektlar (ID, koordinata, ko'cha).
    expect(merged.plots.every((p) => byId.get(p.id) === p)).toBe(true);
    expect(plan.plots.filter((p) => p.type === 'villa')).toHaveLength(400);
  });

  test('37b: 110–140 villa (yon barglarda 1 qator, o‘rtada 2 qator), ID formati PO-Bxx-nn, takrorlanmaydi', () => {
    expect(FRONDS).toHaveLength(13);
    expect(PALMA_PLOTS.length).toBeGreaterThanOrEqual(110);
    expect(PALMA_PLOTS.length).toBeLessThanOrEqual(140);
    expect(PALMA_PLOTS.every((p) => PALMA_PLOT_ID.test(p.id) && p.w === 24 && p.d === 30)).toBe(true);
    expect(new Set(PALMA_PLOTS.map((p) => p.id)).size).toBe(PALMA_PLOTS.length);
    // Har barg bor; yon bargda hamma villa bir tomonda (old tomoni bir xil), o'rta bargda ikki tomonda.
    for (const f of FRONDS) {
      const faces = new Set(PALMA_PLOTS.filter((p) => p.frond === f.id).map((p) => p.face));
      expect(faces.size).toBe(f.side === 0 ? 2 : 1);
    }
    // Yon barglar oynadek: chapda va o'ngda villa soni va villa tomoni (yuqori/pastki) bir xil.
    const per = (id: number): number => PALMA_PLOTS.filter((p) => p.frond === id).length;
    const upDown = (id: number): number => { const f = FRONDS.find((q) => q.id === id)!; return Math.sign(frondDir(f).n[1] * f.villaSide); };
    for (let k = 1; k <= 6; k++) { expect(per(k)).toBe(per(k + 6)); expect(upDown(k)).toBe(upDown(k + 6)); }
    // Har yon bargda to'liq 1 qator: villasiz joy barg boshida va uchida jami 1 ta uchastkadan (24 m) oshmaydi (6/12-barg boshi — o'rta barg villalariga qaragan, suv yo'li uchun palmali maysa).
    for (const f of FRONDS.filter((q) => q.side !== 0)) {
      const empty = frondDir(f).len - 16 - 24 * per(f.id);
      expect(empty, `barg ${f.id}`).toBeLessThanOrEqual([6, 12].includes(f.id) ? 140 : 24);
    }
    expect(PALMA_PLOTS.some((p) => plan.plots.some((q) => q.id === p.id))).toBe(false);
  });

  /** Villa orqasidan (plyaj chetidan) suvga qarab — suv qancha davom etadi. */
  const back = (p: (typeof PALMA_PLOTS)[number]): readonly [number, number] => [-Math.cos(p.face), -Math.sin(p.face)];
  const waterAhead = (p: (typeof PALMA_PLOTS)[number], u: number): number => {
    const [bx, bz] = back(p);
    const shore = p.d / 2 + SECTION.beach;
    for (let d = 0.5; d < 200; d += 0.5) {
      const [x, z] = [p.x + -bz * u + bx * (shore + d), p.z + bx * u + bz * (shore + d)];
      if (!isPalmaWater(x, z)) return d;
    }
    return 200;
  };
  const inside = (r: PalmaRect, x: number, z: number, pad = 0): boolean =>
    Math.abs((x - r.x) * Math.cos(r.angle) + (z - r.z) * Math.sin(r.angle)) < r.w / 2 + pad && Math.abs(-(x - r.x) * Math.sin(r.angle) + (z - r.z) * Math.cos(r.angle)) < r.d / 2 + pad;
  const samples = (r: PalmaRect, k = 0.49): (readonly [number, number])[] => [...rectCorners({ ...r, w: r.w * k * 2, d: r.d * k * 2 }), [r.x, r.z]];

  test('37b: barglar orasidagi suv — har villa orqasida ≥ 60 m (uchastka eni bo‘ylab)', () => {
    const narrow = PALMA_PLOTS.flatMap((p) => [-12, 0, 12].map((u) => [p.id, waterAhead(p, u)] as const)).filter(([, w]) => w < 60);
    expect(narrow).toEqual([]);
  });

  test('37b: har villada pristan, yaxta va "Suvda" joyi — suvda, hech narsa bilan kesishmaydi, suv yo‘li ≥ 20 m bo‘sh', () => {
    expect(PALMA_BERTHS.map((b) => b.plot)).toEqual(PALMA_PLOTS.map((p) => p.id));
    expect([BERTH.pier.w, BERTH.pier.v1 - BERTH.pier.v0, BERTH.yacht.w, BERTH.yacht.v1 - BERTH.yacht.v0, BERTH.water.w, BERTH.water.v1 - BERTH.water.v0]).toEqual([2.5, 12, 22, 6, 7, 6]);
    const rects = PALMA_BERTHS.flatMap((b) => [['pier', b.pier], ['yacht', b.yacht], ['water', b.water]] as const).map(([kind, r], i) => ({ plot: PALMA_BERTHS[Math.floor(i / 3)]!.plot, kind, r }));
    // Suvda (quruqlik, qo'shni barg, laguna qirg'og'i — yo'q).
    expect(rects.filter(({ r }) => samples(r).some(([x, z]) => !isPalmaWater(x, z))).map(({ plot, kind }) => `${plot}:${kind}`)).toEqual([]);
    // Bir-biriga tegmaydi (o'z villasining joylari ham, qo'shnilarniki ham).
    const hits: string[] = [];
    for (const a of rects) for (const b of rects) {
      if (a === b || Math.hypot(a.r.x - b.r.x, a.r.z - b.r.z) > 40) continue;
      if (samples(a.r, 0.5).some(([x, z]) => inside(b.r, x, z, 0.4))) hits.push(`${a.plot}:${a.kind}~${b.plot}:${b.kind}`);
    }
    expect(hits).toEqual([]);
    // Suv yo'li: har villa orqasidagi suv oralig'ining o'rtasida 20 m — hech qanday joy yo'q.
    const blocked: string[] = [];
    for (const p of PALMA_PLOTS) {
      const [bx, bz] = back(p);
      const shore = p.d / 2 + SECTION.beach;
      for (const u of [-11, 0, 11]) {
        const gap = waterAhead(p, u);
        for (let v = gap / 2 - 10; v <= gap / 2 + 10; v += 1) {
          const [x, z] = [p.x + -bz * u + bx * (shore + v), p.z + bx * u + bz * (shore + v)];
          if (rects.some(({ r }) => Math.hypot(r.x - x, r.z - z) < 20 && inside(r, x, z))) blocked.push(`${p.id}@${u}`);
        }
      }
    }
    expect([...new Set(blocked)]).toEqual([]);
  });

  test('37b: villaning suvdagi joylaridan boshqa quruqlikkacha (tana, qo‘shni barg, yarim oy, qirg‘oq) har tomonga ≥ 20 m', () => {
    const own = (id: number, x: number, z: number): boolean => {
      const f = FRONDS.find((q) => q.id === id)!;
      const [lx, ly] = worldToPalma(x, z);
      const [dx, dy] = [f.tip[0] - f.base[0], f.tip[1] - f.base[1]];
      const t = Math.max(0, Math.min(1, ((lx - f.base[0]) * dx + (ly - f.base[1]) * dy) / (dx * dx + dy * dy)));
      return Math.hypot(lx - f.base[0] - t * dx, ly - f.base[1] - t * dy) <= f.hw + 1;
    };
    const close: string[] = [];
    for (const [i, b] of PALMA_BERTHS.entries()) {
      const frond = PALMA_PLOTS[i]!.frond;
      const pts = [b.pier, b.yacht, b.water].flatMap((r) => { const c = rectCorners(r); return c.flatMap((a, k) => { const e = c[(k + 1) % 4]!; return [0, 0.25, 0.5, 0.75].map((s) => [a[0] + (e[0] - a[0]) * s, a[1] + (e[1] - a[1]) * s] as const); }); });
      const near = pts.some(([px, pz]) => Array.from({ length: 48 }, (_, k) => (k * Math.PI) / 24).some((a) =>
        Array.from({ length: 20 }, (_, d) => [px + Math.cos(a) * (d + 1), pz + Math.sin(a) * (d + 1)] as const).some(([x, z]) => !isPalmaWater(x, z) && !own(frond, x, z))));
      if (near) close.push(b.plot);
    }
    expect(close).toEqual([]);
  });

  test('orol uchastkalari quruqlikda, suvga tegmaydi va bir-biriga tegmaydi', () => {
    expect(PALMA_PLOTS.flatMap((p) => corners(p).filter(([x, z]) => !onPalma(x, z, 2)).map(() => p.id))).toEqual([]);
    const hits: string[] = [];
    for (const a of PALMA_PLOTS) for (const b of PALMA_PLOTS) {
      if (a.id >= b.id || Math.hypot(a.x - b.x, a.z - b.z) > 40) continue;
      if (corners(a, 0.49).some(([x, z]) => Math.abs((x - b.x) * Math.cos(b.angle) + (z - b.z) * Math.sin(b.angle)) < b.w / 2 && Math.abs(-(x - b.x) * Math.sin(b.angle) + (z - b.z) * Math.cos(b.angle)) < b.d / 2)) hits.push(`${a.id}-${b.id}`);
    }
    expect(hits).toEqual([]);
  });

  test('qolgan eski narsalar suvga tushmaydi (mahalla markazi burunda)', () => {
    const wet = merged.plots.filter((p) => { const f = footprint(p); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].some(([a = 0, b = 0]) => isPalmaWater(f.x + a * f.hx, f.z + b * f.hz)); });
    expect(wet.map((p) => p.id)).toEqual([]);
    for (const b of [...CENTER_BOXES, ...Object.values(SITES)]) for (const [x, z] of [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]] as const) expect(isPalmaWater(x, z)).toBe(false);
    expect(merged.roads.filter((r) => inLagoon(r.x, r.z, 2)).map((r) => `${r.kind}@${r.x},${r.z}`)).toEqual([]);
  });

  test('ko‘prik materikdagi diagonal prospektdan boshlanadi, orol shahar chegarasidan chiqadi', () => {
    const [x, z] = palmaToWorld(0, MAIN_Y);
    expect(x).toBeCloseTo(705, 3);
    expect(z).toBeCloseTo(705, 3);
    expect(merged.roads.some((r) => r.kind === 'diagonal' && Math.hypot(r.x - x, r.z - z) < r.w / 2 + 30)).toBe(true);
    expect(onPalma(...palmaToWorld(0, (MAIN_Y + TRUNK_BOT) / 2))).toBe(true);
    expect(isPalmaWater(...palmaToWorld(30, (MAIN_Y + TRUNK_BOT) / 2))).toBe(true);
    expect(LAGOON.x1).toBeGreaterThan(1500);
    expect(WORLD_MAX).toBeGreaterThan(LAGOON.x1);
    const [lx, ly] = worldToPalma(1000, 1200);
    expect(palmaToWorld(lx, ly).map((v) => Math.round(v))).toEqual([1000, 1200]);
  });

  test('tunnel portallari quruqlikda, orasi suv; mayoq, lavha va joylar quruqlikda', () => {
    expect(onPalmaLocal(...TUNNEL.a)).toBe(true);
    expect(onPalmaLocal(...TUNNEL.b)).toBe(true);
    expect(onPalmaLocal(0, (TUNNEL.a[1] + TUNNEL.b[1]) / 2)).toBe(false);
    for (const [x, z] of [...LIGHTHOUSES, ...FROND_SIGNS.map((s) => [s.x, s.z] as const), ...PALMA_SITES.map((s) => [s.x, s.z] as const)]) expect(onPalma(x, z, 2)).toBe(true);
    expect(PALMA_SITES.map((s) => s.kind).sort()).toEqual(['aquapark', 'golf', 'mehmonxona', 'mehmonxona', 'mehmonxona', 'plyaj', 'sharshara']);
  });
});
