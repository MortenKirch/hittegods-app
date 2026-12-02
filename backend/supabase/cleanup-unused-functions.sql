-- Oprydning: fjerner de databasefunktioner, som projektet ikke bruger.
-- Køres i Supabase → SQL Editor. Til sidst vises en tabel over, hvad der blev
-- slettet og hvad der blev beholdt (og hvorfor).
--
-- BEHOLDES (bruges af projektet, står ikke på listen nedenfor):
--   items_for_organization, organization_geographic_area  → kaldes af backenden
--   handle_new_user        → trigger: laver rækken i users, når en konto oprettes
--   handle_item_update     → trigger: opdaterer updated_at på items
--   handle_organization_update → trigger: opdaterer updated_at på organizations
--
-- SIKKERHED:
--   - Alt sker i én transaktion: fejler noget, bliver intet ændret.
--   - En funktion slettes kun, hvis ingen anden funktion kalder den, og
--     Postgres siger, at ingen RLS-regel eller trigger bruger den. Ellers
--     beholdes den, og tabellen til sidst fortæller hvorfor.

begin;

-- Resultatet samles her og vises til sidst (en "temp"-tabel forsvinder af sig
-- selv, når SQL Editor lukker forbindelsen).
create temp table cleanup_result (hvad text, resultat text);

-- 1. Triggere, der kalder funktioner, som projektet ikke bruger.
--    (En trigger skal fjernes, før dens funktion kan slettes.)
--    match_item_organizations: fylder item_organizations, som intet læser
--    handle_new_message:       beskeder er ikke en del af projektet
--    assign_guest_item_owner / claim_guest_items: opslag uden konto findes
--                              ikke; backenden kræver altid login
do $$
declare
  r record;
begin
  for r in
    select t.tgname, t.tgrelid::regclass as tabel, p.proname
    from pg_trigger t
    join pg_proc p on p.oid = t.tgfoid
    where not t.tgisinternal
      and p.proname in ('match_item_organizations', 'handle_new_message',
                        'assign_guest_item_owner', 'claim_guest_items')
  loop
    execute format('drop trigger %I on %s', r.tgname, r.tabel);
    insert into cleanup_result values
      ('trigger ' || r.tgname || ' på ' || r.tabel, 'slettet (kaldte ' || r.proname || ')');
  end loop;
end $$;

-- 2. Funktionerne. Gentages, indtil der ikke kan slettes flere, fordi én
--    funktion først kan slettes, når de funktioner, der kalder den, er væk.
do $$
declare
  remaining text[] := array[
    -- trigger-funktioner (deres triggere er fjernet ovenfor)
    'match_item_organizations()',
    'handle_new_message()',
    'assign_guest_item_owner()',
    'claim_guest_items()',
    -- invitationer, medlemmer og områder: gøres i C# (OrganizationService)
    'accept_organization_invitation(text)',
    'organization_invitation_preview(text)',
    'organization_member_list(uuid)',
    'organization_area(uuid)',
    'set_organization_area(uuid, jsonb)',
    'organizations_at(double precision, double precision)',
    -- beskeder og offentlige profiler: ikke en del af projektet
    'my_conversations()',
    'mark_conversation_read(uuid)',
    'public_profile(uuid)',
    -- RLS-hjælpere: beholdes automatisk, hvis en RLS-regel bruger dem
    'has_organization_role(uuid, text[])',
    'is_organization_member(uuid)',
    'is_member_of_item_organization(uuid)',
    'item_is_public_or_own(uuid)'
  ];
  still_called text[];
  progress boolean := true;
  sig text;
  fname text;
begin
  while progress loop
    progress := false;
    still_called := '{}';

    foreach sig in array remaining loop
      fname := split_part(sig, '(', 1);

      -- Kalder en anden funktion stadig denne? (Postgres holder ikke selv styr
      -- på det for funktioner, så det tjekkes i deres kode.)
      if exists (
        select 1
        from pg_proc p
        join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public'
          and p.proname <> fname
          and p.prosrc ilike '%' || fname || '%'
      ) then
        still_called := still_called || sig;
        continue;
      end if;

      begin
        -- Uden "cascade": Postgres nægter, hvis en RLS-regel eller trigger bruger den.
        execute 'drop function public.' || sig;
        insert into cleanup_result values ('funktion ' || sig, 'slettet');
        progress := true;
      exception when dependent_objects_still_exist then
        insert into cleanup_result values
          ('funktion ' || sig, 'beholdt: bruges af en RLS-regel eller trigger');
      end;
    end loop;

    remaining := still_called;
  end loop;

  foreach sig in array remaining loop
    insert into cleanup_result values
      ('funktion ' || sig, 'beholdt: kaldes af en anden funktion, som stadig findes');
  end loop;
end $$;

commit;

-- SQL Editor viser resultatet af den sidste kommando, så denne skal stå sidst.
select * from cleanup_result order by resultat, hvad;
