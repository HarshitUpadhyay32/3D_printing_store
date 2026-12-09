-- 0002_storage_and_helpers.sql
-- Storage buckets (private custom-models up to 50 MB, public product-images) and idempotent payment RPC

-- =============================================================================
-- 1. Storage buckets
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'custom-models',
  'custom-models',
  false,
  52428800,
  array[
    'model/stl',
    'application/sla',
    'application/vnd.ms-pki.stl',
    'model/obj',
    'text/plain',
    'model/3mf',
    'application/vnd.ms-package.3dmanufacturing-3dmodel+xml',
    'application/octet-stream',
    'application/zip'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  10485760,
  array['image/webp', 'image/png', 'image/jpeg']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Storage RLS policies
-- custom-models is private: uploads go through server API and signed URLs are issued server-side.
create policy "Admins can manage custom models"
  on storage.objects for all
  using (bucket_id = 'custom-models' and public.is_admin())
  with check (bucket_id = 'custom-models' and public.is_admin());

create policy "Anyone can view product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins can manage product images"
  on storage.objects for all
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

-- =============================================================================
-- 2. Atomic idempotent payment confirmation & stock decrement RPC
-- =============================================================================
create or replace function public.mark_order_paid_and_decrement_stock(
  p_razorpay_order_id text,
  p_razorpay_payment_id text
)
returns table (
  order_id uuid,
  already_processed boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
begin
  -- Idempotency check: if this payment_id was already recorded on any order, do nothing
  select * into v_order
  from public.orders
  where razorpay_payment_id = p_razorpay_payment_id
  for update;

  if found then
    return query select v_order.id, true;
    return;
  end if;

  select * into v_order
  from public.orders
  where razorpay_order_id = p_razorpay_order_id
  for update;

  if not found then
    raise exception 'Order not found for razorpay_order_id %', p_razorpay_order_id;
  end if;

  if v_order.status <> 'pending' then
    return query select v_order.id, true;
    return;
  end if;

  update public.orders
  set status = 'paid',
      razorpay_payment_id = p_razorpay_payment_id,
      paid_at = timezone('utc', now())
  where id = v_order.id;

  if v_order.coupon_id is not null then
    update public.coupons
    set used_count = used_count + 1
    where id = v_order.coupon_id;
  end if;

  for v_item in
    select product_id, variant_id, quantity
    from public.order_items
    where order_items.order_id = v_order.id
  loop
    if v_item.variant_id is not null then
      update public.variants
      set stock = greatest(0, stock - v_item.quantity)
      where id = v_item.variant_id;
    elsif v_item.product_id is not null then
      update public.products
      set stock = greatest(0, stock - v_item.quantity)
      where id = v_item.product_id;
    end if;
  end loop;

  return query select v_order.id, false;
end;
$$;

revoke all on function public.mark_order_paid_and_decrement_stock(text, text) from public, anon, authenticated;
grant execute on function public.mark_order_paid_and_decrement_stock(text, text) to service_role;
