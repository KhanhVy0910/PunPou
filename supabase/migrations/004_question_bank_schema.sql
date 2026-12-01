-- ============================================================================
-- Migration 004: Normalized Question Bank, Grammar Catalog & Concept Links
-- Preserves existing PK tables and links verified questions into pk_question_keys
-- ============================================================================

-- 1. Lessons catalog (Shinkanzen Master N3 + Nihongo Sou Matome N3)
create table if not exists public.grammar_lessons (
  id text primary key,
  lesson_order int not null unique,
  curriculum text not null check (curriculum in ('shin-kanzen', 'sou-matome')),
  curriculum_label text not null,
  section_group text not null,
  title text not null,
  japanese_title text null,
  description text not null,
  is_review_lesson boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Grammar concepts (162 normalized N3 concepts belonging to lessons)
create table if not exists public.grammar_concepts (
  id text primary key,
  lesson_id text not null references public.grammar_lessons(id) on delete cascade,
  curriculum text not null check (curriculum in ('shin-kanzen', 'sou-matome')),
  pattern text not null,
  reading text null,
  meaning text not null,
  connections jsonb not null default '[]'::jsonb,
  usage text not null,
  examples jsonb not null default '[]'::jsonb,
  notes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_grammar_concepts_lesson on public.grammar_concepts (lesson_id);

-- 3. Unified Question Bank (Curriculum questions + 25 JLPT N3 practice exams)
create table if not exists public.question_bank (
  id text primary key,
  source_type text not null check (source_type in ('curriculum', 'exam25')),
  source_id text not null unique,
  exam_number smallint null check (exam_number is null or (exam_number between 1 and 25)),
  question_number smallint null check (question_number is null or (question_number between 1 and 25)),
  exam_section text null check (exam_section is null or exam_section in ('問題1', '問題2', '問題3')),
  primary_lesson_id text null references public.grammar_lessons(id) on delete set null,
  question_type text not null check (question_type in ('multiple-choice', 'sentence-ordering')),
  prompt_before text not null,
  prompt_after text not null default '',
  prompt_furigana text null,
  passage_jp text null,
  passage_furigana text null,
  choices jsonb not null,
  correct_choice_id text null,
  star_index smallint null,
  correct_order jsonb null,
  explanation jsonb not null,
  mapping_status text not null default 'unmapped' check (mapping_status in ('mapped', 'unmapped')),
  verification_status text not null default 'verified' check (verification_status in ('verified', 'needs_review')),
  is_active boolean not null default true,
  raw_source jsonb null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_question_bank_source on public.question_bank (source_type, exam_number, question_number);
create index if not exists idx_question_bank_status on public.question_bank (verification_status, is_active, question_type);
create index if not exists idx_question_bank_lesson on public.question_bank (primary_lesson_id);

-- 4. Many-to-many links between Questions and Grammar Concepts / Lessons
create table if not exists public.question_concept_links (
  question_id text not null references public.question_bank(id) on delete cascade,
  concept_id text not null references public.grammar_concepts(id) on delete cascade,
  lesson_id text not null references public.grammar_lessons(id) on delete cascade,
  curriculum text not null check (curriculum in ('shin-kanzen', 'sou-matome')),
  mapping_source text not null default 'rule_verified',
  verification_status text not null default 'verified' check (verification_status in ('verified', 'needs_review')),
  notes text null,
  created_at timestamptz not null default now(),
  primary key (question_id, concept_id)
);

create index if not exists idx_qcl_lesson on public.question_concept_links (lesson_id);
create index if not exists idx_qcl_concept on public.question_concept_links (concept_id);

-- 5. Enable Row Level Security (public read-only for study catalog & practice bank)
alter table public.grammar_lessons enable row level security;
alter table public.grammar_concepts enable row level security;
alter table public.question_bank enable row level security;
alter table public.question_concept_links enable row level security;

drop policy if exists "grammar_lessons_public_select" on public.grammar_lessons;
create policy "grammar_lessons_public_select"
  on public.grammar_lessons for select
  to anon, authenticated
  using (true);

drop policy if exists "grammar_concepts_public_select" on public.grammar_concepts;
create policy "grammar_concepts_public_select"
  on public.grammar_concepts for select
  to anon, authenticated
  using (true);

drop policy if exists "question_bank_public_select" on public.question_bank;
create policy "question_bank_public_select"
  on public.question_bank for select
  to anon, authenticated
  using (is_active = true);

drop policy if exists "question_concept_links_public_select" on public.question_concept_links;
create policy "question_concept_links_public_select"
  on public.question_concept_links for select
  to anon, authenticated
  using (true);

-- 6. Server-side sync helper: populate private pk_question_keys only from verified active questions
create or replace function public.sync_pk_question_keys()
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_synced int := 0;
begin
  insert into public.pk_question_keys (question_id, question_type, correct_answer)
  select
    qb.id,
    qb.question_type,
    case
      when qb.question_type = 'multiple-choice' then
        jsonb_build_object('selectedChoiceId', qb.correct_choice_id)
      else
        jsonb_build_object('slotOrder', qb.correct_order)
    end as correct_answer
  from public.question_bank qb
  where qb.verification_status = 'verified'
    and qb.is_active = true
    and (
      (qb.question_type = 'multiple-choice' and qb.correct_choice_id is not null)
      or (qb.question_type = 'sentence-ordering' and qb.correct_order is not null)
    )
  on conflict (question_id) do update
    set question_type = excluded.question_type,
        correct_answer = excluded.correct_answer;

  get diagnostics v_synced = row_count;
  return v_synced;
end;
$$;

-- 7. PK Security RPC: returns ONLY public prompt & choices (never answers or explanations) during active play
create or replace function public.pk_get_public_questions(p_question_ids text[])
returns jsonb
language sql
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', qb.id,
        'type', qb.question_type,
        'promptParts', jsonb_build_object(
          'before', qb.prompt_before,
          'after', qb.prompt_after,
          'furiganaPrompt', qb.prompt_furigana
        ),
        'passageJp', qb.passage_jp,
        'passageFurigana', qb.passage_furigana,
        'sourceType', qb.source_type,
        'examNumber', qb.exam_number,
        'questionNumber', qb.question_number,
        'examSection', qb.exam_section,
        'choices', case when qb.question_type = 'multiple-choice' then qb.choices else null end,
        'chunks', case when qb.question_type = 'sentence-ordering' then qb.choices else null end,
        'starIndex', qb.star_index
      )
    ),
    '[]'::jsonb
  )
  from public.question_bank qb
  where qb.id = any(p_question_ids);
$$;

-- 8. PK Post-match Review RPC: returns full questions & explanations ONLY when match is finished
create or replace function public.pk_get_match_question_details(p_match_id uuid)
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

  if not public.is_match_participant(p_match_id, v_uid) then
    raise exception 'FORBIDDEN';
  end if;

  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null then
    raise exception 'MATCH_NOT_FOUND';
  end if;

  if v_match.status <> 'finished' then
    raise exception 'MATCH_NOT_FINISHED';
  end if;

  return (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', qb.id,
          'lessonId', coalesce(qb.primary_lesson_id, ''),
          'type', qb.question_type,
          'grammarIds', coalesce(
            (select jsonb_agg(qcl.concept_id) from public.question_concept_links qcl where qcl.question_id = qb.id),
            '[]'::jsonb
          ),
          'promptParts', jsonb_build_object(
            'before', qb.prompt_before,
            'after', qb.prompt_after,
            'furiganaPrompt', qb.prompt_furigana
          ),
          'passageJp', qb.passage_jp,
          'passageFurigana', qb.passage_furigana,
          'sourceType', qb.source_type,
          'examNumber', qb.exam_number,
          'questionNumber', qb.question_number,
          'examSection', qb.exam_section,
          'choices', case when qb.question_type = 'multiple-choice' then qb.choices else null end,
          'chunks', case when qb.question_type = 'sentence-ordering' then qb.choices else null end,
          'correctChoiceId', qb.correct_choice_id,
          'starIndex', qb.star_index,
          'correctOrder', qb.correct_order,
          'explanation', qb.explanation
        )
        order by mq.question_index
      ),
      '[]'::jsonb
    )
    from public.match_questions mq
    join public.question_bank qb on qb.id = mq.question_id
    where mq.match_id = p_match_id
  );
end;
$$;
