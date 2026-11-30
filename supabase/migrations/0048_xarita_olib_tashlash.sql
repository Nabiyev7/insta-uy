/* 26-qadam: admin "Xarita" muharriri olib tashlandi — manzara Blender'da yasaladi (packages/shared/data/scenery.json).
   - admin_map* funksiyalari o'chiriladi.
   - map_versions / map_objects jadvallari O'CHIRILMAYDI (ishlatilmaydi, zaxira sifatida qoladi).
   - api_boot javobida `objects` doim bo'sh ro'yxat — eski keshdagi sayt buzilmaydi. */
set check_function_bodies = off;

drop function if exists public.admin_map();
drop function if exists public.admin_map_objects(int);
drop function if exists public.admin_map_create(text, int);
drop function if exists public.admin_map_save(int, jsonb);
drop function if exists public.admin_map_publish(int);

create or replace function public.api_boot() returns jsonb language sql stable security definer set search_path = '' as $$
  select (private.boot_base() - 'objects') || jsonb_build_object('objects', '[]'::jsonb, 'houses', jsonb_build_object(
    'today', (select count(*) from public.plot_state where status <> 'reserved' and not is_test and claimed_at >= (now() at time zone 'Asia/Tashkent')::date::timestamp at time zone 'Asia/Tashkent'),
    'total', (select count(*) from public.plot_state where status <> 'reserved' and not is_test)))
$$;

select private.apply_grants();
