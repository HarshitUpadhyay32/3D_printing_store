-- 0005_order_guest_token_and_events.sql
-- Adds secure guest_token for order lookup links, failure tracking, and idempotent confirmation email timestamp

alter table public.orders
  add column if not exists guest_token text,
  add column if not exists payment_failure_reason text,
  add column if not exists confirmation_email_sent_at timestamptz;

create unique index if not exists orders_guest_token_unique
  on public.orders (guest_token)
  where guest_token is not null;
