/** 35-qadam: minora majmuasi — suv, kamera, tun rangi, favvora shousi, LED nik, lotlar, markazdagi eski maydon yo'q. */
import { describe, expect, test } from 'vitest';
import { cityPose, START_VIEW } from '../src/logic/cityCamera.ts';
import { landscapeItems, holidayItems, PUBLIC_SOLIDS } from '../src/logic/landscape.ts';
import { PAVE_RINGS } from '../src/logic/paving.ts';
import { movePlayer } from '../src/logic/motion.ts';
import {
  MINORA, MINORA_LOTS, NICK_SHOW_S, NickQueue, parseLed, fountainShow, inMinoraWater, jetLevel, minoraLotAt, minoraLotText, nickWindow, towerColor, towerFramed,
} from '../src/logic/minora.ts';
import { CENTER_HOLE_R, addBaseGrass, emptyLayers } from '../src/world/groundParts.ts';
import { Color } from 'three';

describe('ko‘l va yurish', () => {
  test('suv — orolcha va ko‘priklardan tashqari; odam suvga kirmaydi, ko‘prikdan o‘tadi', () => {
    expect(inMinoraWater(0, 80)).toBe(false); // ko'prik
    expect(inMinoraWater(60, 60)).toBe(true);
    expect(inMinoraWater(20, 20)).toBe(false); // orolcha
    expect(inMinoraWater(0, 130)).toBe(false); // sohil
    const p = movePlayer({ x: 85, z: 85 }, -5, -5, []);
    expect(inMinoraWater(p.x, p.z)).toBe(false);
    const bridge = movePlayer({ x: 0, z: 100 }, 0, -10, []);
    expect(bridge.z).toBeCloseTo(90);
    // Minora tanasiga kirib bo'lmaydi.
    const solid = PUBLIC_SOLIDS.find((s) => s.x === 0 && s.z === 0)!;
    expect(solid.h).toBeGreaterThanOrEqual(MINORA.height);
    const pushed = movePlayer({ x: 0, z: 30 }, 0, -20, [solid]);
    expect(Math.abs(pushed.z)).toBeGreaterThan(16);
  });
});

describe('kamera', () => {
  const pose = (x: number, z: number, yaw: number, height: number, isTall = false) => towerFramed(cityPose({ x, z, yaw, height }), height, isTall);
  test('boshlang‘ich: kompyuter ~(0, 70, 280) nishon ~80 m; telefon ~340 m, ~90 m; o‘qdan chetga surilmaydi', () => {
    const wide = pose(START_VIEW.x, START_VIEW.z, START_VIEW.yaw, START_VIEW.height);
    expect(wide.x).toBeCloseTo(0);
    expect(wide.y).toBe(70);
    expect(wide.z).toBeGreaterThan(260);
    expect(wide.z).toBeLessThan(300);
    expect(wide.ty).toBeGreaterThan(75);
    expect(wide.ty).toBeLessThan(85);
    const tall = pose(0, 0, 0, 70, true);
    expect(tall.z).toBeGreaterThan(320);
    expect(tall.z).toBeLessThan(360);
    expect(tall.ty).toBeGreaterThan(85);
  });
  test('200 m dan pastda kamera o‘qdan ≥ 30 m; silliq (sakramaydi)', () => {
    for (let z = -60; z <= 60; z += 2) for (const h of [15, 30, 80, 150]) {
      const p = pose(0, z, 0, h);
      expect(Math.hypot(p.x, p.z)).toBeGreaterThanOrEqual(29.99);
    }
    const a = pose(0, -20, 0, 15);
    const b = pose(0, -19.5, 0, 15);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(3);
  });
  test('2026-12-08: balandlik oshganda kamera minoradan uzoqqa sakramaydi (masofa silliq, ~400 m dan oshmaydi)', () => {
    let prev = 0;
    for (let h = 70; h <= 450; h += 5) {
      const p = pose(0, 0, 0, h);
      const d = Math.hypot(p.x, p.y, p.z);
      expect(Math.hypot(p.x, p.z), `h${h}`).toBeLessThan(400);
      if (prev) expect(Math.abs(d - prev), `h${h}`).toBeLessThan(15);
      prev = d;
    }
  });
  test('uzoqda va tepadan (h450) — odatdagi kamera', () => {
    const far = cityPose({ x: 900, z: 900, yaw: 0, height: 60 });
    expect(towerFramed(far, 60, false)).toEqual(far);
    const top = cityPose({ x: 0, z: 0, yaw: 0, height: 450 });
    const framed = towerFramed(top, 450, false);
    expect(framed.z).toBeCloseTo(top.z);
    expect(framed.ty).toBeCloseTo(top.ty);
  });
});

describe('tun, favvora, LED', () => {
  test('minora rangi: oltin → zangori → binafsha, sekin', () => {
    const [r, , b] = towerColor(0);
    expect(r).toBeGreaterThan(b);
    const cyan = towerColor(30);
    expect(cyan[2]).toBeGreaterThan(cyan[0]);
    const purple = towerColor(60);
    expect(purple[2]).toBeGreaterThan(purple[1]);
    const near = towerColor(0.5);
    expect(Math.abs(near[0] - r)).toBeLessThan(0.05);
  });
  test('favvora shousi: 19:00–23:00 Toshkent vaqti, har soat boshida 3 daqiqa', () => {
    const at = (h: number, m: number) => Date.UTC(2026, 11, 5, h - 5, m, 0);
    expect(fountainShow(at(19, 1)).isOn).toBe(true);
    expect(fountainShow(at(22, 2)).isOn).toBe(true);
    expect(fountainShow(at(20, 4)).isOn).toBe(false);
    expect(fountainShow(at(23, 1)).isOn).toBe(false);
    expect(fountainShow(at(12, 0)).isOn).toBe(false);
    // Kunduzi past va tinch, shouda baland.
    const calm = Array.from({ length: 28 }, (_, j) => jetLevel(j, 10, { isOn: false, t: 0 }));
    expect(Math.max(...calm)).toBeLessThan(0.4);
    const show = Array.from({ length: 28 }, (_, j) => jetLevel(j, 10, { isOn: true, t: 20 }));
    expect(Math.max(...show)).toBeGreaterThan(0.8);
  });
  test('LED nik: 8 harf, uzun nik siljiydi; navbat — har biri 30 s', () => {
    expect(nickWindow('aziz', 0)).toBe('@AZIZ   ');
    const long = 'toshkent_city_life';
    expect(nickWindow(long, 0)).toBe('@TOSHKEN');
    expect(nickWindow(long, NICK_SHOW_S - 1).endsWith('LIFE')).toBe(true);
    const q = new NickQueue();
    expect(q.at(0)).toBeNull();
    q.push({ nick: 'a', kind: 'resident' });
    q.push({ nick: 'b', kind: 'auction' });
    q.push({ nick: 'a', kind: 'resident' });
    expect(q.at(1)?.item.nick).toBe('a');
    expect(q.at(30)?.item.nick).toBe('a');
    expect(q.at(31)?.item.nick).toBe('b');
    expect(q.at(62)).toBeNull();
  });
});

describe('markaz', () => {
  test('eski maydon yo‘q: favvora, haykal, gul halqasi; bulvar narsalari park chetida tugaydi', () => {
    const items = landscapeItems();
    expect(items.some((i) => i.model === 'plaza_fountain' || i.model === 'hero_statue')).toBe(false);
    expect(items.filter((i) => Math.hypot(i.x, i.z) < MINORA.parkR + 5)).toEqual([]);
    expect(PAVE_RINGS.every((r) => r.x !== 0 || r.r0 >= MINORA.parkR - 20)).toBe(true);
    for (const h of ['yangi_yil', 'navroz', 'mustaqillik'] as const) for (const i of holidayItems(h)) expect(inMinoraWater(i.x, i.z)).toBe(false);
  });
  test('maysada ko‘l teshigi (markazdagi to‘rt bo‘lakda)', () => {
    for (const chunk of [[0, 0, 375, 375], [-375, -375, 0, 0], [-750, 0, 0, 750]] as const) {
      const out = emptyLayers();
      addBaseGrass(out, chunk, new Color('#7fbf55'));
      const pos = out.base.build().getAttribute('position');
      for (let i = 0; i < pos.count; i += 3) {
        const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
        const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
        expect(Math.hypot(cx, cz)).toBeGreaterThan(CENTER_HOLE_R - 1);
      }
    }
  });
  test('8 lot — hozircha yopiq ("Tez kunda"; lokal ochiq rejimda bu so‘z yo‘q)', () => {
    expect(MINORA_LOTS).toHaveLength(8);
    expect(minoraLotAt(166, -70)).toBe('minora_lot_1');
    expect(minoraLotAt(0, 0)).toBeNull();
    expect(minoraLotText('uz')).toBe('Tez kunda');
    expect(minoraLotText('ru')).toBe('Скоро'); // 44: lokal "Hammasi ochiq" da ham
  });
});

describe('minora to‘siqlari (2026-12-06): ayvon ustunlari, kafe, kiosk, daraxtlar', () => {
  test('ichidan o‘tib bo‘lmaydi; yo‘laklar, ko‘priklar, lotlar va boshlanish nuqtasi bo‘sh', async () => {
    const { MINORA_SOLIDS, MINORA_TREES, MINORA_WALKS, LOT_HALF } = await import('../src/logic/minora.ts');
    expect(MINORA_SOLIDS.length).toBe(1 + 16 + 4 + 4 + 56);
    expect(MINORA_TREES.length).toBe(56);
    for (const s of MINORA_SOLIDS.slice(1)) {
      // Har birining markaziga yurib bo'lmaydi (2 m chetdan to'g'ri yurilsa ham to'xtaydi).
      let p = { x: s.x - s.hx - 2, z: s.z };
      for (let i = 0; i < 40; i++) p = movePlayer(p, (4 + s.hx * 2) / 40, 0, PUBLIC_SOLIDS);
      expect(p.x, `${s.x},${s.z}`).toBeLessThan(s.x - s.hx + 0.01);
      // Yo'lak (ko'prik + bulvar o'qi) va lotlarga tegmaydi.
      for (const w of MINORA_WALKS) expect(Math.abs(s.x - w.x) < s.hx + w.w / 2 && Math.abs(s.z - w.z) < s.hz + w.d / 2, `${s.x},${s.z} yo‘lakda`).toBe(false);
      for (const l of MINORA_LOTS) expect(Math.abs(s.x - l.x) < s.hx + LOT_HALF && Math.abs(s.z - l.z) < s.hz + LOT_HALF).toBe(false);
      expect(inMinoraWater(s.x, s.z)).toBe(false);
    }
    expect(movePlayer({ x: 0, z: 30 }, 0, 0, PUBLIC_SOLIDS)).toEqual({ x: 0, z: 30 });
    // Ko'prik bo'ylab minoragacha to'siqsiz.
    let b = { x: 0, z: 140 };
    for (let i = 0; i < 100; i++) b = movePlayer(b, 0, -1, PUBLIC_SOLIDS);
    expect(b.z).toBeCloseTo(40);
  });
});

describe('48-qadam: LED ekrani admin boshqaruvida', () => {
  test('parseLed: yomon qiymat — sukut (yoqiq, niklarsiz); noto‘g‘ri niklar tashlanadi', () => {
    expect(parseLed(undefined)).toEqual({ isOn: true, nicks: [] });
    expect(parseLed({ isOn: false, nicks: ['ali', 'Yomon Nik', 5] })).toEqual({ isOn: false, nicks: ['ali'] });
  });
  test('o‘chiq — nik ko‘rsatilmaydi (navbat saqlanadi); yoqilgach navbat, keyin admin niklari aylanadi', () => {
    const q = new NickQueue();
    q.setLed({ isOn: false, nicks: ['reklama'] });
    q.push({ nick: 'yangi', kind: 'resident' });
    expect(q.at(0)).toBeNull();
    q.setLed({ isOn: true, nicks: ['reklama', 'ikki'] });
    expect(q.at(1)?.item).toEqual({ nick: 'yangi', kind: 'resident' });
    expect(q.at(1 + NICK_SHOW_S)?.item).toEqual({ nick: 'reklama', kind: 'admin' });
    expect(q.at(1 + 2 * NICK_SHOW_S)?.item.nick).toBe('ikki');
    expect(q.at(1 + 3 * NICK_SHOW_S)?.item.nick).toBe('reklama');
  });
});
