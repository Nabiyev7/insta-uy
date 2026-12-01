/* 30-qadam: dizaynli premium uylar — zamonaviy villa (150 ⭐), tog' shaleti (150 ⭐), ichki hovlili saroy (100 ⭐).
   - Faqat villa turidagi bo'sh uchastkaga (30×42), faqat Telegram Stars bilan. Tanga bilan sotilmaydi.
   - Narx, yoqish/o'chirish, dona cheklovi (limit), bonus tanga, chegirma — settings.premium.designs (adminda).
   - Umumiy bayroq premium_designs_enabled — sukut bo'yicha O'CHIQ (egasi saytga chiqqandan keyin yoqadi). Sinov rejimida (tester) ochiq.
   - Dizaynli uy leveli "Premium": bazada tier = 5 (bezak joylari soni shundan), level oshirib bo'lmaydi.
   - Hovli dizayni tayyor: bezak faqat panjara, darvoza va nik lavhasi nuqtalariga (basseyn, gulxan, favvora joylari band).
   - Bot to'lov kodi: hd_<uchastka>_<villa|shale|saroy>. */
set check_function_bodies = off;

update public.settings set value = value || jsonb_build_object(
  'designScore', coalesce(value -> 'designScore', '300'::jsonb),
  'designs', coalesce(value -> 'designs', '[
    {"id":"p_villa","uz":"Zamonaviy villa","ru":"Современная вилла","stars":150,"enabled":true,"limit":null,"bonusCoins":0,"discountPct":0,"discountUntil":null},
    {"id":"p_shale","uz":"Tog‘ shaleti","ru":"Горное шале","stars":150,"enabled":true,"limit":null,"bonusCoins":0,"discountPct":0,"discountUntil":null},
    {"id":"p_saroy","uz":"Ichki hovlili saroy","ru":"Дворец с внутренним двором","stars":100,"enabled":true,"limit":null,"bonusCoins":0,"discountPct":0,"discountUntil":null}
  ]'::jsonb))
where key = 'premium';
insert into public.settings (key, value, is_public) values ('premium_designs_enabled', 'false', true) on conflict (key) do nothing;

alter table public.plot_state add column design text check (design in ('p_villa', 'p_shale', 'p_saroy'));
create index plot_state_design on public.plot_state (design) where design is not null;

-- ---------- Dizayn ma'lumoti va narxi ----------
create function private.design_of(p_id text) returns jsonb language sql stable set search_path = '' as $$
  select d from jsonb_array_elements(coalesce(private.setting('premium') -> 'designs', '[]')) d where d ->> 'id' = p_id limit 1
$$;
/* Stars narxi: chegirma (discountPct, muddati discountUntil gacha; muddat yo'q — doimiy) bo'lsa kamaytirilgan. */
create function private.design_stars(d jsonb) returns int language sql stable set search_path = '' as $$
  select greatest(1, round((d ->> 'stars')::numeric * (100 - case
    when coalesce((d ->> 'discountPct')::int, 0) between 1 and 90 and (d ->> 'discountUntil' is null or (d ->> 'discountUntil')::timestamptz > now())
    then (d ->> 'discountPct')::int else 0 end) / 100.0))::int
$$;
/* Sotilgan (egali) va to'lovi kutilayotgan dona — limit uchun. */
create function private.design_taken(p_id text) returns int language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.plot_state where design = p_id and status <> 'reserved')::int
    + (select count(*) from public.orders where kind = 'plot' and status = 'pending' and expires_at > now() and payload ->> 'design' = p_id)::int
$$;
revoke all on function private.design_of(text), private.design_stars(jsonb), private.design_taken(text) from public, anon, authenticated;

-- ---------- Narx (quote) ----------
alter function private.quote(public.profiles, text, jsonb) rename to quote_v25;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
declare d jsonb; pl public.plots;
begin
  if p_kind = 'tier' and (select design from public.plot_state where plot_id = p ->> 'plot') is not null then perform private.fail('premium_design'); end if;
  if p_kind <> 'plot' or not (p ? 'design') then return private.quote_v25(me, p_kind, p); end if;
  if not private.flag('premium_designs_enabled') and not private.is_tester(me) then perform private.fail('not_for_sale'); end if;
  d := private.design_of(p ->> 'design');
  if d is null or not coalesce((d ->> 'enabled')::boolean, false) then perform private.fail('not_for_sale'); end if;
  select * into pl from public.plots where id = p ->> 'plot';
  if pl.id is null then perform private.fail('not_found'); end if;
  if pl.type <> 'villa' then perform private.fail('wrong_type'); end if;
  if d ->> 'limit' is not null and private.design_taken(d ->> 'id') >= (d ->> 'limit')::int then perform private.fail('sold_out'); end if;
  perform private.quote_base(me, p_kind, jsonb_build_object('plot', pl.id, 'instagram', coalesce(me.instagram, p ->> 'instagram')));
  return private.design_stars(d) * private.num('premium.starsRate', 200)::int; -- so'mda (karta keyin; hozir faqat ko'rsatish uchun)
end $$;
revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v25(public.profiles, text, jsonb) from public, anon, authenticated;

alter function private.stars_price(text, jsonb, int) rename to stars_price_v25;
create function private.stars_price(p_kind text, p jsonb, p_uzs int) returns int language sql stable set search_path = '' as $$
  select case when p_kind = 'plot' and p ? 'design' then private.design_stars(private.design_of(p ->> 'design')) else private.stars_price_v25(p_kind, p, p_uzs) end
$$;
revoke all on function private.stars_price(text, jsonb, int), private.stars_price_v25(text, jsonb, int) from public, anon, authenticated;

alter function private.order_title(text, jsonb) rename to order_title_v22;
create function private.order_title(p_kind text, p jsonb) returns text language sql stable set search_path = '' as $$
  select case when p_kind = 'plot' and p ? 'design' then coalesce(private.design_of(p ->> 'design') ->> 'uz', 'Premium uy') else private.order_title_v22(p_kind, p) end
$$;
revoke all on function private.order_title(text, jsonb), private.order_title_v22(text, jsonb) from public, anon, authenticated;

-- ---------- Bajarish: uy darhol quriladi (dizayn, "Premium" = tier 5), bonus tanga ----------
alter function private.fulfil(public.orders) rename to fulfil_v22;
create function private.fulfil(o public.orders) returns void language plpgsql security definer set search_path = '' as $$
declare d jsonb; bonus int;
begin
  perform private.fulfil_v22(o);
  if o.kind <> 'plot' or not (o.payload ? 'design') then return; end if;
  d := private.design_of(o.payload ->> 'design');
  if d is null then perform private.fail('not_found'); end if;
  update public.plot_state set design = d ->> 'id', tier = 5 where plot_id = o.payload ->> 'plot' and owner = o.user_id;
  if not found then perform private.fail('not_owner'); end if;
  bonus := coalesce((d ->> 'bonusCoins')::int, 0);
  if bonus > 0 then perform private.coins(o.user_id, bonus, 'design:' || (d ->> 'id')); end if;
end $$;
revoke all on function private.fulfil(public.orders), private.fulfil_v22(public.orders) from public, anon, authenticated;

-- ---------- Level oshirish yo'q ----------
create or replace function public.my_tier_coins(p_plot text) returns int language plpgsql security definer set search_path = '' as $$
declare st public.plot_state := private.own_plot(p_plot); bal int;
begin
  if not private.flag('coins_enabled') then perform private.fail('coins_off'); end if;
  if st.design is not null then perform private.fail('premium_design'); end if;
  if (select type from public.plots where id = p_plot) = 'kvartira' then perform private.fail('no_yard'); end if;
  if st.tier >= least(private.max_tier(), private.num('coins.maxTier', 5)) then perform private.fail('max_tier'); end if;
  bal := private.coins(st.owner, -private.tier_price(st.tier + 1), 'tier:' || p_plot);
  update public.plot_state set tier = tier + 1 where plot_id = p_plot;
  return bal;
end $$;

-- ---------- Bezak: dizaynli hovlida faqat panjara, darvoza, nik lavhasi ----------
alter function public.my_place_decor(text, jsonb) rename to my_place_decor_v22;
alter function public.my_place_decor_v22(text, jsonb) set schema private;
create function public.my_place_decor(p_plot text, p_places jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select design from public.plot_state where plot_id = p_plot) is not null and jsonb_typeof(p_places) = 'object'
    and exists (select 1 from jsonb_object_keys(p_places) k where k not in ('fence', 'gate', 'sign')) then perform private.fail('wrong_spot'); end if;
  perform private.my_place_decor_v22(p_plot, p_places);
end $$;
revoke all on function private.my_place_decor_v22(text, jsonb) from public, anon, authenticated;

-- ---------- Shahar ro'yxati: 15-ustun — dizayn ----------
create or replace function public.api_city(p_districts int[] default null) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_array(s.plot_id, s.instagram, s.tier, s.wall, s.roof, (select coalesce(jsonb_agg(key || ':' || value), '[]') from jsonb_each_text(s.places)), s.label,
      (select b from unnest(array['hokim','rais','hovli','investor','homiy','asoschi']) b where b = any (pr.badges) limit 1), s.status, s.has_expansion, s.wall_material, s.frame, s.door, s.hearts, s.design)), '[]')
  from public.plot_state s join public.plots p on p.id = s.plot_id left join public.profiles pr on pr.user_id = s.owner
  where s.status <> 'reserved' and (p_districts is null or p.district_id = any (p_districts))
$$;

-- ---------- Reyting "Hashamatli": dizaynli uyga qo'shimcha ball (premium.designScore, adminda) ----------
create or replace function private.rank_houses() returns table (plot text, owner uuid, instagram text, tier int, hearts int, decor int, score int, claimed_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.plot_id, s.owner, s.instagram, s.tier, s.hearts, coalesce(cardinality(s.decor), 0),
    (s.tier * 50 + case s.label when 'gold' then 60 when 'silver' then 25 else 0 end
      + coalesce((select sum(c.price_uzs) from unnest(s.decor) x join public.decor_catalog c on c.id = x), 0) / 1000
      + case when s.design is not null then private.num('premium.designScore', 300) else 0 end)::int,
    s.claimed_at
  from public.plot_state s join public.profiles p on p.user_id = s.owner
  where s.status = 'owned' and p.role = 'user' and not p.hide_rank
$$;
revoke all on function private.rank_houses() from public, anon, authenticated;

-- ---------- Admin: sozlama tekshiruvi va sotilganlar soni ----------
create function private.check_designs(v jsonb) returns void language plpgsql stable set search_path = '' as $$
declare d jsonb;
begin
  if v ? 'designs' and jsonb_typeof(v -> 'designs') <> 'array' then perform private.fail('bad_format'); end if;
  for d in select * from jsonb_array_elements(coalesce(v -> 'designs', '[]')) loop
    if d ->> 'id' not in ('p_villa', 'p_shale', 'p_saroy')
      or coalesce(d ->> 'stars', '') !~ '^\d{1,5}$' or (d ->> 'stars')::int < 1
      or (d ->> 'limit' is not null and d ->> 'limit' !~ '^\d{1,6}$')
      or coalesce(d ->> 'bonusCoins', '0') !~ '^\d{1,7}$'
      or coalesce(d ->> 'discountPct', '0') !~ '^\d{1,2}$' or coalesce(d ->> 'discountPct', '0')::int > 90
      or jsonb_typeof(coalesce(d -> 'enabled', 'true')) <> 'boolean' then perform private.fail('bad_format'); end if;
    if d ->> 'discountUntil' is not null then perform (d ->> 'discountUntil')::timestamptz; end if;
  end loop;
end $$;
create or replace function public.admin_setting(p_key text, p_value jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  if (private.me()).role <> 'admin' then perform private.fail('forbidden'); end if;
  select value into old from public.settings where key = p_key;
  if old is null then perform private.fail('not_found'); end if;
  if jsonb_typeof(old) <> jsonb_typeof(p_value) then perform private.fail('bad_format'); end if;
  if p_key = 'discount_pct' and (p_value #>> '{}')::numeric not between 0 and 90 then perform private.fail('bad_format'); end if;
  if p_key = 'premium' then perform private.check_designs(p_value); end if;
  update public.settings set value = p_value where key = p_key;
  perform private.audit('setting:' || p_key, jsonb_build_object('old', old, 'new', p_value));
end $$;
create function public.admin_premium_designs() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if (private.me()).role <> 'admin' then perform private.fail('forbidden'); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', d ->> 'id',
      'sold', (select count(*) from public.plot_state where design = d ->> 'id' and status <> 'reserved'),
      'pending', (select count(*) from public.orders where kind = 'plot' and status = 'pending' and expires_at > now() and payload ->> 'design' = d ->> 'id'))), '[]')
    from jsonb_array_elements(coalesce(private.setting('premium') -> 'designs', '[]')) d);
end $$;
revoke all on function private.check_designs(jsonb) from public, anon, authenticated;

select private.apply_grants();
