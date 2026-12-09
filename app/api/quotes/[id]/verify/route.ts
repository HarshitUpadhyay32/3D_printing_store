import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import {
  hasRazorpayServerEnv,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";

const verifyQuoteSchema = z.object({
  razorpayOrderId: z.string().min(5),
  razorpayPaymentId: z.string().min(5),
  razorpaySignature: z.string().min(10),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSupabaseServiceEnv() || !hasRazorpayServerEnv()) {
    return NextResponse.json(
      { error: "Payment verification is not configured." },
      { status: 503 },
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = verifyQuoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid payment verification fields" },
      { status: 400 },
    );
  }

  const admin = createAdminSupabaseClient();
  const { data: quote } = await admin
    .from("quotes")
    .select("id, razorpay_order_id")
    .eq("id", id)
    .maybeSingle();

  if (!quote || quote.razorpay_order_id !== parsed.data.razorpayOrderId) {
    return NextResponse.json(
      { error: "Quote order mismatch." },
      { status: 400 },
    );
  }

  const valid = verifyRazorpayPaymentSignature(parsed.data);
  if (!valid) {
    return NextResponse.json(
      { error: "Invalid Razorpay signature." },
      { status: 400 },
    );
  }

  await admin
    .from("quotes")
    .update({
      status: "accepted",
      razorpay_payment_id: parsed.data.razorpayPaymentId,
    })
    .eq("id", quote.id);

  return NextResponse.json({ ok: true });
}
