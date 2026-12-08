-- Classeur TCG — alerte Discord quand un souhait passe sous le prix cible choisi dans l'appli
-- À exécuter une fois dans Supabase › SQL Editor. Le relevé de nuit l'appelle chaque nuit, après la mise à jour des prix.
-- Une seule alerte par carte et par prix cible ; si le prix remonte au-dessus de la cible, une nouvelle alerte partira
-- la prochaine fois qu'il repasse dessous.

create table if not exists private.price_alert_log(
  user_id uuid not null, item text not null, target numeric not null, at timestamptz not null default now(),
  primary key (user_id, item, target)
);

create or replace function public.night_price_alerts() returns int
language plpgsql security definer set search_path = public, private as $$
declare hook text; forum boolean; g record; me public.profiles; n int := 0; msg text;
begin
  select value into hook from private.settings where key = 'discord_webhook';
  if hook is null or hook !~ '^https://(discord|discordapp)\.com/api/webhooks/' then return 0; end if;
  forum := coalesce((select value from private.settings where key = 'discord_forum'), '') = 'oui';

  -- tous les souhaits avec un prix cible : cartes et boosters
  create temporary table if not exists tmp_pa(u uuid, item text, label text, price numeric, target numeric) on commit drop;
  truncate tmp_pa;
  insert into tmp_pa
    select c.user_id, 'c:' || t.k,
           coalesce(t.v->>'name', t.k) || coalesce(' (' || nullif(t.v->>'setName', '') || coalesce(' n° ' || (t.v->>'lid'), '') || ')', ''),
           (t.v->>'pn')::numeric, (t.v->>'tg')::numeric
    from public.collections c, jsonb_each(coalesce(c.data->'cards', '{}'::jsonb)) t(k, v)
    where jsonb_typeof(t.v) = 'object' and t.v->>'w' = 'true'
      and coalesce(t.v->>'tg', '') ~ '^[0-9.]+$' and coalesce(t.v->>'pn', '') ~ '^[0-9.]+$';
  insert into tmp_pa
    select c.user_id, 'p:' || (p->>'id'), 'Booster ' || coalesce(p->>'ext', ''),
           (p->>'cur')::numeric, (p->>'tg')::numeric
    from public.collections c, jsonb_array_elements(case when jsonb_typeof(c.data->'wpacks') = 'array' then c.data->'wpacks' else '[]'::jsonb end) p
    where coalesce(p->>'del', 'false') <> 'true'
      and coalesce(p->>'tg', '') ~ '^[0-9.]+$' and coalesce(p->>'cur', '') ~ '^[0-9.]+$';

  -- prix repassé au-dessus de la cible : on oublie l'alerte, elle pourra repartir plus tard
  delete from private.price_alert_log l
   where not exists (select 1 from tmp_pa t where t.u = l.user_id and t.item = l.item and t.target = l.target and t.price <= t.target);

  for g in
    select t.u, count(*) nb, array_agg(t.item) items, array_agg(t.target) targets,
           string_agg('• ' || t.label || ' : **' || replace(to_char(t.price, 'FM999990.00'), '.', ',') || ' €** (cible ' || replace(to_char(t.target, 'FM999990.00'), '.', ',') || ' €)', E'\n' order by t.label) lst
    from tmp_pa t
    where t.price <= t.target
      and not exists (select 1 from private.price_alert_log l where l.user_id = t.u and l.item = t.item and l.target = t.target)
    group by t.u
  loop
    select * into me from public.profiles where id = g.u;
    msg := '🔔 ' || coalesce('<@' || me.discord_id || '>', '**' || coalesce(me.pseudo, 'Un joueur') || '**') || ' : '
        || case when g.nb > 1 then g.nb || ' de tes souhaits sont passés' else 'un de tes souhaits est passé' end
        || ' sous ton prix cible !' || E'\n' || left(g.lst, 1500)
        || E'\n\n_Prix relevés cette nuit ; ils peuvent varier chez les vendeurs._';
    perform net.http_post(url := hook,
      body := jsonb_build_object('username', 'Classeur TCG', 'content', left(msg, 1900),
                'allowed_mentions', jsonb_build_object('users', case when me.discord_id is null then '[]'::jsonb else jsonb_build_array(me.discord_id) end))
              || case when forum then jsonb_build_object('thread_name', left('Prix cible : ' || coalesce(me.pseudo, 'souhait'), 100)) else '{}'::jsonb end,
      headers := '{"Content-Type": "application/json"}'::jsonb);
    insert into private.price_alert_log(user_id, item, target)
      select g.u, x.item, x.target from unnest(g.items, g.targets) as x(item, target) on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public.night_price_alerts() from public, anon, authenticated;
grant execute on function public.night_price_alerts() to service_role;
