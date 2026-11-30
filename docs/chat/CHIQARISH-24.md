# 24-qadam — Saytga chiqarish: 20-D (yuklama), 22 (reyting), 23 (bo'limlar)

> **Egasi ruxsat berdi (2026-11-30, chatda): "Ha, uchalasini chiqar".** Bu ruxsat faqat shu uch shoxcha uchun.
> Shoxchalar: `20-yuklama` (migratsiya 0045), `22-reyting` (0046), `23-bolimlar` (22 ustiga).

## Qoidalar
- `--force`, `reset --hard`, tarixni qayta yozish — yo'q. Birlashtirish oddiy merge (yoki fast-forward) bilan.
- Har bosqichdan keyin tekshiruv; xato bo'lsa — **to'xta**, keyingisiga o'tma, egasiga HISOBOT'da yoz.
- Maxfiy kalitlar faqat `.dev.vars`/Cloudflare/Render sozlamalarida; chatga, kodga, gitga yo'q.

## Tartib
1. **Tayyorgarlik:** `main` toza; uch shoxchani `main` bilan yangila, ziddiyat bo'lsa hal qil; to'liq testlar (`npm test`, turlar, e2e) har biri uchun o'tsin. Bazaning zaxirasi (`.zaxira/` va Telegram'ga — 13-qadamdagi usulda).
2. **Baza:** migratsiyalar tartibda — **0045 → 0046**. Har biridan keyin `supabase/test` dagi tegishli tekshiruvlar va `api_boot`/`api_rankings` javobini tekshir.
3. **Worker** (Cloudflare) — 20-D o'zgarishlari bilan yangila; `/health` va snapshot/delta (`?since=`) javobini tekshir.
4. **Sayt** (Cloudflare Pages) — `main` ga 20 → 22 → 23 birlashtiriladi va chiqadi. SAVOLLAR 20-bo'lim 9-banddagi kabi: **avval sayt, keyin jonli server**.
5. **Jonli server** (Render) — `main` dan yangilanadi; `/health`, chat va onlayn soni ishlashini tekshir.
6. **Admin** — CSP o'zgarishi (22-A) bilan chiqadi; Katalog sahifasida bezak rasmlari ko'rinishini skrinshot bilan tasdiqla.
7. **Yakuniy tekshiruv:** `e2e/prod-check.mjs` (telefon o'lchami, haqiqiy sayt) — xatosiz; reyting, do'kon, mening uyim, bezash, tanga, yordam, menyu oynalaridan yangi skrinshotlar `docs/chat/ui-*.png` (eskisini almashtir). Konsolda xato yo'q. 15 daqiqa kuzat (Sentry/loglar).
8. **Orqaga qaytarish rejasi** (faqat kerak bo'lsa): sayt — Pages'da oldingi deploy'ni tiklash; Worker — oldingi versiya; baza o'zgarishlari qo'shimcha (eski funksiyalar buzilmaydi) — qaytarish kerak bo'lsa, egasidan so'ra.

## Git tartibi
- Egasining namunalari: `docs/chat/ui-namuna/` va `docs/chat/reyting-namuna.png` — gitga qo'sh (kichik). `docs/chat/insta-dizayn/` — **qo'shilmaydi** (20-A qarori, katta). `docs/chat/admin-bezaklar.png` o'zgargan — yangi skrinshot bo'lsa commit qil.
- Birlashtirilgan shoxchalarni masofadan o'chirish — egasidan so'ra (o'chirmasa ham bo'ladi).

## Yakun
PLAN "Holat" (22, 23, 7/20-D — "saytda"), ISHLAR `[x]`, HISOBOT (nima chiqdi, vaqt, muammolar), commit `chore: 24-qadam — 20-D, 22, 23 saytga chiqarildi`.
