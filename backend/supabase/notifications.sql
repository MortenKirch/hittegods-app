-- Notifikationer, der skal huskes (fx "Din genstand er markeret som løst").
-- Køres i Supabase → SQL Editor.
--
-- Beskeder bliver IKKE gemt her: dem finder appen ud fra ulæste beskeder.
-- Denne tabel er til ting, der ellers ikke kan ses bagefter.

create table if not exists notifications (
  id         uuid primary key default gen_random_uuid(),
  -- Hvem notifikationen er til. Slettes brugeren, forsvinder deres notifikationer.
  user_id    uuid not null references users(id) on delete cascade,
  type       text not null check (type in ('item_resolved', 'item_deleted')),
  -- Teksten gemmes færdig, så den kan vises, også når opslaget er slettet.
  title      text not null,
  body       text not null,
  -- Opslaget det handler om. Ingen "references": opslaget kan være slettet.
  item_id    uuid,
  created_at timestamptz not null default now(),
  read_at    timestamptz            -- null = ikke set endnu
);

-- Hurtigt at finde en brugers nyeste notifikationer.
create index if not exists notifications_user_created
  on notifications (user_id, created_at desc);

-- RLS slået til uden regler = kun backenden (secret key) kan læse og skrive.
alter table notifications enable row level security;
