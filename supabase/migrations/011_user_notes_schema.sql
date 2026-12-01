-- ============================================================================
-- Migration 011: Personal Notebooks (user_notes) with strict per-user RLS
-- Supports multi-notebook CRUD + cross-device sync for authenticated users
-- ============================================================================

create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_notes_user_updated
  on public.user_notes (user_id, updated_at desc);

-- Auto-update updated_at whenever a notebook is renamed or edited
create or replace function public.set_user_notes_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_user_notes_updated_at on public.user_notes;
create trigger trg_user_notes_updated_at
  before update on public.user_notes
  for each row
  execute function public.set_user_notes_updated_at();

-- Strict Row Level Security: only the owner (auth.uid() = user_id) can access or modify
alter table public.user_notes enable row level security;

drop policy if exists "user_notes_select_own" on public.user_notes;
create policy "user_notes_select_own"
  on public.user_notes for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "user_notes_insert_own" on public.user_notes;
create policy "user_notes_insert_own"
  on public.user_notes for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "user_notes_update_own" on public.user_notes;
create policy "user_notes_update_own"
  on public.user_notes for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "user_notes_delete_own" on public.user_notes;
create policy "user_notes_delete_own"
  on public.user_notes for delete
  to authenticated
  using (auth.uid() = user_id);
