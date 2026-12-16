create table public.word_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  word_id integer not null,
  stage smallint not null default 0 check (stage between 0 and 5),
  known boolean not null default false,
  started_on date not null,
  next_review date not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.word_progress enable row level security;

grant select, insert, update, delete on public.word_progress to authenticated;

create policy "own progress only"
on public.word_progress
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
