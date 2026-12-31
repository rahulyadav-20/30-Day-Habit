-- The customer's WhatsApp number, for sending sign-in details and follow-ups.
-- Kept apart from the answers, which are used for writing the plan.
alter table public.orders add column phone text check (phone ~ '^[0-9]{11,15}$');
