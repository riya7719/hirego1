-- KaamJawal MVP schema. Safe to re-run.

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  role text not null check (role in ('worker','employer')),
  name text not null,
  phone text not null,
  village text,
  -- worker fields
  age int,
  gender text,
  education text,
  experience text,
  job_types text[] default '{}',
  work_type text,            -- full-time / part-time / daily
  about text,
  -- employer fields
  company text,
  business_type text,
  created_at timestamptz default now()
);

create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  employer_id uuid not null references profiles on delete cascade,
  title text not null,
  category text,
  openings int default 1,
  pay int not null,
  pay_period text default 'month',   -- day / month
  shift text,
  work_type text,
  village text not null,
  address text,
  benefits text[] default '{}',
  women_safe boolean default false,
  description text,
  active boolean default true,
  created_at timestamptz default now()
);

create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs on delete cascade,
  worker_id uuid not null references profiles on delete cascade,
  status text default 'applied' check (status in ('applied','shortlisted','rejected')),
  created_at timestamptz default now(),
  unique (job_id, worker_id)
);

alter table profiles enable row level security;
alter table jobs enable row level security;
alter table applications enable row level security;

-- helper avoids RLS recursion between profiles <-> applications <-> jobs
create or replace function employer_can_see(worker uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from applications a join jobs j on j.id = a.job_id
                 where a.worker_id = worker and j.employer_id = auth.uid());
$$;

drop policy if exists p_sel on profiles;
drop policy if exists p_ins on profiles;
drop policy if exists p_upd on profiles;
-- employers are public; a worker is visible to self and to employers they applied to
create policy p_sel on profiles for select using (id = auth.uid() or role = 'employer' or employer_can_see(id));
create policy p_ins on profiles for insert with check (id = auth.uid());
create policy p_upd on profiles for update using (id = auth.uid());

drop policy if exists j_sel on jobs;
drop policy if exists j_all on jobs;
create policy j_sel on jobs for select using (active or employer_id = auth.uid());
create policy j_all on jobs for all using (employer_id = auth.uid()) with check (employer_id = auth.uid());

drop policy if exists a_sel on applications;
drop policy if exists a_ins on applications;
drop policy if exists a_upd on applications;
create policy a_sel on applications for select using (
  worker_id = auth.uid() or exists (select 1 from jobs j where j.id = job_id and j.employer_id = auth.uid()));
create policy a_ins on applications for insert with check (worker_id = auth.uid());
create policy a_upd on applications for update using (
  exists (select 1 from jobs j where j.id = job_id and j.employer_id = auth.uid()));

-- some Supabase projects auto-grant everything, some nothing: reset, then grant only what's needed (RLS above still restricts rows)
revoke all on profiles, jobs, applications from anon, authenticated;
grant select on profiles, jobs, applications to anon;
grant select, insert, update, delete on profiles, jobs, applications to authenticated;
grant execute on function employer_can_see(uuid) to anon, authenticated;

-- ===== Admin panel: verification + bans =====
alter table profiles add column if not exists verified boolean not null default false;
alter table profiles add column if not exists banned boolean not null default false;
create table if not exists admins (id uuid primary key references auth.users on delete cascade);
alter table admins enable row level security;  -- no policies: only SQL editor / service key can add admins
revoke all on admins from anon, authenticated;

create or replace function is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from admins where id = auth.uid());
$$;
create or replace function employer_ok(e uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from profiles where id = e and verified and not banned);
$$;
create or replace function is_banned(u uuid) returns boolean
language sql security definer set search_path = public stable as $$
  select coalesce((select banned from profiles where id = u), false);
$$;
grant execute on function is_admin(), employer_ok(uuid), is_banned(uuid) to anon, authenticated;

-- users can't set verified/banned on themselves; only admins (or SQL editor / service key) can
create or replace function protect_profile_flags() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated') and not is_admin() then
    if tg_op = 'INSERT' then new.verified := false; new.banned := false;
    else new.verified := old.verified; new.banned := old.banned; end if;
  end if;
  return new;
end $$;
drop trigger if exists protect_profile_flags on profiles;
create trigger protect_profile_flags before insert or update on profiles
  for each row execute function protect_profile_flags();

drop policy if exists p_sel on profiles;
create policy p_sel on profiles for select using (id = auth.uid() or role = 'employer' or employer_can_see(id) or is_admin());
drop policy if exists p_admin on profiles;
create policy p_admin on profiles for update using (is_admin());

-- workers only see jobs of verified, non-banned employers
drop policy if exists j_sel on jobs;
create policy j_sel on jobs for select using ((active and employer_ok(employer_id)) or employer_id = auth.uid() or is_admin());
drop policy if exists j_all on jobs;
create policy j_all on jobs for all using (employer_id = auth.uid()) with check (employer_id = auth.uid() and not is_banned(auth.uid()));
drop policy if exists j_admin on jobs;
create policy j_admin on jobs for all using (is_admin()) with check (is_admin());

drop policy if exists a_sel on applications;
create policy a_sel on applications for select using (
  worker_id = auth.uid() or is_admin() or exists (select 1 from jobs j where j.id = job_id and j.employer_id = auth.uid()));
drop policy if exists a_ins on applications;
create policy a_ins on applications for insert with check (worker_id = auth.uid() and status = 'applied' and not is_banned(auth.uid()));
grant select, insert, delete on admins to service_role;
grant all on profiles, jobs, applications to service_role;

-- ===== Distance: job pin =====
alter table jobs add column if not exists lat double precision;
alter table jobs add column if not exists lng double precision;

-- ===== Google login =====
-- Email confirmation is OFF, so password accounts may only use the app's own <mobile>@kaamjawal.app addresses.
-- Otherwise someone could register your Gmail with their password and share your account once you use Google.
create or replace function block_unverified_emails() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.raw_app_meta_data->>'provider' = 'email' and coalesce(new.encrypted_password, '') <> ''
     and coalesce(new.email, '') !~ '^[6-9][0-9]{9}@kaamjawal[.]app$' then
    raise exception 'Password accounts must use a mobile number';
  end if;
  return new;
end $$;
drop trigger if exists block_unverified_emails on auth.users;
create trigger block_unverified_emails before insert or update of email, encrypted_password on auth.users
  for each row execute function block_unverified_emails();
