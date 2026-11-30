/** Instagram slayd shabloni (21-qadam, egasi tanlagan "ARALASH" dizayni): 1080 × 1350, Montserrat.
 *  Ikki uslub: `xarita` — kechki osmon, shahar kadri, oltin nur yo'llar va belgilar; `open` — tepada rasm, pastda to'q panel va ulkan ingichka yozuv.
 *  `telefon` — bot ekrani (shu ranglarda). `chaqiriq` — oxirgi slayd, xarita uslubida. Namunalar: docs/chat/insta-dizayn/aralash/. */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { logoMark } from '../scripts/logo-mark.mjs';

const root = path.join(import.meta.dirname, '..');
const font = (f) => pathToFileURL(path.join(root, 'node_modules/@fontsource/montserrat/files', f)).href;
export const GOLD = '#d9a35a';
const WEIGHTS = [200, 300, 400, 600, 700, 800];
const LATIN = 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD';
const LATIN_EXT = 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C0, U+2113, U+2C60-2C7F, U+A720-A7FF';
const FONTS = WEIGHTS.flatMap((w) => [
  `@font-face { font-family: 'Montserrat'; font-weight: ${w}; src: url('${font(`montserrat-latin-${w}-normal.woff2`)}') format('woff2'); unicode-range: ${LATIN}; }`,
  `@font-face { font-family: 'Montserrat'; font-weight: ${w}; src: url('${font(`montserrat-latin-ext-${w}-normal.woff2`)}') format('woff2'); unicode-range: ${LATIN_EXT}; }`,
]).join('\n');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** `**qalin**` → <b>, `/` → yangi qator (matnlar.md da bitta qatorda yoziladi). */
const rich = (s) => esc(s).replace(/\s*\/\s*/g, '<br>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
const num = (s, dflt = 0) => { const n = Number(String(s ?? '').trim()); return Number.isFinite(n) ? n : dflt; };

const W = 1080;
const H = 1350;
/** Belgi yozuvi markazi chetdan kamida shuncha uzoq (kadrdan chiqmasin). */
const EDGE = 120;
/** Belgi va yozuvlar sarlavhaga tegmasin. */
const MIN_Y = 600;

const BASE = `
${FONTS}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${W}px; height: ${H}px; overflow: hidden; }
body { position: relative; font-family: 'Montserrat', sans-serif; color: #fff; background: #163a5c; -webkit-font-smoothing: antialiased; }
b { font-weight: 700; }
`;

// ---------- "Xarita" uslubi ----------
const MAP_CSS = `
.bg { position: absolute; left: 0; right: 0; height: ${H}px; background-size: cover; background-position: center bottom; filter: brightness(.62) saturate(.75) contrast(1.08); }
.sky { position: absolute; inset: 0; background: linear-gradient(to bottom, #1d4d77 0%, #2a5d84 22%, rgba(46,94,128,.92) 34%, rgba(60,100,128,.55) 46%, rgba(40,60,80,0) 60%), linear-gradient(to top, rgba(8,14,22,.55), rgba(8,14,22,0) 30%); }
.logo { position: absolute; top: 78px; left: 0; right: 0; display: flex; justify-content: center; align-items: center; gap: 22px; }
.wm { font-weight: 600; font-size: 82px; letter-spacing: -3px; line-height: .8; }
.wm small { display: block; font-size: 19px; font-weight: 600; letter-spacing: 8.6px; margin-top: 14px; padding-left: 6px; }
.hd { position: absolute; top: 240px; left: 60px; right: 60px; text-align: center; }
h1 { font-weight: 800; font-size: 58px; line-height: 1.14; letter-spacing: 1px; text-transform: uppercase; text-wrap: balance; }
.div { width: 390px; height: 2px; background: linear-gradient(90deg, transparent, ${GOLD}, transparent); margin: 30px auto 26px; }
.sub { font-size: 27px; font-weight: 400; line-height: 1.45; opacity: .95; }
.lb { position: absolute; font-weight: 600; font-size: 20px; letter-spacing: 1px; text-transform: uppercase; text-align: center; line-height: 1.2; transform: translateX(-50%); white-space: nowrap; text-shadow: 0 2px 8px rgba(0,0,0,.6); }
.lb.dim { opacity: .7; }
.big { position: absolute; font-weight: 700; font-size: 28px; background: rgba(10,14,22,.62); padding: 8px 20px; border: 1px solid rgba(243,193,120,.55); border-radius: 4px; white-space: nowrap; text-transform: uppercase; letter-spacing: 2px; transform: translateX(-50%); text-shadow: 0 0 18px rgba(255,190,100,.55), 0 2px 6px rgba(0,0,0,.6); }
`;
/** 28-qadam: yangi logotip belgisi (favicon bilan bir xil). */
const LOGO_SVG = (size) => logoMark(size);
const LOGO = `<div class="logo">${LOGO_SVG(96)}<div class="wm">cityland<small>U Z B E K I S T O N</small></div></div>`;

/** "x,y,matn" */
export const parsePin = (s) => {
  if (!s) return null;
  const [x, y, ...text] = String(s).split(',');
  return { x: num(x), y: num(y), text: text.join(',').trim() };
};
/** "x,y,balandlik,yozuv[,dim]; …" — yozuvda `/` yangi qator. */
export const parseMarks = (s) => String(s ?? '').split(';').map((m) => m.trim()).filter(Boolean).map((m) => {
  const [x, y, h, ...rest] = m.split(',');
  const isDim = rest.at(-1)?.trim() === 'dim';
  const text = (isDim ? rest.slice(0, -1) : rest).join(',').trim();
  return { x: num(x), y: num(y), h: num(h, 60), text, isDim };
});
export const parseRoutes = (s) => String(s ?? '').split(';').map((d) => d.trim()).filter((d) => /^M[-\d .,CLQSTHVZcmlqsthvz]+$/.test(d));

/** Belgi yozuvi o'rni: oq chiziq uchidan ~30 px yuqorida (2 qatorli bo'lsa yana 24 px), kadr chetidan ≥ 120 px, y ≥ MIN_Y. */
export const markLabel = (m) => {
  const lines = m.text.split('/').length;
  const top = m.y - m.h - 30 - (lines - 1) * 24;
  return { left: Math.min(W - EDGE, Math.max(EDGE, m.x)), top: Math.max(MIN_Y, top), lines };
};

const mapSvg = (routes, pin, marks) => {
  let s = `<svg style="position:absolute;inset:0" width="${W}" height="${H}"><defs><filter id="gl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><filter id="gs"><feGaussianBlur stdDeviation="2"/></filter><radialGradient id="rg"><stop offset="0" stop-color="#ffe7b8" stop-opacity=".9"/><stop offset="1" stop-color="#f3a640" stop-opacity="0"/></radialGradient></defs>`;
  for (const d of routes) s += `<path d="${d}" fill="none" stroke="#ffb54a" stroke-width="14" opacity=".55" filter="url(#gl)"/><path d="${d}" fill="none" stroke="#ffd79a" stroke-width="4" filter="url(#gs)"/><path d="${d}" fill="none" stroke="#fff6e4" stroke-width="2"/>`;
  for (const { x, y, h } of marks) s += `<ellipse cx="${x}" cy="${y}" rx="34" ry="11" fill="none" stroke="#ffd79a" stroke-width="2" opacity=".8"/><ellipse cx="${x}" cy="${y}" rx="18" ry="6" fill="url(#rg)"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - h}" stroke="#fff" stroke-width="2" opacity=".85"/><circle cx="${x}" cy="${y - h}" r="5" fill="#fff"/>`;
  if (pin) {
    const { x, y } = pin;
    s += `<ellipse cx="${x}" cy="${y}" rx="120" ry="34" fill="none" stroke="#ffcf87" stroke-width="3" filter="url(#gs)"/><ellipse cx="${x}" cy="${y}" rx="70" ry="20" fill="none" stroke="#ffe2b0" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="60" ry="18" fill="url(#rg)"/>`
      + `<g transform="translate(${x},${y})"><path d="M0 0 C-14 -26 -46 -52 -46 -92 A46 46 0 1 1 46 -92 C46 -52 14 -26 0 0Z" fill="rgba(40,30,15,.35)" stroke="#ffc36a" stroke-width="6" filter="url(#gs)"/><path d="M0 0 C-14 -26 -46 -52 -46 -92 A46 46 0 1 1 46 -92 C46 -52 14 -26 0 0Z" fill="none" stroke="#ffe6bf" stroke-width="2.5"/><circle cx="0" cy="-92" r="26" fill="#fff" filter="url(#gs)"/><circle cx="0" cy="-92" r="40" fill="url(#rg)"/></g>`;
  }
  return `${s}</svg>`;
};

const mapSlide = (s, frame) => {
  const pin = parsePin(s.pin);
  const marks = parseMarks(s.belgilar);
  const routes = parseRoutes(s.yollar);
  const shift = num(s.shift, 240);
  const labels = marks.map((m) => { const p = markLabel(m); return `<div class="lb${m.isDim ? ' dim' : ''}" style="left:${p.left}px;top:${p.top}px">${rich(m.text)}</div>`; }).join('');
  const pinLabel = pin?.text ? `<div class="big" style="left:${Math.min(W - EDGE, Math.max(EDGE, pin.x))}px;top:${pin.y + 35}px">${esc(pin.text)}</div>` : '';
  return `<style>${MAP_CSS}</style><div class="bg" style="background-image:url('${frame}');top:${shift}px"></div><div class="sky"></div>${mapSvg(routes, pin, marks)}${labels}${pinLabel}${LOGO}`
    + `<div class="hd"><h1>${rich(s.sarlavha)}</h1><div class="div"></div><p class="sub">${rich(s.matn)}</p></div>`;
};

// ---------- "Open House" uslubi (27-qadamdan: katta yozuv to'liq panel ichida, rasm 0–600) ----------
export const OPEN = { photo: 600, w1: 660, w2: 785, size: 104 };
const OPEN_CSS = `
body { background: #121826; }
.ph { position: absolute; left: 0; right: 0; top: 0; height: ${OPEN.photo}px; background-size: cover; background-position: center 45%; filter: saturate(.8) contrast(1.06) brightness(.9); }
.ph::after { content: ''; position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(40,70,120,.35), rgba(40,70,120,0) 45%); }
.word { position: absolute; left: 76px; font-weight: 200; font-size: ${OPEN.size}px; line-height: 1; text-transform: uppercase; white-space: nowrap; }
.word .ap { letter-spacing: 0; }
.w1 { top: ${OPEN.w1}px; } .w2 { top: ${OPEN.w2}px; }
.tag { position: absolute; left: 80px; top: 945px; color: #e7c48c; font-weight: 600; font-size: 22px; letter-spacing: 5px; text-transform: uppercase; }
.adr { position: absolute; left: 80px; right: 80px; top: 1000px; font-weight: 300; font-size: 38px; line-height: 1.45; letter-spacing: 1px; text-transform: uppercase; }
.st { position: absolute; left: 80px; top: 1195px; display: flex; gap: 64px; font-weight: 600; font-size: 21px; letter-spacing: 5px; text-transform: uppercase; }
.st b { display: block; margin-bottom: 28px; }
.brand { position: absolute; right: 76px; bottom: 62px; display: flex; align-items: center; gap: 34px; }
.vr { width: 1px; height: 140px; background: rgba(255,255,255,.55); }
.br { text-align: center; font-weight: 500; font-size: 17px; letter-spacing: 4px; line-height: 1.5; }
`;
/** 1 qatorda ≤ 7 harf — 22 px oraliq; uzunroq so'zda oraliq kamayadi (1080 px ga sig'sin). Tutuq belgisi harf hisoblanmaydi. */
export const wordSpacing = (word) => {
  const n = [...String(word ?? '').replace(/[‘’]/g, '')].length;
  return n <= 7 ? 22 : Math.max(4, 22 - (n - 7) * 6);
};
/** Katta yozuvda tutuq belgisi oldingi harfga yopishadi ("O‘YNA" — "O ‘ Y N A" emas). */
export const glueMarks = (html) => html.replace(/([^\s>])([‘’])/g, '<span class="ap">$1</span>$2');
/** "1 Havola; 2 Nik; 3 Uy" → [[1, Havola], …] (birinchi so'z — raqam). */
export const parseStats = (s) => String(s ?? '').split(';').map((x) => x.trim()).filter(Boolean).map((x) => { const m = /^(\S+(?: \d{3})*)\s+(.*)$/.exec(x); return m ? [m[1], m[2]] : [x, '']; });

const openSlide = (s, frame) => {
  const stats = parseStats(s.raqamlar).map(([a, b]) => `<div><b>${esc(a)}</b>${esc(b)}</div>`).join('');
  const word = (w, cls) => `<div class="word ${cls}" style="letter-spacing:${wordSpacing(w)}px">${glueMarks(esc(w))}</div>`;
  return `<style>${OPEN_CSS}</style><div class="ph" style="background-image:url('${frame}');background-position:center ${num(s.fokus, 45)}%"></div>${word(s.soz1, 'w1')}${word(s.soz2, 'w2')}`
    + `<div class="tag">${esc(s.oltin)}</div><div class="adr">${rich(s.matn)}</div><div class="st">${stats}</div>`
    + `<div class="brand"><div class="vr"></div><div class="br">${LOGO_SVG(64)}<br>CITYLAND<br>UZ</div></div>`;
};

// ---------- Telefon (bot ekrani) ----------
const PHONE_CSS = `
body { background: #121826; }
.ph { position: absolute; inset: 0; background-size: cover; background-position: center; filter: brightness(.35) saturate(.6) blur(4px); }
.hd { position: absolute; top: 96px; left: 60px; right: 60px; text-align: center; }
h1 { font-weight: 800; font-size: 54px; line-height: 1.14; letter-spacing: 1px; text-transform: uppercase; }
.div { width: 390px; height: 2px; background: linear-gradient(90deg, transparent, ${GOLD}, transparent); margin: 26px auto 22px; }
.sub { font-size: 27px; font-weight: 400; line-height: 1.45; }
.phone { position: absolute; left: 50%; top: 430px; transform: translateX(-50%); width: 560px; height: 800px; border-radius: 64px; background: #0e1621; border: 12px solid #1e2732; box-shadow: 0 40px 90px rgba(0,0,0,.55); overflow: hidden; }
.phone header { height: 110px; padding: 34px 30px 0; display: flex; align-items: center; gap: 18px; background: #17212b; font-size: 30px; font-weight: 700; }
.phone header i { width: 58px; height: 58px; border-radius: 50%; background: #e7c48c; display: grid; place-items: center; color: #1b1406; font-style: normal; font-size: 24px; font-weight: 800; }
.phone header small { display: block; font-size: 22px; font-weight: 400; opacity: .6; }
.chat { padding: 26px 22px; display: flex; flex-direction: column; gap: 16px; }
.msg { max-width: 82%; padding: 18px 22px; border-radius: 26px; font-size: 25px; line-height: 1.32; }
.msg.bot { background: #182533; border-bottom-left-radius: 8px; }
.msg.me { align-self: flex-end; background: #2b5278; border-bottom-right-radius: 8px; }
.buttons { display: grid; gap: 10px; max-width: 82%; }
.scr { display: block; width: 100%; height: 100%; object-fit: cover; object-position: bottom; }
.buttons span { display: block; text-align: center; padding: 16px; border-radius: 18px; background: #24384c; font-size: 24px; font-weight: 700; }
`;
const CHATS = {
  start: `<div class="msg me">/start</div>
    <div class="msg bot">Xush kelibsiz! CityLand UZ — Instagram obunachilari shahri.<br><br>Instagram nikingizni Instagram’dagidek to‘liq va aniq yozing.</div>`,
  nik: `<div class="msg me">sening_niking</div>
    <div class="msg bot">Shu to‘g‘rimi? instagram.com/sening_niking</div>
    <div class="buttons"><span>Ha, to‘g‘ri</span><span>Qayta yozish</span></div>
    <div class="msg bot">Tayyor! Akkaunt ochildi. Pastdagi «Shahar» tugmasini bosing.</div>`,
};
/** `ekran: oyna-…` — saytning haqiqiy oynasi skrinshoti (build.mjs → OYNALAR) telefon ichida; aks holda bot suhbati. */
const phoneScreen = (s, screen) => (screen ? `<img class="scr" src="${screen}" alt="" style="object-position:${s.ekranjoy === 'tepa' ? 'top' : 'bottom'}">` : `<header><i>CL</i><div>CityLand UZ<small>bot</small></div></header><div class="chat">${CHATS[s.ekran] ?? ''}</div>`);
const phoneSlide = (s, frame, screen) => `<style>${PHONE_CSS}</style><div class="ph" style="background-image:url('${frame}')"></div>`
  + `<div class="hd"><h1>${rich(s.sarlavha)}</h1><div class="div"></div><p class="sub">${rich(s.matn)}</p></div>`
  + `<div class="phone">${phoneScreen(s, screen)}</div>`;

// ---------- Oxirgi slayd (chaqiriq) — xarita uslubida, namunadagi joylashuv ----------
export const CTA_DEFAULT = {
  kadr: 'tepa-oltin', shift: '330', pin: '720,800,Bosh maydon',
  belgilar: '300,900,70,Uchastkalar; 960,690,40,Yangi mahalla,dim',
  yollar: 'M720 800 C 600 790, 450 840, 300 900; M720 800 C 820 760, 900 720, 960 690; M720 800 C 740 920, 760 1100, 800 1400',
  sarlavha: 'Uyingiz / sizni kutmoqda', matn: "Bio’dagi havola → **@Citylanduz_bot** / Ro‘yxatdan o‘tish — 10 soniya.",
};
/** Bo'sh qiymat — sukutdagisi qoladi; `-` — shu maydon yo'q (masalan `pin: -`, boshqa kadrda sukutdagi belgilar noto'g'ri joyga tushmasin). */
const ctaSlide = (s, frame) => mapSlide(Object.fromEntries(Object.entries({ ...CTA_DEFAULT, ...Object.fromEntries(Object.entries(s).filter(([, v]) => v !== '')) }).map(([k, v]) => [k, v === '-' ? '' : v])), frame);

// ---------- Juft (29-qadam): bir uyning ikki kadri yonma-yon (masalan oltin soat va tun) ----------
const PAIR_CSS = `
body { background: #121826; }
.pair { position: absolute; top: 560px; left: 50px; right: 50px; display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
.pair figure { margin: 0; }
.pair img { width: 100%; height: 640px; object-fit: cover; border-radius: 28px; display: block; box-shadow: 0 30px 70px rgba(0,0,0,.45); }
.pair figcaption { margin-top: 18px; text-align: center; font-weight: 600; font-size: 24px; letter-spacing: 5px; text-transform: uppercase; color: #e7c48c; }
`;
const pairSlide = (s, frame, _screen, frame2) => `<style>${MAP_CSS}${PAIR_CSS}</style><div class="bg" style="background-image:url('${frame}');top:0;filter:blur(6px) brightness(.4)"></div>${LOGO}`
  + `<div class="hd"><h1>${rich(s.sarlavha)}</h1><div class="div"></div><p class="sub">${rich(s.matn)}</p></div>`
  + `<div class="pair"><figure><img src="${frame}" alt=""><figcaption>${esc(s.yozuv1 ?? '')}</figcaption></figure><figure><img src="${frame2}" alt=""><figcaption>${esc(s.yozuv2 ?? '')}</figcaption></figure></div>`;

export const STYLES = ['xarita', 'open', 'telefon', 'chaqiriq', 'juft'];
const PAGE_CSS = '.pg { position: absolute; right: 34px; bottom: 22px; font-weight: 600; font-size: 22px; letter-spacing: 3px; color: rgba(255,255,255,.75); }';

/** Bitta slayd HTML. `s` — matnlar.md qatori (raqamlar allaqachon sozlamadan to'ldirilgan), `frame` — kadr (file:// URL). */
export const slideHtml = (s, { frame, screen, frame2, page }) => {
  const body = { xarita: mapSlide, open: openSlide, telefon: phoneSlide, chaqiriq: ctaSlide, juft: pairSlide }[s.tur];
  if (!body) throw new Error(`Noma’lum slayd turi: ${s.tur}`);
  const pg = page ? `<style>${PAGE_CSS}</style><div class="pg">${esc(page)}</div>` : '';
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE}</style></head><body>${body(s, frame, screen, frame2)}${pg}</body></html>`;
};

/** 3×3 to'r (egasi uchun oldindan ko'rish): 9 postning bosh slaydlari. */
export const gridHtml = (images) => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { margin: 0; } body { width: 1080px; background: #fff; display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 0; }
  img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; display: block; }
</style></head><body>${images.map((src) => `<img src="${src}">`).join('')}</body></html>`;
