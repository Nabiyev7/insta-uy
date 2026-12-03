# PLAN.md — CityLand UZ

> Bu fayl AI agent (Claude Code, Antigravity, Gemini va h.k.) uchun asosiy yo'riqnoma.
> Ishni boshlashdan oldin to'liq o'qi. Har bir bosqich tugagach, "Holat" bo'limini yangila.
> Til: sayt interfeysi — o'zbek (lotin) + rus. Kod izohlari — ingliz yoki o'zbek.

---

## 1. G'oya

Instagram obunachilari uchun **to'liq 3D, ichida yurish mumkin bo'lgan virtual shahar** (veb-sayt).
- Boshida uylar obunachilarga **bepul** tarqatiladi → sahifa o'sadi.
- Keyin uylar, bezaklar, ko'cha nomlari, bilbordlar **sotiladi**.
- Ko'proq pul sarflagan odam **hashamat, joy va sifat** bilan ajralib turadi: uy **ko'pi bilan 2 qavat** (5-leveldan boshlab; egasi qarori, 2026-11-24).
- Videolar (reels) shu 3D shahardan admin panel orqali avtomatik yasaladi.

## 2. Asosiy qoidalar (buzilmasin!)

1. **Bosh reja (master plan) qulflangan.** Butun shahar 5 000 uchastkaga boshidan chiziladi. Uchastka ID, koordinata, ko'cha, tuman — o'zgarmas (DB'da immutable). *(2026-11-24 da, hali hech kim uy olmagan paytda, egasining ruxsati bilan ikki marta qayta chizildi: v2 va v3 (to'rt markaz + yashil bulvar). Har biri bir martalik ruxsat edi; hozir v3 qulflangan.)*
2. Yangilanishlarda faqat **ko'rinish** o'zgaradi (model, bezak), **joy hech qachon** o'zgarmaydi.
3. Tumanlar **markazdan tashqariga** ochiladi → birinchi kelganlar doim markazga yaqin qoladi.
4. Majburiy ko'chirish faqat favqulodda: rozilik + teng/yaxshiroq joy + bonus.
5. Har bir uchastka eng yuqori uy darajasiga (qasr) sig'adigan o'lchamda chiziladi — uy kattalashsa qo'shniga tegmaydi.
6. Kuchsiz telefonlarda ishlashi shart. Har bir funksiya arzon Android'da (Redmi A seriyasi) sinaladi.
7. Xarajat hozircha **0$**. Faqat bepul tariflar.
8. **Uy leveli 1–5, ko'pi bilan 2 qavat** — 1–4-level bir qavat, 5-level ikki qavat. 6–10 keyin (egasi, 2026-11-25). Kuchaytirish tanga bilan: 300 / 1 000 / 2 000 / 3 500.
9. **Egasi yo'q uchastkada uy chizilmaydi**: bo'sh joy — maysa, daraxt va "Bo'sh joy — oling!" taxtachasi. Bezaklar (lyukslar ham) tanga bilan faqat 5-leveldan (nik lavhasi bundan mustasno); **pulga olingan** bezak esa har qanday levelda, 1–4-level uylarning pulli bezak nuqtalariga qo'yiladi.
10. **Uy va avatar ranglari tanlanmaydi** — uy har levelda o'z standart rangida; avatarda faqat bosh kiyim va libos. **Shikoyat bo'limi yo'q** (so'z filtri, havola taqiqi, admin bloklashi qoladi). **Nik tasdig'i yo'q** — uy darhol tayyor.
11. **Kirish faqat Telegram bot orqali, nik botda yoziladi va keyin faqat admin o'zgartiradi.** Bitta nik — bitta akkaunt. Bepul uy bittadan (hovli, 1-level, birinchi 100 kishi — "Shahar asoschisi"); qo'shimcha uylar faqat pulga. 3 oy kirmagan odamning bepul uyi bo'shatiladi (2 hafta oldin bot ogohlantiradi), pulga olingani bo'shatilmaydi.

## 3. Shahar (bosh reja)

- Hajm: ~3×3 km, **5 000 uchastka** (hovli 24×34 m, villa 30×42 m, qasr 40×56 m):
  - 3 500 oddiy hovli uy, 1 000 ko'p qavatli kvartira, 400 villa, 100 qasr/maxsus
  - + 100–200 do'kon, ofis, bilbord
- 10–12 tuman (har biri 400–500 uchastka). Start: 1–2 tuman (300–500 uy).
- Zonalar: o'rtada kichik maydon, undan to'rt tomonga yashil bulvarlar; to'rt markaz — ma'muriy (shimol), biznes (sharq), savdo (janub), dam olish bog'i (g'arb); 8 mahalla markazi, halqa yo'l, 4 diagonal prospekt, ko'l bo'yida villalar, tepalikda qasrlar, kvartiralar, daryo uchun bo'sh yo'lak, qurilish maydonlari (yopiq tumanlar — kran, to'siq). Batafsil: `packages/shared/src/masterplan/zones.ts`, `docs/chat/shahar-reja.png`.
- Manzil tizimi: "<Ko'cha nomi>, <raqam>-uy". Nomlanmagan ko'cha — "1-ko'cha".
- Uslub: **yorug', toza, stilize** (2026-11-24, 1-bosqich): deyarli teksturasiz tekis ranglar, qirralari yumaloqroq, yumaloq daraxtlar; kunduzi oq-iliq quyosh, tun qisqa va ochiq. Umumiy va universal — hech bir hududga bog'lanmaydi; uzoqda tog'lar. Milliy narsalar (so'ri, tandir, tok) faqat do'kondagi ixtiyoriy bezaklarning bir qismi.
- Kun/tun sikli. Tunda hashamatli uylar yoritiladi.

## 4. Funksiyalar — versiyalar bo'yicha

### v1 (MVP) — 6–8 hafta
- 3D shahar (1–2 tuman ochiq, qolgani qurilish maydoni)
- Uch rejim: **Shahar** (erkin kamera, boshlang'ich), **Piyoda** (avatar, 3-shaxs kamera), **Mashina**
- Uyni bosish → egasi niki, Instagram linki, qisqa yozuv
- Qidiruv: nik → o'sha uyga teleport
- Mini-xarita
- Bepul uy olish (1 kishiga 1 ta bepul uy limiti)
- Kirish **faqat Telegram bot orqali**: bot nik so'raydi → bir martalik havola (15 daqiqa) → sayt kirgan holda ochiladi. Parol va ro'yxat formasi yo'q; eski parolli akkauntlar Telegram ulamaguncha faqat ko'radi
- "Mening uyim" → stories uchun tayyor rasm
- Yuklanish ekrani (logo + progress), ochilishda qisqa yo'riqnoma
- Kun/tun sikli
- So'z filtri, shikoyat tugmasi
- Admin panel (§6), video yasash (§7)
- FAQ + Telegram orqali yordam
- Qoidalar sahifasi (§10)
- Kunlik avtomatik zaxira nusxa
- Link oldindan ko'rinishi (OG image)
- Til: uz + ru

### v2 — +4–6 hafta
- Pullik uylar va uchastkalar (joy qiymati: markaz, ko'l bo'yi, tepalik qimmat)
- To'lov tizimi (§8)
- Uy levellari (10 ta, har biri oldingisidan kuchli): 1 kichik uy → 2 shinam uy → 3 hovli uy → 4 bezakli uy → 5 katta uy → 6 boy uy → 7 villa → 8 hashamatli villa → 9 qasr → 10 saroy. Level bilan panjara, darvoza, bog' va tungi yoritish ham kuchayadi; villa uchastkasi 7 dan, qasr 9 dan boshlanadi; tangaga hozircha 3 gacha
- Bezaklar: bog', daraxt, hovuz, so'ri, darvoza, panjara, yo'lak, mashina/garaj, tungi yoritish, uy hayvoni
- Nik yorlig'i: oddiy / kumush / oltin; nishonlar ("Shahar asoschisi", "Homiy", "Investor")
- Qo'shni bo'sh uchastkani olib hovlini kengaytirish (faqat oldindan belgilangan joylarda)
- Noyob cheklangan bezaklar (masalan 10 dona), mavsumiy sovg'alar
- Ko'cha nomlari (§5)
- Bilbord, do'kon, ofislarni bizneslarga sotish (moderatsiya bilan)
- Avatar sozlash: yuz, soch, kiyim (do'ppi, chopon...), animatsiyalar (salom, raqs, o'tirish)
- Uyni sovg'a qilish / boshqaga o'tkazish
- Taklif tizimi (shaxsiy link, hisoblagich)
- Reyting: eng hashamatli uylar, eng faol mahallalar
- Foto rejim
- PWA (telefonga ilova kabi o'rnatish)
- Fon musiqasi va shahar ovozi (o'chirish tugmasi)

### v3 — +6–8 hafta
- Ko'p o'yinchi: boshqa odamlarni jonli ko'rish (Colyseus yoki Socket.io)
- Mahalla chati (qattiq filtr + shikoyat)
- Tangalar iqtisodi (§9)
- Umumiy loyihalar: aholi tanga yig'ib bog'/stadion/ko'prik quradi
- Shahar hokimi (oylik saylov), mahalla raislari
- Shahar gazetasi: haftalik yangiliklar → avtomatik Instagram karusel
- Ob-havo, fasllar, bayramlar (Navro'z, Yangi yil, Mustaqillik)
- Kunlik bonus, kanal bonusi, xazina ovi (kuniga 3 ta), tanga o'tkazish
- NPC odamlar, mushuk, kaptarlar; choyxona, bozor, maktab (bezak)
- Eng ko'p hissa qo'shganning haykali maydonda
- Bildirishnomalar Telegram bot orqali
- Instagram kommentlaridan niklarni avtomatik yig'ish (faqat rasmiy Meta Graph API!)

## 5. Ko'cha nomlari

- Admin: shahar nomi, tumanlar, ko'cha chegaralari.
- Yangi ko'cha → birinchi egasi vaqtincha nom qo'yadi.
- Ko'chada 5+ uy egasi bo'lsa → ovoz berish ochiladi (har bir ega 1 taklif, 3 kun, ko'p ovoz yutadi).
- Markaziy ko'chalar → nom pulga sotiladi.
- Qoidalar: so'z filtri + admin tasdig'i, max 25 belgi, takrorlanmaydi, yiliga 1 marta qayta ovoz.
- Ko'cha nomlangan kuni → avtomatik reels.

## 6. Admin panel (faqat admin/moderator; kirish — botga /admin, havola orqali)

- Uylar: egasini o'zgartirish, levelini o'rnatish, bo'shatish
- Tumanlarni ochish/yopish, narxlar, chegirmalar
- Xarita muharriri: yangi bino/bezaklarni kodsiz qo'yish (faqat bo'sh joylarga; qulflangan uchastkalarga tegmaydi)
- Xarita versiyalari + sinov rejimi + bir tugma bilan orqaga qaytish
- Buyurtmalar va to'lovlar
- Bilbord reklamalarini yuklash va moderatsiya
- Ko'cha nomlarini tasdiqlash
- Yordamchi moderatorlar (cheklangan huquq)
- Texnik ishlar rejimi
- Statistika
- Tanga iqtisodi sozlamalari
- Video bo'limi (§7)
- Tashlab ketilgan bepul uylar: egasi 3–6 oy kirmasa → bo'shatish (sozlanadi)

## 7. Video yasash (admin paneldan)

1. Bir yoki bir nechta uyni belgilash (20–30 tagacha birdaniga)
2. Uslub: musiqa, matn, "Bekzod" ovozi (ElevenLabs) bor/yo'q, davomiylik
3. "Video yasash" → kamera uyga uchib boradi → nik chiqadi → 9:16 reels
4. Oldindan ko'rish → tahrirlash → qayta yasash
5. "Telegram'ga yuborish" (tasdiqlash uchun) / post

Texnologiya: **Remotion** yoki headless brauzer (Playwright) bilan 3D sahnani yozib olish. Render — o'z kompyuterda (bepul).

## 8. To'lov (keyinroq hal qilinadi)

- Variant A (hujjatsiz, avtomat): kartaga o'tkazma + **noyob summa** (masalan 50 017 so'm) + bank Telegram xabarnomasini o'qib avtomatik solishtirish. Uy 30 daqiqaga band qilinadi.
- Variant B (rasmiy): Payme/Click biznes — YaTT yoki firma kerak, % komissiya.
- Kod boshidanoq ikkala variantni qo'llashi kerak (payment provider interfeysi).
- **Telegram Stars** (bot orqali): `/dokon` yoki saytdagi yulduzli tugma (`?start=buy_<kod>`) → hisob-faktura → `successful_payment` → darhol bajariladi. Narx yulduzda: so'm / `premium.starsRate` (200).
- Pulga sotiladi: tanga paketlari (5 ta; 1–2-paket faqat karta, Stars kamida 50 ⭐), premium uy (**hozircha yopiq** — `premium_house_enabled=false`, keyin egasi bilan qayta loyihalanadi), bezaklar **level cheklovisiz** (1–4-level uylarda pulli bezak nuqtalari: garaj oldi, old hovli, darvoza yoni, burchaklar), salyut (24 soat), noyob nik joylari (keyin). Hamma to'lov avtomatik tasdiqlanadi, `payments` jadvalida; admin qaytaradi (Stars — Telegram orqali).
- **`payments_enabled=false`** turganida saytdagi pul tugmalari "Tez kunda", bot "tez kunda" deydi.
- Yosh chegarasi qo'yilmaydi.

## 9. Tanga iqtisodi (v3)

- Pul birligi: **Tanga** / «Монеты». Topish faqat shulardan: birinchi 100 kishi 1 000; kunlik kirish 100 (7-kuni +300, bir kun o'tkazilsa seriya noldan); Telegram kanalga obuna 300 (bir marta, bot `getChatMember` bilan tekshiradi); do'st taklifi 500 (do'st uy olganda); "Haftaning hovlisi" g'olibi 2 000; xazina 50 (kuniga 3 ta). Topshiriqlar yo'q.
- Tanga o'tkazish: kuniga yuborish ≤ 500, qabul ≤ 1 000, komissiya yo'q, faqat uyi va Telegrami bor akkauntlar orasida, o'ziga yo'q; admin "Iqtisod" sahifasida ro'yxat.
- Chatga yozish tekin.
- Sarflash: bezaklar, uy darajasi, ovoz.
- Barcha narx va mukofotlar admin paneldan sozlanadi (inflyatsiyani oldini olish).
- Hamma operatsiyalar **serverda** tasdiqlanadi (aldashga qarshi).

## 10. Huquqiy va xavfsizlik

- Qoidalar: uy — **virtual narsa**, haqiqiy mulk emas; pul qaytarish siyosati; loyiha yopilsa nima bo'ladi; maxfiylik siyosati; akkaunt/ma'lumotni o'chirish.
- 3D model va musiqa — faqat bepul litsenziyali (CC0: Kenney, Poly Haven va h.k.).
- Bilbordda boshqa brend logotipi — faqat ruxsat bilan.
- Parollar shifrlangan (Supabase Auth).
- Rate limit, bot/spamga qarshi himoya.
- Xatolar monitoringi (Sentry, bepul).
- Daromad va soliq masalasini mutaxassis bilan aniqlash.

## 11. Texnologiyalar (hammasi bepul tarif)

| Qism | Texnologiya |
|---|---|
| 3D | Three.js + React Three Fiber (Unity WebGL — YO'Q) |
| Frontend | React + Vite + TypeScript |
| Modellar | Blender → glTF/GLB + Draco/Meshopt, teksturalar KTX2 |
| Baza + Auth | Supabase (Postgres, Auth, Storage) |
| Hosting | Cloudflare Pages (`<nom>.pages.dev`, domen shart emas) |
| 3D fayllar | Cloudflare R2 |
| Bot / server funksiyalar | Cloudflare Workers / Supabase Edge Functions |
| Ko'p o'yinchi (v3) | Colyseus yoki Socket.io |
| Video | Remotion / Playwright |
| Monitoring | Sentry, Cloudflare Analytics |
| Kod | GitHub |

## 12. Optimallashtirish (kuchsiz telefonlar)

- Yorug'lik/soya **bake** qilinadi (real-time soya yo'q yoki faqat "yuqori" sifatda)
- Instancing: 5–10 xil uy modeli, rang/bezak bilan farqlanadi
- LOD: uzoqdagi uylar oddiy shakl
- Chunk streaming: faqat atrofdagi mahalla yuklanadi
- Fog: uzoq masofa yashiriladi
- Avtomatik sifat: past/o'rta/yuqori; FPS tushsa o'zi pasayadi
- Birinchi yuklanish 3–5 MB, 2–4 soniya; brauzer keshi
- Maqsad: arzon Android'da 30+ FPS

## 13. Ishga tushirish

1. Kutish ro'yxati sahifasi ("Uyingni band qil") — ochilishdan 1–2 hafta oldin
2. Beta sinov: 20–50 kishi
3. Yuklama sinovi (1000 bir vaqtda)
4. Ochilish: birinchi 100 kishiga "Shahar asoschisi" nishoni
5. Instagram: har kuni yangi uylar reels, haftalik gazeta

## 14. Hali hal qilinmagan

- [x] Shahar nomi: **CityLand UZ** (Telegram va Instagram: `citylanduz`)
- [ ] Yakuniy vizual uslub tasdig'i (1-bosqich uslubi tayyor, egasi ko'rib chiqadi)
- [ ] To'lov usuli (A yoki B)
- [ ] Horizo Tour binosi kerakmi (keyin ko'riladi)

## 15. Papka tuzilishi (taklif)

```
cityland-uz/
├─ PLAN.md
├─ apps/
│  ├─ web/          # 3D sayt (React + R3F)
│  └─ admin/        # admin panel
├─ packages/
│  └─ shared/       # turlar, uchastka sxemasi, util
├─ server/          # Workers / Edge Functions, Telegram bot
├─ video/           # Remotion loyihasi
├─ blender/         # .blend manbalar + eksport skriptlari
├─ assets/          # eksport qilingan GLB/KTX2
└─ supabase/        # migratsiyalar, RLS siyosatlari
```

## 16. Ish tartibi (agent uchun)

1. **Birinchi vazifa:** bitta kichik mahalla prototipi — 20–30 uy, avatar bilan yurish, uyni bosganda nik chiqishi. Telefonda tezlikni sinash.
2. Keyin: uchastka sxemasi (5 000 ta, qulflangan) + Supabase baza.
3. Keyin: v1 qolgan funksiyalari → admin → video.
4. Har katta qadamdan keyin "Holat" bo'limini yangila va GitHub'ga commit qil.
5. Shubha bo'lsa — §2 qoidalarini buzmaydigan variantni tanla.

## 17. Agentlar va asboblar

- Ishlatiladigan agentlar: **Claude Code** (VS Code plagini) va **Antigravity/Gemini** — navbatma-navbat, hech qachon bir vaqtda emas.
- Agent almashishdan oldin: oxirgi ishni `git commit` qil, "Holat" bo'limini yangila.
- Papka ildizida `CLAUDE.md`, `GEMINI.md`, `AGENTS.md` bor — hammasi shu PLAN.md ga yo'naltiradi.
- Murakkab 3D sahnalar — imkon bo'lsa Claude bilan.

### Blender bilan ishlash
- **Blender MCP (blender-mcp)** — dizayn va sinov paytida Blender'ni jonli boshqarish (Claude va Antigravity'ga ulanadi).
- **Python skriptlar** — asosiy ish shu orqali (takrorlanuvchan):
  - `blender -b shahar.blend -P blender/scripts/<skript>.py`
  - 5 000 uchastkani bosh reja bo'yicha joylashtirish (uchastka sxemasi `packages/shared` dagi ma'lumotdan o'qiladi — joylar o'zgarmaydi)
  - Modellarni GLB ga eksport + Draco/Meshopt siqish, teksturalarni KTX2 ga
  - Video uchun kamera yo'llari
- Skriptlar `blender/scripts/` da saqlanadi.

## Holat

> Oxirgi yangilanish: 2026-12-01. Ishga tushirish va internetga chiqarish: README.md.

- [x] **13-qadam, Haqiqiy ochilish (2026-11-26)** — to'lov faqat Telegram Stars va faqat botda (`payments_stars`, karta o'chiq; saytda to'lov komponenti yo'q — test), kichik paketlar olib tashlandi (3 paket: 60/125/250 ⭐), botda `/paysupport` va `/terms`; tozalash tugmasi sinov rejimini ham o'chiradi (tugmani egasi bosadi); snapshot `GET /snap/*` (ETag/304, Supabase yuki odamlar soniga bog'liq emas), `my_ping` kuniga tuman uchun 1 marta, yuklama sinovi 500 kishi (`YUKLAMA-HISOBOT.md`); cron sog'liq tekshiruvi (sayt, Supabase, Render — uxlamaydi; 2 marta xato → egasiga, soatiga 1 ta), mijoz xatolari → admin "Xatolar", `/stat` da baza hajmi, `npm run restore` (bir buyruq); bot `start=from_bio|from_reels` manbasi, tuman 80% to'lsa keyingisi o'zi ochiladi; `OCHILISH-ROYXAT.md` (`0031`–`0034`).
- [x] **14-qadam, Tuzatish 5 — haqiqiy loyiha (2026-11-27)** — "sinov rejimi" o'rniga egasi-admin huquqlari doimiy (`private.is_owner_admin`; admin xaridi `is_admin`, daromadga kirmaydi; "Uy berish" — admin panel va saytda faqat adminga); saytda/admin/botda "sinov" so'zi yo'q (test bilan); "+" va "kutyapti" — kamida 1 uyi borga (admin ham) yo'q, profil kelguncha chizilmaydi (`showClaimMarks`, `e2e/prod.mjs` da tekshiriladi); ishlab chiqarishda sinov davri ma'lumotlari zaxiradan keyin o'chirildi (`svc_launch_reset`, `/bot/backup`); shahar kamerasi 450/600/750 m, ko'rinish 1 100/1 400/1 800 m; hamma uylarning niki (atlas + bitta instanced qatlam, declutter); tanga paketlari kartalari (`0035`–`0037`).
- [x] **15-qadam, Tuzatish 6 — narxlar, levellar, chegirmalar, admin katalog (2026-11-27)** — tanga narxlari × 0,5 (`private.round_price`: 10 / 50 / 500 qadam, o'rtada juftga), to'plam 20% avtomatik, uy leveli 150/500/1 000/1 750, salyut 1 000, paketlar 5 000/50 ⭐, 12 000/100 ⭐, 28 000/200 ⭐; bezak leveli egasi jadvalidan (yangi tovar — narxdan avtomatik, nuqta istisnosi, qo'lda qo'yilgani saqlanadi); hovli joylari 2/4/6/10/16, nuqtalar 1-leveldan; muddatli chegirmalar (narx serverda, do'konda "Chegirmalar"); admin Bezaklar — joyida tahrir, arxiv, filtr, ommaviy amallar, 1 sahifali yangi tovar (`0038`–`0041`).
- [x] **24-qadam, saytga chiqarish (2026-11-30)** — egasi ruxsati bilan 20-D (yuklama), 22 (reyting), 23 (bo'limlar): zaxira (ombor, Telegram, `.zaxira/`) → baza 0045, 0046 → Worker → `main` (sayt va jonli server) → admin CSP; tekshiruvlar va 15 daqiqa kuzatuv xatosiz.
- [x] **25-qadam, Tuzatish 11 — saytdagi kamchiliklar (2026-11-30)** — hisoblagich: `lively_min_total` (50) dan kam uyda "Asoschi joylari: N ta qoldi · +C tanga", bugun 0 bo'lsa "Shaharda M ta uy"; yagona raqam formati `fmt` ("50 000") va skaner test; saylov bo'lmasa bo'lim yo'q; `profiles.hide_rank` + Admin → Foydalanuvchilar "Reytingda ko'rsatmaslik" (audit); tutuq belgisi yagona (o‘/g‘ → ‘, tutuq → ’; `scripts/tutuq.mjs` + test); pastki menyu aria-label; tor ekranda uy kartasi va reyting "Siz" qatori; manzil tanlangan tilda (`0047_tuzatish11.sql`, `e2e/kirgan.mjs`) — **saytda** (egasi ruxsati bilan: zaxira → baza 0047 → Worker → main; prod-check xatosiz, faqat R3F ichidagi THREE.Clock ogohlantirishi).
- [x] **26-qadam, admin 'Xarita' muharriri olib tashlandi (2026-11-30)** — saytda 0 obyekt → `packages/shared/data/scenery.json` = []; admin bo'limi, `?xarita=`, `admin_map*` (0048) olib tashlandi, jadvallar qoladi, `api_boot.objects` bo'sh; manzara Blender'da (`scenery_export.py` + `check-scenery.ts`, `packages/shared/src/scenery.ts`) — **saytda (32-qadam, 2026-12-01)**.
- [x] **27-qadam, Instagram 'birga o‘yna' (10–12-postlar) (2026-11-30)** — soxta o'yinchilar (umumiy niklar, `director.pose`), haqiqiy chat oynasi telefon ichida, open uslubi tuzatildi (panel ichida 104 px, tutuq yopishgan), `{plan.mahallalar}`; 11-post qadaladi.
- [x] **28-qadam, yangi logotip (2026-11-30)** — 'Tungi shahar': favicon (soddalashtirilgan), logo, PWA 192/512 + maskable, apple-touch, og.png, admin, insta postlari; rang #0d1a2e — **saytda (32-qadam, 2026-12-01)**.
- [x] **29-qadam, Instagram: 3 ta karusel (2026-11-30)** — 31 A shahar va uy, 32 B do'stlar bilan, 33 C tanga va bonuslar (6 slayd, '2/6', alt, ruscha izoh); xazina o'chiq → 'Haftaning hovlisi'; `docs/insta/joylash/` (C→B→A, 01–12) va `npm run insta:telegram` (token `server/.dev.vars` da; yuborish egasidan so'rab).
- [x] **30-qadam, dizaynli premium uylar (2026-12-01)** — villa 150⭐, shale 150⭐, saroy 100⭐; faqat villa uchastkasi, faqat Stars; alohida `premium-kit.glb` (kerak bo'lganda yuklanadi); uchastka oynasida "Ko'rish" (3D) va "Olish" (bot `hd_…`), do'kon Premium → Uylar; "Premium" (tier 5, level oshmaydi), nikda oltin yulduz, reytingda +designScore; harakatlar (tutun, bug', olov, favvora, suv); admin "Premium"; baza 0049; bayroq `premium_designs_enabled` sukutda o'chiq — **saytda (32-qadam, 2026-12-01)**.
- [x] **32-qadam, Tuzatish 13 (2026-12-01)** — saroy fasadi 0,75 m ichkariga (premium-kit qayta eksport, test qat'iy 21.05); `.gitignore` (premium-yangi ish rasmlari, premium-bezak, insta-dizayn, .agent/*.png); egasi ruxsati bilan saytga: zaxira → baza 0048 → 0049 → Worker → main (sayt, jonli server, admin); prod tekshiruvlari xatosiz; premium uylar bayrog'i o'chiq.
- [x] **31-qadam, 7 ta premium bezak (2026-12-01)** — vertolyot 120, kino 110, raqs 100, shar 90, neon 80, mushak 70, prozhektor 60 ⭐ (faqat Stars, `price_uzs` = ⭐×200); Blender `kit_pdecor.py` → `premium-kit.glb` + `premium-decor.json`; katta nuqta (old_hovli_chap), neon tomda (1-leveldan, dizaynli uyda ham), vertolyot/kino kichik hovliga `no_room`; harakatlar `pdecorFx.ts` (kuchsiz telefonda o'chiq), neon nik `NeonSigns.tsx`; mushak kuniga 1 (`my_fireworks`, jonli server `svc_fireworks_recent`); do'kon guruhlari Obro‘/Do‘stlar bilan, tungi rasm; baza 0050; insta `pbezak-*` — **saytda (2026-12-02)**.
- [x] **34-qadam, tungi ko'rinish va realroq shahar (2026-12-02)** — tun ~6 baravar to'qroq (osmon, oy, umumiy yorug'lik), derazalarning ~yarmi yonadi (har deraza alohida, uy bo'yicha barqaror), emissiv/bloom kuchsizroq, Foto "Tun" mos; chiroqlar ostida yer yorug'lik doiralari (`lampPools.ts`); mahalla ko'chalarida chiroq va qator daraxtlar, zebra, chorrahada svetofor (kit `svetofor`); uylar rangi ±6% farq; piyodalar o'rtada 20, yuqorida 32; FPS o'rta sifatda −5% gacha; rasmlar `docs/chat/tun-oldin-keyin/` — **saytda** (2026-12-02, 36 bilan birga).
- [x] **36-qadam, binolar auksioni (2026-12-02)** — lotlar (jamoat binolari, 24 mahalla markazi binosi, 100 do'kon; ofis va davlat — sotilmaydi), so'rov (Telegram + uy) → N ta → admin narx → 1 kunlik auksion; stavka botda Stars bilan oldindan, oshirilsa avtomatik qaytarish, +5 daq cho'zish, 1 soat eslatma, g'olib — oltin nik, "Egasi" lavhasi, nom va Instagram; baza 0051, bot `auction.ts`, sayt `LotPanel.tsx`, admin "Auksion", e2e `auksion.mjs` — **saytda** (2026-12-02, egasi ruxsati bilan: zaxira → baza 0051 → server → sayt va jonli server; `e2e/prod.mjs` ✅).
- [x] **37-qadam, Palma orol (2026-12-02)** — egasi qulfni ochishga ruxsat berdi; `masterplan.json` o'zgarmadi: lagunadagi 195 eski villa uchastkasi `plots_removed` (egasiz, tekshirildi), orol — 13 barg, 246 ta yopiq villa uchastkasi `PO-Bxx-nn` (`palma.lock`, baza `palma_plots`), tana-bulvar, toj, yarim oy, 2 mayoq, tunnel, monorels estakadasi, 7 qurilish joyi; kirish — chiroqli ko'prik va "PALMA OROL" darvoza-arki (`palma-kit.glb`); shahar chegarasi janubi-sharqda kengaydi; "Tez kunda" oynasi, xarita va teleport; baza 0052, e2e `palma.mjs`, rasmlar `docs/palma-orol/37-kirish/`; **saytda (2026-12-02 15:45, egasi ruxsati bilan)** — zaxira, baza 0052, server, sayt va jonli server, `e2e/prod.mjs` va `e2e/prod-palma.mjs` ✅. Qulf yana yopildi.
- [x] **37b-qadam, Palma orol tuzatish (2026-12-02)** — yon barglarda 1 qator villa (kesim: qum 2 · piyoda 3 · yo'l 6 · uchastka 30 · plyaj 6 = 47 m), o'rta bargda 2 qator; barglar burchagi/boshlanishi qayta hisoblandi, villalar suv ≥ 60 m joydan (`FROND_VILLAS`, `scripts/palma-villas.ts`) — **124 villa**, har yon bargda to'liq 1 qator (tuzatish 2026-12-03: barglar qayta joylandi, har bargning o'z villa tomoni, suvdagi joylar boshqa quruqlikdan ≥ 20 m, monorels ark ortidan); har villaga pristan 2,5×12, yaxta joyi 6×22 (pristan uchida), "Suvda" 7×6 (`PALMA_BERTHS`, saytda faqat pristan); `palma.lock` yangilandi, bosh reja o'zgarmadi; baza 0053 (246 → 124, egasiz); testlar: suv ≥ 60 m, suv yo'li ≥ 20 m, joylar kesishmaydi; rasmlar `docs/palma-orol/37b/` — **saytga chiqarish egasidan so'raladi**.
- [x] **38-qadam, lokal va server 1ga 1 (2026-12-03)** — git: ish faqat `main` da (lokal `main` origin/main ga tenglashtirildi, 26-xarita'dagi 4 commit o'tkazildi, eski branchlar arxiv); versiya `v-<commit>` sayt va adminda burchakda (saytda faqat admin, lokalda doim; `/version.json`), Worker `GET /version`; `npm run farq` — commitlar, qo'llanmagan migratsiyalar, sayt/admin/Worker versiyasi, yetishmagan o'zgaruvchilar (faqat nomlari); `npm run chiqar` — tekshiruvlar (typecheck, test, build, migratsiya faqat qo'shuvchi, `demo_` yo'q, e2e "Serverdek") → zaxira → baza → Worker → `main` push → haqiqiy saytni tekshirish, xato bo'lsa sayt/admin (Pages) va Worker avtomatik orqaga + botga "⚠️", muvaffaqiyat — "✅ Serverga chiqdi" (`--quruq` — faqat tekshiruv); lokal soxta aholi ~300 uy (`server/dev/aholi.ts`, 60 ta `demo_` egasi, premium, auksion g'olibi, Palma egalari; `AHOLI=yangi` qayta yaratadi); lokal rejim tugmasi (admin burchagida): "Hammasi ochiq" / "Serverdek" (serverdagi sozlama va katalog nusxasi, foydalanuvchi/to'lov/uylarsiz, maxfiy sozlamalarsiz; `server/dev/rejim.ts`); testlar `server/test/lokal38.test.ts`, `e2e/serverdek.mjs`; rasmlar `docs/chat/lokal-38/` — **birinchi haqiqiy chiqarish (37b) egasi "chiqar" deganda**.
- [x] **21-qadam, Instagram postlar — yangi dizayn (2026-11-30)** — egasi tanlagan "ARALASH": `xarita` (kechki osmon, oltin nur yo'llar, pin va belgilar) va `open` (tepada rasm, pastda ulkan ingichka so'zlar) uslublari shaxmat tartibda, oxirgi slayd hamma postda chaqiriq; Montserrat; tanga raqamlari sozlamadan (`insta/shablon.mjs`, `docs/insta/matnlar.md`); rasmlar gitda emas (`npm run insta`).
- [x] **22-qadam, Tuzatish 9 — admin rasmlari, yangi reyting (2026-11-30)** — admin CSP `img-src` ga sayt domeni (rasm topilmasa plashka; CSP va rasm fayllari testi); reyting: haftaning hovlisi kartasi, 3 tab (Mashhur · Hashamatli · Taklif), shohsupa, 4–20-o'rinlar, pastda "Siz" (`my_rank`), admin va xodimlar reytingda yo'q, mahallalar va ball olib tashlandi (`0046_reyting.sql`, `RankPanel.tsx`) — **saytda (24-qadam)**.
- [x] **23-qadam, Tuzatish 10 — bo'limlarni soddalashtirish (2026-11-30)** — do'kon kategoriyalari bitta suriladigan qatorda (Yangi · Chegirmalar · … · Maxsus), qulfda "N-levelda ochiladi"; Uyimda Bezash · Uy yozuvi · Surat va bitta oltin "Do'stni taklif qilish", "L5 · maksimal"; boshqa uyda faqat "Yaqindan ko'rish", "…dan beri shaharda"; bezash nuqtalari turiga qarab belgili, band nuqtada bezak rasmi; uy qurishda yozuv yo'q, asoschi bonusi tushunarli; tanga oynasida bajarilganlar; yordam narxlari sozlamadan (uz/ru, 8 savol); "Reyting", "Qoidalar va maxfiylik", sovg'alar bo'sh holati, hokimiyat izohi — **saytda (24-qadam)**.
- [x] **20-qadam, Tuzatish 8 — tartib, 9-post, foto ombori, yuklama (2026-11-30)** — A: `.gitignore` (maxfiy va vaqtinchalik fayllar), Instagram rasmlari gitdan chiqarildi (tarix qayta yozilmadi), `e2e/prod-check.mjs`; B: 9-post — tanga shkalasi, postlardagi tanga raqamlari saytdagi sozlamadan (`insta/coins.mjs`, `/snap/boot`); C: `shots` ombori kunlik tozalash (`0044`, `server/src/shots.ts`: `shots_ttl_days`=30, Storage API, jurnal, 80 % → egasiga bot xabari, admin Sozlamalarda karta) — ishlab chiqarishda; D (7-qadam): uylar `?since=` farqi, ±10 s siljish, salyut snapshotdan, kunlik faollik jonli serverdan to'plab (`svc_presence`, `0045`), chat xonalari, panjara + mashinada 220 m + uzoqdagilar 4 Hz; yuk sinovi 1 000 × 10 daq: Supabase 227 → 25 so'rov/daq (`YUKLAMA-HISOBOT.md`) — **saytda (24-qadam, 2026-11-30)**.
- [x] **19-qadam, Tuzatish 7 — uy surati, ulashish, referal tangalari (2026-11-28)** — "Uyimni suratga olish": Foto rejimida kamera faqat o'z uyi atrofida (360°, 25–65°, cheklangan zoom; `logic/houseOrbit.ts`), bir nechta uy bo'lsa tanlash; saqlash/ulashish har muhitda (`logic/shareEnv.ts`, `app/share.ts`: Telegram downloadFile/shareToStory, eski Telegramda bot chatga yuboradi — `POST /photo/send`, `shots` ombori; telefonda ulashish oynasi; Instagram ichida ko'rsatma), har ulashishda o'z taklif havolasi `t.me/<bot>?start=r_<kod>`; saytda "nusxalash" o'rniga "Ulashish"; do'st taklifi bezak o'rniga tanga — har do'st +500, bosqichlar 3/10/25/50 → +2 000/+6 000/+15 000/+40 000 bir marta (`0043_referal.sql`, `coins.referralSteps`, admin Iqtisod), saytda va botda shkala, bot tabrigi.
- [x] **17-qadam, Foto rejimi (2026-11-27)** — panel: yorug'lik (Hozirgi / Oltin soat / Tun), maket effekti (tilt-shift, 3 kuch), format 9:16 / 4:5 / 1:1, "Mening uyim", Suratga olish → Saqlash / Ulashish; oltin soat (quyosh ~20°, #FFC98A, rang tuzatish), tun (to'q ko'k, derazalar yorqinroq, bloom); kadr 2× supersampling → 1080×1920 / 1350 / 1080, belgi (CityLand UZ, @nik, havola); effektlar faqat Foto rejimida — o'yin FPS o'zgarmadi (`logic/photo.ts`, `world/photoFx.ts`, `PhotoLayer.tsx`, `PhotoPanel.tsx`).
- [x] **16-qadam, Instagram postlari (2026-11-27)** — 9 ta ochilish posti (34 slayd, 1080 × 1350) lokal demo shahardan Foto rejimi grafikasida (A — oltin soat + maket, D — tun), `docs/insta/matnlar.md` (yagona manba), `izohlar.md`, `korinish.png` (3×3), `npm run insta`; promo video va reels (2–3-bo'lim) hali qilinmagan.
- [x] **6f-qadam, Tuzatish 4 (2026-11-26, egasi telefonda sinagach)** — tanga yuborish olib tashlandi (`coins_transfer_enabled=false`, kod qoladi); admin sinov rejimi o'chiq bo'lsa, istalgan uyi bor odamga "+" yo'q; Premium va tanga paketlari saytda faqat ko'rinadi, xarid botda (`?start=buy_<kod>` → rasm, narx, ⭐ to'lov; to'lov o'chiq — "Tez kunda"; sinov rejimida "Sinov xaridi"); xazina ovi vaqtincha o'chirildi (`treasure_enabled=false`); `e2e/prod.mjs` mustahkamlandi, egasi kompyuteridagi ulanish muammosi tashxisi SAVOLLAR'da (`0030_tuzatish4.sql`).
- [x] **6e-qadam, Tuzatish 3 (2026-11-26)** — bepul uyi bor odamga (`free_used`) bo'sh joylardagi "+", sariq ramka va "kutyapti" belgilari chizilmaydi, uy olingan zahoti yo'qoladi; bo'sh joy oynasida qurish tugmasi o'rniga kichik izoh; "Bepul uy oling" kartasi yo'q; hisoblagich o'z uyiga olib boradi. Admin sinov rejimida — hammasi ko'rinadi (`logic/lively.ts` `canClaimFree`). 2-band: serverdan kelgan ro'yxat maydoni yo'q bo'lsa ham oyna yiqilmaydi (`logic/safe.ts` `listOf` — Reyting, uy, ko'cha, saylov, gazeta, loyihalar); bitta oyna xato bersa faqat o'sha oyna "Yuklab bo'lmadi · Qayta urinish"; README: yangi koddan keyin `npm run dev` ni qayta ishga tushirish; vitest `maxWorkers: 3` (baza testlari xotirani to'ldirmasin).
- [x] **6c-qadam, Telegram bot (2026-11-26)** — sayt Telegram Mini App bo'lib ochiladi (`web_app` tugmalar, Menu tugmasi): `initData` HMAC tekshiruvi (`server/src/webapp.ts`, 24 soat) → avtomatik kirish, akkaunt yo'q bo'lsa botga qaytaradi; `ready/expand/requestFullscreen/disableVerticalSwipes`, Telegram "Orqaga" tugmasi, tebranish, Stars `openInvoice` (`/pay/stars/link`); brauzer havolasi qoldi. Til: birinchi `/start` Telegram tilidan taxmin + tugmalar, keyin faqat bitta tilda; Sozlamalarda almashadi, sayt tili bilan bitta maydon (`my_lang`, `?til=`); hamma matn `server/src/botText.ts`. Pastda doimiy menyu 2×3 (Shahar, Uyim/Uy olish, Do'kon — Mini App; Do'st taklif, Adminga yozish, Sozlamalar). Do'st taklifi (havola, shkala, `t.me/share`). Kanalga avtomatik postlar (kunlik 20:00, haftaning hovlisi, loyiha, milestone; har biri `channel_posts` da yoqiladi; navbat, 5 marta qayta urinish). Egasi buyruqlari `/stat`, `/hammaga` (ko'rinishi → kimga → yuborish, rasm ham), `/murojaatlar`, `/nizolar`, `/admin`. Tozalash: uy sovg'asi va reklama xabarlari yo'q, `/parol` bayroqcha ortida. `npm run bot:setup` — buyruqlar (uz/ru, admin alohida), tavsif, Menu tugmasi, webhook (`0029_bot.sql`, `server/src/botSetup.ts`).
- [x] **6d-qadam, Tuzatish 2 (2026-11-26)** — do'konda so'm narxi yo'q (to'lov yoqilganda qaytadi), "Yana X tanga kerak" → "Tanga olish"; tablar 2 qator, 4 tadan, surishsiz; admin sinov rejimida do'kon va bezashda qulf yo'q; "Ekranni tozalash" faqat Menyu'da, panel aylantirish chizig'i ingichka; admin — faqat egasi (`ADMIN_TELEGRAM_ID` bazada `private.owner`, boshqa admin roli trigger bilan rad, moderator o'chiq, admin panelda parol shakli faqat DEV, saytda admin izi faqat egasida); do'konda "Premium" bo'lim (Uylar · Bezaklar · Mashinalar · Tangalar; `is_premium` — tangaga sotilmaydi, level cheklovisiz; bo'sh kategoriyada "Tez kunda"); nik yorlig'i katta (60 m gacha ekranda bir xil, o'z uyi sariq + uy belgisi, "L5" ichida); Cloudflare Web Analytics (`VITE_CF_ANALYTICS`), `?from=bio` manbasi va admin "Umumiy"da 7 kunlik ro'yxat; bo'sh shahar: markazga yaqin 20 joyda yonib-o'chadigan belgi, "Bugun N kishi uy oldi · jami M", "@nik hozirgina uy oldi" (`lively_start`) (`0028_tuzatish2.sql`).
- [x] **6b-qadam, Qo'shimcha 1 (2026-11-25)** — nik: botda aniq sabab bilan format tekshiruvi (`@`, `instagram.com/` va oxiridagi nuqta olinadi), tasdiq qadami ("Shu to'g'rimi? instagram.com/<nik>" → "Ha, to'g'ri"), namuna — kanal nomi; nik nizosi ("Bu nik meniki" → skrinshot → admin "Nik nizolari" → egasiga 7 kun → qaror; eski egasining uyi/tangasi qoladi, yangi nik yozadi; `nick_disputes`); kechki eslatma 19:00 (kuniga 1 ta, seriya matni, /stop — o'chadi, /start — yoqiladi); Uyim'da taklif shkalasi 1 → 3 → 10; kirish animatsiyasi (sessiyada bir marta, tegilsa to'xtaydi, past sifatda qisqa); "Yangi qo'shningiz" (60 m, kuniga 3 ta); "Bosh ekranga qo'shish" kartasi (2-kirishdan, 14 kun pauza, iPhone/Instagram ko'rsatmasi); shahar loyihalari: 3D taxta (nomi · %), to'lganda bot va kanalga e'lon, eng ko'p qo'shgan 3 kishi; botda "✍️ Adminga yozish" (matn/rasm, 2 daqiqada bitta murojaat, kuniga 5 ta, admin Telegram'da "reply" → foydalanuvchiga; admin panel "Murojaatlar") (`0026_qoshimcha.sql`, `server/src/support.ts`).
- [x] **6a-qadam, Tuzatish 1 (2026-11-25)** — tabrik ochiq oynani yopmaydi (pastki kartada kutadi, taymer bitta); piyoda/mashina ochiq joyda va oldi 8 m bo'sh tomonga qarab chiqadi (`logic/spawn.ts`); lokalda kanal tekshiruvi 503 o'rniga tushunarli matn, `DEV_CHANNEL_OK=1`; har `t('…')` kaliti ikkala tilda — test; parol yo'li qaytdi, lekin `password_login` (sukut false) ortida — server 403; premium uy `premium_house_enabled=false` ortida; tanga paketlari 5 ta (500…16 000; 1–2-paket faqat karta, Stars ≥ 50 ⭐, `starsMin`), "Eng foydali"/"Ommabop"; admin sinov rejimi (`test_mode`: cheklov yo'q, tanga yechilmaydi, "Sinov xaridi", hammasi `is_test`, "Sinov ma'lumotlarini tozalash"); `ADMIN_TELEGRAM_ID` avtomatik admin, lokal "Admin sifatida kirish"; interfeys: xabar oyna tugmasini yopmaydi, uy sovg'asi olib tashlandi, Mashinalarim faqat egadagi (nom katalogdan, tezlik narxga mos), mavsumi tugagan bezak yashirin, Buyurtma/Reklama — to'lov yoqilganda, do'kon tablari so'nish va surilish, yurak — bitta tugma, reytingda ball izohi; soddalashtirish: avatar va gazeta yo'q, sozlamada faqat Til va Ovoz (interfeys doim to'q, sifat avto, botda /stop), chat — Umumiy va (uyi borlarga) Mahalla, ko'cha oynasi yo'q, "Haftaning hovlisi" — bot so'rovnomasi (o'tgan hafta eng ko'p yurak olgan 5 uy, 48 soat, 2 000 tanga + nishon, bot va kanalda e'lon) (`0025_tuzatish.sql`).
- [x] **6-qadam, IQTISOD-PROMT qoldiqlari (2026-11-25)** — admin "Xabarlar": bot orqali xabar hammaga / bitta tumanga / kutish ro'yxatiga (navbat bilan, ~25 xabar/soniya; bildirishnomani o'chirganlarga umumiy xabar bormaydi) va so'rovnoma (2–6 variant, bot tugmalari, natija admin panelda). "Elchi" nishonlari (10 / 50 / 100 do'st). Bot menyusida "Mening uyim". Qoidalar va maxfiylik matni yangilandi (bot orqali kirish, tanga virtual, 3 oy qoidasi). README: zaxiradan tiklash (`0024_messages.sql`).
- [x] **6-qadam, F (2026-11-25): raqobat tahlilidan** — yurak (`my_heart`: boshqaning uyiga bir marta, o'ziga emas; uy egasi almashsa nol), uy oynasida soni va tugma, Top'da "Eng mashhur uylar". Stories rasmi: CityLand UZ logosi, nik, manzil, shaxsiy taklif havolasi; havola nusxalanadi va Instagram "Havola" stikeri ko'rsatmasi chiqadi. Referal sovg'alari (`referral_gifts`: 1 — gulzor, 3 — besedka, 10 — sedan; pulli nusxa — har qanday levelda qo'yiladi). Kunlik zaxira adminning Telegramiga `.json.gz` (45 MB dan katta — bo'laklab) (`0023_social.sql`, `cron.ts`).
- [x] **6-qadam, E (2026-11-25): premium (kod tayyor, to'lov o'chiq)** — `0022_premium.sql`: `premium` sozlamasi (paketlar 1 000/3 300/8 000/19 000 tanga — 10/25/50/100 ming so'm; uy 1–5-level 10–60 ming + villa 40 000, qasr 100 000; salyut 10 000 so'm yoki 2 000 tanga; 1⭐ = 200 so'm). Buyurtma turlari `coins`, `salute`; holat `refunded`. Stars: `svc_stars_order` / `svc_stars_check` / `svc_payment('stars')`; bot `/dokon`, `buy:` tugmalari, `/salyut matn`, `?start=buy_pack1|d_<bezak>|h_<uchastka>_<level>|t_<uchastka>_<level>|salute`. Pulli bezak: `owned_decor.paid`, `decor_anchors.paid_level` — 1–4-level uyda faqat pulga olingan nusxa va faqat pulli nuqtada, level joylari soniga kirmaydi. Saytda `PayButtons` (o'chiq — "Tez kunda"; yoqilgan — karta + Stars), tanga paketlari va salyut (Tanga oynasida), premium uy (level tanlash), salyut lentasi. Admin: to'lovlar ro'yxati, qaytarish (Stars — `POST /pay/refund`, tanga paketi qaytarilsa tangasi olinadi). `nick_spots` — skelet.
- [x] **6-qadam, D (2026-11-25): tanga** — topish: asoschi 1 000, kunlik 100 (7-kuni +300, seriya 1..7, bir kun o'tkazilsa noldan), kanalga obuna 300 (sayt "Obunani tekshirish" → `POST /coins/channel`, botda "Obuna bo'ldim"; `getChatMember`; bir Telegramga bir marta), do'st taklifi 500, haftaning hovlisi 2 000, xazina 50 × 3 (har biri boshqa joyda). Topshiriqlar olib tashlandi. Tanga o'tkazish (`my_send_coins`: ≤500 yuborish, ≤1 000 qabul, komissiyasiz). Admin "Iqtisod": qiymatlar, 7 kunlik kirim/chiqim, o'tkazmalar ro'yxati. Mavsumiy bezaklar 500–600, mangal/it uyi 400, maydoncha 1 000, nik lavhasi 200 (`0021_coins.sql`).
- [x] **6-qadam, B+C (2026-11-25): kirish faqat bot orqali, uy olish** — bot: /start → nik (format, so'z filtri, band emas; bir nik — bir akkaunt, bazada noyob indeks) → bir martalik havola `?kirish=` (15 daqiqa, bir marta; manzildan darhol o'chiriladi, Telegramga o'tishdan oldingi oyna qaytadi). Saytdagi tugma botga (`?start=login` yoki `r_<taklif>`); bot nomi bo'sh bo'lsa "Tez kunda". Ro'yxat, parol va kod bilan tiklash olib tashlandi; eski parolli akkaunt Telegram ulamaguncha faqat ko'radi (`telegram_required`). Nikni faqat admin o'zgartiradi (Foydalanuvchilar → Nik). Admin panelga kirish — botga `/admin` (faqat admin/moderator). Lokal sinov uchun kirish oynasida "Sinov kirish" (faqat `npm run dev`). Uy olish: nik profildan; asoschi nishoni navbat bilan (aniq 100); 3 oy kirmagan bepul uy bo'shaydi, pullik — yo'q. Bot: `/start wait` — kutish ro'yxati.
- [x] **6-qadam, A (2026-11-25): tozalash va qoidalar** — uy leveli 1–5 (`MAX_TIER`, bazada `private.max_tier()`, `kit_levels.py` `MAX_LEVEL`; 6–10 modellari kodda qoladi), kuchaytirish 300/1 000/2 000/3 500 tanga va katta "Kuchaytirish" tugmasi (tasdiq → qurilish → tabrik), lyuks 5-leveldan, villa/qasrda ham 1–5-level uylar; uy/avatar ranglari, shikoyat va nik tasdig'i olib tashlandi (`0019_levels5.sql`)
- [x] Reja tuzildi (2026-11-23)
- [x] Mahalla prototipi — kompyuterda tayyor; **haqiqiy Redmi A telefonda hali sinalmagan**
- [x] Bosh reja: 5 000 uchastka, 12 tuman — qulflangan (`packages/shared/data/masterplan.lock`)
- [x] v1 kodi (lokal sinovdan o'tgan)
- [x] v2 kodi (lokal sinovdan o'tgan; to'lov sukut bo'yicha o'chiq)
- [x] v3 kodi (lokal sinovdan o'tgan; saylov sukut bo'yicha o'chiq)
- [x] Bosh reja v2 (2026-11-24): katta hovlilar, shahar 3×3 km, uylar o'z uchastkasida 1–10 level; keyin v3 bilan almashdi
- [x] Davlat binolari va 12 minora (2026-11-24); v3 dan keyin joylari: `packages/shared/src/center.ts`, jamoat joylari `apps/web/src/logic/landscape.ts`, `0012_center.sql`
- [x] Harakat va ekran (2026-11-24): Shahar / Piyoda / Mashina rejimlari, pastki panel, uch bo'limli chat (`0013_chat.sql`); `npm run screens`
- [x] Bezaklar tizimi (2026-11-24; nuqtalar 9-qadamda yangilandi: 17 ta nuqta, 5-leveldan 8–17 joy): katalog bazada va adminda, devor materiali/ramka/eshik rangi, nik lavhasi; `0014_decor.sql`, `packages/shared/src/anchors.ts`
- [x] Umumiy uslub (2026-11-24): uylar, saroylar, davlat binolari klassik/zamonaviy; ekranni tozalash, akkauntni o'chirish
- [x] Yangi bezaklar va sotuv (2026-11-24): 26 model (`kit_decor.py`), noyob raqamlar, to'plamlar, sinab ko'rish, sovg'a, yangilik xabari, haftaning hovlisi; `0015_shop.sql`
- [x] **1-bosqich: shaharni qurish, CityLand UZ (2026-11-24)** — egasi "Qulfni ochishga ruxsat beraman" dedi; bosh reja v3 chizildi va yana qulflandi (to'rt markaz + yashil bulvar, halqa va diagonal yo'llar, daryo yo'lagi bo'sh, 8 mahalla markazi); `0010_masterplan_v3.sql`. Yorug' uslub, 1–3-level yangi uylar (`kit_first.py`), kasalxona, masjid, o't o'chirish, teatr, univermag, bozor (`kit_city.py`). Tijorat joylarining hammasi sotuvdan olingan
- [x] **11-qadam: yangi interfeys (2026-11-24)** — "oyna" panellar, o'ng ustunda rejimlar, pastda bitta karta (bepul uy / tabrik / kunlik bonus / xazina / yangi bezak), qo'ng'iroq (`notes`), guruhli menyu, Uyim bo'limlari, do'konda 9 tab va 3D rasm-ikonkalar (`npm run models` ichida), orqaga tugmasi (`app/history.ts`), kirgach o'sha joyga qaytish, tun rejimi, chap qo'l, 3 qadamli ko'rsatma, bo'sh joyda sariq "+" va ramka (`world/markers.ts`), emoji o'rniga Tabler belgilari; bezak joylari bitta manbada (1–4-levelda 0, `0018_interface.sql`); e2e: 3 ekran × 2 til (`e2e/ui.mjs`)
- [x] **10-qadam: lyuks bezaklar (2026-11-24)** — 9 ta lyuks bezak faqat 7-leveldan (`LUXE_LEVEL`, `kit_lux.py`, `0017_luxe.sql`): pavilyon, gril oshxona, lyuks basseyn, marmar favvora, fransuz bog'i, limuzin, superkar, jip, tuvakdagi daraxt; oddiy jufti bilan bir joyda, uzoq shakli (`_lod`) bor, uchta mashina haydaladi
- [x] **9-qadam: bo'sh uchastkalar, yangi uylar 1–5, bezaklar (2026-11-24)** — shahar uysiz ochiladi (demo aholi faqat `DEMO=1`), bo'sh joy taxtachasi va "Shu yerda uy qurish", qurilish effekti (`apps/web/src/logic/construction.ts`); 2–3-level tuzatildi (karport/garaj, yo'l, ustunchali devor), 4–5-level yangi (`kit_modern.py`); 15 ta yangi bezak (`kit_yard.py`), 5–10-level uchun bir xil joy nuqtalari, bezak faqat 5-leveldan; bepul uy faqat hovli; `0016_yard.sql`
- [x] 10 level tizimi (2026-11-23): modellar `blender/scripts/kit_levels.py`, baza `0009_levels.sql`, ko'rish `npm run showcase`
- [x] **2–3-bosqich (6-qadam va 6a–6f, 2026-11-25…26)** — kirish faqat Telegram bot orqali (`@Citylanduz_bot`, bir martalik havola), bepul uy + qo'shimcha uylar pulga, uy levellari 1–5, tanga iqtisodi, premium (Stars), yurak va "Eng mashhur uylar", shikoyat/nik tasdig'i/rang tanlovi olib tashlandi; tuzatishlar `TUZATISH-1…4.md`, `QOSHIMCHA-1.md`, `BOT-PROMT.md`
- [x] **Internetga chiqarish va ochilish (12–13-qadam, 2026-11-26…27)** — sayt `citylanduz.pages.dev`, bot va realtime server (Render) ishlayapti; to'lov faqat Telegram Stars (botda), karta keyin; sinov ma'lumotlari tozalandi (zaxira `.zaxira/` va egasining Telegramida); minimal yuklama sinovi (`YUKLAMA-HISOBOT.md`), Render ping, kuzatuv
- [x] **14–15-qadam (2026-11-27)** — admin huquqlari va "Uy berish", baland kamera, tanga paketlari; narxlar −50%, bezak levellari, chegirmalar, admin katalog (`TUZATISH-5.md`, `TUZATISH-6.md`)
- [x] **16–17-qadam (2026-11-27)** — Instagram: 9 ta ochilish posti (`docs/insta/`, `npm run insta`); Foto rejimi (oltin soat, tun, maket effekti)
- [x] **19-qadam (2026-11-28)** — uyni suratga olish, har ulashishda taklif havolasi, do'st taklifi uchun tanga (har do'st +500, bosqichlar 3/10/25/50) (`TUZATISH-7.md`)
- [ ] 18-qadam: video "qurilish va yangi egasi" — keyinga qoldirilgan
- [ ] 7-qadam: yuklamani to'liq taqsimlash (minimal qismi 13-qadamda qilingan)
- [ ] 6–10-level uy modellari (hozir uylar 1–5)
- [ ] Haqiqiy xizmatlar: Telegram bot va Stars ✅; karta to'lovi (A/B), ElevenLabs, Meta API — hali yo'q
- [ ] Beta 20–50 kishi (§13), qoidalar matnini huquqshunos ko'rishi (§10), §14 qarorlari

Rejadan farqlar (sababi bilan):
- Video: Remotion o'rniga Playwright + ffmpeg (§7 ikkalasiga ruxsat bergan).
- KTX2/R2 ishlatilmadi: barcha 3D fayllar jami ~2,3 MB, Pages'ning o'zi yetadi.
- Ko'p o'yinchi: Socket.io. Musiqa va tabiat ovozi sintez qilinadi (litsenziya masalasi yo'q).
- Ko'cha/panjara kabi protsedural qismlar koddan, modellar Blender skriptidan (`npm run models`); Blender MCP kerak bo'lmadi.
- Soxta akkauntlarga qarshi: akkaunt faqat Telegram bot orqali ochiladi (bitta Telegram — bitta akkaunt, bitta nik — bitta akkaunt).

Ma'lum cheklovlar: chastota chegarasi xato bilan tugagan urinishlarni sanamaydi; xazina va «3 mahalla» topshirig'ida joylashuv mijozdan olinadi (mukofotlar shuning uchun kichik); kirish havolasi 15 daqiqa amal qiladi (kim ko'rsa — kiradi), shuning uchun bot uni faqat shaxsiy chatga yuboradi.
