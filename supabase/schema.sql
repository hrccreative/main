-- =====================================================================
-- HRC Creative portal: database setup
--
-- HOW TO USE (one time only):
--   1. Below, find YOUR-EMAIL-HERE and replace it with the email you
--      will log in with as the owner (keep the single quotes around it).
--   2. In Supabase, open SQL Editor > New query, paste this whole file,
--      and press Run. You should see "Success. No rows returned".
--
-- Running it a second time will show errors because the tables already
-- exist. That's harmless, nothing is overwritten.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------

-- Who is allowed to be an owner (you).
create table public.owner_emails (
  email text primary key
);

insert into public.owner_emails (email) values (lower('YOUR-EMAIL-HERE'));

-- Each business you work with.
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  tagline text,
  primary_color text not null default '#1e88e5',
  dark_color text not null default '#0d47a1',
  accent_color text not null default '#4fb3ff',
  heading_font text not null default 'Montserrat',
  body_font text not null default 'Inter',
  logo_path text,
  voice text,
  audience text,
  traits text[] not null default '{}',
  instagram text,
  facebook text,
  website text,
  created_at timestamptz not null default now()
);

-- One row per person who logs in.
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text,
  role text not null default 'pending' check (role in ('owner', 'client', 'pending')),
  client_id uuid references public.clients on delete set null,
  created_at timestamptz not null default now()
);

-- Emails you've given access to a client's portal.
create table public.invites (
  email text primary key,
  client_id uuid not null references public.clients on delete cascade,
  created_at timestamptz not null default now()
);

-- Your designs, with captions.
create table public.designs (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  title text not null,
  format text not null default 'Post' check (format in ('Post', 'Carousel', 'Reel', 'Story')),
  goal text not null default 'Brand awareness' check (goal in ('Brand awareness', 'Educational', 'Promotion', 'Community', 'Reviews', 'Seasonal')),
  month date not null default date_trunc('month', now())::date,
  image_path text,
  story_path text,
  slides text[] not null default '{}',
  captions text[] not null default '{}',
  tip text,
  created_at timestamptz not null default now()
);

create table public.favorites (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  design_id uuid not null references public.designs on delete cascade,
  primary key (user_id, design_id)
);

-- Calendar: a design scheduled on a day.
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  design_id uuid not null references public.designs on delete cascade,
  post_on date not null,
  status text not null default 'needs_approval' check (status in ('draft', 'needs_approval', 'approved', 'changes_requested', 'posted')),
  platforms text[] not null default '{Instagram,Facebook}',
  caption text,
  change_request text,
  created_at timestamptz not null default now()
);

-- Notes on a calendar day.
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  note_on date not null,
  author_id uuid not null references auth.users on delete cascade default auth.uid(),
  author_name text,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

-- Client photo library.
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  folder text not null default 'New uploads',
  path text not null,
  file_name text,
  mime text,
  is_favorite boolean not null default false,
  uploaded_by uuid references auth.users on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create index on public.designs (client_id, month);
create index on public.posts (client_id, post_on);
create index on public.notes (client_id, note_on);
create index on public.photos (client_id, folder);

-- ---------------------------------------------------------------------
-- Helpers: who can see what
-- ---------------------------------------------------------------------

create function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'owner');
$$;

create function public.my_client_id() returns uuid
language sql stable security definer set search_path = public as $$
  select client_id from profiles where id = auth.uid() and role = 'client';
$$;

create function public.can_see(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_owner() or (c is not null and c = public.my_client_id());
$$;

-- For file paths, which start with the client's id: "<client id>/file.png"
create function public.can_see_folder(folder text) returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_owner() or (folder is not null and folder = public.my_client_id()::text);
$$;

-- ---------------------------------------------------------------------
-- New logins: owner, invited client, or waiting for access
-- ---------------------------------------------------------------------

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  inv_client uuid;
begin
  if exists (select 1 from owner_emails where email = lower(new.email)) then
    insert into profiles (id, email, role) values (new.id, new.email, 'owner');
  else
    select client_id into inv_client from invites where lower(email) = lower(new.email);
    if inv_client is not null then
      insert into profiles (id, email, role, client_id) values (new.id, new.email, 'client', inv_client);
    else
      insert into profiles (id, email, role) values (new.id, new.email, 'pending');
    end if;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- If you invite someone who already made a login, connect them right away.
create function public.handle_new_invite() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update profiles set role = 'client', client_id = new.client_id
  where lower(email) = lower(new.email) and role <> 'owner';
  return new;
end;
$$;

create trigger on_invite_created
  after insert on public.invites
  for each row execute function public.handle_new_invite();

-- Creates the missing account record for whoever is logged in.
-- (Needed if a login was made before this setup script ran.)
create or replace function public.ensure_profile() returns void
language plpgsql security definer set search_path = public as $$
declare
  u_email text;
  inv_client uuid;
begin
  if auth.uid() is null then
    return;
  end if;
  select email into u_email from auth.users where id = auth.uid();
  if u_email is null or exists (select 1 from profiles where id = auth.uid()) then
    return;
  end if;
  if exists (select 1 from owner_emails where email = lower(u_email)) then
    insert into profiles (id, email, role) values (auth.uid(), u_email, 'owner');
  else
    select client_id into inv_client from invites where lower(email) = lower(u_email);
    insert into profiles (id, email, role, client_id)
    values (auth.uid(), u_email, case when inv_client is null then 'pending' else 'client' end, inv_client);
  end if;
end;
$$;

grant execute on function public.ensure_profile() to authenticated;

-- Clients can approve, ask for changes, or mark as posted, nothing else.
create function public.set_post_status(p_id uuid, p_status text, p_message text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() and p_status not in ('approved', 'changes_requested', 'posted') then
    raise exception 'That status can only be set by HRC Creative';
  end if;
  update posts
     set status = p_status,
         change_request = case when p_status = 'changes_requested' then left(p_message, 2000) else change_request end
   where id = p_id and public.can_see(client_id);
  if not found then
    raise exception 'Post not found';
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- Row level security: every table is locked, then opened per rule
-- ---------------------------------------------------------------------

alter table public.owner_emails enable row level security;
alter table public.clients enable row level security;
alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.designs enable row level security;
alter table public.favorites enable row level security;
alter table public.posts enable row level security;
alter table public.notes enable row level security;
alter table public.photos enable row level security;

-- owner_emails: nobody reads it from the app.

create policy "see own client" on public.clients for select to authenticated using (public.can_see(id));
create policy "owner adds clients" on public.clients for insert to authenticated with check (public.is_owner());
create policy "owner edits clients" on public.clients for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner removes clients" on public.clients for delete to authenticated using (public.is_owner());

create policy "see own profile" on public.profiles for select to authenticated using (id = auth.uid() or public.is_owner());
create policy "owner edits profiles" on public.profiles for update to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "owner manages invites" on public.invites for all to authenticated using (public.is_owner()) with check (public.is_owner());

create policy "see designs" on public.designs for select to authenticated using (public.can_see(client_id));
create policy "owner adds designs" on public.designs for insert to authenticated with check (public.is_owner());
create policy "owner edits designs" on public.designs for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner removes designs" on public.designs for delete to authenticated using (public.is_owner());

create policy "own favorites" on public.favorites for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from designs d where d.id = design_id and public.can_see(d.client_id)));

create policy "see posts" on public.posts for select to authenticated using (public.can_see(client_id));
create policy "owner adds posts" on public.posts for insert to authenticated with check (public.is_owner());
create policy "owner edits posts" on public.posts for update to authenticated using (public.is_owner()) with check (public.is_owner());
create policy "owner removes posts" on public.posts for delete to authenticated using (public.is_owner());

create policy "see notes" on public.notes for select to authenticated using (public.can_see(client_id));
create policy "write notes" on public.notes for insert to authenticated with check (public.can_see(client_id) and author_id = auth.uid());
create policy "remove own notes" on public.notes for delete to authenticated using (author_id = auth.uid() or public.is_owner());

create policy "see photos" on public.photos for select to authenticated using (public.can_see(client_id));
create policy "add photos" on public.photos for insert to authenticated with check (public.can_see(client_id) and uploaded_by = auth.uid());
create policy "organize photos" on public.photos for update to authenticated using (public.can_see(client_id)) with check (public.can_see(client_id));
create policy "owner removes photos" on public.photos for delete to authenticated using (public.is_owner());

-- Let the app (logged-in people) use these tables and functions.
-- New Supabase projects don't do this automatically anymore. Each grant
-- matches what the app does; the row level security rules still decide
-- exactly which rows each person can see or change. Nothing is granted
-- to people who aren't logged in.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.clients, public.invites, public.designs, public.posts, public.photos to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, delete on public.favorites, public.notes to authenticated;
grant all on all tables in schema public to service_role;
grant execute on function
  public.is_owner(), public.my_client_id(), public.can_see(uuid), public.can_see_folder(text),
  public.set_post_status(uuid, text, text), public.ensure_profile()
  to authenticated, service_role;

-- ---------------------------------------------------------------------
-- File storage: designs (yours) and photos (theirs), both private
-- ---------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit)
values ('designs', 'designs', false, 52428800), ('photos', 'photos', false, 52428800)
on conflict (id) do nothing;

create policy "see design files" on storage.objects for select to authenticated
  using (bucket_id = 'designs' and public.can_see_folder((storage.foldername(name))[1]));
create policy "owner uploads design files" on storage.objects for insert to authenticated
  with check (bucket_id = 'designs' and public.is_owner());
create policy "owner replaces design files" on storage.objects for update to authenticated
  using (bucket_id = 'designs' and public.is_owner());
create policy "owner removes design files" on storage.objects for delete to authenticated
  using (bucket_id = 'designs' and public.is_owner());

create policy "see photo files" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.can_see_folder((storage.foldername(name))[1]));
create policy "upload photo files" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.can_see_folder((storage.foldername(name))[1]));
create policy "owner removes photo files" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and public.is_owner());

-- ---------------------------------------------------------------------
-- Your first client
-- ---------------------------------------------------------------------

insert into public.clients (name, tagline, primary_color, dark_color, accent_color, heading_font, body_font, traits, instagram, website, audience)
values (
  'LaundryMax',
  'Wash & fold · Coin laundry · Lowell, Arkansas',
  '#1e88e5', '#0d47a1', '#4fb3ff',
  'Montserrat', 'Inter',
  '{Friendly,Helpful,Local}',
  'https://www.instagram.com/laundrymaxnwa',
  'https://laundrymaxnwa.com',
  'Busy families, students and neighbors in Lowell and Northwest Arkansas who want laundry done fast.'
);

-- ---------------------------------------------------------------------
-- Shot list and task list (same as supabase/updates/01-shot-list-and-tasks.sql)
-- ---------------------------------------------------------------------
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
