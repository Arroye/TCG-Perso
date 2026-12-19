-- Dernière connexion : l'appli note chaque ouverture (au plus toutes les 30 min) dans profiles.vu_le.
-- À exécuter une fois dans Supabase › SQL Editor (après admin.sql).
alter table public.profiles add column if not exists vu_le timestamptz;

-- Appelée par l'appli : ne touche que la ligne du compte connecté.
create or replace function public.ping() returns void
language sql security definer set search_path = public as $$
  update public.profiles set vu_le = now() where id = auth.uid();
$$;
revoke all on function public.ping() from public, anon;
grant execute on function public.ping() to authenticated;

-- Statistiques : « vu » = ouverture de l'appli la plus récente, ou à défaut dernière connexion par mot de passe.
create or replace function public.admin_stats() returns json
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null or not exists (select 1 from public.app_admins where user_id = auth.uid()) then
    return null;
  end if;
  return json_build_object(
    'total',  (select count(*) from auth.users),
    'jour',   (select count(*) from auth.users where created_at > now() - interval '1 day'),
    'semaine',(select count(*) from auth.users where created_at > now() - interval '7 days'),
    'actifs', (select count(*) from auth.users u left join public.profiles p on p.id = u.id
               where greatest(p.vu_le, u.last_sign_in_at) > now() - interval '7 days'),
    'derniers',(select coalesce(json_agg(r), '[]'::json) from (
        select p.pseudo, u.created_at, greatest(p.vu_le, u.last_sign_in_at) as vu
        from auth.users u left join public.profiles p on p.id = u.id
        order by u.created_at desc limit 500) r)
  );
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;
