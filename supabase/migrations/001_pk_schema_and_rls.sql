-- ============================================================================
-- PunPou JLPT N3 — PK (1vs1 Online Battle) Schema, RLS Policies & RPC Functions
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Players profile (1-to-1 with Supabase auth.users, works with Anonymous Auth)
create table if not exists public.players (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 28),
  avatar_color text not null default '#4f46e5',
  wins int not null default 0,
  losses int not null default 0,
  draws int not null default 0,
  matches_played int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private server-side answer keys (NO client RLS policies -> inaccessible directly)
create table if not exists public.pk_question_keys (
  question_id text primary key,
  question_type text not null check (question_type in ('multiple-choice', 'sentence-ordering')),
  correct_answer jsonb not null,
  created_at timestamptz not null default now()
);

-- 3. Matchmaking queue
create table if not exists public.matchmaking_queue (
  player_id uuid primary key references public.players(id) on delete cascade,
  status text not null default 'waiting' check (status in ('waiting', 'matched')),
  match_id uuid null,
  last_heartbeat_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 4. Matches
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('quick', 'private')),
  room_code text unique null,
  host_id uuid not null references public.players(id),
  status text not null default 'lobby' check (status in ('lobby', 'countdown', 'active', 'finished', 'cancelled')),
  question_count int not null default 50 check (question_count in (20, 25, 30, 35, 40, 45, 50)),
  question_time_limit_sec int not null default 20,
  current_question_index int not null default 0,
  question_phase text not null default 'answering' check (question_phase in ('answering', 'revealed')),
  countdown_ends_at timestamptz null,
  question_started_at timestamptz null,
  question_deadline_at timestamptz null,
  question_revealed_at timestamptz null,
  started_at timestamptz null,
  finished_at timestamptz null,
  finish_reason text null check (finish_reason in ('completed', 'forfeit', 'cancelled')),
  winner_id uuid null references public.players(id),
  created_at timestamptz not null default now()
);

create index if not exists idx_matches_room_code on public.matches (room_code) where room_code is not null;
create index if not exists idx_matches_status on public.matches (status);

-- 5. Match participants (max 2 seats per match enforced via check + unique constraint)
create table if not exists public.match_players (
  match_id uuid not null references public.matches(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete cascade,
  seat smallint not null check (seat in (1, 2)),
  is_ready boolean not null default false,
  score int not null default 0,
  correct_count int not null default 0,
  wrong_count int not null default 0,
  timeout_count int not null default 0,
  current_streak int not null default 0,
  best_streak int not null default 0,
  total_response_ms bigint not null default 0,
  answered_count int not null default 0,
  last_seen_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  primary key (match_id, player_id),
  unique (match_id, seat)
);

create index if not exists idx_match_players_player on public.match_players (player_id);

-- 6. Match questions snapshot (exactly 50 distinct questions per match)
create table if not exists public.match_questions (
  match_id uuid not null references public.matches(id) on delete cascade,
  question_index int not null check (question_index >= 0 and question_index < 50),
  question_id text not null references public.pk_question_keys(question_id),
  question_type text not null,
  revealed_answer jsonb null,
  primary key (match_id, question_index),
  unique (match_id, question_id)
);

-- 7. Match answers (immutable once submitted)
create table if not exists public.match_answers (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  question_index int not null,
  player_id uuid not null references public.players(id) on delete cascade,
  submitted_answer jsonb null,
  is_correct boolean not null default false,
  is_timeout boolean not null default false,
  response_ms int not null default 0,
  answered_at timestamptz not null default now(),
  unique (match_id, question_index, player_id)
);

create index if not exists idx_match_answers_match_q on public.match_answers (match_id, question_index);

-- ============================================================================
-- Enable Row Level Security (RLS)
-- ============================================================================
alter table public.players enable row level security;
alter table public.pk_question_keys enable row level security;
alter table public.matchmaking_queue enable row level security;
alter table public.matches enable row level security;
alter table public.match_players enable row level security;
alter table public.match_questions enable row level security;
alter table public.match_answers enable row level security;

-- Helper to check match membership without recursive RLS issues
create or replace function public.is_match_participant(p_match_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.match_players mp
    where mp.match_id = p_match_id
      and mp.player_id = p_user_id
  );
$$;

-- Players policies
drop policy if exists "players_select_authenticated" on public.players;
create policy "players_select_authenticated"
  on public.players for select
  to authenticated
  using (true);

drop policy if exists "players_insert_own" on public.players;
create policy "players_insert_own"
  on public.players for insert
  to authenticated
  with check (id = auth.uid());

drop policy if exists "players_update_own" on public.players;
create policy "players_update_own"
  on public.players for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- pk_question_keys: intentionally NO policies (only SECURITY DEFINER RPCs may read)

-- matchmaking_queue: players can only view their own queue row
drop policy if exists "queue_select_own" on public.matchmaking_queue;
create policy "queue_select_own"
  on public.matchmaking_queue for select
  to authenticated
  using (player_id = auth.uid());

-- matches: only participants of that match can view it
drop policy if exists "matches_select_participant" on public.matches;
create policy "matches_select_participant"
  on public.matches for select
  to authenticated
  using (public.is_match_participant(id, auth.uid()));

-- match_players: participants can view players in their matches
drop policy if exists "match_players_select_participant" on public.match_players;
create policy "match_players_select_participant"
  on public.match_players for select
  to authenticated
  using (public.is_match_participant(match_id, auth.uid()));

-- match_questions: participants can read question IDs; revealed_answer stays NULL until server reveals
drop policy if exists "match_questions_select_participant" on public.match_questions;
create policy "match_questions_select_participant"
  on public.match_questions for select
  to authenticated
  using (public.is_match_participant(match_id, auth.uid()));

-- match_answers: players see their own answers immediately, and opponent answers ONLY after reveal or match finish
drop policy if exists "match_answers_select_scoped" on public.match_answers;
create policy "match_answers_select_scoped"
  on public.match_answers for select
  to authenticated
  using (
    public.is_match_participant(match_id, auth.uid())
    and (
      player_id = auth.uid()
      or exists (
        select 1
        from public.matches m
        where m.id = match_answers.match_id
          and (
            m.status = 'finished'
            or match_answers.question_index < m.current_question_index
            or (
              match_answers.question_index = m.current_question_index
              and m.question_phase = 'revealed'
            )
          )
      )
    )
  );

-- ============================================================================
-- Helper & Server-Authoritative RPC Functions
-- ============================================================================

-- Server clock sync
create or replace function public.pk_get_server_time()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  select now();
$$;

-- Ensure / update player profile
create or replace function public.pk_upsert_player(
  p_display_name text,
  p_avatar_color text default '#4f46e5'
)
returns public.players
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_name text := left(trim(coalesce(p_display_name, '')), 28);
  v_row public.players;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if char_length(v_clean_name) = 0 then
    v_clean_name := 'Người chơi ' || upper(substr(replace(v_uid::text, '-', ''), 1, 4));
  end if;

  insert into public.players (id, display_name, avatar_color, updated_at)
  values (v_uid, v_clean_name, coalesce(nullif(trim(p_avatar_color), ''), '#4f46e5'), now())
  on conflict (id) do update
    set display_name = excluded.display_name,
        avatar_color = excluded.avatar_color,
        updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

-- Generate readable room code without ambiguous characters (0,O,1,I,L)
create or replace function public.pk_generate_room_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chars constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  i int;
begin
  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;
    exit when not exists (
      select 1 from public.matches where room_code = v_code and status in ('lobby', 'countdown', 'active')
    );
  end loop;
  return v_code;
end;
$$;

-- Internal: Check if player already has an open match
create or replace function public.pk_get_active_match()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select m.* into v_match
  from public.matches m
  join public.match_players mp on mp.match_id = m.id
  where mp.player_id = v_uid
    and m.status in ('lobby', 'countdown', 'active')
  order by m.created_at desc
  limit 1;

  if v_match.id is null then
    return jsonb_build_object('match', null, 'server_now', now());
  end if;

  return jsonb_build_object('match', to_jsonb(v_match), 'server_now', now());
end;
$$;

-- Internal: Generate v_match.question_count non-repeating random questions into match_questions
create or replace function public.pk_populate_match_questions(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches;
  v_target_count int;
  v_total int;
  v_mc_count int;
  v_so_count int;
  v_take_so int;
  v_take_mc int;
begin
  if exists (select 1 from public.match_questions where match_id = p_match_id) then
    return;
  end if;

  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  v_target_count := coalesce(v_match.question_count, 50);

  select count(*) into v_total from public.pk_question_keys;
  if v_total < v_target_count then
    raise exception 'INSUFFICIENT_QUESTION_BANK: Cần tối thiểu % câu hỏi hợp lệ để tạo trận PK (hiện có %).', v_target_count, v_total;
  end if;

  select count(*) into v_mc_count from public.pk_question_keys where question_type = 'multiple-choice';
  select count(*) into v_so_count from public.pk_question_keys where question_type = 'sentence-ordering';

  -- Balanced JLPT-style mix (~70% 文の文法1, ~30% 文の文法2), adapting if one pool is smaller
  v_take_so := least(round(v_target_count * 0.3)::int, v_so_count);
  v_take_mc := least(v_target_count - v_take_so, v_mc_count);
  if v_take_mc + v_take_so < v_target_count then
    v_take_so := least(v_target_count - v_take_mc, v_so_count);
  end if;

  with sampled_mc as (
    select question_id, question_type
    from public.pk_question_keys
    where question_type = 'multiple-choice'
    order by random()
    limit v_take_mc
  ),
  sampled_so as (
    select question_id, question_type
    from public.pk_question_keys
    where question_type = 'sentence-ordering'
    order by random()
    limit v_take_so
  ),
  combined as (
    select question_id, question_type from sampled_mc
    union all
    select question_id, question_type from sampled_so
  ),
  numbered as (
    select
      question_id,
      question_type,
      (row_number() over (order by random()) - 1)::int as q_idx
    from combined
  )
  insert into public.match_questions (match_id, question_index, question_id, question_type)
  select p_match_id, q_idx, question_id, question_type
  from numbered;
end;
$$;

-- Internal: finalize match stats when match completes or forfeits
create or replace function public.pk_finalize_match(
  p_match_id uuid,
  p_reason text,
  p_forced_winner_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_match public.matches;
  v_p1 public.match_players;
  v_p2 public.match_players;
  v_winner uuid := null;
begin
  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null or v_match.status in ('finished', 'cancelled') then
    return;
  end if;

  select * into v_p1 from public.match_players where match_id = p_match_id and seat = 1;
  select * into v_p2 from public.match_players where match_id = p_match_id and seat = 2;

  if p_forced_winner_id is not null then
    v_winner := p_forced_winner_id;
  elsif v_p1.score > v_p2.score then
    v_winner := v_p1.player_id;
  elsif v_p2.score > v_p1.score then
    v_winner := v_p2.player_id;
  else
    v_winner := null; -- draw
  end if;

  -- Reveal any remaining answers for post-match review
  update public.match_questions mq
  set revealed_answer = pk.correct_answer
  from public.pk_question_keys pk
  where mq.match_id = p_match_id
    and mq.question_id = pk.question_id
    and mq.revealed_answer is null;

  update public.matches
  set status = 'finished',
      question_phase = 'revealed',
      finished_at = now(),
      finish_reason = p_reason,
      winner_id = v_winner
  where id = p_match_id;

  -- Update player career stats
  if v_p1.player_id is not null and v_p2.player_id is not null then
    update public.players
    set matches_played = matches_played + 1,
        wins = wins + case when v_winner = id then 1 else 0 end,
        losses = losses + case when v_winner is not null and v_winner <> id then 1 else 0 end,
        draws = draws + case when v_winner is null then 1 else 0 end,
        updated_at = now()
    where id in (v_p1.player_id, v_p2.player_id);
  end if;
end;
$$;

-- Join Quick Matchmaking Queue (with FOR UPDATE SKIP LOCKED race protection)
create or replace function public.pk_join_matchmaking()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing_match_id uuid;
  v_opponent public.matchmaking_queue;
  v_new_match_id uuid;
  v_total_q int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  -- Ensure player profile exists
  if not exists (select 1 from public.players where id = v_uid) then
    perform public.pk_upsert_player(null, '#4f46e5');
  end if;

  -- Verify sufficient question bank before matchmaking
  select count(*) into v_total_q from public.pk_question_keys;
  if v_total_q < 50 then
    raise exception 'INSUFFICIENT_QUESTION_BANK';
  end if;

  -- Prevent joining multiple concurrent matches
  select m.id into v_existing_match_id
  from public.matches m
  join public.match_players mp on mp.match_id = m.id
  where mp.player_id = v_uid
    and m.status in ('lobby', 'countdown', 'active')
  limit 1;

  if v_existing_match_id is not null then
    return jsonb_build_object(
      'status', 'existing_match',
      'match_id', v_existing_match_id,
      'server_now', now()
    );
  end if;

  -- Remove stale waiting entries (> 25s without heartbeat)
  delete from public.matchmaking_queue
  where status = 'waiting'
    and last_heartbeat_at < now() - interval '25 seconds';

  -- Atomically claim an available opponent (never self-match)
  select * into v_opponent
  from public.matchmaking_queue
  where player_id <> v_uid
    and status = 'waiting'
  order by created_at asc
  for update skip locked
  limit 1;

  if v_opponent.player_id is not null then
    insert into public.matches (mode, host_id, status)
    values ('quick', v_opponent.player_id, 'lobby')
    returning id into v_new_match_id;

    insert into public.match_players (match_id, player_id, seat)
    values
      (v_new_match_id, v_opponent.player_id, 1),
      (v_new_match_id, v_uid, 2);

    update public.matchmaking_queue
    set status = 'matched',
        match_id = v_new_match_id,
        last_heartbeat_at = now()
    where player_id = v_opponent.player_id;

    insert into public.matchmaking_queue (player_id, status, match_id, last_heartbeat_at)
    values (v_uid, 'matched', v_new_match_id, now())
    on conflict (player_id) do update
      set status = 'matched',
          match_id = v_new_match_id,
          last_heartbeat_at = now();

    return jsonb_build_object(
      'status', 'matched',
      'match_id', v_new_match_id,
      'server_now', now()
    );
  end if;

  -- Otherwise enqueue caller
  insert into public.matchmaking_queue (player_id, status, match_id, last_heartbeat_at, created_at)
  values (v_uid, 'waiting', null, now(), now())
  on conflict (player_id) do update
    set status = 'waiting',
        match_id = null,
        last_heartbeat_at = now(),
        created_at = now();

  return jsonb_build_object(
    'status', 'waiting',
    'match_id', null,
    'server_now', now()
  );
end;
$$;

create or replace function public.pk_heartbeat_queue()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  update public.matchmaking_queue
  set last_heartbeat_at = now()
  where player_id = v_uid and status = 'waiting';
end;
$$;

create or replace function public.pk_leave_matchmaking()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then return; end if;
  delete from public.matchmaking_queue where player_id = v_uid;
end;
$$;

-- Create Private Room (host configures 20..50 questions, default 50)
create or replace function public.pk_create_room(p_question_count int default 50)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing_match_id uuid;
  v_room_code text;
  v_match_id uuid;
  v_total_q int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if p_question_count not in (20, 25, 30, 35, 40, 45, 50) then
    raise exception 'INVALID_QUESTION_COUNT';
  end if;

  if not exists (select 1 from public.players where id = v_uid) then
    perform public.pk_upsert_player(null, '#4f46e5');
  end if;

  select count(*) into v_total_q from public.pk_question_keys;
  if v_total_q < p_question_count then
    raise exception 'INSUFFICIENT_QUESTION_BANK';
  end if;

  select m.id into v_existing_match_id
  from public.matches m
  join public.match_players mp on mp.match_id = m.id
  where mp.player_id = v_uid
    and m.status in ('lobby', 'countdown', 'active')
  limit 1;

  if v_existing_match_id is not null then
    raise exception 'ALREADY_IN_MATCH';
  end if;

  delete from public.matchmaking_queue where player_id = v_uid;

  v_room_code := public.pk_generate_room_code();

  insert into public.matches (mode, room_code, host_id, status, question_count)
  values ('private', v_room_code, v_uid, 'lobby', p_question_count)
  returning id into v_match_id;

  insert into public.match_players (match_id, player_id, seat)
  values (v_match_id, v_uid, 1);

  return jsonb_build_object(
    'match_id', v_match_id,
    'room_code', v_room_code,
    'question_count', p_question_count,
    'server_now', now()
  );
end;
$$;

-- Allow private room host to adjust question_count in lobby before countdown begins
create or replace function public.pk_update_room_question_count(
  p_match_id uuid,
  p_question_count int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_total_q int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if p_question_count not in (20, 25, 30, 35, 40, 45, 50) then
    raise exception 'INVALID_QUESTION_COUNT';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  if v_match.host_id <> v_uid then
    raise exception 'NOT_ROOM_HOST';
  end if;

  if v_match.mode <> 'private' or v_match.status <> 'lobby' then
    raise exception 'MATCH_ALREADY_STARTED';
  end if;

  select count(*) into v_total_q from public.pk_question_keys;
  if v_total_q < p_question_count then
    raise exception 'INSUFFICIENT_QUESTION_BANK';
  end if;

  update public.matches
  set question_count = p_question_count
  where id = p_match_id;

  update public.match_players
  set is_ready = false,
      last_seen_at = now()
  where match_id = p_match_id;

  return jsonb_build_object(
    'question_count', p_question_count,
    'server_now', now()
  );
end;
$$;

-- Join Private Room by room code
create or replace function public.pk_join_room(p_room_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(trim(coalesce(p_room_code, '')));
  v_match public.matches;
  v_player_count int;
  v_other_match_id uuid;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  if not exists (select 1 from public.players where id = v_uid) then
    perform public.pk_upsert_player(null, '#4f46e5');
  end if;

  select * into v_match
  from public.matches
  where room_code = v_code
  order by created_at desc
  limit 1
  for update;

  if v_match.id is null then
    raise exception 'ROOM_NOT_FOUND';
  end if;

  -- Allow reconnect if caller is already in this match
  if exists (select 1 from public.match_players where match_id = v_match.id and player_id = v_uid) then
    return jsonb_build_object('match_id', v_match.id, 'server_now', now());
  end if;

  if v_match.status <> 'lobby' then
    raise exception 'MATCH_ALREADY_STARTED';
  end if;

  -- Prevent joining if already in another active match
  select m.id into v_other_match_id
  from public.matches m
  join public.match_players mp on mp.match_id = m.id
  where mp.player_id = v_uid
    and m.id <> v_match.id
    and m.status in ('lobby', 'countdown', 'active')
  limit 1;

  if v_other_match_id is not null then
    raise exception 'ALREADY_IN_MATCH';
  end if;

  select count(*) into v_player_count
  from public.match_players
  where match_id = v_match.id;

  if v_player_count >= 2 then
    raise exception 'ROOM_FULL';
  end if;

  delete from public.matchmaking_queue where player_id = v_uid;

  insert into public.match_players (match_id, player_id, seat)
  values (v_match.id, v_uid, 2);

  return jsonb_build_object('match_id', v_match.id, 'server_now', now());
end;
$$;

-- Toggle Ready in Lobby; starts 3-2-1 countdown & snapshots 50 questions when both ready
create or replace function public.pk_set_ready(p_match_id uuid, p_ready boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_total_players int;
  v_ready_players int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  if v_match.status <> 'lobby' then
    return jsonb_build_object('status', v_match.status, 'server_now', now());
  end if;

  update public.match_players
  set is_ready = p_ready,
      last_seen_at = now()
  where match_id = p_match_id and player_id = v_uid;

  select count(*), count(*) filter (where is_ready)
  into v_total_players, v_ready_players
  from public.match_players
  where match_id = p_match_id;

  if v_total_players = 2 and v_ready_players = 2 then
    perform public.pk_populate_match_questions(p_match_id);

    update public.matches
    set status = 'countdown',
        countdown_ends_at = now() + interval '3500 milliseconds'
    where id = p_match_id;

    return jsonb_build_object('status', 'countdown', 'server_now', now());
  end if;

  return jsonb_build_object('status', 'lobby', 'server_now', now());
end;
$$;

-- Transition from countdown -> active (idempotent)
create or replace function public.pk_begin_active_play(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  if not public.is_match_participant(p_match_id, v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  if v_match.status = 'countdown' and now() >= v_match.countdown_ends_at then
    update public.matches
    set status = 'active',
        started_at = now(),
        current_question_index = 0,
        question_phase = 'answering',
        question_started_at = now(),
        question_deadline_at = now() + make_interval(secs => v_match.question_time_limit_sec),
        question_revealed_at = null
    where id = p_match_id;
  end if;

  return jsonb_build_object('server_now', now());
end;
$$;

-- Leave lobby before match starts
create or replace function public.pk_leave_lobby(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
begin
  if v_uid is null then return; end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null or v_match.status <> 'lobby' then
    return;
  end if;

  if not public.is_match_participant(p_match_id, v_uid) then
    return;
  end if;

  delete from public.matchmaking_queue where match_id = p_match_id;

  if v_match.host_id = v_uid or v_match.mode = 'quick' then
    update public.matches
    set status = 'cancelled',
        finish_reason = 'cancelled',
        finished_at = now()
    where id = p_match_id;
  else
    delete from public.match_players
    where match_id = p_match_id and player_id = v_uid;

    update public.match_players
    set is_ready = false
    where match_id = p_match_id;
  end if;
end;
$$;

-- Submit answer for current question (authoritative server scoring, anti-cheat)
create or replace function public.pk_submit_answer(
  p_match_id uuid,
  p_question_index int,
  p_answer jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_mq public.match_questions;
  v_key public.pk_question_keys;
  v_is_correct boolean := false;
  v_response_ms int;
  v_ans_count int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  if not public.is_match_participant(p_match_id, v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  if v_match.status <> 'active' then
    raise exception 'MATCH_NOT_ACTIVE';
  end if;

  if v_match.current_question_index <> p_question_index or v_match.question_phase <> 'answering' then
    raise exception 'QUESTION_CLOSED';
  end if;

  -- Enforce server deadline (+ 1500ms network latency allowance)
  if now() > v_match.question_deadline_at + interval '1500 milliseconds' then
    raise exception 'TIME_EXPIRED';
  end if;

  -- Prevent duplicate submissions
  if exists (
    select 1 from public.match_answers
    where match_id = p_match_id and question_index = p_question_index and player_id = v_uid
  ) then
    raise exception 'ALREADY_ANSWERED';
  end if;

  select * into v_mq
  from public.match_questions
  where match_id = p_match_id and question_index = p_question_index;

  select * into v_key
  from public.pk_question_keys
  where question_id = v_mq.question_id;

  -- Authoritative answer check on server
  if v_key.question_type = 'multiple-choice' then
    v_is_correct := coalesce(p_answer->>'selectedChoiceId', '') = coalesce(v_key.correct_answer->>'selectedChoiceId', '__invalid__');
  elsif v_key.question_type = 'sentence-ordering' then
    v_is_correct := (p_answer->'slotOrder') = (v_key.correct_answer->'slotOrder');
  end if;

  v_response_ms := greatest(
    0,
    least(
      v_match.question_time_limit_sec * 1000,
      floor(extract(epoch from (now() - v_match.question_started_at)) * 1000)::int
    )
  );

  insert into public.match_answers (
    match_id, question_index, player_id, submitted_answer, is_correct, is_timeout, response_ms
  ) values (
    p_match_id, p_question_index, v_uid, p_answer, v_is_correct, false, v_response_ms
  );

  update public.match_players
  set score = score + case when v_is_correct then 1 else 0 end,
      correct_count = correct_count + case when v_is_correct then 1 else 0 end,
      wrong_count = wrong_count + case when not v_is_correct then 1 else 0 end,
      current_streak = case when v_is_correct then current_streak + 1 else 0 end,
      best_streak = greatest(best_streak, case when v_is_correct then current_streak + 1 else 0 end),
      total_response_ms = total_response_ms + v_response_ms,
      answered_count = answered_count + 1,
      last_seen_at = now()
  where match_id = p_match_id and player_id = v_uid;

  select count(*) into v_ans_count
  from public.match_answers
  where match_id = p_match_id and question_index = p_question_index;

  -- When both players have answered, reveal authoritative answer and enter revealed phase
  if v_ans_count >= 2 then
    update public.match_questions
    set revealed_answer = v_key.correct_answer
    where match_id = p_match_id and question_index = p_question_index;

    update public.matches
    set question_phase = 'revealed',
        question_revealed_at = now()
    where id = p_match_id;
  end if;

  return jsonb_build_object(
    'is_correct', v_is_correct,
    'both_answered', v_ans_count >= 2,
    'server_now', now()
  );
end;
$$;

-- Advance question on timeout or after both answered + reveal pause (idempotent)
create or replace function public.pk_advance_question(
  p_match_id uuid,
  p_expected_index int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_mq public.match_questions;
  v_key public.pk_question_keys;
  v_missing_player record;
  v_next_index int;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  select * into v_match from public.matches where id = p_match_id for update;
  if v_match.id is null or v_match.status <> 'active' then
    return jsonb_build_object('advanced', false, 'server_now', now());
  end if;

  if not public.is_match_participant(p_match_id, v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  if v_match.current_question_index <> p_expected_index then
    return jsonb_build_object('advanced', false, 'server_now', now());
  end if;

  -- Case A: Deadline reached while still in 'answering' -> record timeouts & reveal
  if v_match.question_phase = 'answering' then
    if now() < v_match.question_deadline_at then
      return jsonb_build_object('advanced', false, 'server_now', now());
    end if;

    for v_missing_player in
      select mp.player_id
      from public.match_players mp
      where mp.match_id = p_match_id
        and not exists (
          select 1 from public.match_answers ma
          where ma.match_id = p_match_id
            and ma.question_index = p_expected_index
            and ma.player_id = mp.player_id
        )
    loop
      insert into public.match_answers (
        match_id, question_index, player_id, submitted_answer, is_correct, is_timeout, response_ms
      ) values (
        p_match_id, p_expected_index, v_missing_player.player_id, null, false, true, v_match.question_time_limit_sec * 1000
      )
      on conflict (match_id, question_index, player_id) do nothing;

      update public.match_players
      set timeout_count = timeout_count + 1,
          current_streak = 0,
          answered_count = answered_count + 1
      where match_id = p_match_id and player_id = v_missing_player.player_id;
    end loop;

    select * into v_mq
    from public.match_questions
    where match_id = p_match_id and question_index = p_expected_index;

    select * into v_key
    from public.pk_question_keys
    where question_id = v_mq.question_id;

    update public.match_questions
    set revealed_answer = v_key.correct_answer
    where match_id = p_match_id and question_index = p_expected_index;

    update public.matches
    set question_phase = 'revealed',
        question_revealed_at = now()
    where id = p_match_id;

    return jsonb_build_object('revealed', true, 'advanced', false, 'server_now', now());
  end if;

  -- Case B: Already revealed -> wait 2.2s reveal pause before advancing or finishing
  if v_match.question_phase = 'revealed' then
    if now() < v_match.question_revealed_at + interval '2200 milliseconds' then
      return jsonb_build_object('advanced', false, 'server_now', now());
    end if;

    v_next_index := v_match.current_question_index + 1;
    if v_next_index >= v_match.question_count then
      perform public.pk_finalize_match(p_match_id, 'completed', null);
      return jsonb_build_object('finished', true, 'advanced', true, 'server_now', now());
    else
      update public.matches
      set current_question_index = v_next_index,
          question_phase = 'answering',
          question_started_at = now(),
          question_deadline_at = now() + make_interval(secs => v_match.question_time_limit_sec),
          question_revealed_at = null
      where id = p_match_id;

      return jsonb_build_object('advanced', true, 'next_index', v_next_index, 'server_now', now());
    end if;
  end if;

  return jsonb_build_object('advanced', false, 'server_now', now());
end;
$$;

-- Heartbeat during active match + graceful disconnect forfeit check (>45s offline)
create or replace function public.pk_heartbeat_match(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_match public.matches;
  v_opponent public.match_players;
  v_offline_seconds double precision := 0;
begin
  if v_uid is null then
    raise exception 'UNAUTHORIZED';
  end if;

  update public.match_players
  set last_seen_at = now()
  where match_id = p_match_id and player_id = v_uid;

  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null or v_match.status <> 'active' then
    return jsonb_build_object('status', v_match.status, 'opponent_offline_sec', 0, 'server_now', now());
  end if;

  select * into v_opponent
  from public.match_players
  where match_id = p_match_id and player_id <> v_uid
  limit 1;

  if v_opponent.player_id is not null then
    v_offline_seconds := extract(epoch from (now() - v_opponent.last_seen_at));
    if v_offline_seconds >= 45 then
      perform public.pk_finalize_match(p_match_id, 'forfeit', v_uid);
      return jsonb_build_object('status', 'finished', 'forfeit', true, 'opponent_offline_sec', v_offline_seconds, 'server_now', now());
    end if;
  end if;

  return jsonb_build_object(
    'status', v_match.status,
    'forfeit', false,
    'opponent_offline_sec', greatest(0, v_offline_seconds),
    'server_now', now()
  );
end;
$$;

-- Explicit forfeit / surrender if a player quits mid-match
create or replace function public.pk_forfeit_match(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_opponent_id uuid;
begin
  if v_uid is null then return; end if;
  if not public.is_match_participant(p_match_id, v_uid) then return; end if;

  select player_id into v_opponent_id
  from public.match_players
  where match_id = p_match_id and player_id <> v_uid
  limit 1;

  perform public.pk_finalize_match(p_match_id, 'forfeit', v_opponent_id);
end;
$$;

-- Fetch full match history for current player
create or replace function public.pk_get_my_history(p_limit int default 15)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_rows jsonb;
begin
  if v_uid is null then
    return '[]'::jsonb;
  end if;

  select coalesce(jsonb_agg(item), '[]'::jsonb)
  into v_rows
  from (
    select jsonb_build_object(
      'match_id', m.id,
      'mode', m.mode,
      'finished_at', m.finished_at,
      'finish_reason', m.finish_reason,
      'winner_id', m.winner_id,
      'my_score', me.score,
      'my_correct', me.correct_count,
      'opponent_name', opp_p.display_name,
      'opponent_score', opp.score
    ) as item
    from public.matches m
    join public.match_players me on me.match_id = m.id and me.player_id = v_uid
    left join public.match_players opp on opp.match_id = m.id and opp.player_id <> v_uid
    left join public.players opp_p on opp_p.id = opp.player_id
    where m.status = 'finished'
    order by m.finished_at desc nulls last
    limit greatest(1, least(50, p_limit))
  ) sub;

  return v_rows;
end;
$$;

-- Enable Supabase Realtime on multiplayer tables
alter publication supabase_realtime add table public.matchmaking_queue;
alter publication supabase_realtime add table public.matches;
alter publication supabase_realtime add table public.match_players;
alter publication supabase_realtime add table public.match_questions;
alter publication supabase_realtime add table public.match_answers;
