-- Im Supabase-Projekt schon ausgeführt. Nur für ein neues Projekt noch einmal nötig.
-- TORRAUSCH: eigene Tabelle, getrennt von Freekick Batu. Zugriff nur über zwei Funktionen.
create table public.torrausch_scores (
  spieler uuid not null,                       -- geheime Kennung des Browsers, wird nie herausgegeben
  art text not null check (art in ('alle','tag','woche')),
  zeitraum text not null check (char_length(zeitraum) <= 10),
  name text not null check (char_length(btrim(name)) between 1 and 16),
  punkte integer not null check (punkte between 1 and 5000000),
  serie integer not null check (serie between 0 and 5000),
  sek integer not null check (sek between 0 and 7200),
  am timestamptz not null default now(),
  primary key (spieler, art, zeitraum)
);
create index torrausch_scores_liste on public.torrausch_scores (art, zeitraum, punkte desc);
alter table public.torrausch_scores enable row level security;
revoke all on public.torrausch_scores from anon, authenticated;

create function public.torrausch_eintragen(p_spieler uuid, p_name text, p_art text, p_zeitraum text, p_punkte integer, p_serie integer, p_sek integer)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  jetzt timestamp := now() at time zone 'Europe/Berlin';
  vorhin timestamp := jetzt - interval '30 minutes';   -- Nacht über den Wechsel hinweg zählt noch
  n text := btrim(regexp_replace(coalesce(p_name, ''), '[[:cntrl:]]', '', 'g'));
begin
  if p_spieler is null or char_length(n) not between 1 and 16 then return false; end if;
  if p_punkte is null or p_punkte < 1 or p_punkte > 5000000 or p_punkte > (coalesce(p_sek, 0) + 3) * 12000 then return false; end if;
  if p_art = 'alle' then p_zeitraum := '';
  elsif p_art = 'tag' then if p_zeitraum is null or p_zeitraum not in (to_char(jetzt, 'YYYY-MM-DD'), to_char(vorhin, 'YYYY-MM-DD')) then return false; end if;
  elsif p_art = 'woche' then if p_zeitraum is null or p_zeitraum not in (to_char(jetzt, 'IYYY-"W"IW'), to_char(vorhin, 'IYYY-"W"IW')) then return false; end if;
  else return false; end if;
  insert into public.torrausch_scores as t (spieler, art, zeitraum, name, punkte, serie, sek)
  values (p_spieler, p_art, p_zeitraum, n, p_punkte, least(greatest(coalesce(p_serie, 0), 0), 5000), least(greatest(coalesce(p_sek, 0), 0), 7200))
  on conflict (spieler, art, zeitraum) do update set name = excluded.name,
    serie = case when excluded.punkte > t.punkte then excluded.serie else t.serie end,
    sek = case when excluded.punkte > t.punkte then excluded.sek else t.sek end,
    am = case when excluded.punkte > t.punkte then now() else t.am end,
    punkte = greatest(t.punkte, excluded.punkte);
  return true;
end $$;

create function public.torrausch_liste(p_spieler uuid, p_art text, p_zeitraum text)
returns table (platz bigint, name text, punkte integer, serie integer, sek integer, ich boolean)
language sql stable security definer set search_path = '' as $$
  select * from (
    select row_number() over (order by t.punkte desc, t.am) as platz, t.name, t.punkte, t.serie, t.sek, coalesce(t.spieler = p_spieler, false) as ich
    from public.torrausch_scores t where t.art = p_art and t.zeitraum = case when p_art = 'alle' then '' else p_zeitraum end
  ) q where q.platz <= 50 or q.ich order by q.platz
$$;

revoke all on function public.torrausch_eintragen(uuid, text, text, text, integer, integer, integer) from public, authenticated;
revoke all on function public.torrausch_liste(uuid, text, text) from public, authenticated;
grant execute on function public.torrausch_eintragen(uuid, text, text, text, integer, integer, integer) to anon;
grant execute on function public.torrausch_liste(uuid, text, text) to anon;
