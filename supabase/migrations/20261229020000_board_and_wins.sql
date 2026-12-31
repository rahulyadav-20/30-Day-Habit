-- Vision board photos and the wins wall. Only the server can reach them, after checking who is asking.
-- Both are removed together with the plan they belong to.
create table public.photos (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  created_at timestamptz not null default now(),
  data text not null check (length(data) <= 400000)   -- a small JPEG as a data: address
);
create index photos_plan_idx on public.photos (plan_id);

create table public.wins (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  created_at timestamptz not null default now(),
  text text not null check (length(text) between 1 and 140),
  approved_at timestamptz                              -- null until the admin allows it
);
create index wins_plan_idx on public.wins (plan_id);
create index wins_shown_idx on public.wins (approved_at desc);

alter table public.photos enable row level security;
alter table public.wins enable row level security;
revoke all on public.photos, public.wins from anon, authenticated;
grant all on public.photos, public.wins to service_role;
