# 30-qadam — 3 ta yangi premium uy (dizaynli): villa, shale, saroy (2026-12-01)

> **Egasi tasdiqladi.** Namunalar: `docs/chat/premium-yangi/*-v3.png` (kun/tun). Blender: `blender/uslub-v2.blend` → sahna **"Premium uylar"**, kolleksiyalar `P1_villa`, `P2_shale`, `P3_saroy`, kod matni `premium_lib` (geometriya shu yerda; hozirgi kit uslubiga ko'chirish uchun manba).
> Uchastka o'lchami: **30×42 (villa turi)**, old tomoni −Y (boshqa uylardek). Bosh reja qulfiga tegilmaydi — faqat mavjud villa turidagi bo'sh uchastkalarga quriladi.
> Saytga chiqarishdan oldin **egasidan so'ra**.

## Narxlar (egasi belgiladi)
| Kod | Nomi (uz / ru) | Narx |
|---|---|---|
| `p_villa` | Zamonaviy villa / Современная вилла | **150 ⭐** |
| `p_shale` | Tog‘ shaleti / Горное шале | **150 ⭐** |
| `p_saroy` | Ichki hovlili saroy / Дворец с внутренним двором | **100 ⭐** |
- Narxlar `settings.premium.designs` da (`{id, stars, uzs, enabled, limit, bonusCoins}`); adminda o'zgartiriladi. `uzs` (karta keyin) = stars × `starsRate` (hozir 200) — faqat ko'rsatish uchun.
- **Sukut bo'yicha o'chiq qo'shimchalar** (egasi xohlasa adminda yoqadi, kodda tayyor tursin): ochilish chegirmasi (mavjud chegirma tizimi), `bonusCoins` (0), `limit` — dona cheklovi (null = cheksiz).
- Faqat Stars bilan (tanga bilan sotilmaydi). Pulga olingan narsa — level cheklovi yo'q, bir nechta uy olish mumkin (mavjud qoida).

## 1. Modellar (Blender → sayt)
- Har kolleksiyadan uy va hovli narsalarini GLB'ga eksport qil (`npm run models` yo'liga qo'sh). **Kirmaydi:** uchastka maysasi, g'isht devor, trotuar, yo'l (`*_maysa`, `*_d_*`, `*_trotuar`, `*_yol`) — ular saytda allaqachon chiziladi.
- Mavjud kit uslubi va material tizimiga moslashtir (`kit_core` ranglari, `M_GLOW` — tunda yonadigan oynalar/LED/olov/suv). Poligonlar soni 5-level uydan ko'pi bilan ~1,5 baravar; telefonda FPS tushmasin (perf testi).
- Old tomoni, o'q va o'lcham mavjud villa uchastkasiga aniq tushsin; devor/darvoza joyi uchastka darvozasiga mos.
- **Harakat (yengil, kodda):** shale mo'risidan tutun, gulxan olovi miltillashi, jakuzi bug'i; saroy favvorasi; villa basseyni suvi. Kuchsiz telefonda o'chadi.
- Kechasi: oynalar, LED, fonarlar yonadi (mavjud tun rejimi bilan).
- Do'kon va uy oynasi uchun ikonka/rasm: `render_icons.py` bilan (kun ko'rinishi, 3/4 burchak).

## 2. Sotib olish
- Bo'sh **villa** uchastkasi oynasida (hozirgi `BuyPlot`): "Level 1–5" yonida **"Dizaynli uylar"** bo'limi — 3 ta karta (rasm, nom, narx ⭐, "Ko‘rish" — 3D oldindan ko'rish shu uchastkada, "Olish" — botda Stars to'lovi). Hovli turidagi uchastkada bu bo'lim ko'rinmaydi (yoki "villa uchastkasini tanlang" maslahati).
- Do'konning **Premium** tabida ham "Dizaynli uylar" kartalari → bosilganda eng yaqin bo'sh villa uchastkasiga olib boradi.
- Bot to'lov kodi mavjud uslubda (masalan `hd_<plot>_<design>`), to'lovdan keyin uy darhol quriladi va tabrik oynasi chiqadi. Bir uchastkani bir vaqtda ikki kishi sotib ololmasin (mavjud himoya).
- Dizaynli uy leveli: **"Premium"** (1–5 shkalasiga kirmaydi, kuchaytirish tugmasi chiqmaydi); bezash nuqtalari uyga mos (basseyn, gulxan, favvora joylari band — kod bilan belgilanadi).
- Nik yorlig'ida oltin **⭐** belgisi (premium uy egasi).
- Reyting "Hashamatli" tabida premium uy yuqori ball oladi (mavjud formulaga `design` qo'shimchasi, adminda o'zgaradi).

## 3. Admin
- "Premium" bo'limida 3 dizayn: yoqish/o'chirish, narx ⭐, limit, bonus tanga, sotilganlar soni.
- `premium_house_enabled` bayrog'i: dizaynli uylar alohida bayroq bilan (`premium_designs_enabled`), sukut — **o'chiq**; egasi saytga chiqqandan keyin yoqadi.

## 4. Tekshiruv
- Testlar (narx, limit, bir uchastkaga ikki xarid, uy turi mosligi, ⭐ belgisi), e2e: sinov rejimida (tester) sotib olish oqimi oxirigacha; telefon o'lchamida skrinshotlar (uchastka oynasi, do'kon kartasi, kun va tun ko'rinishi) → `docs/chat/premium-yangi/sayt-*.png`.
- Instagram postlari uchun kadrlar: har uy kunduzi va kechasi (Foto rejimidan) → `docs/insta/kadrlar/premium-*.jpg`.

## Yakun
Tekshiruvchi → PLAN "Holat", ISHLAR `[x]`, HISOBOT (egasiga: adminda qanday yoqish, narxni qanday o'zgartirish) → commit `feat: 30-qadam — dizaynli premium uylar (villa, shale, saroy)`. Saytga chiqarish — egasidan so'rab; chiqqach bayroqni egasi o'zi yoqadi.
