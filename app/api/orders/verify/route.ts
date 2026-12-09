import { NextResponse } from "next/server";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { finalizeOrderPaymentAndNotify } from "@/lib/orders";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  hasRazorpayServerEnv,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";
import { orderVerifyRequestSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`order-verify:${ip}`, 20, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSeconds) },
      },
    );
  }

  if (!hasSupabaseServiceEnv() || !hasRazorpayServerEnv()) {
    return NextResponse.json(
      { error: "Payment verification is not configured." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = orderVerifyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payment response" },
      { status: 400 },
    );
  }

  const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } =
    parsed.data;

  const admin = createAdminSupabaseClient();
  const { data: order, error: orderLookupError } = await admin
    .from("orders")
    .select("id, razorpay_order_id")
    .eq("id", orderId)
    .maybeSingle();

  if (orderLookupError || !order) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.razorpay_order_id !== razorpayOrderId) {
    return NextResponse.json(
      { error: "Payment order mismatch." },
      { status: 400 },
    );
  }

  const signatureValid = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment signature." },
      { status: 400 },
    );
  }

  try {
    const finalized = await finalizeOrderPaymentAndNotify({
      razorpayOrderId,
      razorpayPaymentId,
    });

    return NextResponse.json({
      ok: true,
      orderId: finalized.orderId,
      orderNumber: finalized.orderNumber,
      guestToken: finalized.guestToken,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to confirm payment right now." },
      { status: 500 },
    );
  }
}
