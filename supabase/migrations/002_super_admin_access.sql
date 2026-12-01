-- FormFlow Super Admin patch. Run ONCE on the existing FormFlow Supabase project
-- (after 001_formflow_mvp.sql). Safe to re-run.
--
-- AFTER RUNNING, promote your owner account (run in the SQL editor):
-- UPDATE public.profiles SET is_admin = true WHERE email = 'your-admin-email@example.com';

-- 1. Admin flag ---------------------------------------------------------------
alter table public.profiles add column if not exists is_admin boolean not null default false;

-- 2. Non-recursive admin check (SECURITY DEFINER bypasses RLS on profiles) ------
create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_admin = true);
$$;
revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- 3. Protect is_admin + quotas from regular users ----------------------------------
-- Column grants from 001 already limit clients to full_name; admins additionally need
-- to edit quotas, so grant those two columns (is_admin is never client-writable).
grant update (max_forms, max_submissions) on public.profiles to authenticated;

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
as $$
begin
  -- auth.uid() is null for SQL editor / service role, which stays allowed.
  if auth.uid() is not null and not public.is_super_admin() then
    new.is_admin := old.is_admin;
    new.max_forms := old.max_forms;
    new.max_submissions := old.max_submissions;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_privileged on public.profiles;
create trigger profiles_protect_privileged
  before update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- 4. Super Admin RLS policies (OR-ed with the existing owner policies) -------------
drop policy if exists profiles_admin_select on public.profiles;
create policy profiles_admin_select on public.profiles
  for select to authenticated using (public.is_super_admin());
drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());

drop policy if exists forms_admin_select on public.forms;
create policy forms_admin_select on public.forms
  for select to authenticated using (public.is_super_admin());
drop policy if exists forms_admin_update on public.forms;
create policy forms_admin_update on public.forms
  for update to authenticated using (public.is_super_admin()) with check (public.is_super_admin());
drop policy if exists forms_admin_delete on public.forms;
create policy forms_admin_delete on public.forms
  for delete to authenticated using (public.is_super_admin());

drop policy if exists submissions_admin_select on public.submissions;
create policy submissions_admin_select on public.submissions
  for select to authenticated using (public.is_super_admin());
drop policy if exists submissions_admin_delete on public.submissions;
create policy submissions_admin_delete on public.submissions
  for delete to authenticated using (public.is_super_admin());

drop policy if exists file_uploads_admin_select on public.file_uploads;
create policy file_uploads_admin_select on public.file_uploads
  for select to authenticated using (public.is_super_admin());
drop policy if exists file_uploads_admin_delete on public.file_uploads;
create policy file_uploads_admin_delete on public.file_uploads
  for delete to authenticated using (public.is_super_admin());

-- 5. Admin-only aggregate reports ---------------------------------------------------
-- Computed in the database so the console never downloads every row (PostgREST caps
-- responses at 1000 rows). Each returns zero rows unless the caller is a super admin.

create or replace function public.admin_user_stats()
returns table (
  user_id uuid, full_name text, email text, max_forms integer, max_submissions integer,
  is_admin boolean, created_at timestamptz,
  forms_used integer, submissions_used integer, storage_used bigint, files_used integer
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.full_name, p.email, p.max_forms, p.max_submissions, p.is_admin, p.created_at,
    (select count(*) from public.forms f where f.user_id = p.id)::integer,
    (select count(*) from public.submissions s join public.forms f on f.id = s.form_id
       where f.user_id = p.id)::integer,
    coalesce((select sum(u.file_size) from public.file_uploads u join public.forms f on f.id = u.form_id
       where f.user_id = p.id), 0)::bigint,
    (select count(*) from public.file_uploads u join public.forms f on f.id = u.form_id
       where f.user_id = p.id)::integer
  from public.profiles p
  where public.is_super_admin()
  order by p.created_at desc;
$$;

create or replace function public.admin_form_stats()
returns table (
  form_id uuid, title text, slug text, status text, created_at timestamptz,
  owner_name text, owner_email text, submissions_count integer, files_count integer
)
language sql
stable
security definer
set search_path = public
as $$
  select f.id, f.title, f.slug, f.status, f.created_at, p.full_name, p.email,
    (select count(*) from public.submissions s where s.form_id = f.id)::integer,
    (select count(*) from public.file_uploads u where u.form_id = f.id)::integer
  from public.forms f
  join public.profiles p on p.id = f.user_id
  where public.is_super_admin()
  order by f.created_at desc;
$$;

create or replace function public.admin_daily_growth(days integer default 14)
returns table (day date, signups integer, submissions integer)
language sql
stable
security definer
set search_path = public
as $$
  select g::date,
    (select count(*) from public.profiles p where p.created_at::date = g::date)::integer,
    (select count(*) from public.submissions s where s.submitted_at::date = g::date)::integer
  from generate_series((current_date - (days - 1))::timestamp, current_date::timestamp, interval '1 day') g
  where public.is_super_admin()
  order by g;
$$;

revoke all on function public.admin_user_stats() from public, anon;
revoke all on function public.admin_form_stats() from public, anon;
revoke all on function public.admin_daily_growth(integer) from public, anon;
grant execute on function public.admin_user_stats() to authenticated;
grant execute on function public.admin_form_stats() to authenticated;
grant execute on function public.admin_daily_growth(integer) to authenticated;
