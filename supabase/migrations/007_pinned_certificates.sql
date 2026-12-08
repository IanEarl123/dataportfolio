-- =====================================================================
-- Pin certificates and projects to the top of their pages.
-- Run once in Supabase -> SQL Editor (after 001-006). Safe to re-run.
-- Everything starts unpinned; pin items from the admin dashboard.
-- =====================================================================

alter table public.certificates add column if not exists is_pinned boolean not null default false;
alter table public.projects     add column if not exists is_pinned boolean not null default false;
