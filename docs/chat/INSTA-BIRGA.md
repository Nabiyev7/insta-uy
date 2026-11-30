# 27-qadam — Instagram: "Do'stlar bilan birga o'yna" — 3 ta yangi post (10, 11, 12)

> **Egasi (2026-11-30):** loyihaning asosiy narsasi — **do'stlar bilan ko'rishib, birga o'ynash**; odamlar buni bilishi kerak. Bu mavzu **yangi postlarda** beriladi (1–9-postlar o'zgarmaydi).
> Dizayn — 21-qadamdagi "aralash" tizim (`INSTA-DIZAYN.md`: xarita + open, Montserrat, oxirgi slayd chaqiriq). Namuna g'oyasi: `docs/chat/insta-dizayn/birga/namuna.png` (faqat g'oya — kadr va niklar haqiqiy bo'ladi).
> Sayt kodiga tegilmaydi (faqat `insta/`, `docs/insta/matnlar.md`, kadr olish skripti). Instagram'ga joylashni egasi o'zi qiladi.

## MUHIM: "open" uslubi tuzatildi (egasi, 2026-11-30)
Katta ingichka yozuv (BIRGA / O‘YNA kabi) **rasm ustiga chiqmasin** — to'liq to'q panel ichida turadi. Namuna: `docs/chat/insta-dizayn/birga/open-tuzatish-2.png` (o'ngdagisi — tasdiqlangan o'lcham).
- Rasm: 0–600px; panel 600px dan pastga.
- Katta yozuv (egasi: kichikroq): 1-qator top 660, 2-qator top 785; **104px**, `letter-spacing:22px`, weight 200 (sig'masa kamaytiriladi, lekin panel chegarasidan tepaga chiqmaydi).
- Oltin qator top 945, izoh top 1000, raqamlar qatori va logo — o'z joyida.
- Test/tekshiruv: yozuvning yuqori chegarasi (glif tepasi) panel chegarasidan ≥ 30px pastda.
- Namuna (tuzatilgan holat): `docs/chat/insta-dizayn/birga/open-tuzatish-3.png` (o'ngdagisi).
- **Tutuq belgisi katta yozuvda:** `letter-spacing` tufayli "O ‘ Y N A" bo'lib ajralib ketadi. `‘`/`’` belgisi uchun oraliq qo'llanmasin (alohida `span`, `letter-spacing:0`, chapdagi harfga yopishsin) — "O‘YNA", "DO‘ST", "QO‘SHNI" bir so'z bo'lib o'qilsin. 1–9-postlardagi shunday so'zlarga ham.
- **Kadrning tepasi:** rasm kesimida kesilgan nik yorlig'i (yarmi ko'rinadigan), `demo_…` niklar, UI qoldiqlari bo'lmasin; asosiy obyekt (odamlar/uy) rasm qismining o'rtasida.
- **Raqamlar qatori ma'noli bo'lsin** va oltin qatorni takrorlamasin (masalan "2 Rejim" — ma'nosiz). 10-post uchun: `Jonli Onlayn · {mahallalar soni} Mahalla · Bepul Uy` (mahalla soni bosh rejadan olinadi, qo'lda yozilmaydi).
- **Matn post mavzusiga mos:** 10-postda "mehmonga boring" emas (bu 12-post mavzusi) — "Do‘stlaringiz bilan yuring / Bir mahallada yashang".
- **Bu qoida 1–9-postlardagi open slaydlarga ham qo'llanadi** — 02, 04, 06, 08-postlar va ichki open slaydlar qayta yig'iladi (`INSTA-DIZAYN.md` dagi "Ulkan ingichka yozuv … birinchi qator rasm chegarasini kesib o'tadi" qoidasi bekor).

## Kadr aniqligi (egasi: "rasmdan hech narsa tushunib bo'lmayapti")
Uzoqdan olingan keng ko'cha, mayda odamchalar, xira/kichik ekran rasmini kattalashtirish — **taqiqlanadi**. Har kadr bir qarashda tushunilsin:
- Kamera **yaqin** (uy va hovli kadrning yarmidan ko'pini egallaydi), oltin soat, aniq (2× piksel zichlik, keyin kichraytirish).
- **Odamlar katta:** har avatar postda kamida ~150 px balandlikda, yuzi/kiyimi farqlanadi (har xil rangli kiyim), ustida nik yorlig'i o'qiladi (≥ 22 px).
- Bitta kadrda bitta g'oya: "3 do'st bitta hovlida" yoki "2 kishi ko'chada salomlashmoqda" — ortiqcha narsa yo'q.
- Namuna (faqat kadr aniqligi uchun, odamlarsiz): `docs/chat/insta-dizayn/birga/aniq-kadr.png` — uy va nik shunday yaqin va aniq bo'lsin, **ustiga odamlar qo'shiladi**.
- Tayyor kadrni 360 px kenglikda kichraytirib tekshir: odamlar, niklar va uy aniq ko'rinishi shart.

## Qoida: faqat saytda bor narsani ko'rsat
Saytda bor: jonli o'yinchilar (piyoda va mashinada), nik yorliqlari, harakatlar (**Salom, Raqs, O‘tirish**), umumiy va mahalla chati, boshqa uyga borish ("Yaqindan ko‘rish"), yurak, bezak sovg'a qilish, onlayn soni. **Bosh ustida chat pufakchasi yo'q** — postda ham bo'lmaydi (chat faqat chat oynasi ko'rinishida yoki "Salom" harakati bilan).

## Yangi kadrlar (Foto rejimidan, DEMO=1)
Kadr olish skriptiga sahna qo'sh: bir nechta **soxta o'yinchi** (remotes) — umumiy niklar (`sening_niking`, `dostim`, `qoshnim`, `opajon_uyi`, `mahalla_boshi`; `demo_…` yoki haqiqiy nik **yo'q**), oltin soat, maket effekti o'rta.
- `birga-kocha` — 3–4 kishi bir ko'chada yonma-yon yurmoqda, biri "Salom" harakatida, orqada mashina.
- `birga-mashina` — 2 mashina va piyodalar ko'chada (yuqoriroq kamera).
- `birga-hovli` — do'stning hovlisi: 2–3 kishi hovlida (biri o'tirgan, biri raqsda), uy ustida nik.
- `birga-tun` — kechki mahalla, chiroqlar, ko'chada 3–4 kishi.
- `chat` — `telefon` turi: "Mahalla chati" ko'rinishi, 4–5 ta qisqa, yoqimli xabar (namuna: "Salom qo‘shnilar!", "Kim basseyn qurdi? Zo‘r chiqibdi", "Kechqurun markazda uchrashamizmi?", "Uyimga mehmonga keling"). Haqiqiy chat oynasi dizayni bilan.
Kadrlarda UI (tugmalar, joystik) **yo'q**, niklar o'qiladi, yuzlar/avatarlar 360px da ko'rinadi.

## Postlar (shaxmat davomi: 4-qator = open · xarita · open)
**10 — "Birga o‘yna"** (1-slayd: open, kadr `birga-hovli`)
- katta so'z: BIRGA / O‘YNA; oltin qator: "Do‘stlar · qo‘shnilar · mahalla"; izoh: "Shahar jonli — hamma real vaqtda"; raqamlar: `Jonli Onlayn · {mahallalar} Mahalla · Bepul Uy`; izoh: "Do‘stlaringiz bilan yuring / Bir mahallada yashang".
- 2: xarita — `birga-kocha`: sarlavha "Do‘stlaring bilan birga yur", belgilar avatarlar ustida (nik bilan), bitta belgi "Salom!" harakatida.
- 3: `chat` — "Mahalla chatida gaplash".
- 4: chaqiriq.

**11 — "Do‘stlaring bilan birga yur"** (1-slayd: xarita, kadr `birga-kocha` yoki `birga-mashina`) — profilning **asosiy** posti
- izoh: "Odamlar yuradi, mashina haydaydi, chatda gaplashadi. Hammasi — real vaqtda."; belgilar: har avatar ustida nik, asosiy belgi "Siz", nur yo'llar avatarlarni bog'laydi.
- 2: open — `birga-mashina`: MASHINA / BIRGA, "Do‘stingiz bilan ko‘chada poyga".
- 3: xarita — `birga-tun`: "Kechqurun — markazda uchrashuv".
- 4: chaqiriq.

**12 — "Mehmonga bor"** (1-slayd: open, kadr `birga-hovli`)
- katta so'z: MEHMON / GA BOR (sig'masa: MEHMON / BOR); oltin: "Do‘stingiz uyini ko‘ring"; izoh: "Yurak bosing, bezak sovg‘a qiling".
- 2: xarita — do'st uyi: belgilar "Do‘stingiz uyi", "Yurak", "Sovg‘a".
- 3: open — "TAKLIF / +{coins.referral}": "Do‘stingizni chaqiring — qo‘shni bo‘ling" (raqam sozlamadan).
- 4: chaqiriq.

## Chaqiriq va matn
- Oxirgi slayd (hamma 3 postda): "Do‘stlaringiz sizni kutmoqda" + "Bio’dagi havola → @Citylanduz_bot".
- `docs/insta/matnlar.md` ga 10–12-postlar va har biriga **Instagram izohi** (caption, 2–4 jumla + 5–8 heshteg: #CityLandUZ #3Dshahar #dostlar …) va **pinned** tavsiya: 11-post profil tepasiga qadab qo'yiladi.
- Tutuq belgisi qoidasi (25-qadam) amal qiladi.

## Yakun
`npm run insta` → `docs/insta/postlar/10..12`, `korinish.png` endi 12 post (4 qator). Ko'zdan kechir (matn kesilmaydi, niklar umumiy, UI yo'q) → tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT (egasiga: joylash tartibi — 10, 11, 12; 11-postni qadab qo'yish) → commit `feat: 27-qadam — Instagram: birga o'ynash postlari (10–12)`.
