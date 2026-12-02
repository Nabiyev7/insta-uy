/** 34-qadam: ko'cha chiroqlari ostidagi iliq yorug'lik doirasi (yer ustidagi "decal") — haqiqiy chiroq manbai o'rniga, kuchsiz telefonda ham yengil.
 *  Faqat tunda ko'rinadi (shaffofligi tun darajasiga bog'liq). */
import { AdditiveBlending, CanvasTexture, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { Item } from '../logic/item.ts';

/** Bir vaqtda shuncha chiroq (yaqindagilari). */
const MAX = 900;
/** Doira radiusi, m; yerdan balandligi (z-fighting bo'lmasin). */
const RADIUS = 6.5;
const LIFT = 0.45;
/** To'liq tunda shaffoflik. */
const STRENGTH = 0.85;
const TEXTURE = 128;

const glowTexture = (): CanvasTexture => {
  const c = document.createElement('canvas');
  c.width = c.height = TEXTURE;
  const g = c.getContext('2d');
  if (g) {
    const r = TEXTURE / 2;
    const grad = g.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255, 196, 120, 1)');
    grad.addColorStop(0.35, 'rgba(255, 170, 90, 0.55)');
    grad.addColorStop(1, 'rgba(255, 150, 70, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, TEXTURE, TEXTURE);
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
};

export class LampPools {
  readonly mesh: InstancedMesh<PlaneGeometry, MeshBasicMaterial>;
  private readonly matrix = new Matrix4();
  /** Doim chiziladigan dog'lar (37-qadam: ko'prik fonarlarining suvdagi aksi). */
  private extra: readonly (readonly [number, number, number])[] = [];

  constructor() {
    const geometry = new PlaneGeometry(RADIUS * 2, RADIUS * 2).rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: AdditiveBlending, opacity: 0, fog: false });
    this.mesh = new InstancedMesh(geometry, material, MAX);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
  }

  /** Ko'rinib turgan chiroqlar (shahar ro'yxatidan). */
  setExtra(points: readonly (readonly [number, number, number])[]): void {
    this.extra = points.slice(0, MAX / 4);
  }

  set(items: readonly Item[]): void {
    let n = 0;
    for (const [x, y, z] of this.extra) {
      this.matrix.makeTranslation(x, y, z);
      this.mesh.setMatrixAt(n++, this.matrix);
    }
    for (const it of items) {
      if ((it.model !== 'street_lamp' && it.model !== 'palma_fonar') || n >= MAX) continue;
      this.matrix.makeTranslation(it.x, it.y + LIFT, it.z);
      this.mesh.setMatrixAt(n++, this.matrix);
    }
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** 0 kun … 1 tun. */
  setNight(night: number): void {
    const k = Math.max(0, (night - 0.3) / 0.7);
    this.mesh.material.opacity = STRENGTH * k;
    this.mesh.visible = k > 0.02 && this.mesh.count > 0;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}
