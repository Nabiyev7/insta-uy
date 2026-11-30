# 21-qadam — Instagram postlar: yangi dizayn (ARALASH: "xarita" + "Open House")

> Egasi tanlagan variant (2026-11-30). **Namunalar:** `docs/chat/insta-dizayn/aralash/` — `aralash-grid.png` (profil to'ri), `m_01..m_09.png` (har postning 1-slaydi), `m_cta.png` (oxirgi slayd). Eskiz kodi: `aralash-kod.py.txt` (Python+Playwright — **yo'nalish, nusxa emas**; haqiqiy kod `insta/shablon.mjs` da). `eski-variant/` — rad etilgan variantlar, **ishlatilmaydi**.
> 20-qadamdan keyin bajar. Sayt kodiga tegilmaydi — faqat `insta/`, `docs/insta/matnlar.md`, testlar.

## Ikki uslub

### A) "Xarita" uslubi (`uslub: xarita`)
Kechki osmon + shahar rasmi + yonib turgan oltin yo'llar va belgilar (ko'chmas mulk reklamasi uslubi).
- **Fon:** shahar kadri 1080×1350, pastga `shift` px suriladi (220–330; kadrda bor), ustidan: `filter: brightness(.62) saturate(.75) contrast(1.08)`. Tepadan "osmon" gradienti: `#1d4d77` → `#2a5d84` (22%) → shaffof (60%); pastdan yengil qorong'ilik.
- **Logo** (tepada markazda, top 78): oq chiziqli uy belgisi (SVG, 96px) + `cityland` (Montserrat 600, 82px, `letter-spacing:-3px`), ostida `U Z B E K I S T O N` (19px, keng oraliq).
- **Sarlavha** (top 240, markazda): Montserrat 800, 58px, KATTA HARF, 2 qator. Ostida 390px ingichka oltin chiziq (o'rtasi `#d9a35a`, chetlari shaffof). Izoh 27px, 400, ichida `**qalin**` bo'lishi mumkin.
- **Nur yo'llar (SVG):** har yo'l 3 qatlam — 14px `#ffb54a` blur 7 (shaffof .55) + 4px `#ffd79a` blur 2 + 2px `#fff6e4`. Egri chiziqlar (`C` bezier) asosiy belgidan chiqadi.
- **Asosiy belgi (pin):** tomchi shakl, oltin chegara + yonib turgan oq doira; tagida 2 ta ellips halqa. Ostida yozuv 30px 700 KATTA HARF ("SIZNING UYINGIZ", "SIZ", "BOSH MAYDON").
- **Kichik belgilar:** yer ustida kichik ellips halqa + oq vertikal chiziq + oq nuqta, tepasida 17px 600 KATTA HARF yozuv ("MARKAZ", "BASSEYN", "10 DO'ST +6 000").
- Belgilar va yozuvlar **y ≥ 600** da (sarlavhaga tegmasin).
- **Tekshiruvdan chiqqan qoidalar (namunalarda tuzatilgan):**
  - `U Z B E K I S T O N` qatori `cityland` so'zidan keng bo'lmasin (bir xil kenglik; namunada `letter-spacing` ≈ 8.6px).
  - Kichik belgi yozuvi **avtomatik** joylashsin: oq chiziq uchidan ~30px yuqorida (2 qatorli bo'lsa yana 24px yuqori) — chiziq yozuv ustidan o'tmasin. Yozuv 20px (17px telefonda o'qilmaydi).
  - Asosiy belgi yozuvi ("SIZNING UYINGIZ") ostida to'q shaffof plashka (`rgba(10,14,22,.62)`, ingichka oltin chegara), `white-space:nowrap` — nur yo'llar ustidan o'tsa ham o'qiladi, 2 qatorga bo'linmaydi.
  - Yozuvlar kadr chetidan chiqib ketmasin (markazi chetdan ≥120px).
  - Yozuvlar bir-birini va asosiy belgi plashkasini qoplamasin; kerak bo'lsa chiziq balandligi o'zgartiriladi.
  - 03-postda kadrning o'zidagi `@sening_niking` belgisi xira osmon ostida qolmasin (namunada `shift: 380`) — u shu postning asosiy "qahramoni".
- **Koordinatalar:** har post uchun `matnlar.md` da `pin: x,y` va `belgilar: x,y,balandlik,yozuv; …`, `yollar:` (SVG path) maydonlari — kadrga qarab qo'lda. Eskiz kodidagi koordinatalardan boshlash mumkin (o'sha kadrlar uchun to'g'ri).

### B) "Open House" uslubi (`uslub: open`)
- Tepada rasm (0–690px), `background-size:1080px auto`, `position:center 30%`, `filter: saturate(.8) contrast(1.06) brightness(.9)` + tepadan yengil ko'k gradient.
- Pastda to'q panel `#121826`.
- **Ulkan ingichka yozuv (2026-11-30 da o'zgardi — `INSTA-BIRGA.md` dagi "open uslubi tuzatildi" bo'limiga qara: yozuv to'liq panel ichida, rasm 0–600):** 2 qator, Montserrat **200**, 150px, `letter-spacing:38px`, KATTA HARF. 1 qatorda ≤6 harf (sig'masa letter-spacing kamaytirilsin).
- Oltin qator (top 965): 22px 600, `#e7c48c`, keng oraliq.
- Ikki qatorli izoh (top 1020): 38px 300, KATTA HARF.
- **Raqamlar qatori** (top 1195): 3 ta "raqam / so'z" (21px 600, keng oraliq).
- O'ng pastda: vertikal ingichka chiziq + uy belgisi + `CITYLAND / UZ`.

## Profil to'ri (har postning 1-slaydi)
Shaxmat tartibi — xarita va open almashib keladi:
| Post | Uslub | Kadr | Sarlavha |
|---|---|---|---|
| 01 | xarita | bosh-joy | Shahar ochildi. Joyingizni tanlang |
| 02 | open | qurilish | BEPUL / UY — "1 Havola · 2 Nik · 3 Uy" |
| 03 | xarita | nik-oltin | Uy ustida — sizning nik |
| 04 | open | level-5 | LEVEL / 1 — 5 — "1 Hovli · 5 Level · 2 Qavat" |
| 05 | xarita | bezakli | Hovlingizni bezang (Basseyn, Besedka, Mashina, Bog') |
| 06 | open | bezakli-tepa | TANGA / +500 — "+500 Do'st · 4 Bosqich · +40K Bonus" |
| 07 | xarita | tepa-oltin | Birinchi 100 kishi — markazga yaqin |
| 08 | open | mahalla-nik | DO'ST / QO'SHNI |
| 09 | xarita | tun-2 | Sovg'alar shkalasi (3/10/25/50 do'st belgilari) |

Ichki slaydlar: post mavzusiga qarab ikkala uslubdan; ketma-ket ikki slayd bir xil bo'lmasin. **Oxirgi slayd hamma postda** — xarita uslubi, `m_cta.png` kabi ("Uyingiz sizni kutmoqda", "Bio'dagi havola → @Citylanduz_bot").
Tanga raqamlari (500, 3/10/25/50, 2 000/6 000/15 000/40 000) referal sozlamalaridan olinsin, qo'lda yozilmasin.

## Shrift
Montserrat (`@fontsource/montserrat` yoki o'zgaruvchan `@fontsource-variable/montserrat`, latin + latin-ext; 200, 300, 400, 600, 700, 800). Golos Text postlarda endi ishlatilmaydi.

## Bajarish
1. `insta/shablon.mjs`: ikki uslub (`xarita`, `open`), logo SVG, nur yo'llar/pin/belgi SVG generatori; eski slayd turlari shu ikkisiga ko'chiriladi (`telefon` turi qoladi, ranglari shu tizimga moslanadi).
2. `docs/insta/matnlar.md` — har slaydga `uslub:`, kerak bo'lsa `shift:`, `pin:`, `belgilar:`, `yollar:`, `raqamlar:`. `insta/test/matnlar.test.ts` yangilansin.
3. `npm run insta` (DEMO=1) → postlar va `korinish.png`. Rasmlar gitga qo'shilmaydi (20-A).
4. Ko'zdan kechir: `korinish.png` namunadagi `aralash-grid.png` ga o'xshasin; belgilar va yozuvlar sarlavhaga tegmasin; nur yo'llar yo'l/uylar ustida mantiqli ketsin; 360px gacha kichraytirilganda sarlavha o'qilsin.
5. Tekshiruvchi → PLAN "Holat" → ISHLAR `[x]` → commit `feat: 21-qadam — Instagram postlar yangi dizayni (xarita + open)`.
