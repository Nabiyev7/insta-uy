/** 47-qadam: salyut uchqunlari — bitta `Points` to'plami (qo'shiluvchi shader), telefonda ham yengil. Boshida nik joylari (har biri ≤ 600 nuqta),
 *  qolgani — aylanma bufer: raketa izi, shar portlash, oltin tol. Nik doim kameraga qaragan tekislikda (uzoqdan ham o'qiladi). */
import * as THREE from 'three';
import { GOLD, NICK_COLOR, NICK_POINTS, thinPoints, type BurstKind } from '../logic/salute.ts';

/** Kunduzi osmon qorong'ilashuvi (0…1) — SaluteFx yozadi, CityLayer o'qiydi. */
export const saluteSky = { dim: 0 };
/** Sinov/perf uchun: oxirgi kadrdagi tirik uchqunlar va hisob vaqti (ms). */
export const saluteStats = { alive: 0, nicks: 0, ms: 0, shows: 0 };

type Rgb = readonly [number, number, number];
/** Raketa portlash balandligiga shuncha soniyada yetadi. */
export const ROCKET_SECONDS = 0.9;
const NICK_FORM = 0.5;
/** Nik harfi o'lchami: ko'pi bilan shuncha m keng (uzun nik kichrayadi). */
const NICK_WIDTH = 46;
const NICK_PX = 0.24;

const VERTEX = `
attribute float size;
attribute vec3 color;
uniform float uScale;
varying vec3 vC;
void main() {
  if (size <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
  vC = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(size * uScale / -mv.z, size > 1.4 ? 2.6 : 1.4);
  gl_Position = projectionMatrix * mv;
}`;
const FRAGMENT = `
varying vec3 vC;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(vC * a * 1.6, a);
}`;

/** Matn → nuqtalar (kenglik bo'yicha markazda, m). Bir marta hisoblanadi. */
const nickCache = new Map<string, readonly (readonly [number, number])[]>();
export const nickPoints = (text: string): readonly (readonly [number, number])[] => {
  const hit = nickCache.get(text);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  const g = cv.getContext('2d');
  if (!g) return [];
  const font = 'bold 44px system-ui, sans-serif';
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 8;
  cv.width = w;
  cv.height = 60;
  g.font = font;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, w / 2, 32);
  const d = g.getImageData(0, 0, w, 60).data;
  const k = Math.min(NICK_PX, NICK_WIDTH / w);
  const pts: (readonly [number, number])[] = [];
  for (let y = 0; y < 60; y += 2) for (let x = 0; x < w; x += 2) if ((d[(y * w + x) * 4 + 3] ?? 0) > 128) pts.push([(x - w / 2) * k, (30 - y) * k]);
  const out = thinPoints(pts, NICK_POINTS);
  nickCache.set(text, out);
  return out;
};

interface Rocket { x: number; z: number; y0: number; h: number; t: number; kind: BurstKind; color: Rgb; scale: number; onBurst: (kind: BurstKind, x: number, y: number, z: number) => void }
interface NickSlot { key: string; pts: readonly (readonly [number, number])[]; at: number }

export class SaluteSparks {
  readonly points: THREE.Points;
  private readonly geo = new THREE.BufferGeometry();
  private readonly mat: THREE.ShaderMaterial;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly base: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly age: Float32Array;
  private readonly drag: Float32Array;
  private readonly grav: Float32Array;
  private readonly size: Float32Array;
  private readonly nickCap: number;
  private next: number;
  private readonly rockets: Rocket[] = [];
  private readonly slots: (NickSlot | null)[];
  private alive = 0;

  /** `cap` — jami nuqta; `nickSlots` × 600 — nik uchun. */
  readonly cap: number;
  readonly nickSlots: number;
  constructor(cap: number, nickSlots: number) {
    this.cap = cap;
    this.nickSlots = nickSlots;
    this.nickCap = nickSlots * NICK_POINTS;
    this.next = this.nickCap;
    this.pos = new Float32Array(cap * 3);
    this.col = new Float32Array(cap * 3);
    this.base = new Float32Array(cap * 3);
    this.vel = new Float32Array(cap * 3);
    this.life = new Float32Array(cap);
    this.age = new Float32Array(cap);
    this.drag = new Float32Array(cap);
    this.grav = new Float32Array(cap);
    this.size = new Float32Array(cap);
    this.slots = Array.from({ length: nickSlots }, () => null);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.geo.setAttribute('size', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
    this.points.visible = false;
  }

  /** Oddiy uchqunlar uchun bo'sh joy (aylanma). */
  get sparkCap(): number { return this.cap - this.nickCap; }
  get isBusy(): boolean { return this.alive > 0 || this.rockets.length > 0 || this.slots.some(Boolean); }

  private spawn(x: number, y: number, z: number, vx: number, vy: number, vz: number, c: Rgb, life: number, drag: number, grav: number, size: number): void {
    if (this.sparkCap <= 0) return;
    const i = this.next;
    this.next = this.next + 1 >= this.cap ? this.nickCap : this.next + 1;
    const j = i * 3;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
    this.vel[j] = vx; this.vel[j + 1] = vy; this.vel[j + 2] = vz;
    this.base[j] = c[0]; this.base[j + 1] = c[1]; this.base[j + 2] = c[2];
    this.life[i] = life; this.age[i] = 0; this.drag[i] = drag; this.grav[i] = grav; this.size[i] = size;
  }

  /** Raketa: asosdan `h` m ko'tariladi (iz qoldirib), keyin portlaydi. `scale` — uchqun soni ulushi (sifat). */
  launch(x: number, y0: number, z: number, h: number, kind: BurstKind, color: Rgb, scale: number, onBurst: Rocket['onBurst']): void {
    this.rockets.push({ x, z, y0, h, t: 0, kind, color, scale, onBurst });
  }

  private burst(r: Rocket, x: number, y: number, z: number): void {
    const sphere = (n: number, speed: number, jitter: number, flat: number, up: number, c: Rgb, life: number, lifeJ: number, drag: number, grav: number, size: number): void => {
      for (let k = 0; k < n; k++) {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(1 - u * u);
        const s = speed + Math.random() * jitter;
        this.spawn(x, y, z, rr * Math.cos(th) * s, u * s * flat + up, rr * Math.sin(th) * s, c, life + Math.random() * lifeJ, drag, grav, size);
      }
    };
    if (r.kind === 'peony') sphere(Math.round(420 * r.scale), 15, 3, 1, 0, r.color, 1.6, 0.6, 1.4, 9, 1.6);
    else if (r.kind === 'willow') sphere(Math.round(300 * r.scale), 9, 2, 0.6, 3, GOLD, 3.2, 1, 1.9, 4, 1.3);
    else sphere(Math.round(60 * r.scale), 8, 2, 1, 0, NICK_COLOR, 0.8, 0.4, 2, 3, 1.2);
    r.onBurst(r.kind, x, y, z);
  }

  /** Nik joyi: `key` o'zgarsa — yangi nik (markazdan uchib joyiga keladi). `glow` 0…1 — oxirida so'nadi va pastga tushadi. */
  setNick(slot: number, key: string | null, text: string, cx: number, cy: number, cz: number, glow: number, right: THREE.Vector3, now: number, isFresh: boolean): void {
    if (slot >= this.slots.length) return;
    const start = slot * NICK_POINTS;
    if (!key) {
      if (this.slots[slot]) this.size.fill(0, start, start + NICK_POINTS);
      this.slots[slot] = null;
      return;
    }
    let s = this.slots[slot];
    if (!s || s.key !== key) {
      this.size.fill(0, start, start + NICK_POINTS);
      s = { key, pts: nickPoints(text), at: isFresh ? now : now - NICK_FORM * 1000 };
      this.slots[slot] = s;
    }
    const e = 1 - (1 - Math.min(1, (now - s.at) / (NICK_FORM * 1000))) ** 3;
    const fall = (1 - glow) * 10;
    const t = now / 1000;
    for (let k = 0; k < s.pts.length; k++) {
      const [px, py] = s.pts[k]!;
      const i = start + k;
      const j = i * 3;
      this.pos[j] = cx + right.x * px * e;
      this.pos[j + 1] = cy + py * e - fall;
      this.pos[j + 2] = cz + right.z * px * e;
      const tw = (0.82 + 0.18 * Math.sin(t * 2 + k * 0.7)) * glow;
      this.col[j] = NICK_COLOR[0] * tw; this.col[j + 1] = NICK_COLOR[1] * tw; this.col[j + 2] = NICK_COLOR[2] * tw;
      this.size[i] = 1.5;
    }
  }

  /** Kadr: raketalar, uchqunlar fizikasi, rang so'nishi. `pxScale` — ekran balandligi / (2·tan(fov/2)). */
  update(dt: number, pxScale: number): void {
    this.mat.uniforms.uScale!.value = pxScale;
    for (let r = this.rockets.length - 1; r >= 0; r--) {
      const k = this.rockets[r]!;
      k.t += dt;
      const p = Math.min(1, k.t / ROCKET_SECONDS);
      const y = k.y0 + k.h * (1 - (1 - p) ** 2);
      this.spawn(k.x + (Math.random() - 0.5) * 0.3, y, k.z, (Math.random() - 0.5) * 1.5, -4, (Math.random() - 0.5) * 1.5, [1, 0.7, 0.4], 0.45, 1.4, 2, 1.1);
      if (p >= 1) {
        this.burst(k, k.x, y, k.z);
        this.rockets.splice(r, 1);
      }
    }
    let alive = 0;
    for (let i = this.nickCap; i < this.cap; i++) {
      if (this.life[i]! <= 0) continue;
      const a = (this.age[i] = this.age[i]! + dt);
      const f = a / this.life[i]!;
      if (f >= 1) { this.life[i] = 0; this.size[i] = 0; continue; }
      alive += 1;
      const j = i * 3;
      const dmp = Math.exp(-this.drag[i]! * dt);
      this.vel[j] = this.vel[j]! * dmp;
      this.vel[j + 1] = this.vel[j + 1]! * dmp - this.grav[i]! * dt;
      this.vel[j + 2] = this.vel[j + 2]! * dmp;
      this.pos[j] = this.pos[j]! + this.vel[j]! * dt;
      this.pos[j + 1] = this.pos[j + 1]! + this.vel[j + 1]! * dt;
      this.pos[j + 2] = this.pos[j + 2]! + this.vel[j + 2]! * dt;
      const fade = (f < 0.7 ? 1 : 1 - (f - 0.7) / 0.3) * (0.75 + 0.25 * Math.sin(a * 40 + i));
      this.col[j] = this.base[j]! * fade; this.col[j + 1] = this.base[j + 1]! * fade; this.col[j + 2] = this.base[j + 2]! * fade;
    }
    this.alive = alive;
    const nicks = this.slots.filter(Boolean).length;
    this.points.visible = this.isBusy;
    saluteStats.alive = alive;
    saluteStats.nicks = nicks;
    if (!this.points.visible) return;
    this.geo.attributes.position!.needsUpdate = true;
    this.geo.attributes.color!.needsUpdate = true;
    this.geo.attributes.size!.needsUpdate = true;
  }

  dispose(): void {
    this.geo.dispose();
    this.mat.dispose();
  }
}
