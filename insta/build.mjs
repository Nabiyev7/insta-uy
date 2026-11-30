/** Instagram postlari (16-qadam; 21-qadamdan dizayn — xarita + open): `npm run insta` — dev server (`DEMO=1`) ishlab turishi kerak (faqat lokal; ishlab chiqarish bazasiga tegilmaydi).
 *  1) docs/insta/matnlar.md → postlar va slaydlar; 2) kadrlar — saytning Foto rejimi grafikasi (A — oltin soat + maket, D — tun), 4:5, 2× supersampling;
 *  3) shablon (insta/shablon.mjs) → docs/insta/postlar/NN/K.png (1080 × 1350); 4) docs/insta/korinish.png — 3×3 to'r.
 *  Kadrlar docs/insta/kadrlar/ da keshlanadi; `--yangi` — qaytadan olinadi. */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { fillCoins, loadCoins } from './coins.mjs';
import { gridHtml, slideHtml } from './shablon.mjs';

const root = path.join(import.meta.dirname, '..');
const SITE = process.env.SITE_URL ?? 'http://localhost:5173';
const OUT = path.join(root, 'docs/insta');
const FRAMES = path.join(OUT, 'kadrlar');
const isFresh = process.argv.includes('--yangi');
/** Qurilish effekti kadri: kamera uchib bo'lgach, uy ko'tarilayotgan payt. */
const BUILD_SHOT_MS = 2300;

// ---------- 1. matnlar.md ----------
export const parsePosts = (md) => md.split(/^## /m).slice(1).map((block) => {
  const [head, ...lines] = block.split('\n');
  const [id, title] = head.split(' · ').map((x) => x.trim());
  const field = (key) => {
    const i = lines.findIndex((l) => l.startsWith(`${key}:`));
    if (i < 0) return '';
    const rest = [lines[i].slice(key.length + 1).trim()];
    for (let j = i + 1; j < lines.length && lines[j].trim() && !/^[a-z]+:|^- /.test(lines[j]); j++) rest.push(lines[j].trim());
    return rest.join('\n');
  };
  const slides = lines.filter((l) => l.startsWith('- tur:')).map((l) => Object.fromEntries(l.slice(2).split(' | ').map((kv) => { const k = kv.indexOf(':'); return [kv.slice(0, k).trim(), kv.slice(k + 1).trim()]; })));
  return { id, title, izoh: field('izoh'), xeshteglar: field('xeshteglar'), slides };
});

// ---------- 2. Kadrlar ----------
/** Umumiy niklar (halollik: haqiqiy odam nikiga o'xshamasin). */
const NICKS = ['sening_niking', 'dostim_uyi', 'qoshnim', 'yangi_qoshni', 'mahalla_guli', 'bogbon', 'tinch_hovli', 'kun_nuri', 'oltin_uy', 'yashil_hovli', 'shirin_uy', 'kichik_bog',
  'gul_hovli', 'ona_uyi', 'yorug_uy', 'shahar_ahli', 'quyoshli_uy', 'mehmon_uyi', 'ishkom_uy', 'baxtli_uy', 'chinor_tagi', 'anor_bog'];
const A = (tilt = 'high') => ({ light: 'golden', tilt });
/** Kamera qaraydigan nuqtani `d` metr oldinga suradi — asosiy uy kadrning pastroq qismiga tushadi (sarlavha ostida qolmasin). */
const ahead = (p, yaw, d) => ({ x: p.x - Math.sin(yaw) * d, z: p.z - Math.cos(yaw) * d });
const D = (tilt = 'mid') => ({ light: 'night', tilt });
/** Kadr: kamera (spot — eng zich mahalla, house — undagi uy, free — yaqin bo'sh joy) va Foto sozlamasi; `prep` — uy holati;
 *  `nicks`: 'all' — hamma uyda nik, 'one' — faqat asosiy uyda, sukut — yo'q (sarlavha ortida chalkashlik bo'lmasin). */
export const KADRLAR = {
  'tepa-oltin': { at: () => ({ x: 0, z: 140, yaw: 0.6, height: 230 }), photo: A('mid') },
  'tepa-oltin-2': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 0.3, height: 140 }), photo: A('mid') },
  'tepa-oltin-3': { at: () => ({ x: 0, z: 0, yaw: 2.2, height: 300 }), photo: A('low') },
  'mahalla-nik': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 0.7, height: 34 }), photo: A(), nicks: 'all' },
  'mahalla-nik-2': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 2.4, height: 38 }), photo: A(), nicks: 'all' },
  'mahalla-oltin': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 1.2, height: 55 }), photo: A() },
  'mahalla-oltin-2': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: -0.6, height: 70 }), photo: A('mid') },
  'bosh-joy': { at: (c) => ({ x: c.free.x, z: c.free.z, yaw: 0.7, height: 30 }), photo: { ...A('mid'), showMarks: true } },
  qurilish: { build: true, photo: A('mid'), nicks: 'one' },
  'nik-yaqin': { at: (c) => ({ ...ahead(c.house, 0.7, 7), yaw: 0.7, height: 16 }), photo: A(), prep: { nick: 'sening_niking', label: 'plain', tier: 4 }, nicks: 'one' },
  'nik-oltin': { at: (c) => ({ ...ahead(c.house, 0.75, 9), yaw: 0.75, height: 13 }), photo: A('mid'), prep: { nick: 'sening_niking', label: 'gold', tier: 5 }, nicks: 'one' },
  ...Object.fromEntries([1, 2, 3, 4, 5].map((tier) => [`level-${tier}`, { at: (c) => ({ ...ahead(c.house, 0.75, 8), yaw: 0.75, height: 22 }), photo: A('mid'), prep: { tier, decor: [], nick: 'sening_niking', label: 'plain' }, nicks: 'one' }])),
  bezaksiz: { at: (c) => ({ ...ahead(c.house, 0.75, 8), yaw: 0.75, height: 24 }), photo: A('mid'), prep: { tier: 5, decor: [], nick: 'sening_niking' }, nicks: 'one' },
  bezakli: { at: (c) => ({ ...ahead(c.house, 0.75, 8), yaw: 0.75, height: 24 }), photo: A('mid'), prep: { tier: 5, decor: 'full', nick: 'sening_niking' }, nicks: 'one' },
  'bezakli-tepa': { at: (c) => ({ x: c.house.x, z: c.house.z, yaw: 0.4, height: 42 }), photo: A(), prep: { tier: 5, decor: 'full', nick: 'sening_niking' }, nicks: 'one' },
  'bezakli-2': { at: (c) => ({ ...ahead(c.house, 2.1, 8), yaw: 2.1, height: 28 }), photo: A(), prep: { tier: 5, decor: 'full', nick: 'sening_niking' }, nicks: 'one' },
  'tun-1': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 0.7, height: 90 }), photo: D() },
  'tun-2': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 2.2, height: 30 }), photo: D() },
  'tun-3': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: -0.8, height: 45 }), photo: D('high') },
  'tun-4': { at: () => ({ x: 0, z: 140, yaw: 0.6, height: 170 }), photo: D() },
  'fon-oltin': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 0.9, height: 60 }), photo: A() },
  'fon-oltin-2': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 2.6, height: 80 }), photo: A('mid') },
  'fon-tun': { at: (c) => ({ x: c.spot.x, z: c.spot.z, yaw: 0.9, height: 60 }), photo: D() },
};
/** Soxta o'yinchilar (27-qadam): faqat umumiy niklar. u — uyga qarab o'ngga, v — uchastka old chetidan ko'cha tomonga (m; manfiy — hovli ichida);
 *  a — harakat (0 turish, 1 yurish, 3 Salom, 4 Raqs, 5 O'tirish, 10+ mashina), f — qaragan tomon (0 — ko'chaga, π — uyga). */
const P = (nick, u, v, a = 0, f = 0) => ({ nick, u, v, a, f });
/** Uchastkaga nisbatan nuqta (u, v) → shahar koordinatasi (old tomon — uchastka burilishi bo'yicha). */
export const plotPoint = (h, u, v) => {
  const a = (h.rot * Math.PI) / 2;
  const front = h.d / 2 + v;
  return { x: h.x + Math.cos(a) * u + Math.sin(a) * front, z: h.z - Math.sin(a) * u + Math.cos(a) * front, yaw: a };
};
/** Odamlarga yaqin kamera: uchastka old chetidan v metrda, uyga qarab. */
const near = (v, height, u = 0, turn = 0) => (c) => { const p = plotPoint(c.house, u, v); return { x: p.x, z: p.z, yaw: p.yaw + turn, height }; };
/** Aniq kamera (director.pose): nishon — uchastkaga nisbatan (u, v), th m balandlikda; kamera nishondan dist m uzoqda, up m balandda,
 *  turn burchakda (0 — ko'cha tomondan uyga qarab). */
const cam = (u, v, dist, up, turn = 0, th = 1.2) => (c) => {
  const t = plotPoint(c.house, u, v);
  const a = t.yaw + turn;
  return { x: t.x + Math.sin(a) * dist, y: up, z: t.z + Math.cos(a) * dist, tx: t.x, ty: th, tz: t.z };
};
/** Birga-kadrlar kunduzi (oltin soat haqiqiy vaqtga bog'liq — kadr vaqt o'tishi bilan qorong'ilashmasin). */
const DAY = 0.55;
const ODAMLAR = {
  hovli: [P('dostim', -2.5, -6, 5, 0.6), P('qoshnim', 0.5, -4.5, 4, 0.5), P('sening_niking', 1.6, -7.5, 3, 0.2)],
  kocha: [P('sening_niking', -4, 3, 1, Math.PI / 2), P('dostim', -1.3, 3.6, 3, 0.4), P('qoshnim', 1.3, 3, 1, -Math.PI / 2), P('mahalla_boshi', 3.8, 3.6, 0, 0)],
  mashina: [P('dostim', -3.5, 6, 13, Math.PI / 2), P('qoshnim', 3.5, 6.5, 15, -Math.PI / 2), P('sening_niking', -0.8, 3, 3, 0.3), P('opajon_uyi', 1.4, 3.2, 1, -Math.PI / 2)],
  tun: [P('sening_niking', -4, 3, 1, Math.PI / 2), P('dostim', -1.3, 3.6, 3, 0.4), P('qoshnim', 1.3, 3, 4, 0), P('mahalla_boshi', 3.8, 3.6, 0, 0)],
  mehmon: [P('sening_niking', 0, 1.5, 3, Math.PI)],
};
Object.assign(KADRLAR, {
  'birga-hovli': { day: DAY, at: near(-5, 12), pose: cam(0, -5.5, 9, 7.5, -0.5, 1.2), photo: A('mid'), prep: { tier: 5, decor: 'full', nick: 'opajon_uyi', label: 'plain' }, nicks: 'one', people: ODAMLAR.hovli },
  'birga-kocha': { day: DAY, at: near(4, 12), pose: cam(0, 3.2, 14, 4, 0.3, 2.4), photo: A('mid'), prep: { tier: 4, nick: 'qoshnim' }, nicks: 'none', people: ODAMLAR.kocha },
  'birga-mashina': { day: DAY, at: near(5, 12), pose: cam(0, 4.5, 11, 4.5, 0.35, 1.6), photo: A('mid'), prep: { tier: 4, nick: 'qoshnim' }, nicks: 'none', people: ODAMLAR.mashina },
  'birga-tun': { at: near(4, 12), pose: cam(0, 3.2, 14, 4, 0.3, 2.4), photo: D('mid'), prep: { tier: 5, nick: 'qoshnim' }, nicks: 'none', people: ODAMLAR.tun },
  'birga-mehmon': { day: DAY, at: near(0, 14), pose: cam(0, -3, 15, 6.5, 0.15, 3), photo: A('low'), prep: { tier: 5, decor: 'full', nick: 'dostim_uyi', label: 'gold', hearts: 12 }, nicks: 'one', people: ODAMLAR.mehmon },
  'birga-mehmon-2': { day: DAY, at: near(0, 14), pose: cam(0, -3, 16, 8, 0.3, 6), photo: A('low'), prep: { tier: 5, decor: 'full', nick: 'dostim_uyi', label: 'gold', hearts: 12 }, nicks: 'one', people: ODAMLAR.mehmon },
});

/** Bezakli hovli (5-level): yangi bezaklar — mashina, basseyn, stol, daraxtlar, gulzor, kuchuk, chiroqlar. */
const FULL_DECOR = ['garaj_oldi:avto_sedan', 'old_hovli_chap:dam_basseyn', 'old_hovli_ong:dam_stol', 'burchak_1:daraxt_olma', 'burchak_2:daraxt_gilos', 'burchak_3:daraxt_palma', 'darvoza_yoni:gul_zor', 'p1:pet_dog', 'lamps:light_lamps', 'path:path_stone', 'fence:fence_ornate', 'gate:gate_carved'];

const shootFrames = async (browser, ids) => {
  const ctx = await browser.newContext({ viewport: { width: 540, height: 675 }, deviceScaleFactor: 2 });
  // Jonli server ulanmaydi: uning yangilanishi soxta o'yinchilarni o'chirib yuboradi (faqat shu brauzerda).
  await ctx.routeWebSocket(/socket.io/, () => undefined);
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'high'); localStorage.setItem('intro', '1'); localStorage.setItem('theme', 'dark'); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('sahifa xatosi:', e.message));
  await page.goto(SITE);
  await page.locator('.topbar').waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => window.__app.getState().houses.size > 50, null, { timeout: 60_000 });
  // Niklar umumiy so'zlarga almashtiriladi (faqat shu brauzerda).
  await page.evaluate((nicks) => {
    const s = window.__app.getState();
    window.__named = new Map([...s.houses].map(([id, h], i) => [id, { ...h, nick: nicks[i % nicks.length], badge: null, hearts: 0 }]));
  }, NICKS);
  const c = await page.evaluate(() => {
    const s = window.__app.getState();
    const pts = [...s.houses.keys()].map((id) => s.plotById.get(id)).filter((p) => p && p.type === 'hovli');
    let best = pts[0];
    let n = 0;
    for (const a of pts) { const k = pts.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 45).length; if (k > n) { n = k; best = a; } }
    const open = new Set(s.boot.districts.filter((d) => d.open).map((d) => d.id));
    const free = s.plan.plots.filter((p) => p.type === 'hovli' && open.has(p.districtId) && !s.houses.has(p.id)).sort((a, b) => Math.hypot(a.x - best.x, a.z - best.z) - Math.hypot(b.x - best.x, b.z - best.z))[0];
    return { spot: { x: best.x, z: best.z }, house: { id: best.id, x: best.x, z: best.z, rot: best.rot, w: best.w, d: best.d }, free: { id: free.id, x: free.x, z: free.z } };
  });
  const base = await page.evaluate((id) => window.__named.get(id), c.house.id);
  for (const id of ids) {
    const k = KADRLAR[id];
    if (!k) throw new Error(`Noma’lum kadr: ${id}`);
    const prep = k.prep ? { ...base, ...k.prep, decor: k.prep.decor === 'full' ? FULL_DECOR : k.prep.decor ?? base.decor } : base;
    await page.evaluate(([hid, h, mode]) => {
      const m = new Map([...window.__named].map(([id, x]) => [id, mode === 'all' ? x : { ...x, nick: null }]));
      m.set(hid, mode === 'none' ? { ...h, nick: null } : h);
      window.__app.setState({ houses: m });
    }, [c.house.id, prep, k.nicks ?? 'none']);
    await page.evaluate((p) => window.__app.setState({ isPhoto: true, panel: null, photo: { format: '4:5', hasLink: false, hasSign: false, showMarks: false, ...p } }), k.photo);
    if (k.build) {
      // Qurilish effekti: bo'sh joyga "sening_niking" uyi ko'tarilmoqda (kamera o'zi uchib boradi).
      await page.evaluate(([plot, h]) => { const s = window.__app.getState(); const m = new Map(s.houses); m.set(plot, { ...h, plot, nick: 'sening_niking', tier: 1, decor: [] }); window.__app.setState({ houses: m }); window.__build(plot, 1); }, [c.free.id, base]);
      // Uchish tugagach kamera uyga yaqinroq; uy chang ichida paydo bo'lgan payt (~2,2 s).
      await page.waitForTimeout(1200);
      await page.evaluate((v) => Object.assign(window.__city, { view: v, flight: null }), { x: c.free.x, z: c.free.z, yaw: 0.75, height: 20 });
      await page.waitForTimeout(BUILD_SHOT_MS - 1200);
    } else {
      await page.evaluate((list) => {
        window.__remotes.clear();
        for (const [i, r] of list.entries()) window.__remotes.set(`soxta${i}`, { id: `soxta${i}`, nick: r.nick, look: {}, x: r.x, z: r.z, yaw: r.yaw, tx: r.x, tz: r.z, tyaw: r.yaw, anim: r.a });
      }, (k.people ?? []).map((p) => { const q = plotPoint(c.house, p.u, p.v); return { nick: p.nick, x: q.x, z: q.z, yaw: q.yaw + p.f, a: p.a }; }));
      await page.evaluate(([v, pose, day]) => { window.__setMode('city'); Object.assign(window.__city, { view: v, flight: null }); window.__director.pose = pose; window.__director.dayFraction = day; }, [k.at(c), k.pose ? k.pose(c) : null, k.day ?? null]);
      await page.waitForTimeout(2600);
    }
    const b64 = await page.evaluate(async () => {
      const canvas = window.__shot();
      const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.94));
      const a = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
      return btoa(s);
    });
    writeFileSync(path.join(FRAMES, `${id}.jpg`), Buffer.from(b64, 'base64'));
    console.log(`kadr: ${id}`);
    // Qurilish tugashini kutadi (keyingi kadrlarga xalaqit bermasin).
    if (k.build) await page.waitForFunction(() => window.__app.getState().building === null, null, { timeout: 15_000 }).catch(() => undefined);
  }
  await ctx.close();
};

// ---------- 2b. Sayt oynalari (telefon ramkasi uchun): haqiqiy oyna, umumiy niklar ----------
const MSG = (nick, text, min) => ({ nick, text, min });
const CHAT_LINES = [MSG('qoshnim', 'Salom qo‘shnilar!', 14), MSG('opajon_uyi', 'Kim basseyn qurdi? Zo‘r chiqibdi', 11), MSG('dostim', 'Kechqurun markazda uchrashamizmi?', 7), MSG('mahalla_boshi', 'Albatta, soat 8 da favvora oldida', 5), MSG('sening_niking', 'Uyimga mehmonga keling', 2)];
/** Soxta kirgan odam (faqat shu brauzerda): mahalla chati ko'rinsin. */
const fakeProfile = (plot) => ({ id: 'soxta', login: 'sening_niking', instagram: 'sening_niking', role: 'user', perms: [], badges: [], avatar: {}, telegram: true, coins: 1250, ref: 'soxta', free_used: true, wants_news: false, serials: {}, streak: 1, daily_done: true, daily_next: null, channel_paid: true, owner: false, sent_today: 0, treasures_today: 0, invited: 0,
  plots: [{ plot, status: 'owned', tier: 4, decor: [], address: '', label: 'plain', bio: null }], decor: {}, transfers: [], notes: [] });
export const OYNALAR = {
  'oyna-chat': async (page, c) => {
    const district = await page.evaluate((id) => window.__app.getState().plotById.get(id).districtId, c.house.id);
    const now = Date.now();
    const lines = CHAT_LINES.map((m, i) => ({ id: `s${i}`, channel: district, nick: m.nick, author: `a${i}`, text: m.text, at: now - m.min * 60_000 }));
    await page.evaluate(([p, chat]) => window.__app.setState({ profile: p, authState: 'user', chat, panel: { kind: 'chat' }, trail: [] }), [fakeProfile(c.house.id), lines]);
    await page.getByRole('button', { name: /Mahalla/ }).first().click();
  },
};
const shootWindows = async (browser, ids, c0) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.routeWebSocket(/socket.io/, () => undefined);
  await ctx.addInitScript(() => { localStorage.setItem('quality', 'high'); localStorage.setItem('intro', '1'); localStorage.setItem('lang', 'uz'); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('sahifa xatosi:', e.message));
  await page.goto(SITE);
  await page.locator('.topbar').waitFor({ timeout: 60_000 });
  await page.waitForFunction(() => window.__app.getState().houses.size > 50, null, { timeout: 60_000 });
  // Fondagi uy niklari ham umumiy so'zlarga (demo_… ko'rinmasin).
  await page.evaluate((nicks) => { const s = window.__app.getState(); window.__app.setState({ houses: new Map([...s.houses].map(([id, h], i) => [id, { ...h, nick: nicks[i % nicks.length], badge: null }])) }); }, NICKS);
  const c = c0 ?? await page.evaluate(() => { const s = window.__app.getState(); const id = [...s.houses.keys()].find((k) => s.plotById.get(k)?.type === 'hovli'); return { house: { id } }; });
  for (const id of ids) {
    const fn = OYNALAR[id];
    if (!fn) throw new Error(`Noma’lum oyna: ${id}`);
    await fn(page, c);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(FRAMES, `${id}.png`) });
    console.log(`oyna: ${id}`);
  }
  await ctx.close();
};

/** Matndagi `{plan.mahallalar}` — bosh rejadan (qo'lda yozilmaydi). */
const PLAN_FACTS = (() => { const p = JSON.parse(readFileSync(path.join(root, 'packages/shared/data/masterplan.json'), 'utf8')); return { mahallalar: p.districts.length }; })();
export const fillPlan = (text, facts = PLAN_FACTS) => String(text ?? '').replace(/\{plan\.(\w+)\}/g, (_, k) => { if (!(k in facts)) throw new Error(`Bosh reja qiymati topilmadi: plan.${k}`); return String(facts[k]); });

// ---------- 3. Slaydlar ----------
const renderSlides = async (browser, posts, coins) => {
  const ctx = await browser.newContext({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const tmp = path.join(tmpdir(), 'cityland-insta');
  mkdirSync(tmp, { recursive: true });
  const firsts = [];
  for (const post of posts) {
    const dir = path.join(OUT, 'postlar', post.id);
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    for (const [i, s] of post.slides.entries()) {
      const screen = s.ekran?.startsWith('oyna-') ? pathToFileURL(path.join(FRAMES, `${s.ekran}.png`)).href : undefined;
      const html = slideHtml(s, { frame: pathToFileURL(path.join(FRAMES, `${s.kadr}.jpg`)).href, screen });
      const file = path.join(tmp, 'slayd.html');
      writeFileSync(file, html);
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((im) => im.complete));
      const out = path.join(dir, `${i + 1}.png`);
      await page.screenshot({ path: out });
      if (i === 0) firsts.push(out);
    }
    console.log(`post ${post.id}: ${post.slides.length} slayd`);
  }
  // 3×3 to'r: 9 postning bosh slaydlari.
  const grid = path.join(tmp, 'tor.html');
  writeFileSync(grid, gridHtml(firsts.map((f) => pathToFileURL(f).href)));
  await page.setViewportSize({ width: 1080, height: 1352 });
  await page.goto(pathToFileURL(grid).href);
  await page.waitForFunction(() => [...document.images].every((im) => im.complete));
  await page.screenshot({ path: path.join(OUT, 'korinish.png'), fullPage: true });
  await ctx.close();
};

// ---------- 4. Izohlar (post matni) ----------
const writeCaptions = (posts) => {
  const lines = ['# Postlar izohlari (avtomatik — `matnlar.md` dan; `npm run insta`)', ''];
  for (const p of posts) lines.push(`## ${p.id} · ${p.title}`, '', p.izoh, '', p.xeshteglar, '', `Slaydlar: \`postlar/${p.id}/1.png\` … \`${p.slides.length}.png\``, '');
  writeFileSync(path.join(OUT, 'izohlar.md'), lines.join('\n'));
};

/** Matndagi `{coins.…}` → sozlamadagi raqam (izoh, sarlavha, matn, raqam). */
export const fillPosts = (posts, coins) => posts.map((p) => ({
  ...p, izoh: fillPlan(fillCoins(p.izoh, coins)), slides: p.slides.map((s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, fillPlan(fillCoins(v, coins))]))),
}));

const main = async () => {
  const { coins, source } = await loadCoins(root);
  console.log(`Tanga qiymatlari: ${source}`);
  const posts = fillPosts(parsePosts(readFileSync(path.join(OUT, 'matnlar.md'), 'utf8')), coins);
  mkdirSync(FRAMES, { recursive: true });
  const need = [...new Set(posts.flatMap((p) => p.slides.map((s) => s.kadr)))];
  const missing = need.filter((id) => isFresh || !existsSync(path.join(FRAMES, `${id}.jpg`)));
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  try {
    if (missing.length) await shootFrames(browser, missing);
    const screens = [...new Set(posts.flatMap((p) => p.slides.map((s) => s.ekran).filter((e) => e?.startsWith('oyna-'))))].filter((id) => isFresh || !existsSync(path.join(FRAMES, `${id}.png`)));
    if (screens.length) await shootWindows(browser, screens);
    await renderSlides(browser, posts, coins);
  } finally {
    await browser.close();
  }
  writeCaptions(posts);
  console.log(`Tayyor: ${posts.length} post, ${posts.reduce((n, p) => n + p.slides.length, 0)} slayd → docs/insta/postlar, docs/insta/korinish.png`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
