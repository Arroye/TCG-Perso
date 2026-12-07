-- Classeur TCG — comptes, amis, échanges (à exécuter une fois dans Supabase › SQL Editor)
-- Peut être relancé sans risque : tout est en « create … if not exists » / « create or replace ».

create extension if not exists pg_net;

/* ---------- profils ---------- */
create table if not exists public.profiles(
  id uuid primary key references auth.users on delete cascade,
  pseudo text not null check (pseudo ~ '^[A-Za-z0-9_.-]{3,20}$'),
  discord_id text check (discord_id is null or discord_id ~ '^[0-9]{15,21}$'),
  discord_name text check (discord_name is null or length(discord_name) <= 40),
  hide_value boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_pseudo_ci on public.profiles (lower(pseudo));
alter table public.profiles enable row level security;
drop policy if exists "profil : lecture" on public.profiles;
drop policy if exists "profil : modification" on public.profiles;
create policy "profil : lecture" on public.profiles for select using (auth.uid() = id);
create policy "profil : modification" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- profil créé à l'inscription avec le pseudo choisi
create or replace function public.on_signup() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, pseudo) values (new.id, coalesce(nullif(new.raw_user_meta_data->>'pseudo', ''), 'joueur' || substr(new.id::text, 1, 6)));
  return new;
end $$;
drop trigger if exists on_signup on auth.users;
create trigger on_signup after insert on auth.users for each row execute function public.on_signup();

-- pseudo libre ? (appelable avant l'inscription)
create or replace function public.pseudo_free(p text) returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.profiles where lower(pseudo) = lower(p));
$$;

/* ---------- collections (une par compte, visible par son seul propriétaire) ---------- */
create table if not exists public.collections(
  user_id uuid primary key references auth.users on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.collections enable row level security;
drop policy if exists "collection : propriétaire" on public.collections;
create policy "collection : propriétaire" on public.collections for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

/* ---------- amis ---------- */
create table if not exists public.friendships(
  id bigint generated always as identity primary key,
  requester uuid not null references auth.users on delete cascade,
  addressee uuid not null references auth.users on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  unique (requester, addressee),
  check (requester <> addressee)
);
alter table public.friendships enable row level security;
drop policy if exists "amis : lecture" on public.friendships;
create policy "amis : lecture" on public.friendships for select using (auth.uid() in (requester, addressee));
-- aucune écriture directe : uniquement par les fonctions ci-dessous

create or replace function public.are_friends(a uuid, b uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.friendships where status = 'accepted' and ((requester = a and addressee = b) or (requester = b and addressee = a)));
$$;

create or replace function public.request_friend(p_pseudo text) returns text language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); target uuid; f public.friendships;
begin
  if me is null then raise exception 'non connecté'; end if;
  select id into target from public.profiles where lower(pseudo) = lower(trim(p_pseudo));
  if target is null then return 'introuvable'; end if;
  if target = me then return 'soi'; end if;
  select * into f from public.friendships where (requester = me and addressee = target) or (requester = target and addressee = me);
  if f.id is not null then
    if f.status = 'accepted' then return 'deja'; end if;
    if f.addressee = me then update public.friendships set status = 'accepted' where id = f.id; return 'accepte'; end if;
    return 'envoyee';
  end if;
  if (select count(*) from public.friendships where requester = me and created_at > now() - interval '1 day') >= 30 then return 'trop'; end if;
  insert into public.friendships(requester, addressee) values (me, target);
  return 'envoyee';
end $$;

create or replace function public.respond_friend(p_id bigint, p_accept boolean) returns void language plpgsql security definer set search_path = public as $$
begin
  if p_accept then update public.friendships set status = 'accepted' where id = p_id and addressee = auth.uid() and status = 'pending';
  else delete from public.friendships where id = p_id and addressee = auth.uid() and status = 'pending'; end if;
end $$;

create or replace function public.remove_friend(p_id bigint) returns void language sql security definer set search_path = public as $$
  delete from public.friendships where id = p_id and auth.uid() in (requester, addressee);
$$;

create or replace function public.my_friends() returns table(fid bigint, user_id uuid, pseudo text, discord_name text, status text, incoming boolean)
language sql stable security definer set search_path = public as $$
  select f.id, p.id, p.pseudo, case when f.status = 'accepted' then p.discord_name end, f.status, f.addressee = auth.uid()
  from public.friendships f
  join public.profiles p on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee)
  order by f.status desc, lower(p.pseudo);
$$;

/* collection d'un ami : uniquement ses cartes et souhaits, sans boosters, photos, alertes ni prix d'achat ;
   sans aucun prix s'il a choisi de masquer sa valeur */
create or replace function public.friend_collection(p_user uuid) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare hide boolean; ps text; allowed text[] := array['n','h','r','w','tcg','name','lid','img','set','setName','rar','cat','has'];
begin
  if not public.are_friends(auth.uid(), p_user) then raise exception 'pas ami'; end if;
  select hide_value, pseudo into hide, ps from public.profiles where id = p_user;
  if not hide then allowed := allowed || array['pn','ph','pr']; end if;
  return jsonb_build_object('pseudo', ps, 'hide', hide, 'cards', coalesce((
    select jsonb_object_agg(k, (select coalesce(jsonb_object_agg(kk, vv), '{}'::jsonb) from jsonb_each(v) e(kk, vv) where kk = any(allowed)))
    from public.collections c, jsonb_each(coalesce(c.data->'cards', '{}'::jsonb)) t(k, v)
    where c.user_id = p_user and jsonb_typeof(v) = 'object'
      and (coalesce((v->>'n')::numeric, 0) + coalesce((v->>'h')::numeric, 0) + coalesce((v->>'r')::numeric, 0) > 0 or v->>'w' = 'true')
  ), '{}'::jsonb));
end $$;

/* ---------- échanges : message dans le salon Discord de l'appli ---------- */
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create table if not exists private.settings(key text primary key, value text not null);
create table if not exists private.trade_log(user_id uuid not null, at timestamptz not null default now());

create or replace function public.propose_trade(p_friend uuid, p_give jsonb, p_get jsonb, p_note text default '') returns text
language plpgsql security definer set search_path = public, private as $$
declare me uuid := auth.uid(); hook text; a public.profiles; b public.profiles; msg text; emb jsonb := '[]'::jsonb; ids text[] := '{}';
  x jsonb; line text; lg text := ''; lr text := ''; n int := 0; ng int := 0; nr int := 0; forum boolean; tag text;
begin
  if me is null or not public.are_friends(me, p_friend) then raise exception 'pas ami'; end if;
  select value into hook from private.settings where key = 'discord_webhook';
  if hook is null or hook !~ '^https://(discord|discordapp)\.com/api/webhooks/' then return 'webhook'; end if;
  if (select count(*) from private.trade_log where user_id = me and at > now() - interval '1 hour') >= 15 then return 'trop'; end if;
  select * into a from public.profiles where id = me;
  select * into b from public.profiles where id = p_friend;
  for x in select * from jsonb_array_elements(coalesce(p_give, '[]'::jsonb)) loop
    exit when n >= 20; n := n + 1;
    line := left(regexp_replace(coalesce(x->>'t', ''), '[@`*_~|<>]', '', 'g'), 80);
    lg := lg || E'\n• ' || line; ng := ng + 1;
    if coalesce(x->>'i', '') ~ '^https://' and jsonb_array_length(emb) < 10 then emb := emb || jsonb_build_array(jsonb_build_object('title', line, 'color', 4246374, 'thumbnail', jsonb_build_object('url', left(x->>'i', 400)))); end if;
  end loop;
  n := 0;
  for x in select * from jsonb_array_elements(coalesce(p_get, '[]'::jsonb)) loop
    exit when n >= 20; n := n + 1;
    line := left(regexp_replace(coalesce(x->>'t', ''), '[@`*_~|<>]', '', 'g'), 80);
    lr := lr || E'\n• ' || line; nr := nr + 1;
    if coalesce(x->>'i', '') ~ '^https://' and jsonb_array_length(emb) < 10 then emb := emb || jsonb_build_array(jsonb_build_object('title', line, 'color', 13852214, 'thumbnail', jsonb_build_object('url', left(x->>'i', 400)))); end if;
  end loop;
  if lg = '' and lr = '' then return 'vide'; end if;
  if a.discord_id is not null then ids := ids || a.discord_id; end if;
  if b.discord_id is not null then ids := ids || b.discord_id; end if;
  msg := '🔁 ' || coalesce('<@' || a.discord_id || '>', '**' || a.pseudo || '**') || ' propose un échange à ' || coalesce('<@' || b.discord_id || '>', '**' || b.pseudo || '**')
    || case when lg <> '' then E'\n\n**' || a.pseudo || ' donne :**' || lg else '' end
    || case when lr <> '' then E'\n\n**' || b.pseudo || ' donne :**' || lr else '' end
    || case when coalesce(trim(p_note), '') <> '' then E'\n\n💬 ' || left(regexp_replace(p_note, '[@`<>]', '', 'g'), 300) else '' end
    || E'\n\n_Échange à faire entre vous : chacun met ensuite sa collection à jour dans l''appli._';
  -- salon Forum : chaque proposition ouvre son propre fil
  forum := coalesce((select value from private.settings where key = 'discord_forum'), '') = 'oui';
  tag := (select value from private.settings where key = 'discord_tag' and value ~ '^[0-9]{15,21}$');
  perform net.http_post(url := hook,
    body := jsonb_build_object('username', 'Classeur TCG', 'content', left(msg, 1900), 'embeds', emb, 'allowed_mentions', jsonb_build_object('users', to_jsonb(ids)))
      || case when forum then jsonb_build_object('thread_name', left(a.pseudo || ' → ' || b.pseudo || ' : ' || ng || ' carte' || case when ng > 1 then 's' else '' end || ' contre ' || nr, 100)) || case when tag is not null then jsonb_build_object('applied_tags', jsonb_build_array(tag)) else '{}'::jsonb end else '{}'::jsonb end,
    headers := '{"Content-Type": "application/json"}'::jsonb);
  insert into private.trade_log(user_id) values (me);
  return 'ok';
end $$;

/* droits : seules les fonctions utiles sont appelables */
revoke execute on all functions in schema public from public, anon;
grant execute on function public.pseudo_free(text) to anon, authenticated;
grant execute on function public.request_friend(text), public.respond_friend(bigint, boolean), public.remove_friend(bigint),
  public.my_friends(), public.friend_collection(uuid), public.propose_trade(uuid, jsonb, jsonb, text) to authenticated;
