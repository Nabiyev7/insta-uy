# 34-qadam — Shahar ko'rinishi: realroq va tungi ko'rinish (egasi, 2026-12-02)

> Uylar va uchastkalar **joyidan siljimaydi** (bosh reja qulfi). Faqat ko'rinish. Saytga chiqarish — egasidan so'rab.

## A. Tungi ko'rinish — hozir juda yorqin
Egasi: "tun o'ta yorqin bo'lib ketgan". Maqsad: haqiqiy kechqurungi shahar.
- Osmon to'q (to'q ko'k → deyarli qora gradient), oy va kam yulduz; tuman (fog) to'qroq.
- Umumiy yorug'lik (ambient/hemisphere) va oy (directional) kuchini sezilarli pasaytir; soyalar yumshoq.
- Yorug'lik manbalari **nuqtali** bo'lsin: ko'cha chiroqlari ostida iliq doira, derazalarning **bir qismi** yonadi (hammasi emas — tasodifiy 40–60%, uy bo'yicha barqaror), mashina faralari.
- Emissive kuchlarini kamaytir (derazalar, LED, neon) — "porlab ketmasin"; bloom bo'lsa — kuchsizroq.
- Yo'llar va maysa kechasi qorong'i, faqat chiroq tushgan joyda ko'rinadi.
- Kuchsiz telefonda ham ishlasin (real chiroqlar o'rniga yer ustidagi yorug'lik "decal"lari mumkin).
- Foto rejimidagi "Tun" ham shunga mos.
- Qabul: oldin/keyin skrinshotlar (kecha, 3 joy: markaz, mahalla, Ko'l bo'yi) → `docs/chat/tun-oldin-keyin/`; egasi tasdiqlaydi.

## B. Realroq ko'rinish (joylashuv o'zgarmaydi)
- Ko'chalar: trotuar bordyuri, piyoda o'tish joylari (zebra), chorrahada svetofor/belgilar, yo'l chetida ustunlar.
- Daraxtlar: ko'cha bo'ylab qator daraxtlar (har xil o'lcham va burilish, bir xil emas), maysa rangida kichik farqlar.
- Ko'chada harakat: kam sonli harakatlanuvchi mashinalar va piyodalar (mavjud bo'lsa — zichligini oshir; kuchsiz telefonda kamroq).
- Uylar: bir xil uylar ketma-ket takrorlanmasin — rang/tom/panjara variantlari aralash (egasi o'zgartirmaydigan bezak emas, faqat bo'sh/standart ko'rinish).
- Perf: o'rta telefonda FPS 10% dan ko'p tushmasin (oldin/keyin o'lchov).

## C. Kelajak uchun qoida (hozir kod yo'q)
- **Yangi qo'shiladigan hududlar** (masalan Palma orol, `docs/palma-orol/`) qatorma-qator emas, haqiqiy mahalladagidek (egri ko'chalar, har xil uchastka burilishi) rejalanadi. `KEYINGI.md` ga yozildi.

## Yakun
Tekshiruvchi → PLAN "Holat" → ISHLAR [x] → HISOBOT (oddiy tilda, skrinshotlar bilan) → commit `feat: 34-qadam — tungi ko'rinish va realroq shahar`.
