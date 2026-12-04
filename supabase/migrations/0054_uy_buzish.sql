/* 39-qadam: egasi-admin saytda O'Z uyini buzadi. Yangi xavfli amal yo'q — ichida mavjud `admin_plot(…, 'release')` chaqiriladi,
   faqat ikki shart qo'shiladi: chaqiruvchi egasi-admin va uy aynan uniki (boshqalarning uyi — faqat admin paneldan). */
create function public.my_demolish(p_plot text) returns void language plpgsql security definer set search_path = '' as $$
declare me public.profiles := private.writable(); v_owner uuid;
begin
  if not private.is_owner_admin(me) then perform private.fail('forbidden'); end if;
  select owner into v_owner from public.plot_state where plot_id = p_plot for update;
  if v_owner is null or v_owner <> me.user_id then perform private.fail('not_owner'); end if;
  perform public.admin_plot(p_plot, 'release');
end $$;

select private.apply_grants();
