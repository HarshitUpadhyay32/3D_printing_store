import { NextResponse } from "next/server";
import { createAdminSupabaseClient, hasSupabaseServiceEnv } from "@/lib/db";
import { sendPaymentFailedEmail } from "@/lib/email";
import { finalizeOrderPaymentAndNotify } from "@/lib/orders";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        error_description?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  if (!hasSupabaseServiceEnv() || !process.env.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json(
      { error: "Webhook handler is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("x-razorpay-signature");
  const rawBody = await request.text();

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature." },
      { status: 400 },
    );
  }

  let eventBody: RazorpayWebhookPayload;
  try {
    eventBody = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Malformed JSON body." }, { status: 400 });
  }

  const eventName = eventBody.event ?? "";
  const paymentEntity = eventBody.payload?.payment?.entity;
  const razorpayPaymentId = paymentEntity?.id;
  const razorpayOrderId =
    paymentEntity?.order_id ?? eventBody.payload?.order?.entity?.id;

  if (eventName === "payment.captured" || eventName === "order.paid") {
    if (!razorpayOrderId || !razorpayPaymentId) {
      return NextResponse.json({ received: true });
    }

    try {
      await finalizeOrderPaymentAndNotify({
        razorpayOrderId,
        razorpayPaymentId,
      });
    } catch {
      return NextResponse.json(
        { error: "Order finalization error." },
        { status: 500 },
      );
    }

    return NextResponse.json({ received: true });
  }

  if (eventName === "payment.failed" && razorpayOrderId) {
    const safeReason =
      typeof paymentEntity?.error_description === "string"
        ? paymentEntity.error_description.slice(0, 180)
        : "Payment declined or cancelled";

    const admin = createAdminSupabaseClient();
    const { data: pendingOrder } = await admin
      .from("orders")
      .update({ payment_failure_reason: safeReason })
      .eq("razorpay_order_id", razorpayOrderId)
      .eq("status", "pending")
      .select("*")
      .maybeSingle();

    if (pendingOrder) {
      await sendPaymentFailedEmail({
        order: pendingOrder,
        reason: safeReason,
      }).catch(() => {
        // Non-blocking email alert
      });
    }

    return NextResponse.json({ received: true });
  }

  return NextResponse.json({ received: true });
}
