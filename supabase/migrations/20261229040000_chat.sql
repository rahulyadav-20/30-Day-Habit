-- Community chat. Only the server can reach it, after checking who is asking.
create table public.chat (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid references public.plans (id) on delete cascade,   -- null for the admin's own replies
  created_at timestamptz not null default now(),
  text text not null check (length(text) between 1 and 300)
);
create index chat_time_idx on public.chat (created_at desc);
create index chat_plan_idx on public.chat (plan_id);

create table public.chat_reports (
  message_id uuid not null references public.chat (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  primary key (message_id, plan_id)
);
create index chat_reports_plan_idx on public.chat_reports (plan_id);

alter table public.chat enable row level security;
alter table public.chat_reports enable row level security;
revoke all on public.chat, public.chat_reports from anon, authenticated;
grant all on public.chat, public.chat_reports to service_role;
