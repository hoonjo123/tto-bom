create table if not exists public.word_notes (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  word_id integer not null,
  is_saved boolean not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.word_notes enable row level security;

grant select, insert, update on public.word_notes to authenticated;

drop policy if exists "own notes only" on public.word_notes;
create policy "own notes only"
on public.word_notes
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
