# 28-qadam — Yangi logotip: sayt, admin, PWA, ulashish rasmi, postlar (2026-11-30)

> **Egasi tanladi:** "Tungi shahar" — oltin halqa ichida kechki osmono'par binolar (derazalarda chiroq, oy, yulduzlar), oldinda oltin uy. Halqa Instagram doirasi chetiga aniq tushadi. Canvas: https://claude.ai/artifact/EVkR5DL5gF2UjLaciFyVZW
> **Fayllar:** `docs/chat/logo/citylanduz-logo.svg` (halqali, asosiy), `citylanduz-logo-halqasiz.svg` (halqasiz), `citylanduz-logo-1080.png`, `citylanduz-logo-512.png`.
> Ranglar: fon `#0d1a2e`, oltin `#f5c451`, deraza `#ffd166`, binolar `#1a3560` / `#27508a` / `#2e5c9b` / `#3a6db0`. Bosh reja qulfiga tegilmaydi. Saytga chiqarishdan oldin **egasidan so'ra**.

## 1. Sayt (apps/web)
- `public/logo.svg` → yangi logo (halqali). Eski sakkiz qirrali yulduzli logo almashtiriladi.
- **Favicon kichik o'lchamda** (16–32 px) detallar ko'rinmaydi → alohida soddalashtirilgan `favicon.svg`: doira + 3–4 bino siluet + oltin uy (derazalar, yulduzlar, oy yo'q). 16 px da tekshir.
- `icon-192.png`, `icon-512.png` (PWA, telefon ekraniga qo'shish) — svg'dan yasaladi. Android "maskable" uchun alohida `icon-maskable-512.png`: rasm markazdagi 80% xavfsiz zonada (halqasiz versiya + to'liq fon). `vite.config.ts` manifestiga qo'sh (`purpose: "maskable"`). `theme_color`/`background_color` → `#0d1a2e`.
- `apple-touch-icon` 180×180 (halqasiz, to'liq kvadrat fon).
- **Yuklanish ekrani** (`Cover.tsx`, `kutish.css`): eski belgi o'rniga yangi logo (halqali), ostida "CityLand UZ".
- **og.png** (Telegram/Instagram'da havola ulashilganda chiqadigan rasm, 1200×630): chapda logo, o'ngda "CityLand UZ — obunachilar uchun 3D shahar" + "Bepul uy · do‘stlar bilan" (Montserrat yoki saytdagi Unbounded), fon `#0d1a2e`. Eskisini almashtir.
- Saytdagi boshqa joylar (menyu sarlavhasi, tabrik oynasi, kirish oynasi) — agar eski belgi ishlatilgan bo'lsa, yangisiga.

## 2. Admin (apps/admin)
- Favicon va sarlavhadagi belgi → yangi (soddalashtirilgan) logo.

## 3. Instagram postlari (insta/)
- `insta/shablon.mjs` dagi `LOGO_SVG` (chiziqli uy) → yangi logo belgisi (halqali, kichik o'lchamda soddalashtirilgan versiya — favicon bilan bir xil). Matn qismi ("cityland / UZBEKISTON") qoladi.
- 27-qadam postlari ham shu logo bilan. `npm run insta` bilan hammasi qayta yig'iladi.

## 4. Telegram bot va kanal (faqat egasi qiladi — kod emas)
HISOBOT'da egasiga qisqa ko'rsatma yoz:
- Bot rasmi: @BotFather → `/setuserpic` → @Citylanduz_bot → `citylanduz-logo-512.png` yuborish.
- Kanal rasmi: kanal → tahrirlash → rasm → `citylanduz-logo-1080.png`.
- Mini App rasmi kerak bo'lsa: @BotFather → bot sozlamalari.

## 5. Tekshiruv
- Brauzer yorlig'ida (16/32 px), telefonning bosh ekranida (PWA), Telegram'da havola ulashilganda (og) — skrinshot `docs/chat/logo/tekshiruv-*.png`.
- Eski logo fayllari kodda qolmasin (grep).

## Yakun
Testlar → tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT (egasiga 4-band ko'rsatmasi) → commit `feat: 28-qadam — yangi logotip (sayt, admin, PWA, og, postlar)`. Saytga chiqarish — egasidan so'rab.
