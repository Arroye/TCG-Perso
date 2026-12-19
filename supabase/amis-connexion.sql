-- Dernière connexion visible par les amis (sauf si la personne la masque dans Plus › Compte).
-- À exécuter une fois dans Supabase › SQL Editor (après admin-connexions.sql).
alter table public.profiles add column if not exists hide_seen boolean not null default false;
grant update (hide_seen) on public.profiles to authenticated;

drop function if exists public.my_friends();
create function public.my_friends() returns table(fid bigint, user_id uuid, pseudo text, discord_name text, status text, incoming boolean, vu timestamptz)
language sql stable security definer set search_path = public as $$
  select f.id, p.id, p.pseudo, case when f.status = 'accepted' then p.discord_name end, f.status, f.addressee = auth.uid(),
         case when f.status = 'accepted' and not p.hide_seen then p.vu_le end
  from public.friendships f
  join public.profiles p on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by f.status desc, lower(p.pseudo);
$$;
revoke all on function public.my_friends() from public, anon;
grant execute on function public.my_friends() to authenticated;
