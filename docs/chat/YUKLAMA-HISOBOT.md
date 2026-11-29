# Yuklama hisoboti (13-qadam, C) — 2026-11-26

## Nima qilindi (ochilishdan oldin minimal)
1. **Snapshot** (`server/src/snapshot.ts`): `GET /snap/city|boot|catalog|sets`:
   - Worker bazadan daqiqasiga ko'pi bilan **1 marta** o'qiydi (Cloudflare Cache API, har ma'lumot markazida).
   - Sayt shundan oladi; ma'lumot o'zgarmasa **304** qaytadi va qayta yuborilmaydi.
   - Server javob bermasa, sayt to'g'ridan-to'g'ri bazaga o'tadi.
   - Natija: **Supabase'ga yuk odamlar soniga bog'liq emas.**
   - Aniqlik (tekshiruvdan): `*.workers.dev` manzilida Cloudflare Cache API ishlamaydi, shuning uchun hozir kesh har Worker nusxasining (isolate) xotirasida turadi. Bazaga so'rovlar soni "1 / daqiqa × Worker nusxalari soni" bo'ladi — baribir odamlar soniga bog'liq emas. O'z domeni ulansa, Cache API ham ishlaydi.
2. **Yangilash oralig'i:** uylar 2 daqiqada, umumiy sozlamalar 5 daqiqada bir (oldin ikkalasi ham har daqiqada).
3. **`my_ping`** (kunlik faollik): oldin har 45 soniyada edi, endi kuniga har tuman uchun **1 marta**.
4. **Chat** xonalarga bo'lingan: 0 — umumiy, 1–12 — mahalla (`server/src/realtime/chat.ts`) — tekshirildi.

## Sinov: `node e2e/load.mjs 500 300` (lokal kompyuter, o'z vaqtinchalik serveri)
500 ta virtual foydalanuvchi, 5 daqiqa. Har biri:
- jonli serverga ulanadi va soniyasiga 8 marta harakat yuboradi (sayt kabi);
- har daqiqada `/snap/city` va `/snap/boot` ni ETag bilan so'raydi.

| Ko'rsatkich | Natija |
|---|---|
| Ulangan (oxirida) | **500 / 500**, ulanish xatosi 0, uzilish 0 |
| Harakat yuborildi | 1 137 533 (≈ 3 800 / soniya) |
| Boshqalarning harakati qabul qilindi | 1 128 986 (har kishiga ≈ 7,5 / soniya) |
| Snapshot so'rovi | 4 756 ta, shundan **4 754 tasi 304** (ma'lumot qayta yuborilmadi), xato 0 |
| Snapshot javob vaqti | p50 2 ms · p95 19 ms · p99 24 ms |

Eslatma: bu lokal kompyuterda. Render bepul serveri (0,1 CPU, 512 MB) ancha kuchsiz — haqiqiy chegara pastroq bo'ladi.

## Bepul tariflar bilan taqqoslash (taxmin)
| Xizmat | Bepul chegara | Bizdagi sarf | Qancha yetadi |
|---|---|---|---|
| **Cloudflare Workers** | 100 000 so'rov / kun | 1 faol kishi-soat ≈ 30 (uylar) + 12 (sozlamalar) + ~5 (bot, kirish, xato) ≈ **47 so'rov** | ≈ **2 100 kishi-soat / kun** (masalan, 6 000 kishi × 20 daqiqa). Bundan oshsa, sayt `/snap` o'rniga to'g'ridan-to'g'ri bazaga o'tadi (ishlayveradi, lekin Supabase yuki oshadi) |
| **Supabase** (bepul) | 500 MB baza; 5 GB chiqish trafigi / oy | Snapshot tufayli ommaviy o'qish ≈ 4 so'rov/daqiqa × ma'lumot markazlari soni; shaxsiy so'rovlar (kirish, xarid, bezash) — harakat bo'lganda | Baza hajmi `/stat` da ko'rinadi (MB va %); 80% ga yetsa — pullik tarif ($25/oy) yoki eski jurnallarni tozalash |
| **Render** (bepul web servis) | 750 soat/oy (bitta servis 24/7 = 744 ✓), 512 MB RAM, 0,1 CPU, **100 GB chiqish / oy** | Har kishiga ~8 "snap" xabari / soniya (yaqindagi o'yinchilar). 50 ta bir vaqtda o'ynasa ≈ 1–2 GB / soat | **Asosiy cheklov — trafik:** o'rtacha 30–50 kishi bir vaqtda bo'lsa oyiga yetadi. Ko'p bo'lsa: Render Starter ($7/oy) yoki tikni 8 → 4 / soniya ga tushirish (admin sozlamasi emas, kod — keyin) |
| **Cloudflare Pages** | statik fayllar — cheklovsiz | sayt fayllari | ✓ |

## Xulosa
- Ochilish uchun yetarli: bir vaqtda **yuzlab** kishini lokal sinovda xatosiz ko'tardi. Baza yuki odamlar soniga bog'liq emas.
- Ochilishdan keyin kuzatish kerak (`/stat`, Render panelidagi Bandwidth, Cloudflare'dagi Workers so'rovlari):
  - Workers kunlik so'rovlari 80% dan oshsa, Workers Paid ($5/oy, 10 mln so'rov).
  - Render trafigi 70 GB/oy dan oshsa, Render Starter yoki tikni kamaytirish.
- Bu qarorlar egasiniki (SAVOLLAR.md, 13-qadam bo'limi).

---

# Yuklama hisoboti (20-qadam D, 7-qadam to'liq) — 2026-11-30

## 13-qadamdan keyin nima qolgan edi va nima qilindi
| Qism | 13-qadamda | 20-qadamda |
|---|---|---|
| Uylar, sozlamalar, katalog | snapshot, ETag/304 | + uylar **faqat o'zgarganlar** (`?since=`), hamma bir vaqtda so'ramasin — **±10 s** siljish |
| Salyut (bosh ekrandagi yozuv) | **har odam har 5 daqiqada bazaga** (`api_salute`) | snapshotdan (`/snap/salute`) |
| Kunlik faollik | har odam kuniga har tuman uchun `my_ping` | **jonli server 3 daqiqada bitta to'plam** (`svc_presence`); server bo'lmasa — eski yo'l |
| Chat | xabar **hammaga** yuborilib, sayt o'zi ajratardi | socket.io **xonalari**: umumiy + o'z mahallasi (moderator — hammasi) |
| Yaqindagi o'yinchilar | har tikda hamma bilan hamma solishtiriladi (N²) | **panjara** (qo'shni kataklar); mashinada radius 220 m; 70 m dan uzoqdagilar 4 Hz |
| Navbatlar (bot xabarlari, video, zaxira) | cron'da bo'laklab | o'zgarmadi (allaqachon to'g'ri) |

## Sinov: `node e2e/load.mjs 1000 600 eski|yangi 100` (lokal kompyuter)
1 000 virtual foydalanuvchi, 10 daqiqa, 1 daqiqada asta-sekin ulanadi. Har biri saytdagidek: 8 marta/soniya harakat, ochilishda umumiy ma'lumot, har 2 daqiqada uylar (har 3-sida sozlamalar), har 5 daqiqada salyut; kirganlar — profil va o'z uylari, ba'zilari chatga yozadi. Snapshot keshi yoqilgan (60 s, ishlab chiqarishdagidek). "Supabase" — emulyatorga kelgan har so'rov sanaldi.

| Ko'rsatkich | Oldin (eski) | Keyin (yangi) |
|---|---|---|
| **Supabase so'rovlari, 10 daqiqada** | 2 273 | **252** |
| **Supabase so'rovlari, daqiqasiga** | 227 | **25** (≈ 9 baravar kam) |
| shundan salyut | 2 000 | 2 |
| shundan kunlik faollik | 30 (`my_ping`) | 3 (`svc_presence`, to'plam) |
| Ulangan (oxirida) / xato / uzilish | 1 000 / 0 / 0 | 1 000 / 0 / 0 |
| Snapshot so'rovlari (304 — o'zgarmagan) | 9 000 (5 000) | 11 094 (6 094) |
| Snapshot javobi p50 / p95 / p99 | 5 / 73 / 82 ms | 4 / 54 / 68 ms |
| Server protsessori (o'rtacha) | 72 % | **58 %** |
| Server xotirasi | 576 MB | **348 MB** |

Qolgan Supabase so'rovlari — odamlar soniga bog'liq bo'lmaganlar (snapshot yangilanishi daqiqasiga 1–2) va **haqiqiy harakatlar**: kirgan odamning ochilishdagi profili va o'z uylari, jonli serverga ulanishda kimligini tekshirish. Ya'ni maqsad bajarildi: **odamlar ko'paysa ham davriy so'rovlar deyarli o'smaydi**.

Eslatmalar:
- Sinovda 100 ta akkauntdan 30 tasi ochildi (sinov botining tezlik chegarasi). Bu ikkala o'lchovda bir xil, taqqoslashga ta'sir qilmaydi.
- Chat xonalari sinovda faqat umumiy chat bilan tekshirildi (45 xabar × 1 000 kishi — ikkalasida bir xil). Mahalla xabari endi faqat o'sha mahalladagilarga boradi — bu alohida testda (`server/test/realtime.test.ts`).
- Lokal kompyuter Render bepul serveridan (0,1 CPU, 512 MB) ancha kuchli. 1 000 kishida protsessor 58 % edi; Render'da bu taxminan 100–150 kishiga to'g'ri keladi. Ko'proq bo'lsa — Render Starter ($7/oy) yoki tikni 8 → 4 Hz ga tushirish (13-qadam xulosasi o'z kuchida).

## Bepul limitlarga nisbatan (yangilangan)
| Xizmat | Chegara | 1 000 kishi bir vaqtda, 1 soat |
|---|---|---|
| Supabase | 5 GB trafik/oy | ≈ 1 500 so'rov/soat (oldin ≈ 13 600) — trafik juda kichik |
| Cloudflare Workers | 100 000 so'rov/kun | ≈ 57 000 (README, "Yuklama qayerga tushadi") — kuniga ≈ 1 750 kishi-soat |
| Render | 100 GB trafik/oy | asosiy cheklov — harakat paketlari (uzoqdagilar endi 4 Hz, biroz kamaydi) |

## Holat
Kod tayyor, testlardan o'tgan, **ishlab chiqarishga chiqmagan** — egasining roziligi kerak (`20-yuklama` shoxchasi; tartib: baza → Worker → jonli server → sayt).
