/* 42-qadam: 3 premium uy — "kottej" ("villa" nomi faqat Palma orol uylariga). ID/kodlar (p_villa, hd_*) o'zgarmaydi.
   - settings.premium.designs: uz/ru nomlari yangilanadi (narx, yoqish, chegirma va boshqalar o'zgarmaydi).
   - Kottej Palma uchastkasiga, villa shahar uchastkasiga qo'yilmaydi — aniq xato `wrong_type`. */
set check_function_bodies = off;

update public.settings s set value = jsonb_set(s.value, '{designs}', (
  select coalesce(jsonb_agg(case d ->> 'id'
    when 'p_villa' then d || '{"uz":"Zamonaviy kottej","ru":"Современный коттедж"}'
    when 'p_shale' then d || '{"uz":"Tog‘ kotteji","ru":"Горный коттедж"}'
    when 'p_saroy' then d || '{"uz":"Ichki hovlili kottej","ru":"Коттедж с внутренним двором"}'
    else d end order by n), '[]'::jsonb)
  from jsonb_array_elements(s.value -> 'designs') with ordinality as x(d, n)))
where s.key = 'premium' and jsonb_typeof(s.value -> 'designs') = 'array';

/* Kottej (dizaynli uy) — faqat shahardagi katta hovli uchastkasiga; Palma uchastkasi bo'lsa — wrong_type. */
alter function private.quote(public.profiles, text, jsonb) rename to quote_v42;
create function private.quote(me public.profiles, p_kind text, p jsonb) returns int language plpgsql security definer set search_path = '' as $$
begin
  if p_kind = 'plot' and p ? 'design' and exists (select 1 from public.palma_plots where id = p ->> 'plot') then perform private.fail('wrong_type'); end if;
  return private.quote_v42(me, p_kind, p);
end $$;
revoke all on function private.quote(public.profiles, text, jsonb), private.quote_v42(public.profiles, text, jsonb) from public, anon, authenticated;

/* Palma villa — faqat Palma orolda; shahar uchastkasi bo'lsa — wrong_type. */
create or replace function public.my_palma_claim(p_plot text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable();
begin
  if not private.flag('palma_villas_open') or not private.is_owner_admin(me) then perform private.fail('palma_closed'); end if;
  if p_design is null or p_design !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
  if exists (select 1 from public.plots where id = p_plot) then perform private.fail('wrong_type'); end if;
  if not exists (select 1 from public.palma_plots where id = p_plot) then perform private.fail('not_found'); end if;
  insert into public.palma_villas (plot_id, owner, design) values (p_plot, me.user_id, p_design) on conflict (plot_id) do nothing;
  if not found then perform private.fail('taken'); end if;
end $$;

select private.apply_grants();
