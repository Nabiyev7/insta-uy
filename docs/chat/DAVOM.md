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

- **33-qadam** (`VIDEO-33.md`): 4 ta Reels (yangi qo'shni = 18-qadam, shahar, do'stlar, premium), musiqa + diktor (ElevenLabs "Bekzod", kalit `video/.env` da — egasi o'zi yozadi).

- **Ochilish videosi (2026-12-01, chatda):** egasi raqobatchi (novaverse) 3 ta reelsini yubordi. Talablari: format o'xshash bo'lsin, lekin 1:1 nusxa emas; kommentlar faqat Instagram'dagi haqiqiy kommentlardan (`docs/insta/kommentlar.txt`); hozircha 1 ta ochilish videosi, keyingilari asta-sekin yaxshilanadi. Topshiriq: `docs/chat/VIDEO-OCHILISH.md` (33-qadam, birinchi navbat).
  - 1-namuna (sayt skrinshotlaridan, `docs/insta/reels/namuna-ochilish.mp4`) — egasi **rad etdi**: "umuman o'xshamadi, Blenderda animatsiya bilan yasa".
  - **2-namuna — Blender** (`docs/insta/reels/namuna-ochilish-blender.mp4`, 32 s, 1080×1920, musiqali). Egasining fikri hali kutilmoqda.
    - Sahna: `blender/video-ochilish.blend` (gitda yo'q — `blender/*.blend` ignore; zaxira qil). `assets/city-kit.glb` va `premium-kit.glb` import qilingan, sayt shaderi Blender'da qayta qurilgan (`tex.webp` atlas + uv1 qatlam/niqob + obyektdagi `wall`/`roof`/`frame` ranglar). Mahalla: 4 qator uchastka (25×34), ko'chalar, premium villa/shale/saroy (30×42), fon binolari, harakatlanuvchi mashinalar, odamlar (drayverlar bilan yurish/raqs/salom), raqs maydonchasi. Kamera: `kamera` + `nishon` (Track To), 10 sahna × 84 kadr + outro 120 kadr = 960 kadr.
    - Diqqat: glTF dan nusxa olingan obyektlarda `rotation_mode` = 'XYZ' bo'lishi shart (aks holda burilmaydi). Ko'rinish: Standard, osmon kompozitorda (gradient + tuman/mist).
    - Render: Blender fon rejimida ~7 daqiqa → `video/blender-render/ochilish-raw-0001-0960.mp4` (gitda emas). Yorliqlar uchun kadrma-kadr 2D nuqtalar → `video/blender-render/anchors.json`.
    - Yakuniy montaj (sarlavha, uy ustidagi yorliqlar, oq chaqnash, hisoblagich, outro): `video/blender-render/ov4.py` (Playwright PNG), `comp.py` (PIL, raw.mp4 → video), `scenes.json` (matnlar). Musiqa — sintez (keyin egasi Instagram'da trend musiqa qo'shadi).
    - Hali namuna: hisoblagich 120→124 va "egasi bor" yorliqlari — haqiqiy videoda saytdagi haqiqiy son va haqiqiy niklar. Soxta (demo) niklar ishlatilmaydi.
    - **Keyingi:** egasining fikri → tuzatish (kamera tezligi, sahna uzunligi va h.k.) → `VIDEO-OCHILISH.md` ni Blender usuliga yangilash → keyin `VIDEO-33.md` dagi 4 ta reels ham shu usulda.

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

- **Boylar mahallasi "Ko'l bo'yi" — Blender namunasi (2026-12-02, chatda):** egasi premium uylar uchun ko'l bo'yida kattaroq, hashamatli mahalla so'radi (tanlov: hashamatliroq + uchastka 40×56; darvoza, sohil yo'lagi, yaxta pristani, palma va favvora). Fayl `blender/boylar-mahallasi.blend` (yasovchi skript `blender/boylar/build_boylar.py`, asosi `video-ochilish.blend`), rasmlar `docs/palma-orol/doira-namuna/*-kun.jpg`, `*-tun.jpg`. Tarkib: dumaloq ko'l (r 128 m), qum va tosh sohil yo'lagi (palma, fonar, skameyka), favvorali maydon, T shaklli pristan va 6 yaxta, halqa yo'l, 26 ta 40×56 uchastka (villa/shale/saroy navbatma-navbat, tirik devor, oltin ustunli darvoza, orqa hovlida pavilyon/basseyn), janubdan palmali kirish xiyoboni va "KO'L BO'YI" darvozasi. **Egasining tasdig'i kutilmoqda.** Saytga o'tkazish uchun bosh reja qulfini ochish kerak ("Qulfni ochishga ruxsat beraman") va mavjud villa uchastkalarida egasi borligini tekshirish kerak.

- **Premium tuzilmasi (2026-12-02):** qarorlar `docs/chat/PREMIUM-TUZILMA.md` da (uylar: hovli o'rniga 3 ta yangi dizayn 60–100 ⭐ + Ko'l bo'yi tayyor uylar 100–150 ⭐; bezaklar hamma uyga, katta bezak faqat katta uylarga). Ko'l bo'yi namunasiga egasi o'zgartirish so'radi — nima o'zgarishi kutilmoqda.
- **Ko'l bo'yi → "Palma orol" (2026-12-02):** egasi doira shaklidagi namunani va A/B/C rejalarni "juda sodda" deb rad etdi; Dubay palma oroli g'oyasini tanladi. Joriy reja: `docs/palma-orol/konsept/D-palma-v3.png` (skript `palma3.py`): 17 barg (8+8+1), 432 villa (uchastka 30×42, barg eni 106 m), keng tana 320×700 m (baland uylar/savdo — joy), toj, ko'prik, 2 marina, yarim oy (eni 90 m, 2 ochiq yo'lak, 2 mayoq), tunnel, monorels; zaxira joylar: osmono'par mehmonxona, aquapark, plyaj klubi, golf, sharshara, +2 mehmonxona. Butun orol 1,9×2,4 km — hozirgi 3×3 km shahar ichiga sig'maydi, yangi zona sifatida shahar chetiga qo'shish taklif qilindi. Egasining tasdig'i kutilmoqda.
- **Palma orol — joyi va o'lchami (2026-12-02):** egasi joyni tanladi: Ko'l bo'yi o'rnida (janubi-sharq burchak). 1/3 o'lcham "kichik" deb topildi → joriy variant **1/2**: `docs/palma-orol/konsept/F-kolboyi2.png` (skript `kolboyi2.py`): 980×1258 m, 13 barg (6+6+1), 246 villa (uchastka 24×30), o'q diagonal bo'ylab markazga qaragan, laguna 195 ta eski villa uchastkasi o'rnida (205 tasi qoladi), orolning bir qismi shahar chegarasidan chiqadi; daryo lagunaga quyiladi. Egasining tasdig'i kutilmoqda.
- **Palma orol tasdiqlandi (egasi, 2026-12-02): 1/2 o'lcham, Ko'l bo'yi o'rnida (`F-kolboyi2.png`).** Keyingi: orol villalari. Namuna `docs/palma-orol/konsept/G-villalar.png` (`villalar.py`): A zamonaviy oq villa, B O'rta yer dengizi, C Bali/tropik — uchastka 24×30, 2 qavat, basseyn, xususiy plyaj, pristan, yaxta. Egasining tanlovi kutilmoqda; keyin Blender'da 3D.
- **Villalar — 10 variant (2026-12-02):** egasi 3 ta uslubni yaxshi dedi, lekin ~10 ta xilma-xil, zamonaviy, hashamatli variant so'radi. Namuna `docs/palma-orol/konsept/H-villalar10.png` (`villalar10.py`, `isoeng.py`): 1 Oq kub, 2 Shisha pavilyon, 3 Qora va yog'och, 4 Riviera, 5 Bali resort, 6 Pog'onali terrasa, 7 Marmar saroy, 8 Yapon Zen, 9 Arab zamonaviy, 10 Yaxta uyi. Egasining tanlovi kutilmoqda → Blender 3D.
- **Palma villasi bezak joylari (2026-12-02, taklif):** `docs/palma-orol/konsept/I-bezak-joylar.png` (`bezak_joylar.py`): 24 joy — kirish (darvoza, devor, lavha, garaj oldi, yo'lak, 2 burchak), uy (2 eshik oldi, tom, yoritish), hovli (2 yon hovli, basseyn turi, basseyn yoni, basseyn oldi, orqa burchak), plyaj (chap, o'ng), suv (pristan turi, yaxta joyi, suvda), katta joylar (lounge — kino/raqs; plyaj markazi — vertolyot/shar/mushak). Yangi bezak turlari: yaxtalar, gidrotsikl/platforma, basseyn turlari, plyaj bezaklari, pristan turlari. Egasining fikri kutilmoqda.
- **Palma orol → keyingi loyiha (egasi, 2026-12-02):** hamma narsa `docs/palma-orol/` ga yig'ildi (`PALMA-OROL.md` — reja, villalar, bezak joylari, premium narxlar, qadamlar). Hozir qilinmaydi; egasi "boshlaymiz" deganda davom etiladi. `docs/palma-orol/_to_delete/` — keraksiz render kadrlari (egasi o'chiradi).
- **Shahar yangiliklari (egasi, 2026-12-02):** 34 `SHAHAR-34.md` (tun juda yorqin → to'qroq; realroq ko'chalar; joylashuv o'zgarmaydi), 35 `MINORA-35.md` (markazda minora + favvora, dizayn chatda tasdiqlanadi), 36 `AUKSION-36.md` (binolar: ijtimoiy + tijorat; so'rov 15 ta → admin narx → 1 kunlik auksion; stavka Stars bilan oldindan, oshirilsa avtomatik qaytadi; qadam 10 ⭐; abadiy egalik; oltin nik+lavha, Instagram havolasi, bino nomi). ISHLAR ga qo'shildi.
- **31-qadam saytga chiqarish — egasi ruxsat berdi (2026-12-02, 04:53).** Claude Code 34/36 bilan birga chiqaradi (baza 0050 → server → sayt → jonli server, zaxira bilan).
- **2026-12-02 (12:58):** egasi 34/36 ni saytga chiqarishga qaror qildi; auksion savollari: bir odam cheklovsiz stavka qiladi, g'olibni 10 daqiqagacha kechikib e'lon qilish — yetadi. **Palma orol endi joylashtiriladi (37-qadam, `PALMA-37.md`):** nomi "PALMA OROL", kirish — ulkan darvoza-ark + chiroqli ko'prik, villa uchastkalari yopiq ("Tez kunda"), keyingi joylar — qurilish maydoni, sayr qilish ochiq, eski egalar avval tekshiriladi.
- **37b (egasi, 2026-12-02 15:52):** orol rasmini ko'rib: barglarda 2 qator uy, yaxtaga joy yo'q → har yon bargda 1 qator villa (o'rta barg 2 qator), barglar orasida suv ≥ 60 m, har villaga pristan va yaxta joyi; ~120–130 villa ma'qul. Avval tuzatish, keyin 37+37b birga saytga. Topshiriq `PALMA-37B.md`.
- 2026-12-03: 35-qadam (minora) dizayni tasdiqlandi — 200 m, `blender/minora.glb` eksport qilindi, topshiriq `MINORA-35.md` oxirida. Claude Code 37b dan keyin boshlaydi.
- 2026-12-03: 38-qadam yozildi (`LOKAL-38.md`): lokal↔server 1ga 1, `npm run chiqar`, versiya+bot xabari, avtomatik orqaga, soxta aholi, "Hammasi ochiq / Serverdek" rejimi. Navbat: 38 → 37b → 35.
- 2026-12-03: **38-qadam bajarildi** (Claude Code). Ish endi faqat `main` da (lokal `main` = origin/main + 4 commit, push qilinmagan). Yangi buyruqlar: `npm run farq` (lokal ↔ server farqi), `npm run chiqar` (bitta buyruq bilan chiqarish, avtomatik orqaga qaytish, botga ✅/⚠️; **faqat egasi "chiqar" desa**). Versiya `v-<commit>` sayt/admin burchagida (saytda faqat admin), Worker `/version`. Lokal: soxta aholi ~300 uy (`demo_`), admin burchagida "Hammasi ochiq" / "Serverdek" tugmasi. Rasmlar `docs/chat/lokal-38/`. Keyingi: egasi ruxsati bilan 37b ni `npm run chiqar` bilan chiqarish → 35 (minora).
- 2026-12-04: egasi: hammasi avval lokalda yasalib aniqlashtiriladi, serverga chiqarishni keyin o'zi aytadi. 37b/38 lokalda qoladi; hozir 35 (minora) lokalda. PLAN.md Holat qisqartirildi (tarix → `docs/HOLAT-ARXIV.md`).
- 2026-12-04: **38b bajarildi** (Claude Code, lokal): "Hammasi ochiq" rejimida admin uchun hamma bezak/premium ochiq, "Tez kunda" yo'q, "Olish (lokal)" (to'lovsiz, `is_admin`); "Serverdek" va production o'zgarmaydi. Rasmlar `docs/chat/lokal-38b/`. Keyingi: 35 (minora) lokalda.
- 2026-12-04: **39 bajarildi** (Claude Code, lokal): egasi-admin saytda o'z uyini "Buzib tashlash" (tasdiq, effekt, joy bo'shaydi; `my_demolish`). Rasmlar `docs/chat/uy-buzish-39/`. Keyingi: 35 (minora), so'ng 40 (tunnel) — lokalda.
- 2026-12-05: **35 bajarildi** (Claude Code, lokal): markazda 200 m minora, ko'l va 4 ko'prik, tunda rang, LED nik ekrani, favvora shousi, 8 lot "Tez kunda"; eski maydon va haykal olib tashlandi. Rasmlar `docs/chat/minora/35-kirish/`. Keyingi: 40 (tunnel) lokalda.
- 2026-12-05: **40 bajarildi** (Claude Code, lokal): Palma orolda teleportsiz shisha suv osti tunneli (rampa, ayvon, baliqlar, manta, kit, marjonlar); piyoda, mashina, NPC ichidan o'tadi. Rasmlar `docs/palma-orol/40-tunnel/`. Keyingi: egasi aytadi (33 reels kutilmoqda).
