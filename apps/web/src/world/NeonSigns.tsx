/** 31-qadam: "Neon nik yozuvi" — tomdagi taxtada egasining Instagram niki (avtomatik). Tunda yorqin, kunduzi xira. Faqat yaqin uylarda. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { getApp, useApp } from '../app/store.ts';
import { pdecorFrames, type PdecorFrame } from '../logic/placement.ts';
import { neonText } from '../logic/pdecorFx.ts';
import { kitUniforms } from './kit.ts';

/** Bir vaqtda shuncha yozuv (eng yaqinlari), shu masofagacha, m. */
const MAX_SIGNS = 8;
const SIGN_RANGE = 160;
const REFRESH_S = 0.5;
/** Taxta yuzasi bezak markaziga nisbatan (premium-decor.json → neon): eni, bo'yi, markaz balandligi, oldi. */
const FACE = { w: 6, h: 1.45, y: 1.45, z: 0.64 } as const;
const CANVAS = { w: 768, h: 186 } as const;
const PINK = '#ff4fd8';
const CYAN = '#5ff2ff';
const DAY_DIM = 0.7;

/** Nik matni teksturada: pushti neon, havorang hoshiya, tunda yorqin "nur". */
const drawSign = (nick: string): CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS.w;
  canvas.height = CANVAS.h;
  const g = canvas.getContext('2d');
  const text = neonText(nick);
  if (g) {
    let size = 120;
    g.font = `800 ${size}px system-ui, "Segoe UI", Roboto, sans-serif`;
    while (g.measureText(text).width > CANVAS.w * 0.92 && size > 40) { size -= 6; g.font = `800 ${size}px system-ui, "Segoe UI", Roboto, sans-serif`; }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = PINK;
    g.shadowBlur = 26;
    g.lineWidth = 6;
    g.strokeStyle = CYAN;
    g.strokeText(text, CANVAS.w / 2, CANVAS.h / 2);
    g.fillStyle = PINK;
    g.fillText(text, CANVAS.w / 2, CANVAS.h / 2);
    g.shadowBlur = 0;
    g.fillStyle = '#ffe6fa';
    g.fillText(text, CANVAS.w / 2, CANVAS.h / 2);
  }
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  return tex;
};

interface Sign { readonly mesh: Mesh<PlaneGeometry, MeshBasicMaterial>; nick: string }

export function NeonSigns(): null {
  const { scene, camera } = useThree();
  const houses = useApp((s) => s.houses);
  const preview = useApp((s) => s.preview);
  const group = useMemo(() => new Group(), []);
  const geometry = useMemo(() => new PlaneGeometry(FACE.w, FACE.h), []);
  const signs = useRef<Sign[]>([]);
  const since = useRef(REFRESH_S);
  /** Neonli uylar (sinab ko'rilayotgani ham). */
  const list = useMemo(() => [...houses.values()].map((h) => (preview?.plot === h.plot ? { ...h, decor: [...h.decor.filter((x) => !x.startsWith(`${preview.anchor}:`)), `${preview.anchor}:${preview.decor}`] } : h))
    .filter((h) => h.nick && h.decor.some((x) => x.endsWith(':pb_neon'))), [houses, preview]);

  useEffect(() => {
    scene.add(group);
    return () => {
      scene.remove(group);
      for (const s of signs.current) { s.mesh.material.map?.dispose(); s.mesh.material.dispose(); }
      signs.current = [];
      geometry.dispose();
    };
  }, [scene, group, geometry]);

  useFrame((_, dt) => {
    const night = kitUniforms.uNight.value;
    for (const s of signs.current) s.mesh.material.color.setScalar(DAY_DIM + (1 - DAY_DIM) * night);
    since.current += dt;
    if (since.current < REFRESH_S) return;
    since.current = 0;
    const { x, z } = camera.position;
    const { plotById } = getApp();
    const near = list.flatMap((h) => {
      const p = plotById.get(h.plot);
      const f: PdecorFrame | undefined = p ? pdecorFrames(p, h).find((q) => q.d.code === 'neon') : undefined;
      return f && h.nick && Math.hypot(f.x - x, f.z - z) < SIGN_RANGE ? [{ f, nick: h.nick, dist: Math.hypot(f.x - x, f.z - z) }] : [];
    }).sort((a, b) => a.dist - b.dist).slice(0, MAX_SIGNS);
    while (signs.current.length < near.length) {
      const mesh = new Mesh(geometry, new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
      group.add(mesh);
      signs.current.push({ mesh, nick: '' });
    }
    signs.current.forEach((s, i) => {
      const n = near[i];
      s.mesh.visible = Boolean(n);
      if (!n) return;
      if (s.nick !== n.nick) { s.mesh.material.map?.dispose(); s.mesh.material.map = drawSign(n.nick); s.mesh.material.needsUpdate = true; s.nick = n.nick; }
      const { f } = n;
      const [c, sn] = [Math.cos(f.yaw), Math.sin(f.yaw)];
      const lz = FACE.z * f.k;
      s.mesh.position.set(f.x + lz * sn, f.y + FACE.y * f.k, f.z + lz * c);
      s.mesh.rotation.set(0, f.yaw, 0);
      s.mesh.scale.setScalar(f.k);
    });
  });
  return null;
}
