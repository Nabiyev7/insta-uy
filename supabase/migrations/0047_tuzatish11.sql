/* 25-qadam (Tuzatish 11):
   - `lively_min_total` — bosh ekrandagi hisoblagich shundan kam uyda ko'rsatilmaydi (o'rniga asoschi joylari).
   - `profiles.hide_rank` — egasi tanlagan akkaunt (masalan sinov akkaunti) reytingning hech bir ro'yxatida ko'rinmaydi.
     Kodga nik yozilmaydi: belgi Admin → Foydalanuvchilar'da qo'yiladi va audit jurnaliga yoziladi. */
set check_function_bodies = off;

insert into public.settings (key, value, is_public) values ('lively_min_total', '50', true) on conflict (key) do nothing;

alter table public.profiles add column hide_rank boolean not null default false;

create or replace function private.rank_houses() returns table (plot text, owner uuid, instagram text, tier int, hearts int, decor int, score int, claimed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.plot_id, s.owner, s.instagram, s.tier, s.hearts, coalesce(cardinality(s.decor), 0),
    (s.tier * 50 + case s.label when 'gold' then 60 when 'silver' then 25 else 0 end
      + coalesce((select sum(c.price_uzs) from unnest(s.decor) x join public.decor_catalog c on c.id = x), 0) / 1000)::int,
    s.claimed_at
  from public.plot_state s join public.profiles p on p.user_id = s.owner
  where s.status = 'owned' and p.role = 'user' and not p.hide_rank
$$;

create or replace function private.rank_inviters() returns table (user_id uuid, nick text, n int, plot text, tier int, first_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.user_id, private.public_nick(r), count(*)::int,
    (select s.plot_id from public.plot_state s where s.owner = r.user_id and s.status = 'owned' order by s.claimed_at limit 1),
    (select s.tier from public.plot_state s where s.owner = r.user_id and s.status = 'owned' order by s.claimed_at limit 1),
    min(p.created_at)
  from public.profiles p join public.profiles r on r.user_id = p.referred_by
  where p.referral_paid and r.role = 'user' and not r.hide_rank
  group by r.user_id
$$;

/* Yashirilgan odam: "Siz" qatori o'rniga "Siz reytingda ko'rsatilmaysiz" (hidden). */
create or replace function public.my_rank() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles := private.me(); v_pop jsonb; v_lux jsonb; v_inv jsonb;
begin
  if me.role <> 'user' then return jsonb_build_object('staff', true); end if;
  if me.hide_rank then return jsonb_build_object('hidden', true, 'nick', private.public_nick(me)); end if;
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

create or replace function public.admin_users(p_q text default '') returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require('users');
  return (select coalesce(jsonb_agg(q), '[]') from (select user_id as id, login, instagram, role, perms, badges, coins, is_banned as banned, hide_rank, telegram_id is not null as telegram, created_at, last_seen,
    (select count(*) from public.plot_state s where s.owner = profiles.user_id and s.status <> 'reserved') as plots
    from public.profiles where p_q = '' or login ilike p_q || '%' or instagram ilike p_q || '%' order by created_at desc limit 50) q);
end $$;

/* Yangi amal: hide_rank {hide: true/false} — faqat admin (moderator faqat ban/unban). Audit — umumiy oxirgi qatorda. */
create or replace function public.admin_user(p_id uuid, p_action text, p_data jsonb default '{}') returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.require('users'); target public.profiles; nick text;
begin
  select * into target from public.profiles where user_id = p_id;
  if target.user_id is null then perform private.fail('not_found'); end if;
  if me.role <> 'admin' and (p_action not in ('ban','unban') or target.role <> 'user') then perform private.fail('forbidden'); end if;
  case p_action
  when 'ban' then if target.user_id = me.user_id then perform private.fail('forbidden'); end if; update public.profiles set is_banned = true where user_id = p_id;
  when 'unban' then update public.profiles set is_banned = false where user_id = p_id;
  when 'role' then
    if target.user_id = me.user_id then perform private.fail('forbidden'); end if;
    update public.profiles set role = p_data ->> 'role', perms = coalesce((select array_agg(x) from jsonb_array_elements_text(p_data -> 'perms') x where x in ('plots','reports','streets','ads','orders','users','map','video','settings')), '{}') where user_id = p_id;
  when 'badge' then perform private.give_badge(p_id, p_data ->> 'badge');
  when 'unbadge' then update public.profiles set badges = array_remove(badges, p_data ->> 'badge') where user_id = p_id;
  when 'coins' then perform private.coins(p_id, (p_data ->> 'delta')::int, 'admin');
  when 'nick' then
    nick := private.clean_instagram(p_data ->> 'instagram');
    if exists (select 1 from public.profiles where lower(instagram) = nick and user_id <> p_id) or private.nick_taken(p_id, nick) then perform private.fail('nick_taken'); end if;
    update public.profiles set instagram = nick where user_id = p_id;
    update public.plot_state set instagram = nick where owner = p_id and status <> 'reserved';
  when 'hide_rank' then
    if jsonb_typeof(p_data -> 'hide') <> 'boolean' then perform private.fail('bad_format'); end if;
    update public.profiles set hide_rank = (p_data ->> 'hide')::boolean where user_id = p_id;
  else perform private.fail('bad_format');
  end case;
  perform private.audit('user:' || p_action, p_data || jsonb_build_object('user', p_id));
end $$;

revoke all on function private.rank_houses() from public, anon, authenticated;
revoke all on function private.rank_inviters() from public, anon, authenticated;
select private.apply_grants();
