# CityLand UZ

Instagram obunachilari uchun ichida yurish mumkin bo'lgan 3D shahar. Qoidalar va reja: [PLAN.md](PLAN.md).

## Tez boshlash

Kerak: Node 24+, Google Chrome (video va e2e uchun). Docker ham, Supabase akkaunti ham shart emas.

```bash
npm install
npm run dev            # API 8787 · sayt http://localhost:5173 · admin http://localhost:5174
npm run dev -- --host  # telefondan (bir xil Wi-Fi) sinash uchun
```

Lokal admin: `admin` / `admin12345`. Baza `.dev-data/` da saqlanadi (o'chirsangiz noldan boshlanadi; shahar bo'sh ochiladi; sinov uchun demo aholi: `DEMO=1`).
Lokal muhitda haqiqiy Postgres (PGlite) ishlaydi va aynan `supabase/migrations/` qo'llanadi.

**Yangi kod tortilgandan keyin `npm run dev` ni qayta ishga tushiring** — yangi migratsiyalar faqat ishga tushganda qo'llanadi (aks holda eski baza bilan ba'zi oynalar bo'sh chiqadi).
Serverni to'xtatishda terminalda **Ctrl + C** bosing (jarayonni majburan o'ldirmang — `.dev-data/` bazasi buzilishi mumkin; buzilsa, papkani boshqa nomga o'tkazing, yangisi noldan yaratiladi).

## Buyruqlar

| Buyruq | Vazifa |
|---|---|
| `npm test` / `npm run coverage` | Birlik va integratsiya sinovlari |
| `npm run e2e` | Haqiqiy Chrome'da to'liq ssenariy (o'z portlari va bazasi bilan) |
| `npm run typecheck` · `npm run build` | Turlar · ishlab chiqarish yig'ilishi |
| `npm run masterplan` | Bosh reja qulfini (xesh) tekshirish |
| `npm run seed` | Bosh reja → `0010_masterplan_v3.sql` |
| `npm run models` · `npm run textures` | Blender modellari · teksturalar (koddan, deyarli tekis ranglar) |
| `npm run showcase` | Uylar, bezaklar va xaritani Blender'da ko'rish (`blender/shahar.blend`) |
| `npm run video` | Admin paneldagi video navbatini render qilish |
| `npm run carousel` · `npm run og` | Haftalik gazeta rasmlari · ijtimoiy tarmoq rasmi |
| `node e2e/perf.mjs 6` · `node e2e/load.mjs 1000` | FPS o'lchovi · yuklama sinovi (dev server yoniq bo'lsin) |
| `npm run farq` | Lokal va server farqi: commitlar, qo'llanmagan migratsiyalar, sayt/admin/Worker versiyasi, yetishmagan o'zgaruvchilar (38-qadam) |
| `npm run chiqar` | Serverga chiqarish — **faqat egasi "chiqar" desa** (`--quruq` — faqat tekshiruv, `--namuna` — bot xabari namunasi) |

`npm run video` uchun `SUPABASE_SERVICE_KEY` kerak (lokalda `npm run dev` chiqargan `SERVICE=` qiymati). Ixtiyoriy: `ELEVENLABS_KEY`, `ELEVENLABS_VOICE`.

## Tuzilish

```
apps/web      3D sayt: logic/ (sof hisob, testlangan) · world/ (Three.js) · ui/ (React) · app/ (holat, tarmoq)
apps/admin    Admin panel
packages/shared  Bosh reja (data/masterplan.json — QULFLANGAN), qoidalar, katalog, so'z filtri
server/src    Cloudflare Worker: kirish, Telegram bot, to'lov, cron · realtime/ — ko'p o'yinchi (Node)
server/dev    Faqat lokal: PGlite + Supabase emulyatori
supabase      Migratsiyalar va ularning sinovlari
video         Reels render (Playwright + ffmpeg), karusel
blender       Model generatori (Python) va eksport
```

Asosiy qarorlar:

- **Bosh reja qulfi**: `masterplan.json` xeshi testda, bazada esa trigger bilan himoyalangan.
- **Baza**: jadvallar yopiq (RLS), faqat RPC. Nom = ruxsat: `api_*` hammaga, `my_*` kirganga, `admin_*` rolga, `svc_*` faqat serverga.
- **3D**: bitta material + 16 qatlamli kichik tekstura massivi (tekis ranglar) + instancing; AO Blender'da vertex rangga bake qilingan.
- **Kirish**: login Supabase Auth'da ichki email'ga aylanadi; Telegram orqali kirish — bir martalik token + botda tasdiq tugmasi.
- **To'lov**: `PaymentProvider` interfeysi — `card` (noyob summa), `payme`, `click`. Boshlang'ich holatda **o'chiq** (`payments_enabled=false`).

## Internetga chiqarish (bepul tariflar)

1. **Supabase**: yangi loyiha → `npx supabase link` → `npx supabase db push`. Authentication → Sign ups: **o'chiring** (ro'yxat faqat Worker orqali).
2. **Worker**: `cd server && npx wrangler deploy`; maxfiylar `npx wrangler secret put …` ([ro'yxat](server/.env.example)).
   Ro'yxat va kirish **faqat Telegram bot** orqali: bot nik so'raydi va bir martalik kirish havolasini yuboradi (parol yo'q).
3. **Telegram**: BotFather'da bot → `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<WORKER>/telegram/webhook&secret_token=<SIR>`.
4. **Sayt/admin**: Cloudflare Pages. Build: `npm run build -w @shahar/web` → `apps/web/dist`; `npm run build -w @shahar/admin` → `apps/admin/dist`.
   O'zgaruvchilar: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` (Worker), `VITE_REALTIME_URL`, `VITE_SITE_URL` (admin), ixtiyoriy `VITE_SENTRY_DSN`, `VITE_PAYME_MERCHANT`, `VITE_CLICK_MERCHANT`, `VITE_CLICK_SERVICE`.
5. **Ko'p o'yinchi**: istalgan bepul Node xost → `node server/src/realtime/main.ts`. Bo'lmasa sayt yakka rejimda ishlayveradi.
6. **Birinchi admin**: serverga `ADMIN_TELEGRAM_ID` (o'zingizning Telegram ID) yozing va botga /start yuboring — shu Telegram birinchi kirishdayoq avtomatik admin bo'ladi (SQL kerak emas). Admin panelga — botga `/admin`. Lokalda (`npm run dev`) kirish oynasida "Admin sifatida kirish (lokal)" tugmasi bor.
7. Admin → Sozlamalar: `telegram_bot` (bot nomi, @ siz); keyin Tumanlar.

## Ishlab chiqarishdagi holat (2026-11-26)

| Qism | Manzil | Bepul tarif |
|---|---|---|
| Sayt / admin | `citylanduz.pages.dev`, `citylanduz-admin.pages.dev` (GitHub `main` → avtomatik) | Pages — cheklovsiz statik |
| API (Worker) | `citylanduz-api.wallpaper-2ac50803.workers.dev` | 100 000 so'rov/kun |
| Baza | Supabase `citylanduz` (Frankfurt) | 500 MB, 5 GB trafik/oy |
| Jonli server | Render `citylanduz-realtime` (`render.yaml`, avtomatik) | 750 soat/oy, 100 GB trafik/oy |

**Render bepul soatlari:** bitta servis 24/7 = 31 × 24 = **744 soat < 750** — yetadi (ikkinchi bepul servis qo'shilsa yetmaydi). Bepul servis 15 daqiqa so'rovsiz qolsa uxlaydi; Worker cron har **10 daqiqada** uni tekshiradi (`server/src/health.ts`), shuning uchun uxlamaydi. Ishlamay qolsa — egasiga botda "⚠️" (soatiga ko'pi bilan 1 ta).
Yuklama va limitlar hisobi: `docs/chat/YUKLAMA-HISOBOT.md`. Ochilish ro'yxati: `docs/chat/OCHILISH-ROYXAT.md`.

### Yuklama qayerga tushadi (7- va 20-qadam)

| Ma'lumot | Qayerdan | Supabase'ga |
|---|---|---|
| Bosh reja, modellar, rasmlar | Cloudflare Pages (CDN) | yo'q |
| Uylar, sozlamalar, katalog, to'plamlar, salyut | Worker snapshot `GET /snap/<nom>` — bazadan daqiqasiga ko'pi bilan 1 marta (har Worker nusxasida); ETag/304; uylar `?since=<etag>` bilan faqat o'zgarganlar | odamlar soniga bog'liq emas |
| Joylashuv, chat, onlayn ro'yxat | Jonli server (Render): 8 Hz, faqat yaqindagilar (panjara bilan, mashinada 220 m), uzoqdagilar 4 Hz; chat xonalari (`ch:0` umumiy, `ch:N` mahalla) | yo'q |
| Kunlik faollik (`daily_active`, `last_seen`) | Jonli server har 3 daqiqada bitta to'plam (`svc_presence`); server yo'q bo'lsa sayt kuniga bir marta `my_ping` | daqiqasiga ≈ 0,3 |
| Yozish (uy olish, bezak, tanga) | Supabase RPC | faqat haqiqiy harakatlar |

**Snapshot nega Cache API + xotira (KV/R2 emas):** KV bepul tarifda kuniga 1 000 ta yozish va "oxir-oqibat" yangilanish (60 s gacha kechikish) — har daqiqalik yangilash uchun yozish limiti yetmaydi; R2 ham yozishni sanaydi. Cache API va xotira bepul va cheksiz; `*.workers.dev` da Cache API ishlamagani uchun hozir har Worker nusxasi o'z xotirasida saqlaydi (bazaga daqiqasiga ≈ 1 so'rov × nusxalar soni).

**Cloudflare Workers bepul limiti (100 000 so'rov/kun):** 1 kishi bir soat saytda ≈ 30 (uylar, ±10 s siljish bilan har 2 daqiqada) + 10 (sozlamalar) + 12 (salyut) + ~5 (kirish, bot) ≈ **57 so'rov/soat**. 1 000 kishi bir vaqtda 1 soat = 57 000; kuniga ≈ **1 750 kishi-soat** sig'adi. 80 % ga yaqinlashsa: Workers Paid ($5/oy) yoki uylar oralig'ini 3 daqiqaga cho'zish (`REFRESH_MS`, `apps/web/src/app/start.ts`).

**Jonli serverni bo'lish (kelajak uchun, hozir shart emas):** o'yinchi holati `Room` da, tarmoqqa bog'liq emas; tumanlar bo'yicha bir nechta jarayonga bo'lish uchun — har jarayon o'z tumanlar to'plamini oladi, socket.io `@socket.io/redis-adapter` (yoki Postgres adapteri) bilan chat xonalari jarayonlar orasida ulanadi, sayt `VITE_REALTIME_URL` o'rniga tuman → manzil jadvalidan ulanadi. Faollik to'plami (`svc_presence`) har jarayondan alohida yoziladi — takror yozuv zarar qilmaydi (`on conflict do nothing`).

## Ochilishdan oldin

- Haqiqiy Redmi A telefonda sinash (kompyuterdagi o'lchov GPU'ni ko'rsatmaydi).
- `server/dev` va `demo_*` niklar ishlab chiqarishga tushmaydi — tekshiring.
- Qoidalar/maxfiylik matnini ([legal.ts](apps/web/src/ui/legal.ts)) huquqshunos ko'rsin; to'lov yoqishdan oldin soliq masalasi.
- To'lov provayderlarini sinov muhitida (Payme/Click sandbox) tekshirish.

## Zaxiradan tiklash

Har kuni 22:10 UTC (Toshkent 03:10) zaxira ikki joyga yoziladi: Supabase Storage `backups/<sana>.json` va egasining Telegramiga `cityland-<sana>.json.gz` (45 MB dan katta bo'lsa `.part1`, `.part2` …).

**Bir buyruq:** `npm run restore -- cityland-<sana>.json.gz` → yonida `…json.tiklash.sql` paydo bo'ladi. Uni Supabase → **SQL Editor** ga qo'yib **Run** bosing (bo'sh bazaga, `supabase db push` dan keyin; mavjud qatorlarga tegmaydi).
Bo'laklar bo'lsa avval birlashtiring: `cat cityland-<sana>.json.gz.part* > cityland-<sana>.json.gz`.

Diqqat: kirish akkauntlari (`auth.users`) bu zaxirada yo'q — ular Supabase'ning o'z zaxirasidan (pullik tarif) tiklanadi; aks holda profillar tiklanadi, lekin odamlar botda `/start` bilan qayta kiradi. Avval sinov bazasida sinab ko'ring.

## Shahar manzarasi (Blender, 26-qadam)

Admin paneldagi "Xarita" muharriri olib tashlandi. Daraxt, haykal, choyxona kabi manzara endi Blender'da joylashtiriladi:

1. `blender/shahar.blend` (yoki boshqa sahna) ichida `scenery` nomli kolleksiya yarating.
2. Unga obyektlarni qo'ying: **obyekt nomi = model id** (`tree_chinor`, `bench`, `special_statue`…; ro'yxat — `packages/shared/src/scenery.ts` → `SCENERY_MODELS`). Joy, Z atrofidagi burilish va o'lcham (0.3–4) olinadi.
3. Eksport: `blender blender/shahar.blend -b -P blender/scripts/scenery_export.py` → `packages/shared/data/scenery.json`.
4. Eksport o'zi tekshiradi (`node packages/shared/scripts/check-scenery.ts`): obyekt uchastka, yo'l yoki markaziy bino ustiga tushsa yoki model noma'lum bo'lsa — fayl o'zgarmaydi, xato chiqadi.
5. `npm test` (`packages/shared/test/scenery.test.ts`) → commit → sayt yangi manzarani chizadi.

## Dizaynli premium uylar (30-qadam)

Kottejlar (42-qadamdan nomi): zamonaviy kottej, tog' kotteji va ichki hovlili kottej — tayyor uy va hovli, faqat Telegram Stars bilan, faqat villa uchastkasiga (30×42).

- **Manba:** `blender/uslub-v2.blend` → sahna "Premium uylar", kolleksiyalar `P1_villa`, `P2_shale`, `P3_saroy` (gitda yo'q — zaxira qiling).
- **Modellar:** `npm run models` → `blender/scripts/kit_premium.py` kit uslubiga o'tkazadi (qirra yumaloqlashsiz, kit materiallari; maysa, g'isht devor, trotuar, yo'l kirmaydi) → alohida `apps/web/public/assets/premium-kit.glb` (sayt faqat shunday uy bo'lsa yoki ko'rilsa yuklaydi) va `packages/shared/data/premium.json` (balandlik, uy qutisi, harakatli qismlar). Uchburchak chegarasi: uy ≤ 6000, uzoq shakli ≤ 700.
- **Kartalar rasmi:** `npm run models:premium-icons` → `apps/web/public/assets/premium/<id>.webp`.
- **Narx va yoqish:** admin → "Premium" (umumiy bayroq `premium_designs_enabled` sukutda o'chiq; har dizayn: sotuvda, narx ⭐, cheklov, bonus tanga, chegirma). Bot kodi: `hd_<uchastka>_<villa|shale|saroy>`.
- **Sinov:** `node e2e/premium.mjs` (xarid oqimi + telefon skrinshotlari `docs/chat/premium-yangi/sayt-*.png`), `node e2e/perf-premium.mjs` (dev server kerak).

## Premium bezaklar (31-qadam)

7 ta bezak faqat Telegram Stars bilan (30–60 ⭐, 49-qadamdan): vertolyot va maydoncha, ochiq havodagi kinoteatr, raqs maydonchasi va DJ, havo shari, neon nik yozuvi, mushakbozlik, prozhektorlar.

- **Manba:** `blender/uslub-v2.blend` → sahna "Premium bezaklar", kolleksiyalar `B1_vertolyot` … `B7_mushak` (12×12 m maydon markazida).
- **Modellar:** `npm run models` → `blender/scripts/kit_pdecor.py` → `premium-kit.glb` ga qo'shiladi (sayt faqat shunday bezak bo'lsa yuklaydi) va `packages/shared/data/premium-decor.json` (o'lcham, harakatli qismlar). Chegara: doimiy qism + harakatlar ≤ 1350 uchburchak (lyuks × 1,5), salyut alohida.
- **Rasmlar:** `npm run models:premium-icons` → `apps/web/public/assets/premium/pb_<nom>.webp` va `-tun.webp` (do'kon kartasida ustiga kelganda — tungi ko'rinish).
- **Joylash:** hovlining katta nuqtasi (old hovli, chapda), neon — tomga (1-leveldan; dizaynli uyda ham). Vertolyot va kino kichik hovliga (24×34) sig'maydi — `no_room`.
- **Harakatlar:** `apps/web/src/logic/pdecorFx.ts` (parrak, shar, neon yurak, nur va kino ekrani tunda, raqs kataklari — kimdir raqsga tushsa tezroq). Kuchsiz telefonda harakatsiz. Neon matni — egasining Instagram niki (`world/NeonSigns.tsx`).
- **Mushakbozlik:** uy oynasida "Mushak otish" — kuniga 1 marta (`my_fireworks`), 5 s salyut; jonli server bazadan tekshirib (`svc_fireworks_recent`) atrofdagilarga yuboradi.
- **Narx:** katalogda `price_uzs` = ⭐ × `premium.starsRate` (200), admin → Katalog'da o'zgartiriladi. Baza: `0050_premium_bezak.sql`.
- **Sinov:** `node e2e/premium-bezak.mjs` (do'kon, botda xarid, joy yetmasligi, har bezak kunduzi/tunda, mushak; skrinshotlar `docs/chat/premium-yangi/sayt-pb-*.jpg`), Instagram kadrlari `npm run insta` → `docs/insta/kadrlar/pbezak-*.jpg`.

## Binolar auksioni (36-qadam)

Shahardagi tayyor binolar (jamoat binolari, mahalla markazlari, do'konlar) — har biri bitta egaga, abadiy. Baza: `0051_auksion.sql`.

- **Jarayon:** admin binoni sotuvga qo'yadi → foydalanuvchilar (Telegram + uyi bor) saytda yoki botda "Sotib olmoqchiman" → N ta so'rov (`settings.auction.requests`, 15) → adminga bot xabari → admin narx kiritadi (admin → Auksion yoki botda `/auksion <bino> <⭐> [soat]`) → 1 kunlik auksion.
- **Stavka** faqat botda, Telegram Stars bilan oldindan (`bid:<auksion>:<⭐>` → hisob-faktura). To'lov oldidan (`pre_checkout`) va to'lovdan keyin stavka qayta tekshiriladi; oshirib yuborilgan yoki kech qolgan stavka avtomatik qaytariladi (`svc_auction_refunds` → `refundStars`).
- **Tugash:** oxirgi 5 daqiqada stavka — +5 daqiqa; 1 soat qolganda eslatma; cron (`svc_auction_tick`) g'olibni yozadi, kanalga post. G'olib saytda bino nomi va Instagram havolasini kiritadi; binoda oltin nik va "Egasi: @nik" lavhasi.
- **Sayt:** bino oynasi (`ui/LotPanel.tsx`), havola `?bino=M1_maktab`; bot: `/start lot_<bino>`. Sinov: `node e2e/auksion.mjs`.

## Lokal va server 1ga 1 (38-qadam)

- **Ish faqat `main` da.** O'zgarish avval lokalda (`npm run dev`) qilinadi va tekshiriladi, keyin `npm run chiqar` bilan serverga.
- **Versiya:** `v-<commit>` (lokalda commit qilinmagan kod bo'lsa `+`). Sayt va admin burchagida (saytda faqat admin ko'radi), `/version.json`; Worker `GET /version`. Bir xil — 1ga 1. Yig'ishda `packages/shared/scripts/versiya.ts`.
- **`npm run farq`** (`scripts/farq.mjs`) — hech narsa o'zgartirmaydi; maxfiy qiymatlar chiqmaydi, faqat nomlari.
- **`npm run chiqar`** (`scripts/chiqar.mjs`): main + toza kod → typecheck, test, build → qo'llanmagan migratsiyalar faqat qo'shuvchi (`drop table/column`, `rename`, tur o'zgarishi, `truncate` — to'xtaydi) va `demo_` yo'q → serverda `demo_`/`dev_` niklar yo'q → `e2e/serverdek.mjs` → zaxira (`.zaxira/` + Telegram) → `supabase db push` → `wrangler deploy --var VERSION:…` → `git push origin main` (sayt, admin, Render) → Pages kutiladi → versiyalar, `/health`, jonli server, `e2e/prod.mjs`, `e2e/prod-palma.mjs`. Chiqarishdan keyin xato — Worker `wrangler rollback`, sayt/admin Pages oldingi deployga, botga "⚠️"; muvaffaqiyat — botga "✅ Serverga chiqdi: v-…, o'zgarishlar: …". Kalitlar faqat `.env.render`, `.env.telegram`, `server/.dev.vars` va wrangler kirishidan olinadi.
- **Soxta aholi** (faqat lokal): `npm run dev` bir marta ~300 uy qo'shadi (`server/dev/aholi.ts`: 60 ta `demo_` egasi, 1–5 level, bezaklar, premium dizaynlar, 3 auksion g'olibi, ~20 Palma egasi — `.dev-data/aholi-palma.json`). Qayta yaratish: `AHOLI=yangi npm run dev`; o'chirish: `AHOLI=0`.
- **Lokal rejim** (admin burchagida, faqat lokal): **Hammasi ochiq** (standart — lokal admin egasi: to'lovsiz istalgan uy/bezak/premium, Palma villalari ochiq, saytda "Admin" kirish tugmasi) va **Serverdek** (serverdagi sozlama, narx, katalog, chegirma, tumanlar nusxasi — faqat o'qib olinadi; foydalanuvchi, to'lov, uylar va maxfiy sozlamalar ko'chirilmaydi; lokal admin oddiy foydalanuvchidek). Qaytganda lokal holat tiklanadi (`server/dev/rejim.ts`, `/dev/mode`).

## Palma orol (37-qadam)

Ko'l bo'yi o'rnida laguna va "PALMA OROL" (`docs/palma-orol/konsept/kolboyi2.py` bo'yicha). Geometriya va uchastkalar: `packages/shared/src/palma/`; baza: `0052_palma.sql`, `0053_palma_37b.sql` (37b: uchastkalar ro'yxati yangilandi).

- **Bosh reja:** `masterplan.json` o'zgarmaydi. Lagunadagi 195 ta eski villa — `palmaRemoved()` / `plots_removed` (egalik triggeri). Orol uchastkalari — `PALMA_PLOTS` (37b: 124 ta, `PO-Bxx-nn`; har yon bargda to'liq 1 qator — barg kesimi `SECTION`, har barg o'z villa tomoni bilan (`FROND_LAYOUT`), villalar suv ≥ 60 m joyda, suvdagi joylari boshqa quruqlikdan ≥ 20 m, suv yo'li o'rtasi 20 m bo'sh, `FROND_VILLAS` — `node packages/shared/scripts/palma-villas.ts` hisoblaydi; o'rta bargda 2 qator), har villaning pristan, yaxta va "Suvda" joyi — `PALMA_BERTHS` (saytda faqat pristan chiziladi). Qulf `packages/shared/data/palma.lock` (tekshirish: `node packages/shared/scripts/palma-lock.ts`). Saytda `applyPalma(plan)` lagunadagi uchastka va yo'llarni olib tashlaydi.
- **Sayt:** yer va suv — `world/palmaGround.ts`, narsalar va yorliqlar — `logic/palmaLayout.ts`, modellar — `palma-kit.glb` (`blender/scripts/kit_palma.py`, `node blender/build-models.mjs --palma`), orolga yaqinlashganda yuklanadi. Villalar yopiq: "Tez kunda" oynasi (`ui/PalmaPanel.tsx`), `settings.palma_villas_open` (sukut: o'chiq).
- **Sinov:** `node e2e/palma.mjs` (ko'prik → ark → bulvar → tunnel → barg → "Tez kunda"), rasmlar `node e2e/palma-kirish.mjs` va `node e2e/palma-37b.mjs` (barg yaqindan — yaxta joylari `__palmaBerths(true)`, faqat DEV), tezlik `node e2e/perf-palma.mjs [sifat]`, haqiqiy sayt `node e2e/prod-palma.mjs`.

## Instagram postlari
`npm run insta` — 9 ta ochilish posti (1080 × 1350) lokal demo shahardan, saytning Foto rejimi grafikasi bilan. Batafsil: [docs/insta/README.md](docs/insta/README.md).

## Foto rejimi namunalari
`node e2e/foto.mjs` (dev server `DEMO=1` bilan) — `docs/chat/ui-foto-*.png`, `foto-namuna-*.jpg` va kadr olish vaqti (CPU ×6 da ≤ 3 s).
