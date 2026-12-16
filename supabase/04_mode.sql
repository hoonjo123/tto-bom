alter table public.plans
add column if not exists mode text not null default 'plan'
check (mode in ('plan', 'free'));
