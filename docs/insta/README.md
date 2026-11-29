# Instagram postlari (@citylanduz) — 16-qadam

> **Rasmlar gitda emas** (2026-11-30 dan) — `npm run insta` bilan yasaladi. Gitda faqat `README.md`, `matnlar.md`, `izohlar.md`.

- **Matnlar** (yagona manba): `matnlar.md` — sarlavha, kichik matn, kadr, izoh va xeshteglar. O'zgartirsangiz — `npm run insta`.
- **Izohlar** (post ostiga yoziladigan matn): `izohlar.md` (avtomatik).
- **Ko'rinish**: `korinish.png` — 9 postning bosh slaydlari 3×3 to'rda (1 → 9, chapdan o'ngga).
- **Slaydlar**: `postlar/01/1.png` … `postlar/09/N.png` (1080 × 1350).
- **Kadrlar keshi**: `kadrlar/*.jpg` — `npm run insta -- --yangi` qaytadan oladi.

## Qanday yig'iladi
1. Lokal dev server demo aholi bilan: `DEMO=1 DEV_DATA=.dev-data-demo npm run dev` (ishlab chiqarish bazasiga tegilmaydi).
2. `npm run insta` — kadrlar saytning **Foto rejimi** grafikasida olinadi (A — oltin soat + maket, D — tun; 4:5, 2× supersampling), niklar umumiy so'zlarga almashtiriladi (`sening_niking`, `qoshnim`…), keyin shablon (`insta/shablon.mjs`) bilan slaydlar yig'iladi.
3. Kadr nomlari va kamera joylari: `insta/build.mjs` → `KADRLAR`.

Promo video va reels (INSTAGRAM-PROMT 2–3-bo'limlar) — hozircha qilinmagan.
