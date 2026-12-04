/** Katta xarita: shahar bir marta chiziladi, ustiga nomlar va o'yinchilar qo'yiladi. */
import { MINORA } from '../logic/minora.ts';
import {
  CENTER_BOXES, CITY_HALF, CIVIC, CRESCENT_SEGMENTS, FRONDS, HILL, LAGOON, LAGOON_CAPES, MAIN_Y, PALMA, RIVER, SITES, TRUNK_BOT, TRUNK_TOP, T_Y, B_Y, WORLD_MAX, ZONES, civicRect, palmaToWorld, rotatedSize, type ZoneId,
} from '../../../../packages/shared/src/index.ts';
import { here, remotes } from '../app/runtime.ts';
import { getApp } from '../app/store.ts';
import { ICONS, type IconName } from './icons.tsx';
import { PATH, TUBE } from '../logic/tunnel.ts';

export const MAP_SIZE = 1100;
/** 37-qadam: xarita janubi-sharqda Palma orol bilan kengaygan. */
const LO = -CITY_HALF - 50;
const SPAN = WORLD_MAX + 20 - LO;
export const toMap = (v: number): number => ((v - LO) / SPAN) * MAP_SIZE;
export const fromMap = (v: number): number => (v / MAP_SIZE) * SPAN + LO;

/** Laguna va orol (barglar, tana, toj, yarim oy, ko'prik). */
const drawPalma = (g: CanvasRenderingContext2D, k: number): void => {
  const { x0, z0, x1, z1, r } = LAGOON;
  g.fillStyle = '#6dbfe6';
  g.beginPath();
  g.roundRect(toMap(x0), toMap(z0), (x1 - x0) * k, (z1 - z0) * k, r * k);
  g.fill();
  g.fillStyle = '#d7edbf';
  for (const [a, b, c, d] of LAGOON_CAPES) g.fillRect(toMap(Math.max(a, x0)), toMap(b), (c - Math.max(a, x0)) * k, (d - b) * k);
  const P = (lx: number, ly: number): readonly [number, number] => { const [x, z] = palmaToWorld(lx, ly); return [toMap(x), toMap(z)]; };
  const line = (a: readonly [number, number], b: readonly [number, number], w: number, color: string, cap: CanvasLineCap = 'round'): void => {
    g.strokeStyle = color; g.lineWidth = w * k; g.lineCap = cap;
    g.beginPath(); g.moveTo(...P(...a)); g.lineTo(...P(...b)); g.stroke();
  };
  for (const [color, inset] of [['#f1dea8', 0], ['#9ccf73', PALMA.beach * 2]] as const) {
    for (const f of FRONDS) line(f.base, f.tip, f.hw * 2 - inset, color);
    line([0, B_Y], [0, T_Y], PALMA.spineW - inset, color, 'butt');
    for (const [a0, a1] of CRESCENT_SEGMENTS) {
      g.strokeStyle = color; g.lineWidth = (PALMA.cresW - inset) * k; g.lineCap = 'round';
      g.beginPath();
      for (let a = a0; a <= a1; a += 2) { const t = (a * Math.PI) / 180; const [x, y] = P(Math.cos(t) * PALMA.rc, Math.sin(t) * PALMA.rc); if (a === a0) g.moveTo(x, y); else g.lineTo(x, y); }
      g.stroke();
    }
  }
  line([0, TRUNK_BOT], [0, TRUNK_TOP], PALMA.trunkW, '#efe6d4', 'butt');
  line([0, MAIN_Y - 10], [0, TRUNK_BOT], PALMA.bridgeW, '#efe6d4', 'butt');
  line([0, MAIN_Y - 10], [0, TRUNK_TOP], 8, '#8b8f97', 'butt');
  // 40-qadam: shisha suv osti tunneli (o'rta barg uchidan yarim oyga).
  line([0, PATH.a0], [0, PATH.b1], TUBE.outer * 2, '#bfe9f5', 'butt');
  line([0, PATH.a0], [0, PATH.b1], 3, '#d9a93a', 'butt');
  g.lineCap = 'butt';
};

const TIER_COLORS = ['#e08a6d', '#e08a6d', '#de7c5e', '#d9604a', '#b5562f', '#b5452f', '#a2394a', '#8f3fa0', '#7a35b0', '#d39b1f', '#f0b90b'];
const ZONE_COLORS: readonly (readonly [ZoneId, string])[] = [['bulvar', '#7fc25a'], ['bulvarKichik', '#7fc25a'], ['mamuriy', '#f7c6bd'], ['biznes', '#bcd6f2'], ['savdo', '#e4c8ee'], ['dam', '#93d06f']];
let cache: { key: unknown; canvas: HTMLCanvasElement } | null = null;

const paint = (): HTMLCanvasElement => {
  const s = getApp();
  if (cache && cache.key === s.houses) return cache.canvas;
  const c = document.createElement('canvas');
  c.width = c.height = MAP_SIZE;
  const g = c.getContext('2d');
  if (!g || !s.plan) return c;
  const k = MAP_SIZE / SPAN;
  const rect = (x: number, z: number, w: number, d: number): void => g.fillRect(toMap(x - w / 2), toMap(z - d / 2), w * k, d * k);
  g.fillStyle = '#a5d283';
  g.fillRect(0, 0, MAP_SIZE, MAP_SIZE);
  const box = ([x0, z0, x1, z1]: readonly [number, number, number, number]): void => g.fillRect(toMap(x0), toMap(z0), (x1 - x0) * k, (z1 - z0) * k);
  const disc = (x: number, z: number, r: number): void => { g.beginPath(); g.arc(toMap(x), toMap(z), r * k, 0, Math.PI * 2); g.fill(); };
  const open = new Set(s.boot?.districts.filter((d) => d.open).map((d) => d.id));
  for (const d of s.plan.districts) {
    g.fillStyle = open.has(d.id) ? '#d7edbf' : '#c3dfa8';
    d.rects.forEach(box);
  }
  const hill = g.createRadialGradient(toMap(HILL.x), toMap(HILL.z), 4, toMap(HILL.x), toMap(HILL.z), HILL.sigma * 1.65 * k);
  hill.addColorStop(0, 'rgba(120,100,60,0.45)');
  hill.addColorStop(1, 'rgba(120,100,60,0)');
  g.fillStyle = hill;
  box(ZONES.tepalik.rect);
  for (const [id, color] of ZONE_COLORS) { g.fillStyle = color; box(ZONES[id].rect); }
  g.fillStyle = '#f6d67a';
  [...Object.values(SITES), ...CENTER_BOXES].forEach(box);
  g.strokeStyle = '#b9dfa0';
  g.lineWidth = RIVER.half * 2 * k;
  g.beginPath();
  RIVER.points.forEach(([x, z], i) => { if (i) g.lineTo(toMap(x), toMap(z)); else g.moveTo(toMap(x), toMap(z)); });
  g.stroke();
  // 35-qadam: markaz — minora majmuasi: sohil yo'lagi, ko'l, orolcha va minora.
  g.fillStyle = '#efe6d2';
  disc(0, 0, MINORA.walkR);
  g.fillStyle = '#4f8fc9';
  disc(0, 0, MINORA.lakeR);
  g.fillStyle = '#d8c9a4';
  disc(0, 0, MINORA.islandR);
  for (const [w, d] of [[MINORA.bridgeTo * 2, MINORA.bridgeHalf * 2], [MINORA.bridgeHalf * 2, MINORA.bridgeTo * 2]] as const) rect(0, 0, w, d);
  g.fillStyle = '#1d3d6e';
  disc(0, 0, MINORA.towerR);
  for (const r of s.plan.roads) {
    g.save();
    g.translate(toMap(r.x), toMap(r.z));
    g.rotate(r.angle ?? 0);
    g.fillStyle = r.kind === 'kocha' ? '#ffffff' : '#8b8f97';
    g.fillRect((-r.w / 2) * k, (-r.d / 2) * k, r.w * k, r.d * k);
    g.restore();
  }
  drawPalma(g, k);
  for (const p of s.plan.plots) {
    const h = s.houses.get(p.id);
    if (!h || p.type === 'kvartira') continue;
    const [w, d] = rotatedSize(p.w, p.d, p.rot);
    g.fillStyle = TIER_COLORS[h.tier] ?? '#a9763f';
    rect(p.x, p.z, w * 0.75, d * 0.6);
  }
  g.fillStyle = '#6f7f8f';
  for (const b of s.plan.buildings) rect(b.x, b.z, 44, 16);
  g.fillStyle = '#14545f';
  for (const q of s.plan.commerce) if (q.type !== 'bilbord') rect(q.x, q.z, q.w * 0.7, q.d * 0.7);
  g.fillStyle = '#b5483a';
  for (const q of CIVIC) { const r = civicRect(q); rect(r.x, r.z, r.hx * 2, r.hz * 2); }
  g.fillStyle = '#2f9fb5';
  g.beginPath();
  g.arc(toMap(0), toMap(0), 6, 0, Math.PI * 2);
  g.fill();
  cache = { key: s.houses, canvas: c };
  return c;
};

const arrow = (g: CanvasRenderingContext2D, x: number, y: number, angle: number, size: number): void => {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0, -size);
  g.lineTo(size * 0.7, size * 0.8);
  g.lineTo(0, size * 0.4);
  g.lineTo(-size * 0.7, size * 0.8);
  g.closePath();
  g.fillStyle = '#c23b22';
  g.strokeStyle = '#fff';
  g.lineWidth = 3;
  g.stroke();
  g.fill();
  g.restore();
};

/** Xaritadagi belgi (markazi x, y). */
const icon = (g: CanvasRenderingContext2D, name: IconName, x: number, y: number, size: number, color: string): void => {
  g.save();
  g.translate(x - size / 2, y - size / 2);
  g.scale(size / 24, size / 24);
  g.lineCap = g.lineJoin = 'round';
  const path = new Path2D(ICONS[name]);
  for (const [width, stroke] of [[6, 'rgba(255,252,244,0.95)'], [2.6, color]] as const) {
    g.lineWidth = width;
    g.strokeStyle = stroke;
    g.stroke(path);
  }
  g.restore();
};

export const drawBigMap = (canvas: HTMLCanvasElement): void => {
  const g = canvas.getContext('2d');
  if (!g) return;
  g.drawImage(paint(), 0, 0);
  const s = getApp();
  g.font = '600 25px "Unbounded Variable", system-ui';
  g.textAlign = 'center';
  for (const d of s.boot?.districts ?? []) {
    const at = s.plan?.districts.find((x) => x.id === d.id)?.label;
    if (!at) continue;
    const name = (s.lang === 'uz' ? d.name_uz : d.name_ru).replace(/ mahallasi|Махалля /, '');
    const x = toMap(at[0]);
    const y = toMap(at[1]);
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(255,252,244,0.9)';
    g.strokeText(name, x, y);
    g.fillStyle = d.open ? '#1d5a63' : '#7a5a3a';
    g.fillText(name, x, y);
    if (!d.open) icon(g, 'lock', x, y - 40, 30, '#7a5a3a');
  }
  for (const p of s.profile?.plots ?? []) {
    const plot = s.plotById.get(p.plot);
    if (plot) icon(g, 'home', toMap(plot.x), toMap(plot.z), 44, '#d9604a');
  }
  g.fillStyle = '#1f4fd0';
  for (const r of remotes.values()) {
    g.beginPath();
    g.arc(toMap(r.x), toMap(r.z), 5, 0, Math.PI * 2);
    g.fill();
  }
  const at = here();
  arrow(g, toMap(at.x), toMap(at.z), Math.PI - at.yaw, 22);
};
