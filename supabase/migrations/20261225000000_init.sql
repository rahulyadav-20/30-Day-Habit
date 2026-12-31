-- Orders, personal plans, tracker progress. Customers sign in by email link;
-- an order belongs to whoever has proven they own its email address.

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  program text not null check (program in ('sp', 'money', 'breakup', 'healing')),
  answers jsonb,                                   -- null once the customer deletes their data
  currency text not null check (currency in ('INR', 'USD')),
  amount integer not null check (amount > 0),      -- smallest unit: paise or cents
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'drafting', 'review', 'delivered', 'refunded')),
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  paid_at timestamptz,
  delivered_at timestamptz,
  -- internal, never readable by customers
  safety_unchecked boolean not null default false,
  draft_attempts integer not null default 0,
  draft_lease timestamptz,
  draft_error text,
  delivery_emailed_at timestamptz
);
create index orders_email_idx on public.orders (email);
create index orders_status_idx on public.orders (status, created_at);

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  -- { "0": [[a,b],[a,b],[a,b]], ... "29": ... }  day -> morning/afternoon/night -> two lines
  days jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create table public.progress (
  plan_id uuid primary key references public.plans (id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and pg_column_size(state) < 600000),
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);

-- A stopped sale keeps no name, email or story: only that it happened.
create table public.safety_stops (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  program text not null,
  reason text not null
);

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1
);

alter table public.orders enable row level security;
alter table public.plans enable row level security;
alter table public.progress enable row level security;
alter table public.safety_stops enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.orders, public.plans, public.progress, public.safety_stops, public.rate_limits from anon, authenticated;
grant all on public.orders, public.plans, public.progress, public.safety_stops, public.rate_limits to service_role;

grant select (id, created_at, email, program, currency, amount, status, paid_at, delivered_at) on public.orders to authenticated;
grant select on public.plans to authenticated;
grant select, insert, update on public.progress to authenticated;

create policy "own orders" on public.orders for select to authenticated
  using (email = lower((select auth.jwt() ->> 'email')));

-- A plan is visible only after it is approved, and not after a refund.
create policy "own delivered plans" on public.plans for select to authenticated
  using (approved_at is not null and exists (
    select 1 from public.orders o where o.id = order_id and o.status = 'delivered'
      and o.email = lower((select auth.jwt() ->> 'email'))));

-- plans has its own policy, so "exists" is true only for the customer's own delivered plans
create policy "read own progress" on public.progress for select to authenticated
  using (exists (select 1 from public.plans p where p.id = plan_id));
create policy "add own progress" on public.progress for insert to authenticated
  with check (exists (select 1 from public.plans p where p.id = plan_id));
create policy "change own progress" on public.progress for update to authenticated
  using (exists (select 1 from public.plans p where p.id = plan_id))
  with check (exists (select 1 from public.plans p where p.id = plan_id));

-- Marks an order paid exactly once. Returns true only for the call that changed it.
create function public.mark_paid(p_rzp_order text, p_payment text, p_amount integer, p_currency text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_id uuid;
begin
  update public.orders set status = 'paid', paid_at = now(), razorpay_payment_id = p_payment
   where razorpay_order_id = p_rzp_order and status = 'pending' and amount = p_amount and currency = p_currency
   returning id into v_id;
  if v_id is not null then
    insert into public.plans (order_id) values (v_id) on conflict (order_id) do nothing;
  end if;
  return v_id;
end $$;

-- Only one worker can hold an order at a time. The lease lets another take over after a crash.
create function public.claim_draft(p_order uuid, p_seconds integer, p_max_attempts integer)
returns boolean language sql security invoker set search_path = '' as $$
  with c as (
    update public.orders set status = 'drafting', draft_attempts = draft_attempts + 1,
           draft_lease = now() + make_interval(secs => p_seconds), draft_error = null
     where id = p_order and status in ('paid', 'drafting')
       and (draft_lease is null or draft_lease < now()) and draft_attempts < p_max_attempts
     returning 1)
  select exists (select 1 from c);
$$;

-- Saves days without overwriting other days.
create function public.save_days(p_order uuid, p_days jsonb)
returns void language sql security invoker set search_path = '' as $$
  update public.plans set days = days || p_days where order_id = p_order;
$$;

create function public.hit_rate_limit(p_key text, p_max integer, p_seconds integer)
returns boolean language sql security invoker set search_path = '' as $$
  insert into public.rate_limits as r (key) values (p_key)
  on conflict (key) do update set
    hits = case when r.window_start < now() - make_interval(secs => p_seconds) then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - make_interval(secs => p_seconds) then now() else r.window_start end
  returning hits <= p_max;
$$;

revoke execute on function public.mark_paid, public.claim_draft, public.save_days, public.hit_rate_limit from public, anon, authenticated;
grant execute on function public.mark_paid, public.claim_draft, public.save_days, public.hit_rate_limit to service_role;
