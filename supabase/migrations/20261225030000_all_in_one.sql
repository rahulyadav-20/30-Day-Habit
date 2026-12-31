-- Accept the combined love, money and self program.
alter table public.orders drop constraint orders_program_check;
alter table public.orders add constraint orders_program_check
  check (program in ('sp', 'attract', 'money', 'career', 'breakup', 'healing', 'selflove', 'calm', 'complete'));
