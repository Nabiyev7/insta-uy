# DAVOM — ishni boshqa sessiya/akkauntda davom ettirish uchun

> Yangi Claude (chat yoki Claude Code) yoki Antigravity uchun. **Avval shuni o'qi**, keyin `CLAUDE.md` → `PLAN.md` → `docs/chat/ISHLAR.md` ("Joriy vazifa"). Oxirgi yangilanish: **2026-11-30, 14:50**.

## Loyiha qisqacha
**CityLand UZ** — Instagram obunachilari uchun brauzerdagi 3D shahar. Sayt: https://citylanduz.pages.dev · bot **@Citylanduz_bot** · kanal **@citylanduz** · GitHub `Nabiyev7/insta-uy` (main). Stack: React+Vite+Three.js/R3F, Supabase, Cloudflare Pages+Worker, jonli server Render (Socket.io), Telegram Stars. Egasi — dasturchi emas; **sodda o'zbek tilida**, qisqa, savollar variantli.

## Ish tartibi
- **Claude chat** — egasi bilan rejalash, dizayn namunalari (rasm ko'rinishida), Blender, promt fayllar (`docs/chat/*.md`), tekshirish.
- **Claude Code** — kod; `docs/chat/ISHLAR.md` dagi qadam bo'yicha. Har qadam: test + typecheck → tekshiruvchi agent (oxirida bir marta) → PLAN "Holat" → commit. Savollar `SAVOLLAR.md`, hisobot `HISOBOT.md`.
- **Saytga chiqarish (production) — faqat egasining aniq ruxsati bilan**; har gal zaxira (`.zaxira/` + Telegram).
- Bosh reja qulfi — faqat "Qulfni ochishga ruxsat beraman" iborasi bilan. Bot tokeni va maxfiy kalitlar — hech qachon chat/git'da emas.
- Claude Code va git agentini (Antigravity) bir vaqtda ishlatma. `ISHLAR.md` ni yozishdan oldin har doim qurilmadagi so'nggi nusxani o'qi (bir marta eski nusxa ustidan yozilib, belgilar yo'qolgan).

## Asosiy qarorlar
- Uslub umumiy, yorug' (Farg'onaga bog'lanmagan). Shahar 3×3 km, bosh reja qulflangan.
- Shahar uysiz ochiladi; bitta bepul uy (1-level hovli); qo'shimcha uylar pulga. Uy leveli 1–5 (6–10 keyin Blender'da chiziladi); 5-level — 2 qavat.
- Bezaklar tanga bilan 5-leveldan; pulga olingan narsaga level cheklovi yo'q. Uy/avatar rangini o'zgartirish, shikoyat bo'limi, nik tasdig'i — yo'q. Shaxsiy xabar (DM) yo'q.
- Kirish faqat Telegram bot orqali. To'lov: hozir faqat Stars; karta keyin.
- Tanga: do'st taklifi +500, bosqichlar 3/10/25/50 → +2 000/+6 000/+15 000/+40 000; narxlar adminda (sozlamadan).
- **Loyihaning asosiy g'oyasi: do'stlar bilan ko'rishib, birga o'ynash** — reklamada shu urg'u.
- Admin "Xarita" muharriri kerak emas — manzara Blender'da yasaladi (26-qadam).

## Holat (2026-11-30)
- **Bajarilgan va saytda:** 0–24-qadamlar (17-qadamgacha asosiy o'yin; 19 referal tangalari; 20 tartib, foto ombori tozalash, yuklama; 21 Instagram postlar 1–9 "aralash" dizaynda; 22 yangi reyting; 23 bo'limlarni soddalashtirish; 24 saytga chiqarish).
- **25-qadam** (`TUZATISH-11.md`: hisoblagich, raqam formati "50 000", reytingdan yashirish belgisi, tutuq belgisi ‘ ’) — kod tayyor va commit qilingan; **saytga chiqarish egasining Claude Code'dagi ruxsat tugmasini kutyapti**.
- **26-qadam** (`TUZATISH-12.md`) — admin Xarita muharririni olib tashlash, manzara Blender orqali. Navbatda.
- **27-qadam** (`INSTA-BIRGA.md`) — Instagram 10–12-postlar "Do'stlar bilan birga o'yna" + open uslubida katta yozuv panel ichida (104px), kadrlar yaqin va aniq, odamlar katta. Navbatda. Namunalar `docs/chat/insta-dizayn/birga/`.
- Claude Code'ga oxirgi buyruq: "25-qadamni tugat, keyin 26 va 27-qadamlarni bajar."
- Egasiga eslatmalar: admin'da `@nabiyev_7` ni (sinov akkaunti bo'lsa) "Reytingda ko‘rsatmaslik"; admin Katalogda bezak rasmlari ko'rinishini tekshirish.

## Instagram (egasi bilan bosqichma-bosqich, chatda)
- Akkaunt yangi ochilgan. Reja: **1 sozlash → 2 isinish (1–2 hafta, sekin faollik) → 3 postlarni tartib bilan joylash → 4 Reels/Stories → 5 o'sish va tahlil.**
- **1-bosqich berildi (2026-11-30):** Biznes akkaunt (kategoriya "Video o'yin"/"Ilova"), nik @citylanduz, ism "CityLand UZ | 3D shahar", logo profil rasmi (Claude yasab berishni taklif qildi), 4 qatorli bio, havola `t.me/Citylanduz_bot`, ikki bosqichli himoya, akkaunt ochiq. Taqiq: ko'p follow/layk, nakrutka, 9 postni bir kunda joylash.
- Egasining Instagram'i **rus tilida**, @citylanduz uning telefonida **ikkinchi akkaunt** sifatida (ko'rsatmalarni ruscha menyu nomlari bilan ber; har amaldan oldin tepada @citylanduz tanlanganini eslat).
- **Logotip (2026-11-30):** egasi **A — "Tungi shahar"** variantini tanladi (hozircha): oltin halqa ichida kechki osmono'par binolar, derazalarda chiroq, oldinda oltin uy; fon #0d1a2e, oltin #f5c451, yozuv "CITYLAND" (Montserrat). Fayllar `docs/chat/logo/`; saytga va boshqa joylarga qo'yish — 28-qadam (`LOGO-28.md`). Canvas: https://claude.ai/artifact/EVkR5DL5gF2UjLaciFyVZW (rad etilganlar: oltin chiziqli uy, 3D multik uy, CL monogramma, sakkiz qirrali yulduz).
- **Keyingi:** egasi profil skrinshotini yuboradi → tekshirish → 2-bosqich kunma-kun reja. Postlar: `docs/insta/postlar/NN/*.png`, izohlar `docs/insta/matnlar.md`; joylash tartibi teskari (oxirgisi profilda tepada), 11-post qadab qo'yiladi.

- **29-qadam** (`INSTA-3KARUSEL.md`): 3 ta karusel (A shahar va uy, B do'stlar bilan, C tanga va bonuslar), har biri aniq 6 slayd, har slayd rasmi o'z matniga mos (alohida kadr), profil tepasiga qadaladi.

- **30-qadam** (`PREMIUM-30.md`): 3 ta dizaynli premium uy (Blender: `uslub-v2.blend` → "Premium uylar"): zamonaviy villa 150⭐, tog' shaleti 150⭐, ichki hovlili saroy 100⭐ (egasi belgiladi, 2026-12-01); villa uchastkasi 30×42; chegirma/bonus/limit sukutda o'chiq.

- **31-qadam** (`PREMIUM-BEZAK-31.md`): 7 ta premium bezak (Blender "Premium bezaklar"): vertolyot 120, kino 110, raqs 100, shar 90, neon 80, mushak 70, prozhektor 60 ⭐ (egasi: 60–120 oralig'i).

- **Holat 2026-12-01:** 25, 27, 29 saytda/tayyor; 26, 28, 30 kod tayyor — egasi saytga chiqarishga ruxsat berdi (32-qadam, `TUZATISH-13.md`, saroy fasadi 0,75 m ichkariga surildi); 31 (premium bezaklar) navbatda. Postlarni Telegram'ga yuborish uchun egasi bot tokenini `server/.dev.vars` ga o'zi yozishi kerak.

- **Instagram (2026-12-01):** postlar Telegram orqali egasiga yuborildi va egasi ularni Instagram'ga joyladi. Keyingi: qadash (A, B, C karusellar), 2-bosqich — isinish va Stories/Reels.

## Keyinroq
- 6–10-level uylar (egasi bilan Blender'da). 18-qadam video (qoldirilgan). Karta to'lovi. Bazadagi nomlarda tutuq belgisi. `KEYINGI.md` dagi g'oyalar.
- Blender fayllari (`blender/uslub-v2.blend`, `reja-v3.blend`) gitda yo'q — zaxira qilish tavsiya etilgan.

## Qayerda nima
| Fayl | Nima |
|---|---|
| `docs/chat/ISHLAR.md` | qadamlar ro'yxati, "Joriy vazifa" |
| `docs/chat/HISOBOT.md`, `SAVOLLAR.md` | har qadam hisoboti va ochiq savollar |
| `docs/chat/TUZATISH-*.md`, `*-PROMT.md`, `INSTA-*.md`, `CHIQARISH-24.md` | qadam topshiriqlari |
| `docs/chat/ui-namuna/`, `reyting-namuna.png` | sayt oynalari namunalari |
| `docs/chat/insta-dizayn/` | post dizayni namunalari (gitda emas, katta) |
| `docs/insta/` | tayyor postlar, kadrlar, matnlar |
| `.agent/workflows/github-push.md` | Antigravity git agenti qoidalari |
