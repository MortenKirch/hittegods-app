-- Opslag, som en organisation har fjernet fra sin side. Køres i Supabase →
-- SQL Editor, efter organization-items.sql.
--
-- En organisation viser offentlige opslag fra andre brugere, når de ligger i
-- dens område. Dem kan en owner/admin ikke slette (de tilhører en anden), men
-- kan skjule dem på organisationens side. De kan stadig ses i hele netværket.

-- 1. Hvilke opslag hver organisation har skjult.
--    "on delete cascade": slettes organisationen eller opslaget, forsvinder
--    rækken her af sig selv.
create table if not exists organization_hidden_items (
  organization_id uuid not null references organizations(id) on delete cascade,
  item_id         uuid not null references items(id) on delete cascade,
  hidden_by       uuid references users(id) on delete set null,
  hidden_at       timestamptz not null default now(),
  primary key (organization_id, item_id)   -- det samme opslag kan kun skjules én gang
);

-- RLS slået til uden regler = ingen kan læse eller ændre tabellen med en
-- almindelig nøgle. Kun backenden (med secret key) bruger den.
alter table organization_hidden_items enable row level security;

-- 2. Organisationens opslag, nu uden dem den har skjult.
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
       -- ... men ikke dem, organisationen har fjernet fra sin side
       and not exists (
         select 1 from organization_hidden_items h
         where h.organization_id = org_id and h.item_id = i.id
       )
     )
$$;
