/* 49-qadam (egasi, 2026-12-08): BARCHA narxlar 2 baravar arzon — tanga, Stars, tanga paketlari. Hammasi shu bitta migratsiyada.
   - Tanga va so'm: `private.round_price(x × 0,5)` (1 000 gacha — 10, 1 000–9 999 — 50, 10 000 dan — 500 qadam; o'rtada — juftga).
   - Stars: butun songa yaxlitlanadi, kamida 1 ⭐. Premium bezaklarda `price_uzs` = ⭐ × starsRate (200) saqlanadi.
   - Tanga paketlarida tanga soni o'zgarmaydi (5 000 → 25 ⭐, 12 000 → 50 ⭐, 28 000 → 100 ⭐). `starsMin` 50 → 25.
   - Admin qo'lda qo'ygan narxlar ham (istisnosiz). Chegirma foizlari, to'plam chegirmasi (20%) va MUKOFOTLAR
     (kunlik bonus, referal, asoschi, xazina, kanal, hovli g'olibi) o'zgarmaydi. Eski buyurtma va to'lovlar tarixi o'zgarmaydi.
   - Bezak levellari o'zgarmaydi: avtomatik level chegaralari ham yarmiga (75/150/325/725 → 40/80/160/360); yangi narxdan chiqqan
     level eskisidan farq qilsa — tovar leveli qo'lda qo'yilgan deb belgilanadi (`level_auto = false`).
   Mijozdagi standartlar: packages/shared/src/{catalog,pricing,premium,premiumDecor}.ts (test bir xilligini tekshiradi). */
set check_function_bodies = off;

create function private.half_stars(n numeric) returns int language sql immutable set search_path = '' as $$ select greatest(1, round(n / 2))::int $$;
create function private.half_price(n numeric) returns int language sql immutable set search_path = '' as $$ select private.round_price(n * 0.5) $$;
/* jsonb obyektidagi hamma son qiymatlarni yarmiga ({"2":150,...} kabi). */
create function private.half_map(m jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_object_agg(k, case when jsonb_typeof(v) = 'number' and (v #>> '{}')::numeric > 0 then to_jsonb(private.half_price((v #>> '{}')::numeric)) else v end), '{}'::jsonb)
  from jsonb_each(m) e(k, v)
$$;
/* Ro'yxatdagi har elementning `stars` maydoni yarmiga (villalar, kottejlar). */
create function private.half_list_stars(a jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(case when jsonb_typeof(d -> 'stars') = 'number' then jsonb_set(d, '{stars}', to_jsonb(private.half_stars((d ->> 'stars')::numeric))) else d end order by i), '[]'::jsonb)
  from jsonb_array_elements(a) with ordinality x(d, i)
$$;
/* Tanga paketi: tanga soni o'sha, so'm va Stars yarmi. */
create function private.half_packs(a jsonb) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(d
    || case when jsonb_typeof(d -> 'uzs') = 'number' then jsonb_build_object('uzs', private.half_price((d ->> 'uzs')::numeric)) else '{}'::jsonb end
    || case when jsonb_typeof(d -> 'stars') = 'number' then jsonb_build_object('stars', private.half_stars((d ->> 'stars')::numeric)) else '{}'::jsonb end order by i), '[]'::jsonb)
  from jsonb_array_elements(a) with ordinality x(d, i)
$$;

-- ---------- Tanga: uy leveli (kuchaytirish) ----------
update public.settings set value = jsonb_set(value, '{tier}', private.half_map(value -> 'tier')) where key = 'coins' and jsonb_typeof(value -> 'tier') = 'object';

-- ---------- Premium: uylar (so'm), tur qo'shimchasi, salyut (so'm va tanga), paketlar, villalar, kottejlar, starsMin ----------
update public.settings set value = value
  || case when jsonb_typeof(value -> 'house') = 'object' then jsonb_build_object('house', private.half_map(value -> 'house')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'typeAdd') = 'object' then jsonb_build_object('typeAdd', private.half_map(value -> 'typeAdd')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'salute') = 'object' then jsonb_build_object('salute', (value -> 'salute') || private.half_map((value -> 'salute') - 'hours')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'packs') = 'array' then jsonb_build_object('packs', private.half_packs(value -> 'packs')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'villas') = 'array' then jsonb_build_object('villas', private.half_list_stars(value -> 'villas')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'designs') = 'array' then jsonb_build_object('designs', private.half_list_stars(value -> 'designs')) else '{}'::jsonb end
  || '{"starsMin":25}'::jsonb
where key = 'premium';

-- ---------- So'mdagi eski narxlar (uchastka, yorliq, level, tijorat, kengaytirish, ko'cha nomi) ----------
update public.settings set value = value
  || case when jsonb_typeof(value -> 'base') = 'object' then jsonb_build_object('base', private.half_map(value -> 'base')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'label') = 'object' then jsonb_build_object('label', private.half_map(value -> 'label')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'tierUp') = 'object' then jsonb_build_object('tierUp', private.half_map(value -> 'tierUp')) else '{}'::jsonb end
  || case when jsonb_typeof(value -> 'commerce') = 'object' then jsonb_build_object('commerce', private.half_map(value -> 'commerce')) else '{}'::jsonb end
  || private.half_map(jsonb_strip_nulls(jsonb_build_object('expansion', value -> 'expansion', 'streetName', value -> 'streetName')))
where key = 'prices';

-- ---------- Nik lavhasi joylari (so'm) ----------
update public.nick_spots set price_uzs = private.half_price(price_uzs) where price_uzs > 0;

-- ---------- Bezaklar, mashinalar, Palma bezaklari (oddiy, lyuks, mavsumiy, yashirin va arxivdagilar ham) ----------
update public.decor_catalog set price_coins = private.half_price(price_coins) where price_coins > 0;
update public.decor_catalog set price_uzs = case when is_premium
    then private.half_stars(price_uzs / greatest(1, private.num('premium.starsRate', 200))) * greatest(1, private.num('premium.starsRate', 200))::int
    else private.half_price(price_uzs) end
  where price_uzs > 0;

-- ---------- Level: chegaralar yangi narxlarga; har tovar leveli avvalgidek qoladi ----------
create or replace function private.level_for_price(p_coins int, p_id text) returns int language sql immutable set search_path = '' as $$
  select case when p_id = 'sign_nick' then 1 when p_id like 'lux\_%' then 5
    when p_coins <= 40 then 1 when p_coins <= 80 then 2 when p_coins <= 160 then 3 when p_coins <= 360 then 4 else 5 end
$$;
update public.decor_catalog c set level_auto = false where c.level_auto and c.min_level <> private.auto_level(c.price_coins, c.id, c.spots);

-- ---------- starsMin sukuti ham 25 (sozlamada kalit bo'lmasa — sayt/bot `STARS_MIN` bilan bir xil) ----------
create or replace function private.stars_price_v25(p_kind text, p jsonb, p_uzs int) returns int language sql stable set search_path = '' as $$
  select case when v >= private.num('premium.starsMin', 25) then v end
  from (select case when p_kind = 'coins' then (private.pack(case when (p ->> 'pack') ~ '^[1-9]$' then (p ->> 'pack')::int end) ->> 'stars')::int else private.stars_of(p_uzs) end as v) x
$$;

revoke all on function private.half_stars(numeric), private.half_price(numeric), private.half_map(jsonb), private.half_list_stars(jsonb), private.half_packs(jsonb),
  private.level_for_price(int, text), private.stars_price_v25(text, jsonb, int) from public, anon, authenticated;
select private.apply_grants();
