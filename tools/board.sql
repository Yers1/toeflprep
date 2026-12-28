-- Leaderboard table. Run once in Supabase: SQL Editor, paste, Run. Only /api/board reads and writes it.
-- done: moments of finished work in the last 7 days, milliseconds. up: score growth in 24 hours and in 7 days.
create table if not exists public.board (
  id uuid primary key,
  name text not null check (char_length(name) between 2 and 20),
  done jsonb not null default '[]',
  up jsonb not null default '[0,0]',
  skin text not null default 'mint',
  last_at timestamptz
);
create index if not exists board_last on public.board (last_at desc);
alter table public.board enable row level security;
