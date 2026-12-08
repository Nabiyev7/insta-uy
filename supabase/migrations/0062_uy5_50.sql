/* 50-qadam: "Pog'onali villa — 5 qavat" (p_uy5) — kottej uchastkasiga (30×42) dizaynli uy, hozircha faqat admin sovg'asi (51: admin_gift 'design').
   - Model `premium_uy5` (premium-kit.glb), sozlamada `enabled: false` va `uy5_sale_enabled` = false — do'konda ko'rinmaydi, sotib bo'lmaydi.
   - Uy bilan kelgan bezaklar (hovuzlar, shezlonglar, pergola, gullar) — modelning o'zida, sotilmaydi.
   - Do'kon bezaklari: panjara, darvoza, nik lavhasi va old o'ng burchak (model va hovuzga tegmaydigan joy). Tomda hovuz — neon yo'q.
   - Botdagi xabar nomi: "5 qavatli uy" (giftUz/giftRu). Reyting va oltin yulduz — boshqa kottejlar kabi (design bor). */

alter table public.plot_state drop constraint if exists plot_state_design_check;
alter table public.plot_state add constraint plot_state_design_check check (design in ('p_villa', 'p_shale', 'p_saroy', 'p_uy5'));

insert into public.settings (key, value, is_public) values ('uy5_sale_enabled', 'false', true) on conflict (key) do nothing;
update public.settings set value = jsonb_set(value, '{designs}', coalesce(value -> 'designs', '[]') || jsonb_build_array(jsonb_build_object(
    'id', 'p_uy5', 'uz', 'Pog‘onali villa — 5 qavat', 'ru', 'Террасная вилла — 5 этажей', 'stars', 150, 'enabled', false, 'limit', null,
    'bonusCoins', 0, 'discountPct', 0, 'discountUntil', null, 'giftUz', '5 qavatli uy', 'giftRu', '5-этажный дом')))
  where key = 'premium' and not exists (select 1 from jsonb_array_elements(coalesce(value -> 'designs', '[]')) d where d ->> 'id' = 'p_uy5');

-- ---------- Admin sozlamasi: p_uy5 ham tanilsin ----------
create or replace function private.check_designs_v44(v jsonb) returns void language plpgsql stable set search_path = '' as $$
declare d jsonb;
begin
  if v ? 'designs' and jsonb_typeof(v -> 'designs') <> 'array' then perform private.fail('bad_format'); end if;
  for d in select * from jsonb_array_elements(coalesce(v -> 'designs', '[]')) loop
    if d ->> 'id' not in ('p_villa', 'p_shale', 'p_saroy', 'p_uy5')
      or coalesce(d ->> 'stars', '') !~ '^\d{1,5}$' or (d ->> 'stars')::int < 1
      or (d ->> 'limit' is not null and d ->> 'limit' !~ '^\d{1,6}$')
      or coalesce(d ->> 'bonusCoins', '0') !~ '^\d{1,7}$'
      or coalesce(d ->> 'discountPct', '0') !~ '^\d{1,2}$' or coalesce(d ->> 'discountPct', '0')::int > 90
      or jsonb_typeof(coalesce(d -> 'enabled', 'true')) <> 'boolean' then perform private.fail('bad_format'); end if;
    if d ->> 'discountUntil' is not null then perform (d ->> 'discountUntil')::timestamptz; end if;
  end loop;
end $$;

-- ---------- Sotuv: bayroq yoqilmaguncha p_uy5 sotilmaydi (egasi-admin ham sotib olmaydi — faqat sovg'a) ----------
alter function private.quote(public.profiles, text, jsonb) rename to quote_v57;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'plot' and p ->> 'design' = 'p_uy5' and not private.flag('uy5_sale_enabled') then perform private.fail('not_for_sale'); end if;
  return private.quote_v57(me, p_kind, p);
end $$;

-- ---------- Bezak nuqtalari ----------
/* Dizaynli hovlida bezak qo'yiladigan nuqtami. */
create function private.design_spot_ok(p_design text, p_key text, p_value text) returns boolean language sql immutable set search_path = '' as $$
  select case when p_design = 'p_uy5' then p_key in ('fence', 'gate', 'sign', 'burchak_2')
    else p_key in ('fence', 'gate', 'sign') or (p_key = 'roof' and p_value = 'pb_neon') end
$$;
create or replace function private.design_places(p jsonb, p_design text) returns jsonb language sql stable set search_path = '' as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each_text(coalesce(p, '{}')) e where private.design_spot_ok(p_design, e.key, e.value)
$$;
create or replace function public.my_place_decor(p_plot text, p_places jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare v_design text := (select design from public.plot_state where plot_id = p_plot);
begin
  if jsonb_typeof(p_places) = 'object' then
    if v_design is not null and exists (select 1 from jsonb_each_text(p_places) e where not private.design_spot_ok(v_design, e.key, e.value)) then
      perform private.fail('wrong_spot');
    end if;
    if exists (select 1 from jsonb_each_text(p_places) e where e.value in ('pb_vertolyot', 'pb_kino'))
      and (select type from public.plots where id = p_plot) = 'hovli' then
      perform private.fail('no_room');
    end if;
  end if;
  perform private.my_place_decor_v22(p_plot, p_places);
end $$;

revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v57(public.profiles, text, jsonb), private.check_designs_v44(jsonb),
  private.design_spot_ok(text, text, text), private.design_places(jsonb, text) from public, anon, authenticated;
select private.apply_grants();
