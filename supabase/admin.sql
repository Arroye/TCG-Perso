-- Statistiques d'inscription réservées aux administrateurs de l'appli.
-- À exécuter une fois dans Supabase › SQL Editor, puis ajouter son compte (dernière ligne, avec SON pseudo).
create table if not exists public.app_admins(user_id uuid primary key references auth.users on delete cascade);
alter table public.app_admins enable row level security; -- aucune règle : la table n'est pas lisible depuis l'appli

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
    'actifs', (select count(*) from auth.users where last_sign_in_at > now() - interval '7 days'),
    'derniers',(select coalesce(json_agg(r), '[]'::json) from (
        select p.pseudo, u.created_at, u.last_sign_in_at
        from auth.users u left join public.profiles p on p.id = u.id
        order by u.created_at desc limit 30) r)
  );
end $$;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.admin_stats() to authenticated;

-- Remplace TON_PSEUDO par ton pseudo dans l'appli :
insert into public.app_admins(user_id) select id from public.profiles where lower(pseudo) = lower('TON_PSEUDO') on conflict do nothing;
