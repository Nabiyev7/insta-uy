# 26-qadam — Admin "Xarita" muharririni olib tashlash (2026-11-30)

> **Egasi qarori:** admin paneldagi "Xarita" (bo'sh joylarga daraxt/haykal/choyxona… qo'yish muharriri) **kerak emas**. Shahar manzarasi va obyektlar bundan buyon **Blender'da** yasaladi (`blender/scripts/kit_*.py`, `npm run models`) va kod orqali joylashtiriladi.
> Bosh reja qulfiga (`masterplan.lock`) **tegilmaydi**. Saytga chiqarishdan oldin **egasidan so'ra**.

## 1. Avval — hozir saytda nima bor
- Ishlab chiqarish bazasida nashr qilingan (`published`) xarita versiyasi va undagi obyektlar sonini tekshir (`admin_map`, faqat o'qish).
- **Obyekt bo'lsa** — yo'qolmasin: ularni `packages/shared/data/scenery.json` ga eksport qil (model, x, z, r, s) va sayt ularni shu fayldan chizsin (`boot.objects` o'rniga).
- **Obyekt bo'lmasa** — fayl bo'sh ro'yxat bilan yaratiladi.
- Natijani HISOBOT'ga yoz (nechta obyekt ko'chdi).

## 2. Olib tashlanadi
- Admin: `apps/admin/src/sections/MapEditor.tsx`, `App.tsx` dagi "Xarita" bo'limi, `map` huquqi ko'rinmasin.
- Sayt: `?xarita=ID` qoralama ko'rish (`apps/web/src/app/start.ts`), `boot.objects` ni bazadan olish.
- Baza (yangi migratsiya): `admin_map*` funksiyalari olib tashlanadi. Jadvallar **o'chirilmaydi** — ishlatilmaydi, zaxira sifatida qoladi. `api_boot`/snapshot javobidan `objects` olib tashlanadi yoki bo'sh qaytadi — eski keshdagi sayt buzilmasin.
- Testlar va e2e'dagi xarita muharririga oid qismlar.

## 3. Blender yo'li (keyingi ishlar uchun)
- `blender/scripts/scenery_export.py`: Blender sahnasidagi `scenery` kolleksiyasidagi obyektlar (nomi = model id) → `packages/shared/data/scenery.json` (x, z, burilish, o'lcham). README'da qisqa qo'llanma.
- Eksportda tekshiruv: obyekt uchastka, yo'l yoki markaziy bino ustiga tushsa — xato bilan to'xtasin (`isFree` mantiqi shared'ga ko'chiriladi).

## Yakun
Turlar, testlar, e2e → tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT → commit `refactor: 26-qadam — admin xarita muharriri olib tashlandi, manzara Blender orqali`. Saytga chiqarish — egasidan so'rab.
