-- Run this in Supabase's SQL Editor (left sidebar -> SQL Editor -> New Query)

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password text not null,
  role text not null check (role in ('investor', 'entrepreneur')),
  bio text default '',
  startup_name text default '',
  startup_history text default '',
  investment_history text default '',
  investment_preferences text[] default '{}',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Speeds up login lookups by email
create index if not exists idx_users_email on users(email);
