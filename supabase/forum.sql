-- Classeur TCG — #échanges en salon Forum : une proposition = un fil (à exécuter une fois dans Supabase › SQL Editor)
-- 1) Remplace COLLE_ICI par l'URL du webhook créé DANS LE FORUM, puis exécute tout le fichier.
insert into private.settings values ('discord_webhook', 'COLLE_ICI') on conflict (key) do update set value = excluded.value;
insert into private.settings values ('discord_forum', 'oui') on conflict (key) do update set value = excluded.value;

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
