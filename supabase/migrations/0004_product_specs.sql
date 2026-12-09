-- 0004_product_specs.sql
-- Adds rich 3D-printing specification columns to products to match THE 3D LAB product spec template

alter table public.products
  add column if not exists finish text not null default 'Matte'
    check (finish in ('Matte', 'Glossy', 'Silk', 'Satin')),
  add column if not exists is_customizable boolean not null default false,
  add column if not exists processing_days text not null default '2-3 business days',
  add column if not exists safety_note text not null default 'Decorative collectible — not intended as a toy for children under 14 years.',
  add column if not exists print_time_hours numeric(5,1) not null default 4.5,
  add column if not exists layer_height_mm numeric(4,2) not null default 0.20,
  add column if not exists model_url text,
  add column if not exists care_instructions text not null default 'Wipe gently with a dry microfiber cloth. Avoid temperatures above 55°C for PLA prints.';
