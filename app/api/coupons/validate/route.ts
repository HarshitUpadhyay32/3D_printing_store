import { NextResponse } from "next/server";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { formatInr } from "@/lib/utils";
import { couponValidateSchema } from "@/lib/validators";

interface CouponRecord {
  code: string;
  discount_type: "percentage" | "fixed_paise";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
}

const PREVIEW_COUPONS: CouponRecord[] = [
  {
    code: "WELCOME10",
    discount_type: "percentage",
    discount_value: 10,
    min_order_paise: 79900,
    max_discount_paise: 30000,
    usage_limit: 500,
    used_count: 0,
    starts_at: null,
    expires_at: null,
    is_active: true,
  },
];

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`coupon:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many coupon attempts. Try again shortly." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid coupon input" },
      { status: 400 },
    );
  }

  const { code, subtotalPaise } = parsed.data;
  let coupon: CouponRecord | null = null;

  if (!hasSupabaseServiceEnv()) {
    coupon = PREVIEW_COUPONS.find((c) => c.code === code) ?? null;
  } else {
    try {
      const admin = createAdminSupabaseClient();
      const { data, error } = await admin
        .from("coupons")
        .select("*")
        .eq("code", code)
        .maybeSingle();

      if (error) {
        return NextResponse.json(
          { error: "Unable to verify coupon right now." },
          { status: 500 },
        );
      }
      coupon = data;
    } catch {
      return NextResponse.json(
        { error: "Unable to verify coupon right now." },
        { status: 500 },
      );
    }
  }

  if (!coupon || !coupon.is_active) {
    return NextResponse.json(
      { error: "Invalid or inactive coupon code." },
      { status: 404 },
    );
  }

  const now = Date.now();
  if (coupon.starts_at && new Date(coupon.starts_at).getTime() > now) {
    return NextResponse.json(
      { error: "This coupon is not active yet." },
      { status: 400 },
    );
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= now) {
    return NextResponse.json(
      { error: "This coupon has expired." },
      { status: 400 },
    );
  }
  if (
    coupon.usage_limit !== null &&
    coupon.used_count >= coupon.usage_limit
  ) {
    return NextResponse.json(
      { error: "This coupon has reached its redemption limit." },
      { status: 400 },
    );
  }
  if (subtotalPaise < coupon.min_order_paise) {
    return NextResponse.json(
      {
        error: `Minimum order of ${formatInr(coupon.min_order_paise)} required for ${coupon.code}.`,
      },
      { status: 400 },
    );
  }

  let discountPaise =
    coupon.discount_type === "percentage"
      ? Math.round((subtotalPaise * coupon.discount_value) / 100)
      : coupon.discount_value;

  if (coupon.max_discount_paise !== null) {
    discountPaise = Math.min(discountPaise, coupon.max_discount_paise);
  }
  discountPaise = Math.max(0, Math.min(discountPaise, subtotalPaise));

  const label =
    coupon.discount_type === "percentage"
      ? `${coupon.discount_value}% off`
      : `${formatInr(coupon.discount_value)} off`;

  return NextResponse.json({
    valid: true,
    code: coupon.code,
    discountPaise,
    label,
  });
}
