-- Classeur TCG — alertes Discord (un ami a en double une carte de tes souhaits) et sauvegardes quotidiennes
-- À exécuter une fois dans Supabase › SQL Editor (après schema.sql). Le relevé de nuit les appelle chaque nuit.
create table if not exists private.alert_log(
  user_id uuid not null, friend uuid not null, card text not null, at timestamptz not null default now(),
  primary key (user_id, friend, card)
);

create or replace function public.night_alerts() returns int
language plpgsql security definer set search_path = public, private as $$
declare hook text; forum boolean; g record; me public.profiles; fr public.profiles; n int := 0; msg text;
begin
  select value into hook from private.settings where key = 'discord_webhook';
  if hook is null or hook !~ '^https://(discord|discordapp)\.com/api/webhooks/' then return 0; end if;
  forum := coalesce((select value from private.settings where key = 'discord_forum'), '') = 'oui';
  for g in
    with q as (select c.user_id u, t.k card, t.v from public.collections c, jsonb_each(coalesce(c.data->'cards', '{}'::jsonb)) t(k, v)
               where jsonb_typeof(t.v) = 'object'),
    w as (select u, card, v->>'name' nm, v->>'setName' sn, v->>'lid' lid from q
          where v->>'w' = 'true' and coalesce((v->>'n')::numeric, 0) + coalesce((v->>'h')::numeric, 0) + coalesce((v->>'r')::numeric, 0) = 0),
    d as (select u, card from q where coalesce((v->>'n')::numeric, 0) + coalesce((v->>'h')::numeric, 0) + coalesce((v->>'r')::numeric, 0) >= 2),
    f as (select requester a, addressee b from public.friendships where status = 'accepted'
          union all select addressee, requester from public.friendships where status = 'accepted'),
    m as (select w.u, f.b friend, w.card, w.nm, w.sn, w.lid from w join f on f.a = w.u join d on d.u = f.b and d.card = w.card
          where not exists (select 1 from private.alert_log l where l.user_id = w.u and l.friend = f.b and l.card = w.card))
    select u, friend, count(*) nb, array_agg(card) cards,
           string_agg('• ' || coalesce(nm, card) || coalesce(' (' || nullif(sn, '') || coalesce(' n° ' || lid, '') || ')', ''), E'\n' order by nm) lst
    from m group by u, friend
  loop
    select * into me from public.profiles where id = g.u;
    select * into fr from public.profiles where id = g.friend;
    msg := '💡 ' || coalesce('<@' || me.discord_id || '>', '**' || me.pseudo || '**') || ' : **' || fr.pseudo || '** a en double '
        || g.nb || ' carte' || case when g.nb > 1 then 's' else '' end || ' de tes souhaits !' || E'\n' || left(g.lst, 1500)
        || E'\n\n_Propose-lui un échange depuis l''onglet Amis de l''appli._';
    perform net.http_post(url := hook,
      body := jsonb_build_object('username', 'Classeur TCG', 'content', left(msg, 1900),
                'allowed_mentions', jsonb_build_object('users', case when me.discord_id is null then '[]'::jsonb else jsonb_build_array(me.discord_id) end))
              || case when forum then jsonb_build_object('thread_name', left('Souhait dispo : ' || fr.pseudo || ' → ' || me.pseudo, 100)) else '{}'::jsonb end,
      headers := '{"Content-Type": "application/json"}'::jsonb);
    insert into private.alert_log(user_id, friend, card) select g.u, g.friend, unnest(g.cards) on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public.night_alerts() from public, anon, authenticated;
grant execute on function public.night_alerts() to service_role;

-- ---------- sauvegardes : une copie de chaque collection par jour, gardée 30 jours ----------
create table if not exists public.backups(
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  data jsonb not null,
  primary key (user_id, day)
);
alter table public.backups enable row level security;
drop policy if exists "sauvegardes : propriétaire" on public.backups;
create policy "sauvegardes : propriétaire" on public.backups for select using (auth.uid() = user_id);

create or replace function public.night_backup() returns int
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.backups(user_id, day, data)
    select user_id, current_date, data from public.collections where data ? 'cards'
  on conflict (user_id, day) do update set data = excluded.data;
  get diagnostics n = row_count;
  delete from public.backups where day < current_date - 30;
  return n;
end $$;
revoke execute on function public.night_backup() from public, anon, authenticated;
grant execute on function public.night_backup() to service_role;
