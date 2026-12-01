# 32-qadam — Tuzatish 13: tartib, saroy fasadi, saytga chiqarish (2026-12-01)

> **Egasi ruxsat berdi (2026-12-01, chatda): 26, 28, 30-qadamlarni saytga chiqarish.** Ruxsat faqat shu uchtasi uchun. 31-qadam — keyin, alohida ruxsat bilan.

## A. Saroy fasadi (30-qadam, SAVOLLAR 30/5 tuzatildi)
Blender'da (`uslub-v2.blend` → "Premium uylar" → `P3_saroy`) peshtoq, darvoza, oltin chiziqlar, naqsh va ikki minora **0,75 m ichkariga** surildi — endi uchastka chizig'idan chiqmaydi (trotuarga tegmaydi). `p_pesh_*`, `p_darv`, `p_dl*`, `p2_pnaqsh`, `p2_minor*`, `p2_minb*`.
- Saroyni qayta eksport qil (`premium-kit.glb`), testlar, skrinshot `docs/chat/premium-yangi/sayt-saroy.png`.

## B. Git tartibi
- `.gitignore` ga qo'sh: `docs/chat/premium-yangi/*.png` (faqat `sayt-*.png` qolsin — `!docs/chat/premium-yangi/sayt-*.png`), `docs/chat/premium-bezak/`, `docs/chat/insta-dizayn/` (20-A qarori), `.agent/*.png`. Tarix qayta yozilmaydi.
- Commit qil: `docs/chat/PREMIUM-30.md`, `PREMIUM-BEZAK-31.md`, `TUZATISH-13.md`, `DAVOM.md`, `ISHLAR.md`, yangilangan admin skrinshotlari.

## C. Saytga chiqarish (24-qadam tartibida)
1. Zaxira (`.zaxira/` + Telegram).
2. Baza: **0048 (26) → 0049 (30)** (28-qadamda migratsiya bo'lsa — raqam tartibida). Har biridan keyin tekshiruv.
3. Worker → sayt (Pages) → jonli server → admin.
4. Haqiqiy saytda tekshir (`e2e/prod-check.mjs`, telefon o'lchami): yangi logo (yorliq, yuklanish ekrani, og rasmi — Telegram'da havola tashlab), admin'da "Xarita" yo'q, premium uylar **o'chiq** (`premium_designs_enabled=false`) — oddiy foydalanuvchiga ko'rinmaydi, egasi-adminga ko'rinadi. Konsolda xato yo'q, 15 daqiqa kuzat.
5. Xato bo'lsa — to'xta, HISOBOT'ga yoz.

## Yakun
PLAN "Holat" (26, 28, 30 — "saytda"), ISHLAR `[x]`, HISOBOT (egasiga: premium uylarni adminda qanday yoqish; bot va kanal rasmini qo'yish eslatmasi), commit `chore: 32-qadam — saroy fasadi, git tartibi, 26/28/30 saytga chiqarildi`. Keyin **31-qadam** (premium bezaklar), u ham saytga — egasidan so'rab.
