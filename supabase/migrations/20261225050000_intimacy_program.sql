-- Accept the sex and intimacy program.
alter table public.orders drop constraint orders_program_check;
alter table public.orders add constraint orders_program_check
  check (program in ('sp', 'attract', 'intimacy', 'money', 'career', 'breakup', 'healing', 'selflove', 'calm', 'complete'));
