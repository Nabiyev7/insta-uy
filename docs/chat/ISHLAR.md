# ISHLAR — Claude Code uchun navbatdagi vazifalar

> Egasi bilan kelishilgan (2026-11-24). Avval `CLAUDE.md` va `PLAN.md` ni to'liq o'qi.
> Quyidagi qadamlarni **ketma-ket, o'zing to'xtamasdan** bajar. Har qadam tugagach shu fayldagi ro'yxatda `[ ]` ni `[x]` ga almashtir — limit tugab qolsa, keyingi sessiya shu yerdan davom etadi.

## Umumiy uslub (hamma qadamlarga tegishli)

Dizayn **Farg'ona yoki boshqa bir hududga bog'lanmaydi** — **umumiy, universal** shahar: zamonaviy va klassik uylar, ochiq ranglar, toza shakllar. Milliy elementlar (naqsh, ayvon, so'ri, tandir, gumbaz) **majburiy emas** — ular faqat do'kondagi ixtiyoriy bezaklarning bir qismi bo'lib qoladi.
- 1-qadamda `PLAN.md` §3 dagi "Farg'ona vodiysi ruhi" va `CHAT-UCHUN.md` dagi shunga o'xshash qatorlar "umumiy, universal uslub" ga almashtirilsin.
- Promtlarda milliy uslub talab qilingan joy qolgan bo'lsa — bu bo'lim ustun turadi.

## Joriy vazifa
**Avval 32-qadam** (`TUZATISH-13.md` — saroy fasadi, git tartibi, egasi ruxsati bilan 26/28/30 saytga), **keyin 31-qadam** (`PREMIUM-BEZAK-31.md`; saytga chiqarish — egasidan so'rab). 18-qadam keyinga qoldirilgan — tegma. 6–10-level uylar — keyin. (2026-12-01)

## Ro'yxat

- [x] **0. Tayyorgarlik** — `docs/chat/agentlar/tekshiruvchi.md` ni `.claude/agents/tekshiruvchi.md` ga ko'chir, commit qil.
- [x] **1. Uylar va yangi bosh reja** — `docs/chat/UYLAR-PROMT.md`
- [x] **2. Markaz** — `docs/chat/MARKAZ-PROMT.md`
- [x] **3. Harakat va ekran** — `docs/chat/BEZAK-HARAKAT-PROMT.md`, faqat 1-bosqich
- [x] **4. Bezaklar tizimi** — `docs/chat/BEZAK-HARAKAT-PROMT.md`, faqat 2-bosqich
- [x] **5. Yangi bezaklar va sotuv** — `docs/chat/BEZAK-HARAKAT-PROMT.md`, faqat 3-bosqich
- [x] **6. Kirish (bot), uy olish, tanga, premium** — `docs/chat/BOSQICH-2-3-PROMT.md` (eski `IQTISOD-PROMT.md` o'rniga; zid joyda yangisi ustun)
- [x] **7. Yuklamani taqsimlash** — `docs/chat/YUKLAMA-PROMT.md` (20-qadam D bilan; saytda — 24-qadam)
- [x] **8. Xarita: shaharni qurish (CityLand UZ)** — `docs/chat/XARITA-PROMT.md`
- [x] **9. Bo'sh uchastkalar, yangi uylar 1–5, bezaklar** — `docs/chat/UYLAR-BEZAK-PROMT.md`
- [x] **10. Lyuks bezaklar (7-leveldan)** — `docs/chat/BEZAK-LYUKS-PROMT.md`
- [x] **11. Yangi interfeys** — `docs/chat/INTERFEYS-PROMT.md`
- [x] **6a. Tuzatish 1 (sinovdan)** — `docs/chat/TUZATISH-1.md` (6-qadam tugagach, 12-qadamdan oldin)
- [x] **6b. Qo'shimcha 1** — `docs/chat/QOSHIMCHA-1.md` (6a dan keyin, 12-qadamdan oldin)
- [x] **6c. Telegram bot** — `docs/chat/BOT-PROMT.md` (12-qadamdan oldin)
- [x] **6d. Tuzatish 2 (do'kon)** — `docs/chat/TUZATISH-2.md` (6c bilan birga)
- [x] **6e. Tuzatish 3** — `docs/chat/TUZATISH-3.md` (12-qadamdan oldin)
- [x] **6f. Tuzatish 4 (telefon sinovidan)** — `docs/chat/TUZATISH-4.md`
- [x] **12. Internetga chiqarish (beta)** — `docs/chat/INTERNET-PROMT.md` (sayt, bot, Render ishlayapti; egasi telefonda sinadi)
- [x] **13. Haqiqiy ochilish** — `docs/chat/OCHILISH-PROMT.md` (Stars, tozalash, minimal yuklama, kuzatuv, ochilish kuni)
- [x] **14. Tuzatish 5 — haqiqiy loyiha** — `docs/chat/TUZATISH-5.md` (admin huquqlari, "+", sinov ma'lumotlarini o'chirish, baland kamera, niklar, tanga paketlari)
- [x] **15. Tuzatish 6 — narxlar −50%, bezak levellari, joylar, chegirmalar, admin katalog** — `docs/chat/TUZATISH-6.md`
- [x] **16. Instagram: postlar** — `docs/chat/INSTAGRAM-PROMT.md` (faqat 0, 0.1 va 1-bo'limlar — postlar; **2–3-bo'lim (promo video, reels) hozircha QILINMAYDI**)
- [x] **17. Foto rejimi: oltin soat, tun, maket effekti** — `docs/chat/FOTO-PROMT.md`
- [ ] **18. Video: "qurilish va yangi egasi" ssenariysi** — `docs/chat/VIDEO-QURILISH-PROMT.md` — **KEYINGA QOLDIRILDI** (egasi, 2026-11-27: avval takomillashtiramiz, keyin ishga tushiriladi; hozir tegma)
- [x] **19. Tuzatish 7 — uy surati, ulashish referal bilan, referal tangalari** — `docs/chat/TUZATISH-7.md`
- [x] **20. Tuzatish 8 — tartib, 9-post, foto ombori, yuklama (7-qadam bilan)** — `docs/chat/TUZATISH-8.md` (2026-11-30; hammasi saytda — D 24-qadamda chiqdi)
- [x] **21. Instagram postlar — yangi dizayn (xarita + open)** — `docs/chat/INSTA-DIZAYN.md` (20-qadamdan keyin; 20-B dagi 9-post shu yerda yangi dizaynda qayta chiqadi)
- [x] **22. Tuzatish 9 — admin katalog rasmlari, yangi reyting** — `docs/chat/TUZATISH-9.md` (2026-11-30; saytda — 24-qadam)
- [x] **23. Tuzatish 10 — bo'limlarni soddalashtirish (do'kon, uyim, bezash, yordam…)** — `docs/chat/TUZATISH-10.md` (2026-11-30; saytda — 24-qadam)
- [x] **24. Saytga chiqarish: 20-D yuklama, 22 reyting, 23 bo'limlar** — `docs/chat/CHIQARISH-24.md` (2026-11-30, saytda)
- [x] **25. Tuzatish 11 — saytdagi kamchiliklar (hisoblagich, raqam formati, reyting yashirish, tutuq belgisi)** — `docs/chat/TUZATISH-11.md` (2026-11-30, saytda)
- [x] **26. Admin "Xarita" muharririni olib tashlash (manzara Blender orqali)** — `docs/chat/TUZATISH-12.md` (25-qadamdan keyin) (2026-11-30 — kod tayyor, saytga chiqarish egasi ruxsatini kutmoqda)
- [x] **27. Instagram: "Do'stlar bilan birga o'yna" — 10–12-postlar** — `docs/chat/INSTA-BIRGA.md` (26-qadamdan keyin) (2026-11-30 — tayyor)
- [x] **28. Yangi logotip — sayt, admin, PWA, ulashish rasmi, postlar** — `docs/chat/LOGO-28.md` (27-qadamdan keyin; 27-qadam postlari ham yangi logo bilan) (2026-11-30 — kod tayyor, saytga chiqarish egasi ruxsatini kutmoqda)
- [x] **29. Instagram: 3 ta karusel × 6 slayd — saytdagi hamma imkoniyatlar, har slayd rasmi matniga mos** — `docs/chat/INSTA-3KARUSEL.md` (28-qadamdan keyin — yangi logo bilan) (2026-11-30 — tayyor, `docs/insta/joylash/`)
- [x] **30. Dizaynli premium uylar: villa 150⭐, shale 150⭐, saroy 100⭐** — `docs/chat/PREMIUM-30.md` (2026-12-01 — kod tayyor, saytga chiqarish egasi ruxsatini kutmoqda)
- [ ] **31. 7 ta premium bezak (60–120 ⭐)** — `docs/chat/PREMIUM-BEZAK-31.md`
- [ ] **32. Tuzatish 13 — saroy fasadi, git tartibi, 26/28/30 saytga (egasi ruxsati: 2026-12-01)** — `docs/chat/TUZATISH-13.md` ← **HOZIR SHU (31 dan oldin)**

## Har qadamdan keyin

1. **Tekshiruv:** `tekshiruvchi` agentini ishga tushir. Agar bu sessiyada u hali ko'rinmasa — tekshiruvni umumiy (general-purpose) yordamchi agentga ber va unga `docs/chat/agentlar/tekshiruvchi.md` dagi yo'riqnomani to'liq ko'rsat. Tekshiruvchi kodni o'zgartirmaydi.
2. **Tuzatish:** ❌ bo'lsa — tuzat va qayta tekshir. Ko'pi bilan 2 marta; hal bo'lmasa muammoni `docs/chat/SAVOLLAR.md` ga yoz va keyingi qadamga o't.
3. **Holat:** `PLAN.md` "Holat" bo'limiga qadam tugaganini yoz; shu fayldagi ro'yxatda belgini qo'y.
4. **Commit:** xabarda qadam raqami va nomi bo'lsin (masalan `feat: 1-qadam — katta hovlilar, bosh reja v2`).

## Rasmlar

- 1-qadamdan keyin: `docs/chat/xarita.jpg` va `docs/chat/levellar.jpg` yangi rasmlar bilan almashtirilsin.
- 2-qadamdan keyin: `docs/chat/markaz-3d.jpg`.
- 3-qadamdan keyin: telefon o'lchamida (360×640) saytning Shahar, Piyoda va Mashina rejimidagi skrinshotlari → `docs/chat/ekran-*.png`.
- 5-qadamdan keyin: yangi bezaklar showcase rasmi → `docs/chat/bezaklar.jpg`.

## Qaror kerak bo'lsa

Promtda javob bo'lmasa — `PLAN.md` §2 qoidalarini buzmaydigan **eng xavfsiz** variantni tanla, uni `docs/chat/SAVOLLAR.md` ga (savol + nimani tanlading + nega) yoz va davom et. Egasini kutib to'xtama.

Istisno: bosh reja qulfi faqat `UYLAR-PROMT.md` da berilgan bir martalik ruxsat doirasida ochiladi. Boshqa hech bir qadamda uchastka joylariga tegilmaydi.

## Oxirida

Qisqa hisobot (o'zbekcha, sodda — egasi dasturchi emas):
- har qadamda nima qilindi (2–3 qatordan);
- tekshiruvchi natijalari;
- hal bo'lmagan muammolar;
- `SAVOLLAR.md` dagi savollar;
- telefon tezligi (perf) oldin/keyin.

Hisobotni `docs/chat/HISOBOT.md` ga ham yoz.
