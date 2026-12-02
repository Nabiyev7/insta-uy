# 36-qadam — Binolar auksioni (Telegram bot orqali) (egasi, 2026-12-02)

> Eski g'oya: `KEYINGI.md` → "Noyob obyektlar". Bu fayl ustun. Saytga chiqarish — egasidan so'rab.

## Nima sotiladi
- Shahardagi **tayyor qurilgan binolar** — har biri **bitta**, bitta egasi. Masalan maktab.
- Bino **o'zgartirilmaydi va unga bezak qo'shilmaydi.**
- Hozir sotuvga: **ijtimoiy binolar** (maktab, kasalxona, o't o'chirish, teatr, stadion, univermag, bozor, mahalla markazlaridagi binolar) va **tijorat joylari** (do'kon, kafe, bank, choyxona va h.k.).
- **Keyin qayta loyihalanadi** (hozir sotuvga chiqmaydi, kod tayyor tursin): biznes markazi va minoralari, davlat binolari. Hokimiyat, masjid, sud — keyin egasi hal qiladi (hozir `sotilmaydi`).
- Qaysi bino sotuvda — **admin belgilaydi** (har bino uchun bayroqcha). Binolar keyin qayta chizilsa ham tizim ishlayversin (lot bino ID'siga bog'langan).

## Egasi nima oladi
- **Abadiy** egalik.
- Bino ustida **katta oltin nik** + kirishda **"Egasi: @nik" oltin lavhasi**.
- Binoni bosganda — egasining **Instagram havolasi** (egasi kiritadi, faqat instagram.com).
- **Bino nomi** — o'zi beradi (so'z filtri, uzunlik cheklovi; admin o'zgartira oladi). Masalan "Azizbek maktabi".

## Jarayon
1. **So'rov.** Saytda binoni bosganda va botda: "Sotib olmoqchiman" tugmasi (faqat Telegram bilan kirgan va uyi bor foydalanuvchi). Bir odam — bir binoga bitta so'rov; bekor qilish mumkin. Bino kartasida "N/15 so'rov".
2. **15 ta so'rov** to'planganda (son adminda o'zgaradi) → **adminga bot xabari**: "Maktab — 15 so'rov. Boshlang'ich narx kiriting". Admin botda yoki admin panelda narx (⭐) kiritadi → auksion ochiladi.
3. **Auksion — 1 kun** (muddat adminda; standart 24 soat). Ochilganda **so'rov qoldirgan hammaga** bot xabari + kanal posti (@citylanduz): bino rasmi, boshlang'ich narx, tugash vaqti.
4. **Stavka oldindan Stars bilan to'lanadi.** Botda "Stavka qo'yish" → narx (joriy + kamida **10 ⭐**, qadam adminda o'zgaradi) → Stars to'lovi → stavka qabul qilinadi.
5. **Oshirib yuborishsa** — oldingi stavka egasiga **pul darhol avtomatik qaytadi** (Stars refund) va xabar: "Maktabga @nik 230 ⭐ qo'ydi. Qayta oshirasizmi?" + "Oshirish" tugmasi. Shu tarzda davom etadi.
6. **Tugash:** oxirgi 5 daqiqada stavka tushsa — muddat +5 daqiqa (cho'zish). Tugashiga 1 soat qolganda ishtirokchilarga eslatma.
7. **G'olib:** bino unga o'tadi, oltin nik va lavha darhol paydo bo'ladi; g'olibga tabrik + "nom va Instagram havolasini kiriting"; kanalga "@nik Maktabni 450 ⭐ ga sotib oldi!" posti; qolgan ishtirokchilarga natija.
8. **Stavka bo'lmasa:** g'olibsiz yopiladi; admin tanlaydi: narxni pasaytirib qayta ochish / keyinga qoldirish.

## Qoidalar va himoya (Claude o'zi qo'shdi — egasi o'zgartirishi mumkin)
- O'z stavkasini o'zi oshirmaydi (allaqachon yetakchi bo'lsa).
- Bir vaqtda ikki to'lov — server navbat bilan tekshiradi; kech qolgan yoki past stavka **avtomatik qaytariladi** (`pre_checkout_query` da rad yoki to'lovdan keyin refund).
- Admin auksionni bekor qilsa — **hamma stavkalar qaytadi**.
- Ochiq tarix: binoda va botda stavkalar ro'yxati (nik, narx, vaqt).
- Qoidalar matni botda va saytda: "Oshirib yuborilsa, pulingiz Stars bo'lib darhol qaytadi".
- Admin panel: lotlar ro'yxati (so'rovlar soni, holat), narx kiritish, auksion muddati, qadam, bekor qilish, g'olib, nom/havolani tahrirlash; sozlamalar `settings.auction`.
- Sinov rejimi (tester): sinov botida to'liq oqim e2e (so'rov → 15 → narx → stavka → oshirish → refund → g'olib).

## Keyin (hozir emas)
- Bino egasini boshqaga sotish (qayta sotuv), "hoziroq sotib olish" narxi, minora (35) ni lot qilish, Palma orol obyektlari.

## Yakun
Testlar + typecheck, tekshiruvchi → PLAN "Holat" → ISHLAR [x] → HISOBOT (egasiga: admin'da qanday ishlatish) → commit `feat: 36-qadam — binolar auksioni`.
