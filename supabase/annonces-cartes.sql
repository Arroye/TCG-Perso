-- Classeur TCG — annonce Discord quand quelqu'un ajoute une grosse carte, uniquement si elle a été scannée avec l'appareil photo
-- À exécuter une fois dans Supabase › SQL Editor. Le relevé de nuit l'appelle chaque nuit, après la mise à jour des prix.
-- Seuil : 100 € par défaut. Pour le changer (ex. 50 €) :
--   insert into private.settings(key, value) values ('big_card_min', '50') on conflict (key) do update set value = excluded.value;
-- Une carte n'est annoncée qu'une seule fois par joueur. Si la valeur est masquée dans son profil, le prix n'est pas affiché.

create table if not exists private.big_card_log(
  user_id uuid not null, card text not null, at timestamptz not null default now(),
  primary key (user_id, card)
);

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

revoke execute on function public.night_big_cards() from public, anon, authenticated;
grant execute on function public.night_big_cards() to service_role;
