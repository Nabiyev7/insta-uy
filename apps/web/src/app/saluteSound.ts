/** 47-qadam: salyut ovozi — koddan (WebAudio, fayl yo'q): raketa hushtagi, portlash (past shovqin), chirsillash. Sayt ovozi o'chiq bo'lsa — jim. */
import { audioOut } from './audio.ts';

const noiseCache = new Map<number, AudioBuffer>();
const noise = (c: AudioContext, seconds: number): AudioBuffer => {
  const key = Math.round(seconds * 100);
  const hit = noiseCache.get(key);
  if (hit && hit.sampleRate === c.sampleRate) return hit;
  const b = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * seconds)), c.sampleRate);
  const ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / ch.length) ** 2;
  noiseCache.set(key, b);
  return b;
};
/** Juda past ovozlar umuman chalinmaydi. */
const QUIET = 0.02;

export const playWhistle = (gain: number): void => {
  const o = audioOut();
  if (!o || gain < QUIET) return;
  const { ctx, out } = o;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime;
  osc.type = 'sine';
  osc.frequency.setValueAtTime(900, t);
  osc.frequency.exponentialRampToValueAtTime(2200, t + 0.9);
  g.gain.setValueAtTime(0.05 * gain, t);
  g.gain.linearRampToValueAtTime(0, t + 1);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + 1);
};

/** Portlash: past chastotali shovqin, keyin chirsillash (tolda — uzunroq). */
export const playBoom = (gain: number, crackles: number): void => {
  const o = audioOut();
  if (!o || gain < QUIET) return;
  const { ctx, out } = o;
  const s = ctx.createBufferSource();
  s.buffer = noise(ctx, 1.2);
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 700;
  const g = ctx.createGain();
  g.gain.value = 0.6 * gain;
  s.connect(f).connect(g).connect(out);
  s.start();
  for (let n = 0; n < crackles; n++) {
    const c = ctx.createBufferSource();
    c.buffer = noise(ctx, 0.03);
    const cg = ctx.createGain();
    cg.gain.value = 0.12 * gain;
    c.connect(cg).connect(out);
    c.start(ctx.currentTime + 0.35 + Math.random() * 1.4);
  }
};
