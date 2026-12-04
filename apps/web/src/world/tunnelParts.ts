/** 40-qadam: shisha tunnel geometriyasi (protsedural): rampa yo'li, yo'laklar, devor va parapet, qirg'oq yuzalari, shisha,
 *  suv osti hajmi ("akvarium"), qum, suv o'tlari va jonzotlar shakli. Halqalar, ayvon va marjonlar — palma-kit (Blender). */
import {
  BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, LatheGeometry, MeshBasicMaterial, MeshLambertMaterial, Vector2, Vector3,
  type Material,
} from 'three';
import { palmaToWorld } from '../../../../packages/shared/src/index.ts';
import { WATER_Y } from '../logic/palmaLayout.ts';
import { AQUA, PATH, TUBE, floorAt, sandAt } from '../logic/tunnel.ts';
import { GeoBuilder } from './groundParts.ts';
import { PALMA_LOCAL } from './palmaGround.ts';

type P3 = readonly [number, number, number];
const W = (lx: number, ly: number, y: number): P3 => { const [x, z] = palmaToWorld(lx, ly); return [x, y, z]; };
const C = {
  asphalt: new Color('#5b6068'), walk: new Color('#e9e2d2'), curb: new Color('#cfc6b3'), line: new Color('#f7f5ee'), wall: new Color('#ece2cc'),
  gold: new Color('#d9a93a'), sand: new Color('#e3d6a6'), plinth: new Color('#d8ccb0'),
};
const STEP = 2;
const lys = (from: number, to: number, step = STEP): number[] => {
  const n = Math.max(1, Math.ceil((to - from) / step));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};
const pairs = <T,>(list: readonly T[]): (readonly [T, T])[] => list.slice(1).map((b, i) => [list[i]!, b] as const);

/** Yo'l bo'ylab tasma: lx0..lx1, balandlik yo'ldan `lift` yuqori. */
const strip = (b: GeoBuilder, lx0: number, lx1: number, lift: number, color: Color, from: number = PATH.a0, to: number = PATH.b1): void => {
  for (const [a, c] of pairs(lys(from, to))) b.quad(W(lx0, a, floorAt(a) + lift), W(lx1, a, floorAt(a) + lift), W(lx1, c, floorAt(c) + lift), W(lx0, c, floorAt(c) + lift), color);
};
/** Tik devor (lx o'zgarmas): pastdan `bottom(ly)` dan tepaga `top(ly)` gacha. */
const wall = (b: GeoBuilder, lx: number, from: number, to: number, bottom: (ly: number) => number, top: (ly: number) => number, color: Color): void => {
  for (const [a, c] of pairs(lys(from, to))) b.quad(W(lx, a, bottom(a)), W(lx, c, bottom(c)), W(lx, c, top(c)), W(lx, a, top(a)), color);
};
const DASH = 3;
const DASH_EVERY = 6;
/** Yo'l o'rtasidagi uzuq chiziq — yo'l sirtiga yopishgan (rampada ham). */
const dashes = (b: GeoBuilder): void => {
  for (let ly = PATH.a0 + 1; ly + DASH < PATH.b1; ly += DASH_EVERY) strip(b, -0.08, 0.08, 0.03, C.line, ly, ly + DASH);
};
/** Qirg'oqdagi yuz: suv ostidagi tunnel yoyi (markazi yo'lda) va ayvon yoyi (parapet ustida) orasidagi halqa. */
const headwall = (b: GeoBuilder, ly: number): void => {
  const n = 14;
  const [fy, ry] = [floorAt(ly), TUBE.canopyY];
  const inner = (k: number): P3 => { const a = (Math.PI * k) / n; return W(Math.cos(a) * TUBE.r, ly, fy + Math.sin(a) * TUBE.r); };
  const outer = (k: number): P3 => { const a = (Math.PI * k) / n; return W(Math.cos(a) * (TUBE.canopyR + 0.5), ly, ry + Math.sin(a) * (TUBE.canopyR + 0.5)); };
  for (let k = 0; k < n; k++) b.quad(inner(k), inner(k + 1), outer(k + 1), outer(k), C.wall);
};

/** Doim ko'rinadigan qism: yo'l, yo'laklar, chiziq, rampa devorlari, parapet (oltin hoshiya), qirg'oq yuzalari. */
export const shellGeometry = (): BufferGeometry => {
  const b = new GeoBuilder();
  strip(b, -TUBE.road, TUBE.road, 0.01, C.asphalt);
  dashes(b);
  for (const s of [-1, 1]) {
    const [r0, r1] = [s * TUBE.road, s * TUBE.r];
    strip(b, Math.min(r0, r1), Math.max(r0, r1), 0.16, C.walk);
    wall(b, r0, PATH.a0, PATH.b1, (ly) => floorAt(ly), (ly) => floorAt(ly) + 0.16, C.curb);
    // Rampalar: krem devor yo'ldan yergacha, ustida parapet (ichki tomonida oltin hoshiya).
    for (const [from, to] of [[PATH.a0, PATH.shoreA], [PATH.glassB, PATH.b1]] as const) {
      wall(b, s * TUBE.r, from, to, (ly) => floorAt(ly) + 0.16, () => TUBE.parapet - 0.16, C.wall);
      wall(b, s * TUBE.r, from, to, () => TUBE.parapet - 0.16, () => TUBE.parapet, C.gold);
      // Tashqi yuz pastdan: yarim oy tomonda rampa lagunada boshlanadi (devor suvdan chiqib turadi).
      wall(b, s * TUBE.outer, from, to, (ly) => Math.min(0, floorAt(ly) - 0.5), () => TUBE.parapet, C.wall);
      for (const [a, c] of pairs(lys(from, to))) b.quad(W(s * TUBE.r, a, TUBE.parapet), W(s * TUBE.outer, a, TUBE.parapet), W(s * TUBE.outer, c, TUBE.parapet), W(s * TUBE.r, c, TUBE.parapet), C.wall);
    }
  }
  headwall(b, PATH.shoreA);
  headwall(b, PATH.glassB);
  return b.build();
};

/** Faqat yaqinda: qum tagi va tunnel poydevori. */
export const innerGeometry = (): BufferGeometry => {
  const b = new GeoBuilder();
  const xs = lys(-AQUA.half, AQUA.half, 6);
  for (const [a, c] of pairs(lys(AQUA.from, AQUA.to, 3))) {
    for (const [x0, x1] of pairs(xs)) b.quad(W(x0, a, sandAt(x0, a)), W(x1, a, sandAt(x1, a)), W(x1, c, sandAt(x1, c)), W(x0, c, sandAt(x0, c)), C.sand);
  }
  for (const s of [-1, 1]) wall(b, s * TUBE.r, AQUA.from, AQUA.to, (ly) => sandAt(s * TUBE.r, ly) - 0.3, (ly) => floorAt(ly) + 0.16, C.plinth);
  return b.build();
};

/** Shisha: suv ostida — yo'ldan yarim silindr (r 6,5); rampalarda — parapet ustidagi ayvon (r 7). */
export const glassGeometry = (): BufferGeometry => {
  const pos: number[] = [];
  const n = 14;
  const add = (from: number, to: number, center: (ly: number) => number, r: number): void => {
    for (const [a, c] of pairs(lys(from, to))) {
      for (let k = 0; k < n; k++) {
        const [t0, t1] = [(Math.PI * k) / n, (Math.PI * (k + 1)) / n];
        const p = (t: number, ly: number): P3 => W(Math.cos(t) * r, ly, center(ly) + Math.sin(t) * r);
        for (const q of [p(t0, a), p(t1, a), p(t1, c), p(t0, a), p(t1, c), p(t0, c)]) pos.push(...q);
      }
    }
  };
  add(PATH.a0 + 4, PATH.shoreA, () => TUBE.canopyY, TUBE.canopyR);
  add(PATH.shoreA, PATH.glassB, (ly) => floorAt(ly) + 0.16, TUBE.r);
  add(PATH.glassB, PATH.b1 - 1.5, () => TUBE.canopyY, TUBE.canopyR);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

/** Suv osti hajmi: faqat ichkariga qaragan yuzalar (tunnel ichidan — suv; tepadan — ko'rinmaydi). Rang balandlik bo'yicha. */
export const WATER_TOP = new Color('#4fa8d4');
export const WATER_DEEP = new Color('#123f6e');
export const aquaGeometry = (): BufferGeometry => {
  const pos: number[] = [];
  const col: number[] = [];
  const [y0, y1] = [sandAt(AQUA.half, (AQUA.from + AQUA.to) / 2) - 2, WATER_Y - 0.05];
  const shade = (y: number): Color => WATER_DEEP.clone().lerp(WATER_TOP, (y - y0) / (y1 - y0));
  const corners = [[-AQUA.half, AQUA.from], [AQUA.half, AQUA.from], [AQUA.half, AQUA.to], [-AQUA.half, AQUA.to]] as const;
  const mid = new Vector3(...W(0, (AQUA.from + AQUA.to) / 2, (y0 + y1) / 2));
  const face = (pts: readonly P3[]): void => {
    const [a, b, c] = pts.map((p) => new Vector3(...p)) as [Vector3, Vector3, Vector3];
    const normal = b.clone().sub(a).cross(c.clone().sub(a));
    const toMid = mid.clone().sub(a);
    const order = normal.dot(toMid) > 0 ? pts : [...pts].reverse();
    for (const i of [0, 1, 2, 0, 2, 3]) { const p = order[i]!; pos.push(...p); const s = shade(p[1]); col.push(s.r, s.g, s.b); }
  };
  // Uchlarida (qirg'oqlarda) tunnel uchun teshik: ichkaridan rampa va chiqish ko'rinsin.
  const sides = [-1, 1].map((s) => [s * AQUA.half, s * TUBE.outer] as const);
  for (let i = 0; i < 4; i++) {
    const [p, q] = [corners[i]!, corners[(i + 1) % 4]!];
    const isEnd = p[1] === q[1];
    const spans = isEnd ? sides.map(([a, b]) => [[a, p[1]], [b, p[1]]] as const) : [[p, q] as const];
    for (const [u, v] of spans) face([W(u[0], u[1], y0), W(v[0], v[1], y0), W(v[0], v[1], y1), W(u[0], u[1], y1)]);
  }
  face(corners.map(([x, y]) => W(x, y, y1)));
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  return g;
};

/** Suv o'ti bargi: tor, balandligi 2,6 m (tebranish shaderda — yuqorisi ko'proq). */
export const WEED_H = 2.6;
export const weedGeometry = (): BufferGeometry => {
  const pos: number[] = [];
  const seg = 4;
  for (const turn of [0, Math.PI / 2]) {
    const [cx, cz] = [Math.cos(turn) * 0.18, Math.sin(turn) * 0.18];
    for (let i = 0; i < seg; i++) {
      const [y0, y1] = [(WEED_H * i) / seg, (WEED_H * (i + 1)) / seg];
      const [w0, w1] = [1 - i / seg, 1 - (i + 1) / seg * 0.9];
      pos.push(-cx * w0, y0, -cz * w0, cx * w0, y0, cz * w0, cx * w1, y1, cz * w1, -cx * w0, y0, -cz * w0, cx * w1, y1, cz * w1, -cx * w1, y1, -cz * w1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
};

/** Baliq (oldi +z): romb tana va dum; 0,55 m. */
export const fishGeometry = (): BufferGeometry => {
  const v = [0, 0, 0.3, 0, 0.11, 0, 0, 0, -0.18, 0, -0.1, 0, -0.035, 0, 0, 0.035, 0, 0, 0, 0.1, -0.33, 0, -0.1, -0.33];
  const idx = [0, 1, 4, 0, 5, 1, 1, 2, 4, 5, 2, 1, 0, 4, 3, 0, 3, 5, 3, 4, 2, 3, 2, 5, 2, 6, 7, 2, 7, 6];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Manta (oldi +z): keng qanot, dum; qanot qoqishi shaderda (|x| ga qarab). */
export const mantaGeometry = (): BufferGeometry => {
  const v = [0, 0.15, 1.5, 2.3, 0, -0.2, 0, 0.12, -1.2, -2.3, 0, -0.2, 0, -0.05, 0.6, 0.1, 0, -3.2, -0.1, 0, -3.2, 0, -0.08, -1.0];
  const idx = [0, 1, 2, 0, 2, 3, 4, 1, 0, 4, 0, 3, 2, 1, 7, 2, 7, 3, 2, 5, 6, 7, 1, 4, 7, 4, 3];
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Kit (oldi +z): aylanma tana (14 m) va dum suzgichi. */
export const whaleGeometry = (): BufferGeometry => {
  const profile = [[0, -7], [0.6, -6.2], [1.1, -4.5], [1.7, -1.5], [1.9, 1.5], [1.6, 4.5], [0.9, 6.3], [0, 7]].map(([r, y]) => new Vector2(r, y));
  const body = new LatheGeometry(profile, 9).rotateX(Math.PI / 2).toNonIndexed();
  const tail = [0, 0, -6.4, 2.4, 0.2, -8.2, 0.8, 0, -7.0, 0, 0, -6.4, -0.8, 0, -7.0, -2.4, 0.2, -8.2];
  const pos = [...(body.getAttribute('position').array as Float32Array), ...tail];
  body.dispose();
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.computeVertexNormals();
  return g;
};

// ---------- Materiallar ----------
export interface TunnelUniforms { readonly uTime: { value: number }; readonly uCaust: { value: number }; readonly uNight: { value: number } }
/** Suv yuzasidan tushgan to'lqinsimon nur dog'lari (aylanuvchi naqsh, keskin emas): faqat suv osti qismida. */
const CAUSTIC = `
float tCaustic(vec2 p, float t) {
  vec2 q = p * 0.32;
  float a = sin(q.x * 1.7 + sin(q.y * 1.3 + t * 0.9) * 1.6 + t * 0.6);
  float b = sin(q.y * 1.9 + sin(q.x * 1.1 - t * 0.7) * 1.8 - t * 0.5);
  return pow(1.0 - clamp(abs(a + b) * 0.5, 0.0, 1.0), 3.0);
}`;
export const causticMaterial = (u: TunnelUniforms): MeshLambertMaterial => {
  const m = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTW = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vTW; uniform float uTime; uniform float uCaust; uniform float uNight;\n${PALMA_LOCAL}\n${CAUSTIC}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 l = palmaLocal(vTW.xz);
        float wet = step(${(PATH.shoreA + 0.3).toFixed(1)}, l.y) * step(l.y, ${(PATH.glassB - 0.3).toFixed(1)});
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.88, 1.0), wet * 0.7);
        diffuseColor.rgb += vec3(0.85, 0.95, 1.0) * tCaustic(vTW.xz, uTime) * 0.18 * uCaust * wet * (1.0 - 0.8 * uNight); }`);
  };
  m.customProgramCacheKey = () => 'tunnel-caustic';
  return m;
};
/** Shisha: yengil (Lambert), yarim shaffof, ikki tomondan. */
export const glassMaterial = (): MeshLambertMaterial => new MeshLambertMaterial({
  color: new Color('#d6f2ff'), emissive: new Color('#1d4f66'), transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide,
});
export const aquaMaterial = (): MeshBasicMaterial => new MeshBasicMaterial({ vertexColors: true });
/** Suv o'ti: sekin tebranadi (yuqorisi ko'proq); kuchsiz telefonda uTime to'xtaydi. */
export const weedMaterial = (u: TunnelUniforms): MeshLambertMaterial => {
  const m = new MeshLambertMaterial({ color: new Color('#3f9a6a'), side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z * 0.4;
      float k = pow(position.y / ${WEED_H.toFixed(1)}, 2.0);
      transformed.x += sin(uTime * 1.1 + ph) * 0.35 * k; transformed.z += cos(uTime * 0.8 + ph) * 0.25 * k;`);
  };
  m.customProgramCacheKey = () => 'tunnel-weed';
  return m;
};
/** Manta qanot qoqadi. */
export const mantaMaterial = (u: TunnelUniforms): MeshLambertMaterial => {
  const m = new MeshLambertMaterial({ color: new Color('#34506a'), side: DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += sin(uTime * 2.2 - abs(position.x) * 0.6) * 0.32 * abs(position.x);');
  };
  m.customProgramCacheKey = () => 'tunnel-manta';
  return m;
};
export const plainMaterial = (hex: string): MeshLambertMaterial => new MeshLambertMaterial({ color: new Color(hex), side: DoubleSide });
export const disposeAll = (items: readonly { readonly geometry?: BufferGeometry; readonly material?: Material | Material[] }[]): void => {
  for (const o of items) {
    o.geometry?.dispose();
    for (const m of [o.material ?? []].flat()) m.dispose();
  }
};
