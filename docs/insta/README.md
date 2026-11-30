# Instagram postlari (@citylanduz) — 16-qadam

> **Rasmlar gitda emas** (2026-11-30 dan) — `npm run insta` bilan yasaladi. Gitda faqat `README.md`, `matnlar.md`, `izohlar.md`.

- **Matnlar** (yagona manba): `matnlar.md` — sarlavha, kichik matn, kadr, izoh va xeshteglar. O'zgartirsangiz — `npm run insta`.
- **Izohlar** (post ostiga yoziladigan matn): `izohlar.md` (avtomatik).
- **Ko‘rinish**: `korinish.png` — 12 postning bosh slaydlari 3 ustunli to‘rda (1 → 12, chapdan o‘ngga).
- **Slaydlar**: `postlar/01/1.png` … `postlar/09/N.png` (1080 × 1350).
- **Kadrlar keshi**: `kadrlar/*.jpg` — `npm run insta -- --yangi` qaytadan oladi.

## Qanday yig'iladi
1. Lokal dev server demo aholi bilan: `DEMO=1 DEV_DATA=.dev-data-demo npm run dev` (ishlab chiqarish bazasiga tegilmaydi).
2. `npm run insta` — kadrlar saytning **Foto rejimi** grafikasida olinadi (A — oltin soat + maket, D — tun; 4:5, 2× supersampling), niklar umumiy so'zlarga almashtiriladi (`sening_niking`, `qoshnim`…), keyin shablon (`insta/shablon.mjs`) bilan slaydlar yig'iladi.
3. Kadr nomlari va kamera joylari: `insta/build.mjs` → `KADRLAR`.

Promo video va reels (INSTAGRAM-PROMT 2–3-bo'limlar) — hozircha qilinmagan.

## 27-qadam: "birga o‘yna" (10–12-postlar)
- Kadrlar `birga-*` — soxta o'yinchilar (faqat umumiy niklar) kadr olayotgan brauzerda qo'yiladi; jonli server ulanmaydi (`routeWebSocket`), kamera `director.pose` bilan aniq joylanadi.
- `telefon` slaydida `ekran: oyna-chat` — saytning haqiqiy chat oynasi (umumiy niklar, soxta xabarlar) skrinshoti (`kadrlar/oyna-*.png`).
- `{plan.mahallalar}` — mahallalar soni bosh rejadan.
- Joylash tartibi: 10 → 11 → 12; **11-postni profil tepasiga qadab qo‘ying.**

## 29-qadam: 3 ta karusel (31–33) va joylash
- `korinish-karusel.png` — 3 muqova yonma-yon, ostida har karuselning 6 slaydi. Slaydlarda o'ng pastda "2/6".
- **`docs/insta/joylash/`** — faqat joylashga tayyor postlar, joylash tartibida: `01-karusel-C`, `02-karusel-B`, `03-karusel-A`, keyin `04-post-01` … `15-post-12`. Har papkada `1.jpg …` (JPG 92) va `izoh.txt` (karusellarda `izoh-ru.txt` ham). Alt matnlar — `izohlar.md` da.
- **Telegram'ga yuborish:** `npm run insta:telegram` (hammasi) yoki `npm run insta:telegram -- 03-karusel-A`. Bot tokeni `TELEGRAM_TOKEN` va egasi ID `ADMIN_TELEGRAM_ID` — `server/.dev.vars` da (gitga kirmaydi).
- Karusel oynalari (`oyna-tanga`, `oyna-dokon`, `oyna-reyting`) — saytning haqiqiy oynalari; raqamlar ishlab turgan saytdagi tanga sozlamasidan, `demo_…` niklar umumiy so'zlarga almashtiriladi.
