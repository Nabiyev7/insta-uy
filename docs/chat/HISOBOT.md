# Hisobot (2026-11-24)

## 8-qadam — shahar qurildi (CityLand UZ)
To'rt markaz, yashil bulvarlar, halqa va diagonal yo'llar; yangi yorug' uslub; kasalxona, masjid, o't o'chirish, teatr, univermag, bozor. Reja qulflangan.

## 9-qadam — bo'sh uchastkalar, uylar 1–5, bezaklar
- Shahar uysiz ochiladi. Bo'sh joyda maysa, bordyur, daraxt va "Bo'sh joy — oling!" taxtachasi. Bosilsa — manzil va "Shu yerda uy qurish".
- Uy olinganda kamera uchadi, uy yerdan ko'tariladi, chang chiqadi, keyin "Tabriklaymiz" oynasi va uy ustida nik.
- 2- va 3-level tuzatildi, 4- va 5-level namunadagidek yasaldi (5 — ikki qavatli). Hammasi to'rt tomondan oynali.
- 15 ta yangi bezak; bezaklar faqat 5-leveldan; joy nuqtalari uyga, yo'lakka va bir-biriga tegmaydi (test bor).
- Tezlik: oldingidan 20–40% tezroq (batafsil `PERF.md`).

## 10-qadam — lyuks bezaklar
- 9 ta lyuks bezak: pavilyon, gril oshxona, lyuks basseyn + jakuzi, marmar favvora, fransuz bog'i, limuzin, superkar, lyuks jip, tuvakdagi daraxt. Faqat 7-leveldan; 5–6-levelda qulf.
- Uchta mashina haydaladi. Kechasi chiroqlar va suv yonadi. Uyga va bir-biriga tegmasligi testda.

## 11-qadam — yangi interfeys
- Namunadagi ko'rinish: yengil oq panellar, o'ng ustunda rejimlar, o'rtada sariq tugma, pastda bitta karta.
- Hamma eski funksiya joyini topdi: menyu 3 guruhda, Uyim bo'limlari, qo'ng'iroqda xabarlar, do'konda 9 tab va haqiqiy 3D rasmlar.
- Orqaga tugmasi ishlaydi; kirgandan keyin o'sha joyga qaytadi; tun rejimi, chap qo'l, internet yo'q xabari.
- Sinov: 3 ekran o'lchami × 2 til, har tugma va har oyna (60 oqim).

Hal qilinmagan savollar: `SAVOLLAR.md` (8–11-qadam bo'limlari). Haqiqiy Redmi A telefonda hali sinalmagan.

## 6-qadam — kirish bot orqali, uy olish, tanga, premium (2026-11-25)
- **Tozalash:** uy levellari 1–5 (5-level ikki qavat), katta "Kuchaytirish" tugmasi. Uy va avatar ranglari, shikoyat va nik tasdig'i olib tashlandi.
- **Kirish faqat Telegram bot orqali:** bot nikni so'raydi va bir martalik havola yuboradi (15 daqiqa amal qiladi). Parol va ro'yxat formasi yo'q.
  - Nikni faqat admin o'zgartiradi.
  - Admin panelga kirish ham bot orqali: botga `/admin` yoziladi.
  - Bot nomi hali kiritilmagan, shuning uchun tugmada "Tez kunda" turibdi.
- **Uy olish:**
  - Har kimga 1 ta bepul uy.
  - Birinchi 100 kishi — "Shahar asoschisi" (bir vaqtda kelsa ham aniq 100).
  - 3 oy kirmagan odamning bepul uyi bo'shaydi; bot 2 hafta oldin ogohlantiradi.
- **Tanga:**
  - Topish yo'llari:
    - asoschi — 1 000;
    - har kuni kirish — 100 (7-kuni +300);
    - kanalga obuna — 300;
    - do'st taklifi — 500;
    - "Haftaning hovlisi" — 2 000;
    - xazina — 50 (kuniga 3 ta).
  - Topshiriqlar olib tashlandi.
  - Tanga o'tkazish mumkin: kuniga 500 gacha yuborish, 1 000 gacha olish.
  - Admin panelda "Iqtisod" sahifasi qo'shildi.
- **Premium (kod tayyor, to'lov o'chiq):**
  - Sotuvga tayyor: tanga paketlari, darhol 1–5-level premium uy, pulga bezak (1-level uyga ham), salyut.
  - To'lov usullari: Telegram Stars (botdagi "Do'kon") va karta.
  - Pulni qaytarish admin panelda.
  - Hozir saytdagi hamma pul tugmalarida "Tez kunda" turibdi.
- **Raqobatdan:**
  - Boshqaning uyiga yurak bosish (uy ustida soni ko'rinadi) va "Eng mashhur uylar" ro'yxati.
  - Stories rasmida logo va taklif havolasi.
  - Do'st taklifi uchun sovg'alar: 1 do'st — gulzor, 3 — besedka, 10 — sedan.
  - Kunlik zaxira adminning Telegramiga keladi.
- **Eski IQTISOD qoldiqlari:**
  - Admin panelda bot orqali xabar va so'rovnoma yuborish.
  - "Elchi" nishoni.
  - Qoidalar matni yangilandi.
  - README'ga zaxiradan tiklash yo'riqnomasi yozildi.
- **Sinov:**
  - 336 ta unit test o'tdi.
  - Tur tekshiruvi xatosiz.
  - E2e: 88 ta qadam (3 ekran × 2 til) o'tdi.
  - Tezlik eski versiya bilan bir xil (`PERF.md`).
  - Skrinshotlar `docs/chat/ui-*.png`.

Hal qilinmagan savollar: `SAVOLLAR.md` (6-qadam: A, B+C, D, E, F, eski IQTISOD bo'limlari).

## 6a — Tuzatish 1 (2026-11-25)
- Tabrik endi ochiq oynani yopmaydi. Piyoda va mashina ochiq joyda, oldi bo'sh tomonga qarab paydo bo'ladi.
- Parol bilan kirish kodda qoldi, lekin o'chiq ("password_login"). Premium uy yashirildi. Tanga paketlari 5 ta: 3 000 so'mdan, Stars kamida 50 ⭐.
- Admin uchun sinov rejimi: cheklov yo'q, tanga yechilmaydi, pulli narsalar bepul; hammasi "sinov" belgili, bitta tugma bilan tozalanadi.
- Sizning Telegram'ingiz (ADMIN_TELEGRAM_ID) birinchi kirishdayoq admin bo'ladi; kompyuterda "Admin sifatida kirish (lokal)" tugmasi.
- Interfeys: doim to'q; sozlamada faqat til va ovoz; avatar, gazeta, ko'cha oynasi, "Onlayn" chat, uy sovg'asi olib tashlandi; yurak — bitta tugma.
- "Haftaning hovlisi" endi Telegram botdagi so'rovnoma: eng ko'p yurak olgan 5 uy, 48 soat, g'olibga 2 000 tanga.

## 6b — Qo'shimcha 1 (2026-11-25)
- Bot nikni tekshiradi (xato bo'lsa aniq sababi bilan) va "Shu to'g'rimi?" deb so'raydi.
- Nikni kimdir olib qo'ygan bo'lsa: "Bu nik meniki" → skrinshot → admin panelda "Nik nizolari".
- Kechqurun 19:00 da bonus eslatmasi (kuniga 1 ta, /stop bilan o'chadi).
- Uyim'da do'st taklifi shkalasi (1 → 3 → 10 sovg'a), kirishda kamera animatsiyasi, "Yangi qo'shningiz" xabari, "Bosh ekranga qo'shish" kartasi.
- Shahar loyihalari: 3D taxta (nomi va foiz), to'lganda botda va kanalda e'lon, eng ko'p qo'shgan 3 kishi.
- Botda "✍️ Adminga yozish": siz Telegram'da "Javob berish" qilsangiz — javob odamga boradi; admin panelda "Murojaatlar".

Sinov: 368 ta unit test, tur tekshiruvi toza, e2e 88/88, skrinshotlar yangilandi. Ochiq savollar: `SAVOLLAR.md` (6a, 6b bo'limlari).

## 6d — Tuzatish 2 (2026-11-26)
- Do'konda endi faqat tanga narxi. Tanga yetmasa — "Yana X tanga kerak" va "Tanga olish" tugmasi.
- Bo'limlar 2 qatorda, 4 tadan — hammasi doim ko'rinadi (telefonda ham, kompyuterda ham, ruschada ham).
- Sinov rejimida (siz uchun) hech qayerda qulf yo'q: lyuks bezakni 1-level uyga ham qo'yasiz.
- Admin — faqat siz: admin panelga faqat botdagi `/admin` orqali kirasiz. Boshqa odam (hatto bazada admin yozilgan bo'lsa ham) kira olmaydi, bot unga "Bunday buyruq yo'q" deydi.
- Do'konda alohida "Premium" bo'lim (oltin hoshiya): Uylar, Bezaklar, Mashinalar, Tanga paketlari. Faqat pulga, hozircha "Tez kunda". Maxsus premium tovarlarni keyin birga chizamiz.
- Uy ustidagi nik katta va o'qiladi; o'z uyingiz niki sariq va uy belgisi bilan.
- Saytga necha kishi kirganini sanash (Cloudflare, bepul) va qayerdan kelgani (`?from=bio`, `?from=reels`).
- Bo'sh shahar jonliroq: markaz yonidagi bo'sh joylarda yonib-o'chadigan bayroqcha, tepada "Bugun N kishi uy oldi", boshqa birov uy olsa — qisqa xabar.

## 6c — Telegram bot (2026-11-26)
- Botdagi "🏙 Shahar" tugmasi saytni **Telegram ichida** ochadi va o'zi kiradi (havola kerak emas). Brauzer uchun havola ham qoldi.
- Til bir marta tanlanadi; keyin bot faqat shu tilda yozadi. Sozlamalarda almashadi va sayt ham o'sha tilga o'tadi.
- Pastda doim 6 ta tugma: Shahar, Uyim (yoki Uy olish), Do'kon, Do'st taklif, Adminga yozish, Sozlamalar.
- "Do'st taklif" — shaxsiy havola, sovg'alar shkalasi va "Do'stga yuborish" tugmasi.
- Kanalga o'zi post qiladi: kunlik yangi uylar (20:00), haftaning hovlisi, shahar loyihasi tugaganda, 100/500/1 000… uy bo'lganda. Har birini admin panel → Sozlamalar'da o'chirasiz.
- Siz uchun buyruqlar: `/stat` (bugun va 7 kun), `/hammaga` (matn yoki rasm → ko'rib chiqasiz → kimga → yuborish), `/murojaatlar`, `/nizolar`, `/admin`.
- `npm run bot:setup` — internetga chiqqanda bot buyruqlari, tavsifi, menyu tugmasi va webhook bir buyruq bilan sozlanadi.

**Tekshiruvchi:** hamma band ✅. 3 ta ❌ topdi, hammasi tuzatildi:
- PLAN "Holat" yangilandi;
- sinov rejimidagi do'kon skrinshoti (`ui-dokon-sinov.png`) qo'shildi;
- "ishlab chiqarishda admin parol shakli yo'q" testi qo'shildi.

**Sinov:**
- 402 ta unit test o'tdi, tur tekshiruvi xatosiz.
- E2e 88/88 o'tdi.
- Skrinshotlar yangilandi.

**Telefon tezligi** (CPU 6 baravar sekinlashtirilgan, oldin → keyin, `PERF.md`): yomonlashmadi.
- Piyoda: 195 → 360.
- Shahar: 270 → 322.
- Mashina: 166 → 255 (past sifatda).

**Yangi savollar** (`SAVOLLAR.md`, 6d va 6c bo'limlari):
- Pastki menyu tugmasidan ochilganda ba'zi Telegram ilovalari "kim kirdi" ma'lumotini bermasligi mumkin. 12-qadamda telefonda tekshiramiz.
- Haftaning hovlisi kanal postida uy rasmi hali yo'q.
- Premium "Uylar" bo'limi hozircha bo'sh.
- So'm narxi to'lov yoqilganda qaytadi.


## 6e, 6f — Tuzatish 3 va 4 (2026-11-26)
- Uyi bor odamga (sinov rejimi o'chiq bo'lsa, admin ham) bo'sh joylarda "+" va "Uy qurish" chiqmaydi. Reyting va boshqa oynalar eski server javobida yiqilmaydi.
- Tanga yuborish va xazina ovi olib tashlandi (kod qoladi, bayroqcha ortida).
- Premium va tanga paketlari xaridi botda.

## 13-qadam — Haqiqiy ochilish (2026-11-26)
**Nima qilindi:**
- **To'lov — faqat Telegram Stars, faqat botda:**
  - saytda pul to'lovi oynasi umuman yo'q (test bilan tekshirilgan);
  - salyut, tanga paketlari, premium va level — "Botda sotib olish" tugmasi;
  - kichik paketlar olib tashlandi — 3 ta qoldi: 3 000 (60 ⭐), 7 000 (125 ⭐), 16 000 (250 ⭐);
  - botda `/paysupport` (to'lov muammosi → sizga "💳 [to'lov]" belgili murojaat) va `/terms` (qoidalar);
  - qoidalarga Stars bandi qo'shildi.
- **Tozalash:** "Sinov ma'lumotlarini tozalash" tugmasi endi sinov rejimini ham o'chiradi. Ishlab chiqarish bazasining zaxirasi olindi.
- **Yuklama:**
  - sayt ommaviy ma'lumotni serverning 1 daqiqalik snapshotidan oladi — Supabase yuki odamlar soniga bog'liq emas;
  - yangilash oralig'i kattalashtirildi;
  - kunlik faollik yozuvi kuniga bir marta;
  - 500 kishilik 5 daqiqalik sinov xatosiz o'tdi (`YUKLAMA-HISOBOT.md`).
- **Kuzatuv:**
  - server har 10 daqiqada sayt, baza va jonli serverni tekshiradi — Render uxlamaydi; 2 marta ketma-ket xato bo'lsa, sizga botda "⚠️" (soatiga ko'pi bilan 1 ta);
  - saytdagi xatolar admin → **Xatolar** bo'limida;
  - `/stat` da baza hajmi;
  - zaxiradan tiklash bitta buyruq: `npm run restore`.
- **Ochilish kuni:**
  - bot `?start=from_bio` / `from_reels` ni hisobga oladi;
  - ochiq tumanlar 80% to'lsa, keyingisi o'zi ochiladi va sizga xabar keladi.

**Tekshiruvchi:**
- 13-qadam bandlarining hammasi bajarilgan.
- 2 ta jiddiy eslatmasi tuzatildi:
  - ogohlantirish chastotasi endi bazada saqlanadi (`workers.dev` da kesh ishlamaydi);
  - saytdan xato yuborish boshqa domenga brauzer to'sig'isiz boradi.
- Hujjatdagi qoldiqlar (PLAN, ISHLAR, README'da Render hisobi) tuzatildi.
- E2e paytida yana bitta haqiqiy xato topildi va tuzatildi: uy olingandan keyin uy darhol ko'rinmay qolishi mumkin edi.

**Sinov:**
- 434 ta unit test o'tdi, tur tekshiruvi xatosiz.
- E2e 88/88 o'tdi.
- Yuklama: 500/500 ulanish, xato yo'q.
- Ishlab chiqarish (`e2e/prod.mjs`): sayt 1,9 s da ochildi, xato yo'q.
- Cron loglari: `*/10` 16:30 va 16:40 da "Ok" (sog'liq tekshiruvi — ogohlantirishsiz, Render ping ishlayapti).

**Siz bosishingiz kerak bo'lgan tugmalar** (batafsil — `OCHILISH-ROYXAT.md`):
1. Botni @citylanduz kanaliga admin qilish.
2. Supabase → Authentication → "Allow new users to sign up" — o'chirish.
3. `nabiyev_7` akkaunti haqida qaror: o'chirish yoki qoldirish (unda haqiqiy uy va "Asoschi" №1 bor).
4. Admin panel → Iqtisod → **"Sinov ma'lumotlarini tozalash"**.
5. Botda 60 ⭐ lik paketni bir marta sotib olib tekshirish (xohlasangiz, admin panelda qaytarish).
6. O'z bepul uyingizni olish.
7. Instagram bio: `https://t.me/Citylanduz_bot?start=from_bio`.
8. `/hammaga` → kutish ro'yxatiga xabar (matn tayyor).
9. Kanalga e'lon (matn va rasm tayyor).

## 14-qadam — Tuzatish 5: haqiqiy loyiha (2026-11-27)
**Nima qilindi:**
1. **"Sinov rejimi" yo'q — admin huquqlari doimiy.**
   - Saytda, admin panelda va botda "sinov/test" so'zi va belgisi qolmadi (buni test tekshiradi).
   - Siz (egasi) uchun hamma narsa doim ochiq, tugmasiz: istalgan bezak istalgan uyga, istalgan level, tanga yechilmaydi, kunlik limit yo'q, yopiq tumanlar ochiq.
   - Do'konda sizga tugma "Olish · narx" va kichik "Admin" yozuvi chiqadi.
   - Botda premium kartasida "✅ Olish (admin)" bor; bu xaridlar haqiqiy, lekin tushumga kirmaydi.
   - Qo'shimcha uy: admin panel → Uylar → **"Uy berish"** (nik + level), yoki saytda bo'sh joyni bosganda "Admin: shu yerga uy qo'yish".
2. **"+" belgisi.**
   - Kamida 1 ta uyi bor odamga (sizga ham) "+", ramka va "Bu joy sizni kutyapti" chiqmaydi.
   - Topilgan sabablar: admin akkauntida sinov rejimi sukut bo'yicha yoqiq edi; "kutyapti" belgilari uyi borga ham chiqardi; Telegram ichida profil kechikib kelguncha sayt odamni mehmon deb hisoblardi.
   - Uchalasi tuzatildi.
   - Haqiqiy saytda tekshirildi (`e2e/prod.mjs`): mehmonga — belgilar bor, uyi borga — yo'q. Rasm: `ui-uyi-bor.png`.
3. **Sinov ma'lumotlari o'chirildi** (avval zaxira olindi; ikkinchi akkauntni o'chirishni siz tasdiqladingiz).
   - Zaxira: kompyuterda `.zaxira/oldin-ochish-20261127-0307.json`, nusxasi Telegramingizga yuborildi ("🗄 Zaxira").
   - O'chganlar:

     | Nima | Soni |
     |---|---|
     | Uylar | 3 |
     | Bezaklar | 3 (raqamli nusxalar — 2) |
     | Buyurtmalar | 5 |
     | To'lovlar | 4 |
     | Tanga yozuvlari | 13 |
     | Yuraklar | 1 |
     | Salyutlar | 1 |
     | Kanal posti navbati | 1 |
     | Kunlik faollik | 5 |
     | Bildirishnomalar | 6 |
     | Egalik tarixi | 3 |
     | Xazina | 1 |
     | Kanal bonusi | 1 |
     | Sayt xatolari | 5 |
     | Gazeta | 1 |
     | Akkaunt (@nabiyev_7) | 1 |

   - Murojaatlar, nizolar va chat xabarlari bazada yo'q edi (0). Chat bazada saqlanmaydi.
   - Endi: faqat sizning akkauntingiz (@citylanduz) — tanga 0, uy yo'q, nishon yo'q; uylar 0, "Shahar asoschisi" 0 / 100, faqat 1-tuman ochiq.
   - Bepul uyingizni oddiy yo'l bilan oling — siz №1 asoschi bo'lasiz.
   - Zaxirani istalgan payt olish mumkin: maxfiy kalit bilan `POST /bot/backup` (fayl Telegramingizga keladi).
4. **Shahar yuqoridan.** Eng baland kamera 450 / 600 / 750 m (oldin 190 / 240 / 300), ko'rinish 1 100 / 1 400 / 1 800 m. Tepada xarita kabi ~63° burchakdan qaraydi.
5. **Niklar.**
   - Endi hamma egali uylarning niki ko'rinadi (ekranda bir vaqtda 300 tagacha).
   - Yaqindagilari katta (matni ~18 px) va belgilari bilan; uzoqdagilari kichikroq, lekin matni ~10 px dan kichik emas.
   - Ustma-ust tushsa — uzoqrog'i yashiriladi; oyna ochiq bo'lsa — xira; o'z uyingiz doim sariq va ustida.
   - Hammasi bitta qatlamda chiziladi, yuzlab nik ham arzon.
6. **Tanga paketlari** — har biri alohida karta: tepada tanga soni, ostida bonus, keyin ⭐ narx, belgi ("Ommabop" / "Eng foydali") va pastda to'liq enli "Botda sotib olish". 360/390 px, o'zbek va rus tilida yozuvlar ustma-ust tushmasligini e2e tekshiradi. Rasm: `ui-tanga-paket.png`.

**Tekshiruv:**
- `npm test` 452/452, typecheck toza, e2e 88/88, screens o'tdi.
- Haqiqiy sayt (`e2e/prod.mjs`): 2 soniyada ochildi, xato yo'q, "+" ssenariysi ✅.
- Tekshiruvchi: 1–6-bandlar kodda ✅. U hujjatlar (ISHLAR, PLAN, HISOBOT) hali yozilmaganini aytgan edi — yozildi. Eslatmalari `SAVOLLAR.md` da (14-qadam bo'limi).

**Telefon tezligi** (FPS, protsessor 6 baravar sekinlashtirilgan, shahar rejimi, eng baland kamera):

| | Past | O'rta | Yuqori |
|---|---|---|---|
| 4-band: kamera (oldin → keyin) | 172 → 332 | 163 → 146 | 132 → 131 |
| 5-band: niklar, 456 ta uy (oldin → keyin, ketma-ket o'lchov) | 110 → 255 | 108 → 126 | 96 → 97 |

Hammasi 30 FPS chegarasidan ancha yuqori. Kompyuter yuklamasiga qarab o'lchovlar ±20% tebranadi.

**Yangi savollar** (`SAVOLLAR.md`, 14-qadam): admin ham bepul uyini oddiy yo'l bilan oladi; "Uy berish"da nik topilmasa — uy sizning akkauntingizga yoziladi; eng balandda ham butun 3 km sig'maydi (~1–1,5 km ko'rinadi).

## 15-qadam — Tuzatish 6: narxlar, levellar, chegirmalar, admin katalog (2026-11-27)
**Nima qilindi:**
1. **Narxlar 2 baravar arzon.**
   - Tanga bilan sotiladigan hamma narx × 0,5, qoidaga ko'ra yaxlitlangan (1 000 gacha — 10 ga, 1 000–9 999 — 50 ga, 10 000 dan — 500 ga). Jadvaldagi 63 ta tovarning hammasi mos (test tekshiradi).
   - To'plamlar — tarkibidan 20% chegirma, avtomatik hisoblanadi.
   - Uy leveli: 2-lv 150, 3-lv 500, 4-lv 1 000, 5-lv 1 750.
   - Salyut: 1 000 tanga.
   - Tanga paketlari: **5 000 — 50 ⭐**, **12 000 — 100 ⭐** (Ommabop), **28 000 — 200 ⭐** (Eng foydali).
   - Tanga topish miqdorlari va premium narxlari o'zgarmadi. `TANGA-NARXLAR.md` yangilandi.
2. **Bezak levellari jadvaldagidek.**
   - Arzon bezaklar endi 1-leveldan, lyukslar 5-leveldan.
   - Yangi tovarning leveli narxdan avtomatik taklif qilinadi.
   - Admin har tovarga qo'lda level qo'ya oladi; "avto" bilan qaytadi.
   - Do'konda qulflangan tovarda "3-levelda ochiladi" yozuvi va **"Uyni kuchaytirish"** tugmasi chiqadi.
3. **Hovlida joylar har levelda: 2 / 4 / 6 / 10 / 16.**
   - Nuqtalar 1-leveldan ochiladi (1-levelda 6 ta, 4-levelda 16 ta). Yopiqlari rejada kulrang, "N-levelda" yozuvi bilan.
   - Orqa burchaklar 4-leveldan: test 2–3-leveldagi uyga tegishini topdi.
4. **Chegirmalar.**
   - Admin tovarga 5–90% chegirma qo'yadi, boshlanish va tugash vaqti bilan (Toshkent vaqti).
   - Narx serverda hisoblanadi; muddat tugashi bilan eski narx o'zi qaytadi.
   - Do'konda **"Chegirmalar"** bo'limi (birinchi, faqat chegirma bo'lsa ko'rinadi): eski narx chizilgan, "−30%" belgisi va "2 kun 5 soat qoldi". Rasm: `ui-dokon-chegirma.png`.
5. **Admin → Bezaklar soddaroq.**
   - Ro'yxat ustunlari: rasm, nom, kategoriya, tanga (joyida o'zgaradi), level (joyida, "avto"), chegirma, sotilgan, holat. So'm ustuni yo'q.
   - Tablar: Bezaklar / ⭐ Premium / **Arxiv** (13 ta eski tovar; egalarida qoladi).
   - Qidiruv, filtr va tartib bor.
   - Ommaviy amallar: narx ± %, levelni avtomatik qayta hisoblash, chegirma, yashirish/ko'rsatish, arxivga o'tkazish.
   - **Yangi tovar — 1 sahifa:** model rasmlardan tanlanadi → nom → kategoriya → narx (level taklifi) → do'konda qanday ko'rinishi → Saqlash. Qo'shimcha maydonlar yashirin ochiladigan qismda.
   - Hamma o'zgarish "Jurnal"da. Rasmlar: `admin-bezaklar.png`, `admin-yangi-tovar.png`.
   - Hammasi ishlab chiqarishga chiqdi (migratsiyalar `0038`–`0041`).

**Tekshiruv:**
- `npm test` 479/479, typecheck toza, e2e 88/88 (admin qadami yangilandi), screens o'tdi.
- Haqiqiy sayt (`e2e/prod.mjs`): 2,3 soniyada ochildi, xato yo'q.
- "+" ssenariysi ✅: sizning akkauntingizda endi haqiqiy uy bor, unga "+" chiqmaydi.
- Ishlab chiqarishdagi katalog tekshirildi: yo'lak 40 (1-lv), chinor 80 (1-lv), tandir 150 (3-lv), sedan 600 (4-lv), superkar 7 500 (5-lv).
- Tekshiruvchi: 1–6-bandlar ✅, xavfsizlik ✅, bosh reja qulfi buzilmagan. U taklif qilgan test qo'shildi: hech bir tovarning leveli o'z nuqtasi ochiladigan leveldan past emas.

**Yangi savollar** (`SAVOLLAR.md`, 15-qadam):
- jadval va qoida 7 ta tovarda farq qiladi — jadval ustun qoldirildi;
- nuqtalarning levellarga taqsimoti;
- chegirma boshlanganda kanalga yoki botga avtomatik e'lon qilinmadi (ixtiyoriy edi; kerak bo'lsa — tugma qilaman).

## 17-qadam — Foto rejimi: oltin soat, tun, maket effekti (2026-11-27)
**Nima qilindi:**
- **Foto rejimida yangi panel** (to'q, ixcham):
  - **Yorug'lik**: Hozirgi · Oltin soat · Tun;
  - **Maket**: yo'q / past / o'rta / kuchli;
  - **Format**: 9:16 (stories) · 4:5 (post) · 1:1, ekranda ramka bilan;
  - **Havola**: rasmga havola yozilsinmi (o'chirsa bo'ladi);
  - **Mening uyim** (kamera uyingizga uchadi);
  - katta **Suratga olish** tugmasi → natija: **Saqlash** va **Ulashish**.
- **Oltin soat**: past iliq quyosh (~20°), uzun soyalar, iliq ranglar, osmon pastda iliq, tepada och ko'k. Kadrda soyalar yuqori sifatda (4096).
- **Tun**: to'q ko'k osmon, derazalar va chiroqlar yonadi, atrofida yengil nur (bloom).
- **Maket effekti (tilt-shift)**: o'rtadagi tasma tiniq, tepasi va pasti xira, ranglar biroz to'yinganroq — shahar maketdek ko'rinadi.
- **Rasm sifati**: ekrandan 2 baravar katta render qilinib, 1080×1920 (yoki 1350, 1080) ga kichraytiriladi. Pastki chapda "CityLand UZ", o'z uyingiz kadrda bo'lsa — **@nik**, o'ngda kichik havola. Mehmon ham foydalana oladi (faqat logo).
- **O'yin rejimiga ta'sir yo'q**: effektlar faqat Foto rejimida ishlaydi, chiqqanda hammasi odatiy holatga qaytadi.
- Rasmlar: `ui-foto-oltin.png`, `ui-foto-tun.png` (panel) va `foto-namuna-oltin.jpg`, `foto-namuna-oltin-4x5.jpg`, `foto-namuna-tun.jpg` (natija kadrlari).

**Tezlik:**
- Kadr olish: oddiy kompyuterda ~0,1 s, protsessor 6 baravar sekinlashtirilganda (o'rta telefon) **1,6 s** (chegara 3 s).
- O'yin FPS (CPU 6 baravar sekin, 456 ta uyli demo shahar):

  | | Piyoda | Shahar (eng baland) | Mashina |
  |---|---|---|---|
  | Past sifat | 323 → 338 | 272 → 273 | 228 → 219 |
  | O'rta sifat | 265 → 276 | 113 → 115 | 73 → 74 |
  | Yuqori sifat | 156 → 172 | 105 → 102 | 72 → 72 |

  Farqlar o'lchovning odatiy tebranishi (±10%) ichida: o'yin rejimi o'zgarmagan.

## 16-qadam — Instagram: 9 ta ochilish posti (2026-11-27)
**Nima qilindi:**
- **9 post, 34 slayd** (1080 × 1350, faqat o'zbekcha), sahifa to'ri 3×3:
  1. Ochildi;
  2. Bepul uy 3 qadamda;
  3. Uy ustida niking;
  4. 5 level;
  5. Hovlini beza;
  6. Tanga qanday topiladi;
  7. Shahar asoschilari;
  8. Kechasi shahar;
  9. Do'stingni qo'shni qil.
- **Kadrlar — yangi Foto rejimi grafikasi bilan**: kunduzgi mavzular **A** (oltin soat + maket), "Kechasi shahar" **D** (tun).
  - Kadrlar yangi 1–5-level uylar va bezaklardan iborat, lokal demo shahardan olindi (ishlab chiqarish bazasiga tegilmadi).
  - Niklar umumiy so'zlar: `sening_niking`, `qoshnim`…
- **Shablon**: katta qalin sarlavha, bitta oltin so'z, sayt shrifti, pastda kichik logo va slayd nuqtalari. Oxirgi slaydda "Uyingni ol → bio'dagi havola". Matnlarda emoji va "N kishi yashaydi" kabi da'vo yo'q (test tekshiradi).
- **Izohlar va xeshteglar** (har postga 2–3 qator izoh va 5–6 xeshteg): `docs/insta/izohlar.md`.
- **Hamma matnlar bitta faylda**: `docs/insta/matnlar.md`. Uni o'zgartirsangiz, `npm run insta` hammasini qayta yig'adi (dev server demo bilan ishlab turishi kerak).
- **Ko'rinish**: `docs/insta/korinish.png` — 9 postning bosh slaydlari 3×3 to'rda.
- Slaydlar: `docs/insta/postlar/01..09/`.
- Promo video va reels (2–3-bo'lim) **qilinmadi**; 18-qadamga (video) tegilmadi.

**Tekshiruv (ikkala qadam):**
- `npm test` 492/492, typecheck toza, e2e 88/88 (yangi Foto qadami bilan), screens o'tdi.
- Haqiqiy sayt (`e2e/prod.mjs`): 2,9 soniyada ochildi, xato yo'q, "+" ssenariysi ✅; yangi Foto rejimi saytda.
- Tekshiruvchi: ikkala qadamda ❌ yo'q. U topgan ikki kichik kamchilik tuzatildi: kadr olinmasa xabar chiqadi, ishlatilmagan kod olib tashlandi.

**Yangi savollar** (`SAVOLLAR.md`, 16 va 17-qadam):
- tungi Foto kadrida niklar yashiriladi;
- Telegram'ning "stories'ga ulashish" funksiyasi o'rniga telefonning ulashish oynasi ishlatiladi;
- Blender varianti qilinmadi;
- slaydlar gitda (≈ 34 MB);
- Instagram'ga joylash tartibi — 9-postdan boshlab.

## 19-qadam — Tuzatish 7: uy surati, ulashish, do'st taklifi uchun tanga (2026-11-28)
- **"Uyimni suratga olish":** Uyim va uy oynasida yangi tugma. Kamera faqat o'z uyingiz atrofida aylanadi: 360°, yuqoridan pastga 25–65°, yaqinlashtirish cheklangan. Bir nechta uyingiz bo'lsa, qaysi biri ekanini tanlaysiz. Rasm 1080×1920.
- **Saqlash va ulashish hamma joyda ishlaydi:**
  - yangi Telegram'da — rasm telefonga saqlanadi yoki Stories'ga chiqadi;
  - eski Telegram'da — bot rasmni sizga chatga yuboradi;
  - telefonda — telefonning "Ulashish" oynasi ochiladi;
  - Instagram ichida — qanday saqlashni ko'rsatadigan maslahat chiqadi.
  - Xato bo'lsa, tushunarli xabar chiqadi.
- **Har ulashishda o'z havolangiz:** "Men CityLand UZ'da uy oldim 🏡 Sen ham bepul ol 👉 <havola>". Havola oldindan nusxalanadi, rasm ustiga ham yoziladi.
- **"Nusxalash" o'rniga "Ulashish"** butun saytda. Nusxalash faqat kichik belgi bo'lib qoldi.
- **Do'st taklifi — bezak o'rniga tanga:**
  - har bir do'st uchun +500;
  - 3 do'st → +2 000, 10 → +6 000, 25 → +15 000, 50 → +40 000 (har biri bir marta).
  - Saytda va botda shkala bor, bot tabrik yuboradi.
  - Bonuslarni admin → Iqtisod bo'limida o'zgartirsa bo'ladi.
- **Tekshirildi:**
  - testlar (512 ta), turlar, e2e (hammasi o'tdi);
  - ekran rasmlari (`ui-uy-surat.png`);
  - haqiqiy sayt (`e2e/prod.mjs` ✅);
  - tekshiruvchi: ❌ yo'q. Uning ogohlantirishlari tuzatildi yoki SAVOLLAR'ga yozildi.
- **Ishda topilib tuzatilgan xato:** suratga olish oynasi ba'zan qotib qolardi (cheksiz qayta chizish). Tuzatildi, test qo'shildi.
- **Sizdan kerak:** Instagram 9-posti hali bezak sovg'alarini ko'rsatadi. Joylashdan oldin uni tangali shkalaga almashtirish kerak (SAVOLLAR, 19-bo'lim, 9-band).

## 20-qadam — Tuzatish 8: tartib, 9-post, foto ombori, yuklama (2026-11-30)
- **Tartib:**
  - maxfiy va vaqtinchalik fayllar gitga tushmaydi;
  - Instagram rasmlari endi gitda emas (kompyuterda qoladi, `npm run insta` yasaydi);
  - haqiqiy saytni tekshiradigan skript `e2e/prod-check.mjs` ga ko'chdi.
- **9-post:**
  - bezak sovg'alari o'rniga tanga shkalasi: +2 000 / +6 000 / +15 000 / +40 000, har do'st +500;
  - postlardagi hamma tanga raqamlari endi saytdagi sozlamadan olinadi. Shu tufayli 6-postdagi ikki eskirgan raqam ham to'g'rilandi: kanal 1 000, 7 kunlik bonus 500.
- **Foto ombori:**
  - har kecha 30 kundan eski rasmlar o'chadi;
  - admin → Sozlamalar'da hajm, rasmlar soni va oxirgi tozalash ko'rinadi;
  - ombor 80 % to'lsa, botga xabar keladi.
  - Saytga chiqarildi.
- **Yuklama (7-qadam):** 1 000 kishi 10 daqiqa sinovida bazaga so'rovlar daqiqasiga **227 → 25** bo'ldi (≈ 9 baravar kam); server xotirasi 576 → 348 MB.
  - Bunga nima yordam berdi:
    - uylar ro'yxatidan faqat o'zgarganlari keladi;
    - salyut va kunlik faollik bazaga har odamdan alohida emas, umumiy bo'lib boradi;
    - mahalla chati faqat o'sha mahalladagilarga boradi;
    - uzoqdagi o'yinchilar sekinroq yangilanadi.
  - **Bu qism hali saytga chiqmadi** — siz roziligingizni so'ragansiz. Kod `20-yuklama` shoxchasida, hamma testlardan o'tgan.
- **Tekshirildi:**
  - testlar (540), turlar, e2e — hammasi o'tdi;
  - telefon tezligi yomonlashmadi (PERF.md);
  - tekshiruvchi: ❌ yo'q. Uning 2 ta ogohlantirishi tuzatildi, qolganlari SAVOLLAR'da (20-bo'lim).
- **Sizdan kerak:** yuklama qismini saytga chiqarishga ruxsat. Tartib: baza → server → jonli server → sayt, taxminan 10 daqiqa, sayt to'xtamaydi.

## 22-qadam — admin rasmlari, yangi reyting (2026-11-30)
- **Admin → Katalog:** bezak rasmlari endi ko'rinadi (brauzer sayt domenidan rasm olishga ruxsat bermayotgan edi). Rasm topilmasa, kulrang plashka chiqadi.
- **Reyting oynasi yangi:**
  - tepada "Haftaning hovlisi";
  - 3 tab: Mashhur · Hashamatli · Taklif;
  - shohsupa (1–2–3) va 20-o'ringacha ro'yxat;
  - pastda "Siz" qatori: sizning o'rningiz va yana nechta kerakligi.
- Admin va xodimlar reytingda yo'q; mahallalar va tushunarsiz ball raqami olib tashlandi.
- Rasm: `docs/chat/ui-top.png`.

## 23-qadam — bo'limlarni soddalashtirish (2026-11-30)
- **Do'kon:** kategoriyalar bitta suriladigan qatorda; ochilmagan tovarda "N-levelda ochiladi".
- **Mening uyim:**
  - 3 tugma: Bezash · Uy yozuvi · Surat;
  - bitta oltin "Do'stni taklif qilish";
  - katta "Eng yuqori level" o'rniga kichik "L5 · maksimal".
- **Bezash:** har nuqtada turiga qarab belgi (daraxt, panjara, mashina…); bezak qo'yilgan nuqtada uning rasmi.
- **Boshqalar:**
  - uy qurishda ortiqcha yozuv maydoni yo'q;
  - tanga oynasida olinganlar belgilangan;
  - yordamdagi narxlar endi sozlamadan olinadi (eskirgan edi);
  - "Top" → "Reyting";
  - "Qoidalar va maxfiylik" bitta band;
  - sovg'alar va hokimiyat oynalarida tushuntirish bor.
- **Tekshirildi:**
  - testlar (540), turlar, e2e — hammasi o'tdi;
  - tekshiruvchi topgan 1 ta ❌ (taklif shkalasida tanga belgisi raqamga tegib turardi) tuzatildi.
- **22 va 23 hali saytga chiqmadi** — promtlarda "egasidan so'ra" deyilgan. Kod `22-reyting` va `23-bolimlar` shoxchalarida.

## 21-qadam — Instagram postlar yangi dizaynda (2026-11-30)
- Siz tanlagan "ARALASH" dizayni:
  - **xarita** — kechki osmon, oltin nurli yo'llar va belgilar ("Sizning uyingiz", "Bosh maydon");
  - **open** — tepada rasm, pastda katta ingichka so'zlar ("BEPUL UY", "LEVEL 1 — 5").
- Profil to'ri shaxmat tartibida; har postning oxirgi slaydi — "Uyingiz sizni kutmoqda · @Citylanduz_bot".
- 9-post — taklif shkalasi: 3 / 10 / 25 / 50 do'st bonuslari sozlamadan.
- Ko'rish: `docs/insta/korinish.png` (9 post), slaydlar `docs/insta/postlar/`. Rasmlar gitda emas, `npm run insta` yasaydi.
- Tekshiruvchi: ❌ yo'q; ogohlantirishlar tuzatildi yoki SAVOLLAR'da.

## 24-qadam — saytga chiqarildi: yuklama, reyting, bo'limlar (2026-11-30, 11:10–11:47)
Siz ruxsat bergan uch qism endi saytda.
- **Tartib:**
  1. zaxira — omborga, Telegram'ingizga va kompyuterdagi `.zaxira/` ga;
  2. baza — avval yuklama (0045), keyin reyting (0046), har biridan keyin tekshirildi;
  3. server (Worker);
  4. sayt va jonli server (`main` ga birlashtirildi).
- **Birlashtirish** ziddiyatsiz o'tdi. Chiqarishdan oldin hammasi birga sinaldi: 558 test, turlar, e2e — hammasi o'tdi.
- **Tekshiruvlar:**
  - server, sayt, jonli server — ishlayapti;
  - o'zgarmagan uylar ro'yxati qayta yuborilmaydi (304);
  - jonli server yangi kodda va kunlik faollikni bazaga o'zi yozyapti;
  - haqiqiy saytda reyting va do'kon yangi ko'rinishda, xatolar yo'q;
  - 15 daqiqa kuzatuvda ham xato chiqmadi.
- **Admin katalogi:** bezak rasmlari endi bloklanmaydi — admin sahifasi ichida 5 ta rasm yuklandi (`docs/chat/admin-katalog-rasm.png`). Katalog sahifasini o'zim ocholmadim, chunki admin panelga faqat sizning Telegramingiz orqali kiriladi. Iltimos, bir marta ochib ko'ring.
- **Muammolar:**
  - sayt va jonli server bir vaqtda yangilandi (ikkalasi ham `main` dan avtomatik). Shu bir necha daqiqa ichida uzoqdagi o'yinchilar bir lahza miltillagan bo'lishi mumkin — zarari yo'q;
  - tekshiruv skriptidagi eski "Top" nomi "Reyting" ga yangilandi.
- **Orqaga qaytarish** kerak bo'lsa: Pages'da oldingi deploy, Worker'da oldingi versiya. Baza o'zgarishlari faqat qo'shimcha, eskisini buzmaydi.
- **Eski shoxchalar** (`20-yuklama`, `22-reyting`, `23-bolimlar`, `chiqarish-24`) GitHub'da qoldi. O'chirishni xohlasangiz, ayting.

## 25-qadam — Tuzatish 11: saytdagi kamchiliklar (2026-11-30)
- **Hisoblagich:** shaharda 50 tadan kam uy bo'lsa, "Bugun 0 kishi uy oldi" o'rniga "Asoschi joylari: 98 ta qoldi · +1 000 tanga" chiqadi (joylar tugasa — "Birinchilardan bo‘ling!"). 50 dan ko'p bo'lganda, bugun hech kim uy olmagan bo'lsa — "Shaharda M ta uy". Chegara Admin → Sozlamalar → `lively_min_total`.
- **Raqamlar:** saytda hamma raqam bitta formatda: "0 / 50 000", "1 000". Saylov bo'lmasa "Saylov" bo'limi ko'rinmaydi.
- **Reytingdan yashirish:** Admin → Foydalanuvchilar'da yangi "Reytingda ko‘rsatmaslik" belgisi. Belgilangan akkaunt reytingning uchala ro'yxatida ham ko'rinmaydi, o'zi "Siz reytingda ko‘rsatilmaysiz" deb ko'radi. Har o'zgarish audit jurnaliga yoziladi.
- **Tutuq belgisi:** sayt, admin, bot va Instagram matnlarida yagona: "Do‘kon", "Sovg‘alar" (‘), "Bio’dagi", "ma’lum" (’). Buni avtomatik tekshiradigan test bor.
- **Mayda:** pastki menyu tugmalariga o'qish dasturi uchun nom; tor telefonda "4-level" ikkiga bo'linmaydi, ruscha uy kartasi ekrandan chiqmaydi, reytingda nikingiz to'liq ko'rinadi; "Mening uyim"dagi manzil ruscha tilda ruscha.
- **Tekshiruv:** turlar ✅, unit testlar 597/597 ✅, e2e ✅, tekshiruvchi — kod bo'yicha ✅ (bosh reja qulfi buzilmagan).
- **Hal bo'lmagan:** `THREE.Clock` ogohlantirishi qoldi (R3F kutubxonasi ichida; SAVOLLAR.md). Bazadagi matnlar (bezak va mahalla nomlari) hali oddiy "'" bilan.
- **Saytga chiqarish (egasi ruxsati bilan):** zaxira (`.zaxira/oldin-25-qadam-20261130-1350.json` va Telegram) → baza 0047 → Worker → main (sayt va jonli server). Haqiqiy saytda: hisoblagich "Asoschi joylari: 98 ta qoldi · +1 000 tanga" (tor telefonda ikki qatorda, kesilmaydi), Shahar ishlari "0 / 50 000", saylov bo'limi yo'q; prod tekshiruvlari xatosiz (faqat THREE.Clock ogohlantirishi).

**Egasiga eslatma — akkauntni reytingdan yashirish:** Admin panel → Foydalanuvchilar → qidiruvga nikni yozing (masalan `nabiyev_7`) → qatordagi "Reytingda ko‘rsatmaslik" katagiga belgi qo'ying. Qaytarish uchun — belgini olib tashlang.


## 26-qadam — admin "Xarita" muharriri olib tashlandi (2026-11-30)
- Saytdagi xaritada **0 ta obyekt** bor edi — ko'chiradigan narsa yo'q; `packages/shared/data/scenery.json` bo'sh ro'yxat.
- Admin'dan "Xarita" bo'limi va `map` huquqi olib tashlandi; saytda `?xarita=` qoralama ko'rish yo'q; manzara endi `scenery.json` dan chiziladi.
- Baza (0048): `admin_map*` funksiyalari o'chiriladi, jadvallar zaxira sifatida qoladi, `objects` doim bo'sh.
- Blender yo'li: `scenery` kolleksiyasi → `blender/scripts/scenery_export.py` → tekshiruv (uchastka/yo'l/bino ustiga tushsa — to'xtaydi). Qo'llanma README'da.
- Tekshiruv: turlar ✅, testlar ✅, e2e ✅, tekshiruvchi ✅ (kod). **Saytga chiqmagan** — ruxsatingiz kerak (baza 0048 → Worker → sayt).

## 27-qadam — Instagram "birga o‘yna" (10–12-postlar) (2026-11-30)
- Yangi kadrlar: do'stlar hovlida (o'tirish, raqs, salom), ko'chada 4 do'st, mashinalar, mehmonga borish — odamlar katta, ustida umumiy niklar (`sening_niking`, `dostim`, `qoshnim`…), UI yo'q.
- "Mahalla chatida gaplash" — saytning haqiqiy chat oynasi telefon ichida.
- Open uslubi tuzatildi (1–12 hammasida): katta yozuv panel ichida, 104 px; "O‘YNA", "DO‘ST" tutuq belgisi harfga yopishgan. Chetda kesilgan niklar olib tashlandi.
- Tekshiruvchi 5 ta kamchilik topdi — hammasi tuzatildi.
- **Joylash tartibi:** 10 → 11 → 12; **11-postni profil tepasiga qadab qo‘ying.**

## 28-qadam — yangi logotip (2026-11-30)
- Sayt: brauzer yorlig'ida soddalashtirilgan belgi (16 px da ham ko'rinadi), yuklanish ekranida "Tungi shahar" logosi, telefon ekraniga qo'shilganda (Android va iPhone) yangi ikonka, havola ulashilganda yangi rasm (og). Rang `#0d1a2e`.
- Admin: favicon va sarlavhada belgi. Instagram postlari ham yangi logo bilan.
- Tekshiruv rasmlari: `docs/chat/logo/tekshiruv-ikonkalar.png`, `tekshiruv-og.png`. e2e ✅. **Saytga chiqmagan** — ruxsatingiz kerak.
- **Siz qilasiz (Telegram):**
  1. Bot rasmi: @BotFather → `/setuserpic` → @Citylanduz_bot → `docs/chat/logo/citylanduz-logo-512.png` yuboring.
  2. Kanal rasmi: kanal → Tahrirlash → rasm → `citylanduz-logo-1080.png`.
  3. Mini App rasmi kerak bo'lsa: @BotFather → bot sozlamalari.

## 29-qadam — Instagram: 3 ta karusel (2026-11-30)
- **A "Shahar va sening uying"** (31): kechki shahar, bepul uy botda, 1/3/5-level uylar bir ko'chada, bezakli hovli, oltin soat va tun surati, chaqiriq.
- **B "Do‘stlar bilan birga"** (32): hovlida 3 do'st, piyoda va mashinada, mahalla chati, do'st uyi (yurak, sovg'a), reyting, chaqiriq.
- **C "Tanga va bonuslar"** (33): kunlik bonus (Tanga oynasi), do'st shkalasi, haftaning hovlisi, do'kon, "Birinchi 100 kishi — asoschi, qolgan joylar: 98".
- Har karusel 6 slayd, "2/6" raqami, alt matn, o'zbekcha va ruscha izoh. Xazina ovi saytda o'chiq — slayd almashtirildi.
- Tekshiruvchi 3 ta kamchilik topdi (C4 kadri, B6 tungi dog'lar, A4 "5-leveldan" noto'g'ri) — hammasi tuzatildi, qayta tekshiruv ✅.
- **Rasmlarni topish:** `docs/insta/joylash/` — joylash tartibida (`01-karusel-C`, `02-karusel-B`, `03-karusel-A`, keyin `04-post-01` … `15-post-12`), har birida `1.jpg …` va `izoh.txt`.
- **Telegram orqali olish (siz qilasiz):**
  1. Telegram'da botdan kelgan albomni oching → rasmlarni galereyaga saqlang.
  2. Instagram'da rasmlarni shu tartibda tanlang.
  3. Keyingi xabardagi izohni nusxalab qo'ying.
  Yuborish uchun bot tokeni kompyuterga (`server/.dev.vars`) qo'yilishi kerak — keyin "Telegram'ga yubor" desangiz, yuboraman.
- **Joylash tartibi:** C → B → A, keyin uchalasini profil tepasiga qadab qo'ying (A eng tepada).

## 30-qadam — dizaynli premium uylar: villa, shale, saroy (2026-12-01)
- **Uylar:** zamonaviy villa (150 ⭐), tog' shaleti (150 ⭐), ichki hovlili saroy (100 ⭐) — sizning Blender faylingizdan (`uslub-v2.blend` → "Premium uylar"), saytdagi uylar uslubida. Faqat bo'sh **villa** uchastkasiga, faqat Telegram Stars bilan.
- **Saytda:** bo'sh villa uchastkasi oynasida "Dizaynli uylar" — 3 ta karta (rasm, nom, narx), **"Ko‘rish"** (uy shu joyda 3D ko'rinadi) va **"Olish"** (botda to'lov). Do'kon → Premium → Uylar — "Joy tanlash" eng yaqin bo'sh villa uchastkasiga olib boradi. To'lovdan keyin uy darhol quriladi, "Uyingiz tayyor!" chiqadi.
- **Uy:** level o'rnida "Premium" (kuchaytirish yo'q), nik yorlig'ida oltin yulduz, reyting "Hashamatli"da +300 ball. Kechasi oynalar va chiroqlar yonadi; shale mo'risidan tutun, gulxan olovi, jakuzi bug'i, saroy favvorasi, villa basseyni suvi harakatlanadi (kuchsiz telefonda harakatsiz). Hovli tayyor — faqat panjara, darvoza va nik lavhasini almashtirish mumkin.
- **Tezlik:** uylar alohida faylda (404 KB) — faqat shunday uy bo'lsa yoki ko'rilsa yuklanadi, boshqalar uchun sayt og'irlashmaydi. 6 ta dizaynli uy ko'rinib turganda arzon telefon taxminida FPS ~10–15% kam (90+ FPS).
- **Tekshiruv:** testlar ✅, e2e xarid oqimi ✅ (sinov botida hisob-faktura → to'lov → uy), skrinshotlar: `docs/chat/premium-yangi/sayt-*.png`. Instagram kadrlari: `docs/insta/kadrlar/premium-*-kun.jpg`, `-tun.jpg`.
- **Saytga chiqmagan** — ruxsatingiz kerak (baza 0049 → Worker → sayt). Chiqqandan keyin **siz yoqasiz:**
  1. Admin → **"Premium"** → "Yoqish".
  2. Narxni o'zgartirish: shu bo'limda har uy uchun "Narx ⭐" → Saqlash. Xohlasangiz: cheklov (necha dona), bonus tanga, chegirma % va tugash vaqti.
  3. Yoqilmaguncha uylarni faqat siz (egasi-admin) ko'rasiz va botda "Olish (admin)" bilan sinab ko'rasiz.

## 32-qadam — Tuzatish 13: saroy fasadi, git tartibi, 26/28/30 saytga chiqdi (2026-12-01, 18:35–19:09)
- **Saroy:** sizning Blender'dagi tuzatishingiz (fasad 0,75 m ichkariga) saytga o'tkazildi — saroy endi uchastka chizig'idan chiqmaydi. Rasm: `docs/chat/premium-yangi/sayt-saroy.png`. Testlar 636/636 ✅, premium e2e ✅.
- **Git:** katta ish rasmlari (`premium-yangi` dagi namunalar, `premium-bezak/`, `insta-dizayn/`, `.agent/*.png`) endi gitga tushmaydi; promt fayllar va DAVOM/ISHLAR commit qilindi.
- **Saytga chiqarildi (ruxsatingiz bilan):**
  1. zaxira — omborga, Telegram'ingizga va `.zaxira/oldin-32-qadam-20261201-1841.json`;
  2. baza 0048 (Xarita) → tekshiruv ✅ → 0049 (premium uylar) → tekshiruv ✅;
  3. server (Worker) → sayt, jonli server va admin (`main`).
- **Haqiqiy saytda tekshirildi:** yangi logo (yorliq, og rasmi, PWA) ✅; admin'da "Xarita" yo'q, "Premium" bo'limi bor ✅; premium uylar oddiy foydalanuvchiga ko'rinmaydi (bayroq o'chiq, uy fayli ham yuklanmaydi) ✅; telefon o'lchamidagi tekshiruvlar xatosiz (faqat eski THREE.Clock ogohlantirishi); 15 daqiqa kuzatuvda server, baza, sayt, jonli server — hammasi ishladi.
- **Siz qilasiz:**
  1. **Premium uylarni yoqish:** Admin → **"Premium"** → "Yoqish". Narx/chegirma/cheklov shu yerda. Yoqmaguningizcha uylarni faqat siz (admin) ko'rasiz.
  2. **Bot rasmi:** @BotFather → `/setuserpic` → @Citylanduz_bot → `docs/chat/logo/citylanduz-logo-512.png`.
  3. **Kanal rasmi:** kanal → Tahrirlash → rasm → `docs/chat/logo/citylanduz-logo-1080.png`.
  4. Og rasmini ko'rish: Telegram'da kimgadir `https://citylanduz.pages.dev` havolasini tashlang — yangi logo chiqishi kerak (eski rasm keshda bo'lsa, bir necha soat o'tib).
- **Orqaga qaytarish** kerak bo'lsa: Pages'da oldingi deploy, Worker'da oldingi versiya; baza o'zgarishlari qo'shimcha.

## 31-qadam — 7 ta premium bezak (2026-12-01)
- **Bezaklar** (sizning Blender faylingizdan, "Premium bezaklar"):
  - **Obro‘:** vertolyot va maydoncha 120 ⭐, havo shari 90 ⭐, neon nik yozuvi 80 ⭐, prozhektorlar 60 ⭐.
  - **Do‘stlar bilan:** kinoteatr 110 ⭐, raqs maydonchasi va DJ 100 ⭐, mushakbozlik 70 ⭐.
  - Faqat Telegram Stars bilan, tangaga sotilmaydi, level so'ramaydi.
- **Qayerga qo'yiladi:**
  - hovlining katta joyiga (old hovli, chapda); neon — tomga, istalgan levelda va dizaynli uyda ham;
  - vertolyot va kino kichik hovliga sig'maydi — "Joy yetmaydi" chiqadi; villa va qasrga sig'adi.
- **Harakat:**
  - parraklar aylanadi, havo shari sekin tebranadi;
  - tunda: maydoncha chiroqlari miltillaydi, neonda nik yonadi va yurak "uradi", prozhektor nurlari aylanadi, kino ekrani rang almashtiradi;
  - raqs maydonchasida kimdir "Raqs" qilsa, kataklar tezroq almashadi;
  - kuchsiz telefonda harakatlar o'chadi.
- **Mushakbozlik:** uy oynasida "Mushak otish" tugmasi bor (kuniga 1 marta). Bosilganda uy ustida 5 soniya salyut bo'ladi, atrofdagi o'yinchilar ham ko'radi.
- **Do'kon:** Premium → Bezaklar'da ikki guruh bor, kartada narx ⭐ da. Kartaning ustiga kelsangiz (telefonda — bosib tursangiz) tungi ko'rinishi chiqadi. "Sinab ko‘rish" bezakni o'z hovlingizda ko'rsatadi.
- **Rasmlar:**
  - saytdan: `docs/chat/premium-yangi/sayt-pb-*.jpg`;
  - Instagram uchun (kunduzi va tunda): `docs/insta/kadrlar/pbezak-*.jpg`.
- **Tekshiruv:** testlar ✅, e2e ✅ (botda xarid, joy yetmasligi, har bezak kunduzi va tunda, mushak).
- **Tezlik:** 6 ta qo'shni uyning hammasida premium bezak bo'lsa, o'rta sifatda ~18% sekinroq (70+ FPS), kuchsiz telefonda ~6% sekinroq.
- **Saytga chiqmagan** — ruxsatingiz kerak (baza 0050 → server → sayt → jonli server).
- **Narxni o'zgartirish:** Admin → Katalog → bezak → narx so'mda. ⭐ = so'm ÷ 200, masalan 24 000 so'm = 120 ⭐.

## 2026-12-02 — 31-qadam saytga, 34 va 36-qadamlar
### 31-qadam — premium bezaklar saytga chiqdi (05:01–05:20)
- Zaxira (`.zaxira/oldin-31-qadam-20261202-0501.json` va Telegram) → baza 0050 → server → sayt va jonli server.
- Haqiqiy saytda: do'kon → Premium → Bezaklar — "Obro‘" va "Do‘stlar bilan" guruhlari, 7 ta karta, xato yo'q (`docs/chat/premium-yangi/sayt-pb-prod-dokon.jpg`). `e2e/prod.mjs` ikkinchi urinishda o'tdi (birinchisida sayt yangilanish paytida sekin ochildi).

### 34-qadam — tungi ko'rinish va realroq ko'chalar (saytga chiqmagan)
- **Tun:** osmon to'q (deyarli qora), umumiy yorug'lik ~6 baravar kam. Uylarda derazalarning taxminan yarmi yonadi, hammasi emas. Neon, LED va chiroqlar "porlab ketmaydi". Foto rejimidagi "Tun" ham shunga mos.
- **Chiroq ostida iliq yorug'lik doirasi** — yo'l va maysa kechasi qorong'i, faqat chiroq tushgan joy yorug'. Telefonni og'irlashtirmaydi.
- **Ko'chalar:** mahalla ko'chalarida trotuarda navbat bilan chiroq va har xil daraxtlar (darvoza va mashina yo'lidan chetda), ko'cha katta yo'lga chiqadigan joyda zebra, katta chorrahalarda svetofor.
- **Uylar:** qo'shni uylar bir xil ko'rinmasin deb rang yorqinligi uyga qarab ±6% farq qiladi (siz tanlagan rang o'zgarmaydi). Piyodalar biroz ko'paydi.
- **Uylar va uchastkalar joyidan siljimadi** (bosh reja qulfi).
- **Tezlik (o'rta telefon):** −5% gacha (talab: 10% dan ko'p emas).
- **Rasmlar (oldin / keyin):** `docs/chat/tun-oldin-keyin/` — markaz, mahalla, Ko'l bo'yi (`oldin-*`, `keyin-*`), kunduzi (`kun-*`), Foto rejimi (`*-foto-tun.jpg`). **Iltimos, tunni ko'rib tasdiqlang.**

### 36-qadam — binolar auksioni (saytga chiqmagan)
- **Nima sotiladi:** 5 ta jamoat binosi (kasalxona, teatr, o't o'chirish, univermag, bozor), 8 mahalla markazidagi maktab, kafe va do'kon, 100 ta do'kon. Ofislar va davlat binolari sotilmaydi. **Hammasi sukutda sotuvda emas** — siz yoqasiz.
- **Qanday ishlaydi:**
  1. Admin → **"Auksion"** → binoni toping (masalan `M1_maktab`) → "Sotuvda" belgisini qo'ying.
  2. Odamlar saytda binoni bosib (yoki botda) **"Sotib olmoqchiman"** bosadi — "N/15".
  3. 15 ta so'rov to'lganda **botga xabar keladi**: botda `/auksion M1_maktab 300` deb yozing (300 — boshlang'ich narx ⭐) yoki admin → Auksion → "Auksionni ochish".
  4. So'rov qoldirganlarga xabar va kanalga post ketadi. Auksion 1 kun.
  5. Stavka faqat botda, Stars bilan oldindan. Kimdir oshirsa — oldingi odamning puli **avtomatik qaytadi** va unga "qayta oshirasizmi?" xabari boradi.
  6. Oxirgi 5 daqiqada stavka tushsa — +5 daqiqa. 1 soat qolganda eslatma.
  7. G'olib: bino unga o'tadi — binoda oltin nik va "Egasi: @nik" lavhasi; u saytda bino nomini va Instagram havolasini kiritadi. Kanalga post.
  8. Stavka bo'lmasa — botga xabar; admin → Auksion'da narxni pasaytirib qayta oching yoki qoldiring. Bekor qilsangiz — hamma stavka qaytadi.
- **Sozlamalar** (admin → Auksion, tepada): so'rov soni (15), muddat (24 soat), qadam (10 ⭐), cho'zish (5 daq), eslatma (60 daq).
- **Sinov:** baza, bot va sayt testlari, sinov botida to'liq oqim (so'rov → narx → stavka → oshirish → qaytarish). Rasmlar: `docs/chat/auksion/sayt-*.jpg`.

### Saytga chiqarish — ruxsatingiz kerak
34 va 36 kod tayyor. Ruxsat bersangiz: zaxira → baza 0051 → server → sayt va jonli server → `e2e/prod.mjs`.

## 2026-12-02 — 34 va 36 saytga, 37-qadam (Palma orol)
### 34 va 36 — saytga chiqdi (13:04–13:10)
- Zaxira (`.zaxira/oldin-34-36-qadam-20261202-1304.json` va Telegram) → baza 0051 → server → sayt va jonli server.
- `e2e/prod.mjs` ✅ (sayt 3 soniyada ochildi, xato yo'q). Haqiqiy bazada auksion ishlaydi (hozircha sotuvda bino yo'q — admin → Auksion'da yoqasiz).

### 37-qadam — "PALMA OROL" shaharga joylashtirildi (saytga chiqmagan)
- **Avval tekshiruv:** lagunaga tushadigan 195 ta eski villa uchastkasida egasi, bron, buyurtma, to'lov, sovg'a — hech narsa yo'q (haqiqiy bazada). Shuning uchun davom etildi.
- **Eski uchastkalar o'chirilmadi:** ular "olib tashlangan" ro'yxatida — xaritada yo'q, sotib olinmaydi. Boshqa barcha uchastkalar va ID'lar o'zgarmadi (bosh reja fayli va xeshi avvalgidek).
- **Orol:** Ko'l bo'yi o'rnida laguna, 13 barg, 246 ta villa uchastkasi (`PO-B01-01` … `PO-B13-10`), tana-bulvar, favvorali toj, yarim oy (2 ochiq yo'lak, 2 mayoq, yo'l), suv osti tunneli (portaldan portalga), tana bo'ylab monorels estakadasi. Orol shahar chegarasidan chiqadi — xarita, kamera va yurish chegarasi kengaydi.
- **Kirish:** keng chiroqli ko'prik (2×2 polosa, piyoda yo'laklari, krem panjara, har 20 m da oltin fonar, kechasi yorug' doiralar va suvda aks), ~30 m darvoza-ark — ikki tomonda oltin "PALMA OROL" harflari, tepada oltin palma; kechasi harflar va ustun chiziqlari yumshoq yonadi.
- **Villalar yopiq:** uchastka bosilsa — "PALMA OROL villalari tez kunda ochiladi", sotib olish va bron yo'q. Har barg boshida "Tez kunda" lavhasi. Admin → Sozlamalar → `palma_villas_open` (o'chiq).
- **Keyingi joylar:** mehmonxona, aquapark, plyaj klubi, yana 2 mehmonxona, golf, sharshara — panjara, aylanadigan kran (kuchsiz telefonda harakatsiz), "Tez orada: …" lavhasi.
- **Sayr:** xarita → "PALMA OROL" tugmasi ko'prik boshiga olib boradi; piyoda va mashinada kirish mumkin, suvga tushib bo'lmaydi.
- **Tezlik (oldin → keyin, protsessor ÷6):** o'rta sifat — piyoda 92 → 98, shahar 85 → 126, baland 94 → 107 FPS (tushmadi); kuchsiz — piyoda 130 → 132, shahar 95 → 87 (−8%), baland 103 → 97 (−6%).
- **Rasmlar:** `docs/palma-orol/37-kirish/` — `koprikdan-*`, `yuqoridan-*`, `uzoqdan-*`, `orol-*` (kun/tun), `xarita.jpg`, e2e bosqichlari `e2e-*.jpg`. **Iltimos, ark va ko'prikni ko'rib tasdiqlang.**
- **Sinov:** shared, baza va sayt testlari; `node e2e/palma.mjs` ✅ (ko'prik → ark → bulvar → tunnel → barg → "Tez kunda", mashina, suv).
- **Tekshiruvchi:** blokerlar yo'q. Uning eslatmalari bo'yicha tuzatildi: chegara faqat orol burchagida kengayadi (boshqa chetlar avvalgidek), olib tashlangan uchastkaga yurak/ovoz/salyut ham yozilmaydi, buyurtma yo'li testi, aniq xato matni, kuchsiz telefonda kranlar bir marta qo'yiladi. Asosiy `npm run e2e` ✅.
- **Savollar:** `SAVOLLAR.md` → "37-qadam" (8 ta uchastka 28 m, mahalla markazi "burni", orolda mashina/yo'lovchi yo'q, golf va sharshara joyi, eski ko'l ko'prigi loyihasi).

### 37 — saytga chiqdi (15:45–16:10, egasi ruxsati bilan)
- Zaxira: `.zaxira/oldin-37-qadam-20261202-1545.json` va Telegram (`2026-12-02.json`) → baza 0052 → server (Worker) → sayt va jonli server (`main`).
- Haqiqiy bazada: 195 ta olib tashlangan uchastka, 246 ta yopiq villa uchastkasi, `palma_villas_open` = o'chiq.
- `e2e/prod.mjs` ✅ (sayt 1,8 soniyada ochildi, xato yo'q).
- `e2e/prod-palma.mjs` ✅ — haqiqiy saytda, mehmon sifatida: piyoda → Xarita → "PALMA OROL" → ko'prik boshi; ko'prik bo'ylab yugurib ark ostidan orolga o'tdi (joy nomi "PALMA OROL"); shahar rejimida xaritadan `PO-B04-09` bosildi → "PALMA OROL villalari tez kunda ochiladi", sotib olish/bron tugmasi yo'q; brauzer xatosi yo'q. Rasmlar: `docs/palma-orol/37-kirish/prod-*.jpg`.
- **Ko'zga tashlangan:** piyoda ko'prikdan qaraganda monorels estakadasining ustuni yo'l o'rtasida turadi va arkdagi "PALMA OROL" yozuvining bir qismini to'sadi (`prod-1-koprik.jpg`). Xohlasangiz, estakadani ark orqasidan boshlaymiz.
- Hozir qish: orol qor bilan oq-kulrang ko'rinadi (shahar bilan bir xil).

## 2026-12-02 — 37b: Palma orol tuzatish (1 qator villa, yaxta joylari) — saytga chiqmagan
- **Eslatma:** 37 allaqachon saytda (15:45). Shuning uchun yangi uchastkalar 0052 ni o'zgartirib emas, yangi baza **0053** bilan almashtiriladi (246 → 124; uchastkalar yopiq va egasiz; buyurtma bo'lsa 0053 to'xtaydi). Hozircha saytda eski 2 qatorli orol.
- **Yon barglar (12 ta): 1 qator villa.** Kesim: qum 2 · piyoda yo'lak 3 · yo'l 6 · uchastka 30 (24 m eni) · plyaj 6 = 47 m. Uy orqasi suvga, kirish yo'ldan. Villa tomoni har bargda o'zi (2-tuzatishda qayta tanlandi, pastda), chap va o'ng — oynadek.
- **O'rta barg:** 2 qator, yo'l o'rtada.
- **Suv:** barglar burchagi va boshlanishi qayta hisoblandi; villalar perpendikulyar suv ≥ 60 m bo'lgan joydan boshlanadi; har oraliq o'rtasida 20 m bo'sh suv yo'li. Orol chegarasi, laguna, yarim oy, tana, toj, ko'prik, ark, tunnel, monorels — joyida.
- **Villalar soni: 124** — barglarda 5, 12, 13, 14, 11, 5 (har tomonda) + o'rta bargda 4 (2-tuzatishdan keyin).
- **Har villaga:** pristan 2,5×12 m (o'rtadan o'ngroqda), yaxta joyi 6×22 m (pristan uchida, qirg'oqqa parallel), "Suvda" joyi 7×6 m (plyajning chap qismida). Saytda faqat oddiy yog'och pristan chiziladi; yaxta va "Suvda" joylari faqat kodda (`PALMA_BERTHS`).
- **Bosh reja** (`masterplan.json`, qulf) o'zgarmadi; `palma.lock` yangilandi.
- **Rasmlar** `docs/palma-orol/37b/`: `orol-kun.jpg`, `orol-tun.jpg` (tepadan butun orol), `barg-yaqin.jpg` (pristan oq, yaxta ko'k, "Suvda" sariq — yarim shaffof, faqat rasm uchun), `suv-yoli.jpg`, `xarita.jpg`.
- **Sinov:** `npm test` 77 fayl / 692 test ✅ (yangi: suv ≥ 60 m, suv yo'li ≥ 20 m, joylar suvda va kesishmaydi); typecheck ✅; `npm run e2e` ✅; `node e2e/palma.mjs` ✅.
- **Tezlik** (shu kompyuterda, saytdagi 37 bilan bir xil sharoitda, CPU ÷6): o'rta — piyoda 185 → 175, shahar 200 → 204, baland 191 → 198; kuchsiz (2-o'lchov) — piyoda 266 → 277, shahar 226 → 241, baland 216 → 225 FPS. Sekinlashmadi.
- **Tekshiruvchi:** ❌ yo'q. Eslatmalari: "Suvda" testi endi joyning to'liq chetigacha; barg uchi bilan yarim oy orasidagi suv ~32 m (SAVOLLAR 37b-9).
- **Savollar:** `SAVOLLAR.md` → "37b" (villa tomoni, yaxta joyi pristan uchida, barglarda villa notekis, o'rta bargda 6 ta, monorels ustuni ko'prikda).

### Tuzatish (2026-12-03): yaxta joylari tana va qo'shni bargga juda yaqin edi
- Egasi ko'rsatdi: ko'prikka eng yaqin 1- va 7-barglarda birinchi villaning pristan/yaxta joyi tananing chetidan **3–6 m** da edi. Tekshirsam, 2–5 va 8–11-barglarda ham birinchi villa joylari o'rta yo'lakdan 16–19 m da. Sabab: suv faqat qirg'oqqa tik o'lchangan, yondagi quruqlik hisobga olinmagan.
- Yangi qoida (test va `scripts/palma-villas.ts`): villaning pristan, yaxta va "Suvda" joylaridan **har tomonga** boshqa quruqlikkacha (tana, qo'shni barg, yarim oy, qirg'oq) ≥ 20 m. Villalar 4–18 m barg uchiga surildi, 6 ta ketdi (1-, 2-, 5-barglardan, ikki tomonda): **122 → 116**. `palma.lock` va 0053 yangilandi (hali saytga chiqmagan).
- Boshqa joylar (barg uchlari, o'rta barg, tunnel, yarim oy, mayoq) rasmda tekshirildi — xato topilmadi.

### 2-tuzatish (2026-12-03): har bargda to'liq 1 qator, bo'sh joy yo'q
- Egasi: 2-bargning katta qismi bo'sh edi (1-barg bilan orasida ~26 m suv — yaxta sig'masdi). Javoblari: har bargda 1 qator villa, hammasi yaxtali, bo'sh joy qolmasin; 134 gacha bo'ladi; villasiz joylarga maysa va palma; monorels ark ortidan.
- **Barglar qayta joylandi** (`FROND_LAYOUT`, hisoblash `scripts/palma-villas.ts`): har barg villalari o'z tomonida — juft barglar villalari bir-biriga yoki ochiq suvga qaraydi (suv ≥ 60 m), villasiz tomonlar orasida tor kanal (≥ 20 m). Chap va o'ng — oynadek. 3- va 5-barglar uchida ortiqcha joy qolmasin deb biroz qisqardi.
- **Yangi qoida:** suv yo'li — har villa orqasidagi suvning o'rtasidagi 20 m da hech kimning joyi yo'q (bir-biriga qaragan qatorlar ham). Skript shuni hisobga oladi.
- **Natija: 124 villa** — barglarda 5, 12, 13, 14, 11, 5 (har tomonda) + o'rta bargda 4. Villasiz joy (maysa va palma): 1–5-barglar boshida 14–26 m (o'rta yo'lakdan 20 m), uchida 8–12 m. **Istisnolar:** 6/12-barg boshida ~100 m va uchida ~28 m — u o'rta barg villalariga qaragan, ikki tarafdagi yaxtalar o'rtadagi suv yo'liga sig'maydi; o'rta bargda boshida ~70 m (toj maydoni yonida) va uchida ~29 m (tunnel yonida), har tomonda 2 villa.
- **Monorels** endi ark ortidan boshlanadi — ko'prikda ustun yo'q, ark yozuvi ochiq.
- `palma.lock` va 0053 yangilandi (hali saytga chiqmagan). Bosh reja o'zgarmadi.

### Saytga chiqarish — ruxsatingiz kerak
Rasmlarni ko'rib ruxsat bersangiz: zaxira → baza 0053 → server → sayt va jonli server → `e2e/prod.mjs` va `e2e/prod-palma.mjs`.

## 2026-12-03 — 38-qadam: lokal va server 1ga 1 (kod tayyor, serverga chiqmagan)

- **Git:** ish endi faqat `main` da. Lokal `main` origin/main ga tenglashtirildi, 26-xarita'dagi 4 commit (37b) `main` ga o'tdi (tez oldinga surish, tarix o'zgarmadi). Eski branchlar o'chirilmadi. Push qilinmadi.
- **Versiya:** sayt va admin burchagida `v-<commit>` (saytda faqat admin ko'radi, lokalda doim), `/version.json`; Worker `GET /version`. Lokalda commit qilinmagan kod bo'lsa `+`.
- **`npm run farq`:** lokal va serverdagi versiyalar, serverga chiqmagan commitlar, qo'llanmagan migratsiyalar, yetishmagan o'zgaruvchilar (faqat nomlari). Hozir: 37b'ning 4 commiti va 0053 migratsiyasi serverda yo'q (kutilgan), Worker'da `/version` hali yo'q.
- **`npm run chiqar`:** tekshiruvlar (typecheck, test, build, migratsiya faqat qo'shuvchi, `demo_` yo'q, "Serverdek" e2e) → zaxira → baza → Worker → `main` push → haqiqiy saytni tekshirish. Xato bo'lsa sayt/admin va Worker avtomatik orqaga qaytadi va botga "⚠️". Muvaffaqiyatda botga "✅ Serverga chiqdi". **Ishga tushirilmadi**: faqat egasi "chiqar" desa.
- **Soxta aholi (faqat lokal):** ~300 uy, 60 ta `demo_` egasi, 1–5 level, bezaklar, 24 premium uy, 3 auksion g'olibi, ~20 Palma egasi.
- **Rejim tugmasi (admin burchagida, faqat lokal):**
  - "Hammasi ochiq": to'lovsiz, Palma villalari ochiq, saytda "Admin" tugmasi.
  - "Serverdek": serverdagi sozlama, narx va katalog nusxasi. Foydalanuvchi, to'lov, uylar va karta kabi maxfiy sozlamalar ko'chirilmaydi.
- **Sinov:** 9 ta yangi test (`server/test/lokal38.test.ts`), `e2e/serverdek.mjs` — hammasi o'tdi; jami testlar o'tdi.
- **Rasmlar:** `docs/chat/lokal-38/` — versiya, ikkala rejim (admin va sayt), soxta aholi kun/tun, `npm run farq`, bot xabari namunasi. Serverdagi versiya raqami rasmi birinchi chiqarishdan keyin olinadi: serverda hali `version.json` va `/version` yo'q.
- **Cheklov:** Palma villalari bazada sotilmaydi, shuning uchun "Hammasi ochiq" rejimida villa paneli ochiq ko'rinadi va soxta egasi chiqadi. Orolda uy modellari yo'q (hali chizilmagan).
