-- =====================================================================
-- Update 2: Carousels (several slides in one design)
--
-- Run once in Supabase > SQL Editor > New query, then press Run.
-- Safe to run more than once. It adds one empty column to designs
-- and doesn't change any design you already have.
-- You can run this before or after update 1. Order doesn't matter.
-- =====================================================================

alter table public.designs add column if not exists slides text[] not null default '{}';

-- Same access as the rest of the designs table.
grant select, insert, update, delete on public.designs to authenticated;
