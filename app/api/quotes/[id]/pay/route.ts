import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { createRazorpayClient, hasRazorpayServerEnv } from "@/lib/razorpay";

const payQuoteSchema = z.object({
  token: z.string().trim().optional(),
});

function tokensMatch(expected: string | null, provided: string | undefined): boolean {
  if (!expected || !provided) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(provided, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSupabaseServiceEnv() || !hasRazorpayServerEnv()) {
    return NextResponse.json(
      { error: "Payment service is not configured." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // Empty body allowed for signed-in owners
  }
  const parsed = payQuoteSchema.safeParse(body);
  const providedToken = parsed.success ? parsed.data.token : undefined;

  const auth = await getCurrentUser();
  const admin = createAdminSupabaseClient();

  const { data: quote } = await admin
    .from("quotes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!quote) {
    return NextResponse.json({ error: "Quote not found." }, { status: 404 });
  }

  const isOwner = Boolean(auth && quote.user_id === auth.user.id);
  const isAdmin = auth?.profile?.role === "admin";
  if (!isOwner && !isAdmin && !tokensMatch(quote.guest_token, providedToken)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  if (quote.status !== "quoted" || !quote.quoted_price_paise || quote.quoted_price_paise < 100) {
    return NextResponse.json(
      { error: "This quote is not ready for payment yet." },
      { status: 400 },
    );
  }

  const razorpay = createRazorpayClient();
  const rzpOrder = await razorpay.orders.create({
    amount: quote.quoted_price_paise,
    currency: "INR",
    receipt: quote.quote_number,
    notes: {
      quote_id: quote.id,
      quote_number: quote.quote_number,
    },
  });

  await admin
    .from("quotes")
    .update({ razorpay_order_id: rzpOrder.id })
    .eq("id", quote.id);

  return NextResponse.json({
    razorpayOrderId: rzpOrder.id,
    amountPaise: quote.quoted_price_paise,
    currency: "INR",
    keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    quoteNumber: quote.quote_number,
    prefill: {
      name: quote.customer_name,
      email: quote.customer_email,
      contact: quote.customer_phone,
    },
  });
}
