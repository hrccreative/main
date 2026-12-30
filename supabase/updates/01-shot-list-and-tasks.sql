-- =====================================================================
-- Update 1: Monthly shot list + your private task list
--
-- Run once in Supabase > SQL Editor > New query, then press Run.
-- Safe to run more than once. It only adds these two features and
-- never changes or removes anything you already have.
-- =====================================================================

create table if not exists public.shots (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  month date not null,
  section text not null default 'Photos to capture',
  title text not null check (char_length(title) between 1 and 200),
  how text check (how is null or char_length(how) <= 500),
  sort integer not null default 0,
  done boolean not null default false,
  done_at timestamptz,
  photo_id uuid references public.photos on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists shots_client_month_idx on public.shots (client_id, month);

alter table public.shots enable row level security;

drop policy if exists "see shots" on public.shots;
drop policy if exists "owner adds shots" on public.shots;
drop policy if exists "owner edits shots" on public.shots;
drop policy if exists "owner removes shots" on public.shots;
create policy "see shots" on public.shots for select to authenticated using (public.can_see(client_id));
create policy "owner adds shots" on public.shots for insert to authenticated with check (public.is_owner());
create policy "owner edits shots" on public.shots for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner removes shots" on public.shots for delete to authenticated using (public.is_owner());

-- Clients can tick a shot off (and attach the photo they uploaded), nothing else.
create or replace function public.set_shot_done(p_id uuid, p_done boolean, p_photo uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  c uuid;
begin
  select client_id into c from shots where id = p_id;
  if c is null or not public.can_see(c) then
    raise exception 'Shot not found';
  end if;
  if p_photo is not null and not exists (select 1 from photos where id = p_photo and client_id = c) then
    raise exception 'Photo not found';
  end if;
  update shots
     set done = p_done,
         done_at = case when p_done then now() else null end,
         photo_id = case when p_photo is not null then p_photo when p_done then photo_id else null end
   where id = p_id;
end;
$$;

grant select, insert, update, delete on public.shots to authenticated;
grant all on public.shots to service_role;
grant execute on function public.set_shot_done(uuid, boolean, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------
-- Your task list: only you (the owner) can see or change it
-- ---------------------------------------------------------------------

create table if not exists public.owner_tasks (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  month date not null,
  section text not null default 'Other',
  title text not null check (char_length(title) between 1 and 300),
  details text check (details is null or char_length(details) <= 2000),
  due_on date,
  sort integer not null default 0,
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists owner_tasks_client_month_idx on public.owner_tasks (client_id, month);

alter table public.owner_tasks enable row level security;

drop policy if exists "owner manages tasks" on public.owner_tasks;
create policy "owner manages tasks" on public.owner_tasks for all to authenticated
  using (public.is_owner()) with check (public.is_owner());

grant select, insert, update, delete on public.owner_tasks to authenticated;
grant all on public.owner_tasks to service_role;
