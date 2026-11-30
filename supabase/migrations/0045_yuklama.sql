/* 20-qadam (D, 7-qadam): yuklamani taqsimlash.
   Kunlik faollik (`daily_active`, `last_seen`) endi har odamdan alohida `my_ping` bilan emas — jonli server har 3 daqiqada
   bitta to'plam bo'lib yozadi: [{ "u": user_id, "d": [0, 3, 7] }, …]. Jonli serverga ulanmaganlar uchun `my_ping` (kuniga bir marta) qoladi. */
set check_function_bodies = off;

create function public.svc_presence(p_rows jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare v_n int;
begin
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) > 5000 then perform private.fail('bad_format'); end if;
  with raw as (
    -- Tur o'zgartirish faqat format tekshirilgandan keyin (CASE ichida): noto'g'ri qator xato bermaydi, e'tiborsiz qoladi.
    select case when r ->> 'u' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then (r ->> 'u')::uuid end as user_id,
           case when d.v ~ '^[0-9]{1,2}$' then d.v::int end as district_id
    from jsonb_array_elements(p_rows) r
    cross join lateral (select '0' as v union select x from jsonb_array_elements_text(case when jsonb_typeof(r -> 'd') = 'array' then r -> 'd' else '[]' end) x) d
  ), ok as (
    select distinct raw.user_id, raw.district_id from raw join public.profiles p on p.user_id = raw.user_id and not p.is_banned
    where raw.district_id between 0 and 12
  ), seen as (
    update public.profiles set last_seen = now() where user_id in (select user_id from ok) and last_seen < now() - interval '1 hour' returning 1
  )
  insert into public.daily_active (day, user_id, district_id) select current_date, user_id, district_id from ok on conflict do nothing;
  select count(distinct (r ->> 'u')) into v_n from jsonb_array_elements(p_rows) r;
  return v_n;
end $$;

select private.apply_grants();
