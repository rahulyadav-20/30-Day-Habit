-- The community: posts are a dream or a win, others can cheer them, and board pictures can have a few words.
alter table public.wins add column kind text not null default 'win' check (kind in ('dream', 'win'));
alter table public.photos add column caption text not null default '' check (length(caption) <= 60);

create table public.cheers (
  win_id uuid not null references public.wins (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  primary key (win_id, plan_id)                       -- one cheer from each person
);
create index cheers_plan_idx on public.cheers (plan_id);

alter table public.cheers enable row level security;
revoke all on public.cheers from anon, authenticated;
grant all on public.cheers to service_role;
