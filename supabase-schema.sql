-- ═══════════════════════════════════════════════════════
-- SayItWell — Supabase Database Setup
-- ═══════════════════════════════════════════════════════
-- Run this entire file in:
--   Supabase Dashboard → SQL Editor → New Query → Run
-- ═══════════════════════════════════════════════════════

-- 1. PROFILES TABLE
-- Stores public user data (linked to Supabase Auth users)
create table if not exists public.profiles (
  id          uuid references auth.users(id) on delete cascade primary key,
  username    text unique not null,
  avatar      text default '🧑',
  streak      int  default 0,
  practiced   int[] default '{}',
  quiz_scores int[] default '{}',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- 2. Enable Row Level Security (RLS)
-- This ensures users can only read/edit their own data
alter table public.profiles enable row level security;

-- Policy: users can read their own profile
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

-- Policy: users can update their own profile
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Policy: users can insert their own profile
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Policy: anyone can view the leaderboard (all profiles)
create policy "Anyone can view leaderboard"
  on public.profiles for select
  using (true);

-- 3. AUTO-CREATE PROFILE ON SIGNUP
-- When a new user signs up via Supabase Auth, automatically
-- create a matching row in the profiles table
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, avatar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'avatar', '🧑')
  );
  return new;
end;
$$ language plpgsql security definer;

-- Attach the trigger to auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 4. AUTO-UPDATE updated_at TIMESTAMP
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_updated_at();

-- ═══════════════════════════════════════════════════════
-- DONE! Your database is ready.
-- Now go to: Supabase → Authentication → Providers
-- and enable "Email" provider (already on by default).
-- Optionally enable "Google" for Google login.
-- ═══════════════════════════════════════════════════════
