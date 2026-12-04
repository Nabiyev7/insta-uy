/** 40-qadam: Palma orol suv osti shisha tunneli — rampa (krem devor, oltin parapet, shisha ayvon), shisha yarim silindr,
 *  suv osti: qum, suv o'tlari (tebranadi), 4 baliq to'dasi, manta (vaqti-vaqti bilan), uzoqda kit, nur dog'lari.
 *  LED yo'q; tunda ichkari to'q ko'k. Ichki qism va jonzotlar faqat yaqinda (≈ 250 m); uzoqda faqat shisha (halqalar — palma-kit).
 *  Kuchsiz telefonda baliqlar ≤ 40, suv o'tlari harakatsiz, nur dog'lari o'chiq. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Color, Group, InstancedMesh, Matrix4, Mesh, Object3D, type Material } from 'three';
import { palmaToWorld, worldToPalma } from '../../../../packages/shared/src/index.ts';
import { useApp } from '../app/store.ts';
import {
  AQUA, FISH_KEEP, FISH_PER_SCHOOL, INNER_RANGE, PATH, SCHOOLS, mantaAt, sandAt, schoolAt, whaleAt,
} from '../logic/tunnel.ts';
import { kitUniforms } from './kit.ts';
import {
  aquaGeometry, aquaMaterial, causticMaterial, disposeAll, fishGeometry, glassGeometry, glassMaterial, innerGeometry, mantaGeometry, mantaMaterial,
  plainMaterial, shellGeometry, weedGeometry, weedMaterial, whaleGeometry, type TunnelUniforms,
} from './tunnelParts.ts';

/** Lokal tekshiruv (faqat `npm run dev`, `window.__tunnel`): tezlikni solishtirish uchun tunnelni yashirish, vaqtni qo'lda berish. */
export const tunnelDebug = { isHidden: false, time: null as number | null };
const WEEDS = 70;
const FISH_COLORS = ['#ffd45a', '#9fc4ff', '#ff9a5a', '#7fe8d8'] as const;
const NIGHT_DARK = 0.8;
const LIFE_ABOVE = 3;
const LIFE_RANGE = 60;

interface Parts {
  readonly root: Group;
  readonly inner: Group;
  /** Jonzotlar va suv o'tlari: faqat tunnel/rampa ichida yoki juda yaqinda (tepadan ular deyarli ko'rinmaydi). */
  readonly life: Group;
  readonly fish: InstancedMesh;
  readonly manta: Mesh;
  readonly whale: Mesh;
  readonly aqua: Material & { color: Color };
  readonly u: TunnelUniforms;
}

const yawAlong = (dir: number): number => { const [x0, z0] = palmaToWorld(0, 0); const [x1, z1] = palmaToWorld(0, dir); return Math.atan2(x1 - x0, z1 - z0); };
const place = (o: Object3D, lx: number, y: number, ly: number, yaw: number): void => {
  const [x, z] = palmaToWorld(lx, ly);
  o.position.set(x, y, z);
  o.rotation.set(0, yaw, 0);
};
/** Har baliqning to'dadagi doimiy o'rni (deterministik). */
const offset = (j: number): readonly [number, number, number] => [Math.sin(j * 12.9898) * 2.2, Math.sin(j * 4.1414) * 1.1, Math.sin(j * 7.233) * 3.2];

const buildWeeds = (u: TunnelUniforms): InstancedMesh => {
  const mesh = new InstancedMesh(weedGeometry(), weedMaterial(u), WEEDS);
  const o = new Object3D();
  for (let i = 0; i < WEEDS; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const lx = side * (FISH_KEEP + 0.5 + ((i * 5.37) % (AQUA.half - 14)));
    const ly = AQUA.from + 3 + ((i * 11.3) % (AQUA.to - AQUA.from - 6));
    const s = 0.7 + ((i * 3.7) % 6) / 10;
    place(o, lx, sandAt(lx, ly), ly, i * 0.9);
    o.scale.set(s, s, s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  return mesh;
};

const build = (fishCount: number): Parts => {
  const u: TunnelUniforms = { uTime: { value: 0 }, uCaust: { value: 1 }, uNight: kitUniforms.uNight };
  const root = new Group();
  root.name = 'tunnel';
  const inner = new Group();
  // Yo'l/devor va qum — bitta material (holat almashmaydi).
  const caustic = causticMaterial(u);
  const shell = new Mesh(shellGeometry(), caustic);
  shell.receiveShadow = true;
  const glass = new Mesh(glassGeometry(), glassMaterial());
  // Shisha suvdan oldin chiziladi (suv tepadan yarim shaffof).
  glass.renderOrder = -1;
  const aqua = aquaMaterial();
  const water = new Mesh(aquaGeometry(), aqua);
  const sand = new Mesh(innerGeometry(), caustic);
  const fish = new InstancedMesh(fishGeometry(), plainMaterial('#ffffff'), fishCount);
  for (let i = 0; i < fishCount; i++) fish.setColorAt(i, new Color(FISH_COLORS[i % SCHOOLS]!));
  const manta = new Mesh(mantaGeometry(), mantaMaterial(u));
  const whale = new Mesh(whaleGeometry(), plainMaterial('#3d5a73'));
  for (const m of [fish, manta, whale]) m.frustumCulled = false;
  const life = new Group();
  life.add(buildWeeds(u), fish, manta, whale);
  inner.add(water, sand, life);
  root.add(shell, glass, inner);
  return { root, inner, life, fish, manta, whale, aqua: aqua as Material & { color: Color }, u };
};

/** Kamera tunnel o'qidan (kesma) qancha uzoqda. */
const distanceToTunnel = (x: number, z: number): number => {
  const [lx, ly] = worldToPalma(x, z);
  const dy = ly < PATH.a0 ? PATH.a0 - ly : ly > PATH.b1 ? ly - PATH.b1 : 0;
  return Math.hypot(lx, dy);
};

const m4 = new Matrix4();
/** Baliqlar sekin suzadi — matritsalar 30 marta/s yangilanadi (kuchsiz telefonda protsessor yuki kam). */
const FISH_HZ = 30;
const animateFish = (p: Parts, t: number, perSchool: number): void => {
  for (let k = 0; k < SCHOOLS; k++) {
    const c = schoolAt(k, t);
    const yaw = yawAlong(c.dir);
    for (let j = 0; j < perSchool; j++) {
      const [ox, oy, oz] = offset(k * 97 + j);
      const lx = Math.sign(c.lx) * Math.max(FISH_KEEP, Math.abs(c.lx + ox + Math.sin(t * 2.1 + j) * 0.25));
      const [x, z] = palmaToWorld(lx, c.ly + oz);
      m4.makeRotationY(yaw + Math.sin(t * 3 + j) * 0.15).setPosition(x, c.y + oy, z);
      p.fish.setMatrixAt(k * perSchool + j, m4);
    }
  }
  p.fish.instanceMatrix.needsUpdate = true;
};

export function Tunnel(): React.JSX.Element | null {
  const { scene, camera } = useThree();
  const level = useApp((s) => s.quality);
  const perSchool = FISH_PER_SCHOOL[level];
  const parts = useMemo(() => build(perSchool * SCHOOLS), [perSchool]);
  const lastFish = useRef(-1);
  useEffect(() => {
    scene.add(parts.root);
    return () => {
      scene.remove(parts.root);
      const meshes: Mesh[] = [];
      parts.root.traverse((o) => { if (o instanceof Mesh) meshes.push(o); });
      disposeAll(meshes);
    };
  }, [scene, parts]);

  useFrame(({ clock }) => {
    const p = parts;
    p.root.visible = !tunnelDebug.isHidden;
    const distance = distanceToTunnel(camera.position.x, camera.position.z);
    const isNear = distance < INNER_RANGE;
    p.inner.visible = isNear;
    p.life.visible = camera.position.y < LIFE_ABOVE || distance < LIFE_RANGE;
    if (!isNear || !p.life.visible || tunnelDebug.isHidden) return;
    const t = tunnelDebug.time ?? clock.elapsedTime;
    const isLow = level === 'low';
    // Kuchsiz telefonda: suv o'tlari harakatsiz, nur dog'lari o'chiq.
    p.u.uTime.value = isLow ? 0 : t;
    p.u.uCaust.value = isLow ? 0 : 1;
    p.aqua.color.setScalar(1 - NIGHT_DARK * kitUniforms.uNight.value);
    if (t - lastFish.current >= 1 / FISH_HZ || t < lastFish.current) { lastFish.current = t; animateFish(p, t, perSchool); }
    const m = mantaAt(t);
    p.manta.visible = m !== null;
    if (m) place(p.manta, m.lx, m.y, m.ly, yawAlong(m.dir));
    const w = whaleAt(t);
    place(p.whale, w.lx, w.y, w.ly, yawAlong(w.dir));
    p.whale.position.y = Math.max(w.y, sandAt(w.lx, w.ly) + 2.5);
  });
  return null;
}
