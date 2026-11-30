/** 29-qadam: tayyor postlarni egasining Telegram chatiga yuborish (u telefondan Instagram'ga joylaydi).
 *  Har post — albom (slaydlar tartib bilan bitta xabarda), ostida alohida xabar — izoh matni (nusxalash oson).
 *    npm run insta:telegram                 — hamma postlar, joylash tartibida (docs/insta/joylash/)
 *    npm run insta:telegram -- 03-karusel-A — bitta post
 *  Bot tokeni (TELEGRAM_TOKEN) va egasi ID (ADMIN_TELEGRAM_ID) — faqat muhitdan yoki server/.dev.vars dan (gitga kirmaydi).
 *  Yuborishdan oldin egasidan so'raladi (u telefonda tayyor turishi kerak). */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const DIR = path.join(root, 'docs/insta/joylash');

/** `KEY=qiymat` qatorlaridan o'qish (qiymat hech qayerga chiqarilmaydi). */
const readVars = (file) => (existsSync(file) ? Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).map((l) => /^([A-Z_]+)=(.*)$/.exec(l.trim())).filter(Boolean).map((m) => [m[1], m[2].replace(/^"|"$/g, '')])) : {});
const vars = { ...readVars(path.join(root, 'server/.dev.vars')), ...process.env };
const token = vars.TELEGRAM_TOKEN;
const chat = vars.ADMIN_TELEGRAM_ID;

/** Papkadagi slaydlar 1.jpg, 2.jpg … tartibida. */
export const slidesOf = (dir) => readdirSync(dir).filter((f) => /^\d+\.jpg$/.test(f)).sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10));

const call = async (method, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', body });
  const json = await res.json().catch(() => ({}));
  if (!json.ok) throw new Error(`${method}: ${json.description ?? res.status}`);
  return json.result;
};

const sendPost = async (folder) => {
  const dir = path.join(DIR, folder);
  const files = slidesOf(dir);
  if (files.length === 0) throw new Error(`${folder}: slayd yo‘q`);
  const form = new FormData();
  form.append('chat_id', chat);
  form.append('media', JSON.stringify(files.map((f, i) => ({ type: 'photo', media: `attach://p${i}`, ...(i === 0 ? { caption: folder } : {}) }))));
  files.forEach((f, i) => form.append(`p${i}`, new Blob([readFileSync(path.join(dir, f))], { type: 'image/jpeg' }), f));
  await call('sendMediaGroup', form);
  const text = readFileSync(path.join(dir, 'izoh.txt'), 'utf8');
  await call('sendMessage', new URLSearchParams({ chat_id: chat, text }));
  const ru = path.join(dir, 'izoh-ru.txt');
  if (existsSync(ru)) await call('sendMessage', new URLSearchParams({ chat_id: chat, text: readFileSync(ru, 'utf8') }));
  console.log(`yuborildi: ${folder} (${files.length} slayd)`);
};

if (import.meta.url.endsWith(path.basename(process.argv[1] ?? ''))) {
  if (!token || !chat) {
    console.error('TELEGRAM_TOKEN va ADMIN_TELEGRAM_ID topilmadi. Ularni server/.dev.vars ga yozing (gitga kirmaydi) yoki muhit o‘zgaruvchisi sifatida bering.');
    process.exit(1);
  }
  if (!existsSync(DIR)) {
    console.error('docs/insta/joylash/ yo‘q — avval: npm run insta');
    process.exit(1);
  }
  const only = process.argv[2];
  const folders = readdirSync(DIR).filter((f) => !only || f === only).sort();
  if (folders.length === 0) {
    console.error(`Papka topilmadi: ${only}`);
    process.exit(1);
  }
  for (const f of folders) await sendPost(f);
}
