create table if not exists public.plans (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  base_days smallint not null check (base_days in (15, 30, 45)),
  total_days smallint not null check (total_days >= 1),
  new_days smallint not null check (new_days between 1 and total_days),
  daily_words smallint not null check (daily_words >= 1),
  start_date date not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.word_reviews (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  reviewed_on date not null,
  word_id integer not null,
  primary key (user_id, reviewed_on, word_id)
);

alter table public.plans enable row level security;
alter table public.word_reviews enable row level security;

grant select, insert, update on public.plans to authenticated;
grant select, insert on public.word_reviews to authenticated;

drop policy if exists "own plan only" on public.plans;
create policy "own plan only"
on public.plans
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

drop policy if exists "own reviews only" on public.word_reviews;
create policy "own reviews only"
on public.word_reviews
for all
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
