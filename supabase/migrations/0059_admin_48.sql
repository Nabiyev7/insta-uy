/* 48-qadam: admin panel — Palma villalari bo'limi, Palma bezaklari katalogda (joyi), statistika, minora LED ekrani.
   - Villa berish / bo'shatish / egasini almashtirish — faqat egasi-admin, jurnalga yoziladi. Bo'shatishda va egasi almashganda
     joylashtirilgan bezaklar (places) tozalanadi: ular `owned_decor` da qoladi — ya'ni eski egasining omboriga qaytadi.
   - Palma bezagi kategoriyasi o'zgarmaydi; tahrirda `spot` (22 joydan biri) — joyi almashsa, eski joydagi shu bezak omborga qaytadi.
   - Minora LED: `minora_led` (ommaviy) = {isOn, nicks[]}: qo'lda qo'shilgan niklar navbatda aylanadi, isOn=false — ekran faqat rangli chiziqlar. */
set check_function_bodies = off;

insert into public.settings (key, value, is_public) values ('minora_led', '{"isOn": true, "nicks": []}', true) on conflict (key) do nothing;

-- ---------- Palma villalari ----------
/* Nik (Instagram yoki login) bo'yicha akkaunt; topilmasa — not_found. */
create function private.user_by_nick(p_nick text) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare v text := private.clean_instagram(nullif(btrim(coalesce(p_nick, '')), '')); v_uid uuid;
begin
  select user_id into v_uid from public.profiles where lower(instagram) = v or login = v order by (lower(instagram) = v) desc limit 1;
  if v_uid is null then perform private.fail('not_found'); end if;
  return v_uid;
end $$;
create function private.palma_admin() returns public.profiles language plpgsql stable security definer set search_path = '' as $$
declare me public.profiles := private.require('plots');
begin
  if not private.is_owner_admin(me) then perform private.fail('forbidden'); end if;
  return me;
end $$;
revoke all on function private.user_by_nick(text), private.palma_admin() from public, anon, authenticated;

/* 124 uchastka: egasi, dizayn, bezaklar soni, olingan sana, to'lov kutilyaptimi. */
create function public.admin_palma_list() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require('plots');
  -- `hasOwner` — egasi bor (Instagram niki bo'lmasa ham; nik o'rnida login).
  return (select coalesce(jsonb_agg(jsonb_build_object('plot', pp.id, 'frond', pp.frond, 'n', pp.n, 'design', v.design, 'hasOwner', v.owner is not null,
      'nick', coalesce(pr.instagram, pr.login),
      'decor', (select count(*) from jsonb_object_keys(coalesce(v.places, '{}'))), 'at', v.created_at,
      'pending', exists (select 1 from public.orders o where o.kind = 'villa' and o.status = 'pending' and o.expires_at > now() and o.payload ->> 'plot' = pp.id))
    order by pp.frond, pp.n), '[]')
    from public.palma_plots pp left join public.palma_villas v on v.plot_id = pp.id left join public.profiles pr on pr.user_id = v.owner);
end $$;

/* Villa berish (tekin): uchastka bo'sh va to'lov kutilmayotgan bo'lsin. */
create function public.admin_palma_give(p_plot text, p_nick text, p_design text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.palma_admin(); v_uid uuid;
begin
  if coalesce(p_design, '') !~ '^V(0[1-9]|10)$' then perform private.fail('bad_format'); end if;
  if not exists (select 1 from public.palma_plots where id = p_plot) then perform private.fail('not_found'); end if;
  v_uid := private.user_by_nick(p_nick);
  if not private.villa_free(p_plot) then perform private.fail('not_free'); end if;
  insert into public.palma_villas (plot_id, owner, design) values (p_plot, v_uid, p_design) on conflict (plot_id) do nothing;
  if not found then perform private.fail('not_free'); end if;
  perform private.audit('palma:give', jsonb_build_object('plot', p_plot, 'nick', (select instagram from public.profiles where user_id = v_uid), 'design', p_design));
end $$;

/* Bo'shatish: villa o'chadi, bezaklar egasining omborida qoladi. */
create function public.admin_palma_free(p_plot text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.palma_admin(); v public.palma_villas;
begin
  delete from public.palma_villas where plot_id = p_plot returning * into v;
  if v.plot_id is null then perform private.fail('not_found'); end if;
  perform private.audit('palma:free', jsonb_build_object('plot', p_plot, 'nick', (select instagram from public.profiles where user_id = v.owner), 'design', v.design, 'places', v.places));
end $$;

/* Egasini almashtirish: yangi egaga bo'sh villa (eski egasining bezaklari uning omboriga qaytadi). */
create function public.admin_palma_owner(p_plot text, p_nick text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.palma_admin(); v public.palma_villas; v_uid uuid := private.user_by_nick(p_nick);
begin
  select * into v from public.palma_villas where plot_id = p_plot for update;
  if v.plot_id is null then perform private.fail('not_found'); end if;
  if v.owner = v_uid then perform private.fail('bad_format'); end if;
  update public.palma_villas set owner = v_uid, places = '{}' where plot_id = p_plot;
  perform private.audit('palma:owner', jsonb_build_object('plot', p_plot, 'from', (select instagram from public.profiles where user_id = v.owner),
    'to', (select instagram from public.profiles where user_id = v_uid), 'places', v.places));
end $$;

-- ---------- Statistika ----------
/* Palma: villalar (jami / Stars bilan sotilgan), Stars daromadi, Palma bezaklari (tanga), minora lotlari (hozircha yopiq). */
create function public.admin_palma_stats() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if (private.me()).role <> 'admin' then perform private.fail('forbidden'); end if;
  return jsonb_build_object(
    'villas', (select count(*) from public.palma_villas),
    'sold', (select count(*) from public.orders where kind = 'villa' and status = 'paid' and provider = 'stars' and not is_admin and not is_test),
    'stars', (select coalesce(sum(pay_amount), 0) from public.orders where kind = 'villa' and status = 'paid' and provider = 'stars' and not is_admin and not is_test),
    'decorCount', (select count(*) from public.coin_ledger where delta < 0 and reason like 'decor:vb\_%'),
    'decorCoins', (select coalesce(-sum(delta), 0) from public.coin_ledger where delta < 0 and reason like 'decor:vb\_%'),
    'isOpen', private.flag('palma_villas_open'),
    'minoraLots', 8, 'minoraOpen', false);
end $$;

-- ---------- Palma bezaklari: katalogda joyi ----------
alter function public.admin_decor_save(jsonb) rename to admin_decor_save_v47;
alter function public.admin_decor_save_v47(jsonb) set schema private;
create function public.admin_decor_save(p jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare old public.decor_catalog;
begin
  select * into old from public.decor_catalog where id = p ->> 'id';
  -- Yangi tovar Palma modelidan (slot berilmasa ham) — yaratilmaydi (Palma bezaklari migratsiyada qo'shiladi).
  if old.slot is distinct from 'palma' and coalesce(p ->> 'slot', (select c.slot from public.decor_catalog c where c.model_id = p ->> 'model_id' order by c.sort limit 1)) is distinct from 'palma'
    then perform private.admin_decor_save_v47(p); return; end if;
  -- Palma bezagi: kategoriyasi o'zgarmaydi, yangisi faqat Palma modelidan; level yo'q (villa egasiga hammasi ochiq).
  if old.slot is distinct from 'palma' or coalesce(p ->> 'slot', 'palma') <> 'palma' then perform private.fail('bad_format'); end if;
  if p ? 'spot' and not private.palma_spot_ok('V01', p ->> 'spot') then perform private.fail('bad_format'); end if;
  perform private.admin_decor_save_v47(p - 'slot' - 'spot' - 'level_auto' - 'min_level' - 'is_premium');
  if p ? 'spot' and not (p ->> 'spot') = any (old.spots) then
    update public.decor_catalog set spots = array[p ->> 'spot'] where id = old.id;
    update public.palma_villas v set places = (select coalesce(jsonb_object_agg(e.key, e.value), '{}') from jsonb_each(v.places) e where e.value #>> '{}' <> old.id or e.key = p ->> 'spot')
      where exists (select 1 from jsonb_each_text(v.places) e where e.value = old.id and e.key <> p ->> 'spot');
  end if;
end $$;
revoke all on function private.admin_decor_save_v47(jsonb) from public, anon, authenticated;

/* Ommaviy amal: Palma bezaklarida level yo'q — har qanday amaldan keyin ham 1 va "avto" emas. */
alter function public.admin_decor_bulk(text[], text, int) rename to admin_decor_bulk_v47;
alter function public.admin_decor_bulk_v47(text[], text, int) set schema private;
create function public.admin_decor_bulk(p_ids text[], p_action text, p_value int default 0) returns int language plpgsql security definer set search_path = '' as $$
declare n int := private.admin_decor_bulk_v47(p_ids, p_action, p_value);
begin
  update public.decor_catalog set level_auto = false, min_level = 1 where id = any (p_ids) and slot = 'palma' and (level_auto or min_level <> 1);
  return n;
end $$;
revoke all on function private.admin_decor_bulk_v47(text[], text, int) from public, anon, authenticated;

-- ---------- Minora LED ekrani ----------
create function private.check_minora_led(v jsonb) returns void language plpgsql stable set search_path = '' as $$
begin
  if jsonb_typeof(v) <> 'object' or jsonb_typeof(v -> 'isOn') <> 'boolean' or jsonb_typeof(v -> 'nicks') <> 'array' or jsonb_array_length(v -> 'nicks') > 20
    or exists (select 1 from jsonb_array_elements(v -> 'nicks') n where jsonb_typeof(n) <> 'string' or n #>> '{}' !~ '^[a-z0-9_.]{1,30}$') then perform private.fail('bad_format'); end if;
end $$;
revoke all on function private.check_minora_led(jsonb) from public, anon, authenticated;

create or replace function public.admin_setting(p_key text, p_value jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare old jsonb;
begin
  if (private.me()).role <> 'admin' then perform private.fail('forbidden'); end if;
  select value into old from public.settings where key = p_key;
  if old is null then perform private.fail('not_found'); end if;
  if jsonb_typeof(old) <> jsonb_typeof(p_value) then perform private.fail('bad_format'); end if;
  if p_key = 'discount_pct' and (p_value #>> '{}')::numeric not between 0 and 90 then perform private.fail('bad_format'); end if;
  if p_key = 'premium' then perform private.check_designs(p_value); end if;
  if p_key = 'minora_led' then perform private.check_minora_led(p_value); end if;
  update public.settings set value = p_value where key = p_key;
  perform private.audit('setting:' || p_key, jsonb_build_object('old', old, 'new', p_value));
end $$;

/* Ekran holati + so'nggi hodisalar (saytda ekranga chiqadigan niklar): yangi uy egalari, auksion g'oliblari, Palma villa egalari (7 kun). */
create function public.admin_minora_led() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require('settings');
  return jsonb_build_object('led', coalesce(private.setting('minora_led'), '{"isOn": true, "nicks": []}'),
    'recent', (select coalesce(jsonb_agg(x order by x.at desc), '[]') from (
      select * from (
        select p.instagram as nick, 'resident' as kind, l.at from public.ownership_log l join public.profiles p on p.user_id = l.to_user
          where l.at > now() - interval '7 days' and l.to_user is not null and p.instagram is not null
        union all
        select p.instagram, 'auction', a.closed_at from public.auctions a join public.profiles p on p.user_id = a.winner
          where a.status = 'closed' and a.closed_at > now() - interval '7 days' and p.instagram is not null
        union all
        select p.instagram, 'palma', v.created_at from public.palma_villas v join public.profiles p on p.user_id = v.owner
          where v.created_at > now() - interval '7 days' and p.instagram is not null
      ) e order by e.at desc limit 30) x));
end $$;

/* Amal: add/remove (nik), on/off (ekran). */
create function public.admin_minora_led_set(p_action text, p_nick text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.require('settings'); v jsonb := coalesce(private.setting('minora_led'), '{"isOn": true, "nicks": []}'); n text;
begin
  if p_action in ('add', 'remove') then n := private.clean_instagram(nullif(btrim(coalesce(p_nick, '')), '')); end if;
  v := case p_action
    when 'on' then v || '{"isOn": true}'
    when 'off' then v || '{"isOn": false}'
    when 'add' then case when v -> 'nicks' ? n then v else jsonb_set(v, '{nicks}', (v -> 'nicks') || to_jsonb(n)) end
    when 'remove' then jsonb_set(v, '{nicks}', coalesce((select jsonb_agg(e) from jsonb_array_elements(v -> 'nicks') e where e #>> '{}' <> n), '[]'))
  end;
  if v is null then perform private.fail('bad_format'); end if;
  perform private.check_minora_led(v);
  update public.settings set value = v where key = 'minora_led';
  perform private.audit('minora:' || p_action, jsonb_build_object('nick', n));
  return v;
end $$;

select private.apply_grants();
