/** 29-qadam: tayyor postlarni egasining Telegram chatiga yuborish (u telefondan Instagram'ga joylaydi).
 *  Har post: sarlavha ("1/15 · Karusel C — nomi"), albom (slaydlar tartib bilan), izoh (bosganda nusxalanadi), ruscha izoh.
 *    npm run insta:telegram                    — hamma postlar, joylash tartibida (docs/insta/joylash/)
 *    npm run insta:telegram -- 01-karusel-C 02-karusel-B — tanlangan postlar
 *    npm run insta:telegram -- --ochir         — oxirgi yuborilganlarni o'chirish (docs/insta/joylash/.yuborilgan.json)
 *    npm run insta:telegram -- --ochir-oxirgi 78 — ro'yxat yo'q bo'lsa: botning oxirgi N xabarini o'chirish
 *  Bot tokeni (TELEGRAM_TOKEN) va egasi ID (ADMIN_TELEGRAM_ID) — faqat muhitdan yoki server/.dev.vars dan (gitga kirmaydi).
 *  Yuborishdan oldin egasidan so'raladi (u telefonda tayyor turishi kerak). */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const DIR = path.join(root, 'docs/insta/joylash');
const SENT = path.join(DIR, '.yuborilgan.json');

/** `KEY=qiymat` qatorlaridan o'qish (qiymat hech qayerga chiqarilmaydi). */
const readVars = (file) => (existsSync(file) ? Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).map((l) => /^([A-Z_]+)=(.*)$/.exec(l.trim())).filter(Boolean).map((m) => [m[1], m[2].trim().replace(/^"|"$/g, '')])) : {});
const vars = { ...readVars(path.join(root, 'server/.dev.vars')), ...process.env };
const token = vars.TELEGRAM_TOKEN;
const chat = vars.ADMIN_TELEGRAM_ID;

/** Papkadagi slaydlar 1.jpg, 2.jpg … tartibida. */
export const slidesOf = (dir) => readdirSync(dir).filter((f) => /^\d+\.jpg$/.test(f)).sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));

/** Post nomlari matnlar.md sarlavhalaridan ("## 31 · Nomi"). */
const titles = () => Object.fromEntries([...readFileSync(path.join(root, 'docs/insta/matnlar.md'), 'utf8').matchAll(/^## (\d+) · (.+)$/gm)].map((m) => [m[1], m[2].trim()]));
const CAROUSEL_ID = { A: '31', B: '32', C: '33' };
/** "03-karusel-A" → { kind: 'Karusel A', id: '31' }; "04-post-01" → { kind: 'Post 01', id: '01' }. */
export const describe = (folder) => {
  const car = /karusel-([A-Z])$/.exec(folder);
  if (car) return { kind: `Karusel ${car[1]}`, id: CAROUSEL_ID[car[1]] };
  const post = /post-(\d+)$/.exec(folder);
  return { kind: `Post ${post?.[1] ?? folder}`, id: post?.[1] };
};
const esc = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const call = async (method, body) => {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', body });
    const json = await res.json().catch(() => ({}));
    if (json.ok) return json.result;
    const wait = json.parameters?.retry_after;
    if (!wait) throw new Error(`${method}: ${json.description ?? res.status}`);
    await sleep((wait + 1) * 1000);
  }
  throw new Error(`${method}: juda ko'p urinish`);
};
const sent = [];
const text = async (html) => {
  const m = await call('sendMessage', new URLSearchParams({ chat_id: chat, text: html, parse_mode: 'HTML', disable_web_page_preview: 'true' }));
  sent.push(m.message_id);
};

const sendPost = async (folder, n, total, names) => {
  const dir = path.join(DIR, folder);
  const files = slidesOf(dir);
  if (files.length === 0) throw new Error(`${folder}: slayd yo‘q`);
  const { kind, id } = describe(folder);
  await text(`━━━━━━━━━━━━━━━\n<b>${n}/${total} · ${esc(kind)} — ${esc(names[id] ?? '')}</b>\n${files.length} ta rasm — shu tartibda tanlang ⬇️`);
  const form = new FormData();
  form.append('chat_id', chat);
  form.append('media', JSON.stringify(files.map((f, i) => ({ type: 'photo', media: `attach://p${i}` }))));
  files.forEach((f, i) => form.append(`p${i}`, new Blob([readFileSync(path.join(dir, f))], { type: 'image/jpeg' }), f));
  const album = await call('sendMediaGroup', form);
  sent.push(...album.map((m) => m.message_id));
  await text(`📋 <b>Izoh</b> (bosing — nusxalanadi):\n<pre>${esc(readFileSync(path.join(dir, 'izoh.txt'), 'utf8').trim())}</pre>`);
  const ru = path.join(dir, 'izoh-ru.txt');
  if (existsSync(ru)) await text(`🇷🇺 Ruscha izoh (xohlasangiz):\n<pre>${esc(readFileSync(ru, 'utf8').trim())}</pre>`);
  console.log(`yuborildi: ${folder} (${files.length} slayd)`);
  await sleep(1500);
};

const deleteIds = async (ids) => {
  for (let i = 0; i < ids.length; i += 100) await call('deleteMessages', new URLSearchParams({ chat_id: chat, message_ids: JSON.stringify(ids.slice(i, i + 100)) }));
  console.log(`o'chirildi: ${ids.length} ta xabar`);
};

const main = async () => {
  if (!token || !chat) {
    console.error('TELEGRAM_TOKEN va ADMIN_TELEGRAM_ID topilmadi. Ularni server/.dev.vars ga yozing (gitga kirmaydi) yoki muhit o‘zgaruvchisi sifatida bering.');
    process.exit(1);
  }
  const args = process.argv.slice(2);
  if (args[0] === '--ochir') {
    if (!existsSync(SENT)) throw new Error('Yuborilganlar ro‘yxati yo‘q');
    await deleteIds(JSON.parse(readFileSync(SENT, 'utf8')));
    return;
  }
  if (args[0] === '--ochir-oxirgi') {
    const count = Number(args[1]);
    if (!Number.isInteger(count) || count < 1 || count > 300) throw new Error('Son kerak: --ochir-oxirgi 78');
    const probe = await call('sendMessage', new URLSearchParams({ chat_id: chat, text: '…' }));
    const ids = Array.from({ length: count + 1 }, (_, i) => probe.message_id - count + i);
    await deleteIds(ids);
    return;
  }
  if (!existsSync(DIR)) throw new Error('docs/insta/joylash/ yo‘q — avval: npm run insta');
  const folders = readdirSync(DIR).filter((f) => !f.startsWith('.') && (args.length === 0 || args.includes(f))).sort();
  if (folders.length === 0 || (args.length > 0 && folders.length !== args.length)) throw new Error(`Papka topilmadi: ${args.join(', ')}`);
  const many = folders.length > 1;
  const names = titles();
  const total = folders.length;
  if (many) await text(`📌 <b>CityLand UZ — Instagram postlari (${total} ta)</b>\nYuqoridan pastga, shu tartibda joylang.\nHar post: rasmlarni saqlang → Instagram'da shu tartibda tanlang → izohni nusxalab qo'ying.`);
  try {
    for (const [i, f] of folders.entries()) await sendPost(f, i + 1, total, names);
    const carousels = folders.filter((f) => f.includes('karusel')).length;
    if (many) await text(`✅ <b>Hammasi shu.</b>${carousels > 1 ? `\nOxirida ${carousels} ta karuselni profil tepasiga qadang — oxirgi joylangan eng tepada turadi.` : ''}`);
  } finally {
    writeFileSync(SENT, JSON.stringify(sent));
  }
};

if (import.meta.url.endsWith(path.basename(process.argv[1] ?? ''))) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
