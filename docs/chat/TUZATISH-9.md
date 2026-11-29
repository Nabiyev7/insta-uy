# 22-qadam — Tuzatish 9: admin katalog rasmlari, yangi reyting

> Egasi (2026-11-30). Namuna: `docs/chat/reyting-namuna.png`. Bu qadam kichik — 20 va 21-qadamlardan **oldin** bajarilsa ham bo'ladi (ular bilan bog'liq emas).

## A. Admin → Katalog: bezak rasmlari ko'rinmayapti
**Sabab (tekshirildi):** admin rasmni `${VITE_SITE_URL}/assets/decor/<model>.webp` dan oladi (`apps/admin/src/sections/DecorForm.tsx` → `imageOf`), ya'ni `https://citylanduz.pages.dev/...`. Lekin `apps/admin/public/_headers` dagi CSP'da `img-src 'self' data: blob: https://*.supabase.co` — **sayt domeni yo'q**, brauzer rasmni bloklaydi. Fayllarning o'zi joyida (`apps/web/public/assets/decor/*.webp`, 76 ta).
**Tuzatish:**
1. Admin CSP `img-src` ga sayt domenini qo'sh (`https://citylanduz.pages.dev`; agar keyin o'z domen ulansa — u ham). Qiymatni qo'lda emas, `VITE_SITE_URL` bilan bir xil bo'lishini tekshiradigan kichik test yoki build-tekshiruv qo'sh.
2. Rasm topilmasa (`onError`) — singan belgi o'rniga kulrang plashka + modelning bosh harfi.
3. Katalogdagi har bir `model_id` uchun `assets/decor/<model>.webp` borligini tekshiradigan test (yo'q bo'lsa — test yiqilsin va qaysi modelligini aytsin).
4. Ishlab chiqarishga chiqqach admin'da Katalog sahifasini ochib, rasmlar ko'rinishini skrinshot bilan tasdiqla.

## B. Reyting oynasi — soddalashtirish va yaxshilash
Fayllar: `apps/web/src/ui/SocialPanels.tsx` (`RankPanel`), `apps/web/src/app/i18n.ts`, `api_rankings` (yangi migratsiya; oxirgi ta'rif `0023_social.sql` da).

**Olib tashlanadi:**
- "Eng faol mahallalar" bo'limi — oynadan ham, `api_rankings` dan ham (`districts`). Boshqa joyda ishlatilsa — o'sha joy buzilmasin, tekshir.
- "ball: level + bezaklar" izohi (`scoreHint`) va **ball raqami** (355, 50) — foydalanuvchiga tushunarsiz.
- "Haftaning hovlisi" uzun matni (`yardHow`) oynadan — 1 qatorga qisqaradi (pastga qara).

**Admin va xodimlar reytingda ko'rinmaydi:** `role in ('admin','moderator')` bo'lgan profillarning uylari va takliflari `houses`, `popular`, `inviters` ro'yxatlariga **kirmaydi** (hozir @citylanduz 1-o'rinda turibdi). Admin uyi shaharda qoladi — faqat reytingdan chiqadi. Testga qo'sh: admin uyi har qanday ball/yurak bilan ham ro'yxatda yo'q.

**Yangi ko'rinish (namuna `reyting-namuna.png`):**
1. Tepada **"Haftaning hovlisi" kartochkasi**: kubok belgisi, oxirgi g'olib niki (bosilsa — uyiga uchadi), ostida bir qator "Har dushanba · g'olibga {n} tanga" (n — sozlamadan, `yardWinner`). G'olib hali yo'q bo'lsa: "Birinchi g'olib — dushanba".
2. **3 ta tab** (seg tugma): `♥ Mashhur` (yurak bo'yicha) · `✦ Hashamatli` (hozirgi ball bo'yicha tartib, lekin ball ko'rsatilmaydi) · `👥 Taklif` (taklif qilganlar). Bir vaqtda bitta ro'yxat. Oxirgi tanlangan tab eslab qolinadi.
3. **Top-3 shohsupa**: o'rtada 1-o'rin (oltin, kattaroq), chapda 2 (kumush), o'ngda 3 (bronza); ostida nik va ko'rsatkich.
4. **4–20-o'rinlar ro'yxati**: o'rin · nik · level belgisi (`L1–L5`) · ko'rsatkich (Mashhur: ♥ soni; Hashamatli: bezaklar soni, masalan "✦ 12"; Taklif: do'stlar soni). Nik bosilsa — uyga uchadi (taklifchilarda — uyi bo'lsa).
5. **Pastda "Siz" qatori** (yopishqoq): foydalanuvchining shu tabdagi o'rni va kichik maslahat ("yana 4 ♥ → 20-o'rin"). Top-20 ichida bo'lsa — ro'yxatdagi qatori ajratib ko'rsatiladi, pastki qator chiqmaydi. Uyi yo'q bo'lsa — "Uy oling — reytingga kirasiz". Buning uchun `api_rankings` ga (yoki alohida `my_rank`) joriy foydalanuvchi o'rni qo'shiladi; anonim foydalanuvchida bu qism bo'lmaydi.
6. **Bo'sh holat** do'stona: Mashhur — "Hali yurak yo'q. Do'stlaringizni chaqiring — birinchi bo'ling"; Taklif — "Birinchi taklifchi bo'ling · har do'st +{referral} tanga".
7. Telefon (360px) va yotiq ekranda sig'sin; uzun nik "…" bilan qisqaradi; ranglar mavjud dark panel uslubida (oltin `#f2c14e`).

## Yakun
Tekshiruvchi → PLAN "Holat" → ISHLAR `[x]` → commit `fix: 22-qadam — admin katalog rasmlari (CSP), yangi reyting`. Ishlab chiqarishga chiqarish — egasidan so'ra.
