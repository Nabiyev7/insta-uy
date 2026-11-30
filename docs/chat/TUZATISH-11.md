# 25-qadam — Tuzatish 11: haqiqiy saytdagi kamchiliklar (2026-11-30)

> Haqiqiy sayt (citylanduz.pages.dev) telefon o'lchamida, mehmon sifatida tekshirildi. Xato va konsol xatolari yo'q; quyidagilar — ko'rinish va matn kamchiliklari.
> **Egasi ruxsati (2026-11-30, chatda): "barcha xatoliklarni to'g'rla"** — tuzatib, testlardan o'tgach **saytga chiqarish mumkin** (24-qadamdagi tartibda: zaxira → baza → Worker → sayt → jonli server; har bosqichdan keyin tekshiruv).

## 1. Bosh ekrandagi hisoblagich: "Bugun 0 kishi uy oldi · jami 2"
Yangi odamga shahar bo'sh ko'rinadi.
- `jami` < `lively_min_total` (sozlama, sukut **50**, adminda o'zgartiriladi) bo'lsa — hisob ko'rsatilmaydi. O'rniga asoschi joylari: **"Asoschi joylari: {qoldi} ta qoldi · +{founder} tanga"** (birinchi 100 kishi bonusi hali bo'lsa). Joylar tugagan bo'lsa — "Birinchilardan bo‘ling!".
- `jami` ≥ chegara: bugun 0 bo'lsa — faqat "Shaharda {m} ta uy"; aks holda hozirgidek.
- `logic/lively.ts` → `countLine` + test (har uch holat). Ruscha ham.

## 2. "Shahar ishlari" oynasi
- Raqamlar formatsiz: "0 / 50000". → hamma joyda bo'sh joy bilan: **"0 / 50 000"**. Saytda bitta yordamchi (`fmt`) bo'lsin va **hamma** raqamlar (tanga, loyiha, reyting, narx, Stars) shu orqali chiqsin; formatlanmagan 4+ xonali raqamni topadigan test qo'sh.
- "Saylov — hozir saylov yo'q" bo'limi saylov bo'lmasa **umuman ko'rsatilmaydi**.
- "Eng ko'p qo'shganlar" qatoridagi raqamlar ham formatlansin.

## 3. Reytingdan sinov/shaxsiy akkauntni chiqarish (egasi o'zi tanlaydi)
- Hashamatli tabida hozir faqat `@nabiyev_7`. Kodga nik yozilmaydi. O'rniga: `profiles.hide_rank boolean default false` + Admin → Foydalanuvchilar'da **"Reytingda ko'rsatmaslik"** belgisi (audit jurnaliga yoziladi).
- `api_rankings` (houses, popular, inviters) va "Siz" qatori `hide_rank` ni hisobga oladi (o'zi yashiringan bo'lsa — "Siz" qatori o'rniga "Siz reytingda ko'rsatilmaysiz").
- Test: `hide_rank` li uy hech bir ro'yxatda yo'q.

## 4. O'zbekcha tutuq belgisi aralash
Saytda bir joyda "Do'kon", "Sinab ko'rish", "Bio'dagi" (oddiy `'`), boshqa joyda "Sovg‘alar", "do‘st" (`‘`).
- Hamma o'zbekcha matnlarda (`app/i18n.ts`, `ui/legal.ts`, bot matnlari `server/src/botText.ts`, admin) yagona qoida: **o‘, g‘ → `‘` (U+2018)**; tutuq belgisi (bo'g'in ajratuvchi: "san’at", "ma’lum", "Bio’dagi") → **`’` (U+2019)**.
- Avtomatik almashtirish skripti + test: o'zbekcha satrlarda `o'`/`g'` (oddiy `'`) qolmasin. Kod ichidagi kalitlar, id va SQL'ga tegma — faqat ko'rinadigan matn.
- Instagram postlari (`docs/insta/matnlar.md`) ham shu qoidada (Montserrat'da `‘` bor — tekshir).

## 5. Mayda texnik
- Pastki menyu va o'ng tomondagi rejim tugmalarida (`Shahar/Piyoda/Mashina`, bildirishnoma) `aria-label` bor-yo'qligini tekshir; yo'q tugmalarga qo'sh (o'zbek/rus).
- Konsoldagi ogohlantirish: `THREE.Clock` eskirgan → `THREE.Timer` (xavfsiz bo'lsa; FPS o'zgarmasin).

## 6. Kirgan foydalanuvchi oynalari (mehmon sifatida tekshirib bo'lmadi)
- `DEMO=1` mahalliy saytda: Mening uyim, Bezash, Tanga, Uy oynasi (o'z va boshqa), Do'kon (kirgan holda), Reyting "Siz" qatori — 360×640 va 375×812 da skrinshot; `docs/chat/ui-namuna/` bilan solishtir, farqlarni tuzat.
- Ruscha tilda ham shu oynalar (matn kesilmasin).

## Yakun
1. Testlar (`npm test`, turlar, e2e) → tekshiruvchi.
2. Saytga chiqarish (yuqoridagi ruxsat bilan), keyin `e2e/prod-check.mjs` va haqiqiy saytda 1–2-bandlarni tekshir.
3. PLAN "Holat", ISHLAR `[x]`, HISOBOT, SAVOLLAR → commit `fix: 25-qadam — saytdagi kamchiliklar (hisoblagich, raqam formati, reyting yashirish, tutuq belgisi)`.
4. HISOBOT'da egasiga eslatma: admin'da kerakli akkauntga (masalan `@nabiyev_7`, agar sinov akkaunti bo'lsa) "Reytingda ko'rsatmaslik" belgisini qanday qo'yish.
