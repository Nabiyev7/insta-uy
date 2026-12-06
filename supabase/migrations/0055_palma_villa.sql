/* 41-qadam: Palma orol villalari (10 dizayn) va 39 bezak — HAMMASI TANGAGA (egasi, 2026-12-06). Faqat lokalda; serverga — egasi aytganda.
   - `palma_villas`: villa egasi, dizayn (V01–V10), joylardagi bezaklar (`joy → vb_<id>`). Uchastkalar `palma_plots` (qulflangan) — o'zgarmaydi.
   - Villa olish hozircha faqat egasi-admin (lokal "Hammasi ochiq": `palma_villas_open` = true) — to'lovsiz. Serverdek rejimda va
     saytda `palma_villas_open` = false → yopiq ("Tez kunda"). Pullik sotuv (100–150 ⭐) — keyin, alohida.
   - Bezaklar `decor_catalog` da `slot = 'palma'`, joyi `spots` da. Oddiy uylarga qo'yilmaydi (ularning nuqtalari boshqa), tanga bilan
     faqat Palma villa egasi oladi. Har joyga 1 ta; almashtirilsa eskisi omborda qoladi (egalik soni — oddiy uylardagi qoida).
   - `vb_pristan_oddiy` — tekin, har villada (joy bo'sh bo'lsa sayt o'zi chizadi); sotilmaydi. */

insert into public.decor_catalog as c (id, slot, model_id, name_uz, name_ru, price_uzs, price_coins, stock, spots, min_level, sort, is_new, is_premium, level_auto) values
('vb_darvoza_oltin','palma','vb_darvoza_oltin','Oltin darvoza','Золотые ворота',0,1500,null,array['darvoza'],1,1100,true,false,false),
('vb_darvoza_yogoch','palma','vb_darvoza_yogoch','Yog‘och darvoza','Деревянные ворота',0,400,null,array['darvoza'],1,1101,true,false,false),
('vb_devor_buta','palma','vb_devor_buta','Tirik devor (buta)','Живая изгородь',0,600,null,array['devor'],1,1102,true,false,false),
('vb_devor_shisha','palma','vb_devor_shisha','Shisha panjara','Стеклянное ограждение',0,1500,null,array['devor'],1,1103,true,false,false),
('vb_lavha_oltin','palma','vb_lavha_oltin','Oltin nik lavhasi','Золотая табличка с ником',0,300,null,array['nik_lavha'],1,1104,true,false,false),
('vb_mashina_sedan','palma','vb_mashina_sedan','Sedan','Седан',0,1500,null,array['mashina'],1,1105,true,false,false),
('vb_mashina_jip','palma','vb_mashina_jip','Jip','Джип',0,5000,null,array['mashina'],1,1106,true,false,false),
('vb_mashina_superkar','palma','vb_mashina_superkar','Superkar','Суперкар',0,7500,null,array['mashina'],1,1107,true,false,false),
('vb_yolak_chiroq','palma','vb_yolak_chiroq','Yo‘lak chiroqlari','Фонари вдоль дорожки',0,400,null,array['yolak'],1,1108,true,false,false),
('vb_old_palma','palma','vb_old_palma','Palma + gulzor','Пальма с клумбой',0,600,null,array['old_bog'],1,1109,true,false,false),
('vb_old_gulzor','palma','vb_old_gulzor','Gulzorlar','Клумбы',0,300,null,array['old_bog'],1,1110,true,false,false),
('vb_burchak_daraxt','palma','vb_burchak_daraxt','Daraxt','Дерево',0,200,null,array['old_burchak'],1,1111,true,false,false),
('vb_tuvak','palma','vb_tuvak','Gul tuvaklari','Цветочные горшки',0,150,null,array['eshik_chap'],1,1112,true,false,false),
('vb_it','palma','vb_it','It','Собака',0,300,null,array['eshik_ong'],1,1113,true,false,false),
('vb_tom_quyosh','palma','vb_tom_quyosh','Quyosh panellari','Солнечные панели',0,800,null,array['tom'],1,1114,true,false,false),
('vb_tom_jakuzi','palma','vb_tom_jakuzi','Tomda jakuzi','Джакузи на крыше',0,3000,null,array['tom'],1,1115,true,false,false),
('vb_yon_meva','palma','vb_yon_meva','Mevali daraxtlar','Фруктовые деревья',0,400,null,array['yon_chap'],1,1116,true,false,false),
('vb_yon_sport','palma','vb_yon_sport','Velosiped + basketbol','Велосипед и баскетбол',0,300,null,array['yon_ong'],1,1117,true,false,false),
('vb_basseyn_togri','palma','vb_basseyn_togri','To‘g‘ri basseyn','Прямоугольный бассейн',0,2000,null,array['basseyn'],1,1118,true,false,false),
('vb_basseyn_infinity','palma','vb_basseyn_infinity','Infinity basseyn','Инфинити-бассейн',0,5000,null,array['basseyn'],1,1119,true,false,false),
('vb_basseyn_oval','palma','vb_basseyn_oval','Oval basseyn','Овальный бассейн',0,3000,null,array['basseyn'],1,1120,true,false,false),
('vb_basseyn_koi','palma','vb_basseyn_koi','Koi hovuz','Пруд с карпами кои',0,3500,null,array['basseyn'],1,1121,true,false,false),
('vb_jakuzi','palma','vb_jakuzi','Jakuzi','Джакузи',0,2000,null,array['basseyn_yoni'],1,1122,true,false,false),
('vb_bar','palma','vb_bar','Bar','Бар',0,2500,null,array['basseyn_yoni'],1,1123,true,false,false),
('vb_shezlong','palma','vb_shezlong','Shezlonglar','Шезлонги',0,800,null,array['shezlong'],1,1124,true,false,false),
('vb_lounge_besedka','palma','vb_lounge_besedka','Besedka','Беседка',0,2500,null,array['lounge'],1,1125,true,false,false),
('vb_lounge_gril','palma','vb_lounge_gril','Gril va stol','Гриль и стол',0,2000,null,array['lounge'],1,1126,true,false,false),
('vb_lounge_kabana','palma','vb_lounge_kabana','Kabana','Кабана',0,3000,null,array['lounge'],1,1127,true,false,false),
('vb_plyaj_soyabon','palma','vb_plyaj_soyabon','Plyaj soyabonlari','Пляжные зонты',0,500,null,array['plyaj_chap'],1,1128,true,false,false),
('vb_plyaj_gamak','palma','vb_plyaj_gamak','Gamak','Гамак',0,400,null,array['plyaj_ong'],1,1129,true,false,false),
('vb_plyaj_voleybol','palma','vb_plyaj_voleybol','Voleybol','Волейбол',0,600,null,array['plyaj_markaz'],1,1130,true,false,false),
('vb_gulxan','palma','vb_gulxan','Gulxan','Костёр',0,500,null,array['plyaj_markaz'],1,1131,true,false,false),
('vb_pristan_oddiy','palma','vb_pristan_oddiy','Oddiy pristan (tekin)','Простой причал (бесплатно)',0,0,null,array['pristan'],1,1132,true,false,false),
('vb_pristan_chiroqli','palma','vb_pristan_chiroqli','Chiroqli pristan','Причал с подсветкой',0,2500,null,array['pristan'],1,1133,true,false,false),
('vb_yaxta','palma','vb_yaxta','Yaxta','Яхта',0,10000,null,array['yaxta'],1,1134,true,false,false),
('vb_qayiq','palma','vb_qayiq','Motorli qayiq','Моторная лодка',0,4000,null,array['yaxta'],1,1135,true,false,false),
('vb_katamaran','palma','vb_katamaran','Katamaran','Катамаран',0,7000,null,array['yaxta'],1,1136,true,false,false),
('vb_gidrotsikl','palma','vb_gidrotsikl','Gidrotsikl','Гидроцикл',0,3000,null,array['suvda'],1,1137,true,false,false),
('vb_platforma','palma','vb_platforma','Suzuvchi platforma','Плавучая платформа',0,2000,null,array['suvda'],1,1138,true,false,false)
on conflict (id) do nothing;

create table public.palma_villas (
  plot_id text primary key references public.palma_plots,
  owner uuid not null references public.profiles on delete cascade,
  design text not null check (design ~ '^V(0[1-9]|10)$'),
  places jsonb not null default '{}' check (jsonb_typeof(places) = 'object'),
  created_at timestamptz not null default now()
);
create index palma_villas_owner on public.palma_villas (owner);
alter table public.palma_villas enable row level security;

/* 21 umumiy joy + tom (V05 va V10 da tom yo'q) — `packages/shared/src/palma/villa.ts` bilan bir xil (sinov). */
create function private.palma_spot_ok(p_design text, p_spot text) returns boolean language sql immutable set search_path = '' as $$
  select p_spot = any (array['darvoza','devor','nik_lavha','mashina','yolak','old_bog','old_burchak','eshik_chap','eshik_ong','yon_chap','yon_ong',
    'basseyn','basseyn_yoni','shezlong','lounge','plyaj_chap','plyaj_markaz','plyaj_ong','pristan','yaxta','suvda'])
    or (p_spot = 'tom' and p_design not in ('V05', 'V10'))
$$;
create function private.own_villa(p_plot text) returns public.palma_villas language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable(); v public.palma_villas;
begin
  select * into v from public.palma_villas where plot_id = p_plot for update;
  if v.plot_id is null then perform private.fail('not_found'); end if;
  if v.owner <> me.user_id then perform private.fail('forbidden'); end if;
  return v;
end $$;

/* Villa olish (hozircha faqat egasi-admin, ochiq bo'lsa). */
create function public.my_palma_claim(p_plot text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable();
begin
  if not private.flag('palma_villas_open') or not private.is_owner_admin(me) then perform private.fail('palma_closed'); end if;
  if p_design is null or p_design !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
  if not exists (select 1 from public.palma_plots where id = p_plot) then perform private.fail('not_found'); end if;
  insert into public.palma_villas (plot_id, owner, design) values (p_plot, me.user_id, p_design) on conflict (plot_id) do nothing;
  if not found then perform private.fail('taken'); end if;
end $$;

/* Dizaynni almashtirish: tomi yo'q villaga o'tsa — tomdagi bezak omborga qaytadi. */
create function public.my_palma_design(p_plot text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare v public.palma_villas := private.own_villa(p_plot);
begin
  if p_design is null or p_design !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
  update public.palma_villas set design = p_design, places = case when private.palma_spot_ok(p_design, 'tom') then places else places - 'tom' end where plot_id = v.plot_id;
end $$;

/* Joylash: joy shu villada bor, bezak o'sha joyniki, egasining hamma villalarida qo'yilgani ≤ olgani (tekin pristan — cheklovsiz). */
create function public.my_palma_place(p_plot text, p_places jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v public.palma_villas := private.own_villa(p_plot);
begin
  -- Egasining hamma villalari qulflanadi: parallel so'rovda bitta bezak ikki villaga tushmaydi.
  perform 1 from public.palma_villas where owner = v.owner for update;
  if jsonb_typeof(p_places) is distinct from 'object' or exists (select 1 from jsonb_each(p_places) e where jsonb_typeof(e.value) <> 'string') then perform private.fail('bad_format'); end if;
  if exists (select 1 from jsonb_each_text(p_places) e left join public.decor_catalog c on c.id = e.value and c.slot = 'palma'
      where c.id is null or not private.palma_spot_ok(v.design, e.key) or not e.key = any (c.spots)) then perform private.fail('wrong_spot'); end if;
  if exists (select 1 from (select value as d, count(*) as k from jsonb_each_text(p_places) where value <> 'vb_pristan_oddiy' group by value) x
      where x.k + (select count(*) from public.palma_villas o, jsonb_each_text(o.places) e where o.owner = v.owner and o.plot_id <> v.plot_id and e.value = x.d)
        > coalesce((select qty from public.owned_decor where user_id = v.owner and decor_id = x.d), 0)) then perform private.fail('not_owned'); end if;
  update public.palma_villas set places = p_places where plot_id = v.plot_id;
end $$;

create function public.api_palma() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('plot', v.plot_id, 'design', v.design, 'places', v.places,
    'nick', (select p.instagram from public.profiles p where p.user_id = v.owner), 'isMine', v.owner = auth.uid()) order by v.plot_id), '[]')
  from public.palma_villas v
$$;

/* Tanga bilan: Palma bezagi — faqat Palma villa egasiga; tekin pristan sotilmaydi. */
create or replace function public.my_buy_decor_coins(p_id text) returns int language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.decor_catalog where id = p_id and is_premium) or p_id = 'vb_pristan_oddiy' then perform private.fail('not_for_sale'); end if;
  if exists (select 1 from public.decor_catalog where id = p_id and slot = 'palma')
    and not exists (select 1 from public.palma_villas where owner = auth.uid()) then perform private.fail('no_villa'); end if;
  return private.buy_decor_coins_base(p_id);
end $$;

/* Pulga (karta/Stars, admin xaridi) Palma bezagi sotilmaydi — faqat tangaga va faqat villa egasiga (yuqorida). */
alter function private.quote(public.profiles, text, jsonb) rename to quote_v41;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'decor' and exists (select 1 from public.decor_catalog where id = p ->> 'id' and slot = 'palma') then perform private.fail('not_for_sale'); end if;
  return private.quote_v41(me, p_kind, p);
end $$;
revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v41(public.profiles, text, jsonb) from public, anon, authenticated;

revoke all on function private.palma_spot_ok(text, text) from public, anon, authenticated;
revoke all on function private.own_villa(text) from public, anon, authenticated;
select private.apply_grants();
