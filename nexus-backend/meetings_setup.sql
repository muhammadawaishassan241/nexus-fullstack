-- Run this in Supabase's SQL Editor (SQL Editor -> New Query -> paste -> Run)
-- This adds a "meetings" table on top of the existing "users" table.

create table if not exists meetings (
  id uuid primary key default gen_random_uuid(),

  -- who requested the meeting, and who it's with
  requester_id uuid not null references users(id) on delete cascade,
  recipient_id uuid not null references users(id) on delete cascade,

  title text not null,
  description text default '',

  -- stored as full timestamps so we can compare overlaps precisely
  start_time timestamptz not null,
  end_time timestamptz not null,

  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected', 'cancelled')),

  created_at timestamptz default now(),
  updated_at timestamptz default now(),

  -- a meeting must end after it starts
  constraint valid_time_range check (end_time > start_time)
);

create index if not exists idx_meetings_requester on meetings(requester_id);
create index if not exists idx_meetings_recipient on meetings(recipient_id);
create index if not exists idx_meetings_time on meetings(start_time, end_time);
