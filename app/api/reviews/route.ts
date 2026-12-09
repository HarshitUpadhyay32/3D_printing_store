import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { reviewCreateSchema, sanitizePlainText } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`reviews:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many review attempts. Please wait a minute." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!hasSupabasePublicEnv()) {
    return NextResponse.json(
      { error: "Reviews require Supabase configuration." },
      { status: 503 },
    );
  }

  const auth = await getCurrentUser();
  if (!auth) {
    return NextResponse.json(
      { error: "Please sign in to submit a review." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reviewCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review fields" },
      { status: 400 },
    );
  }

  const title = sanitizePlainText(parsed.data.title);
  const reviewBody = sanitizePlainText(parsed.data.body);

  const supabase = await createServerSupabaseClient();

  // Check if buyer has a paid/shipped/delivered order containing this product
  const { data: userOrders } = await supabase
    .from("orders")
    .select("id, status")
    .eq("user_id", auth.user.id)
    .in("status", ["paid", "printing", "shipped", "delivered"]);

  let verifiedOrderId: string | null = null;
  const orderIds = (userOrders ?? []).map((o) => o.id);
  if (orderIds.length > 0) {
    const { data: matchingItem } = await supabase
      .from("order_items")
      .select("order_id")
      .in("order_id", orderIds)
      .eq("product_id", parsed.data.productId)
      .limit(1)
      .maybeSingle();

    verifiedOrderId = matchingItem?.order_id ?? null;
  }

  const { error } = await supabase.from("reviews").upsert(
    {
      product_id: parsed.data.productId,
      user_id: auth.user.id,
      order_id: verifiedOrderId,
      rating: parsed.data.rating,
      title,
      body: reviewBody,
      is_verified_purchase: Boolean(verifiedOrderId),
      is_approved: false,
    },
    { onConflict: "product_id,user_id" },
  );

  if (error) {
    return NextResponse.json(
      { error: "Unable to submit your review right now." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    message:
      "Thank you! Your review has been submitted for studio moderation.",
  });
}
