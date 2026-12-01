# 31-qadam — 7 ta premium bezak (Stars) (2026-12-01)

> **Egasi tasdiqladi.** Namunalar: `docs/chat/premium-bezak/*-kun.png`, `*-tun.png`. Blender: `blender/uslub-v2.blend` → sahna **"Premium bezaklar"**, kolleksiyalar `B1_vertolyot` … `B7_mushak` (har biri 12×12 m maydon markazida; `*_maysa` eksport qilinmaydi). Geometriya kodi — `premium_lib` matni.
> Saytga chiqarishdan oldin **egasidan so'ra**. Bosh reja qulfiga tegilmaydi.

## Narxlar (egasi: 60 ⭐ dan kam emas, 120 ⭐ dan ko'p emas)
| id | Nomi (uz / ru) | Narx |
|---|---|---|
| `pb_vertolyot` | Vertolyot va maydoncha / Вертолёт с площадкой | **120 ⭐** |
| `pb_kino` | Ochiq havodagi kinoteatr / Кинотеатр под открытым небом | **110 ⭐** |
| `pb_raqs` | Raqs maydonchasi va DJ / Танцпол с диджеем | **100 ⭐** |
| `pb_shar` | Havo shari / Воздушный шар | **90 ⭐** |
| `pb_neon` | Neon nik yozuvi / Неоновая вывеска с ником | **80 ⭐** |
| `pb_mushak` | Mushakbozlik / Фейерверк | **70 ⭐** |
| `pb_prozhektor` | Prozhektorlar / Прожекторы | **60 ⭐** |
- Mavjud premium katalog tizimida (`decor_catalog.is_premium`, Stars narxi `uzs`/`starsRate` orqali yoki to'g'ridan-to'g'ri `stars` maydoni — qaysi biri mavjud bo'lsa, narx ⭐ da aniq chiqishi shart). Adminda o'zgartiriladi.
- Pulga olingan — level cheklovi yo'q (mavjud qoida). Tanga bilan sotilmaydi.
- **Premium uylar narxi o'zgarmaydi** (30-qadam: villa 150, shale 150, saroy 100).

## Joylash qoidalari
- Hovlining **katta nuqtasiga** (hovli slot) qo'yiladi; neon nik — **tomga** (yangi `roof` turi: uy tomiga moslashadi, 1–5-level va premium uylarda; panel matni — egasining Instagram niki, avtomatik).
- Vertolyot maydonchasi va kinoteatr 10×10 m ga sig'adi — sig'maydigan uchastkada (kichik hovli) "Bu bezak uchun joy yetmaydi" xabari.
- Bir uyga har biridan bitta.

## Harakat va yorug'lik (kodda, yengil)
- Vertolyot: asosiy va dum parraklari aylanadi; maydoncha chiroqlari tunda miltillaydi.
- Havo shari: sekin tebranadi (±0,3 m, 6 s), olov miltillaydi.
- Neon: tunda yonadi, har 4 s da yurak "urib" qo'yadi.
- Prozhektorlar: nurlar tunda sekin aylanadi (kunduzi nur ko'rinmaydi).
- Kinoteatr: tunda ekranda yumshoq rang almashuvi (video emas), chiroqlar qatori yonadi.
- Raqs maydonchasi: kataklar rangi navbat bilan almashadi, diskoshar aylanadi; avatar "Raqs" harakatini shu maydonchada qilsa — rang tezroq almashadi.
- **Mushakbozlik:** egasi uy oynasidagi "Mushak otish" tugmasini bossa (kuniga 1 marta) — uy ustida 5 s salyut; atrofdagi o'yinchilarga ham ko'rinadi (jonli server orqali qisqa xabar). Boshqa vaqtda faqat quti turadi.
- Kuchsiz telefonda harakatlar o'chadi, poligonlar har biri ≤ 5-level uy hovlisidagi lyuks bezak ×1,5.

## Do'kon va boshqalar
- Do'kon → Premium tabida yangi **"Obro‘"** va **"Do‘stlar bilan"** guruhlari, kartada kun rasmi (`render_icons.py`) va "Tunda" ko'rinishi uchun ikkinchi rasm (karta ustida o'tkazish).
- "Sinab ko‘rish" — o'z hovlisida oldindan ko'rish (mavjud funksiya).
- Instagram uchun kadrlar: har bezak kunduzi va tunda → `docs/insta/kadrlar/pbezak-*.jpg`.

## Yakun
Testlar (narx 60–120 oralig'ida, joy yetmasligi, kuniga 1 mushak, neon matni = nik) → tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT → commit `feat: 31-qadam — 7 ta premium bezak (vertolyot, kino, raqs, shar, neon, mushak, prozhektor)`. Saytga chiqarish — egasidan so'rab.
