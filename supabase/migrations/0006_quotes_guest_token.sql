-- 0006_quotes_guest_token.sql
-- Adds guest_token and estimated_price_paise to quotes for secure quote lookup and payment acceptance links

alter table public.quotes
  add column if not exists guest_token text,
  add column if not exists estimated_price_paise integer check (estimated_price_paise is null or estimated_price_paise >= 0),
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text;

create unique index if not exists quotes_guest_token_unique
  on public.quotes (guest_token)
  where guest_token is not null;
