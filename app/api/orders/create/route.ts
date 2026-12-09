import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import type { Json } from "@/lib/database.types";
import { createAdminSupabaseClient, createServerSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { generateGuestOrderToken, generateOrderNumber } from "@/lib/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createRazorpayClient, hasRazorpayServerEnv } from "@/lib/razorpay";
import { STORE_CONFIG } from "@/lib/store-config";
import {
  orderCreateRequestSchema,
  sanitizePlainText,
} from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`order-create:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!hasSupabaseServiceEnv() || !hasRazorpayServerEnv()) {
    return NextResponse.json(
      {
        error:
          "Checkout requires Supabase service role and Razorpay test keys in environment variables.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = orderCreateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
      { status: 400 },
    );
  }

  // Merge duplicate line items by productId + variantId so stock is validated cumulatively
  const mergedItemsMap = new Map<
    string,
    { productId: string; variantId: string | null; quantity: number }
  >();
  for (const item of parsed.data.items) {
    const variantId = item.variantId ?? null;
    const key = `${item.productId}:${variantId ?? "none"}`;
    const prev = mergedItemsMap.get(key);
    if (prev) {
      prev.quantity = Math.min(50, prev.quantity + item.quantity);
    } else {
      mergedItemsMap.set(key, {
        productId: item.productId,
        variantId,
        quantity: item.quantity,
      });
    }
  }
  const mergedItems = Array.from(mergedItemsMap.values());

  const admin = createAdminSupabaseClient();
  const productIds = Array.from(new Set(mergedItems.map((i) => i.productId)));
  const variantIds = Array.from(
    new Set(
      mergedItems
        .map((i) => i.variantId)
        .filter((id): id is string => Boolean(id)),
    ),
  );

  const [prodRes, varRes] = await Promise.all([
    admin
      .from("products")
      .select("id, name, price_paise, stock, sku, is_active")
      .in("id", productIds),
    variantIds.length > 0
      ? admin
          .from("variants")
          .select("id, product_id, name, price_paise, stock, sku, is_active")
          .in("id", variantIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (prodRes.error || varRes.error) {
    return NextResponse.json(
      { error: "Unable to verify catalog pricing and inventory." },
      { status: 500 },
    );
  }

  const productMap = new Map((prodRes.data ?? []).map((p) => [p.id, p]));
  const variantMap = new Map((varRes.data ?? []).map((v) => [v.id, v]));

  let subtotalPaise = 0;
  const authoritativeOrderItems: Array<{
    product_id: string;
    variant_id: string | null;
    product_name: string;
    variant_name: string | null;
    sku: string | null;
    quantity: number;
    price_at_purchase: number;
  }> = [];

  for (const line of mergedItems) {
    const product = productMap.get(line.productId);
    if (!product || !product.is_active) {
      return NextResponse.json(
        { error: "One or more selected products are no longer available." },
        { status: 409 },
      );
    }

    const variant = line.variantId ? variantMap.get(line.variantId) : null;
    if (line.variantId && (!variant || !variant.is_active || variant.product_id !== product.id)) {
      return NextResponse.json(
        { error: `Selected option for "${product.name}" is unavailable.` },
        { status: 409 },
      );
    }

    const availableStock = variant ? variant.stock : product.stock;
    if (availableStock < line.quantity) {
      return NextResponse.json(
        {
          error:
            availableStock <= 0
              ? `"${product.name}" is currently out of stock.`
              : `Only ${availableStock} unit(s) available for "${product.name}".`,
        },
        { status: 409 },
      );
    }

    const unitPricePaise = variant ? variant.price_paise : product.price_paise;
    subtotalPaise += unitPricePaise * line.quantity;

    authoritativeOrderItems.push({
      product_id: product.id,
      variant_id: variant ? variant.id : null,
      product_name: product.name,
      variant_name: variant ? variant.name : null,
      sku: variant?.sku ?? product.sku,
      quantity: line.quantity,
      price_at_purchase: unitPricePaise,
    });
  }

  // Authoritative coupon recalculation on server
  let couponId: string | null = null;
  let couponCode: string | null = null;
  let discountPaise = 0;
  const requestedCode = parsed.data.couponCode?.trim().toUpperCase();

  if (requestedCode) {
    const { data: coupon } = await admin
      .from("coupons")
      .select("*")
      .eq("code", requestedCode)
      .maybeSingle();

    const now = Date.now();
    if (
      !coupon ||
      !coupon.is_active ||
      (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) ||
      (coupon.expires_at && new Date(coupon.expires_at).getTime() <= now) ||
      (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) ||
      subtotalPaise < coupon.min_order_paise
    ) {
      return NextResponse.json(
        { error: `Coupon "${requestedCode}" is invalid or ineligible for this order.` },
        { status: 400 },
      );
    }

    discountPaise =
      coupon.discount_type === "percentage"
        ? Math.round((subtotalPaise * coupon.discount_value) / 100)
        : coupon.discount_value;

    if (coupon.max_discount_paise !== null) {
      discountPaise = Math.min(discountPaise, coupon.max_discount_paise);
    }
    discountPaise = Math.max(0, Math.min(discountPaise, subtotalPaise));
    couponId = coupon.id;
    couponCode = coupon.code;
  }

  const afterDiscount = Math.max(0, subtotalPaise - discountPaise);
  const shippingPaise =
    afterDiscount >= STORE_CONFIG.freeShippingThresholdPaise
      ? 0
      : STORE_CONFIG.flatShippingPaise;
  const totalPaise = afterDiscount + shippingPaise;

  if (totalPaise < 100) {
    return NextResponse.json(
      { error: "Minimum payable order amount is ₹1." },
      { status: 400 },
    );
  }

  const auth = await getCurrentUser();
  const orderNumber = generateOrderNumber();
  const guestToken = generateGuestOrderToken();
  const address = parsed.data.address;

  const addressSnapshot: Json = {
    full_name: sanitizePlainText(address.fullName),
    phone: address.phone.trim(),
    email: address.email.toLowerCase(),
    line1: sanitizePlainText(address.line1),
    line2: address.line2 ? sanitizePlainText(address.line2) : null,
    city: sanitizePlainText(address.city),
    state: sanitizePlainText(address.state),
    postal_code: address.postalCode.trim(),
    country: "IN",
  };

  let razorpayOrderId: string;
  try {
    const razorpay = createRazorpayClient();
    const rzpOrder = await razorpay.orders.create({
      amount: totalPaise,
      currency: "INR",
      receipt: orderNumber,
      notes: {
        order_number: orderNumber,
      },
    });
    razorpayOrderId = rzpOrder.id;
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error && err.message.includes("live keys")
            ? err.message
            : "Could not initialize Razorpay checkout. Please try again.",
      },
      { status: 502 },
    );
  }

  const { data: savedOrder, error: orderError } = await admin
    .from("orders")
    .insert({
      order_number: orderNumber,
      user_id: auth?.user.id ?? null,
      guest_email: address.email.toLowerCase(),
      guest_token: guestToken,
      status: "pending",
      subtotal_paise: subtotalPaise,
      discount_paise: discountPaise,
      shipping_paise: shippingPaise,
      total_paise: totalPaise,
      coupon_id: couponId,
      coupon_code: couponCode,
      razorpay_order_id: razorpayOrderId,
      address_snapshot: addressSnapshot,
      notes: parsed.data.notes ? sanitizePlainText(parsed.data.notes) : null,
    })
    .select("id, order_number, guest_token, total_paise")
    .single();

  if (orderError || !savedOrder) {
    return NextResponse.json(
      { error: "Unable to create pending order record." },
      { status: 500 },
    );
  }

  const { error: itemsError } = await admin.from("order_items").insert(
    authoritativeOrderItems.map((item) => ({
      order_id: savedOrder.id,
      ...item,
    })),
  );

  if (itemsError) {
    await admin.from("orders").delete().eq("id", savedOrder.id);
    return NextResponse.json(
      { error: "Unable to persist order items." },
      { status: 500 },
    );
  }

  if (auth && parsed.data.saveAddress) {
    const serverSupabase = await createServerSupabaseClient();
    await serverSupabase.from("addresses").insert({
      user_id: auth.user.id,
      full_name: sanitizePlainText(address.fullName),
      phone: address.phone.trim(),
      line1: sanitizePlainText(address.line1),
      line2: address.line2 ? sanitizePlainText(address.line2) : null,
      city: sanitizePlainText(address.city),
      state: sanitizePlainText(address.state),
      postal_code: address.postalCode.trim(),
      country: "IN",
      is_default: false,
    });
  }

  return NextResponse.json({
    orderId: savedOrder.id,
    orderNumber: savedOrder.order_number,
    guestToken: savedOrder.guest_token,
    razorpayOrderId,
    amountPaise: savedOrder.total_paise,
    currency: "INR",
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    prefill: {
      name: sanitizePlainText(address.fullName),
      email: address.email.toLowerCase(),
      contact: address.phone.trim(),
    },
  });
}
