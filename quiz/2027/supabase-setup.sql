-- ============================================================================
-- NYE 2027 Music Quiz — Supabase Setup Script
-- Paste this entire script into Supabase → SQL Editor → New Query → Run.
-- ============================================================================

-- 1. Tables
create table if not exists public.quiz_state (
  id text primary key,
  phase text not null default 'lobby',
  question_index integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.quiz_teams (
  id text primary key,
  name text not null,
  emoji text not null default '🎵',
  color text not null default '#f5d07a',
  joined boolean not null default false,
  score integer not null default 0,
  sort_order integer not null default 0
);

-- Kept separate so secret team invite tokens are NEVER readable by anonymous players
create table if not exists public.quiz_team_secrets (
  team_id text primary key references public.quiz_teams(id) on delete cascade,
  token text not null
);

create table if not exists public.quiz_answers (
  question_id text not null,
  team_id text not null references public.quiz_teams(id) on delete cascade,
  answer jsonb not null,
  awarded_points integer,
  submitted_at timestamptz not null default now(),
  primary key (question_id, team_id)
);

-- 2. Seed initial state & sample teams (safe to re-run)
insert into public.quiz_state (id, phase, question_index)
values ('nye2027', 'lobby', 0)
on conflict (id) do nothing;

insert into public.quiz_teams (id, name, emoji, color, sort_order) values
  ('sparklers', 'The Sparklers',   '✨', '#f5d07a', 1),
  ('midnight',  'Midnight Groove', '🥂', '#38bdf8', 2),
  ('confetti',  'Confetti Crew',   '🎉', '#f472b6', 3),
  ('vinyl',     'Vinyl Legends',   '🎵', '#34d399', 4)
on conflict (id) do nothing;

insert into public.quiz_team_secrets (team_id, token) values
  ('sparklers', 'spk-2027'),
  ('midnight',  'mid-2027'),
  ('confetti',  'cnf-2027'),
  ('vinyl',     'vnl-2027')
on conflict (team_id) do nothing;

-- 3. Table Grants & Row Level Security (RLS)
grant usage on schema public to anon, authenticated;
grant select on public.quiz_state, public.quiz_teams, public.quiz_answers to anon, authenticated;
grant select, insert, update, delete on public.quiz_state, public.quiz_teams, public.quiz_team_secrets, public.quiz_answers to authenticated;

alter table public.quiz_state enable row level security;
alter table public.quiz_teams enable row level security;
alter table public.quiz_team_secrets enable row level security;
alter table public.quiz_answers enable row level security;

-- quiz_state: everyone can read, only authenticated Host can write
drop policy if exists "quiz_state_select_all" on public.quiz_state;
create policy "quiz_state_select_all" on public.quiz_state
  for select to anon, authenticated using (true);

drop policy if exists "quiz_state_host_write" on public.quiz_state;
create policy "quiz_state_host_write" on public.quiz_state
  for all to authenticated using (true) with check (true);

-- quiz_teams: everyone can read, only authenticated Host can write directly
drop policy if exists "quiz_teams_select_all" on public.quiz_teams;
create policy "quiz_teams_select_all" on public.quiz_teams
  for select to anon, authenticated using (true);

drop policy if exists "quiz_teams_host_write" on public.quiz_teams;
create policy "quiz_teams_host_write" on public.quiz_teams
  for all to authenticated using (true) with check (true);

-- quiz_team_secrets: ONLY authenticated Host can read/write team tokens
drop policy if exists "quiz_team_secrets_host_only" on public.quiz_team_secrets;
create policy "quiz_team_secrets_host_only" on public.quiz_team_secrets
  for all to authenticated using (true) with check (true);

-- quiz_answers: readable for live TV/team status, direct writes only by Host
-- (Teams submit via the token-verified submit_team_answer RPC below)
drop policy if exists "quiz_answers_select_all" on public.quiz_answers;
create policy "quiz_answers_select_all" on public.quiz_answers
  for select to anon, authenticated using (true);

drop policy if exists "quiz_answers_host_write" on public.quiz_answers;
create policy "quiz_answers_host_write" on public.quiz_answers
  for all to authenticated using (true) with check (true);

-- 4. Token-verified RPC functions for Teams (no login required for family members)
create or replace function public.join_team(p_team_id text, p_token text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid boolean;
begin
  select exists (
    select 1 from public.quiz_team_secrets
    where team_id = p_team_id and lower(token) = lower(p_token)
  ) into v_valid;

  if not v_valid then
    return false;
  end if;

  update public.quiz_teams
  set joined = true
  where id = p_team_id;

  return true;
end;
$$;

create or replace function public.submit_team_answer(
  p_team_id text,
  p_token text,
  p_question_id text,
  p_answer jsonb
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_valid boolean;
begin
  select exists (
    select 1 from public.quiz_team_secrets
    where team_id = p_team_id and lower(token) = lower(p_token)
  ) into v_valid;

  if not v_valid then
    return false;
  end if;

  insert into public.quiz_answers (question_id, team_id, answer, submitted_at)
  values (p_question_id, p_team_id, p_answer, now())
  on conflict (question_id, team_id)
  do update set answer = excluded.answer, submitted_at = now();

  return true;
end;
$$;

grant execute on function public.join_team(text, text) to anon, authenticated;
grant execute on function public.submit_team_answer(text, text, text, jsonb) to anon, authenticated;

-- 5. Enable Realtime updates for live TV & phone sync
do $$
begin
  alter publication supabase_realtime add table public.quiz_state;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.quiz_teams;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.quiz_answers;
exception when duplicate_object then null;
end $$;

-- 6. Private Storage Bucket for Spotify Audio Snippets (Host-only access)
insert into storage.buckets (id, name, public)
values ('quiz-audio', 'quiz-audio', false)
on conflict (id) do nothing;

drop policy if exists "quiz_audio_host_only" on storage.objects;
create policy "quiz_audio_host_only" on storage.objects
  for all to authenticated
  using (bucket_id = 'quiz-audio')
  with check (bucket_id = 'quiz-audio');
