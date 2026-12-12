-- Classeur TCG — les messages automatiques du serveur Discord ne concernent plus que les joueurs qui ont lié leur Discord
-- (alertes de prix, « souhait dispo chez un ami », « belle carte scannée »). Les autres reçoivent ces alertes en notification
-- sur leur téléphone, sans que leur pseudo ni leur collection apparaissent sur Discord.
-- À exécuter une fois dans Supabase › SQL Editor (tout le fichier). On peut le relancer sans risque.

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
    if me.discord_id is null then continue; end if;   -- seulement les joueurs qui ont lié leur Discord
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
    if me.discord_id is null or fr.discord_id is null then continue; end if;   -- les deux joueurs ont lié leur Discord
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

create or replace function public.night_big_cards() returns int
language plpgsql security definer set search_path = public, private as $$
declare hook text; forum boolean; seuil numeric; g record; me public.profiles; n int := 0; msg text;
begin
  select value into hook from private.settings where key = 'discord_webhook';
  if hook is null or hook !~ '^https://(discord|discordapp)\.com/api/webhooks/' then return 0; end if;
  forum := coalesce((select value from private.settings where key = 'discord_forum'), '') = 'oui';
  seuil := coalesce((select nullif(value, '')::numeric from private.settings where key = 'big_card_min' and value ~ '^[0-9.]+$'), 100);

  for g in
    select c.user_id u, count(*) nb, array_agg(t.k) ids,
           string_agg('• **' || coalesce(t.v->>'name', t.k) || '**'
                      || coalesce(' (' || nullif(t.v->>'setName', '') || coalesce(' n° ' || (t.v->>'lid'), '') || ')', '')
                      || '{{PRIX:' || (t.v->>'pn') || '}}', E'\n' order by (t.v->>'pn')::numeric desc) lst
    from public.collections c, jsonb_each(coalesce(c.data->'cards', '{}'::jsonb)) t(k, v)
    where jsonb_typeof(t.v) = 'object'
      and coalesce(t.v->>'sc', '') ~ '^[0-9]+$'                       -- ajoutée depuis un scan
      and coalesce(t.v->>'pn', '') ~ '^[0-9.]+$' and (t.v->>'pn')::numeric >= seuil
      and coalesce((t.v->>'n')::numeric, 0) + coalesce((t.v->>'h')::numeric, 0) + coalesce((t.v->>'r')::numeric, 0) > 0
      and not exists (select 1 from private.big_card_log l where l.user_id = c.user_id and l.card = t.k)
    group by c.user_id
  loop
    select * into me from public.profiles where id = g.u;
    if me.discord_id is null then   -- pas de Discord lié : rien n'est publié (cartes notées pour ne pas tout annoncer d'un coup plus tard)
      insert into private.big_card_log(user_id, card) select g.u, x from unnest(g.ids) x on conflict do nothing;
      continue;
    end if;
    -- prix affiché seulement si le joueur ne masque pas la valeur de sa collection
    msg := regexp_replace(g.lst, '\{\{PRIX:([0-9.]+)\}\}',
             case when coalesce(me.hide_value, false) then '' else ' : \1 €' end, 'g');
    msg := '🎉 **' || coalesce(me.pseudo, 'Un joueur') || '** vient de scanner '
        || case when g.nb > 1 then g.nb || ' belles cartes' else 'une belle carte' end || ' 📷' || E'\n' || left(msg, 1600);
    perform net.http_post(url := hook,
      body := jsonb_build_object('username', 'Classeur TCG', 'content', left(msg, 1900), 'allowed_mentions', jsonb_build_object('parse', '[]'::jsonb))
              || case when forum then jsonb_build_object('thread_name', left('Belle prise : ' || coalesce(me.pseudo, 'joueur'), 100)) else '{}'::jsonb end,
      headers := '{"Content-Type": "application/json"}'::jsonb);
    insert into private.big_card_log(user_id, card) select g.u, x from unnest(g.ids) x on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
