alter table public.plans
drop constraint if exists plans_base_days_check;

alter table public.plans
add constraint plans_base_days_check
check (base_days in (15, 30, 45, 60, 90));
