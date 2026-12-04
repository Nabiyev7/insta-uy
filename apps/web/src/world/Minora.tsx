/** 35-qadam: shahar markazidagi minora majmuasi — model `minora.glb` (egasi tasdiqlagan): minora, ko'l, orolcha, ko'priklar,
 *  favvoralar, park. Uzoqda faqat minora va ko'l (LOD). Tunda minora bitta rangda (oltin → zangori → binafsha), chiroqlar yonadi,
 *  favvora shousi (19:00–23:00, har soat boshida 3 daqiqa). LED nik ekrani — hodisada 30 s. Kuchsiz telefonda oqimlar harakatsiz. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshPhongMaterial, PlaneGeometry, SRGBColorSpace,
  type Material, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useApp } from '../app/store.ts';
import { minoraDebug, minoraNicks } from '../app/minoraNicks.ts';
import { LED_MAX, LETTER_H, LETTER_SLOTS, fountainShow, jetLevel, nickWindow, towerColor } from '../logic/minora.ts';
import { kitUniforms } from './kit.ts';

export const MINORA_URL = '/assets/minora.glb';
const LED_DAY = '#0a1530';
/** Tunda shisha ham minora rangini oladi (butun minora bitta rangda), lekin xira. */
const GLASS_TINT = 0.16;
/** Shundan uzoqda (m) faqat minora va ko'l chiziladi. */
const DETAIL_RANGE = 1100;
const TOWER = /^(pogona|hoshiya|halqa|Torus|toj_tagi|nayza|qovurga|led_chiziqlar)/;
const LAKE = /^kol$/;
/** Maysa (park) shahar yerida chiziladi; modeldagisi kerak emas. */
const SKIP = /^park$/;
const GLOW = /^(hoshiya|halqa|Torus|toj_tagi|nayza)/;

const phong = (hex: string, shininess: number, specular = '#ffffff'): MeshPhongMaterial => new MeshPhongMaterial({ color: new Color(hex), shininess, specular: new Color(specular) });
/** GLB materiallari → yengil materiallar (Lambert/Phong; tuman bilan). Nomlar kodda boshqariladi. */
const makeMaterials = (): Readonly<Record<string, Material>> => ({
  glass: phong('#0b1d3f', 90, '#7fa6d6'),
  gold: phong('#c08a2c', 40, '#ffe7a8'),
  soyabon: phong('#c08a2c', 20, '#ffe7a8'),
  suv: phong('#06306f', 110, '#9fd2ff'),
  // LED chiziqlar yorug'likka bog'liq emas: kunduzi to'q, tunda minora rangida yonadi.
  led: new MeshBasicMaterial({ color: new Color(LED_DAY) }),
  chiroq: new MeshLambertMaterial({ color: new Color('#ffd98a') }),
  favvora: new MeshBasicMaterial({ color: new Color('#e9f6ff'), transparent: true, opacity: 0.72, depthWrite: false }),
});
const lambertOf = (src: Material): Material => {
  const c = (src as { color?: Color }).color;
  return new MeshLambertMaterial({ color: c ? c.clone() : new Color('#cccccc') });
};

interface Built { readonly root: Group; readonly details: Group; readonly jets: readonly Mesh[]; readonly mats: Readonly<Record<string, Material>>; readonly glow: MeshPhongMaterial }

/** Siqilgan (meshopt, Int16 normalized) koordinatalar → oddiy float, dunyo o'rniga ko'chirilgan; faqat joy va normal. */
const worldGeometry = (m: Mesh): BufferGeometry => {
  const src = m.geometry as BufferGeometry;
  const flat = src.index ? src.toNonIndexed() : src;
  const g = new BufferGeometry();
  for (const name of ['position', 'normal'] as const) {
    const a = flat.getAttribute(name);
    if (!a) continue;
    const arr = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) { arr[i * 3] = a.getX(i); arr[i * 3 + 1] = a.getY(i); arr[i * 3 + 2] = a.getZ(i); }
    g.setAttribute(name, new Float32BufferAttribute(arr, 3));
  }
  if (flat !== src) flat.dispose();
  g.applyMatrix4(m.matrixWorld);
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  return g;
};

/** Bir xil materialdagi bo'laklar bitta mesh bo'ladi (draw call kam). */
const merged = (parts: readonly Mesh[], material: Material): Mesh | null => {
  const geos = parts.map(worldGeometry);
  const geo = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  return geo ? new Mesh(geo, material) : null;
};

const build = (scene: Object3D): Built => {
  scene.updateMatrixWorld(true);
  const mats = makeMaterials();
  const glow = phong('#c08a2c', 40, '#ffe7a8');
  const own = new Map<Material, Material>();
  const pick = (m: Mesh): Material => {
    const src = m.material as Material;
    const name = src.name;
    if (GLOW.test(m.name)) return glow;
    if (name === 'gold' || name === 'oltin') return mats.gold!;
    if (mats[name]) return mats[name]!;
    if (!own.has(src)) own.set(src, lambertOf(src));
    return own.get(src)!;
  };
  const tower = new Map<Material, Mesh[]>();
  const rest = new Map<Material, Mesh[]>();
  const jets: Mesh[] = [];
  scene.traverse((o) => {
    if (!(o instanceof Mesh) || SKIP.test(o.name)) return;
    if (/^favvora/.test(o.name)) {
      const g = worldGeometry(o);
      g.computeBoundingBox();
      const base = g.boundingBox?.min.y ?? 0;
      g.translate(0, -base, 0);
      const jet = new Mesh(g, mats.favvora);
      jet.position.y = base;
      jet.userData.jet = Number(o.name.replace(/\D/g, '')) || 0;
      jets.push(jet);
      return;
    }
    const into = TOWER.test(o.name) || LAKE.test(o.name) ? tower : rest;
    const m = pick(o);
    into.set(m, [...(into.get(m) ?? []), o]);
  });
  const root = new Group();
  root.name = 'minora';
  const details = new Group();
  for (const [m, parts] of tower) { const mesh = merged(parts, m); if (mesh) root.add(mesh); }
  for (const [m, parts] of rest) { const mesh = merged(parts, m); if (mesh) details.add(mesh); }
  for (const j of jets) details.add(j);
  root.add(details);
  for (const o of [root, details]) o.matrixAutoUpdate = true;
  return { root, details, jets: jets.sort((a, b) => (a.userData.jet as number) - (b.userData.jet as number)), mats, glow };
};

// ---------- LED nik ekrani ----------
const CELL = 128;
const drawLetters = (canvas: HTMLCanvasElement, text: string): void => {
  const g = canvas.getContext('2d');
  if (!g) return;
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.font = `900 ${CELL * 0.86}px system-ui, "Segoe UI", Roboto, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = '#ffcf6a';
  g.shadowBlur = 18;
  g.fillStyle = '#fff4d6';
  [...text].forEach((ch, i) => { if (ch.trim()) g.fillText(ch, CELL / 2, CELL * i + CELL / 2 + 4); });
};
/** 4 yuz × 8 harf: har harf o'z joyida (EKRAN2), tepadan pastga. */
const letterGeometry = (): BufferGeometry => {
  const n = LETTER_SLOTS.length;
  const quads = LETTER_SLOTS.flatMap((slot, i) => [0, 1, 2, 3].map((face) => {
    const q = new PlaneGeometry(LETTER_H, LETTER_H);
    const uv = q.attributes.uv!;
    for (let k = 0; k < uv.count; k++) uv.setY(k, 1 - (i + 1 - uv.getY(k)) / n);
    q.rotateY((face * Math.PI) / 2);
    const d = slot.face + 0.12;
    const [x, z] = [[0, d], [d, 0], [0, -d], [-d, 0]][face]!;
    q.translate(x!, slot.y, z!);
    return q;
  }));
  const geo = mergeGeometries(quads, false);
  for (const q of quads) q.dispose();
  return geo ?? new BufferGeometry();
};

const ledTint = new Color();

export function Minora(): null {
  const { scene, camera } = useThree();
  const level = useApp((s) => s.quality);
  const built = useRef<Built | null>(null);
  const screen = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = CELL;
    canvas.height = CELL * LETTER_SLOTS.length;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    const mesh = new Mesh(letterGeometry(), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: DoubleSide, color: new Color('#ffe6a3') }));
    mesh.visible = false;
    mesh.renderOrder = 2;
    return { canvas, tex, mesh, text: '' };
  }, []);

  useEffect(() => {
    let alive = true;
    void new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MINORA_URL).then((gltf) => {
      if (!alive) return;
      const b = build(gltf.scene);
      b.root.add(screen.mesh);
      built.current = b;
      scene.add(b.root);
    }).catch(() => undefined);
    return () => {
      alive = false;
      const b = built.current;
      if (!b) return;
      scene.remove(b.root);
      b.root.traverse((o) => { if (o instanceof Mesh && o !== screen.mesh) o.geometry.dispose(); });
      for (const m of [...Object.values(b.mats), b.glow]) m.dispose();
      built.current = null;
    };
  }, [scene, screen]);
  // Lokal e2e (faqat `npm run dev`): kamera va sahna — minora kadrdami, kamera ichidamasmi.
  useEffect(() => { if (import.meta.env.DEV) Object.assign(window, { __three: { scene, camera } }); }, [scene, camera]);
  useEffect(() => () => { screen.mesh.geometry.dispose(); screen.tex.dispose(); (screen.mesh.material as Material).dispose(); }, [screen]);

  useFrame(({ clock }) => {
    const b = built.current;
    if (!b) return;
    const t = clock.elapsedTime;
    const night = kitUniforms.uNight.value;
    b.details.visible = Math.hypot(camera.position.x, camera.position.z) < DETAIL_RANGE;
    const shown = minoraNicks.at(t);
    // Minora rangi (tunda): nik chiqqanda chiziqlar ~5% gacha xiralashadi, harflar yorqin.
    const [r, g, bl] = towerColor(t);
    const led = b.mats.led as MeshBasicMaterial;
    const k = night * LED_MAX * (shown ? 0.05 : 1);
    led.color.set(LED_DAY).multiplyScalar(1 - night).add(ledTint.setRGB(r * k, g * k, bl * k));
    const tint = night * GLASS_TINT * (shown ? 0.3 : 1);
    (b.mats.glass as MeshPhongMaterial).emissive.setRGB(r * tint, g * tint, bl * tint);
    b.glow.emissive.setRGB(0.55 * night * 0.6, 0.38 * night * 0.6, 0.12 * night * 0.6);
    (b.mats.chiroq as MeshLambertMaterial).emissive.setRGB(night, night * 0.82, night * 0.5);
    const text = shown ? nickWindow(shown.item.nick, shown.elapsed) : '';
    if (text !== screen.text) { screen.text = text; drawLetters(screen.canvas, text); screen.tex.needsUpdate = true; }
    screen.mesh.visible = text !== '';
    // Favvoralar: kuchsiz telefonda harakatsiz (o'rtacha balandlikda).
    if (!b.details.visible) return;
    const show = minoraDebug.isShowForced ? { isOn: true, t: t % 180 } : fountainShow(Date.now());
    const water = b.mats.favvora as MeshBasicMaterial;
    if (show.isOn && night > 0.3) water.color.setRGB(0.25 + r * 0.75, 0.25 + g * 0.75, 0.25 + bl * 0.75);
    else water.color.set('#e9f6ff');
    if (level === 'low') { for (const j of b.jets) j.scale.y = 0.4; return; }
    for (const j of b.jets) j.scale.y = jetLevel(j.userData.jet as number, t, show);
  });
  return null;
}
