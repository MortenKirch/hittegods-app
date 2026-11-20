-- Hvilke genstande en organisation viser. Køres i Supabase → SQL Editor,
-- efter organization-branding.sql.

-- En organisation viser:
--   1. genstande oprettet i organisationen (created_in_organization_id), også de
--      ikke-offentlige, som kun organisationens medlemmer må se, og
--   2. offentlige genstande, hvis position ligger inden for organisationens område.
--
-- Backenden kalder den med secret key, efter at have tjekket at brugeren er
-- medlem. Kaldes den med en almindelig nøgle, gælder RLS på items som normalt.
create or replace function public.items_for_organization(org_id uuid)
returns setof items
language sql stable
set search_path = public, extensions
as $$
  select i.*
  from items i
  where i.created_in_organization_id = org_id
     or (
       i.is_public
       and i.latitude is not null
       and i.longitude is not null
       and ST_Contains(
         organization_geographic_area(org_id),
         ST_SetSRID(ST_MakePoint(i.longitude, i.latitude), 4326)  -- længdegrad først
       )
     )
$$;

-- Den gamle funktion, som kun så på området, bruges ikke længere.
drop function if exists public.items_in_organization_area(uuid);
