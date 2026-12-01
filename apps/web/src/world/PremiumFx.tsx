/** 30-qadam: yaqin dizaynli uylarning harakatli qismlari (tutun, bug', olov, favvora, suv). */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { designById } from '../../../../packages/shared/src/premium.ts';
import type { Plot } from '../../../../packages/shared/src/index.ts';
import { getApp, useApp } from '../app/store.ts';
import { FX_HOUSES, FX_RANGE, designFxItems } from '../logic/premiumFx.ts';
import { QUALITY } from '../logic/quality.ts';
import type { Kit } from './kit.ts';
import { Pools } from './pools.ts';

interface PremiumFxProps { readonly kit: Kit }

export function PremiumFx({ kit }: PremiumFxProps): React.JSX.Element | null {
  const { scene, camera } = useThree();
  const houses = useApp((s) => s.houses);
  const preview = useApp((s) => s.designPreview);
  const level = useApp((s) => s.quality);
  const pools = useMemo(() => new Pools(kit), [kit]);
  /** Harakatsiz holatda (kuchsiz telefon) ro'yxat o'zgarmasa qayta yozilmaydi. */
  const lastKey = useRef('');
  /** Dizaynli uylar (ko'rib chiqilayotgani ham). */
  const list = useMemo(() => {
    const out: { readonly plot: string; readonly design: string }[] = [];
    for (const h of houses.values()) if (h.design) out.push({ plot: h.plot, design: h.design });
    if (preview && !houses.has(preview.plot)) out.push(preview);
    return out;
  }, [houses, preview]);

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
    const plots = getApp().plotById;
    const near = list.flatMap((h) => {
      const p: Plot | undefined = plots.get(h.plot);
      const d = designById(h.design);
      const dist = p ? Math.hypot(p.x - x, p.z - z) : Infinity;
      return p && d && dist < FX_RANGE ? [{ p, d, dist }] : [];
    }).sort((a, b) => a.dist - b.dist).slice(0, FX_HOUSES);
    const key = isStill ? near.map((n) => n.p.id).join(',') : '';
    if (isStill && key === lastKey.current && kit.geometries.has(near[0]?.d.fx[0]?.model ?? '')) return;
    lastKey.current = key;
    pools.set(near.flatMap(({ p, d }) => designFxItems(p, d, t)));
  });
  return null;
}
