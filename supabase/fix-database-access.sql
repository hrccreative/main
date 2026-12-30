-- =====================================================================
-- Fix for "You're logged in, but your portal can't open yet"
--
-- Run this once in Supabase > SQL Editor > New query, then press Run.
-- It's safe to run more than once. It only adds what's missing.
--
-- Before running: replace YOUR-EMAIL-HERE (it appears twice, just below)
-- with the email you log in with. Keep the single quotes around it.
-- =====================================================================

insert into public.owner_emails (email)
select lower('YOUR-EMAIL-HERE')
where lower('YOUR-EMAIL-HERE') <> 'your-email-here'
on conflict do nothing;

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

-- Add an account record for every login that doesn't have one yet.
insert into public.profiles (id, email, role, client_id)
select u.id,
       u.email,
       case
         when exists (select 1 from public.owner_emails o where o.email = lower(u.email)) then 'owner'
         when i.client_id is not null then 'client'
         else 'pending'
       end,
       case when exists (select 1 from public.owner_emails o where o.email = lower(u.email)) then null else i.client_id end
from auth.users u
left join public.invites i on lower(i.email) = lower(u.email)
where u.email is not null
  and not exists (select 1 from public.profiles p where p.id = u.id);

-- If your login was already marked "waiting for access", make it the owner.
update public.profiles p
set role = 'owner', client_id = null
where p.role = 'pending'
  and exists (select 1 from public.owner_emails o where o.email = lower(p.email));

-- Show who has access now. You should see your email with role "owner".
select email, role from public.profiles order by role, email;
