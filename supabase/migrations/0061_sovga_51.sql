/* 51-qadam: egasi-admin istalgan obunachiga do'kondagi har qanday narsani tekin sovg'a qiladi.
   - Bitta RPC `admin_gift(user, kind, payload, message)`: coins · decor · set · salute · house · tier · design · villa · lot.
   - Faqat egasi-admin (server tekshiradi); hammasi tekin — buyurtma/to'lov yozilmaydi, daromadga kirmaydi.
   - Har sovg'a `admin_gifts` jadvalida (tarix), audit jurnalida (`gift:<tur>`) va oluvchiga `admin_gift` xabari (bot + saytda tabrik kartasi).
   - Bekor qilish: faqat hali ishlatilmagan bezak (qo'yilmagan) yoki tanga (hisobda yetarli bo'lsa).
   - Foydalanuvchilar orasidagi `my_gift_decor` o'zgarmaydi. */

create table public.admin_gifts (
  id bigint generated always as identity primary key,
  admin uuid references public.profiles on delete set null,
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('coins', 'decor', 'set', 'salute', 'house', 'tier', 'design', 'villa', 'lot')),
  payload jsonb not null default '{}',
  title_uz text not null,
  title_ru text not null,
  message text,
  plot text,
  created_at timestamptz not null default now(),
  seen_at timestamptz,
  cancelled_at timestamptz
);
create index admin_gifts_user on public.admin_gifts (user_id, created_at desc);

/* Egasi-admin (boshqa admin ham, moderator ham emas). */
create function private.gift_owner() returns public.profiles language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles := private.me();
begin
  if not private.is_owner_admin(me) then perform private.fail('forbidden'); end if;
  return me;
end $$;

/* Uchastka bo'shmi (muddati o'tgan band qilish — bo'sh hisoblanadi). */
create function private.plot_free(p_plot text) returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.plot_state where plot_id = p_plot and (status <> 'reserved' or reserved_until > now()))
    and not exists (select 1 from public.plots_removed where plot_id = p_plot)
$$;

/* Bo'sh uchastkani egaga berish (admin sovg'asi). */
create function private.gift_plot(uid uuid, p_plot text, p_tier int, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare nick text := (select lower(instagram) from public.profiles where user_id = uid);
begin
  perform 1 from public.plots where id = p_plot for update;
  if not private.plot_free(p_plot) then perform private.fail('not_free'); end if;
  delete from public.plot_state where plot_id = p_plot and status = 'reserved' and reserved_until <= now();
  if nick is not null and private.nick_taken(uid, nick) then nick := null; end if;
  insert into public.plot_state (plot_id, status, owner, instagram, tier, design) values (p_plot, 'owned', uid, nick, p_tier, p_design) on conflict (plot_id) do nothing;
  if not found then perform private.fail('not_free'); end if;
  insert into public.ownership_log (plot_id, to_user, reason) values (p_plot, uid, 'admin');
end $$;

/* Dizaynli hovlida qolishi mumkin bo'lgan bezaklar (panjara, darvoza, lavha, tomda neon). Qolganlari joyidan olinadi — egasida qoladi. */
create function private.design_places(p jsonb, p_design text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each_text(coalesce(p, '{}')) e
  where e.key in ('fence', 'gate', 'sign') or (e.key = 'roof' and e.value = 'pb_neon')
$$;

/* Bezak: n dona, "pulli" hisobida (level cheklovisiz qo'yiladi — xariddagidek). */
create function private.gift_decor(uid uuid, p_id text, n int) returns void language plpgsql security definer set search_path = '' as $$
begin
  for i in 1..n loop perform private.grant_decor(uid, p_id); end loop;
  update public.owned_decor set paid = paid + n where user_id = uid and decor_id = p_id;
end $$;

/* Bezakning qo'yilgan nusxalari (hovlilar va Palma villalar). */
create function private.decor_placed(uid uuid, p_id text) returns int language sql stable security definer set search_path = '' as $$
  select ((select count(*) from public.plot_state s, jsonb_each_text(s.places) e where s.owner = uid and e.value = p_id)
        + (select count(*) from public.palma_villas v, jsonb_each_text(v.places) e where v.owner = uid and e.value = p_id))::int
$$;

/* Sovg'aning bezaklari: [{id, n}] (bezak yoki to'plam). */
create function private.gift_items(g public.admin_gifts) returns table (decor_id text, n int) language sql stable security definer set search_path = '' as $$
  select g.payload ->> 'id', coalesce((g.payload ->> 'qty')::int, 1) where g.kind = 'decor'
  union all
  select c.id, 1 from public.decor_catalog c where g.kind = 'set' and c.set_id = g.payload ->> 'set'
$$;

create function public.admin_gift(p_user uuid, p_kind text, p_payload jsonb, p_message text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me public.profiles := private.gift_owner(); u public.profiles; p jsonb := coalesce(p_payload, '{}'); msg text;
  t_uz text; t_ru text; v_plot text; v_lot text; v_addr text; n int; pk jsonb; c public.decor_catalog; ds public.decor_sets; d jsonb; pl public.plots; st public.plot_state; l public.lots; g public.admin_gifts;
begin
  select * into u from public.profiles where user_id = p_user;
  if u.user_id is null then perform private.fail('user_not_found'); end if;
  if jsonb_typeof(p) <> 'object' then perform private.fail('bad_format'); end if;
  msg := nullif(private.clean_text(p_message, 120, true), '');
  perform pg_catalog.pg_advisory_xact_lock(421001); -- joy band qilish xaridlar bilan ketma-ket
  case p_kind
  when 'coins' then
    if p ? 'pack' then
      pk := private.pack(coalesce((p ->> 'pack')::int, 0));
      if pk is null then perform private.fail('not_found'); end if;
      n := (pk ->> 'coins')::int + coalesce((pk ->> 'bonus')::int, 0);
    else n := coalesce((p ->> 'amount')::int, 0);
    end if;
    if n not between 1 and 1000000 then perform private.fail('bad_format'); end if;
    perform private.coins(u.user_id, n, 'gift');
    p := jsonb_build_object('amount', n) || (case when p ? 'pack' then jsonb_build_object('pack', (p ->> 'pack')::int) else '{}' end);
    t_uz := n || ' tanga'; t_ru := n || ' монет';
  when 'decor' then
    select * into c from public.decor_catalog where id = p ->> 'id' and not is_archived;
    if c.id is null then perform private.fail('not_found'); end if;
    n := coalesce((p ->> 'qty')::int, 1);
    if n not between 1 and 20 then perform private.fail('bad_format'); end if;
    perform private.gift_decor(u.user_id, c.id, n);
    p := jsonb_build_object('id', c.id, 'qty', n);
    t_uz := c.name_uz || case when n > 1 then ' ×' || n else '' end; t_ru := c.name_ru || case when n > 1 then ' ×' || n else '' end;
  when 'set' then
    select * into ds from public.decor_sets where id = p ->> 'set';
    if ds.id is null or not exists (select 1 from public.decor_catalog where set_id = ds.id) then perform private.fail('not_found'); end if;
    perform private.gift_decor(u.user_id, x.id, 1) from public.decor_catalog x where x.set_id = ds.id;
    p := jsonb_build_object('set', ds.id);
    t_uz := ds.name_uz; t_ru := ds.name_ru;
  when 'salute' then
    perform private.add_salute(u.user_id, coalesce(nullif(btrim(p ->> 'text'), ''), msg, '🎉'));
    p := jsonb_build_object('text', coalesce(nullif(btrim(p ->> 'text'), ''), msg, '🎉'));
    t_uz := 'Salyut (24 soat)'; t_ru := 'Салют (24 часа)';
  when 'house' then
    select * into pl from public.plots where id = p ->> 'plot';
    if pl.id is null then perform private.fail('not_found'); end if;
    n := coalesce((p ->> 'tier')::int, 1);
    if n not between 1 and private.max_tier() then perform private.fail('bad_format'); end if;
    if pl.type = 'kvartira' and n > 1 then perform private.fail('no_yard'); end if;
    perform private.gift_plot(u.user_id, pl.id, n, null);
    v_plot := pl.id; p := jsonb_build_object('plot', pl.id, 'tier', n);
    t_uz := 'Uy (' || n || '-level)'; t_ru := 'Дом (' || n || '-й уровень)';
  when 'tier' then
    select * into st from public.plot_state where plot_id = p ->> 'plot' and owner = u.user_id and status = 'owned' for update;
    if st.plot_id is null then perform private.fail('not_owner'); end if;
    if st.design is not null then perform private.fail('premium_design'); end if;
    if (select type from public.plots where id = st.plot_id) = 'kvartira' then perform private.fail('no_yard'); end if;
    n := coalesce((p ->> 'tier')::int, 0);
    if n <= st.tier or n > private.max_tier() then perform private.fail('bad_format'); end if;
    update public.plot_state set tier = n where plot_id = st.plot_id;
    v_plot := st.plot_id; p := jsonb_build_object('plot', st.plot_id, 'tier', n, 'from', st.tier);
    t_uz := n || '-level'; t_ru := n || '-й уровень';
  when 'design' then
    d := private.design_of(p ->> 'design');
    if d is null then perform private.fail('not_found'); end if;
    select * into pl from public.plots where id = p ->> 'plot';
    if pl.id is null then perform private.fail('not_found'); end if;
    if pl.type <> 'villa' then perform private.fail('wrong_type'); end if;
    select * into st from public.plot_state where plot_id = pl.id and owner = u.user_id and status = 'owned' for update;
    -- O'z kotteji: dizayn almashadi, bezaklari (places) qoladi. Aks holda — bo'sh kottej uchastkasi beriladi.
    if st.plot_id is not null then
      update public.plot_state set design = d ->> 'id', tier = 5, places = private.design_places(places, d ->> 'id') where plot_id = pl.id;
      p := jsonb_build_object('design', d ->> 'id', 'plot', pl.id, 'replaced', coalesce(st.design, 'plain'));
    else
      perform private.gift_plot(u.user_id, pl.id, 5, d ->> 'id');
      p := jsonb_build_object('design', d ->> 'id', 'plot', pl.id);
    end if;
    v_plot := pl.id;
    t_uz := coalesce(d ->> 'giftUz', d ->> 'uz'); t_ru := coalesce(d ->> 'giftRu', d ->> 'ru');
  when 'villa' then
    if coalesce(p ->> 'design', '') !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
    if not exists (select 1 from public.palma_plots where id = p ->> 'plot') then perform private.fail('not_found'); end if;
    if not private.villa_free(p ->> 'plot') then perform private.fail('not_free'); end if;
    insert into public.palma_villas (plot_id, owner, design) values (p ->> 'plot', u.user_id, p ->> 'design') on conflict (plot_id) do nothing;
    if not found then perform private.fail('not_free'); end if;
    p := jsonb_build_object('plot', p ->> 'plot', 'design', p ->> 'design');
    t_uz := 'Palma villasi ' || (p ->> 'design'); t_ru := 'Вилла на Пальме ' || (p ->> 'design');
  when 'lot' then
    select * into l from public.lots where id = p ->> 'lot' for update;
    if l.id is null then perform private.fail('not_found'); end if;
    if l.owner is not null then perform private.fail('not_free'); end if;
    if exists (select 1 from public.auctions where lot_id = l.id and status = 'open') then perform private.fail('in_auction'); end if;
    update public.lots set owner = u.user_id, won_at = now(), won_stars = null, for_sale = false where id = l.id;
    v_lot := l.id; p := jsonb_build_object('lot', l.id);
    t_uz := l.name_uz; t_ru := l.name_ru;
  else perform private.fail('bad_format');
  end case;
  v_addr := case when v_plot is not null then private.address(v_plot) end;
  insert into public.admin_gifts (admin, user_id, kind, payload, title_uz, title_ru, message, plot)
    values (me.user_id, u.user_id, p_kind, p, t_uz, t_ru, msg, coalesce(v_plot, p ->> 'plot')) returning * into g;
  perform private.notify(u.user_id, 'admin_gift', jsonb_strip_nulls(jsonb_build_object('gift', g.id, 'kind', p_kind, 'uz', t_uz, 'ru', t_ru, 'message', msg,
    'plot', v_plot, 'lot', v_lot, 'address', v_addr, 'design', p ->> 'design')));
  perform private.audit('gift:' || p_kind, jsonb_build_object('gift', g.id, 'to', u.user_id, 'nick', u.instagram, 'payload', p));
  return jsonb_strip_nulls(jsonb_build_object('id', g.id, 'kind', p_kind, 'title', t_uz, 'plot', v_plot, 'address', v_addr, 'lot', v_lot));
end $$;

/* Bekor qilish: faqat bezak/to'plam (hammasi qo'yilmagan bo'lsa) yoki tanga (hisobda yetarli bo'lsa). */
create function public.admin_gift_cancel(p_id bigint) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.gift_owner(); g public.admin_gifts; x record;
begin
  select * into g from public.admin_gifts where id = p_id for update;
  if g.id is null then perform private.fail('not_found'); end if;
  if g.cancelled_at is not null then perform private.fail('cancelled'); end if;
  if g.kind not in ('coins', 'decor', 'set') then perform private.fail('not_cancellable'); end if;
  if g.kind = 'coins' then
    if (select coins from public.profiles where user_id = g.user_id) < (g.payload ->> 'amount')::int then perform private.fail('used'); end if;
    perform private.coins(g.user_id, -(g.payload ->> 'amount')::int, 'gift_cancel');
  else
    for x in select i.decor_id, i.n from private.gift_items(g) i loop
      if coalesce((select qty from public.owned_decor where user_id = g.user_id and decor_id = x.decor_id), 0) - private.decor_placed(g.user_id, x.decor_id) < x.n then perform private.fail('used'); end if;
      update public.owned_decor set qty = qty - x.n, paid = greatest(0, paid - x.n) where user_id = g.user_id and decor_id = x.decor_id;
      delete from public.owned_decor where user_id = g.user_id and decor_id = x.decor_id and qty = 0;
      update public.decor_catalog set sold = greatest(0, sold - x.n) where id = x.decor_id;
      delete from public.decor_serials where ctid in (select ctid from public.decor_serials where owner = g.user_id and decor_id = x.decor_id order by serial desc limit x.n);
    end loop;
  end if;
  update public.admin_gifts set cancelled_at = now() where id = g.id;
  perform private.audit('gift:cancel', jsonb_build_object('gift', g.id, 'to', g.user_id, 'kind', g.kind, 'payload', g.payload));
end $$;

/* Sovg'alar tarixi (oxirgi 300; bitta odamniki ham). `canCancel` — bekor qilsa bo'ladimi (hozirgi holatda). */
create function public.admin_gifts_list(p_user uuid default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.gift_owner();
  return (select coalesce(jsonb_agg(r order by (r ->> 'id')::bigint desc), '[]') from (
    select jsonb_build_object('id', g.id, 'kind', g.kind, 'title', g.title_uz, 'message', g.message, 'plot', g.plot, 'at', g.created_at, 'seen', g.seen_at is not null, 'cancelled', g.cancelled_at is not null,
      'to', coalesce(u.instagram, u.login), 'by', coalesce(a.instagram, a.login),
      'canCancel', g.cancelled_at is null and case g.kind
        when 'coins' then u.coins >= (g.payload ->> 'amount')::int
        when 'decor' then true when 'set' then true else false end
        and not exists (select 1 from private.gift_items(g) i where coalesce((select qty from public.owned_decor o where o.user_id = g.user_id and o.decor_id = i.decor_id), 0) - private.decor_placed(g.user_id, i.decor_id) < i.n)) r
    from public.admin_gifts g join public.profiles u on u.user_id = g.user_id left join public.profiles a on a.user_id = g.admin
    where p_user is null or g.user_id = p_user order by g.id desc limit 300) x);
end $$;

/* Oynadagi hamma tovar: yangi bezak, kottej, villa, paket, lot qo'shilsa — avtomatik shu yerda. */
create function public.admin_gift_catalog() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.gift_owner();
  return jsonb_build_object(
    'decor', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'slot', slot, 'model', model_id, 'uz', name_uz, 'ru', name_ru, 'coins', price_coins, 'uzs', price_uzs,
        'premium', is_premium, 'season', season_from is not null, 'set', set_id, 'active', is_active, 'left', case when stock is null then null else stock - sold end) order by slot, sort, id), '[]')
      from public.decor_catalog where not is_archived),
    'sets', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'uz', s.name_uz, 'ru', s.name_ru, 'items', (select jsonb_agg(c.id order by c.sort) from public.decor_catalog c where c.set_id = s.id)) order by s.id), '[]')
      from public.decor_sets s where exists (select 1 from public.decor_catalog c where c.set_id = s.id)),
    'designs', coalesce(private.setting('premium') -> 'designs', '[]'),
    'villas', coalesce(private.setting('premium') -> 'villas', '[]'),
    'packs', coalesce(private.setting('premium') -> 'packs', '[]'),
    'maxTier', private.max_tier(),
    'lots', (select coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'uz', l.name_uz, 'ru', l.name_ru, 'grp', l.grp,
        'owner', (select coalesce(p.instagram, p.login) from public.profiles p where p.user_id = l.owner),
        'auction', exists (select 1 from public.auctions a where a.lot_id = l.id and a.status = 'open')) order by l.sort), '[]') from public.lots l));
end $$;

/* Joy tanlash: bo'sh joylar (markazga yaqinlari birinchi) va odamning o'z uylari.
   p_kind: house — har qanday bo'sh uchastka (ochiq tumanlar oldin; admin yopiq tumanga ham bera oladi); design — odamning kottejlari + bo'sh kottej uchastkalari;
           tier — odamning dizaynsiz hovlilari; villa — bo'sh Palma villa joylari. */
create function public.admin_gift_places(p_kind text, p_user uuid default null, p_limit int default 40) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare lim int := least(greatest(coalesce(p_limit, 40), 1), 200);
begin
  perform private.gift_owner();
  if p_kind = 'villa' then
    return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'x', x.x, 'z', x.z, 'label', 'Barg ' || x.frond || ' · ' || x.n)), '[]') from (
      select pp.* from public.palma_plots pp where private.villa_free(pp.id) order by pp.frond, pp.n limit lim) x);
  end if;
  if p_kind not in ('house', 'design', 'tier') then perform private.fail('bad_format'); end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'x', x.x, 'z', x.z, 'type', x.type, 'mine', x.mine, 'tier', x.tier, 'design', x.design, 'label', private.address(x.id), 'open', x.open) order by x.mine desc, x.open desc, x.dist), '[]') from (
    (select p.id, p.x, p.z, p.type, true as mine, s.tier, s.design, true as open, (p.x * p.x + p.z * p.z) as dist
      from public.plot_state s join public.plots p on p.id = s.plot_id
      where p_user is not null and s.owner = p_user and s.status = 'owned' and p_kind in ('design', 'tier')
        and (p_kind <> 'design' or p.type = 'villa') and (p_kind <> 'tier' or (s.design is null and p.type <> 'kvartira' and s.tier < private.max_tier())))
    union all
    (select p.id, p.x, p.z, p.type, false, null, null, d.is_open, (p.x * p.x + p.z * p.z)
      from public.plots p join public.districts d on d.id = p.district_id
      where p_kind in ('house', 'design') and (p_kind <> 'design' or p.type = 'villa') and private.plot_free(p.id)
      order by d.is_open desc, (p.x * p.x + p.z * p.z), p.id limit lim)) x);
end $$;

-- ---------- Oluvchi: sovg'alar (tabrik kartasi va "Sovg'alar" qutisi) ----------
/* Oxirgi 30 sovg'a (bekor qilinganlarsiz). `items` — bezak sovg'asidagi bezaklar (qutida ko'rsatish uchun). */
create function public.my_gifts() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles := private.me();
begin
  return (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('id', g.id, 'kind', g.kind, 'uz', g.title_uz, 'ru', g.title_ru, 'message', g.message, 'plot', g.plot, 'at', g.created_at,
      'seen', g.seen_at is not null, 'design', g.payload ->> 'design', 'lot', g.payload ->> 'lot',
      'items', (select jsonb_agg(i.decor_id) from private.gift_items(g) i))) order by g.id desc), '[]')
    from (select * from public.admin_gifts where user_id = me.user_id and cancelled_at is null order by id desc limit 30) g);
end $$;
/* Tabrik kartasi ko'rildi. */
create function public.my_gifts_seen() returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.me();
begin
  update public.admin_gifts set seen_at = now() where user_id = me.user_id and seen_at is null;
end $$;

revoke all on function private.gift_owner(), private.plot_free(text), private.design_places(jsonb, text), private.gift_plot(uuid, text, int, text), private.gift_decor(uuid, text, int),
  private.decor_placed(uuid, text), private.gift_items(public.admin_gifts) from public, anon, authenticated;
select private.apply_grants();
