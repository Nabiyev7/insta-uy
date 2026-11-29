/* 20-qadam (C): "shots" foto omborini avtomatik tozalash.
   Kunlik cron (Worker) eski rasmlar ro'yxatini shu yerdan oladi va Storage API orqali o'chiradi (Supabase storage jadvalidan to'g'ridan-to'g'ri o'chirib bo'lmaydi).
   "Eski" — oxirgi marta yuklangan/o'qilganiga `shots_ttl_days` (sukut 30) kundan ko'p bo'lgan rasm; yaqinda ulashilgan rasmga tegilmaydi.
   Ombor hajmi `shots_quota_mb` (sukut 1024 — Supabase bepul tarifi 1 GB) ning 80 % idan oshsa — adminga bot xabari. */
set check_function_bodies = off;

insert into public.settings (key, value, is_public) values ('shots_ttl_days', '30', false), ('shots_quota_mb', '1024', false) on conflict (key) do nothing;

/* Tozalash jurnali: har kunlik ishdan keyin bitta qator (admin panelda "oxirgi tozalash"). */
create table public.shots_cleanup (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  deleted int not null check (deleted >= 0),
  files int not null check (files >= 0),
  bytes bigint not null check (bytes >= 0)
);
alter table public.shots_cleanup enable row level security;

/* Muddat: 7–365 kun oralig'ida (adminda xato qiymat kiritilsa ham omborni bo'shatib yubormasin). */
create function private.shots_ttl() returns int language sql stable set search_path = '' as $$
  select greatest(7, least(365, private.num('shots_ttl_days', 30)::int))
$$;

/* O'chiriladigan rasmlar (bir chaqiruvda ko'pi bilan p_limit ta). Storage sxemasi bo'lmasa (lokal emulyator) — bo'sh ro'yxat. */
create function public.svc_shots_old(p_limit int default 1000) returns text[] language plpgsql stable security definer set search_path = '' as $$
declare v text[];
begin
  if to_regclass('storage.objects') is null then return '{}'; end if;
  execute $q$
    select coalesce(array_agg(name order by created_at), '{}') from (
      select name, created_at from storage.objects
      where bucket_id = 'shots' and greatest(created_at, coalesce(last_accessed_at, created_at), coalesce(updated_at, created_at)) < now() - make_interval(days => $1)
      order by created_at limit $2) t $q$
    into v using private.shots_ttl(), greatest(1, least(1000, p_limit));
  return v;
end $$;

/* Ombor holati: rasmlar soni, hajmi (bayt), chegara (MB) va foizi. */
create function private.shots_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_files bigint := 0; v_bytes bigint := 0; v_quota bigint := greatest(1, private.num('shots_quota_mb', 1024)::bigint);
begin
  if to_regclass('storage.objects') is not null then
    execute $q$ select count(*), coalesce(sum(coalesce((metadata ->> 'size')::bigint, 0)), 0) from storage.objects where bucket_id = 'shots' $q$ into v_files, v_bytes;
  end if;
  return jsonb_build_object('files', v_files, 'bytes', v_bytes, 'quotaMb', v_quota, 'percent', round(v_bytes * 100.0 / (v_quota * 1024 * 1024), 1), 'ttlDays', private.shots_ttl());
end $$;

/* Cron: tozalash tugadi — jurnalga yoziladi, ombor holati qaytadi (80 % — ogohlantirish serverda). */
create function public.svc_shots_done(p_deleted int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s jsonb := private.shots_stats();
begin
  insert into public.shots_cleanup (deleted, files, bytes) values (greatest(0, coalesce(p_deleted, 0)), (s ->> 'files')::int, (s ->> 'bytes')::bigint);
  delete from public.shots_cleanup where at < now() - interval '90 days';
  return s;
end $$;

/* Admin panel: hajm, soni, oxirgi tozalash. */
create function public.admin_shots_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require('settings');
  return private.shots_stats() || jsonb_build_object('last', (select jsonb_build_object('at', at, 'deleted', deleted) from public.shots_cleanup order by id desc limit 1));
end $$;

select private.apply_grants();
