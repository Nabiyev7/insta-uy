/* 47-qadam: haqiqiy otashin salyut — eski "shahar ustida 24 soat yozuv" (banner, xaridor matni, navbat) O'RNIGA.
   - Salyut endi egasining o'z uyi ustida (bir nechta uyi bo'lsa — birinchisi; uyi yo'q bo'lsa — minora ustida): 12 s shou, keyin uchqunli nik
     1 soat osmonda turadi va shou shu soat ichida takrorlanadi (har `salute_repeat_min` daqiqada, standart 10).
   - Matn so'ralmaydi (eski mijozlar yuborsa — e'tiborsiz). Navbat yo'q: bir vaqtda bir nechta salyut bo'lishi mumkin.
   - Nik — haqiqiy egasining niki, so'z filtridan o'tmasa — niksiz (faqat otashin).
   - Narx o'zgarmaydi. Jonli server faollarni so'rab turadi va hammaga yuboradi (`svc_salutes_active`). */

alter table public.salutes add column plot_id text references public.plots on delete set null;
alter table public.salutes alter column text set default '';
create index salutes_ends on public.salutes (ends_at);
insert into public.settings (key, value, is_public) values ('salute_repeat_min', '10', true) on conflict (key) do nothing;
update public.settings set value = jsonb_set(value, '{salute,hours}', '1') where key = 'premium' and jsonb_typeof(value -> 'salute') = 'object';

-- Eski 24 soatlik yozuvlar endi ko'rsatilmaydi.
update public.salutes set ends_at = least(ends_at, now()) where plot_id is null and ends_at > now();

/* Salyut joyi: egasining birinchi uyi (kvartira — oxirida); yo'q bo'lsa — null (minora). */
create function private.salute_plot(uid uuid) returns text language sql stable set search_path = '' as $$
  select s.plot_id from public.plot_state s join public.plots p on p.id = s.plot_id
  where s.owner = uid and s.status = 'owned' order by (p.type = 'kvartira'), s.claimed_at, s.plot_id limit 1
$$;
/* Uchqunli nik: so'z filtridan o'tmasa — yo'q. */
create function private.salute_nick(uid uuid) returns text language sql stable set search_path = '' as $$
  select case when pr.instagram is null or private.has_banned(pr.instagram) then null else pr.instagram end from public.profiles pr where pr.user_id = uid
$$;
/* Salyut darhol boshlanadi, 1 soat turadi (navbatsiz). Matn — e'tiborsiz (eski imzo saqlanadi: to'lov, sovg'a). */
create or replace function private.add_salute(uid uuid, p_text text) returns timestamptz language plpgsql security definer set search_path = '' as $$
declare v_start timestamptz := now();
begin
  insert into public.salutes (user_id, nick, text, plot_id, starts_at, ends_at)
    values (uid, private.salute_nick(uid), '', private.salute_plot(uid), v_start, v_start + interval '1 hour');
  return v_start;
end $$;

/* Faol salyutlar (sahifa ochilganda va jonli server): uchastka (null — minora), nik, boshlanish va tugash vaqti. */
create or replace function public.api_salute() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'plot', plot_id, 'nick', nick, 'starts', starts_at, 'ends', ends_at) order by starts_at), '[]')
  from public.salutes where starts_at <= now() and ends_at > now()
$$;
create function public.svc_salutes_active() returns jsonb language sql stable security definer set search_path = '' as $$ select public.api_salute() $$;

/* Tangaga: matnsiz. Eski mijoz `p_text` yuborsa ham ishlaydi. */
drop function public.my_salute_coins(text);
create function public.my_salute_coins(p_text text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.coins_on(); bal int; v_start timestamptz; s public.salutes;
begin
  perform private.rate('salute:' || me.user_id, 5, 3600);
  bal := private.coins(me.user_id, -private.num('premium.salute.coins', 2000)::int, 'salute');
  v_start := private.add_salute(me.user_id, null);
  select * into s from public.salutes where user_id = me.user_id order by id desc limit 1;
  return jsonb_build_object('coins', bal, 'starts', v_start, 'salute', jsonb_build_object('id', s.id, 'plot', s.plot_id, 'nick', s.nick, 'starts', s.starts_at, 'ends', s.ends_at));
end $$;

/* Narx: matn tekshirilmaydi (bot va sayt matn so'ramaydi). */
alter function private.quote(public.profiles, text, jsonb) rename to quote_v62;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'salute' then return private.num('premium.salute.uzs', 10000)::int; end if;
  return private.quote_v62(me, p_kind, p);
end $$;
alter function private.order_title(text, jsonb) rename to order_title_v62;
create function private.order_title(p_kind text, p jsonb) returns text language sql stable set search_path = '' as $$
  select case when p_kind = 'salute' then 'Salyut' else private.order_title_v62(p_kind, p) end
$$;

/* Admin sovg'asi: salyut sarlavhasi (matnsiz). */
alter function public.admin_gift(uuid, text, jsonb, text) rename to admin_gift_v62;
alter function public.admin_gift_v62(uuid, text, jsonb, text) set schema private;
create function public.admin_gift(p_user uuid, p_kind text, p_payload jsonb default '{}', p_message text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  r := private.admin_gift_v62(p_user, p_kind, case when p_kind = 'salute' then '{}'::jsonb else p_payload end, p_message);
  if p_kind = 'salute' then
    update public.admin_gifts set payload = '{}', title_uz = 'Salyut', title_ru = 'Салют' where id = (r ->> 'id')::bigint;
    update public.notifications set data = data || '{"uz":"Salyut","ru":"Салют"}' where kind = 'admin_gift' and (data ->> 'gift')::bigint = (r ->> 'id')::bigint;
    r := r || '{"title":"Salyut"}';
  end if;
  return r;
end $$;

revoke all on function private.salute_plot(uuid), private.salute_nick(uuid), private.add_salute(uuid, text), private.quote(public.profiles, text, jsonb),
  private.quote_v62(public.profiles, text, jsonb), private.order_title(text, jsonb), private.order_title_v62(text, jsonb),
  private.admin_gift_v62(uuid, text, jsonb, text) from public, anon, authenticated;
select private.apply_grants();
