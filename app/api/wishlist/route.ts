import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { createServerSupabaseClient, hasSupabasePublicEnv } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { wishlistToggleSchema } from "@/lib/validators";

export async function GET() {
  if (!hasSupabasePublicEnv()) {
    return NextResponse.json({ productIds: [] });
  }

  const auth = await getCurrentUser();
  if (!auth) {
    return NextResponse.json({ productIds: [] });
  }

  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("wishlist")
    .select("product_id")
    .eq("user_id", auth.user.id);

  return NextResponse.json({
    productIds: (data ?? []).map((row) => row.product_id),
  });
}

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`wishlist:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!hasSupabasePublicEnv()) {
    return NextResponse.json(
      { error: "Sign in requires Supabase environment setup." },
      { status: 503 },
    );
  }

  const auth = await getCurrentUser();
  if (!auth) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = wishlistToggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid wishlist payload" },
      { status: 400 },
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: existing } = await supabase
    .from("wishlist")
    .select("id")
    .eq("user_id", auth.user.id)
    .eq("product_id", parsed.data.productId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("id", existing.id);

    if (error) {
      return NextResponse.json(
        { error: "Unable to update wishlist" },
        { status: 500 },
      );
    }
    return NextResponse.json({ wishlisted: false });
  }

  const { error } = await supabase.from("wishlist").insert({
    user_id: auth.user.id,
    product_id: parsed.data.productId,
    variant_id: parsed.data.variantId ?? null,
  });

  if (error) {
    return NextResponse.json(
      { error: "Unable to save to wishlist" },
      { status: 500 },
    );
  }

  return NextResponse.json({ wishlisted: true });
}
