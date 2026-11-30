/** FAQ, qoidalar, maxfiylik. Ochilishdan oldin huquqshunos ko'rib chiqishi kerak (PLAN §10). */
import type { Lang } from '../../../../packages/shared/src/index.ts';

export type Doc = Readonly<Record<Lang, readonly (readonly [string, readonly string[]])[]>>;

/** Yordam (23-qadam: 6–8 savol, har javob 1–2 jumla). `{tiers}`, `{referral}` — sozlamadan (HelpPanel to'ldiradi), qo'lda yozilmaydi. */
export const FAQ: Doc = {
  uz: [
    ['Uyni qanday olaman?', ["Bio'dagi havola → Telegram bot → Instagram nikingiz → «Shu yerda uy qurish». 1 kishiga 1 ta bepul uy."]],
    ['Uyni qanday kuchaytiraman?', ['Tanga bilan: {tiers}. Bezaklar uy levelga qarab ochiladi.']],
    ['Pullik narsalar', ['Pulga olingan bezak va premium uylarda level cheklovi yo‘q. Bir nechta uy olish mumkin.']],
    ['Uyim joyi o‘zgaradimi?', ['Yo‘q — joy, ko‘cha va raqam doimiy.']],
    ['Tanga qanday topiladi?', ['Har kuni kirish, kanalga obuna, do‘st taklifi (+{referral}), «Haftaning hovlisi». Tanga pulga almashtirilmaydi.']],
    ['Qanday kiraman?', ['Botda «Shahar» tugmasi — sayt Telegram ichida o‘zi kiradi. Brauzer uchun botdagi «Brauzerda ochish».']],
    ['Nikimni kimdir olgan', ['Botda «Bu nik meniki» → Instagram skrinshoti. Admin tekshiradi.']],
    ['O‘yin qotyapti', ['Menyu → Sozlamalar → Sifat: Past, keyin sahifani yangilang.']],
  ],
  ru: [
    ['Как получить дом?', ['Ссылка в био → Telegram-бот → ваш ник в Instagram → «Построить дом здесь». Один бесплатный дом на человека.']],
    ['Как улучшить дом?', ['За монеты: {tiers}. Украшения открываются по уровню дома.']],
    ['Платное', ['У украшений за деньги и премиум-домов нет ограничения по уровню. Можно купить несколько домов.']],
    ['Изменится ли место дома?', ['Нет — участок, улица и номер постоянные.']],
    ['Как получить монеты?', ['Ежедневный вход, подписка на канал, приглашение друзей (+{referral}), «Двор недели». Монеты не обмениваются на деньги.']],
    ['Как войти?', ['Кнопка «Город» в боте — сайт откроется в Telegram и войдёт сам. Для браузера — «Открыть в браузере» в боте.']],
    ['Мой ник занят', ['В боте «Это мой ник» → скриншот Instagram. Админ проверит.']],
    ['Тормозит', ['Меню → Настройки → Качество: Низкое, затем обновите страницу.']],
  ],
};

export const RULES: Doc = {
  uz: [
    ['Virtual uy nima', ['Uy — virtual narsa, faqat shu saytdagi ko‘rinish. U haqiqiy mulk, qimmatli qog‘oz yoki investitsiya emas.', 'Uyni pulga qayta sotish kafolatlanmaydi; sovg‘a qilish mumkin.']],
    ['Xulq', ['Haqorat, kamsitish, tahdid, yolg‘on shaxs, reklama-spam taqiqlanadi.', 'Nik o‘zingizniki bo‘lishi kerak. Birovning nikini olgan uy bo‘shatiladi.', 'Bilbordda boshqa brend logotipi — faqat ruxsat bilan.']],
    ['To‘lov va qaytarish', ['Telegram Stars bilan to‘lov — raqamli tovar (tanga, bezak, salyut), botda to‘lanadi va darhol beriladi. Muammo bo‘lsa — botda /paysupport. Asossiz qaytarish yo‘q; xato bizdan bo‘lsa, admin Stars’ni qaytaradi.', 'To‘lov xizmat ko‘rsatilgach yakunlanadi. Xizmat bizning aybimiz bilan ko‘rsatilmasa — pul to‘liq qaytariladi.', 'Ko‘cha nomi yoki reklama moderatsiyadan o‘tmasa — tuzatish yoki pulni qaytarish tanlanadi.', 'Foydalanilgan bezak va darajalar uchun pul qaytarilmaydi.']],
    ['Faolsizlik', ['Bepul uy egasi 3 oy kirmasa, Telegram orqali ogohlantirishdan 14 kun keyin uy bo‘shatiladi. Nishonlar odamda qoladi. Pulga olingan uylar bo‘shatilmaydi.']],
    ['Tanga', ['Tanga — virtual, pulga almashtirilmaydi va qaytarilmaydi. Tangani boshqa odamga o‘tkazib bo‘lmaydi; aldash (soxta akkauntlar) uchun tanga va akkaunt bloklanadi.']],
    ['Ko‘chirish', ['Uy joyi o‘zgarmaydi. Favqulodda holatda faqat rozilik bilan, teng yoki yaxshiroq joyga va bonus bilan.']],
    ['Loyiha yopilsa', ['Kamida 30 kun oldin e’lon qilinadi, yangi to‘lovlar to‘xtatiladi, uyingiz rasmini yuklab olishingiz mumkin. Faol ijaraning (bilbord va h.k.) qolgan qismi qaytariladi.']],
    ['Akkaunt', ['Qoidabuzarlik uchun ogohlantirish, yozuvni o‘chirish yoki bloklash qo‘llanadi. Norozilik — Telegram yordam orqali.']],
  ],
  ru: [
    ['Что такое виртуальный дом', ['Дом — виртуальный объект на этом сайте. Это не недвижимость, не ценная бумага и не инвестиция.', 'Перепродажа за деньги не гарантируется; дом можно подарить.']],
    ['Поведение', ['Запрещены оскорбления, дискриминация, угрозы, чужая личность и спам.', 'Ник должен быть вашим. Дом на чужой ник освобождается.', 'Чужие логотипы на билбордах — только с разрешения.']],
    ['Оплата и возврат', ['Оплата Telegram Stars — цифровой товар (монеты, украшения, салют), оплачивается в боте и выдаётся сразу. Если проблема — /paysupport в боте. Без оснований возврата нет; если ошибка с нашей стороны, админ вернёт Stars.', 'Если услуга не оказана по нашей вине — деньги возвращаются полностью.', 'Если название улицы или реклама не прошли модерацию — исправление или возврат.', 'За использованные украшения и уровни возврата нет.']],
    ['Неактивность', ['Если владелец бесплатного дома не заходит 3 месяца, дом освобождается через 14 дней после предупреждения в Telegram. Значки остаются. Платные дома не освобождаются.']],
    ['Монеты', ['Монеты виртуальные, не обмениваются на деньги и не возвращаются. Монеты нельзя передать другому игроку; за обман (фейковые аккаунты) монеты и аккаунт блокируются.']],
    ['Перенос', ['Место дома не меняется. В исключительном случае — только с согласия, на равное или лучшее место и с бонусом.']],
    ['Если проект закроется', ['Объявим минимум за 30 дней, остановим оплату, можно будет скачать изображение дома. Остаток активной аренды возвращается.']],
    ['Аккаунт', ['За нарушения — предупреждение, удаление текста или блокировка. Обжалование — через помощь в Telegram.']],
  ],
};

export const PRIVACY: Doc = {
  uz: [
    ['Nimani saqlaymiz', ['Telegram ID va ismingiz (kirish shu orqali), Instagram niki, uy yozuvi, avatar. Yangi akkauntlarda parol yo‘q.', 'To‘lovda — summa va tranzaksiya raqami (karta ma’lumoti saqlanmaydi).', 'Spamga qarshi — IP manzilning kalitlangan xeshi, qisqa muddat.']],
    ['Nima ochiq', ['Nik, uy yozuvi, uy ko‘rinishi, nishonlar hammaga ko‘rinadi. Ko‘p o‘yinchida joylashuvingiz (shahar ichida) va mahalla chati ko‘rinadi.']],
    ['O‘chirish', ['Uyim → Akkauntni o‘chirish. Profil, chat xabarlari, Telegram bog‘lanishi va shaxsiy ma’lumot darhol o‘chadi, uy bo‘shaydi; moliyaviy yozuvlar shaxssiz qoladi.', 'O‘chirilgan akkaunt ma’lumoti yangi zaxira nusxalarga kirmaydi; eski nusxalar faqat favqulodda tiklash uchun yopiq saqlanadi.', 'Saytda shaxsiy (yopiq) xabar yo‘q — faqat ochiq chat.']],
    ['Uchinchi tomonlar', ['Supabase (baza), Cloudflare (hosting), Telegram (bot, zaxira nusxa adminga), xatolar monitoringi. Ma’lumot sotilmaydi.', 'Anonim tashrif statistikasi (Cloudflare) yig‘iladi — cookie’siz, shaxsingiz aniqlanmaydi.']],
  ],
  ru: [
    ['Что храним', ['Telegram ID и имя (вход через бот), ник Instagram, подпись дома, аватар. У новых аккаунтов пароля нет.', 'При оплате — сумма и номер транзакции (данные карты не хранятся).', 'Против спама — хеш IP-адреса, недолго.']],
    ['Что видно всем', ['Ник, подпись, вид дома, значки. В мультиплеере — положение в городе и чат махалли.']],
    ['Удаление', ['Мой дом → Удалить аккаунт. Профиль, сообщения чата, связь с Telegram и личные данные удаляются сразу, дом освобождается; финансовые записи обезличиваются.', 'Данные удалённого аккаунта не попадают в новые резервные копии; старые копии хранятся закрыто только для аварийного восстановления.', 'Личных (закрытых) сообщений на сайте нет — только открытый чат.']],
    ['Третьи стороны', ['Supabase (база), Cloudflare (хостинг), Telegram (бот, резервная копия админу), мониторинг ошибок. Данные не продаются.', 'Собирается анонимная статистика посещений (Cloudflare) — без cookie, личность не определяется.']],
  ],
};
