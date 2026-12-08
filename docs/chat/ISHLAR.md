# ISHLAR — Claude Code uchun navbatdagi vazifalar

> Egasi bilan kelishilgan (2026-11-24). Avval `CLAUDE.md` va `PLAN.md` ni to'liq o'qi.
> Quyidagi qadamlarni **ketma-ket, o'zing to'xtamasdan** bajar. Har qadam tugagach shu fayldagi ro'yxatda `[ ]` ni `[x]` ga almashtir — limit tugab qolsa, keyingi sessiya shu yerdan davom etadi.

## Umumiy uslub (hamma qadamlarga tegishli)

Dizayn **Farg'ona yoki boshqa bir hududga bog'lanmaydi** — **umumiy, universal** shahar: zamonaviy va klassik uylar, ochiq ranglar, toza shakllar. Milliy elementlar (naqsh, ayvon, so'ri, tandir, gumbaz) **majburiy emas** — ular faqat do'kondagi ixtiyoriy bezaklarning bir qismi bo'lib qoladi.
- 1-qadamda `PLAN.md` §3 dagi "Farg'ona vodiysi ruhi" va `CHAT-UCHUN.md` dagi shunga o'xshash qatorlar "umumiy, universal uslub" ga almashtirilsin.
- Promtlarda milliy uslub talab qilingan joy qolgan bo'lsa — bu bo'lim ustun turadi.

## Joriy vazifa
**Ish tartibi (egasi, 2026-12-04): hamma narsa avval LOKALDA yasaladi va aniqlashtiriladi; serverga chiqarish — faqat egasi alohida aytganda.** 37b va 38 lokalda qoladi (chiqarilmaydi). 38b, 39 (2026-12-04) 35 va 40 (2026-12-05) bajarildi. **45-qadam saytga chiqdi (v-eea10ef, 2026-12-08). Keyingi chiqarish — yana faqat egasi aytganda.** 33 reels — egasi fikri kutilmoqda. `npm run chiqar` ni ishga tushirma.

**33-qadam: avval ochilish videosi** (egasining fikri kutilmoqda — kutish paytida 34 va 36-qadamlarni bajar; 35 — dizayn tasdig'idan keyin) (`VIDEO-OCHILISH.md` — 1 ta video, egasi tasdiqlasin), keyin `VIDEO-33.md` dagi 4 ta (18-qadam ham shu yerda yopiladi). 6–10-level uylar — keyin. (2026-12-01)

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
- [x] **26. Admin "Xarita" muharririni olib tashlash (manzara Blender orqali)** — `docs/chat/TUZATISH-12.md` (25-qadamdan keyin) (2026-11-30 — saytda, 32-qadam)
- [x] **27. Instagram: "Do'stlar bilan birga o'yna" — 10–12-postlar** — `docs/chat/INSTA-BIRGA.md` (26-qadamdan keyin) (2026-11-30 — tayyor)
- [x] **28. Yangi logotip — sayt, admin, PWA, ulashish rasmi, postlar** — `docs/chat/LOGO-28.md` (27-qadamdan keyin; 27-qadam postlari ham yangi logo bilan) (2026-11-30 — saytda, 32-qadam)
- [x] **29. Instagram: 3 ta karusel × 6 slayd — saytdagi hamma imkoniyatlar, har slayd rasmi matniga mos** — `docs/chat/INSTA-3KARUSEL.md` (28-qadamdan keyin — yangi logo bilan) (2026-11-30 — tayyor, `docs/insta/joylash/`)
- [x] **30. Dizaynli premium uylar: villa 150⭐, shale 150⭐, saroy 100⭐** — `docs/chat/PREMIUM-30.md` (2026-12-01 — saytda, 32-qadam)
- [x] **31. 7 ta premium bezak (60–120 ⭐)** — `docs/chat/PREMIUM-BEZAK-31.md` (2026-12-02 — saytda)
- [x] **32. Tuzatish 13 — saroy fasadi, git tartibi, 26/28/30 saytga (egasi ruxsati: 2026-12-01)** — `docs/chat/TUZATISH-13.md` (2026-12-01 — saytda)
- [ ] **33. Reels: yangi qo'shni, shahar bo'ylab uchish, do'stlar bilan, premium uylar (musiqa + diktor)** — `docs/chat/VIDEO-33.md` (egasi fikri kutilmoqda)
- [x] **34. Shahar ko'rinishi: tungi ko'rinish (juda yorqin) va realroq ko'chalar** — `docs/chat/SHAHAR-34.md` (2026-12-02 — saytda)
- [x] **35. Markazda ulkan minora va favvora** — `docs/chat/MINORA-35.md` — **dizayn tasdiqlandi (2026-12-03), model `blender/minora.glb`; "Claude Code uchun topshiriq" bo'limi bo'yicha bajar**
- [x] **36. Binolar auksioni (bot orqali, so'rov → 15 → narx → 1 kunlik auksion)** — `docs/chat/AUKSION-36.md` (2026-12-02 — saytda)
- [x] **37. PALMA OROL — shaharga joylashtirish, ulug'vor kirish (ark + chiroqli ko'prik), villalar yopiq** — `docs/chat/PALMA-37.md` (2026-12-02 — saytda; qulf yopiq)
- [x] **37b. Palma orol tuzatish — har bargda 1 qator villa, barglar orasida suv ≥ 60 m, har villaga pristan va yaxta joyi** — `docs/chat/PALMA-37B.md` (2026-12-02 — kod tayyor, 124 villa; saytga chiqarish egasi ruxsatini kutmoqda — 37 allaqachon saytda)
- [x] **38. Lokal (VS Code) va server 1ga 1: bitta buyruq bilan chiqarish, versiya, avtomatik orqaga qaytish, soxta aholi, "Hammasi ochiq / Serverdek" rejimi** — `docs/chat/LOKAL-38.md` (2026-12-03, egasi) (2026-12-03 — kod tayyor: `npm run farq`, `npm run chiqar`, versiya, soxta aholi, rejim tugmasi; rasmlar `docs/chat/lokal-38/`; birinchi chiqarish — 37b, egasi "chiqar" desa)
- [x] **38b. Lokalda admin uchun hamma narsa ochiq — bezaklar, premium, "Tez kunda" yo'q, "Olish (lokal)"** — `docs/chat/LOKAL-OCHIQ-38b.md` (2026-12-04, egasi; 35 dan oldin)
- [x] **39. Admin saytda o'z uyini "Buzib tashlash"** — `docs/chat/UY-BUZISH-39.md` (2026-12-04, egasi; 35 dan oldin)
- [x] **40. Palma orol: yangi shisha suv osti tunneli (rampa + ayvon, ichida baliqlar, manta, marjonlar; teleport yo'q)** — `docs/chat/TUNNEL-40.md` (2026-12-04, egasi; 35 dan keyin)
- [x] **41. Palma villalari (10 dizayn) va 39 bezak (tangaga) — lokalda; avval minora va Palma mashina tuzatishlarini tekshir/commit** — `docs/chat/PALMA-VILLA-41.md` (2026-12-06, egasi: "lokalga chiqar")
- [x] **42. Premium uylar: 3 tasi "kottej" (villa — faqat Palma), sotishda "qayerga quriladi"** — `docs/chat/NOMLAR-42.md` (2026-12-06, egasi; 41 dan keyin)
- [x] **43. Palma: egasi yo'q uchastkalarning yarmida namuna villa (mos tasodifiy bezaklar), qolgani bo'sh — kod chatda yozildi, tekshir va commit** — `apps/web/src/logic/palmaVilla.ts` (`isShowcase`, `showcaseVilla`), test `apps/web/test/palma-villa.test.ts`. `npm run typecheck`, `npm test`, `e2e/palma-villa-41.mjs` (villa soni o'zgardi — moslashtir), orol rasmi kun/tun → `docs/palma-orol/41-villa/`. Faqat lokal. (2026-12-06, egasi)
- [x] **44. Lokalda hamma akkauntlarga hamma narsa ochiq + Palma villa sotuvi (⭐ dizaynga qarab, cheksiz, dizayn almashtirish yo'q; minora lotlari yopiq)** — `docs/chat/OCHIQ-44.md` (2026-12-06, egasi; 43 dan keyin) — tayyor (lokal)
- [x] **45. HAMMASINI SAYTGA chiqarish (egasi ruxsati 2026-12-08): villa sotuvi ochiq, namuna villa saytda yo'q, admin hammasini tekin, versiya faqat adminga, kirish faqat Telegram** — `docs/chat/CHIQARISH-45.md` — saytda (v-eea10ef, 2026-12-08)
- [x] **46. Video (lokal sayt + Blender, 45–60 s, diktor) — chatda tayyorlanadi** — `docs/chat/VIDEO-46.md`
 · sayt kliplari: `VIDEO-46-SAYT.md` (Claude Code) · diktor tayyor (`video/out/diktor/diktor.wav`) · **sayt kliplari tayyor** (`video/out/46/s1..s7.mp4` + `s1..s7.jpg`, `npx tsx video/src/sahnalar.ts`) — navbat: montaj (chatda)
- [x] **47. Haqiqiy otashin salyut + Mushak bezagi effekti yangilanadi (egasi bilan aniqlandi 2026-12-08)** — `docs/chat/SALYUT-47.md` — tayyor (lokal, migratsiya 0063; e2e `e2e/salyut-47.mjs`, rasmlar `docs/chat/salyut-47/`)
- [x] **48. Admin panel: Palma villalari bo'limi, Palma bezaklari katalogda, sozlama matnlari, statistika, minora LED niklari** — `docs/chat/ADMIN-48.md` (2026-12-08, egasi: "barchasini qo'sh")
- [x] **49. Barcha narxlar 2 baravar arzon (tanga, Stars, paketlar; starsMin 25)** — `docs/chat/NARX-49.md` (2026-12-08, egasi; **saytga chiqarish ruxsati berilgan**)
- [x] **50. 5 qavatli hashamatli uy — admin sovg'asi (kottej uchastkasiga; bo'lmasa bo'sh kottej beriladi)** — `docs/chat/UY5-50.md` (2026-12-08, egasi)
- [x] **51. Universal sovg'a: admin hamma narsani (uy, kottej, villa, bezak, mashina, tanga, salyut, lot) sovg'a qiladi** — `docs/chat/SOVGA-51.md` (2026-12-08, egasi; 50 bilan birga, avval 51)
- [ ] **52. "Tunda shahar" Reels + komment konkursi (eng ko'p like — yangi narsa yasab sovg'a)** — `docs/chat/VIDEO-52.md` (2026-12-08, egasi; kliplar Claude Code, montaj chatda; sovg'ani berish 51 dan keyin)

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
