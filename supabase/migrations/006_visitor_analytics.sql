-- =====================================================================
-- Visitor analytics: one count per visitor per day, approximate location
-- and a partial IP address. Run once in Supabase -> SQL Editor (after 001-005).
-- Your existing view counts are kept. Safe to re-run.
--
-- Privacy (Philippine Data Privacy Act): only a partial IP is stored
-- (e.g. 121.58.250.x), location is city-level from the hosting provider,
-- and city + partial IP are erased after 90 days (country is kept).
-- =====================================================================

alter table public.profile_views add column if not exists visit_date date;
alter table public.profile_views add column if not exists ip_masked  text;
alter table public.profile_views add column if not exists country    text;
alter table public.profile_views add column if not exists region     text;
alter table public.profile_views add column if not exists city       text;

-- Existing rows get their (Philippine time) day, so they show up in the daily chart.
update public.profile_views
set visit_date = (created_at at time zone 'Asia/Manila')::date
where visit_date is null;

create index if not exists profile_views_daily_idx on public.profile_views (visit_date, session_id);
create index if not exists profile_views_ip_idx on public.profile_views (visit_date, ip_masked);

-- Counts a visit at most once per visitor per day (Asia/Manila).
-- A visitor is the same browser (session id) or the same network + device
-- (partial IP + user agent), so clearing browser storage doesn't double count.
-- Only the server (Vercel /api/track) may call this; it supplies IP and location.
create or replace function public.track_visit(
  p_session_id text,
  p_path       text,
  p_referrer   text,
  p_user_agent text,
  p_ip_masked  text,
  p_country    text,
  p_region     text,
  p_city       text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  if p_session_id is null or char_length(p_session_id) not between 8 and 64 then
    return false;
  end if;

  if exists (
    select 1 from public.profile_views v
    where v.visit_date = today
      and (v.session_id = p_session_id
           or (p_ip_masked is not null and v.ip_masked = p_ip_masked and v.user_agent is not distinct from left(p_user_agent, 300)))
  ) then
    return false;
  end if;

  insert into public.profile_views (session_id, path, referrer, user_agent, visit_date, ip_masked, country, region, city)
  values (
    p_session_id,
    left(coalesce(p_path, '/'), 200),
    left(p_referrer, 500),
    left(p_user_agent, 300),
    today,
    left(p_ip_masked, 64),
    left(p_country, 2),
    left(p_region, 80),
    left(p_city, 80)
  );
  return true;
end;
$$;

revoke all on function public.track_visit(text, text, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.track_visit(text, text, text, text, text, text, text, text) to service_role;

-- The old browser-called counter is retired: counting now goes through the server.
revoke execute on function public.track_view(text, text, text, text) from anon, authenticated;

-- Erases city and partial IP after 90 days (country stays for long-term stats).
create or replace function public.anonymize_old_views()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profile_views
  set ip_masked = null, city = null, region = null, user_agent = null
  where created_at < now() - interval '90 days'
    and (ip_masked is not null or city is not null or region is not null or user_agent is not null);
$$;
revoke all on function public.anonymize_old_views() from public, anon, authenticated;
grant execute on function public.anonymize_old_views() to service_role;

-- Admin dashboard stats, now with top locations.
create or replace function public.get_analytics()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result json;
  today date := (now() at time zone 'Asia/Manila')::date;
begin
  if not public.is_admin() then
    raise exception 'not authorized' using errcode = '42501';
  end if;

  select json_build_object(
    'total_views',     (select count(*) from public.profile_views),
    'unique_visitors', (select count(distinct session_id) from public.profile_views),
    'views_today',     (select count(*) from public.profile_views where visit_date = today),
    'views_7d',        (select count(*) from public.profile_views where visit_date > today - 7),
    'daily', (
      select coalesce(json_agg(json_build_object('day', d.day, 'views', coalesce(v.views, 0)) order by d.day), '[]'::json)
      from (select generate_series((today - 13)::timestamp, today::timestamp, interval '1 day')::date as day) d
      left join (
        select visit_date as day, count(*) as views
        from public.profile_views
        where visit_date >= today - 13
        group by 1
      ) v on v.day = d.day
    ),
    'top_paths', (
      select coalesce(json_agg(p), '[]'::json) from (
        select path, count(*) as views from public.profile_views
        group by path order by views desc limit 5
      ) p
    ),
    'top_locations', (
      select coalesce(json_agg(l), '[]'::json) from (
        select country, city, count(*) as views from public.profile_views
        where country is not null
        group by country, city order by views desc limit 6
      ) l
    )
  ) into result;

  return result;
end;
$$;

revoke all on function public.get_analytics() from public, anon;
grant execute on function public.get_analytics() to authenticated;
