-- Classeur TCG — notifications sur le téléphone (iPhone, puis Android)
-- À exécuter une fois dans Supabase › SQL Editor (tout le fichier). On peut le relancer sans risque.
--
-- Principe : chaque notification est d'abord rangée dans une file d'attente (private.push_queue), puis la fonction
-- « push » (Supabase › Edge Functions) l'envoie à Apple ou Google. Les réglages de chaque joueur (quelles notifications
-- il veut) sont respectés au moment de la mise en file. Les notifications du relevé de nuit partent à 9 h.

-- ---------- appareils et réglages ----------
create table if not exists public.push_tokens(
  token text primary key,
  user_id uuid not null references auth.users on delete cascade,
  platform text not null check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);
alter table public.push_tokens enable row level security;
drop policy if exists "push : mes appareils" on public.push_tokens;
create policy "push : mes appareils" on public.push_tokens for select using (user_id = auth.uid());

-- un téléphone peut changer de compte : l'appareil est rattaché au dernier compte connecté
create or replace function public.register_push(p_token text, p_platform text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or length(coalesce(p_token, '')) not between 20 and 400 or p_platform not in ('ios', 'android') then raise exception 'appareil'; end if;
  if (select count(*) from public.push_tokens where user_id = auth.uid()) >= 10 then
    delete from public.push_tokens where token in (select token from public.push_tokens where user_id = auth.uid() order by updated_at limit 1);
  end if;
  insert into public.push_tokens(token, user_id, platform) values (p_token, auth.uid(), p_platform)
    on conflict (token) do update set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end $$;
create or replace function public.unregister_push(p_token text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_tokens where token = p_token and user_id = auth.uid();
$$;

create table if not exists public.notif_prefs(
  user_id uuid primary key references auth.users on delete cascade,
  prefs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.notif_prefs enable row level security;
drop policy if exists "notifs : mes réglages (lecture)" on public.notif_prefs;
drop policy if exists "notifs : mes réglages (ajout)" on public.notif_prefs;
drop policy if exists "notifs : mes réglages (modif)" on public.notif_prefs;
create policy "notifs : mes réglages (lecture)" on public.notif_prefs for select using (user_id = auth.uid());
create policy "notifs : mes réglages (ajout)" on public.notif_prefs for insert with check (user_id = auth.uid() and pg_column_size(prefs) < 2000);
create policy "notifs : mes réglages (modif)" on public.notif_prefs for update using (user_id = auth.uid()) with check (user_id = auth.uid() and pg_column_size(prefs) < 2000);

-- types : prix, echange, ami activés par défaut ; hausse, bilan, sortie, annonce, ami_souhait à activer
create or replace function private.push_on(u uuid, k text) returns boolean
language sql stable security definer set search_path = public, private as $$
  select coalesce((select (prefs->>k)::boolean from public.notif_prefs where user_id = u and prefs->>k in ('true', 'false')),
                  k in ('prix', 'echange', 'ami'));
$$;

-- ---------- file d'attente ----------
create table if not exists private.push_queue(
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null, dkey text, title text not null, body text not null, url text,
  send_after timestamptz not null default now(), created_at timestamptz not null default now(), sent_at timestamptz,
  unique (user_id, dkey)
);
create index if not exists push_queue_todo on private.push_queue(send_after) where sent_at is null;

-- 9 h du matin (heure de Paris) : aujourd'hui avant 9 h, tout de suite entre 9 h et 21 h, demain 9 h après 21 h
-- (GitHub lance parfois le relevé de nuit avec des heures de retard : pas de notification en pleine nuit)
create or replace function private.push_morning() returns timestamptz language sql stable as $$
  select case when extract(hour from now() at time zone 'Europe/Paris') >= 21
              then (date_trunc('day', now() at time zone 'Europe/Paris') + interval '1 day 9 hours') at time zone 'Europe/Paris'
              else greatest(now(), (date_trunc('day', now() at time zone 'Europe/Paris') + interval '9 hours') at time zone 'Europe/Paris') end;
$$;

-- mise en file (relevé de nuit ou fonctions ci-dessous) : rien si le joueur a coupé ce type ou n'a aucun appareil.
-- p_key évite les doublons (le relevé de nuit peut tourner deux fois) ; p_now = envoi immédiat, sinon à 9 h.
create or replace function public.push_enqueue(p_user uuid, p_kind text, p_key text, p_title text, p_body text, p_url text default null, p_now boolean default false) returns boolean
language plpgsql security definer set search_path = public, private as $$
begin
  if not private.push_on(p_user, p_kind) or not exists (select 1 from public.push_tokens where user_id = p_user) then return false; end if;
  insert into private.push_queue(user_id, kind, dkey, title, body, url, send_after)
    values (p_user, p_kind, p_key, left(p_title, 80), left(p_body, 240), p_url, case when p_now then now() else private.push_morning() end)
    on conflict (user_id, dkey) do nothing;
  return found;
end $$;

-- lot de notifications à envoyer (appelé par la fonction « push »), avec les appareils de chaque joueur
create or replace function public.push_take(p_n int default 200) returns table(id bigint, title text, body text, url text, tokens jsonb)
language sql security definer set search_path = public, private as $$
  with t as (
    update private.push_queue q set sent_at = now()
     where q.id in (select x.id from private.push_queue x where x.sent_at is null and x.send_after <= now() and x.created_at > now() - interval '3 days'
                     order by x.id limit p_n for update skip locked)
    returning q.id, q.user_id, q.title, q.body, q.url)
  select t.id, t.title, t.body, t.url,
         coalesce((select jsonb_agg(jsonb_build_object('t', k.token, 'p', k.platform)) from public.push_tokens k where k.user_id = t.user_id), '[]'::jsonb)
    from t;
$$;
create or replace function public.push_drop_token(p_token text) returns void
language sql security definer set search_path = public as $$ delete from public.push_tokens where token = p_token; $$;

-- réveille la fonction « push » (adresse et mot de passe partagé rangés dans private.settings)
insert into private.settings values ('push_url', 'https://vuavolwsmiknzyooatnv.supabase.co/functions/v1/push') on conflict (key) do nothing;
insert into private.settings values ('push_secret', md5(random()::text || clock_timestamp()::text) || md5(random()::text || clock_timestamp()::text)) on conflict (key) do nothing;
create or replace function public.push_flush() returns void
language plpgsql security definer set search_path = public, private as $$
declare u text; s text;
begin
  select value into u from private.settings where key = 'push_url';
  select value into s from private.settings where key = 'push_secret';
  if u is null or s is null or not exists (select 1 from private.push_queue where sent_at is null and send_after <= now()) then return; end if;
  perform net.http_post(url := u, body := '{}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', s));
end $$;

-- réservé au serveur (relevé de nuit, fonction « push ») : personne ne peut l'appeler depuis l'appli
revoke all on function public.push_enqueue(uuid, text, text, text, text, text, boolean) from public, anon, authenticated;
revoke all on function public.push_take(int) from public, anon, authenticated;
revoke all on function public.push_drop_token(text) from public, anon, authenticated;
revoke all on function public.push_flush() from public, anon, authenticated;
grant execute on function public.push_enqueue(uuid, text, text, text, text, text, boolean) to service_role;
grant execute on function public.push_take(int) to service_role;
grant execute on function public.push_drop_token(text) to service_role;
grant execute on function public.push_flush() to service_role;
revoke all on function public.register_push(text, text) from public, anon;
revoke all on function public.unregister_push(text) from public, anon;
grant execute on function public.register_push(text, text) to authenticated;
grant execute on function public.unregister_push(text) to authenticated;

-- ---------- amis : demande reçue, demande acceptée (tout de suite) ----------
create or replace function private.push_friend() returns trigger
language plpgsql security definer set search_path = public, private as $$
declare a text; b text;
begin
  select pseudo into a from public.profiles where id = new.requester;
  select pseudo into b from public.profiles where id = new.addressee;
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform public.push_enqueue(new.addressee, 'ami', 'ami:' || new.id, 'Nouvelle demande d''ami', coalesce(a, 'Un joueur') || ' veut t''ajouter en ami.', '#amis', true);
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status <> 'accepted' then
    perform public.push_enqueue(new.requester, 'ami', 'amiok:' || new.id, 'Demande acceptée', coalesce(b, 'Un joueur') || ' a accepté ta demande d''ami.', '#amis', true);
  end if;
  perform public.push_flush();
  return new;
end $$;
drop trigger if exists push_friend on public.friendships;
create trigger push_friend after insert or update of status on public.friendships for each row execute function private.push_friend();

-- ---------- échange proposé (appelé par l'appli juste après l'envoi de la proposition) ----------
create or replace function public.notify_trade(p_friend uuid) returns void
language plpgsql security definer set search_path = public, private as $$
declare me uuid := auth.uid(); a text;
begin
  if me is null or not public.are_friends(me, p_friend) then return; end if;
  -- seulement juste après une vraie proposition (journal des échanges)
  if not exists (select 1 from private.trade_log where user_id = me and at > now() - interval '2 minutes') then return; end if;
  select pseudo into a from public.profiles where id = me;
  perform public.push_enqueue(p_friend, 'echange', 'echange:' || me || ':' || to_char(now(), 'YYYYMMDDHH24MI'), 'Proposition d''échange',
    coalesce(a, 'Un ami') || ' te propose un échange. Les détails sont sur Discord.', '#amis', true);
  perform public.push_flush();
end $$;
revoke all on function public.notify_trade(uuid) from public, anon;
grant execute on function public.notify_trade(uuid) to authenticated;

-- ---------- prix cible atteint (relevé de nuit) ----------
-- une seule notification par souhait et par prix cible ; si le prix remonte puis repasse dessous, elle repart
create table if not exists private.push_price_log(
  user_id uuid not null, item text not null, target numeric not null, at timestamptz not null default now(),
  primary key (user_id, item, target)
);
create or replace function public.night_push_prices() returns int
language plpgsql security definer set search_path = public, private as $$
declare g record; n int := 0; eur text;
begin
  create temporary table if not exists tmp_pp(u uuid, item text, label text, price numeric, target numeric) on commit drop;
  truncate tmp_pp;
  insert into tmp_pp
    select c.user_id, 'c:' || t.k, coalesce(t.v->>'name', t.k), (t.v->>'pn')::numeric, (t.v->>'tg')::numeric
    from public.collections c, jsonb_each(coalesce(c.data->'cards', '{}'::jsonb)) t(k, v)
    where jsonb_typeof(t.v) = 'object' and t.v->>'w' = 'true'
      and coalesce(t.v->>'tg', '') ~ '^[0-9.]+$' and coalesce(t.v->>'pn', '') ~ '^[0-9.]+$';
  insert into tmp_pp
    select c.user_id, 'p:' || (p->>'id'), 'Booster ' || coalesce(p->>'ext', ''), (p->>'cur')::numeric, (p->>'tg')::numeric
    from public.collections c, jsonb_array_elements(case when jsonb_typeof(c.data->'wpacks') = 'array' then c.data->'wpacks' else '[]'::jsonb end) p
    where coalesce(p->>'del', 'false') <> 'true'
      and coalesce(p->>'tg', '') ~ '^[0-9.]+$' and coalesce(p->>'cur', '') ~ '^[0-9.]+$';
  delete from private.push_price_log l
   where not exists (select 1 from tmp_pp t where t.u = l.user_id and t.item = l.item and t.target = l.target and t.price <= t.target);
  for g in
    select t.u, count(*) nb, array_agg(t.item) items, array_agg(t.target) targets,
           (array_agg(t.label order by t.label))[1] l1, (array_agg(t.price order by t.label))[1] p1, (array_agg(t.target order by t.label))[1] t1,
           string_agg(t.label, ', ' order by t.label) lst
      from tmp_pp t
     where t.price <= t.target
       and not exists (select 1 from private.push_price_log l where l.user_id = t.u and l.item = t.item and l.target = t.target)
     group by t.u
  loop
    if g.nb = 1 then
      perform public.push_enqueue(g.u, 'prix', 'prix:' || to_char(now(), 'YYYYMMDD'), 'Prix cible atteint',
        g.l1 || ' est à ' || replace(to_char(g.p1, 'FM999990.00'), '.', ',') || ' € (ton prix : ' || replace(to_char(g.t1, 'FM999990.00'), '.', ',') || ' €)', '#souhaits');
    else
      perform public.push_enqueue(g.u, 'prix', 'prix:' || to_char(now(), 'YYYYMMDD'), g.nb || ' souhaits sous ton prix cible', left(g.lst, 200), '#souhaits');
    end if;
    insert into private.push_price_log(user_id, item, target)
      select g.u, x.item, x.target from unnest(g.items, g.targets) as x(item, target) on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.night_push_prices() from public, anon, authenticated;
grant execute on function public.night_push_prices() to service_role;

-- suppression de compte : appareils, réglages et file partent avec (clés étrangères « on delete cascade »)
