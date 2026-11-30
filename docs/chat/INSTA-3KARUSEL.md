# 29-qadam — Instagram: 3 ta karusel post — "saytdagi hamma narsa" (2026-11-30)

> **Egasi:** 3 ta karusel post; saytdagi **barcha** imkoniyatlar ko'rsatilsin. Bu — profilning **asosiy 3 posti**: Instagram'da tepaga **qadab qo'yiladi** (3 tagacha qadash mumkin). 1–12-postlar keyin ham joylanadi.
> Dizayn: `INSTA-DIZAYN.md` "aralash" (xarita + open) + `INSTA-BIRGA.md` dagi barcha tuzatishlar (open yozuv panel ichida 104px, tutuq belgisi yopishgan, kadr yaqin va aniq, odamlar katta, demo nik va UI yo'q, pufakcha yo'q) + **yangi logotip** (`LOGO-28.md`). Tanga raqamlari faqat `{coins.…}` orqali (qo'lda yozilmaydi; kerakli kalit yo'q bo'lsa — `coins.mjs` ga qo'sh: `treasure`, `treasurePerDay`, `yardWinner`, `sendDay`).
> **Faqat saytda haqiqatan bor narsa.** Har slayddagi imkoniyatni saytda tekshir; yo'q yoki o'chiq bo'lsa — slaydni olib tashla va HISOBOT'da yoz. Sayt kodiga tegilmaydi. Joylash — egasi.

Har karusel: **aniq 6 slayd**, 1080×1350: 1 — muqova, 2–5 — imkoniyatlar, 6 — chaqiriq ("Bio’dagi havola → @Citylanduz_bot", logo). Sarlavha 2–5 so'z, izoh ≤ 2 qator, o'ng pastda kichik "2/6".

## ENG MUHIM QOIDA (egasi): rasm matnga aniq mos bo'lsin
Har slaydning rasmi **aynan o'sha slaydda aytilgan narsani** ko'rsatadi — umumiy shahar manzarasi "hamma joyga" qo'yilmaydi. Har slayd uchun **alohida kadr** olinadi (Foto rejimi, DEMO=1, soxta o'yinchilar bilan), quyidagi "Kadr:" talabiga ko'ra. Tekshiruv: slaydni matnsiz ko'rgan odam nima haqida ekanini tushunsin. Kadr yaqin va aniq (`INSTA-BIRGA.md` "Kadr aniqligi"), UI yo'q, faqat umumiy niklar. Sayt oynasi kerak bo'lgan slaydlarda (bot, chat, do'kon, reyting) — haqiqiy oynaning toza skrinshoti `telefon` ramkasida, hech qanday soxta ma'lumotsiz (demo niklar umumiyga almashtiriladi).

## Karusel A — "Shahar va sening uying" (31-post)
1. **Muqova** — "OBUNACHILAR SHAHRI" / "3D shahar · bepul uy · do‘stlar bilan". *Kadr:* kechki shahar tepadan, markaz va mahallalar, bir nechta uy ustida niklar (xarita uslubi, belgilar: Markaz · Mahalla · Sizning uyingiz).
2. **Bepul uy — 10 soniyada** — "Bio’dagi havola → bot → nik → uy. Birinchi 100 kishiga markazga yaqin joy + {coins.founder} tanga". *Kadr:* `telefon` ramkasida bot suhbati (start → nik → havola) yonida "+" belgili bo'sh uchastka.
3. **Uy ustida — sening nik** — "Level 1 dan 5 gacha: kichik hovlidan ikki qavatli uygacha". *Kadr:* bitta ko'chada yonma-yon 1, 3 va 5-level uylar, har birida nik yorlig'i (o'sish ko'rinsin).
4. **Hovlingni beza** — "Basseyn, besedka, gulzor, mashina, uy hayvonlari — 5-leveldan". *Kadr:* 5-level uy hovlisi yaqindan: basseyn, besedka, gulzor, garaj oldida mashina, it yoki mushuk.
5. **Uyingni suratga ol** — "Oltin soat, tun, maket effekti — Stories’ga tayyor". *Kadr:* bir uyning ikki kadri yonma-yon — oltin soat va tun (Foto rejimidan).
6. **Chaqiriq** — "Uyingiz sizni kutmoqda". *Kadr:* tepadan shahar, bo'sh uchastkalar "+" bilan, bitta asosiy belgi "Sizning joyingiz".

## Karusel B — "Do‘stlar bilan birga" (32-post)
1. **Muqova** — BIRGA / O‘YNA, "Shahar jonli — hamma real vaqtda". *Kadr:* do'stning hovlisida 3 kishi (biri o'tirgan, biri raqsda, biri qo'l silkitmoqda), niklari ustida.
2. **Piyoda va mashinada** — "Ko‘chada yur, do‘stingni uchrat, mashinada shaharni aylan". *Kadr:* ko'chada 2–3 piyoda va yonidan o'tayotgan 1–2 mashina, niklar.
3. **Gaplash** — "Umumiy chat va mahalla chati". *Kadr:* `telefon` ramkasida haqiqiy chat oynasi, 4–5 yoqimli xabar (namunalar `INSTA-BIRGA.md` da).
4. **Mehmonga bor, sovg‘a qil** — "Do‘stingning uyiga yurak bos, bezak sovg‘a qil". *Kadr:* bir avatar do'stning darvozasi oldida, uy ustida nik va yurak belgisi; yonida sovg'a qilinadigan bezak (sayt oynasidagi "Sovg‘a" kartasi kichik).
5. **Reyting va shahar ishlari** — "Haftaning hovlisi g‘olibiga {coins.yardWinner} tanga · birgalikda bog‘, stadion, ko‘prik qurasiz". *Kadr:* `telefon` ramkasida yangi reyting (shohsupa), yonida markazdagi qurilish loyihasi belgisi.
6. **Chaqiriq** — "Do‘stlaringiz sizni kutmoqda". *Kadr:* kechki mahalla, ko'chada 3–4 kishi.

## Karusel C — "Tanga va bonuslar" (33-post)
1. **Muqova** — TANGA / TOP, "Har kuni bonus · do‘st uchun +{coins.referral}". *Kadr:* oltin soatda hovli, uy ustida katta tanga belgisi (sayt ichidagi tanga uchish effekti bo'lsa — shu).
2. **Har kuni kir** — "+{coins.daily} har kuni · 7 kun ketma-ket +{coins.streakBonus} · kanalga obuna +{coins.channel}". *Kadr:* `telefon` ramkasida "Tanga" oynasi (Kunlik bonus tugmasi va "Qanday topiladi" ro'yxati).
3. **Do‘st chaqir** — "Har do‘st uy olganda +{coins.referral} · 3/10/25/50 do‘stda katta bonus". *Kadr:* shkala (9-post uslubida) — 4 bosqich, raqamlari `{coins.referralSteps.*}`; fonda yonma-yon qo'shni uylar.
4. **Xazina ovi** — "Shaharda xazina yashirin — kuniga {coins.treasurePerDay} ta, har biri +{coins.treasure}". *Kadr:* shahar ko'chasi, "iliq → issiq" belgilari bilan xazina joyi (sayt oynasidagi xazina xabari kichik).
5. **Tangaga nima olasan** — "Uyni kuchaytirish, bezaklar, mashinalar, hayvonlar, salyut". *Kadr:* `telefon` ramkasida do'kon oynasi (kategoriyalar qatori va 4 ta tovar).
6. **Chaqiriq** — "Birinchi 100 kishi — asoschi" + qolgan joylar soni (saytdan olinmasa — yozilmaydi). *Kadr:* markazga yaqin uchastkalar, oltin belgi.

## Har post uchun matnlar (`docs/insta/matnlar.md`)
- **Izoh (caption):** 1-qator — ilmoq (savol yoki va'da), keyin 3–5 qisqa qator (har biri bitta imkoniyat), oxirida chaqiriq va havola ko'rsatmasi. O'zbekcha, sodda, emoji 0–3 ta. 6–10 heshteg: `#CityLandUZ #3Dshahar #obunachilarshahri #bepuluy #dostlar #oyin #uzbekistan …` (ruscha 1–2 ta).
- **Alt matn** (Instagram "Расширенные настройки → Альтернативный текст") — har slaydga 1 jumla.
- Ruscha izoh variantini ham yoz (egasi xohlasa ishlatadi).

## Egasiga topshirish — rasmlarni oson topish (egasi so'radi)
Egasi postlarni telefondan joylaydi. Shuning uchun:
1. **`docs/insta/joylash/` papkasi** — faqat joylashga tayyor postlar, **joylash tartibida**: `01-karusel-C/`, `02-karusel-B/`, `03-karusel-A/`, keyin `04-post-01/` … Har papkada slaydlar `1.jpg … 6.jpg` (Instagram uchun JPG, sifat 92, 1080×1350) va `izoh.txt` (o'zbekcha izoh + heshteglar; ruscha varianti `izoh-ru.txt`). Ichida boshqa fayl yo'q.
2. **Telegram'ga yuborish buyrug'i** — `npm run insta:telegram`: bot (@Citylanduz_bot) egasining shaxsiy chatiga (egasi Telegram ID — mavjud sozlamadan, `ADMIN`/egasi ID) har postni **albom** qilib yuboradi (6 slayd bir xabarda, tartib bilan), ostida alohida xabar — izoh matni (nusxalash oson). Bot tokeni faqat `.dev.vars`/maxfiy sozlamadan; kodga yoki gitga yozilmaydi. Har yuborishdan oldin egasidan so'ra (u telefonda tayyor turishi kerak). Bitta postni yuborish: `npm run insta:telegram -- 03-karusel-A`.
3. HISOBOT'da egasiga 3 qatorlik ko'rsatma: "Telegram'da botdan kelgan albomni oching → rasmlarni galereyaga saqlang → Instagram'da shu tartibda tanlang, izohni nusxalab qo'ying."

## Yakun
`npm run insta` → `docs/insta/postlar/31..33`, alohida ko'rinish `docs/insta/korinish-karusel.png` (3 muqova yonma-yon + har postning barcha slaydlari kichik). Ko'zdan kechir (360 px da sarlavha va niklar o'qiladi; raqamlar saytdagidek; UI qoldig'i yo'q) → tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT (egasiga: joylash tartibi C → B → A, so'ng uchalasini qadash, A eng tepada) → commit `feat: 29-qadam — Instagram: 3 ta karusel (saytdagi hamma imkoniyatlar)`.
