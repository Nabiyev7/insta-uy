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
- Eng ko'p hissa qo'shgan (haftalik qahramon) — ijtimoiy panelda (35: markazda haykal o'rniga minora)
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
- Pulga sotiladi: tanga paketlari (5 ta; 1–2-paket faqat karta, Stars kamida 25 ⭐ — 49-qadamdan), premium uy (**hozircha yopiq** — `premium_house_enabled=false`, keyin egasi bilan qayta loyihalanadi), bezaklar **level cheklovisiz** (1–4-level uylarda pulli bezak nuqtalari: garaj oldi, old hovli, darvoza yoni, burchaklar), salyut (24 soat), noyob nik joylari (keyin). Hamma to'lov avtomatik tasdiqlanadi, `payments` jadvalida; admin qaytaradi (Stars — Telegram orqali).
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

> Oxirgi yangilanish: 2026-12-08. Qisqa holat; har qadam tafsiloti — `docs/HOLAT-ARXIV.md`, topshiriqlar — `docs/chat/`. Yangi qadam tugasa: shu yerga **bitta qisqa qator** qo'sh, tafsilotni arxivga yoz.

**Saytda (citylanduz.pages.dev):** server versiyasi = 37-qadam (commit `4595d2d`). Ishlaydi: Telegram bot orqali kirish, bepul uy + uylar 1–5 level, tanga iqtisodi, bezaklar (oddiy, lyuks, 7 premium), premium uylar (bayroq o'chiq), Stars to'lov (faqat botda), yurak, reyting, foto rejimi, referal, auksion (36), tungi ko'rinish (34), Palma orol 246 yopiq uchastka (37), jonli server (Render), kunlik zaxira, sog'liq tekshiruvi.

**Lokalda tayyor, serverga chiqmagan:** 37b (Palma: 124 villa, pristan, yaxta joylari; baza 0053) va 38 (versiya `v-<commit>`, `npm run farq`, `npm run chiqar` + avtomatik orqaga, soxta aholi, "Hammasi ochiq / Serverdek"). Hozircha lokalda qoladi.

**38b (2026-12-04, lokal):** "Hammasi ochiq" rejimida admin uchun hamma bezak va premium ochiq, "Tez kunda" yo'q, bot o'rniga "Olish (lokal)"; "Serverdek" va sayt o'zgarmaydi (rasmlar `docs/chat/lokal-38b/`).
**39 (2026-12-04, lokal):** egasi-admin saytda o'z uyini "Buzib tashlash" (tasdiq, ~1,5 s effekt, joy bo'shaydi; server `my_demolish` — faqat egasi-admin va o'z uyi; rasmlar `docs/chat/uy-buzish-39/`).
**35 (2026-12-05, lokal):** markazda 200 m minora majmuasi (`minora.glb`): ko'l, 4 ko'prik, tunda rang almashadi, LED nik ekrani, favvora shousi 19–23, 8 lot "Tez kunda"; eski maydon va haykal olib tashlandi (rasmlar `docs/chat/minora/35-kirish/`).

**40 (2026-12-05, lokal):** Palma orolda teleportsiz shisha suv osti tunneli: rampa (ayvon "PALMA OROL"), suv ostida −8,5 m, ichida baliqlar, manta, uzoqda kit, marjonlar; piyoda, mashina va NPC ichidan o'tadi (rasmlar `docs/palma-orol/40-tunnel/`).
**41 (2026-12-06, lokal):** Palma orolda 124 uchastkada villalar (10 dizayn, sukut — har biri boshqa, qo'shnilar farqli; `palma-villa.glb`, instancing, bezak ≤300 m), 22 joy va 39 bezak tangaga (faqat villa egasiga, har joyga 1, almashtirsa omborda; tekin pristan); villa olish faqat "Hammasi ochiq"da egasi-admin; do'kon "Palma villa" bo'limi; baza 0055 (rasmlar `docs/palma-orol/41-villa/`).
**42 (2026-12-06, lokal):** 3 premium uy — "kottej" (Zamonaviy kottej, Tog' kotteji, Ichki hovlili kottej; ID o'zgarmagan), "villa" — faqat Palma; do'kon "Premium uylar": Kottejlar + Palma villalari, har kartada "qayerga quriladi", mos bo'lmasa — "Mos uchastkani ko'rsat"; botda ham; baza 0056 (kottej Palmaga, villa shaharga — `wrong_type`); rasmlar `docs/chat/nomlar-42/`.
**43 (2026-12-06, lokal):** Palma: egasi yo'q uchastkalarning ~yarmida namuna villa (mos tasodifiy bezaklar, nik lavhasisiz), qolganida "Sotuvda — villa joyi" taxtasi; villalar batafsil qayta chizilgan (`palma-villa.glb` 637 KB, vertolyot maydonchalari V01/V08); rasmlar `docs/palma-orol/41-villa/9*, 10*`.
**44 (2026-12-06, lokal):** Palma villa sotuvi — narx dizaynga qarab (150 ⭐ V01/V04/V05/V08, 100 ⭐ qolgani; adminda), to'lov botda Stars (`hv_<uchastka>_<V..>`), bir kishi — cheksiz villa, dizayn faqat olishda tanlanadi; do'kon kartalarida narx va "Olish — joy tanlash"; lokal "Hammasi ochiq" — har qanday akkaunt "Olish (lokal)" (`local_all_open`, faqat lokal baza); production — `palma_villas_open` o'chiq, "Tez kunda"; minora lotlari doim "Tez kunda"; baza 0057 (rasmlar `docs/palma-orol/44-ochiq/`).
**45 (2026-12-08, SAYTDA v-eea10ef):** 35–44 hammasi saytga chiqdi (baza 0053–0058): minora, Palma orol (124 uchastka, tunnel), villa sotuvi ochiq (bot Stars 100/150 ⭐, `buy_hv_<uchastka>_<V..>`), namuna villalar faqat lokalda (saytda bo'sh uchastka — "Sotuvda" taxtasi), egasi-admin botda "Olish (admin)", versiya yozuvi faqat adminga, kirish faqat Telegram (`password_login` o'chiq), minora lotlari "Tez kunda"; rasmlar `docs/chat/chiqarish-45/`.
**48 (2026-12-08, SAYTDA v-595322a):** admin panel — yangi "Palma villalari" bo'limi (124 uchastka: egasi, dizayn, bezaklar, sana; qidiruv; villa berish tekin, bo'shatish, egasini almashtirish — bezaklar egasining omborida qoladi, jurnalga), "Bezaklar"da "Palma villa" kategoriyasi (joyi 22 dan, narx, yoqish, chegirma; level yo'q), sozlama matnlari (`palma_villas_open`, `password_login`), Statistikada Palma (villalar, Stars, bezaklar) va minora lotlari (yopiq), yangi "Minora ekrani" (`minora_led`: o'chirish, qo'lda niklar navbat bo'sh paytda aylanadi, so'nggi hodisalar); baza 0059; rasmlar `docs/chat/admin-48/`, e2e `admin-48.mjs`.

**46 — sayt kliplari (2026-12-08, lokal, saytga chiqmaydi):** reklama videosi uchun 7 ta ovozsiz klip (1080×1920, 30 fps) lokal "Hammasi ochiq" saytdan kadrma-kadr: shahar, qurilish, bezash, do'stlar, minora + Palma, tunnel, yakun → `video/out/46/` (+ `s1..s7.jpg`). `?video=1` → `__video.scene/sceneFrame` (virtual soat, `director.isBare` — niksiz, yozuvsiz); `npx tsx video/src/sahnalar.ts`. Montaj — chatda.

**49 (2026-12-08, SAYTDA v-b9b987b):** hamma narx 2 baravar arzon — bitta migratsiya 0060: tanga (bezaklar, to'plamlar, uy leveli 80/250/500/880, salyut 500, nik lavhasi, Palma bezaklari), Stars (kottejlar 75/75/50, Palma villalari 75/50, premium bezaklar 30–60, paketlar 5 000 → 25 ⭐ · 12 000 → 50 ⭐ · 28 000 → 100 ⭐), so'm narxlari ham yarmi; `starsMin` 25; mukofotlar, chegirma foizlari, levellar va eski buyurtmalar o'zgarmadi (level chegaralari 40/80/160/360); sayt, bot, admin bir xil narx (test `narx-49`), rasmlar `docs/chat/narx-49/`.
**51 (2026-12-08, lokalda):** universal admin sovg'asi — egasi-admin istalgan obunachiga do'kondagi har narsani tekin beradi (migratsiya 0061, `admin_gift`): tanga (miqdor/paket), bezak (oddiy, lyuks, mavsumiy, premium, Palma, mashina, nik lavhasi), to'plam, salyut, uy (bo'sh uchastka + level), level oshirish, kottej (bo'sh kottej joyiga yoki odamning kottejiga — bezaklar qoladi), Palma villasi, bino loti; yangi tovar katalogdan avtomatik chiqadi; admin panel Foydalanuvchilar → "🎁 Sovg'a qilish" (6 tab, qidiruv, xarita tanlovi, tabrik ≤ 120), "Sovg'alar tarixi" (ishlatilmagan bezak/tangani bekor qilish), saytda admin uy bosganda tugma; oluvchiga bot xabari + "🎁 Ko'rish", saytda tabrik kartasi (uy bo'lsa qurilish effekti) va "Sovg'alar" qutisi; audit `gift:*`; buyurtma/to'lov yozilmaydi; `my_gift_decor` o'zgarmadi (testlar `sovga-51`, e2e `e2e/sovga-51.mjs`, rasmlar `docs/chat/sovga-51/`).
**50 (2026-12-08, lokalda):** 5 qavatli uy "Pog'onali villa — 5 qavat" (`p_uy5`) — kottej uchastkasiga (30×42), faqat admin sovg'asi 51-tizim orqali (migratsiya 0062): kotteji bor odamga dizayn almashadi (ruxsat etilgan nuqtadagi bezak qoladi, qolgani qutiga), yo'q odamga — eng yaqin bo'sh kottej uchastkasi (eski uyi qoladi); sotuvda yo'q (`uy5_sale_enabled` = false, `enabled: false`, do'konda ko'rinmaydi); bezak nuqtalari: panjara, darvoza, nik lavhasi va old o'ng burchak (uy, hovuz, yo'lak va chiroqlarga tegmaydi), tomda hovuz — neon yo'q; bot: "🎁 Sizga 5 qavatli uy sovg'a qilindi! <manzil>" + "🎁 Ko'rish", saytda tabrik va qurilish; nikda oltin yulduz, `designScore`; model `premium_uy5` 4744 uchburchak, LOD 588 (`premium-kit.glb` ~884 KB, kerak bo'lganda yuklanadi; manba `blender/uy5qavat.blend`, `node blender/build-models.mjs --premium`), karta rasmi `p_uy5.webp` (testlar `uy5-50`, e2e `e2e/uy5-50.mjs`, rasmlar `docs/chat/uy5/50-kirish/`).
**47 (2026-12-08, lokalda):** haqiqiy otashin salyut eskisi o'rniga (migratsiya 0063): 24 soatlik banner, `SaluteBanner` va xaridor matni yo'q (bot `/salyut` darhol to'lov, saytda matn maydoni yo'q, narx o'zgarmadi); salyut egasining birinchi uyi ustida (uyi yo'q — minora), darhol, 1 soat, navbatsiz, bir nechtasi bir vaqtda (`salutes.plot_id`, `api_salute` — faollar ro'yxati, `svc_salutes_active`); shou 12 s: raketa (iz, hushtak) → shar → oltin tol → uchqunli nik (~60 m tepada, ≤ 600 nuqta), nik 1 soat turadi, shou har `salute_repeat_min` (10) daqiqada takrorlanadi; mushak bezagi — 5 s faqat shar (eski o'sib-kichrayadigan shakllar olib tashlandi), kuniga 1 marta o'zgarmadi; bitta Points bufer, additive; uchqun chegarasi low 1500 / mid 3500 / high 6000, 2 tadan ortiq shou — eskisi qisqaradi; kunduzi yaqindagilarda osmon asta xiralashadi; WebAudio ovoz (sayt ovozi yoqilganda, masofaga qarab); jonli server har 5 s yangi salyutni `fireworks` bilan yuboradi, ulanganda `salutes`; `?video=1` da ham ishlaydi; kadr narxi mediana 0.07 ms (testlar `salyut-47`, e2e `e2e/salyut-47.mjs`, rasmlar `docs/chat/salyut-47/`).

**Ish tartibi:** hammasi avval lokalda yasaladi va aniqlashtiriladi; serverga chiqarish — faqat egasi alohida aytganda. **Navbat:** 33 reels (egasi fikri kutilmoqda).

**Bajarilgan qadamlar (qisqa):** 1-bosqich shahar va bosh reja (qulflangan) · v1–v3 kodi · 6/6a–6f bot, tanga, premium, tuzatishlar · 9–11 uchastkalar, lyuks, interfeys · 12–13 internetga chiqish va ochilish · 14–15 admin, narxlar · 16–17, 21, 27, 29 Instagram va foto rejimi · 19 surat va referal · 20 yuklama · 22–23 reyting, bo'limlar · 24–25 chiqarish va tuzatishlar · 26 admin xarita olib tashlandi · 28 logo · 30–31 premium uylar va bezaklar · 32 tuzatish 13 · 34 tun · 36 auksion · 37 Palma orol · 37b, 38, 38b, 39, 35, 40 (lokal).

**Ochiq:**
- [ ] 33 reels (ochilish videosi — egasi fikri), 18 video (keyinga)
- [ ] 35 minora
- [ ] Palma villalari: dizayn tanlovi (`H-villalar10.png`), bezak joylari (`I-bezak-joylar.png`)
- [ ] Hovli uchun 3 ta premium uy (60–100 ⭐, `PREMIUM-TUZILMA.md`)
- [ ] 6–10-level uy modellari (hozir 1–5)
- [ ] Ochilishdan oldin: haqiqiy Redmi A sinovi, qoidalar matni huquqshunosda, karta to'lovi (Payme/Click sandbox), beta 20–50 kishi
- [ ] 7-qadam: yuklamani to'liq taqsimlash (minimal qismi bor)

**Rejadan farqlar:** video — Playwright + ffmpeg; 3D fayllar Pages'da (KTX2/R2 yo'q); ko'p o'yinchi — Socket.io; musiqa sintez; protsedural qismlar koddan, modellar Blender skriptidan; akkaunt faqat Telegram bot orqali.

**Ma'lum cheklovlar:** chastota chegarasi xato urinishlarni sanamaydi; kirish havolasi 15 daqiqa (faqat shaxsiy chatga); bo'sh uy: bepul va xarid qilinmagan uy 180 kun kirilmasa bo'shatiladi (14 kun oldin ogohlantirish, `release_inactive`).
