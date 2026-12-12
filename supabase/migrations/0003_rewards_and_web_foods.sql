-- Pippo v1.2: prize-shop redemptions + foods found on the web.
-- Run in Supabase: SQL Editor > New query > paste > Run. Safe to run once; the app still works (with fewer features) until you do.

-- 1) Coupon redemptions (one code per offer per week, so keeping a badge active keeps the deals coming)
create table if not exists public.redemptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  offer_id text not null,
  code text not null,
  week_start date not null,
  created_at timestamptz not null default now(),
  unique (user_id, offer_id, week_start)
);
alter table public.redemptions enable row level security;
drop policy if exists "own redemptions" on public.redemptions;
create policy "own redemptions" on public.redemptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 2) Foods searched on the internet are saved on the log row as a snapshot (what you actually ate)
alter table public.food_logs alter column food_id drop not null;
alter table public.food_logs add column if not exists name text;
alter table public.food_logs add column if not exists calories int;
alter table public.food_logs add column if not exists protein numeric(6,1);
alter table public.food_logs add column if not exists carbs numeric(6,1);
alter table public.food_logs add column if not exists fat numeric(6,1);
alter table public.food_logs add column if not exists source text;
