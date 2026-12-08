/** Yuklash ketma-ketligi va fon ishlari. */
import { loadKit } from '../world/kit.ts';
import { goToPlot, nearestFree } from './actions.ts';
import { isTelegramLaunch, startMiniApp } from './telegram.ts';
import { onSession, rpc, supabase } from './api.ts';
import { startAudio } from './audio.ts';
import { applyLoginLink } from './login.ts';
import { connectMultiplayer, isLiveConnected } from './multiplayer.ts';
import { getApp, loadPlan, openPanel, openRoot, refreshBoot, refreshCatalog, loadSalutes, refreshHouses, refreshLots, refreshProfile, setApp, setting, toast, write } from './store.ts';
import { civicById } from '../../../../packages/shared/src/index.ts';
import { lotSpots } from '../logic/lots.ts';
import { viewOfPoint } from '../logic/cityCamera.ts';
import { flyTo } from './modes.ts';
import { newNeighbourNick } from '../logic/lively.ts';
import { jittered } from '../logic/cityDelta.ts';
import { translate } from './i18n.ts';
import { exposeVideoApi } from './videoMode.ts';

/** Uylar 2 daqiqada, umumiy sozlamalar 5 daqiqada (bepul tarif: Workers kuniga 100 000 so'rov — YUKLAMA-HISOBOT.md). */
const REFRESH_MS = 120_000;
/** Hamma bir vaqtda so'ramasin (20-qadam D): ±10 s. */
const REFRESH_JITTER_MS = 10_000;
const BOOT_EVERY = 3;
let ticks = 0;
const PING_MS = 45_000;

const hasWebgl2 = (): boolean => document.createElement('canvas').getContext('webgl2') !== null;

const bump = (share: number): void => setApp((s) => ({ progress: Math.min(1, s.progress + share) }));

import { rememberSource, sendSource, startAnalytics } from './analytics.ts';
import { countVisit } from './install.ts';
import { playIntro } from './intro.ts';

const params = new URLSearchParams(location.search);
export const isVideoMode = params.has('video');

/** Bot havolalari: ?til=uz|ru — bot tili (sayt tili shu bo'ladi). */
const applyLang = (): void => {
  const til = params.get('til');
  if (til !== 'uz' && til !== 'ru') return;
  write('lang', til);
  document.documentElement.lang = til;
  setApp({ lang: til });
};
/** Bot menyusidagi Mini App tugmalari: ?panel=uyim | dokon | uyolish. */
const openWanted = (): void => {
  const wanted = params.get('panel');
  const s = getApp();
  if (wanted === 'dokon') openPanel({ kind: 'shop' });
  if (wanted === 'qoidalar') openPanel({ kind: 'rules' });
  if (wanted === 'uyim') {
    const plot = s.profile?.plots[0]?.plot;
    if (plot) goToPlot(plot);
    else openPanel({ kind: 'me' });
  }
  // Uyi yo'q odam: bo'sh joylar xaritasi (eng yaqin bo'sh joy belgilangan).
  if (wanted === 'uyolish') {
    const id = nearestFree();
    if (id) goToPlot(id, true);
    openPanel({ kind: 'map' });
  }
};

/** 36-qadam: ?bino=M1_maktab — o'sha bino (auksion) oynasi, kamera binoga. */
const LOT_VIEW_HEIGHT = 60;
const openLot = (id: string | null): void => {
  if (!id || !/^[A-Za-z0-9_]{1,16}$/.test(id)) return;
  const plan = getApp().plan;
  const spot = plan ? lotSpots(plan).get(id) : undefined;
  if (!spot) return;
  flyTo(viewOfPoint(spot.x, spot.z, 0, LOT_VIEW_HEIGHT));
  openRoot(civicById(id) ? { kind: 'civic', id } : id.startsWith('B') ? { kind: 'commerce', id } : { kind: 'lot', id });
};
/** ?uy=P0001 — o'sha uyga teleport; ?ref= — taklif kodi. */
const applyLink = (): void => {
  applyLang();
  const ref = params.get('ref');
  if (ref && /^[0-9a-f]{6,16}$/.test(ref)) {
    try {
      sessionStorage.setItem('ref', ref);
    } catch {
      // maxfiy rejim: taklif kodi shu seansda saqlanmaydi
    }
  }
  goToPlot(params.get('uy') ?? '', true);
  openLot(params.get('bino'));
  if (!isVideoMode) playIntro(params.get('uy'));
  countVisit();
  rememberSource(params.get('from'));
};

export const start = async (): Promise<void> => {
  document.documentElement.lang = getApp().lang;
  setApp({ stage: 'loading', progress: 0, error: '' });
  if (!hasWebgl2()) {
    setApp({ stage: 'error', error: 'webgl' });
    return;
  }
  try {
    const [kit] = await Promise.all([
      loadKit(() => bump(0.28)), loadPlan().then(() => bump(0.16)), refreshBoot().then(() => bump(0.08)), refreshCatalog().then(() => bump(0.04)), refreshHouses('snap').then(() => bump(0.16)),
    ]);
    applyLink();
    void refreshLots();
    void loadSalutes();
    let seen = false;
    try {
      seen = localStorage.getItem('intro') === '1';
    } catch {
      // maxfiy rejim: yo'riqnoma har safar ko'rinadi
    }
    setApp({ kit, stage: isVideoMode || seen ? 'play' : 'intro' });
    if (isVideoMode) { exposeVideoApi(); return; }
    void applyLoginLink();
    // Telegram ichida (Mini App) — avtomatik kirish; keyin bot tugmasidagi oyna ochiladi.
    void startMiniApp(() => {
      void supabase.auth.getSession().then(({ data }) => {
        miniSignIn = false;
        if (data.session) return refreshProfile();
        setApp({ authState: 'guest' });
        return undefined;
      }).then(openWanted);
    });
    startAnalytics();
    await runBackground();
  } catch (error: unknown) {
    setApp({ stage: 'error', error: error instanceof Error ? error.message : 'load' });
  }
};

let newsAt = 0;
/** "@nik hozirgina uy oldi" — 3 soniya. */
const NEWS_SHOW_MS = 3000;
/** Yangi uy qurilganda boshqalar ekranida qisqa xabar (daqiqasiga ko'pi bilan 1 ta; admin sozlamasida o'chadi). */
const refreshCity = async (): Promise<void> => {
  const before = getApp().houses;
  await refreshHouses('snap');
  const s = getApp();
  if (!setting('lively_start', true) || s.isClean || s.isPhoto) return;
  const nick = newNeighbourNick(before, s.houses, new Set(s.profile?.plots.map((p) => p.plot) ?? []), newsAt, Date.now());
  if (!nick) return;
  newsAt = Date.now();
  toast(translate('justClaimed', s.lang).replace('{nick}', nick), false, NEWS_SHOW_MS);
};

const pinged = new Set<string>();
const pingOnce = (district: number): void => {
  const key = `${new Date().toISOString().slice(0, 10)}:${district}`;
  if (pinged.has(key)) return;
  pinged.add(key);
  void rpc('my_ping', { p_district: district }).catch(() => { pinged.delete(key); });
};

/** Telegram ichida (Mini App) kirish tugagunicha mehmon deb hisoblanmaydi ("+" uyi bor odamga bir lahzaga ham chiqmasin). */
let miniSignIn = isTelegramLaunch(location.hash) || Boolean(window.Telegram?.WebApp?.initData);
let isRunning = false;
const runBackground = async (): Promise<void> => {
  if (isRunning) return;
  isRunning = true;
  onSession((s) => {
    // Supabase qulfi ichida so'rov yubormaslik uchun navbatga qo'yiladi.
    setTimeout(() => {
      // Kirgan odamga uylar bir marta bazadan to'g'ridan-to'g'ri (o'z uyi darhol ko'rinsin); mehmon — snapshotdan.
      void (s ? refreshProfile().then(sendSource).then(() => Promise.all([refreshHouses('live'), refreshLots()])) : Promise.resolve(setApp({ profile: null, authState: miniSignIn ? 'unknown' : 'guest', lotRequests: new Set(), gifts: null })));
      void connectMultiplayer().catch(() => undefined);
    }, 0);
  });
  const refreshLoop = (): void => {
    setTimeout(() => {
      refreshLoop();
      if (document.hidden) return;
      ticks += 1;
      void Promise.allSettled([refreshCity(), refreshLots(), loadSalutes(), ...(ticks % BOOT_EVERY === 0 ? [refreshBoot()] : [])]);
    }, jittered(REFRESH_MS, REFRESH_JITTER_MS));
  };
  refreshLoop();
  setInterval(() => {
    const s = getApp();
    if (!s.profile && !document.hidden) void supabase.auth.getSession().then(({ data }) => (data.session ? refreshProfile() : undefined)).catch(() => undefined);
    // Kunlik faollik: jonli serverga ulangan bo'lsa — uni server o'zi to'plab yozadi (20-qadam D); aks holda kuniga har tuman uchun bir marta.
    if (s.profile && !document.hidden && !isLiveConnected()) pingOnce(s.district);
  }, PING_MS);
  if (getApp().isSound) addEventListener('pointerdown', startAudio, { once: true });
};
