-- Prix CardNexus : relevés chaque nuit par GitHub Actions, lus carte par carte par l'appli.
-- À exécuter une fois dans Supabase › SQL Editor. Peut être relancé sans risque.
-- La table n'est pas lisible depuis l'appli : seule la fonction cn_carte renvoie le prix d'UNE carte à la fois
-- (engagement CardNexus : pas de publication des données brutes).
create table if not exists public.cn_prix(
  id text primary key,                 -- « cm:857588 » (identifiant Cardmarket) ou identifiant de la carte dans l'appli
  g  text not null,                    -- jeu
  u  text not null,                    -- page de la carte sur CardNexus
  p  jsonb,                            -- prix du jour par finition : {"n":[prix, annonces, état]} ; null = plus d'annonce
  h  jsonb not null default '{}',      -- courbe par finition : {"n":[["2026-12-29", 3.4], …]}, un point par changement de prix
  d  date not null
);
create index if not exists cn_prix_g_d on public.cn_prix(g, d);
alter table public.cn_prix enable row level security;
revoke all on public.cn_prix from anon, authenticated;
grant all on public.cn_prix to service_role;

-- ajoute les prix du jour à une courbe (180 points au plus)
create or replace function public.cn_courbe(h jsonb, p jsonb, j date) returns jsonb
language plpgsql immutable set search_path = public as $$
declare k text; a jsonb; v jsonb;
begin
  for k in select jsonb_object_keys(p) loop
    a := coalesce(h->k, '[]'::jsonb); v := p->k->0;
    if jsonb_array_length(a) > 0 and a->-1->>0 = j::text then a := a - (-1); end if;
    if jsonb_array_length(a) = 0 or a->-1->1 <> v then a := a || jsonb_build_array(jsonb_build_array(j::text, v)); end if;
    if jsonb_array_length(a) > 180 then a := a - 0; end if;
    h := jsonb_set(h, array[k], a);
  end loop;
  return h;
end $$;

-- enregistre un paquet de cartes (relevé de nuit)
create or replace function public.cn_maj(r jsonb, j date) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  insert into cn_prix as t(id, g, u, p, h, d)
  select x->>'id', x->>'g', x->>'u', x->'p', cn_courbe('{}', x->'p', j), j from jsonb_array_elements(r) x
  on conflict (id) do update set g = excluded.g, u = excluded.u, p = excluded.p, h = cn_courbe(t.h, excluded.p, j), d = j;
  get diagnostics n = row_count;
  return n;
end $$;

-- cartes d'un jeu qui n'ont plus d'annonce : le prix disparaît, la courbe reste
create or replace function public.cn_fin(jeu text, j date) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  update cn_prix set p = null where g = jeu and d < j and p is not null;
  get diagnostics n = row_count;
  return n;
end $$;

-- le prix d'une carte, pour sa fiche dans l'appli (null si aucune annonce)
create or replace function public.cn_carte(c text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('u', u, 'p', p, 'h', h, 'd', d) from cn_prix where id = c and p is not null and d > current_date - 4
$$;

revoke all on function public.cn_courbe(jsonb, jsonb, date) from public, anon, authenticated;
revoke all on function public.cn_maj(jsonb, date) from public, anon, authenticated;
revoke all on function public.cn_fin(text, date) from public, anon, authenticated;
revoke all on function public.cn_carte(text) from public;
grant execute on function public.cn_courbe(jsonb, jsonb, date) to service_role;
grant execute on function public.cn_maj(jsonb, date) to service_role;
grant execute on function public.cn_fin(text, date) to service_role;
grant execute on function public.cn_carte(text) to anon, authenticated;
