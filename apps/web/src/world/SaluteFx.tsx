/** 47-qadam: haqiqiy otashin salyut — sotib olingan salyut (uy yoki minora ustida, 12 s, keyin nik 1 soat, shou har N daqiqada) va
 *  mushak bezagi (5 s, faqat shar portlashlar). Ekrandan uzoqdagi salyut hisoblanmaydi; bir vaqtda 2 tadan ortiq shou bo'lsa eskisi qisqaradi.
 *  Kunduzi yaqin salyut paytida osmon biroz qorong'ilashadi; sayt ovozi yoqilgan bo'lsa — hushtak, portlash, chirsillash. */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getApp, setting, useApp } from '../app/store.ts';
import { playBoom, playWhistle } from '../app/saluteSound.ts';
import { padHeight } from '../../../../packages/shared/src/index.ts';
import { houseTop, pdecorFrames } from '../logic/placement.ts';
import {
  DIM_RANGE, MAX_SHOWS, MUSHAK_SECONDS, NICK_HEIGHT, NICK_SLOTS, SALUTE_RANGE, SALUTE_SECONDS, SHOW_TAIL, SPARK_LIMIT, TOWER_TOP,
  nickGlow, repeatMinutes, showNow, showProgram, soundGain, type ActiveSalute, type Launch,
} from '../logic/salute.ts';
import { QUALITY } from '../logic/quality.ts';
import { kitUniforms } from './kit.ts';
import { SaluteSparks, saluteSky, saluteStats } from './saluteSparks.ts';

interface Spot { readonly x: number; readonly y: number; readonly z: number }
interface Runner { readonly program: readonly Launch[]; readonly start: number; readonly len: number; readonly origin: Spot; next: number; readonly created: number }
/** Yangi kelgan (kech qo'shilgan) shouda shundan eski raketalar uchirilmaydi, s. */
const LATE = 0.3;
/** Uy topilmasa — uchastka ustidan shuncha baland, m. */
const NO_HOUSE_TOP = 10;
const DIM_SPEED = 1.5;
const MAX_DT = 0.05;

/** Salyut joyi: uchastkadagi uy tepasi (uyi yo'q — minora). */
const saluteSpot = (s: ActiveSalute): Spot | null => {
  if (!s.plot) return TOWER_TOP;
  const { plotById, houses } = getApp();
  const p = plotById.get(s.plot);
  if (!p) return null;
  const h = houses.get(s.plot);
  return h ? houseTop(p, h) : { x: p.x, y: padHeight(p) + NO_HOUSE_TOP, z: p.z };
};
/** Mushak qutisi turgan joy (bo'lmasa — uy tepasi). */
const mushakSpot = (plot: string): Spot | null => {
  const { plotById, houses } = getApp();
  const p = plotById.get(plot);
  const h = houses.get(plot);
  if (!p || !h) return null;
  const box = pdecorFrames(p, h).find((f) => f.d.code === 'mushak');
  return box ? { x: box.x, y: box.y + 2, z: box.z } : houseTop(p, h);
};

export function SaluteFx(): null {
  const { scene, camera, size, viewport } = useThree();
  const level = useApp((s) => s.quality);
  const sparks = useMemo(() => new SaluteSparks(SPARK_LIMIT[level], NICK_SLOTS[level]), [level]);
  const runners = useRef(new Map<string, Runner>());
  const last = useRef(performance.now());
  const right = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    scene.add(sparks.points);
    return () => { scene.remove(sparks.points); sparks.dispose(); };
  }, [scene, sparks]);
  useEffect(() => () => { saluteSky.dim = 0; }, []);

  useFrame(() => {
    const t0 = performance.now();
    const dt = Math.min(MAX_DT, Math.max(0, (t0 - last.current) / 1000));
    last.current = t0;
    const now = Date.now();
    const { salutes, fireworks } = getApp();
    const cam = camera.position;
    const repeat = repeatMinutes(setting('salute_repeat_min', 10));
    const scale = SPARK_LIMIT[level] / SPARK_LIMIT.high * (QUALITY[level].particles === 0 ? 0.8 : 1);
    const map = runners.current;
    const live = new Set<string>();
    const nicks: { key: string; nick: string; spot: Spot; glow: number; dist: number; isFresh: boolean }[] = [];

    for (const s of salutes) {
      if (now >= s.ends) continue;
      const spot = saluteSpot(s);
      if (!spot) continue;
      const dist = Math.hypot(spot.x - cam.x, spot.z - cam.z);
      if (dist > SALUTE_RANGE) continue;
      const show = showNow(s, now, repeat);
      if (show) {
        const key = `s${s.id}:${show.index}`;
        live.add(key);
        if (!map.has(key)) map.set(key, { program: showProgram('salyut', s.id * 97 + show.index, Boolean(s.nick)), start: t0 - show.age * 1000, len: SALUTE_SECONDS, origin: spot, next: 0, created: t0 });
      }
      const glow = nickGlow(s, now);
      if (glow !== null && s.nick) nicks.push({ key: `n${s.id}`, nick: `@${s.nick}`, spot, glow, dist, isFresh: now - s.starts < 11_000 });
    }
    for (const [plot, started] of fireworks) {
      const age = (t0 - started) / 1000;
      if (age > MUSHAK_SECONDS + SHOW_TAIL) continue;
      const key = `m${plot}:${started}`;
      live.add(key);
      if (map.has(key)) continue;
      const spot = mushakSpot(plot);
      if (!spot || Math.hypot(spot.x - cam.x, spot.z - cam.z) > SALUTE_RANGE) continue;
      map.set(key, { program: showProgram('mushak', Math.round(started), false), start: started, len: MUSHAK_SECONDS, origin: spot, next: 0, created: t0 });
    }

    // Shoular: eng yangi 2 tasi raketa uchiradi, eskisi qisqaradi.
    const order = [...map.entries()].sort((a, b) => b[1].created - a[1].created);
    let launching = 0;
    let isNearShow = false;
    for (const [key, r] of order) {
      const age = (t0 - r.start) / 1000;
      if (age > r.len + SHOW_TAIL || (!live.has(key) && age > r.len)) { map.delete(key); continue; }
      const dist = Math.hypot(r.origin.x - cam.x, r.origin.z - cam.z);
      if (dist < DIM_RANGE) isNearShow = true;
      const canLaunch = launching < MAX_SHOWS;
      launching += 1;
      while (r.next < r.program.length && r.program[r.next]!.at <= age) {
        const l = r.program[r.next]!;
        r.next += 1;
        if (!canLaunch || l.at < age - LATE) continue;
        const gain = soundGain(Math.hypot(r.origin.x + l.x - cam.x, r.origin.y - cam.y, r.origin.z + l.z - cam.z));
        playWhistle(gain);
        sparks.launch(r.origin.x + l.x, r.origin.y, r.origin.z + l.z, l.h, l.kind, l.color, scale, (kind) => playBoom(gain, kind === 'willow' ? 18 : kind === 'nick' ? 6 : 12));
      }
    }

    // Niklar: eng yaqinlari, kameraga qaragan tekislikda.
    right.set(camera.matrixWorld.elements[0]!, 0, camera.matrixWorld.elements[2]!).normalize();
    nicks.sort((a, b) => a.dist - b.dist);
    for (let i = 0; i < sparks.nickSlots; i++) {
      const n = nicks[i];
      if (n) sparks.setNick(i, n.key, n.nick, n.spot.x, n.spot.y + NICK_HEIGHT, n.spot.z, n.glow, right, now, n.isFresh);
      else sparks.setNick(i, null, '', 0, 0, 0, 0, right, now, false);
    }

    // Kunduzi yaqin salyutda osmon biroz qorong'ilashadi (tunda — yo'q).
    const target = isNearShow && kitUniforms.uNight.value < 0.5 ? 1 : 0;
    saluteSky.dim += (target - saluteSky.dim) * Math.min(1, dt * DIM_SPEED);
    if (saluteSky.dim < 0.002 && target === 0) saluteSky.dim = 0;

    if (sparks.isBusy || map.size > 0) {
      const fov = (camera as THREE.PerspectiveCamera).fov ?? 60;
      sparks.update(dt, (size.height * viewport.dpr) / (2 * Math.tan(((fov * Math.PI) / 180) / 2)));
    }
    saluteStats.shows = map.size;
    saluteStats.ms = saluteStats.ms * 0.9 + (performance.now() - t0) * 0.1;
  });
  return null;
}
