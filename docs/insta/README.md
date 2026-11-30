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
