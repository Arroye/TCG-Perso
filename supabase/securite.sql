-- Classeur TCG — sécurité avant les bêta-testeurs (à exécuter une fois dans Supabase › SQL Editor, tout le fichier d'un coup)
-- Peut être relancé sans risque.

/* ---------- 1) Discord : l'identifiant ne vient plus que de la connexion Discord ---------- */
-- le profil ne peut plus être modifié que sur le pseudo, le nom Discord affiché et « masquer ma valeur »
revoke update on public.profiles from anon, authenticated;
grant update (pseudo, discord_name, hide_value) on public.profiles to authenticated;

-- l'appli appelle cette fonction après une connexion ou une liaison Discord : l'identifiant est lu dans le compte Discord vérifié
create or replace function public.link_discord() returns text language plpgsql security definer set search_path = public, auth as $$
declare me uuid := auth.uid(); did text; nm text;
begin
  if me is null then raise exception 'non connecté'; end if;
  select coalesce(i.identity_data->>'provider_id', i.identity_data->>'sub', i.provider_id),
         left(coalesce(i.identity_data->'custom_claims'->>'global_name', i.identity_data->>'full_name', i.identity_data->>'name'), 40)
    into did, nm
    from auth.identities i where i.user_id = me and i.provider = 'discord' limit 1;
  if did is null or did !~ '^[0-9]{15,21}$' then
    update public.profiles set discord_id = null where id = me;
    return null;
  end if;
  update public.profiles set discord_id = did, discord_name = coalesce(discord_name, nm) where id = me;
  return did;
end $$;

-- identifiants déjà enregistrés : on ne garde que ceux qui correspondent vraiment au Discord lié du compte
update public.profiles p set discord_id = (
  select coalesce(i.identity_data->>'provider_id', i.identity_data->>'sub', i.provider_id)
  from auth.identities i where i.user_id = p.id and i.provider = 'discord' limit 1)
where p.discord_id is not null;
update public.profiles set discord_id = null where discord_id is not null and discord_id !~ '^[0-9]{15,21}$';

/* ---------- 2) taille maximale d'une collection (3 Mo, une très grosse collection en fait moins de 1) ---------- */
alter table public.collections drop constraint if exists collections_taille;
alter table public.collections add constraint collections_taille check (octet_length(data::text) < 3000000) not valid;

/* ---------- 3) suppression de son compte depuis l'appli (exigée par l'App Store et Google Play) ---------- */
-- efface le compte et tout ce qui lui est lié : profil, collection, amis, sauvegardes, traces des alertes et échanges
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = public, private, auth as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'non connecté'; end if;
  delete from private.trade_log where user_id = me;
  if to_regclass('private.alert_log') is not null then execute 'delete from private.alert_log where user_id = $1 or friend = $1' using me; end if;
  if to_regclass('private.price_alert_log') is not null then execute 'delete from private.price_alert_log where user_id = $1' using me; end if;
  if to_regclass('private.big_card_log') is not null then execute 'delete from private.big_card_log where user_id = $1' using me; end if;
  delete from auth.users where id = me;   -- profil, collection, amis et sauvegardes suivent (on delete cascade)
end $$;

/* droits des nouvelles fonctions */
revoke execute on function public.link_discord(), public.delete_my_account() from public, anon;
grant execute on function public.link_discord(), public.delete_my_account() to authenticated;

/* fonctions internes : appelées seulement par les autres fonctions, pas directement depuis l'appli */
revoke execute on function public.are_friends(uuid, uuid) from public, anon, authenticated;
