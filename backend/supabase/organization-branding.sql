-- Organisationers udseende og område. Køres én gang i Supabase → SQL Editor.

-- 1. Nye kolonner: forsidebillede, farver og afhentnings-tekst.
--    En farve skal være "#" + 6 hex-cifre, fx #2B5F82, eller tom (= appens egne farver).
alter table organizations
  add column if not exists cover_image_url text,
  add column if not exists primary_color   text check (primary_color   ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists secondary_color text check (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
  add column if not exists pickup_info     text;

-- 2. En offentlig bucket til logoer og forsidebilleder, så appen kan vise dem.
--    Backenden uploader med secret key, så den behøver ingen RLS-regler.
insert into storage.buckets (id, name, public)
values ('organization-assets', 'organization-assets', true)
on conflict (id) do nothing;

-- 3. En organisations område. "security definer" = kører med ejerens rettigheder,
--    så den kan læse området, selvom brugeren ikke selv må læse organizations.
--    Den returnerer kun området, intet andet.
--    (Hedder ikke organization_area, for den findes allerede i databasen og
--    returnerer en anden type. Den lades i fred, hvis den bruges andre steder.)
create or replace function public.organization_geographic_area(org_id uuid)
returns geometry
language sql stable security definer
set search_path = public, extensions
as $$
  select geographic_area from organizations where id = org_id and is_active
$$;

-- 4. Hvilke genstande en organisation viser: se organization-items.sql.

-- 5. Eksempel: giv Aarhus Friskole et område, en cirkel på 1 km omkring et punkt.
--    ST_Buffer på "geography" regner i meter; ST_Multi gør det til en MULTIPOLYGON.
--    Ret punktet (længdegrad, breddegrad) og radius til den rigtige skole.
update organizations
set geographic_area = ST_Multi(
  ST_Buffer(ST_SetSRID(ST_MakePoint(10.1990, 56.1610), 4326)::geography, 1000)::geometry
)
where slug = 'aarhus-friskole';
