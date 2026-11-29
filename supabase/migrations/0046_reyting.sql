/* 22-qadam (B): yangi reyting.
   - "Eng faol mahallalar" olib tashlandi; ball raqami ko'rsatilmaydi (faqat tartib uchun).
   - Admin va xodimlar (admin, moderator) uylari va takliflari reytingga kirmaydi — uylari shaharda qoladi.
   - Har ro'yxat 20 ta: mashhur (yurak), hashamatli (ball bo'yicha; ko'rsatkich — bezaklar soni), taklif (do'stlar).
   - `my_rank` — kirgan odamning har tabdagi o'rni va 20-o'ringa qancha qolgani.
   Eslatma: 0045 raqami `20-yuklama` shoxchasida band (yuklama), shuning uchun bu 0046. */
set check_function_bodies = off;

/* Reytingga kiradigan uylar: egasi oddiy foydalanuvchi, uy egallangan. */
create function private.rank_houses() returns table (plot text, owner uuid, instagram text, tier int, hearts int, decor int, score int, claimed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.plot_id, s.owner, s.instagram, s.tier, s.hearts, coalesce(cardinality(s.decor), 0),
    (s.tier * 50 + case s.label when 'gold' then 60 when 'silver' then 25 else 0 end
      + coalesce((select sum(c.price_uzs) from unnest(s.decor) x join public.decor_catalog c on c.id = x), 0) / 1000)::int,
    s.claimed_at
  from public.plot_state s join public.profiles p on p.user_id = s.owner
  where s.status = 'owned' and p.role = 'user'
$$;

/* Taklif qilganlar: oddiy foydalanuvchi, do'sti uy olgan (referral_paid); birinchi uyi (bo'lsa) — bosilganda uchadi. */
create function private.rank_inviters() returns table (user_id uuid, nick text, n int, plot text, tier int, first_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.user_id, private.public_nick(r), count(*)::int,
    (select s.plot_id from public.plot_state s where s.owner = r.user_id and s.status = 'owned' order by s.claimed_at limit 1),
    (select s.tier from public.plot_state s where s.owner = r.user_id and s.status = 'owned' order by s.claimed_at limit 1),
    min(p.created_at)
  from public.profiles p join public.profiles r on r.user_id = p.referred_by
  where p.referral_paid and r.role = 'user'
  group by r.user_id
$$;

create or replace function public.api_rankings() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'popular', (select coalesce(jsonb_agg(jsonb_build_object('plot', plot, 'instagram', instagram, 'tier', tier, 'hearts', hearts)), '[]') from (
      select * from private.rank_houses() where hearts > 0 order by hearts desc, claimed_at limit 20) h),
    'houses', (select coalesce(jsonb_agg(jsonb_build_object('plot', plot, 'instagram', instagram, 'tier', tier, 'decor', decor)), '[]') from (
      select * from private.rank_houses() order by score desc, claimed_at limit 20) h),
    'inviters', (select coalesce(jsonb_agg(jsonb_build_object('nick', nick, 'n', n, 'plot', plot, 'tier', tier)), '[]') from (
      select * from private.rank_inviters() order by n desc, first_at limit 20) q))
$$;

/* Kirgan odamning o'rni har tabda: place (1..), value (yurak / bezak / do'st), need — 20-o'ringa yana qancha (faqat yurak va do'st).
   Uyi yo'q bo'lsa — popular/houses null; xodim (admin, moderator) — hammasi null (reytingda yo'q). */
create function public.my_rank() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles := private.me(); v_pop jsonb; v_lux jsonb; v_inv jsonb;
begin
  if me.role <> 'user' then return jsonb_build_object('staff', true); end if;
  -- Yuraksiz uy ro'yxatda ko'rinmaydi: o'rni hisoblanadi, lekin "yana N" — ro'yxatga kirish uchun.
  select jsonb_build_object('place', case when hearts > 0 then place end, 'value', hearts, 'need', case when place > 20 or hearts = 0 then greatest(1, coalesce(t20, 0) - hearts + 1) end) into v_pop
  from (select h.*, rank() over (order by h.hearts desc, h.claimed_at) as place,
          (select r.hearts from private.rank_houses() r where r.hearts > 0 order by r.hearts desc, r.claimed_at offset 19 limit 1) as t20
        from private.rank_houses() h where h.hearts > 0 or h.owner = me.user_id) x where x.owner = me.user_id order by place limit 1;
  select jsonb_build_object('place', place, 'value', decor) into v_lux
  from (select h.*, rank() over (order by h.score desc, h.claimed_at) as place from private.rank_houses() h) x where x.owner = me.user_id order by place limit 1;
  select jsonb_build_object('place', place, 'value', n, 'need', case when place > 20 then greatest(1, coalesce(t20, 0) - n + 1) end) into v_inv
  from (select i.*, rank() over (order by i.n desc, i.first_at) as place, (select n from private.rank_inviters() order by n desc, first_at offset 19 limit 1) as t20
        from private.rank_inviters() i) x where x.user_id = me.user_id;
  return jsonb_build_object('nick', private.public_nick(me), 'hasHouse', exists (select 1 from public.plot_state where owner = me.user_id and status = 'owned'),
    'popular', v_pop, 'houses', v_lux, 'inviters', v_inv);
end $$;

revoke all on function private.rank_houses() from public, anon, authenticated;
revoke all on function private.rank_inviters() from public, anon, authenticated;
select private.apply_grants();
