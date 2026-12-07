-- Classeur TCG — connexion / liaison Discord (à exécuter une fois dans Supabase › SQL Editor, après schema.sql)
-- À l'inscription : pseudo pris dans le formulaire, sinon dans le nom Discord ; identifiant et nom Discord remplis tout seuls.
create or replace function public.on_signup() returns trigger language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); base text; ps text; i int := 0;
  did text := case when new.raw_app_meta_data->>'provider' = 'discord' then coalesce(m->>'provider_id', m->>'sub') end;
  dname text := case when did is not null then left(coalesce(m->'custom_claims'->>'global_name', m->>'full_name', m->>'name'), 40) end;
begin
  base := coalesce(nullif(m->>'pseudo', ''), regexp_replace(coalesce(m->'custom_claims'->>'global_name', m->>'full_name', m->>'name', ''), '[^A-Za-z0-9_.-]', '', 'g'));
  base := left(base, 16);
  if length(base) < 3 then base := 'joueur'; end if;
  ps := base;
  while exists (select 1 from public.profiles where lower(pseudo) = lower(ps)) loop
    i := i + 1; ps := base || (floor(random() * 9000) + 1000)::int; exit when i > 20;
  end loop;
  insert into public.profiles(id, pseudo, discord_id, discord_name)
  values (new.id, ps, case when did ~ '^[0-9]{15,21}$' then did end, dname);
  return new;
end $$;
