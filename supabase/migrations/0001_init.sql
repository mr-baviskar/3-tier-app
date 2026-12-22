-- AWS Three-Tier Console — initial schema.
--
-- Run this in the Supabase SQL editor (or via `supabase db push`) before
-- setting the SUPABASE_* environment variables.
--
-- The API writes with the service-role key, which bypasses RLS. These policies
-- govern any direct client access (e.g. the browser reading its own profile):
-- a signed-in user can only ever see and modify their own rows.

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles: insert own" on public.profiles;
create policy "profiles: insert own"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- AWS connections: one read-only cross-account connection per user.
-- No long-lived secrets are stored — only the role ARN, the per-user
-- External ID, the region and a status flag.
-- ---------------------------------------------------------------------------
create table if not exists public.aws_connections (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null unique references auth.users (id) on delete cascade,
  role_arn          text not null,
  external_id       text not null,
  region            text not null,
  status            text not null default 'connected'
                    check (status in ('connected', 'invalid', 'expired', 'disconnected')),
  account_id        text,
  assumed_role_arn  text,
  created_at        timestamptz not null default now(),
  last_checked_at   timestamptz,
  updated_at        timestamptz not null default now()
);

alter table public.aws_connections enable row level security;

drop policy if exists "aws_connections: read own" on public.aws_connections;
create policy "aws_connections: read own"
  on public.aws_connections for select
  using (auth.uid() = user_id);

drop policy if exists "aws_connections: insert own" on public.aws_connections;
create policy "aws_connections: insert own"
  on public.aws_connections for insert
  with check (auth.uid() = user_id);

drop policy if exists "aws_connections: update own" on public.aws_connections;
create policy "aws_connections: update own"
  on public.aws_connections for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "aws_connections: delete own" on public.aws_connections;
create policy "aws_connections: delete own"
  on public.aws_connections for delete
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Keep profiles in sync with new sign-ups, and auto-touch updated_at.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

drop trigger if exists set_aws_connections_updated_at on public.aws_connections;
create trigger set_aws_connections_updated_at
  before update on public.aws_connections
  for each row execute function public.touch_updated_at();
