/** 37-qadam (37b): "PALMA OROL" yeri — laguna suvi, qumli qirg'oqlar, barglar, tana (bulvar), toj, yarim oy, ko'prik, yopiq uchastkalar va pristanlar.
 *  Bir marta quriladi (bir necha draw call), qatlamlar polygonOffset bilan: qum → maysa → qoplama → yo'l → uchastka → chiziq. */
import { Color, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry } from 'three';
import {
  CRESCENT_ROAD_R, CRESCENT_SEGMENTS, FRONDS, LAGOON, LAGOON_CAPES, MAIN_Y, PALMA, PALMA_BERTHS, PALMA_O, PALMA_PLOTS, PALMA_SITES, SECTION, TRUNK_BOT, TRUNK_TOP, T_Y, B_Y,
  frondDir, frondRoadOffset, palmaToWorld, rectCorners, type Frond,
} from '../../../../packages/shared/src/index.ts';
import { WATER_Y } from '../logic/palmaLayout.ts';
import { AQUA, PATH, TUBE } from '../logic/tunnel.ts';
import { GeoBuilder } from './groundParts.ts';
import { createKitMaterial } from './kit.ts';

type P2 = readonly [number, number];
type P3 = readonly [number, number, number];
const C = {
  sand: new Color('#f1dea8'), wet: new Color('#d9c48e'), grass: new Color('#86c45e'), pave: new Color('#ece4d4'), tile: new Color('#e2d6bf'),
  asphalt: new Color('#62666e'), plot: new Color('#9fd27c'), edge: new Color('#f3dc95'), line: new Color('#f7f5ee'), median: new Color('#7fbf55'),
  wall: new Color('#e9dfcb'), gold: new Color('#d9a93a'), dirt: new Color('#cdb98f'), dark: new Color('#2a2d33'),
  wood: new Color('#b58456'), woodDark: new Color('#7d5634'),
};
const LAYERS = ['sand', 'grass', 'pave', 'road', 'plot', 'line'] as const;
type Layer = (typeof LAYERS)[number];
type Out = Readonly<Record<Layer, GeoBuilder>>;
/** Qirg'oq qiyaligi: yer chetidan suv ostigacha (37b: tikroq — suv chizig'i plyaj chetida, pristan va "Suvda" joyi suvda ko'rinsin). */
const SLOPE = 2.5;
const DEEP = WATER_Y - 0.4;
const W = (lx: number, ly: number, y = 0): P3 => { const [x, z] = palmaToWorld(lx, ly); return [x, y, z]; };

const quad = (b: GeoBuilder, a: P2, c: P2, d: P2, e: P2, color: Color, y = 0): void => b.quad(W(...a, y), W(...c, y), W(...d, y), W(...e, y), color);
const rect = (b: GeoBuilder, x0: number, x1: number, y0: number, y1: number, color: Color, y = 0): void => quad(b, [x0, y1], [x1, y1], [x1, y0], [x0, y0], color, y);
const disc = (b: GeoBuilder, cx: number, cy: number, r: number, color: Color, n = 24): void => {
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
    b.tri(W(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r), W(cx, cy), W(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r), color);
  }
};
/** Kesma bo'ylab yumaloq uchli tasma (barg, yo'l). */
const capsule = (b: GeoBuilder, a: P2, c: P2, r: number, color: Color, isRound = true): void => {
  const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len];
  quad(b, [a[0] - nx * r, a[1] - ny * r], [c[0] - nx * r, c[1] - ny * r], [c[0] + nx * r, c[1] + ny * r], [a[0] + nx * r, a[1] + ny * r], color);
  if (!isRound) return;
  disc(b, ...a, r, color, 16);
  disc(b, ...c, r, color, 16);
};
/** Qiya qirg'oq: chiziq bo'ylab yer chetidan tashqariga pastga. */
const skirt = (b: GeoBuilder, p: P2, q: P2, out: P2): void => {
  b.quad(W(...p), W(...q), W(q[0] + out[0] * SLOPE, q[1] + out[1] * SLOPE, DEEP), W(p[0] + out[0] * SLOPE, p[1] + out[1] * SLOPE, DEEP), C.wet);
};
const ringSkirt = (b: GeoBuilder, cx: number, cy: number, r: number, a0: number, a1: number, isOut = true, n = 16): void => {
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n];
    const p: P2 = [cx + Math.cos(t0) * r, cy + Math.sin(t0) * r];
    const q: P2 = [cx + Math.cos(t1) * r, cy + Math.sin(t1) * r];
    const m = (t0 + t1) / 2;
    const out: P2 = isOut ? [Math.cos(m), Math.sin(m)] : [-Math.cos(m), -Math.sin(m)];
    if (isOut === (t1 > t0)) skirt(b, q, p, out); else skirt(b, p, q, out);
  }
};
const capsuleSkirt = (b: GeoBuilder, a: P2, c: P2, r: number): void => {
  const [dx, dy] = [c[0] - a[0], c[1] - a[1]];
  const len = Math.hypot(dx, dy);
  const [nx, ny] = [-dy / len, dx / len];
  skirt(b, [a[0] + nx * r, a[1] + ny * r], [c[0] + nx * r, c[1] + ny * r], [nx, ny]);
  skirt(b, [c[0] - nx * r, c[1] - ny * r], [a[0] - nx * r, a[1] - ny * r], [-nx, -ny]);
  const base = Math.atan2(ny, nx);
  ringSkirt(b, ...c, r, base - Math.PI, base);
  ringSkirt(b, ...a, r, base, base + Math.PI);
};

const deg = (a: number): number => (a * Math.PI) / 180;
const arcBand = (b: GeoBuilder, r0: number, r1: number, a0: number, a1: number, color: Color, y = 0): void => {
  const n = Math.max(2, Math.ceil((a1 - a0) / 1.5));
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [deg(a0 + ((a1 - a0) * i) / n), deg(a0 + ((a1 - a0) * (i + 1)) / n)];
    quad(b, [Math.cos(t0) * r0, Math.sin(t0) * r0], [Math.cos(t0) * r1, Math.sin(t0) * r1], [Math.cos(t1) * r1, Math.sin(t1) * r1], [Math.cos(t1) * r0, Math.sin(t1) * r0], color, y);
  }
};

/** Barg bo'ylab tasma: `t0..t1` (barg o'qi bo'ylab), `o0..o1` (ko'ndalang, `n` bo'yicha). */
const band = (b: GeoBuilder, f: Frond, t0: number, t1: number, o0: number, o1: number, color: Color): void => {
  const { u, n } = frondDir(f);
  const p = (t: number, o: number): P2 => [f.base[0] + u[0] * t + n[0] * o, f.base[1] + u[1] * t + n[1] * o];
  quad(b, p(t0, o0), p(t1, o0), p(t1, o1), p(t0, o1), color);
};
/** 37b: yon barg — qum · piyoda yo'lak · yo'l · villa qatori (maysa) · plyaj; o'rta barg — yo'l o'rtada, ikki tomonda maysa va plyaj. */
const fronds = (o: Out): void => {
  for (const f of FRONDS) {
    const { len, u, n } = frondDir(f);
    capsule(o.sand, f.base, f.tip, f.hw, C.sand);
    capsuleSkirt(o.sand, f.base, f.tip, f.hw);
    const road = frondRoadOffset(f);
    const sg = f.villaSide === 0 ? 1 : f.villaSide;
    const r = SECTION.road / 2;
    if (f.villaSide === 0) {
      for (const s of [-1, 1]) band(o.grass, f, 0, len, s * r, s * (f.hw - SECTION.beach), C.grass);
    } else {
      band(o.grass, f, 0, len, road + sg * r, sg * (f.hw - SECTION.beach), C.grass);
      band(o.pave, f, -2, len - 4, road - sg * r, road - sg * (r + SECTION.walk), C.pave);
    }
    // Yo'l tanadagi yo'lga ulanadi (barg boshidan orqaga), uchida burilish doirasi.
    band(o.road, f, f.villaSide === 0 ? 0 : -14, len - 4, road - r, road + r, C.asphalt);
    disc(o.road, f.base[0] + u[0] * (len - 4) + n[0] * road, f.base[1] + u[1] * (len - 4) + n[1] * road, 7, C.asphalt, 16);
  }
};
/** 37b: har villa orqasida oddiy yog'och pristan (bo'sh, tekin). Yaxta va "Suvda" joylari chizilmaydi (faqat koordinatasi). */
const DECK_Y = 0.35;
const piers = (o: Out): void => {
  for (const b of PALMA_BERTHS) {
    const pts = rectCorners(b.pier);
    const p3 = pts.map(([x, z]) => [x, DECK_Y, z] as P3);
    o.sand.quad(p3[3]!, p3[2]!, p3[1]!, p3[0]!, C.wood);
    // Yon taxtalar suvgacha (uzoqdan ham ko'rinsin).
    for (let i = 0; i < 4; i++) {
      const [a, c] = [pts[i]!, pts[(i + 1) % 4]!];
      o.sand.quad([a[0], DECK_Y, a[1]], [c[0], DECK_Y, c[1]], [c[0], WATER_Y, c[1]], [a[0], WATER_Y, a[1]], C.woodDark);
    }
  }
};
const crescent = (o: Out): void => {
  const half = PALMA.cresW / 2;
  for (const [a0, a1] of CRESCENT_SEGMENTS) {
    arcBand(o.sand, PALMA.rc - half, PALMA.rc + half, a0, a1, C.sand);
    arcBand(o.grass, PALMA.rc - half + PALMA.beach, PALMA.rc + half - PALMA.beach, a0, a1, C.grass);
    arcBand(o.road, CRESCENT_ROAD_R - 3.5, CRESCENT_ROAD_R + 3.5, a0 + 1, a1 - 1, C.asphalt);
    ringSkirt(o.sand, 0, 0, PALMA.rc + half, deg(a0), deg(a1), true, Math.ceil((a1 - a0) / 1.5));
    ringSkirt(o.sand, 0, 0, PALMA.rc - half, deg(a0), deg(a1), false, Math.ceil((a1 - a0) / 1.5));
    for (const a of [a0, a1]) {
      const c: P2 = [PALMA.rc * Math.cos(deg(a)), PALMA.rc * Math.sin(deg(a))];
      disc(o.sand, ...c, half, C.sand);
      disc(o.grass, ...c, half - PALMA.beach, C.grass);
      const t = a === a0 ? deg(a) - Math.PI / 2 : deg(a) + Math.PI / 2;
      ringSkirt(o.sand, ...c, half, t - Math.PI / 2, t + Math.PI / 2);
    }
  }
  for (const s of PALMA_SITES) {
    const [c, sn] = [Math.cos(-s.yaw), Math.sin(-s.yaw)];
    const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i = 0, j = 0]) => [s.x + i * (s.w / 2) * c - j * (s.d / 2 + 2) * sn, 0.0, s.z + i * (s.w / 2) * sn + j * (s.d / 2 + 2) * c] as P3);
    o.pave.quad(pts[3]!, pts[2]!, pts[1]!, pts[0]!, C.dirt);
  }
};
const trunk = (o: Out): void => {
  const [tw, sw] = [PALMA.trunkW / 2, PALMA.spineW / 2];
  rect(o.sand, -tw, tw, TRUNK_BOT, TRUNK_TOP, C.sand);
  for (const s of [-1, 1]) skirt(o.sand, [s * tw, s > 0 ? TRUNK_BOT : TRUNK_TOP], [s * tw, s > 0 ? TRUNK_TOP : TRUNK_BOT], [s, 0]);
  skirt(o.sand, [tw, TRUNK_TOP], [sw, TRUNK_TOP], [0, 1]);
  skirt(o.sand, [-sw, TRUNK_TOP], [-tw, TRUNK_TOP], [0, 1]);
  skirt(o.sand, [-tw, TRUNK_BOT], [-PALMA.bridgeW / 2, TRUNK_BOT], [0, -1]);
  skirt(o.sand, [PALMA.bridgeW / 2, TRUNK_BOT], [tw, TRUNK_BOT], [0, -1]);
  rect(o.pave, -tw + 4, tw - 4, TRUNK_BOT + 3, TRUNK_TOP, C.pave);
  for (const s of [-1, 1]) rect(o.grass, s * 14, s * 38, TRUNK_BOT + 30, TRUNK_TOP - 2, C.grass);
  rect(o.road, -8, 8, TRUNK_BOT, TRUNK_TOP, C.asphalt);
  rect(o.line, -0.8, 0.8, TRUNK_BOT + 2, TRUNK_TOP, C.median);
  // Tana (spine): maysa, o'rtada yo'l; toj — favvorali maydon.
  rect(o.sand, -sw, sw, B_Y, T_Y, C.sand);
  for (const s of [-1, 1]) skirt(o.sand, [s * sw, s > 0 ? B_Y : T_Y], [s * sw, s > 0 ? T_Y : B_Y], [s, 0]);
  rect(o.grass, -sw + 2, sw - 2, B_Y, T_Y, C.grass);
  rect(o.road, -4, 4, B_Y - 1, T_Y - 24, C.asphalt);
  disc(o.pave, 0, T_Y, 27, C.tile, 32);
};
const bridge = (o: Out): void => {
  const h = PALMA.bridgeW / 2;
  const [y0, y1] = [MAIN_Y - 12, TRUNK_BOT + 1];
  rect(o.pave, -h, h, y0, y1, C.pave);
  rect(o.road, -7.5, 7.5, y0, y1, C.asphalt);
  rect(o.line, -0.5, 0.5, y0, y1, C.median);
  for (const s of [-1, 1]) {
    // Yon devor (suv ostigacha), tepasida oltin hoshiya; har 20 m da ustun bo'rtig'i.
    const [a, b]: readonly [P2, P2] = s > 0 ? [[h, y0], [h, y1]] : [[-h, y1], [-h, y0]];
    o.sand.quad(W(...a, -3.4), W(...b, -3.4), W(...b, 0), W(...a, 0), C.wall);
    o.sand.quad(W(a[0] + s * 0.05, a[1], -0.55), W(b[0] + s * 0.05, b[1], -0.55), W(b[0] + s * 0.05, b[1], -0.3), W(a[0] + s * 0.05, a[1], -0.3), C.gold);
    for (let ly = y0 + 10; ly < y1 - 4; ly += 20) {
      const x = s * (h + 0.7);
      const pts: readonly P2[] = s > 0 ? [[x, ly - 1.2], [x, ly + 1.2]] : [[x, ly + 1.2], [x, ly - 1.2]];
      o.sand.quad(W(...pts[0]!, -3.4), W(...pts[1]!, -3.4), W(...pts[1]!, -0.6), W(...pts[0]!, -0.6), C.wall);
    }
  }
};
/** 40-qadam: tunnel izi (rampa va devorlar) — orol yeri shu yerda chizilmaydi (shader `discard`); tunnel o'zi `Tunnel.tsx` da.
 *  Suv osti hajmida qirg'oq qiyaligining suv ostidagi qismi ham chizilmaydi (tunnel ichidan chiziq bo'lib ko'rinardi).
 *  Tunnel ustidagi suv shaffofroq — tepadan shisha tunnel suv ostida ko'rinadi; rampalar ostida suv yo'q. */
export const PALMA_LOCAL = `vec2 palmaLocal(vec2 w) { vec2 d = w - vec2(${PALMA_O.toFixed(3)}); return vec2(0.70710678 * (d.y - d.x), 0.70710678 * (d.x + d.y)); }`;
const withTunnelHole = (m: MeshLambertMaterial): MeshLambertMaterial => {
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHoleW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHoleW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vHoleW;\n${PALMA_LOCAL}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { vec2 l = palmaLocal(vHoleW.xz); if (abs(l.x) < ${TUBE.outer.toFixed(2)} && l.y > ${PATH.a0.toFixed(1)} && l.y < ${PATH.b1.toFixed(1)}) discard;
        if (vHoleW.y < ${WATER_Y.toFixed(2)} && abs(l.x) < ${AQUA.half.toFixed(1)} && l.y > ${AQUA.from.toFixed(1)} && l.y < ${AQUA.to.toFixed(1)}) discard; }`);
  };
  m.customProgramCacheKey = () => 'kit-palma-hole';
  return m;
};
const EDGE = 0.25;
const plots = (o: Out): void => {
  for (const p of PALMA_PLOTS) {
    const [c, s] = [Math.cos(p.angle), Math.sin(p.angle)];
    const pt = (u: number, v: number): P3 => [p.x + u * c - v * s, 0, p.z + u * s + v * c];
    const [hw, hd] = [p.w / 2 - 0.3, p.d / 2 - 0.3];
    o.plot.quad(pt(-hw, hd), pt(hw, hd), pt(hw, -hd), pt(-hw, -hd), C.plot);
    const strips: readonly (readonly [number, number, number, number])[] = [[-hw, hw, -hd, -hd + EDGE], [-hw, hw, hd - EDGE, hd], [-hw, -hw + EDGE, -hd, hd], [hw - EDGE, hw, -hd, hd]];
    for (const [u0, u1, v0, v1] of strips) o.line.quad(pt(u0, v1), pt(u1, v1), pt(u1, v0), pt(u0, v0), C.edge);
  }
};
/** Laguna qirg'og'i: shahar yeridan suvga qiya qum (burchaklari yumaloq) va "burun" atrofi. */
const lagoonShore = (o: Out): void => {
  const { x0, z0, x1, z1, r } = LAGOON;
  const b = o.sand;
  const slope = (p: P2, q: P2, n: P2): void => b.quad([p[0], 0, p[1]], [q[0], 0, q[1]], [q[0] + n[0] * LAGOON.shore, DEEP, q[1] + n[1] * LAGOON.shore], [p[0] + n[0] * LAGOON.shore, DEEP, p[1] + n[1] * LAGOON.shore], C.wet);
  const [, cz0, cx1, cz1] = LAGOON_CAPES[0] ?? [0, 0, 0, 0];
  // To'g'ri qirg'oqlar (burun joyida uzilib).
  slope([x0 + r, z0], [x1 - r, z0], [0, 1]);
  slope([x1, z0 + r], [x1, z1 - r], [-1, 0]);
  slope([x1 - r, z1], [x0 + r, z1], [0, -1]);
  slope([x0, z1 - r], [x0, cz1], [1, 0]);
  slope([x0, cz0], [x0, z0 + r], [1, 0]);
  slope([cx1, cz1], [cx1, cz0], [1, 0]);
  slope([x0, cz0], [cx1, cz0], [0, -1]);
  slope([cx1, cz1], [x0, cz1], [0, 1]);
  for (const [cx, cz, a0] of [[x0 + r, z0 + r, Math.PI], [x1 - r, z0 + r, -Math.PI / 2], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, Math.PI / 2]] as const) {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [a0 + (i / n) * (Math.PI / 2), a0 + ((i + 1) / n) * (Math.PI / 2)];
      const p: P2 = [cx + Math.cos(t0) * r, cz + Math.sin(t0) * r];
      const q: P2 = [cx + Math.cos(t1) * r, cz + Math.sin(t1) * r];
      const m = (t0 + t1) / 2;
      slope(q, p, [-Math.cos(m), -Math.sin(m)]);
    }
  }
};

/** Laguna suvi: yengil to'lqinli rang (eski ko'l bilan bir xil uslub). */
const waterMesh = (time: { value: number }): Mesh => {
  const [w, d] = [LAGOON.x1 - LAGOON.x0, LAGOON.z1 - LAGOON.z0];
  const g = new PlaneGeometry(w, d, 1, 1).rotateX(-Math.PI / 2);
  const m = new MeshLambertMaterial({ color: '#4fb6e3' });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vW; uniform float uTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      float w = sin(vW.x * 0.05 + sin(vW.y * 0.07 + uTime * 0.4) * 1.6) + sin(vW.y * 0.06 - vW.x * 0.03 - uTime * 0.3);
      diffuseColor.rgb *= 0.96 + 0.04 * w; diffuseColor.rgb += 0.06 * smoothstep(1.5, 1.9, w);
      { vec2 l = palmaLocal(vW); float k = (1.0 - smoothstep(${(TUBE.outer + 1).toFixed(1)}, ${(TUBE.outer + 5).toFixed(1)}, abs(l.x))) * step(${PATH.shoreA - 3}.0, l.y) * step(l.y, ${PATH.glassB + 3}.0);
        diffuseColor.a = 1.0 - 0.55 * k; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.45, 0.8, 0.92), 0.25 * k);
        if (abs(l.x) < ${TUBE.outer.toFixed(2)} && ((l.y > ${PATH.a0.toFixed(1)} && l.y < ${PATH.shoreA.toFixed(1)}) || (l.y > ${PATH.glassB.toFixed(1)} && l.y < ${PATH.b1.toFixed(1)}))) discard; }`);
    s.fragmentShader = s.fragmentShader.replace('varying vec2 vW; uniform float uTime;', `varying vec2 vW; uniform float uTime;
${PALMA_LOCAL}`);
  };
  // 40-qadam: tunnel ustida yarim shaffof (shisha va jonzotlar suv ostida ko'rinadi); shisha suvdan oldin chiziladi.
  m.transparent = true;
  const mesh = new Mesh(g, m);
  mesh.position.set((LAGOON.x0 + LAGOON.x1) / 2, WATER_Y, (LAGOON.z0 + LAGOON.z1) / 2);
  mesh.receiveShadow = true;
  return mesh;
};

export class PalmaGround {
  readonly group = new Group();
  private readonly time = { value: 0 };
  private readonly materials: readonly MeshLambertMaterial[];

  constructor() {
    const out = Object.fromEntries(LAYERS.map((l) => [l, new GeoBuilder()])) as Out;
    lagoonShore(out);
    fronds(out);
    crescent(out);
    trunk(out);
    bridge(out);
    plots(out);
    piers(out);
    // Mahalliy o'qlar ko'zgu aksida — uchburchaklar ikki tomondan ko'rinadi.
    this.materials = LAYERS.map((_, i) => { const m = withTunnelHole(createKitMaterial({ offset: -(i + 1) })); m.side = DoubleSide; return m; });
    this.group.add(waterMesh(this.time));
    LAYERS.forEach((l, i) => {
      const mesh = new Mesh(out[l].build(), this.materials[i]);
      mesh.renderOrder = i - 6;
      mesh.receiveShadow = true;
      this.group.add(mesh);
    });
  }

  private berths: Mesh | null = null;
  /** Faqat rasm uchun (DEV, `__palmaBerths`): yaxta (ko'k) va "Suvda" (sariq) joylari, pristan — yarim shaffof. Saytda chizilmaydi. */
  showBerths(on: boolean): void {
    if (this.berths) { this.group.remove(this.berths); this.berths.geometry.dispose(); (this.berths.material as MeshBasicMaterial).dispose(); this.berths = null; }
    if (!on) return;
    const b = new GeoBuilder();
    const colors = { pier: new Color('#ffffff'), yacht: new Color('#2f7dff'), water: new Color('#ffd23a') } as const;
    for (const berth of PALMA_BERTHS) {
      for (const kind of ['yacht', 'water', 'pier'] as const) {
        const p = rectCorners(berth[kind]).map(([x, z]) => [x, DECK_Y + 0.1, z] as P3);
        b.quad(p[3]!, p[2]!, p[1]!, p[0]!, colors[kind]);
      }
    }
    this.berths = new Mesh(b.build(), new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, side: DoubleSide }));
    this.berths.renderOrder = 5;
    this.group.add(this.berths);
  }

  update(seconds: number): void {
    this.time.value = seconds;
  }

  setShadows(on: boolean): void {
    for (const m of this.group.children) if (m instanceof Mesh) m.receiveShadow = on;
  }

  dispose(): void {
    for (const m of this.group.children) if (m instanceof Mesh) { m.geometry.dispose(); (m.material as MeshLambertMaterial).dispose(); }
    this.group.clear();
  }
}
