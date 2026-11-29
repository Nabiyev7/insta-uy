# Tuzatish 8 — tartib, 9-post, foto ombori, yuklama (egasi bilan kelishilgan, 2026-11-30)

> Avval `CLAUDE.md`, `PLAN.md` ("Holat" yangilangan), `docs/chat/DAVOM.md`, `docs/chat/ISHLAR.md` ni o'qi. Qismlarga bo'lib bajar; har qismdan keyin tekshiruvchi, commit.

## A. Tartib (kichik)
1. Egasi bilan chat allaqachon o'zgartirdi (commit qilinmagan): `.gitignore` (`.dev.vars`, `Claude outputs/`, `prod.png`, `.agent/narx_*.json`, `github/`, `agents/`) va `PLAN.md` "Holat". Tekshir, kerak bo'lsa tuzat va commit qil.
2. **Instagram rasmlari bundan keyin gitga qo'shilmasin**: `.gitignore` ga `docs/insta/**/*.jpg` va `docs/insta/**/*.png`; `git rm -r --cached` bilan ularni indeksdan chiqar (fayllar kompyuterda qoladi). `README.md`, `izohlar.md`, `matnlar.md` gitda qoladi. `docs/insta/README.md` ga "rasmlar gitda emas — `npm run insta` bilan yasaladi" deb yoz. Tarixni qayta yozma (force push yo'q).
3. `.agent/prod/check.mjs` — ishlab chiqarishni tekshiruvchi yordamchi skript: `e2e/` ga ko'chirib (`e2e/prod-check.mjs`) commit qil yoki keraksiz bo'lsa `SAVOLLAR.md` ga yoz.
4. `agents/` — sayt kodiga ulanmagan va AI API ishlatmaydi; `.gitignore` da. Unga tegma, o'qima (token sarflamaslik uchun).

## B. 9-post — "Sovg'alar shkalasi" → tanga shkalasi
- Do'st taklifi endi tanga: har do'st **+500**, bosqichlar **3 → +2 000, 10 → +6 000, 25 → +15 000, 50 → +40 000** (bir martalik). Qiymatlarni koddan/bazadan ol (adminda o'zgargan bo'lishi mumkin).
- Slaydlarni Foto rejimi uslubida qayta yasa (`npm run insta`), `matnlar.md` va `izohlar.md` dagi 9-post matnini yangila. Bezak ikonkalari o'rniga tanga belgisi va raqamlar.
- Natija: `docs/insta/09-*` + 3×3 ko'rinish; egasiga skrinshot.

## C. Foto ombori (`shots`) — avtomatik tozalash
- Kunlik cron: **30 kundan eski** rasmlar o'chiriladi (muddat admin sozlamasida, `shots_ttl_days`). Ishlatilayotgan (oxirgi 30 kunda ulashilgan) rasmga tegilmaydi.
- Admin panelda: ombor hajmi (MB), rasmlar soni, oxirgi tozalash vaqti; 80% to'lsa adminga bot xabari.
- Test: eski va yangi fayllar bilan.

## D. 7-qadam — yuklamani to'liq taqsimlash
- `YUKLAMA-PROMT.md` ni bajar, lekin **13-qadamda qilingan minimal qismni takrorlama** (avval `YUKLAMA-HISOBOT.md` va kodni tekshir, nima qolganini ro'yxat qil).
- Hozirgi arxitekturaga moslab: realtime server — Render (bepul), sayt — Cloudflare Pages, baza — Supabase. Asosiy maqsad: odamlar soni oshganda Supabase'ga so'rovlar deyarli o'smasin (umumiy snapshot + delta Cloudflare'dan, `my_ping` o'rniga realtime server batch, chat xonalari).
- Yuk sinovi: 1 000 virtual foydalanuvchi 10 daqiqa, natija `YUKLAMA-HISOBOT.md` da (oldin/keyin, bepul limitlarga nisbatan).
- Ishlab chiqarishga chiqarishdan oldin — lokal va sinov muhitida; ishlab chiqarishga yangilash egasining roziligi bilan (o'zgarishlarni sodda tilda tushuntir).

## Qabul sharti
- A–D bajarilgan; `npm test`, `npm run typecheck`, `npm run e2e`; tekshiruvchi ✅; `PLAN.md` "Holat"; `ISHLAR.md` (20-qadam va 7-qadam `[x]`); HISOBOT, SAVOLLAR; commit va push.
