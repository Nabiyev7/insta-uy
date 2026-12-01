/* 31-qadam: 7 ta premium bezak (faqat Telegram Stars, 60–120 ⭐).
   - Katalogda `is_premium` (tangaga sotilmaydi, level cheklovi yo'q; min_level — nuqtasi ochiladigan level, pulli joylash uni talab qilmaydi). Narx so'mda = ⭐ × premium.starsRate (200) — Stars narxi aniq chiqadi; adminda o'zgartiriladi.
   - Hovlining katta nuqtasiga (old_hovli_chap), neon — tomga (tom nuqtasi pulli bezak uchun 1-leveldan; dizaynli uyda ham faqat neon).
   - Vertolyot va kinoteatr kichik hovliga (24×34) sig'maydi — "no_room".
   - Mushakbozlik: egasi kuniga 1 marta otadi; jonli server shu yozuvni tekshirib, atrofdagilarga yuboradi. */

insert into public.decor_catalog as c (id, slot, model_id, name_uz, name_ru, price_uzs, price_coins, stock, spots, min_level, sort, is_new, is_premium, level_auto) values
('pb_vertolyot','yard','pb_vertolyot','Vertolyot va maydoncha','Вертолёт с площадкой',24000,0,null,array['left'],2,900,true,true,false),
('pb_kino','yard','pb_kino','Ochiq havodagi kinoteatr','Кинотеатр под открытым небом',22000,0,null,array['left'],2,901,true,true,false),
('pb_raqs','yard','pb_raqs','Raqs maydonchasi va DJ','Танцпол с диджеем',20000,0,null,array['left'],2,902,true,true,false),
('pb_shar','yard','pb_shar','Havo shari','Воздушный шар',18000,0,null,array['left'],2,903,true,true,false),
('pb_neon','roof','pb_neon','Neon nik yozuvi','Неоновая вывеска с ником',16000,0,null,array['roof'],4,904,true,true,false),
('pb_mushak','yard','pb_mushak','Mushakbozlik','Фейерверк',14000,0,null,array['left'],2,905,true,true,false),
('pb_prozhektor','yard','pb_prozhektor','Prozhektorlar','Прожекторы',12000,0,null,array['left'],2,906,true,true,false)
on conflict (id) do nothing;

-- Tom: pulga olingan bezak (neon) 1-leveldan.
update public.decor_anchors set paid_level = 1 where id = 'roof';

-- ---------- Joylash: katta bezakka joy, dizaynli uyda tomga faqat neon ----------
create or replace function public.my_place_decor(p_plot text, p_places jsonb) returns void language plpgsql security definer set search_path = '' as $$
begin
  if jsonb_typeof(p_places) = 'object' then
    if (select design from public.plot_state where plot_id = p_plot) is not null
      and exists (select 1 from jsonb_each_text(p_places) e where e.key not in ('fence', 'gate', 'sign') and not (e.key = 'roof' and e.value = 'pb_neon')) then
      perform private.fail('wrong_spot');
    end if;
    if exists (select 1 from jsonb_each_text(p_places) e where e.value in ('pb_vertolyot', 'pb_kino'))
      and (select type from public.plots where id = p_plot) = 'hovli' then
      perform private.fail('no_room');
    end if;
  end if;
  perform private.my_place_decor_v22(p_plot, p_places);
end $$;

-- ---------- Mushakbozlik: kuniga 1 marta ----------
-- Kun Toshkent vaqti bilan (yarim tunda) almashadi; foydalanuvchi o'chirilsa yozuvlari ham o'chadi.
create table public.fireworks (plot_id text not null references public.plots, day date not null default (now() at time zone 'Asia/Tashkent')::date, user_id uuid not null references public.profiles on delete cascade, fired_at timestamptz not null default now(), primary key (plot_id, day));
alter table public.fireworks enable row level security;

create function public.my_fireworks(p_plot text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare st public.plot_state := private.own_plot(p_plot);
begin
  if not exists (select 1 from jsonb_each_text(st.places) e where e.value = 'pb_mushak') then perform private.fail('not_owned'); end if;
  insert into public.fireworks (plot_id, user_id) values (p_plot, st.owner) on conflict do nothing;
  if not found then perform private.fail('fireworks_today'); end if;
  return jsonb_build_object('plot', p_plot, 'at', now());
end $$;

/* Jonli server: shu uchastkada hozirgina (20 s ichida) mushak otildimi — boshqalarga yuborishdan oldin. */
create function public.svc_fireworks_recent(p_plot text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.fireworks where plot_id = p_plot and fired_at > now() - interval '20 seconds')
$$;
select private.apply_grants();
