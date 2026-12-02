/* 36-qadam: binolar auksioni (Telegram bot orqali).
   - Lot — shahardagi tayyor bino (ID bo'yicha: jamoat binosi, mahalla markazidagi bino, do'kon, ofis). Bino qayta chizilsa ham lot shu ID'da qoladi.
   - Sotuvdami — admin belgilaydi (`for_sale`). Davlat binolari (prezident, hokimiyat, sud, masjid) va ofislar (biznes markazi) hozir sotilmaydi.
   - Jarayon: so'rov (Telegram + uyi bor) → N ta so'rov (settings.auction.requests, 15) → adminga xabar → admin boshlang'ich narx → 1 kunlik auksion.
   - Stavka oldindan Stars bilan; oshirib yuborilsa oldingi stavka avtomatik qaytariladi (navbat: bids.status = 'refund', server Telegram'da qaytaradi).
   - Oxirgi 5 daqiqada stavka — muddat +5 daqiqa; tugashiga 1 soat qolganda eslatma; g'olib — abadiy egasi (oltin nik, lavha, nom, Instagram). */

insert into public.settings (key, value, is_public) values
  ('auction', '{"requests":15,"hours":24,"step":10,"extendMinutes":5,"remindMinutes":60}', true)
on conflict (key) do nothing;

-- ---------- Lotlar ----------
create table public.lots (
  id text primary key,
  kind text not null,
  grp text not null check (grp in ('social', 'commerce', 'business', 'state')),
  name_uz text not null,
  name_ru text not null,
  for_sale boolean not null default false,
  owner uuid references public.profiles on delete set null,
  title text,
  instagram text,
  won_at timestamptz,
  won_stars int,
  sort int not null default 0
);
create table public.lot_requests (
  lot_id text not null references public.lots on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lot_id, user_id)
);
create table public.auctions (
  id bigint generated always as identity primary key,
  lot_id text not null references public.lots,
  status text not null default 'open' check (status in ('open', 'closed', 'unsold', 'cancelled')),
  start_stars int not null check (start_stars >= 1),
  step int not null check (step >= 1),
  ends_at timestamptz not null,
  reminded boolean not null default false,
  winner uuid references public.profiles on delete set null,
  final_stars int,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);
create unique index auctions_one_open on public.auctions (lot_id) where status = 'open';
create table public.bids (
  id bigint generated always as identity primary key,
  auction_id bigint not null references public.auctions,
  user_id uuid references public.profiles on delete set null,
  stars int not null check (stars >= 1),
  order_id uuid references public.orders,
  status text not null check (status in ('leading', 'won', 'refund', 'refunded')),
  reason text,
  created_at timestamptz not null default now(),
  refunded_at timestamptz
);
create index bids_auction on public.bids (auction_id, id desc);
create index bids_refund on public.bids (id) where status = 'refund';

-- Jamoat binolari (center.ts: CIVIC).
insert into public.lots (id, kind, grp, name_uz, name_ru, sort) values
  ('kasalxona', 'civic', 'social', 'Kasalxona', 'Больница', 10),
  ('teatr', 'civic', 'social', 'Teatr va muzey', 'Театр и музей', 11),
  ('otochirish', 'civic', 'social', 'O‘t o‘chirish bo‘limi', 'Пожарная часть', 12),
  ('univermag', 'civic', 'social', 'Univermag', 'Универмаг', 13),
  ('bozor', 'civic', 'social', 'Bozor', 'Рынок', 14),
  ('prezident', 'civic', 'state', 'Prezident saroyi', 'Президентский дворец', 90),
  ('hokimiyat', 'civic', 'state', 'Shahar hokimiyati', 'Мэрия города', 91),
  ('sud', 'civic', 'state', 'Shahar sudi', 'Городской суд', 92),
  ('masjid', 'civic', 'state', 'Masjid', 'Мечеть', 93);
-- Mahalla markazlari (zones.ts: MAHALLA_CENTERS, 8 ta): maktab, kafe, do'kon.
insert into public.lots (id, kind, grp, name_uz, name_ru, sort)
select format('M%s_%s', k, part), 'markaz', case part when 'maktab' then 'social' else 'commerce' end,
  case part when 'maktab' then 'Maktab' when 'kafe' then 'Kafe' else 'Do‘kon' end || format(' (%s-mahalla markazi)', k),
  case part when 'maktab' then 'Школа' when 'kafe' then 'Кафе' else 'Магазин' end || format(' (центр махалли %s)', k),
  20 + k * 3 + ord
from generate_series(1, 8) k, unnest(array['maktab', 'kafe', 'shop']) with ordinality as t(part, ord);
-- Tijorat joylari (bosh reja): do'konlar — sotuvga chiqishi mumkin; ofislar (biznes markazi) — keyin.
insert into public.lots (id, kind, grp, name_uz, name_ru, sort)
select c.id, c.type, case c.type when 'dokon' then 'commerce' else 'business' end,
  case c.type when 'dokon' then 'Do‘kon ' else 'Ofis binosi ' end || c.id, case c.type when 'dokon' then 'Магазин ' else 'Офисное здание ' end || c.id, 100 + row_number() over (order by c.id)
from public.commerce c where c.type in ('dokon', 'ofis');

alter table public.lots enable row level security;
alter table public.lot_requests enable row level security;
alter table public.auctions enable row level security;
alter table public.bids enable row level security;

alter table public.orders drop constraint orders_kind_check;
alter table public.orders add constraint orders_kind_check check (kind in ('plot','tier','decor','expansion','label','street_name','commerce','coins','salute','bid'));
alter table public.channel_posts drop constraint channel_posts_kind_check;
alter table public.channel_posts add constraint channel_posts_kind_check check (kind in ('daily','yard','project','milestone','auction_open','auction_won'));

-- ---------- Yordamchilar ----------
create function private.auction_num(k text, fallback numeric) returns int language sql stable set search_path = '' as $$
  select private.num('auction.' || k, fallback)::int
$$;
create function private.lot_name(l public.lots) returns jsonb language sql stable set search_path = '' as $$
  select jsonb_build_object('lot', l.id, 'uz', coalesce(nullif(l.title, ''), l.name_uz), 'ru', coalesce(nullif(l.title, ''), l.name_ru))
$$;
/* Hozirgi eng yuqori stavka (yo'q bo'lsa null). */
create function private.auction_top(a bigint) returns public.bids language sql stable set search_path = '' as $$
  select * from public.bids where auction_id = a and status in ('leading', 'won') order by stars desc, id limit 1
$$;
/* Keyingi stavka kamida shuncha. */
create function private.auction_min(a public.auctions) returns int language sql stable set search_path = '' as $$
  select coalesce((private.auction_top(a.id)).stars + a.step, a.start_stars)
$$;
/* Egasi-adminlar (lot to'ldi, sotilmadi xabarlari). */
create function private.notify_admins(k text, d jsonb) returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, kind, data) select p.user_id, k, d from public.profiles p where private.is_owner(p)
$$;
create function private.lot_participants(a bigint) returns setof uuid language sql stable set search_path = '' as $$
  select distinct user_id from public.bids where auction_id = a and user_id is not null
  union select r.user_id from public.lot_requests r join public.auctions x on x.lot_id = r.lot_id where x.id = a
$$;

-- ---------- Ochiq ma'lumot ----------
/* Sotuvdagi va egali lotlar (sayt: bino oynasi, oltin nik). */
create function public.api_lots() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'grp', l.grp, 'uz', l.name_uz, 'ru', l.name_ru, 'forSale', l.for_sale, 'title', l.title, 'instagram', l.instagram,
    'owner', (select p.instagram from public.profiles p where p.user_id = l.owner), 'wonStars', l.won_stars,
    'requests', (select count(*) from public.lot_requests r where r.lot_id = l.id),
    'auction', (select jsonb_build_object('id', a.id, 'endsAt', a.ends_at, 'start', a.start_stars, 'step', a.step, 'min', private.auction_min(a),
        'top', (private.auction_top(a.id)).stars, 'leader', (select p.instagram from public.profiles p where p.user_id = (private.auction_top(a.id)).user_id))
      from public.auctions a where a.lot_id = l.id and a.status = 'open')
  ) order by l.sort), '[]')
  from public.lots l where l.for_sale or l.owner is not null
$$;
/* Stavkalar tarixi (oxirgi auksion): nik, narx, vaqt. */
create function public.api_lot_bids(p_lot text) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('nick', p.instagram, 'stars', b.stars, 'at', b.created_at, 'status', b.status) order by b.id desc), '[]')
  from public.bids b left join public.profiles p on p.user_id = b.user_id
  where b.auction_id = (select max(id) from public.auctions where lot_id = p_lot)
$$;

-- ---------- So'rov ----------
create function private.lot_request(uid uuid, p_lot text, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare l public.lots; n int; need int := private.auction_num('requests', 15);
begin
  perform private.rate('lot:' || uid, 30, 3600);
  -- Lot qatori qulflanadi: bir vaqtdagi so'rovlar chegarani ikki marta (yoki umuman) o'tkazib yubormasin.
  select * into l from public.lots where id = p_lot for update;
  if l.id is null then perform private.fail('not_found'); end if;
  if p_on then
    if not l.for_sale or l.owner is not null or exists (select 1 from public.auctions where lot_id = l.id and status = 'open') then perform private.fail('not_for_sale'); end if;
    if not private.can_trade(uid) then perform private.fail('trade_needs_house'); end if;
    insert into public.lot_requests (lot_id, user_id) values (l.id, uid) on conflict do nothing;
    n := (select count(*) from public.lot_requests where lot_id = l.id);
    -- Aynan chegaraga yetganda adminga bir marta.
    if found and n = need then perform private.notify_admins('lot_ready', private.lot_name(l) || jsonb_build_object('n', n)); end if;
  else
    delete from public.lot_requests where lot_id = l.id and user_id = uid;
  end if;
  return jsonb_build_object('lot', l.id, 'requests', (select count(*) from public.lot_requests where lot_id = l.id), 'need', need,
    'mine', exists (select 1 from public.lot_requests where lot_id = l.id and user_id = uid));
end $$;
create function public.my_lot_request(p_lot text, p_on boolean) returns jsonb language sql security definer set search_path = '' as $$
  select private.lot_request((private.writable()).user_id, p_lot, p_on)
$$;
create function public.svc_lot_request(p_telegram bigint, p_lot text, p_on boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare uid uuid := (select user_id from public.profiles where telegram_id = p_telegram and not is_banned);
begin
  if uid is null then perform private.fail('user_not_found'); end if;
  return private.lot_request(uid, p_lot, p_on);
end $$;
create function public.my_lot_requests() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(lot_id), '[]') from public.lot_requests where user_id = auth.uid()
$$;
/* Bot: lot kartasi (so'rov qilganmi, auksion holati). */
create function public.svc_lot(p_telegram bigint, p_lot text) returns jsonb language sql stable security definer set search_path = '' as $$
  select (select x from jsonb_array_elements(public.api_lots()) x where x ->> 'id' = p_lot)
    || jsonb_build_object('need', private.auction_num('requests', 15),
      'mine', exists (select 1 from public.lot_requests r join public.profiles p on p.user_id = r.user_id where r.lot_id = p_lot and p.telegram_id = p_telegram),
      'leading', exists (select 1 from public.bids b join public.auctions a on a.id = b.auction_id join public.profiles p on p.user_id = b.user_id
        where a.lot_id = p_lot and a.status = 'open' and b.status = 'leading' and p.telegram_id = p_telegram))
$$;

-- ---------- Auksion: ochish, bekor qilish ----------
create function private.auction_open(p_lot text, p_stars int, p_hours int, p_step int) returns public.auctions language plpgsql security definer set search_path = '' as $$
declare l public.lots; a public.auctions; hours int := coalesce(p_hours, private.auction_num('hours', 24)); step int := coalesce(p_step, private.auction_num('step', 10));
begin
  select * into l from public.lots where id = p_lot for update;
  if l.id is null then perform private.fail('not_found'); end if;
  if l.owner is not null or l.grp in ('state', 'business') then perform private.fail('not_for_sale'); end if;
  if p_stars is null or p_stars < 1 or p_stars > 1000000 or hours not between 1 and 720 or step not between 1 and 100000 then perform private.fail('bad_format'); end if;
  if exists (select 1 from public.auctions where lot_id = l.id and status = 'open') then perform private.fail('already_open'); end if;
  update public.lots set for_sale = true where id = l.id;
  insert into public.auctions (lot_id, start_stars, step, ends_at) values (l.id, p_stars, step, now() + make_interval(hours => hours)) returning * into a;
  perform private.notify(u, 'auction_open', private.lot_name(l) || jsonb_build_object('stars', p_stars, 'ends', a.ends_at)) from private.lot_participants(a.id) u;
  insert into public.channel_posts (kind, data) values ('auction_open', private.lot_name(l) || jsonb_build_object('stars', p_stars, 'ends', a.ends_at));
  return a;
end $$;
create function public.admin_auction_start(p_lot text, p_stars int, p_hours int default null, p_step int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.require('orders'); a public.auctions;
begin
  a := private.auction_open(p_lot, p_stars, p_hours, p_step);
  perform private.audit('auction:start', jsonb_build_object('lot', p_lot, 'stars', p_stars, 'auction', a.id, 'by', me.user_id));
  return to_jsonb(a);
end $$;
/* Bot: egasi `/auksion <bino> <narx> [soat]`. */
create function public.svc_auction_start(p_telegram bigint, p_lot text, p_stars int, p_hours int default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles := (select p from public.profiles p where p.telegram_id = p_telegram);
begin
  if me.user_id is null or not private.is_owner(me) then perform private.fail('forbidden'); end if;
  return to_jsonb(private.auction_open(p_lot, p_stars, p_hours, null));
end $$;
create function public.admin_auction_cancel(p_auction bigint) returns void language plpgsql security definer set search_path = '' as $$
declare a public.auctions;
begin
  perform private.require('orders');
  update public.auctions set status = 'cancelled', closed_at = now() where id = p_auction and status = 'open' returning * into a;
  if a.id is null then perform private.fail('not_found'); end if;
  -- Bekor qilinsa — hamma (yetakchi) stavkalar qaytadi.
  update public.bids set status = 'refund', reason = 'cancelled' where auction_id = a.id and status = 'leading';
  perform private.notify(u, 'auction_cancelled', private.lot_name(l)) from private.lot_participants(a.id) u, public.lots l where l.id = a.lot_id;
  perform private.audit('auction:cancel', jsonb_build_object('auction', a.id));
end $$;

-- ---------- Stavka: buyurtma, to'lov oldidan tekshiruv, bajarish ----------
/* Stavka to'g'rimi: auksion ochiq, muddati o'tmagan, narx yetarli, o'zi yetakchi emas, Telegram va uyi bor. */
create function private.bid_check(uid uuid, p jsonb) returns public.auctions language plpgsql stable security definer set search_path = '' as $$
declare a public.auctions; stars int;
begin
  if not (p ->> 'auction') ~ '^[0-9]{1,12}$' or not (p ->> 'stars') ~ '^[0-9]{1,7}$' then perform private.fail('bad_format'); end if;
  select * into a from public.auctions where id = (p ->> 'auction')::bigint;
  if a.id is null or a.status <> 'open' or a.ends_at <= now() then perform private.fail('auction_closed'); end if;
  if not private.can_trade(uid) then perform private.fail('trade_needs_house'); end if;
  stars := (p ->> 'stars')::int;
  if (private.auction_top(a.id)).user_id = uid then perform private.fail('already_leading'); end if;
  if stars < private.auction_min(a) then perform private.fail('bid_low'); end if;
  return a;
end $$;

alter function private.quote(public.profiles, text, jsonb) rename to quote_v31;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind <> 'bid' then return private.quote_v31(me, p_kind, p); end if;
  perform private.bid_check(me.user_id, p);
  return (p ->> 'stars')::int * private.num('premium.starsRate', 200)::int; -- so'mda (faqat hisob uchun; to'lov — Stars)
end $$;
alter function private.stars_price(text, jsonb, int) rename to stars_price_v31;
create function private.stars_price(p_kind text, p jsonb, p_uzs int) returns int language sql stable set search_path = '' as $$
  select case when p_kind = 'bid' then (p ->> 'stars')::int else private.stars_price_v31(p_kind, p, p_uzs) end
$$;
alter function private.order_title(text, jsonb) rename to order_title_v31;
create function private.order_title(p_kind text, p jsonb) returns text language sql stable set search_path = '' as $$
  select case when p_kind = 'bid' then 'Stavka: ' || coalesce((select coalesce(nullif(l.title, ''), l.name_uz) from public.auctions a join public.lots l on l.id = a.lot_id
    where a.id = case when (p ->> 'auction') ~ '^[0-9]{1,12}$' then (p ->> 'auction')::bigint end), 'bino') else private.order_title_v31(p_kind, p) end
$$;

/* To'lov oldidan (pre_checkout): stavka hali ham to'g'rimi — yo'q bo'lsa Telegram to'lovni o'tkazmaydi. */
alter function public.svc_stars_check(uuid, bigint, int) rename to svc_stars_check_v31;
alter function public.svc_stars_check_v31(uuid, bigint, int) set schema private;
create function public.svc_stars_check(p_order uuid, p_telegram bigint, p_stars int) returns boolean language plpgsql stable security definer set search_path = '' as $$
declare o public.orders;
begin
  if not private.svc_stars_check_v31(p_order, p_telegram, p_stars) then return false; end if;
  select * into o from public.orders where id = p_order;
  if o.kind <> 'bid' then return true; end if;
  perform private.bid_check(o.user_id, o.payload);
  return true;
exception when others then
  return false;
end $$;

alter function private.fulfil(public.orders) rename to fulfil_v31;
create function private.fulfil(o public.orders) returns void language plpgsql security definer set search_path = '' as $$
declare a public.auctions; prev public.bids; l public.lots; ext int := private.auction_num('extendMinutes', 5); nick text;
begin
  if o.kind <> 'bid' then perform private.fulfil_v31(o); return; end if;
  select * into a from public.auctions where id = (o.payload ->> 'auction')::bigint for update;
  -- Kech qolgan yoki endi past stavka: pul qaytadi (to'lov baribir qabul qilingan).
  begin
    perform private.bid_check(o.user_id, o.payload);
  exception when others then
    insert into public.bids (auction_id, user_id, stars, order_id, status, reason) values (a.id, o.user_id, (o.payload ->> 'stars')::int, o.id, 'refund', 'late');
    perform private.notify(o.user_id, 'bid_late', private.lot_name(x) || jsonb_build_object('stars', (o.payload ->> 'stars')::int)) from public.lots x where x.id = a.lot_id;
    return;
  end;
  select * into l from public.lots where id = a.lot_id;
  prev := private.auction_top(a.id);
  nick := (select instagram from public.profiles where user_id = o.user_id);
  if prev.id is not null then
    update public.bids set status = 'refund', reason = 'outbid' where id = prev.id;
    perform private.notify(prev.user_id, 'outbid', private.lot_name(l) || jsonb_build_object('nick', nick, 'stars', (o.payload ->> 'stars')::int, 'min', (o.payload ->> 'stars')::int + a.step));
  end if;
  insert into public.bids (auction_id, user_id, stars, order_id, status) values (a.id, o.user_id, (o.payload ->> 'stars')::int, o.id, 'leading');
  -- Oxirgi daqiqalarda stavka — muddat cho'ziladi.
  if a.ends_at - now() < make_interval(mins => ext) then update public.auctions set ends_at = ends_at + make_interval(mins => ext) where id = a.id; end if;
end $$;
revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v31(public.profiles, text, jsonb), private.stars_price(text, jsonb, int), private.stars_price_v31(text, jsonb, int),
  private.order_title(text, jsonb), private.order_title_v31(text, jsonb), private.fulfil(public.orders), private.fulfil_v31(public.orders), private.svc_stars_check_v31(uuid, bigint, int),
  private.bid_check(uuid, jsonb), private.auction_open(text, int, int, int), private.lot_request(uuid, text, boolean), private.notify_admins(text, jsonb), private.stars_order_base(bigint, text, jsonb) from public, anon, authenticated;

/* Bot: stavka buyurtmasi (ichki funksiya; tashqi `svc_stars_order` — `payments_stars` tekshiruvi, 0031). Ro'yxatga 'bid' qo'shildi. */
create or replace function private.stars_order_base(p_telegram bigint, p_kind text, p_payload jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles; v_amount int; v_stars int; o public.orders; mins int := private.num('reserve_minutes', 30)::int;
begin
  if not private.flag('payments_enabled') then perform private.fail('payments_off'); end if;
  select * into me from public.profiles where telegram_id = p_telegram;
  if me.user_id is null then perform private.fail('user_not_found'); end if;
  if me.is_banned then perform private.fail('banned'); end if;
  if p_kind not in ('coins','plot','decor','salute','tier','bid') then perform private.fail('bad_format'); end if;
  perform private.rate('order:' || me.user_id, 15, 3600);
  if (select count(*) from public.orders where user_id = me.user_id and status = 'pending' and expires_at > now()) >= 3 then perform private.fail('too_many_orders'); end if;
  if p_kind = 'plot' and exists (select 1 from public.orders where user_id = me.user_id and kind = 'plot' and status = 'pending' and expires_at > now()) then perform private.fail('too_many_orders'); end if;
  perform pg_catalog.pg_advisory_xact_lock(421001); -- band qilish ketma-ket (my_order bilan bir xil)
  v_amount := private.quote(me, p_kind, p_payload);
  -- Stars narxi kamida 50 ⭐ (premium.starsMin); stavka — o'z narxi.
  v_stars := private.stars_price(p_kind, p_payload, v_amount);
  if v_stars is null then perform private.fail('stars_unavailable'); end if;
  -- Stavka buyurtmasi qisqa (to'lov qilinmasa tez eskiradi).
  insert into public.orders (user_id, kind, payload, amount, pay_amount, provider, expires_at)
    values (me.user_id, p_kind, p_payload, v_amount, v_stars, 'stars', now() + make_interval(mins => case when p_kind = 'bid' then 10 else mins end)) returning * into o;
  if p_kind = 'plot' then
    delete from public.plot_state where plot_id = p_payload ->> 'plot' and status = 'reserved';
    insert into public.plot_state (plot_id, status, owner, reserved_until, reserved_order) values (p_payload ->> 'plot', 'reserved', me.user_id, o.expires_at, o.id);
  end if;
  return jsonb_build_object('id', o.id, 'stars', o.pay_amount, 'title', private.order_title(p_kind, p_payload));
end $$;

-- ---------- Qaytarish navbati (server Telegram'da qaytaradi) ----------
create function public.svc_auction_refunds(p_limit int default 20) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('bid', b.id, 'provider', y.provider, 'external', y.external_id, 'telegram', p.telegram_id, 'stars', b.stars, 'payment', y.id) order by b.id), '[]')
  from (select * from public.bids where status = 'refund' order by id limit p_limit) b
  left join public.payments y on y.order_id = b.order_id and y.status <> 'refunded'
  left join public.profiles p on p.user_id = b.user_id
$$;
/* Qaytarildi (Telegram tasdiqladi yoki sinov to'lovi): to'lov va buyurtma "qaytarilgan". */
create function public.svc_auction_refunded(p_bid bigint) returns void language plpgsql security definer set search_path = '' as $$
declare b public.bids; pay bigint;
begin
  update public.bids set status = 'refunded', refunded_at = now() where id = p_bid and status = 'refund' returning * into b;
  if b.id is null then return; end if;
  select id into pay from public.payments where order_id = b.order_id and status <> 'refunded' limit 1;
  if pay is not null then perform private.refund_payment(pay); end if;
end $$;

-- ---------- Har 10 daqiqada: tugash, eslatma ----------
create function public.svc_auction_tick() returns jsonb language plpgsql security definer set search_path = '' as $$
declare a public.auctions; l public.lots; top public.bids; v_closed int := 0; v_reminded int := 0; nick text;
begin
  for a in select * from public.auctions where status = 'open' and ends_at <= now() order by id for update skip locked loop
    select * into l from public.lots where id = a.lot_id for update;
    top := private.auction_top(a.id);
    if top.id is null then
      update public.auctions set status = 'unsold', closed_at = now() where id = a.id;
      perform private.notify_admins('auction_unsold', private.lot_name(l));
    else
      update public.bids set status = 'won' where id = top.id;
      update public.auctions set status = 'closed', closed_at = now(), winner = top.user_id, final_stars = top.stars where id = a.id;
      update public.lots set owner = top.user_id, won_at = now(), won_stars = top.stars, for_sale = false where id = l.id;
      nick := (select instagram from public.profiles where user_id = top.user_id);
      perform private.notify(top.user_id, 'auction_won', private.lot_name(l) || jsonb_build_object('stars', top.stars));
      -- Natija: stavka qo'yganlar va so'rov qoldirganlarga (so'rovlar shundan keyin o'chiriladi).
      perform private.notify(u, 'auction_result', private.lot_name(l) || jsonb_build_object('nick', nick, 'stars', top.stars)) from private.lot_participants(a.id) u where u <> top.user_id;
      delete from public.lot_requests where lot_id = l.id;
      insert into public.channel_posts (kind, data) values ('auction_won', private.lot_name(l) || jsonb_build_object('nick', nick, 'stars', top.stars));
    end if;
    v_closed := v_closed + 1;
  end loop;
  for a in select * from public.auctions where status = 'open' and not reminded and ends_at - now() <= make_interval(mins => private.auction_num('remindMinutes', 60)) for update skip locked loop
    update public.auctions set reminded = true where id = a.id;
    perform private.notify(u, 'auction_soon', private.lot_name(x) || jsonb_build_object('top', (private.auction_top(a.id)).stars, 'ends', a.ends_at))
      from private.lot_participants(a.id) u, public.lots x where x.id = a.lot_id;
    v_reminded := v_reminded + 1;
  end loop;
  return jsonb_build_object('closed', v_closed, 'reminded', v_reminded);
end $$;

-- ---------- G'olib: nom va Instagram havolasi ----------
create function private.clean_insta_url(t text) returns text language plpgsql stable set search_path = '' as $$
declare v text := btrim(coalesce(t, ''));
begin
  if v = '' then return null; end if;
  v := regexp_replace(v, '^(https?://)?(www\.)?instagram\.com/', '', 'i');
  v := regexp_replace(v, '[/?#].*$', '');
  v := ltrim(v, '@');
  if v !~ '^[A-Za-z0-9._]{1,30}$' then perform private.fail('bad_link'); end if;
  return 'https://instagram.com/' || lower(v);
end $$;
create function public.my_lot_edit(p_lot text, p_title text, p_instagram text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable(); l public.lots;
begin
  perform private.rate('lot_edit:' || me.user_id, 20, 3600);
  update public.lots set title = nullif(private.clean_text(p_title, 40, true), ''), instagram = private.clean_insta_url(p_instagram)
    where id = p_lot and owner = me.user_id returning * into l;
  if l.id is null then perform private.fail('not_owner'); end if;
  return jsonb_build_object('title', l.title, 'instagram', l.instagram);
end $$;

-- ---------- Admin ----------
create function public.admin_lots() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require('orders');
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id', l.id, 'kind', l.kind, 'grp', l.grp, 'uz', l.name_uz, 'forSale', l.for_sale, 'title', l.title, 'instagram', l.instagram,
    'owner', (select p.instagram from public.profiles p where p.user_id = l.owner), 'wonStars', l.won_stars,
    'requests', (select count(*) from public.lot_requests r where r.lot_id = l.id),
    'auction', (select jsonb_build_object('id', a.id, 'status', a.status, 'endsAt', a.ends_at, 'start', a.start_stars, 'step', a.step, 'top', (private.auction_top(a.id)).stars, 'bids', (select count(*) from public.bids b where b.auction_id = a.id))
      from public.auctions a where a.lot_id = l.id order by a.id desc limit 1)
  ) order by l.sort), '[]') from public.lots l);
end $$;
create function public.admin_lot_set(p_id text, p_for_sale boolean default null, p_title text default null, p_instagram text default null) returns void language plpgsql security definer set search_path = '' as $$
declare l public.lots;
begin
  perform private.require('orders');
  select * into l from public.lots where id = p_id for update;
  if l.id is null then perform private.fail('not_found'); end if;
  if p_for_sale is not null then
    -- Davlat binolari va biznes markazi (ofislar) hozir sotilmaydi.
    if p_for_sale and l.grp in ('state', 'business') then perform private.fail('not_for_sale'); end if;
    update public.lots set for_sale = p_for_sale where id = l.id;
  end if;
  if p_title is not null then update public.lots set title = nullif(private.clean_text(p_title, 40, true), '') where id = l.id; end if;
  if p_instagram is not null then update public.lots set instagram = private.clean_insta_url(p_instagram) where id = l.id; end if;
  perform private.audit('lot:set', jsonb_build_object('lot', l.id, 'forSale', p_for_sale, 'title', p_title, 'instagram', p_instagram));
end $$;

select private.apply_grants();
