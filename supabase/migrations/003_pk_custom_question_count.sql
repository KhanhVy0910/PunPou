-- ============================================================================
-- Incremental Migration 003: Allow private room host to configure question_count
-- Supported values: 20, 25, 30, 35, 40, 45, 50
-- ============================================================================

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'matches_question_count_check'
      and conrelid = 'public.matches'::regclass
  ) then
    alter table public.matches
      add constraint matches_question_count_check
      check (question_count in (20, 25, 30, 35, 40, 45, 50));
  end if;
end
$$;

-- Update snapshot generator to sample v_match.question_count non-repeating questions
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

-- Replace 0-arg pk_create_room() cleanly so PostgREST resolves a single signature
drop function if exists public.pk_create_room();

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

  -- Reset ready status so both players explicitly confirm the updated question count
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
