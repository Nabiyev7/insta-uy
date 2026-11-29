# 23-qadam — Tuzatish 10: bo'limlarni soddalashtirish (sayt ko'rinishi)

> Egasi so'rovi (2026-11-30): "qolgan bo'limlarni ham ko'rib chiq". Tahlil `docs/chat/ui-*.png` (28.11) skrinshotlari va kod asosida. 19-qadamdan keyin o'zgargan joy bo'lsa — hozirgi holatga moslab bajar.
> **Namunalar (egasi ko'rgan):** `docs/chat/ui-namuna/1-dokon.png … 10-hokimiyat.png` (umumiy ko'rinish: `umumiy-1.png`, `umumiy-2.png`). Sariq yorliq — o'zgarish nomi, saytga qo'shilmaydi. Ranglar va shriftlar saytdagi hozirgisi qoladi; namuna — joylashuv va tarkib uchun.
> **Diqqat:** 7-yordam namunasidagi narxlar (150/500/1 000/1 750) — misol; haqiqiysi sozlamadan olinadi.
> Umumiy qoida: **bitta ish — bitta tugma**, bo'sh/ortiqcha bloklar yo'q, telefonda (360×640) birinchi ekranda eng muhim narsa ko'rinsin. Har punktdan keyin `npm run screens` bilan yangi skrinshot.

## 1. Do'kon
- 9 ta kategoriya tugmasi 3 qatorda — ekranning yarmini egallaydi. → **bitta gorizontal suriladigan qator** (chip'lar), tanlangani avtomatik ko'rinadigan joyga suriladi. Tartib: Yangi · Chegirmalar · Hovli · Bog' · Mashina · Hayvonlar · Lyuks · To'plamlar · Maxsus. Bo'sh kategoriya ko'rsatilmaydi.
- Pastki panelda "Admin" yorlig'i oddiy foydalanuvchiga hech qachon chiqmasin (tekshir).
- Kartochkada qulf ("2-levelda") bo'lsa narx kulrang, "Olish" o'rniga "2-levelda ochiladi".

## 2. Mening uyim
- **"Eng yuqori level"** — bosilmaydigan katta oltin tugma joy egallaydi. → uy kartochkasidagi kichik "L5 · maksimal" belgisiga aylantir. Level 5 dan past bo'lsa — "Uyni kuchaytirish · {narx}" tugmasi qoladi.
- **"Uyimni suratga olish" va "Stories rasmi"** — ikkalasi surat. → bitta **"Surat"** tugmasi (foto rejimi; Stories formati — o'sha yerda `9:16`).
- **Ikki "Ulashish"** (4 tugma qatorida va taklif blokida). → bittasi qoladi: taklif blokidagi oltin "Do'stni taklif qilish".
- 4 tugma qatori → 3 ta: **Bezash · Uy yozuvi · Surat**.
- Taklif shkalasi (3/10/25/50): "+15 000" va tanga belgisi bir-biriga kirib ketyapti — raqam ustida, ostida "25 do'st", tanga belgisi raqamdan keyin kichik; 360px da sig'sin.

## 3. Boshqa odamning uyi (uy oynasi)
- "Yaqindan ko'rish" tugmasi va pastdagi "O'sha yerga borish" havolasi — bir ish. → faqat **"Yaqindan ko'rish"** qoladi.
- "Shaharda: 28.11.2026" → "28-noyabrdan beri shaharda" (sodda til).

## 4. Bezash (hovli rejasi)
- 16 ta bir xil "+" — qaysi nuqta nima uchun, tushunarsiz; pastdagi izoh kesilgan ("Raqamli nuqta…").
- → nuqtalar **turi bo'yicha belgi** bilan: panjara/darvoza (chegara), daraxt, yo'lak, hovli (katta), mashina (garaj oldi). Band nuqtada — bezakning kichik rasmi. Nuqtani bosganda faqat shu turga mos bezaklar chiqadi.
- Izoh bitta qisqa qator: "Joyni tanlang — mos bezaklar chiqadi".

## 5. Uy qurish (birinchi uy)
- "Qisqa yozuv (ixtiyoriy)" maydoni qurish paytida — ortiqcha qadam. → olib tashla (keyin "Uy yozuvi"da yoziladi). Qurish oynasida faqat: manzil, nik, "Uy qurish" tugmasi, qoidalar havolasi.
- Joy oynasidagi "Asoschi" chipi tushunarsiz → "Birinchi 100 kishiga · +1 000 tanga" (faqat shu bonus hali bo'lsa), aks holda chip yo'q.

## 6. Tanga oynasi
- "Qanday topiladi" ro'yxatida **bajarilganlar** belgilansin (✓, kulrang): masalan "Birinchi 100 kishi" olingan yoki joylar tugagan bo'lsa — "tugagan".
- "Tanga sotib olish" tugmasi bitta joyda (tepadagi tanga "+" ham shu oynaga olib kelsin) — takror tugmalarni tekshir.

## 7. Yordam (matn eskirgan)
- "Uyni tanga bilan 5-levelgacha ko'tarasiz: **300 / 1 000 / 2 000 / 3 500**" — qo'lda yozilgan; admin narxlarni o'zgartirgan (−50%) bo'lishi mumkin. → narxlar **sozlamalardan** (`coins.tier.2..5`) olinib matnga qo'yilsin; o'zbek va rus matni ikkalasi.
- Yordamda pullik narsalar qoidasi qo'shilsin: "Pulga olingan bezak va premium uylarda level cheklovi yo'q; bir nechta uy olish mumkin."
- Savollar soni 6–8 tadan oshmasin; har javob 1–2 jumla.

## 8. Pastki menyu va nomlar
- Pastki tugma "Top" → **"Reyting"** (oyna nomi bilan bir xil; rus: "Рейтинг").
- Menyu: "Qoidalar" va "Maxfiylik" → bitta "Qoidalar va maxfiylik" (ichida ikki bo'lim).
- "Sovg'alar" oynasi bo'sh holatda deyarli hech narsa ko'rsatmaydi → bo'sh bo'lsa: "Sovg'a qilish uchun avval do'kondan bezak oling" + "Do'kon" tugmasi.
- "Shahar hokimiyati" oynasida bitta qator — kamida qisqa izoh ("Shahar loyihalari: tanga qo'shing — shaharda quriladi") qo'shilsin.

## 9. Har oynada tekshiruv
- Har bir oyna 360×640 da: matn kesilmaydi, tugma ustma-ust tushmaydi, yopish (×) har doim ko'rinadi.
- O'zbek va rus tilida bir xil.
- Admin yorliqlari va admin tugmalari oddiy foydalanuvchida yo'q.

## Yakun
Yangi skrinshotlar `docs/chat/ui-*.png` (eskisini almashtir). Tekshiruvchi → PLAN "Holat" → ISHLAR `[x]` → commit `fix: 23-qadam — bo'limlarni soddalashtirish`. Ishlab chiqarishga chiqarish — egasidan so'ra.
