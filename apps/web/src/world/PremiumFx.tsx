/** 30–31-qadam: yaqin dizaynli uylar (tutun, bug', olov, favvora, suv) va premium bezaklarning (parrak, shar, nur, ekran, raqs, salyut) harakatli qismlari. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { designById } from '../../../../packages/shared/src/premium.ts';
import type { Plot } from '../../../../packages/shared/src/index.ts';
import { getApp, useApp } from '../app/store.ts';
import { player, remotes } from '../app/runtime.ts';
import { FX_HOUSES, FX_RANGE, designFxItems } from '../logic/premiumFx.ts';
import { pdecorFxItems, type FxState } from '../logic/pdecorFx.ts';
import { pdecorFrames, type HouseState, type PdecorFrame } from '../logic/placement.ts';
import { QUALITY } from '../logic/quality.ts';
import type { Item } from '../logic/item.ts';
import { kitUniforms, type Kit } from './kit.ts';
import { Pools } from './pools.ts';

interface PremiumFxProps { readonly kit: Kit }
/** Raqs harakati (avatars.ts: 4). */
const DANCE_ANIM = 4;
/** Shu masofadagi raqsga tushgan odam maydonchani "qizdiradi", m. */
const DANCE_RANGE = 7;

/** Sinab ko'rilayotgan bezak va dizaynli uy ham hisobga olinadi. */
const withPreviews = (houses: ReadonlyMap<string, HouseState>): HouseState[] => {
  const { preview, designPreview } = getApp();
  const list = [...houses.values()].map((h) => (preview?.plot === h.plot ? { ...h, decor: [...h.decor.filter((x) => !x.startsWith(`${preview.anchor}:`)), `${preview.anchor}:${preview.decor}`] } : h));
  if (designPreview && !houses.has(designPreview.plot)) list.push({ plot: designPreview.plot, design: designPreview.design, decor: [] } as unknown as HouseState);
  return list;
};
const isDancingNear = (f: PdecorFrame): boolean => {
  const near = (x: number, z: number): boolean => Math.hypot(x - f.x, z - f.z) < DANCE_RANGE;
  const isMeDancing = player.anim === DANCE_ANIM || (player.emote === DANCE_ANIM && player.emoteUntil > performance.now());
  if (isMeDancing && near(player.x, player.z)) return true;
  for (const r of remotes.values()) if (r.anim === DANCE_ANIM && near(r.x, r.z)) return true;
  return false;
};

export function PremiumFx({ kit }: PremiumFxProps): React.JSX.Element | null {
  const { scene, camera } = useThree();
  const houses = useApp((s) => s.houses);
  const preview = useApp((s) => s.designPreview);
  const decorPreview = useApp((s) => s.preview);
  const level = useApp((s) => s.quality);
  const pools = useMemo(() => new Pools(kit), [kit]);
  /** Harakatsiz holatda (kuchsiz telefon) ro'yxat o'zgarmasa qayta yozilmaydi. */
  const lastKey = useRef('');
  /** Dizaynli uylar va premium bezakli uylar. */
  const list = useMemo(
    () => withPreviews(houses).filter((h) => h.design || h.decor.some((x) => x.includes(':pb_'))),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ko'rib chiqishlar o'zgarsa ro'yxat qayta
    [houses, preview, decorPreview],
  );

  useEffect(() => {
    scene.add(pools.group);
    return () => { scene.remove(pools.group); pools.dispose(); };
  }, [scene, pools]);

  useFrame(({ clock }) => {
    if (list.length === 0) {
      if (lastKey.current !== '') { pools.set([]); lastKey.current = ''; }
      return;
    }
    const isStill = QUALITY[level].particles === 0;
    const t = isStill ? 0 : clock.elapsedTime;
    const { x, z } = camera.position;
    const { plotById, fireworks } = getApp();
    const near = list.flatMap((h) => {
      const p: Plot | undefined = plotById.get(h.plot);
      const dist = p ? Math.hypot(p.x - x, p.z - z) : Infinity;
      return p && dist < FX_RANGE ? [{ p, h, dist }] : [];
    }).sort((a, b) => a.dist - b.dist).slice(0, FX_HOUSES);
    const night = kitUniforms.uNight.value;
    const now = performance.now();
    const isFiring = near.some(({ h }) => fireworks.has(h.plot));
    const key = isStill && !isFiring ? `${near.map((n) => n.p.id).join(',')}|${night > 0.5 ? 1 : 0}` : '';
    if (key !== '' && key === lastKey.current && kit.geometries.has('pb_neon')) return;
    lastKey.current = key;
    const out: Item[] = [];
    for (const { p, h } of near) {
      const d = designById(h.design);
      if (d) out.push(...designFxItems(p, d, t));
      const started = fireworks.get(h.plot);
      for (const f of pdecorFrames(p, h)) {
        const s: FxState = { t, night, isDancing: f.d.code === 'raqs' && isDancingNear(f), fireworksAge: started === undefined ? null : (now - started) / 1000 };
        out.push(...pdecorFxItems(f, s));
      }
    }
    pools.set(out);
  });
  return null;
}
