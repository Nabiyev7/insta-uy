/* 44-qadam: Palma villa sotuvi (Telegram Stars, bot orqali — kottejlardagidek) va lokal "hamma akkauntga ochiq".
   - Narx dizaynga qarab (settings.premium.villas, adminda o'zgaradi): 150 ⭐ — V01, V04, V05, V08; 100 ⭐ — qolganlari.
   - Bir kishi — cheksiz villa (shahardagi uyi qoladi). Dizayn olishda tanlanadi, keyin almashtirilmaydi (my_palma_design yopiq).
   - Buyurtma turi `villa`: payload {plot: 'PO-B03-09', design: 'V08'}; bot kodi hv_<uchastka>_<V..>.
   - Sotuv faqat `palma_villas_open` bo'lsa (production — o'chiq, "Tez kunda"); egasi-admin baribir sinay oladi.
   - `local_all_open` — FAQAT lokal ("Hammasi ochiq" rejimi `server/dev/rejim.ts` qo'yadi; bu migratsiya qo'shmaydi, admin_setting
     mavjud bo'lmagan kalitni yarata olmaydi): har qanday akkaunt "Olish (lokal)" — to'lovsiz (admin xaridi, daromadga kirmaydi). */
set check_function_bodies = off;

update public.settings set value = value || jsonb_build_object('villas', coalesce(value -> 'villas', '[
  {"id":"V01","stars":150,"enabled":true},{"id":"V02","stars":100,"enabled":true},{"id":"V03","stars":100,"enabled":true},
  {"id":"V04","stars":150,"enabled":true},{"id":"V05","stars":150,"enabled":true},{"id":"V06","stars":100,"enabled":true},
  {"id":"V07","stars":100,"enabled":true},{"id":"V08","stars":150,"enabled":true},{"id":"V09","stars":100,"enabled":true},
  {"id":"V10","stars":100,"enabled":true}]'::jsonb))
where key = 'premium';

alter table public.orders drop constraint orders_kind_check;
alter table public.orders add constraint orders_kind_check check (kind in ('plot','tier','decor','expansion','label','street_name','commerce','coins','salute','bid','villa'));

-- ---------- Villa: narx va bo'shligi ----------
create function private.villa_of(p_id text) returns jsonb language sql stable set search_path = '' as $$
  select d from jsonb_array_elements(coalesce(private.setting('premium') -> 'villas', '[]')) d where d ->> 'id' = p_id limit 1
$$;
/* Uchastka bo'sh: egasi yo'q va boshqa kutilayotgan villa buyurtmasi yo'q (p_except — shu buyurtmaning o'zi). */
create function private.villa_free(p_plot text, p_except uuid default null) returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.palma_villas where plot_id = p_plot)
    and not exists (select 1 from public.orders where kind = 'villa' and status = 'pending' and expires_at > now() and payload ->> 'plot' = p_plot and id is distinct from p_except)
$$;
/* Sotib olish mumkinmi (narxi ⭐). Xato: palma_closed, bad_format, not_found, not_for_sale, not_free. */
create function private.villa_check(me public.profiles, p jsonb, p_except uuid default null) returns int language plpgsql stable security definer set search_path = '' as $$
declare d jsonb;
begin
  if not private.flag('palma_villas_open') and not private.is_owner_admin(me) and not private.flag('local_all_open') then perform private.fail('palma_closed'); end if;
  if coalesce(p ->> 'design', '') !~ '^V(0[1-9]|10)$' or coalesce(p ->> 'plot', '') = '' then perform private.fail('bad_format'); end if;
  if exists (select 1 from public.plots where id = p ->> 'plot') then perform private.fail('wrong_type'); end if;
  if not exists (select 1 from public.palma_plots where id = p ->> 'plot') then perform private.fail('not_found'); end if;
  d := private.villa_of(p ->> 'design');
  if d is null or not coalesce((d ->> 'enabled')::boolean, false) then perform private.fail('not_for_sale'); end if;
  if not private.villa_free(p ->> 'plot', p_except) then perform private.fail('not_free'); end if;
  return greatest(1, (d ->> 'stars')::int);
end $$;
revoke all on function private.villa_of(text), private.villa_free(text, uuid), private.villa_check(public.profiles, jsonb, uuid) from public, anon, authenticated;

alter function private.quote(public.profiles, text, jsonb) rename to quote_v44;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind <> 'villa' then return private.quote_v44(me, p_kind, p); end if;
  return private.villa_check(me, p) * private.num('premium.starsRate', 200)::int; -- so'mda (faqat hisob uchun; to'lov — Stars)
end $$;
alter function private.stars_price(text, jsonb, int) rename to stars_price_v44;
create function private.stars_price(p_kind text, p jsonb, p_uzs int) returns int language sql stable set search_path = '' as $$
  select case when p_kind = 'villa' then greatest(1, (private.villa_of(p ->> 'design') ->> 'stars')::int) else private.stars_price_v44(p_kind, p, p_uzs) end
$$;
alter function private.order_title(text, jsonb) rename to order_title_v44;
create function private.order_title(p_kind text, p jsonb) returns text language sql stable set search_path = '' as $$
  select case when p_kind = 'villa' then 'Palma villa ' || coalesce(p ->> 'design', '') || ' (' || coalesce(p ->> 'plot', '') || ')' else private.order_title_v44(p_kind, p) end
$$;
alter function private.fulfil(public.orders) rename to fulfil_v44;
create function private.fulfil(o public.orders) returns void language plpgsql security definer set search_path = '' as $$
begin
  if o.kind <> 'villa' then perform private.fulfil_v44(o); return; end if;
  insert into public.palma_villas (plot_id, owner, design) values (o.payload ->> 'plot', o.user_id, o.payload ->> 'design') on conflict (plot_id) do nothing;
  if not found then perform private.fail('not_free'); end if;
end $$;

/* To'lov oldidan: villa hali ham bo'shmi (shu buyurtmadan boshqa). */
alter function public.svc_stars_check(uuid, bigint, int) rename to svc_stars_check_v44;
alter function public.svc_stars_check_v44(uuid, bigint, int) set schema private;
create function public.svc_stars_check(p_order uuid, p_telegram bigint, p_stars int) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare o public.orders; me public.profiles;
begin
  if not private.svc_stars_check_v44(p_order, p_telegram, p_stars) then return false; end if;
  select * into o from public.orders where id = p_order;
  if o.kind <> 'villa' then return true; end if;
  select * into me from public.profiles where user_id = o.user_id;
  perform private.villa_check(me, o.payload, o.id);
  return true;
exception when others then
  return false;
end $$;

revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v44(public.profiles, text, jsonb), private.stars_price(text, jsonb, int), private.stars_price_v44(text, jsonb, int),
  private.order_title(text, jsonb), private.order_title_v44(text, jsonb), private.fulfil(public.orders), private.fulfil_v44(public.orders), private.svc_stars_check_v44(uuid, bigint, int) from public, anon, authenticated;

-- ---------- Bot buyurtmasi: 'villa' turi ro'yxatga qo'shildi (qolgani 0051 dagidek) ----------
create or replace function private.stars_order_base(p_telegram bigint, p_kind text, p_payload jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; v_amount int; v_stars int; o public.orders; mins int := private.num('reserve_minutes', 30)::int;
begin
  if not private.flag('payments_enabled') then perform private.fail('payments_off'); end if;
  select * into me from public.profiles where telegram_id = p_telegram;
  if me.user_id is null then perform private.fail('user_not_found'); end if;
  if me.is_banned then perform private.fail('banned'); end if;
  if p_kind not in ('coins','plot','decor','salute','tier','bid','villa') then perform private.fail('bad_format'); end if;
  perform private.rate('order:' || me.user_id, 15, 3600);
  if (select count(*) from public.orders where user_id = me.user_id and status = 'pending' and expires_at > now()) >= 3 then perform private.fail('too_many_orders'); end if;
  if p_kind = 'plot' and exists (select 1 from public.orders where user_id = me.user_id and kind = 'plot' and status = 'pending' and expires_at > now()) then perform private.fail('too_many_orders'); end if;
  perform pg_catalog.pg_advisory_xact_lock(421001); -- band qilish ketma-ket (my_order bilan bir xil)
  v_amount := private.quote(me, p_kind, p_payload);
  v_stars := private.stars_price(p_kind, p_payload, v_amount);
  if v_stars is null then perform private.fail('stars_unavailable'); end if;
  insert into public.orders (user_id, kind, payload, amount, pay_amount, provider, expires_at)
    values (me.user_id, p_kind, p_payload, v_amount, v_stars, 'stars', now() + make_interval(mins => case when p_kind = 'bid' then 10 else mins end)) returning * into o;
  if p_kind = 'plot' then
    delete from public.plot_state where plot_id = p_payload ->> 'plot' and status = 'reserved';
    insert into public.plot_state (plot_id, status, owner, reserved_until, reserved_order) values (p_payload ->> 'plot', 'reserved', me.user_id, o.expires_at, o.id);
  end if;
  return jsonb_build_object('id', o.id, 'stars', o.pay_amount, 'title', private.order_title(p_kind, p_payload));
end $$;

-- ---------- Admin xaridi: villa ham; lokal "hamma akkauntga ochiq" bo'lsa — har kim (faqat lokal bazada) ----------
create or replace function private.admin_purchase(me public.profiles, p_kind text, p_payload jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_amount int; o public.orders; v_pay bigint;
begin
  if me.user_id is null or not (private.is_owner_admin(me) or private.flag('local_all_open')) then perform private.fail('forbidden'); end if;
  if p_kind not in ('coins','plot','decor','salute','tier','label','expansion','villa') then perform private.fail('bad_format'); end if;
  perform pg_catalog.pg_advisory_xact_lock(421001);
  v_amount := private.quote(me, p_kind, p_payload);
  insert into public.orders (user_id, kind, payload, amount, pay_amount, provider, expires_at, is_admin)
    values (me.user_id, p_kind, p_payload, v_amount, v_amount, 'admin', now() + interval '5 minutes', true) returning * into o;
  insert into public.payments (provider, external_id, amount, order_id, status, is_admin) values ('admin', o.id::text, v_amount, o.id, 'unmatched', true) returning id into v_pay;
  return jsonb_build_object('result', private.settle(o.id, v_pay), 'order', o.id);
end $$;

-- ---------- To'lovsiz olish (41) — endi lokal ochiq rejimda har kim; dizayn almashtirish yopiq ----------
create or replace function public.my_palma_claim(p_plot text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable();
begin
  if not private.flag('palma_villas_open') or not (private.is_owner_admin(me) or private.flag('local_all_open')) then perform private.fail('palma_closed'); end if;
  if p_design is null or p_design !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
  if exists (select 1 from public.plots where id = p_plot) then perform private.fail('wrong_type'); end if;
  if not exists (select 1 from public.palma_plots where id = p_plot) then perform private.fail('not_found'); end if;
  if not private.villa_free(p_plot) then perform private.fail('taken'); end if;
  insert into public.palma_villas (plot_id, owner, design) values (p_plot, me.user_id, p_design) on conflict (plot_id) do nothing;
  if not found then perform private.fail('taken'); end if;
end $$;
/* Egasi: dizayn olishda tanlanadi va qoladi (almashtirish — keyin, pullik bo'lishi mumkin). */
create or replace function public.my_palma_design(p_plot text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.own_villa(p_plot);
  perform private.fail('not_for_sale');
end $$;

-- ---------- Admin: villa narxlari tekshiruvi (premium sozlamasi — kottejlar bilan bir joyda) ----------
alter function private.check_designs(jsonb) rename to check_designs_v44;
create function private.check_designs(v jsonb) returns void language plpgsql stable set search_path = '' as $$
declare d jsonb;
begin
  perform private.check_designs_v44(v);
  if v ? 'villas' and jsonb_typeof(v -> 'villas') <> 'array' then perform private.fail('bad_format'); end if;
  for d in select * from jsonb_array_elements(coalesce(v -> 'villas', '[]')) loop
    if coalesce(d ->> 'id', '') !~ '^V(0[1-9]|10)$'
      or coalesce(d ->> 'stars', '') !~ '^\d{1,5}$' or (d ->> 'stars')::int < 1
      or jsonb_typeof(coalesce(d -> 'enabled', 'true')) <> 'boolean' then perform private.fail('bad_format'); end if;
  end loop;
end $$;
revoke all on function private.check_designs(jsonb), private.check_designs_v44(jsonb) from public, anon, authenticated;

/* Admin: har villa dizayni — nechta olingan (sotilgan + lokal/admin) va to'lov kutilayotgan. */
create function public.admin_palma_villas() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if (private.me()).role <> 'admin' then perform private.fail('forbidden'); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', d ->> 'id',
      'sold', (select count(*) from public.palma_villas where design = d ->> 'id'),
      'pending', (select count(*) from public.orders where kind = 'villa' and status = 'pending' and expires_at > now() and payload ->> 'design' = d ->> 'id'))), '[]')
    from jsonb_array_elements(coalesce(private.setting('premium') -> 'villas', '[]')) d);
end $$;

/* Sayt: villa narxlari (ommaviy — settings.premium allaqachon ommaviy). */
select private.apply_grants();
